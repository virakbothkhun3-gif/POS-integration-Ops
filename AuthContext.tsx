import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  STAFF_ADMIN_EMAIL,
  WORKSPACE_ID,
  clampText,
  emailToDocId,
  formatActorLabel,
  isStaffInternalEmail,
  type InviteRecord,
  type UserRole,
} from '../types/pos';

export type AccessState =
  | 'loading'
  | 'unauthenticated'
  | 'unverified'
  | 'unauthorized'
  | 'authorized';

interface AuthContextValue {
  user: User | null;
  role: UserRole | null;
  accessState: AccessState;
  authError: string | null;
  authNotice: string | null;
  signingIn: boolean;
  clearAuthFeedback: () => void;
  signInWithUsername: (username: string, password: string) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (params: {
    email: string;
    password: string;
    displayName?: string;
  }) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  signInWithGoogle: (emailHint?: string) => Promise<void>;
  signOutUser: () => Promise<void>;
  refreshAccess: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function formatAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  const msg = err instanceof Error ? err.message : '';

  if (code === 'auth/operation-not-allowed' || msg.includes('CONFIGURATION_NOT_FOUND')) {
    return 'Email & Password sign-in is not enabled yet in Firebase Console. Enable Email/Password under Authentication → Sign-in method.';
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return 'Incorrect email or password. Please check your credentials or reset your password.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Switch to Sign In instead.';
  }
  if (code === 'auth/weak-password') {
    return 'Password is too weak. Use at least 6 characters.';
  }
  if (code === 'auth/invalid-email') {
    return 'Please enter a valid email address.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error. Please check your internet connection and try again.';
  }
  return 'Authentication failed. Please try again.';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [accessState, setAccessState] = useState<AccessState>('loading');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const verifySeqRef = useRef(0);

  const clearAuthFeedback = useCallback(() => {
    setAuthError(null);
    setAuthNotice(null);
  }, []);

