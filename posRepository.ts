import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  DEFAULT_LOOKUPS,
  WORKSPACE_ID,
  clampText,
  emailToDocId,
  generateSafeDocId,
  sanitizeIntegrationFields,
  sanitizeMerchantVipReviewFields,
  sanitizePosUatFields,
  sanitizeVendorFields,
  type AuditAction,
  type AuditEntityType,
  type AuditLogRecord,
  type DuplicateResolutionMode,
  type IntegrationFields,
  type IntegrationRecord,
  type InviteRecord,
  type InviteStatus,
  type LookupListKey,
  type LookupListRecord,
  type MemberRecord,
  type MerchantVipReviewFields,
  type MerchantVipReviewRecord,
  type ParsedWorkbookPreview,
  type PosUatFields,
  type PosUatRecord,
  type UserRole,
  type VendorFields,
  type VendorRecord,
} from '../types/pos';
import { getIntegrationMatchKey, getPosUatMatchKey, getVendorMatchKey } from '../lib/excel';

export class StaleRecordConflictError<T> extends Error {
  public readonly latestRecord: T;
  public readonly updatedByEmail: string;
  public readonly updatedAt: Timestamp | null;

  constructor(latestRecord: T, updatedByEmail: string, updatedAt: Timestamp | null) {
    super('This record was edited by another teammate since you opened it.');
    this.name = 'StaleRecordConflictError';
    this.latestRecord = latestRecord;
    this.updatedByEmail = updatedByEmail;
    this.updatedAt = updatedAt;
  }
}

function requireActor(): { uid: string; email: string } {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('Authentication required before performing this action.');
  }
  return { uid: user.uid, email: user.email.toLowerCase() };
}

function diffFieldKeys<T extends object>(prev: T, next: T): string[] {
  const changed: string[] = [];
  for (const key of Object.keys(next) as (keyof T)[]) {
    if (String(key) === 'no') continue;
    if (prev[key] !== next[key]) {
      changed.push(String(key));
    }
  }
  return changed.slice(0, 30);
}

export interface SubscribeOptions {
  expectedUid?: string;
  onPermissionDenied?: () => void;
}

function isPermissionDeniedError(err: unknown): boolean {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    if (String((err as { code?: unknown }).code) === 'permission-denied') {
      return true;
    }
  }
  return err instanceof Error && err.message.includes('Missing or insufficient permissions');
}

function handleSubscriptionError(
  err: unknown,
  path: string,
  options?: SubscribeOptions
): void {
  if (isPermissionDeniedError(err)) {
    // Ignore stale listener errors fired mid sign-out or mid account-switch
    if (!auth.currentUser || (options?.expectedUid && auth.currentUser.uid !== options.expectedUid)) {
      return;
    }
    if (options?.onPermissionDenied) {
      options.onPermissionDenied();
      return;
    }
  }
  handleFirestoreError(err, OperationType.LIST, path);
}

// ---------------------------------------------------------------------------
// Subscriptions
// ---------------------------------------------------------------------------
export function subscribeIntegrations(
  onData: (rows: IntegrationRecord[]) => void,
  options?: SubscribeOptions
): Unsubscribe {
  const path = 'integrations';
  const q = query(collection(db, path), where('workspaceId', '==', WORKSPACE_ID));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<IntegrationRecord, 'id'>) }));
      rows.sort((a, b) => (b.updatedAt?.toMillis() ?? 0) - (a.updatedAt?.toMillis() ?? 0));
      onData(rows);
    },
    (err) => handleSubscriptionError(err, path, options)
  );
}

export function subscribePosUat(
  onData: (rows: PosUatRecord[]) => void,
  options?: SubscribeOptions
): Unsubscribe {
  const path = 'pos_uat';
  const q = query(collection(db, path), where('workspaceId', '==', WORKSPACE_ID));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PosUatRecord, 'id'>) }));
      rows.sort((a, b) => (b.updatedAt?.toMillis() ?? 0) - (a.updatedAt?.toMillis() ?? 0));
      onData(rows);
    },
    (err) => handleSubscriptionError(err, path, options)
  );
}

export function subscribeVendors(
  onData: (rows: VendorRecord[]) => void,
  options?: SubscribeOptions
): Unsubscribe {
  const path = 'vendors';
  const q = query(collection(db, path), where('workspaceId', '==', WORKSPACE_ID));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VendorRecord, 'id'>) }));
      rows.sort((a, b) => a.vendorCompany.localeCompare(b.vendorCompany));
      onData(rows);
    },
    (err) => handleSubscriptionError(err, path, options)
  );
}

