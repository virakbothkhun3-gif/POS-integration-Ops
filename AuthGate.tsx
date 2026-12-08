import React, { useState } from 'react';
import {
  Cpu,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Gamepad2,
  Lock,
  LogOut,
  Mail,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  Snowflake,
  Table2,
  User,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { formatActorLabel } from '../types/pos';
import type { SeasonTheme } from './SeasonOverlay';
import { ThemeSwitch } from './ThemeSwitch';
import { isTelegramMiniApp } from '../lib/telegramMiniApp';

interface AuthGateProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  season: SeasonTheme;
  onChangeSeason: (season: SeasonTheme) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

function GoogleMark() {
  return (
    <span
      aria-hidden="true"
      className="w-5 h-5 rounded-full bg-[#FFFFFF] flex items-center justify-center shrink-0 shadow-xs"
    >
      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" focusable="false" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.88z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.11A12 12 0 0 0 12 24z"
        />
        <path
          fill="#FBBC05"
          d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28V6.61H1.27a12 12 0 0 0 0 10.78l4.01-3.11z"
        />
        <path
          fill="#EA4335"
          d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.61l4.01 3.11c.95-2.84 3.6-4.95 6.72-4.95z"
        />
      </svg>
    </span>
  );
}

const SEASON_OPTIONS: {
  id: SeasonTheme;
  label: string;
  title: string;
  icon: typeof Gamepad2 | null;
}[] = [
  { id: 'gta_vi', label: 'GTA VI', title: 'GTA VI (Vice Sunset)', icon: Gamepad2 },
  {
    id: 'water_festival',
    label: 'Water',
    title: 'Water Festival (Cambodia · Bon Om Touk)',
    icon: Waves,
  },
  { id: 'christmas', label: 'Snow', title: 'Christmas Winter Snow', icon: Snowflake },
  { id: 'standard', label: 'Classic', title: 'Standard Classic Surface', icon: null },
];

export function AuthGate({
  theme,
  onToggleTheme,
  season,
  onChangeSeason,
  soundEnabled,
  onToggleSound,
}: AuthGateProps) {
  const {
    user,
    accessState,
    authError,
    authNotice,
    signingIn,
    clearAuthFeedback,
    signInWithUsername,
    resendVerificationEmail,
    signInWithGoogle,
    signOutUser,
    refreshAccess,
  } = useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLocalError(null);
    clearAuthFeedback();

    const trimmedUsername = username.trim();
    const trimmedPassword = password.trim();
    if (!trimmedUsername) {
      setLocalError('Please enter your username.');
      return;
    }
    if (!trimmedPassword) {
      setLocalError('Please enter your password.');
      return;
    }

    await signInWithUsername(trimmedUsername, trimmedPassword);
  };

  const activeError = localError || authError;

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-[var(--text)]">
      {/* Compact, Zero-Overflow Sticky Header */}
      <header className="neu-header sticky top-0 z-30 h-14 sm:h-16 px-4 sm:px-6 lg:px-10 flex items-center">
        <div className="w-full max-w-[1280px] mx-auto flex items-center justify-between gap-3 sm:gap-6">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <span
              aria-hidden="true"
              className="neu-well-deep w-9 h-9 rounded-xl flex items-center justify-center text-[var(--brand)] shrink-0"
            >
              <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2} />
            </span>
            <span className="font-display text-base sm:text-lg font-extrabold tracking-tight text-[var(--text)] truncate">
              POS Integration Ops
            </span>
          </div>

          <span className="hidden lg:inline text-xs font-medium text-[var(--text-3)] whitespace-nowrap shrink-0">
            Authorized Team Workspace
          </span>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Desktop / Tablet Season Switcher (moved below card on narrow phones) */}
            <div
              role="group"
              aria-label="Seasonal theme"
              className="hidden md:inline-flex neu-well rounded-2xl p-1 items-center gap-1"
            >
              {SEASON_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = season === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeSeason(opt.id)}
                    aria-pressed={active}
                    title={opt.title}
                    className={`min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                      active
                        ? 'neu-btn text-[var(--brand)]'
                        : 'rounded-xl text-[var(--text-3)] hover:text-[var(--text)] transition-colors'
                    }`}
                  >
                    {Icon && <Icon className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onToggleSound}
              data-sound="none"
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? 'Mute click sounds' : 'Enable click sounds'}
              title={
                soundEnabled ? 'Click sounds on (tap to mute)' : 'Click sounds muted (tap to enable)'
              }
              className="neu-btn min-h-[42px] min-w-[42px] inline-flex items-center justify-center px-2.5 py-1.5 text-xs font-semibold text-[var(--text-2)] hover:text-[var(--text)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[var(--brand)]" strokeWidth={2} aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4 text-[var(--text-3)]" strokeWidth={2} aria-hidden="true" />
              )}
            </button>

            <ThemeSwitch theme={theme} onToggle={onToggleTheme} />
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-5 sm:px-6 sm:py-6 lg:px-10 lg:py-8 gap-5">
        <div className="w-full max-w-[1040px] grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
          {/* Desktop Website Workspace Overview Column */}
          <section className="hidden lg:flex lg:col-span-6 flex-col gap-5 pr-2">
            <div className="space-y-2.5">
              <p className="text-xs font-bold tracking-wide text-[var(--brand)]">
                POS Operations Portal
              </p>
              <h1 className="font-display text-3xl xl:text-[2.35rem] font-extrabold tracking-tight leading-[1.12] text-[var(--text)] text-balance">
                POS Integration &amp; Terminal UAT Hub
              </h1>
              <p className="text-sm text-[var(--text-3)] leading-relaxed max-w-lg">
                Manage merchant rollouts, terminal UAT records, vendor contacts, and Excel
                workbooks in one synchronized team workspace.
              </p>
            </div>

            <div className="space-y-3">
              <div className="neu-well rounded-[20px] p-3.5 flex items-center gap-3.5">
                <span
                  aria-hidden="true"
                  className="neu-well-deep w-10 h-10 rounded-xl flex items-center justify-center text-[var(--brand)] shrink-0"
                >
                  <Table2 className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[var(--text)]">
                    Merchant Integration Tracker
                  </div>
                  <div className="text-xs text-[var(--text-3)]">
                    Filter live outlets by Month, POS Type, and rollout status.
                  </div>
                </div>
              </div>

              <div className="neu-well rounded-[20px] p-3.5 flex items-center gap-3.5">
                <span
                  aria-hidden="true"
                  className="neu-well-deep w-10 h-10 rounded-xl flex items-center justify-center text-[var(--ok-text)] shrink-0"
                >
                  <Cpu className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[var(--text)]">
                    POS UAT &amp; Auto-Fill Checklists
                  </div>
                  <div className="text-xs text-[var(--text-3)]">
                    Track Wizar POS terminals and generate pre-filled acknowledgement forms.
                  </div>
                </div>
              </div>

              <div className="neu-well rounded-[20px] p-3.5 flex items-center gap-3.5">
                <span
                  aria-hidden="true"
                  className="neu-well-deep w-10 h-10 rounded-xl flex items-center justify-center text-[var(--brand)] shrink-0"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[var(--text)]">
                    Multi-Sheet Workbook Sync
                  </div>
                  <div className="text-xs text-[var(--text-3)]">
                    Import and export clean 4-sheet Excel (.xlsx) reports with role controls.
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Sign-In / Access Card Column */}
          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            <div className="w-full max-w-[440px] neu-card p-5 sm:p-6 relative overflow-hidden">
              {/* Username & Password Sign-In / Access Panel */}
              <div className="neu-well rounded-[20px] sm:rounded-[24px] p-5 sm:p-6 flex flex-col justify-center relative z-10">
            {accessState === 'loading' && (
              <div className="space-y-4 py-4">
                <div className="h-10 w-full rounded-2xl neu-track animate-pulse" />
                <div className="h-11 w-full rounded-2xl neu-track animate-pulse" />
                <div className="h-11 w-full rounded-2xl neu-track animate-pulse" />
                <div className="h-12 w-full rounded-2xl neu-track animate-pulse mt-2" />
              </div>
            )}

            {accessState === 'unauthenticated' && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--text)]">
                    Sign in to workspace
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--text-3)] leading-relaxed">
                    Enter your assigned username and password to access the tracker.
                  </p>
                </div>

                {activeError && (
                  <p
                    role="alert"
                    className="text-xs font-medium text-[var(--accent)] neu-well-deep rounded-2xl p-3.5 leading-relaxed"
                  >
                    {activeError}
                  </p>
                )}

                {authNotice && !activeError && (
                  <p
                    role="status"
                    className="text-xs font-medium text-[var(--ok)] neu-well-deep rounded-2xl p-3.5 leading-relaxed"
                  >
                    {authNotice}
                  </p>
                )}

                <form onSubmit={(e) => void handleFormSubmit(e)} className="space-y-3.5" noValidate>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="auth-username"
                      className="block text-xs font-bold text-[var(--text-2)] pl-1"
                    >
                      Username
                    </label>
                    <div className="relative">
                      <User
                        className="w-4 h-4 text-[var(--text-3)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-username"
                        name="username"
                        type="text"
                        autoComplete="username"
                        autoCapitalize="none"
                        spellCheck={false}
                        placeholder="e.g. KHUN VIRAKBOTH or LY.Vanreth"
                        required
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        disabled={signingIn}
                        className="neu-input w-full min-h-[46px] pl-10 pr-4 py-2.5 text-sm text-[var(--text)]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-bold text-[var(--text-2)] pl-1"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <Lock
                        className="w-4 h-4 text-[var(--text-3)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={signingIn}
                        className="neu-input w-full min-h-[46px] pl-10 pr-12 py-2.5 text-sm text-[var(--text)]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl inline-flex items-center justify-center text-[var(--text-3)] hover:text-[var(--text)] cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={signingIn}
                    className="neu-btn-primary w-full min-h-[48px] py-3 px-5 disabled:opacity-60 font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap mt-1"
                  >
                    <span>{signingIn ? 'Signing In…' : 'Sign In'}</span>
                  </button>
                </form>

                {isTelegramMiniApp() ? (
                  <p className="text-[11px] text-center text-[var(--text-3)] pt-1 leading-relaxed">
                    Opened in Telegram Mini App · Sign in with your staff username and password.
                  </p>
                ) : (
                  <>
                    {/* Divider */}
                    <div className="flex items-center gap-3 py-0.5">
                      <div className="h-px flex-1 bg-[var(--line)]" />
                      <span className="text-[11px] font-semibold text-[var(--text-3)] whitespace-nowrap">
                        or continue with
                      </span>
                      <div className="h-px flex-1 bg-[var(--line)]" />
                    </div>

                    {/* Secondary Google Option */}
                    <button
                      type="button"
                      onClick={() => void signInWithGoogle()}
                      disabled={signingIn}
                      className="neu-btn w-full min-h-[46px] py-2.5 px-4 disabled:opacity-60 font-semibold text-xs sm:text-sm text-[var(--text)] inline-flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap"
                    >
                      <GoogleMark />
                      <span>Continue with Google</span>
                    </button>
                  </>
                )}
              </div>
            )}

            {accessState === 'unverified' && (
              <div className="space-y-5">
                <div className="space-y-2.5">
                  <div className="inline-flex items-center gap-2 text-[var(--brand)]">
                    <span
                      aria-hidden="true"
                      className="neu-extruded-sm w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                    >
                      <MailCheck className="w-4 h-4" strokeWidth={2} />
                    </span>
                    <span className="text-xs font-bold tracking-wide">Email Verification</span>
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--text)]">
                    Verify your email to continue
                  </h2>
                  <p className="text-sm text-[var(--text-3)] leading-relaxed">
                    Signed in as{' '}
                    <span className="font-mono font-medium text-[var(--text)] break-all">
                      {formatActorLabel(user?.email, user?.displayName)}
                    </span>
                    . Open the verification link sent to your inbox, then tap the button below to
                    unlock workspace access.
                  </p>
                </div>

                {activeError && (
                  <p
                    role="alert"
                    className="text-xs font-medium text-[var(--accent)] neu-well-deep rounded-2xl p-3.5"
                  >
                    {activeError}
                  </p>
                )}

                {authNotice && !activeError && (
                  <p
                    role="status"
                    className="text-xs font-medium text-[var(--ok)] neu-well-deep rounded-2xl p-3.5"
                  >
                    {authNotice}
                  </p>
                )}

                <div className="flex flex-col gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => void refreshAccess()}
                    disabled={signingIn}
                    className="neu-btn-primary w-full min-h-[48px] inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold cursor-pointer whitespace-nowrap disabled:opacity-60"
                  >
                    <RefreshCw className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                    I&apos;ve Verified — Continue
                  </button>
                  <button
                    type="button"
                    onClick={() => void resendVerificationEmail()}
                    disabled={signingIn}
                    className="neu-btn w-full min-h-[46px] inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs sm:text-sm font-semibold text-[var(--text)] cursor-pointer whitespace-nowrap disabled:opacity-60"
                  >
                    <Mail className="w-4 h-4 text-[var(--brand)]" strokeWidth={2} aria-hidden="true" />
                    Resend Verification Email
                  </button>
                  <button
                    type="button"
                    onClick={() => void signOutUser()}
                    className="neu-btn w-full min-h-[46px] inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs sm:text-sm font-semibold text-[var(--accent)] cursor-pointer whitespace-nowrap"
                  >
                    <LogOut className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}

            {accessState === 'unauthorized' && (
              <div className="space-y-5">
                <div className="space-y-2.5">
                  <div className="inline-flex items-center gap-2 text-[var(--accent)]">
                    <span
                      aria-hidden="true"
                      className="neu-extruded-sm w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                    >
                      <Lock className="w-4 h-4" strokeWidth={2} />
                    </span>
                    <span className="text-xs font-bold tracking-wide">Access Required</span>
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--text)]">
                    Access not enabled yet
                  </h2>
                  <p className="text-sm text-[var(--text-3)] leading-relaxed">
                    Signed in as{' '}
                    <span className="font-mono font-medium text-[var(--text)] break-all">
                      {formatActorLabel(user?.email, user?.displayName)}
                    </span>
                    . Ask your workspace Admin to authorize your account under{' '}
                    <strong className="text-[var(--text)]">Team Access</strong>, or sign in with
                    your assigned staff username and password.
                  </p>
                </div>

                {activeError && (
                  <p
                    role="alert"
                    className="text-xs font-medium text-[var(--accent)] neu-well-deep rounded-2xl p-4"
                  >
                    {activeError}
                  </p>
                )}

                <div className="flex flex-col gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => void refreshAccess()}
                    disabled={signingIn}
                    className="neu-btn-primary w-full min-h-[48px] inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold cursor-pointer whitespace-nowrap disabled:opacity-60"
                  >
                    <RefreshCw className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                    Check Access Again
                  </button>
                  <button
                    type="button"
                    onClick={() => void signOutUser()}
                    className="neu-btn w-full min-h-[48px] inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold text-[var(--accent)] cursor-pointer whitespace-nowrap"
                  >
                    <LogOut className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
              </div>
            </div>
          </div>
        </div>

        {/* Mobile-Friendly Season Switcher */}
        <div className="w-full max-w-[440px] md:hidden">
          <div className="neu-card p-3.5 space-y-2">
            <div className="px-1 flex items-center justify-between text-xs font-semibold text-[var(--text-3)]">
              <span>Season Theme</span>
              <span className="font-mono text-[11px] text-[var(--brand)]">
                {SEASON_OPTIONS.find((o) => o.id === season)?.label}
              </span>
            </div>
            <div
              role="group"
              aria-label="Seasonal theme"
              className="neu-well-deep rounded-2xl p-1 grid grid-cols-4 gap-1"
            >
              {SEASON_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = season === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeSeason(opt.id)}
                    aria-pressed={active}
                    title={opt.title}
                    className={`min-h-[44px] inline-flex flex-col items-center justify-center gap-0.5 px-1.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                      active
                        ? 'neu-btn text-[var(--brand)]'
                        : 'rounded-xl text-[var(--text-3)] hover:text-[var(--text)] transition-colors'
                    }`}
                  >
                    {Icon && (
                      <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                    )}
                    <span className="truncate max-w-full">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