  const verifyMembership = useCallback(async (firebaseUser: User | null) => {
    const seq = ++verifySeqRef.current;

    if (!firebaseUser) {
      setUser(null);
      setRole(null);
      setAccessState('unauthenticated');
      return;
    }

    setUser(firebaseUser);
    const emailLower = (firebaseUser.email ?? '').trim().toLowerCase();

    if (!emailLower) {
      setRole(null);
      setAccessState('unauthorized');
      setAuthError('An account identity is required to access this workspace.');
      return;
    }

    const isStaffAccount = isStaffInternalEmail(emailLower);

    if (!isStaffAccount && !firebaseUser.emailVerified) {
      setRole(null);
      setAccessState('unverified');
      return;
    }

    setAccessState('loading');
    setAuthError(null);

    try {
      // Ensure the active ID token reflects email_verified: true for non-staff email accounts
      if (!isStaffAccount) {
        const tokenResult = await firebaseUser.getIdTokenResult();
        if (seq !== verifySeqRef.current) return;
        if (tokenResult.claims.email_verified !== true) {
          await firebaseUser.getIdToken(true);
          if (seq !== verifySeqRef.current) return;
        }
      }

      let resolvedRole: UserRole | null = null;

      if (emailLower === BOOTSTRAP_ADMIN_EMAIL) {
        resolvedRole = 'admin';
      } else if (isStaffAccount) {
        const inviteId = emailToDocId(emailLower);
        const inviteRef = doc(db, 'invites', inviteId);
        const inviteSnap = await getDoc(inviteRef);
        if (seq !== verifySeqRef.current) return;
        if (inviteSnap.exists()) {
          const inviteData = inviteSnap.data() as Omit<InviteRecord, 'id'>;
          if (inviteData.email === emailLower && inviteData.status === 'revoked') {
            resolvedRole = null;
          } else if (inviteData.email === emailLower && inviteData.status === 'active') {
            resolvedRole = inviteData.role;
          } else {
            resolvedRole = emailLower === STAFF_ADMIN_EMAIL ? 'admin' : 'user';
          }
        } else {
          resolvedRole = emailLower === STAFF_ADMIN_EMAIL ? 'admin' : 'user';
        }
      } else {
        const inviteId = emailToDocId(emailLower);
        const inviteRef = doc(db, 'invites', inviteId);
        const inviteSnap = await getDoc(inviteRef);
        if (seq !== verifySeqRef.current) return;
        if (inviteSnap.exists()) {
          const inviteData = inviteSnap.data() as Omit<InviteRecord, 'id'>;
          if (inviteData.email === emailLower && inviteData.status === 'active') {
            resolvedRole = inviteData.role;
          }
        }
      }

      if (seq !== verifySeqRef.current) return;

      if (!resolvedRole) {
        setRole(null);
        setAccessState('unauthorized');
        return;
      }

      // Sync member profile (rules enforce exact UID, email, and server-verified role)
      const memberRef = doc(db, 'members', firebaseUser.uid);
      const memberSnap = await getDoc(memberRef);
      if (seq !== verifySeqRef.current) return;
      const safeName = clampText(
        firebaseUser.displayName || formatActorLabel(emailLower),
        120
      );

      if (memberSnap.exists()) {
        const existingRole = memberSnap.data()?.role as UserRole | undefined;
        await setDoc(
          memberRef,
          {
            ...(resolvedRole === 'admin' && existingRole !== 'admin' ? { role: 'admin' } : {}),
            displayName: safeName,
            lastSeenAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } else {
        await setDoc(memberRef, {
          uid: firebaseUser.uid,
          email: emailLower,
          displayName: safeName,
          role: resolvedRole,
          workspaceId: WORKSPACE_ID,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          lastSeenAt: serverTimestamp(),
        });
      }

      if (seq !== verifySeqRef.current) return;
      setRole(resolvedRole);
      setAccessState('authorized');
    } catch (err) {
      if (seq !== verifySeqRef.current) return;
      console.error('Membership verification failed:', err);
      setRole(null);
      setAccessState('unauthorized');
      setAuthError(
        err instanceof Error && err.message.includes('permission')
          ? 'Your account does not have active access for this workspace.'
          : 'Unable to verify workspace access. Please try again.'
      );
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      void verifyMembership(firebaseUser);
    });
    return () => unsubscribe();
  }, [verifyMembership]);

  const signInWithUsername = useCallback(async (username: string, password: string) => {
    const cleanedUsername = username.trim();
    const cleanedPassword = password.trim();
    if (!cleanedUsername || !cleanedPassword) {
      setAuthError('Please enter both your username and password.');
      return;
    }

    setSigningIn(true);
    setAuthError(null);
    setAuthNotice(null);

    try {
      const response = await fetch('/api/auth/username-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: cleanedUsername, password: cleanedPassword }),
      });

      const payload = (await response.json().catch(() => null)) as
        | {
            username?: string;
            role?: UserRole;
            authEmail?: string;
            authSecret?: string;
            error?: string;
          }
        | null;

      if (!response.ok || !payload?.authEmail || !payload?.authSecret) {
        setAuthError(payload?.error || 'Invalid username or password.');
        return;
      }

      const canonicalName = payload.username || cleanedUsername;

      try {
        const cred = await signInWithEmailAndPassword(auth, payload.authEmail, payload.authSecret);
        if (cred.user.displayName !== canonicalName) {
          await updateProfile(cred.user, { displayName: canonicalName }).catch(() => {});
        }
      } catch (signInErr) {
        const code =
          typeof signInErr === 'object' && signInErr !== null && 'code' in signInErr
            ? String((signInErr as { code?: unknown }).code ?? '')
            : '';

        if (code === 'auth/user-not-found' || code === 'auth/invalid-credential') {
          const cred = await createUserWithEmailAndPassword(
            auth,
            payload.authEmail,
            payload.authSecret
          );
          await updateProfile(cred.user, { displayName: canonicalName }).catch(() => {});
        } else {
          throw signInErr;
        }
      }
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const cleanedEmail = email.trim().toLowerCase();
    if (!cleanedEmail || !password) {
      setAuthError('Please enter both your email address and password.');
      return;
    }
    setSigningIn(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      await signInWithEmailAndPassword(auth, cleanedEmail, password);
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signUpWithEmail = useCallback(
    async (params: { email: string; password: string; displayName?: string }) => {
      const cleanedEmail = params.email.trim().toLowerCase();
      if (!cleanedEmail || !params.password) {
        setAuthError('Please enter your email address and a password.');
        return;
      }
      if (params.password.length < 6) {
        setAuthError('Password must be at least 6 characters.');
        return;
      }
      setSigningIn(true);
      setAuthError(null);
      setAuthNotice(null);
      try {
        const credential = await createUserWithEmailAndPassword(
          auth,
          cleanedEmail,
          params.password
        );
        const safeName = clampText(params.displayName, 120);
        if (safeName) {
          await updateProfile(credential.user, { displayName: safeName });
        }
        try {
          await sendEmailVerification(credential.user);
          setAuthNotice(
            `Verification link sent to ${cleanedEmail}. Open the link in your inbox, then tap "I've Verified — Continue".`
          );
        } catch {
          setAuthNotice(
            'Account created. Please verify your email address before continuing.'
          );
        }
      } catch (err) {
        setAuthError(formatAuthError(err));
      } finally {
        setSigningIn(false);
      }
    },
    []
  );

  const sendPasswordReset = useCallback(async (email: string) => {
    const cleanedEmail = email.trim().toLowerCase();
    if (!cleanedEmail || !cleanedEmail.includes('@')) {
      setAuthError('Enter your email address above first so we can send a password reset link.');
      return;
    }
    setSigningIn(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      await sendPasswordResetEmail(auth, cleanedEmail);
      setAuthNotice(
        `If an account exists for ${cleanedEmail}, a password reset link has been sent to that inbox.`
      );
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setSigningIn(false);
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;
    setSigningIn(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      await sendEmailVerification(currentUser);
      setAuthNotice(
        `Verification email resent to ${currentUser.email ?? 'your inbox'}. Check spam if it does not arrive within a minute.`
      );
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signInWithGoogle = useCallback(async (emailHint?: string) => {
    setSigningIn(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      const cleanedHint = emailHint?.trim();
      googleProvider.setCustomParameters(
        cleanedHint
          ? { prompt: 'select_account', login_hint: cleanedHint }
          : { prompt: 'select_account' }
      );
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code ?? '')
          : '';
      const msg = err instanceof Error ? err.message : 'Sign-in failed.';
      if (code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        setAuthError(
          `Add "${host}" to Firebase Console → Authentication → Settings → Authorized domains to enable Google Sign-In on Vercel.`
        );
      } else if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Could not complete Google sign-in. Please allow popups and try again.');
      }
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    verifySeqRef.current += 1;
    setAuthError(null);
    setAuthNotice(null);
    setAccessState('unauthenticated');
    setRole(null);
    setUser(null);
    await signOut(auth);
  }, []);

  const refreshAccess = useCallback(async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      await verifyMembership(null);
      return;
    }
    setSigningIn(true);
    setAuthError(null);
    try {
      await currentUser.reload();
      await currentUser.getIdToken(true);
      await verifyMembership(auth.currentUser);
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setSigningIn(false);
    }
  }, [verifyMembership]);

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        accessState,
        authError,
        authNotice,
        signingIn,
        clearAuthFeedback,
        signInWithUsername,
        signInWithEmail,
        signUpWithEmail,
        sendPasswordReset,
        resendVerificationEmail,
        signInWithGoogle,
        signOutUser,
        refreshAccess,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