export function subscribeLookupLists(
  onData: (lists: Record<LookupListKey, LookupListRecord>) => void,
  options?: SubscribeOptions
): Unsubscribe {
  const path = 'lookup_lists';
  const q = query(collection(db, path), where('workspaceId', '==', WORKSPACE_ID));
  return onSnapshot(
    q,
    (snap) => {
      const merged: Record<LookupListKey, LookupListRecord> = {
        system_teams: {
          id: 'system_teams',
          listKey: 'system_teams',
          label: DEFAULT_LOOKUPS.system_teams.label,
          items: DEFAULT_LOOKUPS.system_teams.items,
          workspaceId: WORKSPACE_ID,
          updatedByUid: '',
          updatedByEmail: '',
          updatedAt: null,
        },
        installers: {
          id: 'installers',
          listKey: 'installers',
          label: DEFAULT_LOOKUPS.installers.label,
          items: DEFAULT_LOOKUPS.installers.items,
          workspaceId: WORKSPACE_ID,
          updatedByUid: '',
          updatedByEmail: '',
          updatedAt: null,
        },
        test_statuses: {
          id: 'test_statuses',
          listKey: 'test_statuses',
          label: DEFAULT_LOOKUPS.test_statuses.label,
          items: DEFAULT_LOOKUPS.test_statuses.items,
          workspaceId: WORKSPACE_ID,
          updatedByUid: '',
          updatedByEmail: '',
          updatedAt: null,
        },
        integration_methods: {
          id: 'integration_methods',
          listKey: 'integration_methods',
          label: DEFAULT_LOOKUPS.integration_methods.label,
          items: DEFAULT_LOOKUPS.integration_methods.items,
          workspaceId: WORKSPACE_ID,
          updatedByUid: '',
          updatedByEmail: '',
          updatedAt: null,
        },
      };

      snap.docs.forEach((d) => {
        const data = d.data() as Omit<LookupListRecord, 'id'>;
        if (data.listKey in merged) {
          merged[data.listKey] = { id: data.listKey, ...data };
        }
      });
      onData(merged);
    },
    (err) => handleSubscriptionError(err, path, options)
  );
}

export function subscribeAuditLogs(
  onData: (logs: AuditLogRecord[]) => void,
  options?: SubscribeOptions
): Unsubscribe {
  const path = 'audit_logs';
  const q = query(
    collection(db, path),
    where('workspaceId', '==', WORKSPACE_ID),
    orderBy('createdAt', 'desc'),
    limit(200)
  );

  let disposed = false;
  let fallbackUnsub: Unsubscribe | null = null;

  const primaryUnsub = onSnapshot(
    q,
    (snap) => {
      if (disposed) return;
      const logs = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLogRecord, 'id'>) }));
      onData(logs);
    },
    (err) => {
      if (disposed) return;
      // Fallback without composite index if index is still building
      if (err instanceof Error && err.message.includes('index')) {
        const fallbackQ = query(collection(db, path), where('workspaceId', '==', WORKSPACE_ID));
        fallbackUnsub = onSnapshot(
          fallbackQ,
          (snap) => {
            if (disposed) return;
            const logs = snap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLogRecord, 'id'>) }))
              .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0))
              .slice(0, 200);
            onData(logs);
          },
          (fallbackErr) => {
            if (disposed) return;
            handleSubscriptionError(fallbackErr, path, options);
          }
        );
        return;
      }
      handleSubscriptionError(err, path, options);
    }
  );

  return () => {
    disposed = true;
    primaryUnsub();
    if (fallbackUnsub) {
      fallbackUnsub();
      fallbackUnsub = null;
    }
  };
}

export function subscribeInvites(
  onData: (invites: InviteRecord[]) => void,
  options?: SubscribeOptions
): Unsubscribe {
  const path = 'invites';
  const q = query(collection(db, path), where('workspaceId', '==', WORKSPACE_ID));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InviteRecord, 'id'>) }));
      rows.sort((a, b) => a.email.localeCompare(b.email));
      onData(rows);
    },
    (err) => handleSubscriptionError(err, path, options)
  );
}

export function subscribeMembers(
  onData: (members: MemberRecord[]) => void,
  options?: SubscribeOptions
): Unsubscribe {
  const path = 'members';
  const q = query(collection(db, path), where('workspaceId', '==', WORKSPACE_ID));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MemberRecord, 'id'>) }));
      rows.sort((a, b) => (b.lastSeenAt?.toMillis() ?? 0) - (a.lastSeenAt?.toMillis() ?? 0));
      onData(rows);
    },
    (err) => handleSubscriptionError(err, path, options)
  );
}

