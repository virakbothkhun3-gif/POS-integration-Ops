import type { Timestamp } from 'firebase/firestore';

export const WORKSPACE_ID = 'pos_ops_main' as const;
export const BOOTSTRAP_ADMIN_EMAIL = 'khunvbgrizz@gmail.com';

export type UserRole = 'admin' | 'user';
export type InviteStatus = 'active' | 'revoked';
export type ActiveSection = 'overview' | 'integration' | 'pos_uat' | 'merchant_vip' | 'vendors' | 'team';

export type LookupListKey =
  | 'system_teams'
  | 'installers'
  | 'test_statuses'
  | 'integration_methods';

export interface BaseAuditMeta {
  workspaceId: typeof WORKSPACE_ID;
  version: number;
  createdByUid: string;
  createdByEmail: string;
  createdAt: Timestamp | null;
  updatedByUid: string;
  updatedByEmail: string;
  updatedAt: Timestamp | null;
}

export interface IntegrationFields {
  no: string;
  month: string;
  posType: string;
  outletName: string;
  address: string;
  mid: string;
  tid: string;
  location: string;
  serviceType: string;
  merchantType: string;
  systemCompany: string;
  status: string;
  accountName: string;
  integratedDate: string;
  groupTelegram: string;
  remark: string;
}

export interface IntegrationRecord extends IntegrationFields, BaseAuditMeta {
  id: string;
}

export interface PosUatFields {
  no: string;
  serialNumber: string;
  mid: string;
  terminalType: string;
  terminalName: string;
  systemName: string;
  posTestStatus: string;
  posType: string;
  testingReason: string;
  integrationMethod: string;
  installDate: string;
  returnDate: string;
  installBy: string;
  telegramGroupChannel: string;
  remarks: string;
}

export interface PosUatRecord extends PosUatFields, BaseAuditMeta {
  id: string;
}

export interface VendorFields {
  vendorCompany: string;
  supportedTerminalTypes: string;
  remarks: string;
  systemName: string;
  contactPersonNumber: string;
  terminalSupport: string;
  integrationMethod: string;
}

export interface VendorRecord extends VendorFields, BaseAuditMeta {
  id: string;
}

export interface MerchantVipReviewFields {
  merchantName: string;
  branchName: string;
  reviewerName: string;
  rating: number;
  reviewText: string;
  reviewDate: string;
}

export interface MerchantVipReviewRecord extends MerchantVipReviewFields {
  id: string;
  workspaceId: typeof WORKSPACE_ID;
  createdByUid: string;
  createdByEmail: string;
  createdAt: Timestamp | null;
}

export interface LookupListRecord {
  id: LookupListKey;
  listKey: LookupListKey;
  label: string;
  items: string[];
  workspaceId: typeof WORKSPACE_ID;
  updatedByUid: string;
  updatedByEmail: string;
  updatedAt: Timestamp | null;
}