export function subscribeMerchantVipReviews(
  onData: (reviews: MerchantVipReviewRecord[]) => void,
  options?: SubscribeOptions
): Unsubscribe {
  const path = 'merchant_vip_reviews';
  const q = query(collection(db, path), where('workspaceId', '==', WORKSPACE_ID));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<MerchantVipReviewRecord, 'id'>),
      }));
      rows.sort((a, b) => {
        const timeDiff = (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0);
        if (timeDiff !== 0) return timeDiff;
        return (b.reviewDate || '').localeCompare(a.reviewDate || '');
      });
      onData(rows);
    },
    (err) => handleSubscriptionError(err, path, options)
  );
}

export async function createMerchantVipReview(
  fields: Partial<MerchantVipReviewFields>
): Promise<string> {
  const actor = requireActor();
  const clean = sanitizeMerchantVipReviewFields(fields);
  if (!clean.reviewerName) {
    throw new Error('Reviewer name is required.');
  }
  if (!clean.reviewText) {
    throw new Error('Review text is required.');
  }
  const id = generateSafeDocId('vip');
  const path = `merchant_vip_reviews/${id}`;
  try {
    await setDoc(doc(db, 'merchant_vip_reviews', id), {
      ...clean,
      workspaceId: WORKSPACE_ID,
      createdByUid: actor.uid,
      createdByEmail: actor.email,
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteMerchantVipReview(reviewId: string): Promise<void> {
  const path = `merchant_vip_reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'merchant_vip_reviews', reviewId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function createSampleBrownCoffeeReview(): Promise<string> {
  const actor = requireActor();
  const sampleId = 'vip_brown_coffee_test_01';
  const path = `merchant_vip_reviews/${sampleId}`;
  try {
    const ref = doc(db, 'merchant_vip_reviews', sampleId);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      return sampleId;
    }
    const todayIso = new Date().toISOString().slice(0, 10);
    await setDoc(ref, {
      merchantName: 'BROWN Coffee and Bakery',
      branchName: 'BKK1 Flagship · Phnom Penh',
      reviewerName: 'Sophea Meas · POS Ops QA',
      rating: 5,
      reviewText:
        'Smooth POS terminal rollout and instant KHQR & card settlement verification across counter terminals. Peak morning order queues processed with zero dropouts and responsive store-team handoff.',
      reviewDate: todayIso,
      workspaceId: WORKSPACE_ID,
      createdByUid: actor.uid,
      createdByEmail: actor.email,
      createdAt: serverTimestamp(),
    });
    return sampleId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// ---------------------------------------------------------------------------
// Audit Log Helper
// ---------------------------------------------------------------------------
async function createAuditEntry(params: {
  entityType: AuditEntityType;
  recordId: string;
  recordLabel: string;
  action: AuditAction;
  summary: string;
  changedFields: string[];
}): Promise<void> {
  const actor = requireActor();
  const logId = generateSafeDocId('audit');
  const path = `audit_logs/${logId}`;
  try {
    await setDoc(doc(db, 'audit_logs', logId), {
      entityType: params.entityType,
      recordId: clampText(params.recordId, 128),
      recordLabel: clampText(params.recordLabel, 200),
      action: params.action,
      summary: clampText(params.summary, 500),
      changedFields: params.changedFields.slice(0, 30).map((f) => clampText(f, 120)),
      actorUid: actor.uid,
      actorEmail: actor.email,
      workspaceId: WORKSPACE_ID,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// ---------------------------------------------------------------------------
// CRUD — Integration
// ---------------------------------------------------------------------------
export async function createIntegration(fields: Partial<IntegrationFields>): Promise<string> {
  const actor = requireActor();
  const clean = sanitizeIntegrationFields(fields);
  const id = generateSafeDocId('int');
  const path = `integrations/${id}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'integrations', id), {
      ...clean,
      workspaceId: WORKSPACE_ID,
      version: 1,
      createdByUid: actor.uid,
      createdByEmail: actor.email,
      createdAt: serverTimestamp(),
      updatedByUid: actor.uid,
      updatedByEmail: actor.email,
      updatedAt: serverTimestamp(),
    });
    const logId = generateSafeDocId('audit');
    batch.set(doc(db, 'audit_logs', logId), {
      entityType: 'integration',
      recordId: id,
      recordLabel: clampText(clean.outletName || clean.mid || id, 200),
      action: 'create',
      summary: clampText(`Created Integration record ${clean.outletName || clean.mid || id}`, 500),
      changedFields: Object.keys(clean)
        .filter((k) => k !== 'no' && clean[k as keyof IntegrationFields] !== '')
        .slice(0, 30),
      actorUid: actor.uid,
      actorEmail: actor.email,
      workspaceId: WORKSPACE_ID,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateIntegration(
  id: string,
  fields: Partial<IntegrationFields>,
  expectedVersion: number
): Promise<void> {
  const actor = requireActor();
  const clean = sanitizeIntegrationFields(fields);
  const path = `integrations/${id}`;
  let changedFields: string[] = [];

  try {
    await runTransaction(db, async (tx) => {
      const ref = doc(db, 'integrations', id);
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        throw new Error('This integration record no longer exists.');
      }
      const current = { id: snap.id, ...(snap.data() as Omit<IntegrationRecord, 'id'>) };
      if (current.version !== expectedVersion) {
        throw new StaleRecordConflictError<IntegrationRecord>(
          current,
          current.updatedByEmail,
          current.updatedAt
        );
      }

      changedFields = diffFieldKeys<IntegrationFields>(sanitizeIntegrationFields(current), clean);

      tx.update(ref, {
        ...clean,
        version: current.version + 1,
        updatedByUid: actor.uid,
        updatedByEmail: actor.email,
        updatedAt: serverTimestamp(),
      });
    });

    await createAuditEntry({
      entityType: 'integration',
      recordId: id,
      recordLabel: clean.outletName || clean.mid || id,
      action: 'update',
      summary: `Updated ${changedFields.length} field(s) on Integration "${clean.outletName || clean.mid || id}"`,
      changedFields,
    });
  } catch (err) {
    if (err instanceof StaleRecordConflictError) throw err;
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteIntegration(record: IntegrationRecord): Promise<void> {
  const path = `integrations/${record.id}`;
  try {
    await deleteDoc(doc(db, 'integrations', record.id));
    await createAuditEntry({
      entityType: 'integration',
      recordId: record.id,
      recordLabel: record.outletName || record.mid || record.id,
      action: 'delete',
      summary: `Deleted Integration record "${record.outletName || record.mid || record.id}"`,
      changedFields: [],
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// CRUD — POS UAT
// ---------------------------------------------------------------------------
export async function createPosUat(fields: Partial<PosUatFields>): Promise<string> {
  const actor = requireActor();
  const clean = sanitizePosUatFields(fields);
  const id = generateSafeDocId('uat');
  const path = `pos_uat/${id}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'pos_uat', id), {
      ...clean,
      workspaceId: WORKSPACE_ID,
      version: 1,
      createdByUid: actor.uid,
      createdByEmail: actor.email,
      createdAt: serverTimestamp(),
      updatedByUid: actor.uid,
      updatedByEmail: actor.email,
      updatedAt: serverTimestamp(),
    });
    const logId = generateSafeDocId('audit');
    batch.set(doc(db, 'audit_logs', logId), {
      entityType: 'pos_uat',
      recordId: id,
      recordLabel: clampText(clean.serialNumber || clean.terminalName || clean.mid || id, 200),
      action: 'create',
      summary: clampText(`Created POS UAT terminal ${clean.serialNumber || clean.terminalName || id}`, 500),
      changedFields: Object.keys(clean)
        .filter((k) => k !== 'no' && clean[k as keyof PosUatFields] !== '')
        .slice(0, 30),
      actorUid: actor.uid,
      actorEmail: actor.email,
      workspaceId: WORKSPACE_ID,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updatePosUat(
  id: string,
  fields: Partial<PosUatFields>,
  expectedVersion: number
): Promise<void> {
  const actor = requireActor();
  const clean = sanitizePosUatFields(fields);
  const path = `pos_uat/${id}`;
  let changedFields: string[] = [];

  try {
    await runTransaction(db, async (tx) => {
      const ref = doc(db, 'pos_uat', id);
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        throw new Error('This POS UAT record no longer exists.');
      }
      const current = { id: snap.id, ...(snap.data() as Omit<PosUatRecord, 'id'>) };
      if (current.version !== expectedVersion) {
        throw new StaleRecordConflictError<PosUatRecord>(
          current,
          current.updatedByEmail,
          current.updatedAt
        );
      }

      changedFields = diffFieldKeys<PosUatFields>(sanitizePosUatFields(current), clean);

      const hasLegacyOldInstaller = 'oldInstaller' in snap.data();

      tx.update(ref, {
        ...clean,
        ...(hasLegacyOldInstaller ? { oldInstaller: deleteField() } : {}),
        version: current.version + 1,
        updatedByUid: actor.uid,
        updatedByEmail: actor.email,
        updatedAt: serverTimestamp(),
      });
    });

    await createAuditEntry({
      entityType: 'pos_uat',
      recordId: id,
      recordLabel: clean.serialNumber || clean.terminalName || id,
      action: 'update',
      summary: `Updated ${changedFields.length} field(s) on POS UAT "${clean.serialNumber || clean.terminalName || id}"`,
      changedFields,
    });
  } catch (err) {
    if (err instanceof StaleRecordConflictError) throw err;
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deletePosUat(record: PosUatRecord): Promise<void> {
  const path = `pos_uat/${record.id}`;
  try {
    await deleteDoc(doc(db, 'pos_uat', record.id));
    await createAuditEntry({
      entityType: 'pos_uat',
      recordId: record.id,
      recordLabel: record.serialNumber || record.terminalName || record.id,
      action: 'delete',
      summary: `Deleted POS UAT terminal "${record.serialNumber || record.terminalName || record.id}"`,
      changedFields: [],
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// CRUD — Vendors
// ---------------------------------------------------------------------------
export async function createVendor(fields: Partial<VendorFields>): Promise<string> {
  const actor = requireActor();
  const clean = sanitizeVendorFields(fields);
  const id = generateSafeDocId('vnd');
  const path = `vendors/${id}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'vendors', id), {
      ...clean,
      workspaceId: WORKSPACE_ID,
      version: 1,
      createdByUid: actor.uid,
      createdByEmail: actor.email,
      createdAt: serverTimestamp(),
      updatedByUid: actor.uid,
      updatedByEmail: actor.email,
      updatedAt: serverTimestamp(),
    });
    const logId = generateSafeDocId('audit');
    batch.set(doc(db, 'audit_logs', logId), {
      entityType: 'vendor',
      recordId: id,
      recordLabel: clampText(clean.vendorCompany || clean.systemName || id, 200),
      action: 'create',
      summary: clampText(`Added Vendor "${clean.vendorCompany || clean.systemName || id}"`, 500),
      changedFields: Object.keys(clean).filter((k) => clean[k as keyof VendorFields] !== '').slice(0, 30),
      actorUid: actor.uid,
      actorEmail: actor.email,
      workspaceId: WORKSPACE_ID,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateVendor(
  id: string,
  fields: Partial<VendorFields>,
  expectedVersion: number
): Promise<void> {
  const actor = requireActor();
  const clean = sanitizeVendorFields(fields);
  const path = `vendors/${id}`;
  let changedFields: string[] = [];

  try {
    await runTransaction(db, async (tx) => {
      const ref = doc(db, 'vendors', id);
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        throw new Error('This vendor record no longer exists.');
      }
      const current = { id: snap.id, ...(snap.data() as Omit<VendorRecord, 'id'>) };
      if (current.version !== expectedVersion) {
        throw new StaleRecordConflictError<VendorRecord>(
          current,
          current.updatedByEmail,
          current.updatedAt
        );
      }

      changedFields = diffFieldKeys<VendorFields>(sanitizeVendorFields(current), clean);

      tx.update(ref, {
        ...clean,
        version: current.version + 1,
        updatedByUid: actor.uid,
        updatedByEmail: actor.email,
        updatedAt: serverTimestamp(),
      });
    });

    await createAuditEntry({
      entityType: 'vendor',
      recordId: id,
      recordLabel: clean.vendorCompany || clean.systemName || id,
      action: 'update',
      summary: `Updated ${changedFields.length} field(s) on Vendor "${clean.vendorCompany || clean.systemName || id}"`,
      changedFields,
    });
  } catch (err) {
    if (err instanceof StaleRecordConflictError) throw err;
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteVendor(record: VendorRecord): Promise<void> {
  const path = `vendors/${record.id}`;
  try {
    await deleteDoc(doc(db, 'vendors', record.id));
    await createAuditEntry({
      entityType: 'vendor',
      recordId: record.id,
      recordLabel: record.vendorCompany || record.systemName || record.id,
      action: 'delete',
      summary: `Deleted Vendor "${record.vendorCompany || record.systemName || record.id}"`,
      changedFields: [],
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Admin Only — Lookup Lists (Sheet1)
// ---------------------------------------------------------------------------
export async function saveLookupList(listKey: LookupListKey, items: string[]): Promise<void> {
  const actor = requireActor();
  const cleanItems = Array.from(
    new Set(items.map((item) => clampText(item, 120)).filter((v) => v.length > 0))
  ).slice(0, 100);
  const path = `lookup_lists/${listKey}`;
  try {
    await setDoc(doc(db, 'lookup_lists', listKey), {
      listKey,
      label: DEFAULT_LOOKUPS[listKey].label,
      items: cleanItems,
      workspaceId: WORKSPACE_ID,
      updatedByUid: actor.uid,
      updatedByEmail: actor.email,
      updatedAt: serverTimestamp(),
    });
    await createAuditEntry({
      entityType: 'lookup_list',
      recordId: listKey,
      recordLabel: DEFAULT_LOOKUPS[listKey].label,
      action: 'update',
      summary: `Updated Sheet1 lookup "${DEFAULT_LOOKUPS[listKey].label}" (${cleanItems.length} values)`,
      changedFields: ['items'],
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ---------------------------------------------------------------------------
// Admin Only — Invite Management
// ---------------------------------------------------------------------------
export async function upsertInvite(params: {
  email: string;
  role: UserRole;
  displayName: string;
}): Promise<void> {
  const actor = requireActor();
  const emailLower = params.email.trim().toLowerCase();
  if (!emailLower || !emailLower.includes('@') || emailLower.length > 128) {
    throw new Error('Please enter a valid email address (max 128 characters).');
  }
  const inviteId = emailToDocId(emailLower);
  const path = `invites/${inviteId}`;
  const ref = doc(db, 'invites', inviteId);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await setDoc(
        ref,
        {
          role: params.role,
          status: 'active',
          displayName: clampText(params.displayName, 120),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      await createAuditEntry({
        entityType: 'invite',
        recordId: inviteId,
        recordLabel: emailLower,
        action: 'invite_update',
        summary: `Updated invite for ${emailLower} (role: ${params.role}, status: active)`,
        changedFields: ['role', 'status', 'displayName'],
      });
    } else {
      await setDoc(ref, {
        email: emailLower,
        role: params.role,
        status: 'active',
        displayName: clampText(params.displayName, 120),
        invitedByUid: actor.uid,
        invitedByEmail: actor.email,
        workspaceId: WORKSPACE_ID,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await createAuditEntry({
        entityType: 'invite',
        recordId: inviteId,
        recordLabel: emailLower,
        action: 'invite_create',
        summary: `Invited ${emailLower} as ${params.role}`,
        changedFields: ['email', 'role', 'status'],
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateInviteAccess(
  invite: InviteRecord,
  updates: { role?: UserRole; status?: InviteStatus }
): Promise<void> {
  const path = `invites/${invite.id}`;
  const nextRole = updates.role ?? invite.role;
  const nextStatus = updates.status ?? invite.status;
  try {
    await setDoc(
      doc(db, 'invites', invite.id),
      {
        role: nextRole,
        status: nextStatus,
        displayName: invite.displayName,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    await createAuditEntry({
      entityType: 'invite',
      recordId: invite.id,
      recordLabel: invite.email,
      action: nextStatus === 'revoked' ? 'invite_revoke' : 'invite_update',
      summary: `Set ${invite.email} access to ${nextRole} (${nextStatus})`,
      changedFields: ['role', 'status'],
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// Admin Only — Excel Workbook Import Execution
// ---------------------------------------------------------------------------
export interface ImportSummary {
  integrationsCreated: number;
  integrationsUpdated: number;
  integrationsSkipped: number;
  posUatCreated: number;
  posUatUpdated: number;
  posUatSkipped: number;
  vendorsCreated: number;
  vendorsUpdated: number;
  vendorsSkipped: number;
  lookupsUpdated: number;
}

export async function applyWorkbookImport(params: {
  preview: ParsedWorkbookPreview;
  duplicateMode: DuplicateResolutionMode;
  existingIntegrations: IntegrationRecord[];
  existingPosUat: PosUatRecord[];
  existingVendors: VendorRecord[];
  existingLookups: Record<LookupListKey, string[]>;
}): Promise<ImportSummary> {
  const actor = requireActor();
  const { preview, duplicateMode } = params;

  const existingIntByKey = new Map<string, IntegrationRecord>();
  params.existingIntegrations.forEach((rec) => {
    const k = getIntegrationMatchKey(rec);
    if (k && !existingIntByKey.has(k)) existingIntByKey.set(k, rec);
  });

  const existingUatByKey = new Map<string, PosUatRecord>();
  params.existingPosUat.forEach((rec) => {
    const k = getPosUatMatchKey(rec);
    if (k && !existingUatByKey.has(k)) existingUatByKey.set(k, rec);
  });

  const existingVendorByKey = new Map<string, VendorRecord>();
  params.existingVendors.forEach((rec) => {
    const k = getVendorMatchKey(rec);
    if (k && !existingVendorByKey.has(k)) existingVendorByKey.set(k, rec);
  });

  const summary: ImportSummary = {
    integrationsCreated: 0,
    integrationsUpdated: 0,
    integrationsSkipped: 0,
    posUatCreated: 0,
    posUatUpdated: 0,
    posUatSkipped: 0,
    vendorsCreated: 0,
    vendorsUpdated: 0,
    vendorsSkipped: 0,
    lookupsUpdated: 0,
  };

  type BatchOp = (batch: ReturnType<typeof writeBatch>) => void;
  const ops: BatchOp[] = [];

  // 1. Integrations
  const seenIntKeys = new Set<string>();
  const updatedIntIds = new Set<string>();
  for (const row of preview.integrations.rows) {
    const clean = sanitizeIntegrationFields(row);
    const key = getIntegrationMatchKey(clean);
    const existing = key ? existingIntByKey.get(key) : undefined;
    const isFileDupe = key ? seenIntKeys.has(key) : false;
    if (key) seenIntKeys.add(key);

    if (existing || isFileDupe) {
      if (duplicateMode === 'skip') {
        summary.integrationsSkipped += 1;
        continue;
      }
      if (duplicateMode === 'update' && existing) {
        if (updatedIntIds.has(existing.id)) {
          summary.integrationsSkipped += 1;
          continue;
        }
        updatedIntIds.add(existing.id);
        ops.push((batch) => {
          batch.update(doc(db, 'integrations', existing.id), {
            ...clean,
            version: existing.version + 1,
            updatedByUid: actor.uid,
            updatedByEmail: actor.email,
            updatedAt: serverTimestamp(),
          });
        });
        summary.integrationsUpdated += 1;
        continue;
      }
    }

    const newId = generateSafeDocId('int');
    ops.push((batch) => {
      batch.set(doc(db, 'integrations', newId), {
        ...clean,
        workspaceId: WORKSPACE_ID,
        version: 1,
        createdByUid: actor.uid,
        createdByEmail: actor.email,
        createdAt: serverTimestamp(),
        updatedByUid: actor.uid,
        updatedByEmail: actor.email,
        updatedAt: serverTimestamp(),
      });
    });
    summary.integrationsCreated += 1;
  }

  // 2. POS UAT
  const seenUatKeys = new Set<string>();
  const updatedUatIds = new Set<string>();
  for (const row of preview.posUat.rows) {
    const clean = sanitizePosUatFields(row);
    const key = getPosUatMatchKey(clean);
    const existing = key ? existingUatByKey.get(key) : undefined;
    const isFileDupe = key ? seenUatKeys.has(key) : false;
    if (key) seenUatKeys.add(key);

    if (existing || isFileDupe) {
      if (duplicateMode === 'skip') {
        summary.posUatSkipped += 1;
        continue;
      }
      if (duplicateMode === 'update' && existing) {
        if (updatedUatIds.has(existing.id)) {
          summary.posUatSkipped += 1;
          continue;
        }
        updatedUatIds.add(existing.id);
        const hasLegacyOldInstaller = 'oldInstaller' in (existing as unknown as Record<string, unknown>);
        ops.push((batch) => {
          batch.update(doc(db, 'pos_uat', existing.id), {
            ...clean,
            ...(hasLegacyOldInstaller ? { oldInstaller: deleteField() } : {}),
            version: existing.version + 1,
            updatedByUid: actor.uid,
            updatedByEmail: actor.email,
            updatedAt: serverTimestamp(),
          });
        });
        summary.posUatUpdated += 1;
        continue;
      }
    }

    const newId = generateSafeDocId('uat');
    ops.push((batch) => {
      batch.set(doc(db, 'pos_uat', newId), {
        ...clean,
        workspaceId: WORKSPACE_ID,
        version: 1,
        createdByUid: actor.uid,
        createdByEmail: actor.email,
        createdAt: serverTimestamp(),
        updatedByUid: actor.uid,
        updatedByEmail: actor.email,
        updatedAt: serverTimestamp(),
      });
    });
    summary.posUatCreated += 1;
  }

  // 3. Vendors
  const seenVendorKeys = new Set<string>();
  const updatedVendorIds = new Set<string>();
  for (const row of preview.vendors.rows) {
    const clean = sanitizeVendorFields(row);
    const key = getVendorMatchKey(clean);
    const existing = key ? existingVendorByKey.get(key) : undefined;
    const isFileDupe = key ? seenVendorKeys.has(key) : false;
    if (key) seenVendorKeys.add(key);

    if (existing || isFileDupe) {
      if (duplicateMode === 'skip') {
        summary.vendorsSkipped += 1;
        continue;
      }
      if (duplicateMode === 'update' && existing) {
        if (updatedVendorIds.has(existing.id)) {
          summary.vendorsSkipped += 1;
          continue;
        }
        updatedVendorIds.add(existing.id);
        ops.push((batch) => {
          batch.update(doc(db, 'vendors', existing.id), {
            ...clean,
            version: existing.version + 1,
            updatedByUid: actor.uid,
            updatedByEmail: actor.email,
            updatedAt: serverTimestamp(),
          });
        });
        summary.vendorsUpdated += 1;
        continue;
      }
    }

    const newId = generateSafeDocId('vnd');
    ops.push((batch) => {
      batch.set(doc(db, 'vendors', newId), {
        ...clean,
        workspaceId: WORKSPACE_ID,
        version: 1,
        createdByUid: actor.uid,
        createdByEmail: actor.email,
        createdAt: serverTimestamp(),
        updatedByUid: actor.uid,
        updatedByEmail: actor.email,
        updatedAt: serverTimestamp(),
      });
    });
    summary.vendorsCreated += 1;
  }

  // 4. Sheet1 Lookups (merge unique values)
  (Object.keys(preview.lookups) as LookupListKey[]).forEach((listKey) => {
    const importedValues = preview.lookups[listKey];
    if (!importedValues || importedValues.length === 0) return;
    const merged = Array.from(
      new Set([...(params.existingLookups[listKey] ?? []), ...importedValues])
    ).slice(0, 100);
    ops.push((batch) => {
      batch.set(doc(db, 'lookup_lists', listKey), {
        listKey,
        label: DEFAULT_LOOKUPS[listKey].label,
        items: merged,
        workspaceId: WORKSPACE_ID,
        updatedByUid: actor.uid,
        updatedByEmail: actor.email,
        updatedAt: serverTimestamp(),
      });
    });
    summary.lookupsUpdated += 1;
  });

  // Execute in safe chunks of 200 writes per batch
  const CHUNK_SIZE = 200;
  try {
    for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      const slice = ops.slice(i, i + CHUNK_SIZE);
      slice.forEach((fn) => fn(batch));
      await batch.commit();
    }

    await createAuditEntry({
      entityType: 'import',
      recordId: generateSafeDocId('imp'),
      recordLabel: preview.fileName,
      action: 'import',
      summary: `Imported "${preview.fileName}" (${duplicateMode}): +${summary.integrationsCreated}/${summary.integrationsUpdated} Integration, +${summary.posUatCreated}/${summary.posUatUpdated} POS UAT, +${summary.vendorsCreated}/${summary.vendorsUpdated} Vendors`,
      changedFields: ['Integration', 'POS UAT', 'Vendor Information', 'Sheet1'],
    });

    return summary;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'workbook_import');
  }
}

export interface ClearWorkspaceSummary {
  integrations: number;
  posUat: number;
  vendors: number;
  lookups: number;
  auditLogs: number;
  totalDeleted: number;
}

/**
 * Admin-only full workspace reset.
 * Clears all imported/logged records (integrations, pos_uat, vendors, lookup_lists, audit_logs)
 * in safe 200-doc batches while strictly preserving team invites and member access.
 */
export async function clearAllWorkspaceData(): Promise<ClearWorkspaceSummary> {
  requireActor();

  const summary: ClearWorkspaceSummary = {
    integrations: 0,
    posUat: 0,
    vendors: 0,
    lookups: 0,
    auditLogs: 0,
    totalDeleted: 0,
  };

  try {
    const [intSnap, uatSnap, vndSnap, lkpSnap, logSnap] = await Promise.all([
      getDocs(query(collection(db, 'integrations'), where('workspaceId', '==', WORKSPACE_ID))),
      getDocs(query(collection(db, 'pos_uat'), where('workspaceId', '==', WORKSPACE_ID))),
      getDocs(query(collection(db, 'vendors'), where('workspaceId', '==', WORKSPACE_ID))),
      getDocs(query(collection(db, 'lookup_lists'), where('workspaceId', '==', WORKSPACE_ID))),
      getDocs(query(collection(db, 'audit_logs'), where('workspaceId', '==', WORKSPACE_ID))),
    ]);

    summary.integrations = intSnap.size;
    summary.posUat = uatSnap.size;
    summary.vendors = vndSnap.size;
    summary.lookups = lkpSnap.size;
    summary.auditLogs = logSnap.size;

    const allRefs = [
      ...intSnap.docs.map((d) => d.ref),
      ...uatSnap.docs.map((d) => d.ref),
      ...vndSnap.docs.map((d) => d.ref),
      ...lkpSnap.docs.map((d) => d.ref),
      ...logSnap.docs.map((d) => d.ref),
    ];

    summary.totalDeleted = allRefs.length;

    const CHUNK_SIZE = 200;
    for (let i = 0; i < allRefs.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      allRefs.slice(i, i + CHUNK_SIZE).forEach((ref) => {
        batch.delete(ref);
      });
      await batch.commit();
    }

    return summary;
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, 'workspace_clear');
  }
}