export interface InviteRecord {
  id: string;
  email: string;
  role: UserRole;
  status: InviteStatus;
  displayName: string;
  invitedByUid: string;
  invitedByEmail: string;
  workspaceId: typeof WORKSPACE_ID;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface MemberRecord {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  workspaceId: typeof WORKSPACE_ID;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  lastSeenAt: Timestamp | null;
}

export type AuditEntityType =
  | 'integration'
  | 'pos_uat'
  | 'vendor'
  | 'lookup_list'
  | 'invite'
  | 'import';

export type AuditAction =
  | 'create'
  | 'update'
  | 'delete'
  | 'import'
  | 'invite_create'
  | 'invite_update'
  | 'invite_revoke';

export interface AuditLogRecord {
  id: string;
  entityType: AuditEntityType;
  recordId: string;
  recordLabel: string;
  action: AuditAction;
  summary: string;
  changedFields: string[];
  actorUid: string;
  actorEmail: string;
  workspaceId: typeof WORKSPACE_ID;
  createdAt: Timestamp | null;
}

export const SERVICE_TYPE_OPTIONS = [
  'Serial Port - USB',
  'Bluetooth',
  'IP - Wireless',
] as const;

export const POS_TYPE_OPTIONS = [
  'Wizar POS Q2 Pro',
  'Wizar POS Q2_USB',
] as const;

export const TERMINAL_TYPE_OPTIONS = [
  'Wizar POS Q2_USB',
  'Wizar POS Q2 Pro',
] as const;

export const INTEGRATION_METHOD_OPTIONS = [
  'Serial - USB',
  'IP',
  'Dock',
] as const;

export interface ColumnDef<T> {
  key: keyof T & string;
  label: string;
  mono?: boolean;
  defaultVisible?: boolean;
  maxLength: number;
  lookupKey?: LookupListKey;
  staticOptions?: readonly string[];
  isDate?: boolean;
  isStatus?: boolean;
  multiline?: boolean;
  hideInForm?: boolean;
}

export const INTEGRATION_COLUMNS: ColumnDef<IntegrationFields>[] = [
  { key: 'month', label: 'MONTH', defaultVisible: true, maxLength: 40 },
  {
    key: 'posType',
    label: 'POS TYPE',
    defaultVisible: true,
    maxLength: 120,
    staticOptions: POS_TYPE_OPTIONS,
  },
  { key: 'outletName', label: 'OUTLET NAME', defaultVisible: true, maxLength: 200 },
  { key: 'address', label: 'ADDRESS', defaultVisible: false, maxLength: 500, multiline: true },
  { key: 'mid', label: 'MID', mono: true, defaultVisible: true, maxLength: 80 },
  { key: 'tid', label: 'TID', mono: true, defaultVisible: true, maxLength: 80 },
  { key: 'location', label: 'LOCATION', defaultVisible: false, maxLength: 160 },
  {
    key: 'serviceType',
    label: 'SERVICE TYPE',
    defaultVisible: true,
    maxLength: 120,
    staticOptions: SERVICE_TYPE_OPTIONS,
  },
  { key: 'merchantType', label: 'MERCHANT TYPE', defaultVisible: false, maxLength: 120 },
  { key: 'systemCompany', label: 'SYSTEM COMPANY', defaultVisible: true, maxLength: 160, lookupKey: 'system_teams' },
  { key: 'status', label: 'STATUS', defaultVisible: true, maxLength: 120, lookupKey: 'test_statuses', isStatus: true },
  { key: 'accountName', label: 'ACCOUNT NAME', defaultVisible: false, maxLength: 160 },
  { key: 'integratedDate', label: 'INTEGRATED DATE', mono: true, defaultVisible: true, maxLength: 40, isDate: true },
  { key: 'groupTelegram', label: 'GROUP TELEGRAM', defaultVisible: false, maxLength: 200 },
  { key: 'remark', label: 'REMARK', defaultVisible: false, maxLength: 1000, multiline: true },
];

export const POS_UAT_COLUMNS: ColumnDef<PosUatFields>[] = [
  { key: 'serialNumber', label: 'Serial Number', mono: true, defaultVisible: true, maxLength: 100 },
  { key: 'mid', label: 'MID', mono: true, defaultVisible: true, maxLength: 80 },
  {
    key: 'terminalType',
    label: 'Terminal Type',
    defaultVisible: true,
    maxLength: 120,
    staticOptions: TERMINAL_TYPE_OPTIONS,
  },
  { key: 'terminalName', label: 'Terminal Name', defaultVisible: true, maxLength: 160 },
  { key: 'systemName', label: 'System Name', defaultVisible: true, maxLength: 160, lookupKey: 'system_teams' },
  { key: 'posTestStatus', label: 'POS Test Status', defaultVisible: true, maxLength: 120, lookupKey: 'test_statuses', isStatus: true },
  {
    key: 'posType',
    label: 'POS Type',
    defaultVisible: false,
    maxLength: 120,
  },
  { key: 'testingReason', label: 'Testing Reason', defaultVisible: false, maxLength: 300, multiline: true },
  {
    key: 'integrationMethod',
    label: 'Integration Method',
    defaultVisible: true,
    maxLength: 120,
    lookupKey: 'integration_methods',
    staticOptions: INTEGRATION_METHOD_OPTIONS,
  },
  { key: 'installDate', label: 'Install Date', mono: true, defaultVisible: true, maxLength: 40, isDate: true, hideInForm: true },
  { key: 'returnDate', label: 'Return Date', mono: true, defaultVisible: false, maxLength: 40, isDate: true, hideInForm: true },
  { key: 'installBy', label: 'Install by', defaultVisible: true, maxLength: 120, lookupKey: 'installers' },
  { key: 'telegramGroupChannel', label: 'Telegram - Group / Channel', defaultVisible: false, maxLength: 200 },
  { key: 'remarks', label: 'Remarks', defaultVisible: false, maxLength: 1000, multiline: true },
];

export const VENDOR_COLUMNS: ColumnDef<VendorFields>[] = [
  { key: 'vendorCompany', label: 'Vendor / Company', defaultVisible: true, maxLength: 200 },
  { key: 'systemName', label: 'System Name', defaultVisible: true, maxLength: 160, lookupKey: 'system_teams' },
  { key: 'supportedTerminalTypes', label: 'Supported Terminal Types', defaultVisible: true, maxLength: 300 },
  { key: 'terminalSupport', label: 'Terminal Support', defaultVisible: true, maxLength: 240 },
  { key: 'integrationMethod', label: 'Integration Method', defaultVisible: true, maxLength: 160, lookupKey: 'integration_methods' },
  { key: 'contactPersonNumber', label: 'Contact Person & Number', mono: true, defaultVisible: true, maxLength: 240 },
  { key: 'remarks', label: 'Remarks', defaultVisible: true, maxLength: 1000, multiline: true },
];

export const DEFAULT_LOOKUPS: Record<LookupListKey, { label: string; items: string[] }> = {
  system_teams: {
    label: 'System Teams',
    items: [],
  },
  installers: {
    label: 'Installers',
    items: [],
  },
  test_statuses: {
    label: 'Test Statuses',
    items: ['LIVE', 'Pending under Development', 'Returned'],
  },
  integration_methods: {
    label: 'Integration Methods',
    items: [],
  },
};

export const EMPTY_INTEGRATION_FIELDS: IntegrationFields = {
  no: '',
  month: '',
  posType: '',
  outletName: '',
  address: '',
  mid: '',
  tid: '',
  location: '',
  serviceType: '',
  merchantType: '',
  systemCompany: '',
  status: '',
  accountName: '',
  integratedDate: '',
  groupTelegram: '',
  remark: '',
};

export const EMPTY_POS_UAT_FIELDS: PosUatFields = {
  no: '',
  serialNumber: '',
  mid: '',
  terminalType: '',
  terminalName: '',
  systemName: '',
  posTestStatus: '',
  posType: '',
  testingReason: '',
  integrationMethod: '',
  installDate: '',
  returnDate: '',
  installBy: '',
  telegramGroupChannel: '',
  remarks: '',
};

export const EMPTY_VENDOR_FIELDS: VendorFields = {
  vendorCompany: '',
  supportedTerminalTypes: '',
  remarks: '',
  systemName: '',
  contactPersonNumber: '',
  terminalSupport: '',
  integrationMethod: '',
};

export const STAFF_EMAIL_DOMAIN = '@staff.pos-ops.local';
export const STAFF_ADMIN_SLUG = 'khun_virakboth';
export const STAFF_ADMIN_EMAIL =
  'khun_virakboth.a959460b5841552ddb98f8b4@staff.pos-ops.local';

export function isKhunVirakbothAdmin(
  email?: string | null,
  role?: UserRole | null
): boolean {
  if (role !== 'admin') return false;
  const lower = (email ?? '').trim().toLowerCase();
  return lower === STAFF_ADMIN_EMAIL || lower === BOOTSTRAP_ADMIN_EMAIL;
}

export function isStaffInternalEmail(email?: string | null): boolean {
  return typeof email === 'string' && email.trim().toLowerCase().endsWith(STAFF_EMAIL_DOMAIN);
}

export function formatActorLabel(email?: string | null, displayName?: string | null): string {
  const cleanName = typeof displayName === 'string' ? displayName.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim() : '';
  if (isStaffInternalEmail(cleanEmail)) {
    if (cleanName) return cleanName;
    const localPart = cleanEmail.slice(0, -STAFF_EMAIL_DOMAIN.length);
    const slug = localPart.split('.')[0] || localPart;
    return slug.replace(/_/g, ' ').toUpperCase();
  }
  return cleanEmail || cleanName || 'Unknown';
}

export function emailToDocId(email: string): string {
  return email.trim().toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 128);
}

export function clampText(value: unknown, maxLen: number): string {
  if (value === null || value === undefined) return '';
  const str = String(value).trim();
  return str.length > maxLen ? str.slice(0, maxLen) : str;
}

export function sanitizeIntegrationFields(input: Partial<IntegrationFields>): IntegrationFields {
  return {
    no: clampText(input.no, 40),
    month: clampText(input.month, 40),
    posType: clampText(input.posType, 120),
    outletName: clampText(input.outletName, 200),
    address: clampText(input.address, 500),
    mid: clampText(input.mid, 80),
    tid: clampText(input.tid, 80),
    location: clampText(input.location, 160),
    serviceType: clampText(input.serviceType, 120),
    merchantType: clampText(input.merchantType, 120),
    systemCompany: clampText(input.systemCompany, 160),
    status: clampText(input.status, 120),
    accountName: clampText(input.accountName, 160),
    integratedDate: clampText(input.integratedDate, 40),
    groupTelegram: clampText(input.groupTelegram, 200),
    remark: clampText(input.remark, 1000),
  };
}

export function sanitizePosUatFields(input: Partial<PosUatFields>): PosUatFields {
  return {
    no: clampText(input.no, 40),
    serialNumber: clampText(input.serialNumber, 100),
    mid: clampText(input.mid, 80),
    terminalType: clampText(input.terminalType, 120),
    terminalName: clampText(input.terminalName, 160),
    systemName: clampText(input.systemName, 160),
    posTestStatus: clampText(input.posTestStatus, 120),
    posType: clampText(input.posType, 120),
    testingReason: clampText(input.testingReason, 300),
    integrationMethod: clampText(input.integrationMethod, 120),
    installDate: clampText(input.installDate, 40),
    returnDate: clampText(input.returnDate, 40),
    installBy: clampText(input.installBy, 120),
    telegramGroupChannel: clampText(input.telegramGroupChannel, 200),
    remarks: clampText(input.remarks, 1000),
  };
}

export function sanitizeVendorFields(input: Partial<VendorFields>): VendorFields {
  return {
    vendorCompany: clampText(input.vendorCompany, 200),
    supportedTerminalTypes: clampText(input.supportedTerminalTypes, 300),
    remarks: clampText(input.remarks, 1000),
    systemName: clampText(input.systemName, 160),
    contactPersonNumber: clampText(input.contactPersonNumber, 240),
    terminalSupport: clampText(input.terminalSupport, 240),
    integrationMethod: clampText(input.integrationMethod, 160),
  };
}

export function sanitizeMerchantVipReviewFields(
  input: Partial<MerchantVipReviewFields>
): MerchantVipReviewFields {
  const rawRating = Number(input.rating ?? 5);
  const clampedRating = Number.isFinite(rawRating)
    ? Math.max(1, Math.min(5, Math.round(rawRating)))
    : 5;
  return {
    merchantName: clampText(input.merchantName || 'BROWN Coffee and Bakery', 160),
    branchName: clampText(input.branchName, 160),
    reviewerName: clampText(input.reviewerName, 120),
    rating: clampedRating,
    reviewText: clampText(input.reviewText, 1200),
    reviewDate: clampText(input.reviewDate, 40),
  };
}

export function generateSafeDocId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '')
      : `${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
  return `${prefix}_${randomPart}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
}

export function formatTimestamp(ts: Timestamp | null | undefined): string {
  if (!ts) return '—';
  try {
    const d = ts.toDate();
    return new Intl.DateTimeFormat('en-GB', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return '—';
  }
}

export type DuplicateResolutionMode = 'skip' | 'update' | 'create_new';

export interface ParsedWorkbookPreview {
  fileName: string;
  detectedSheets: string[];
  integrations: {
    rows: IntegrationFields[];
    duplicateIndices: number[];
    dateConversions: number;
    skippedEmptyRows: number;
  };
  posUat: {
    rows: PosUatFields[];
    duplicateIndices: number[];
    dateConversions: number;
    skippedEmptyRows: number;
  };
  vendors: {
    rows: VendorFields[];
    duplicateIndices: number[];
    skippedEmptyRows: number;
  };
  lookups: Partial<Record<LookupListKey, string[]>>;
  warnings: string[];
}
