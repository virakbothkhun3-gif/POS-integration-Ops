import { useState } from 'react';
import {
  Check,
  Database,
  Lock,
  Plus,
  Shield,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  DEFAULT_LOOKUPS,
  formatActorLabel,
  formatTimestamp,
  type InviteRecord,
  type LookupListKey,
  type LookupListRecord,
  type MemberRecord,
  type UserRole,
} from '../types/pos';
import {
  saveLookupList,
  updateInviteAccess,
  upsertInvite,
} from '../services/posRepository';

interface TeamAccessViewProps {
  role: UserRole;
  currentEmail: string;
  invites: InviteRecord[];
  members: MemberRecord[];
  lookupRecords: Record<LookupListKey, LookupListRecord>;
  hasWorkspaceData: boolean;
  onOpenClearData: () => void;
  onNotify: (msg: string) => void;
}

const LOOKUP_KEYS: LookupListKey[] = [
  'system_teams',
  'installers',
  'test_statuses',
  'integration_methods',
];

export function TeamAccessView({
  role,
  currentEmail,
  invites,
  members,
  lookupRecords,
  hasWorkspaceData,
  onOpenClearData,
  onNotify,
}: TeamAccessViewProps) {
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('user');
  const [submittingInvite, setSubmittingInvite] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);

  const [selectedLookup, setSelectedLookup] = useState<LookupListKey>('test_statuses');
  const [newLookupValue, setNewLookupValue] = useState('');
  const [savingLookup, setSavingLookup] = useState(false);

  const isAdmin = role === 'admin';

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setSubmittingInvite(true);
    setInviteError(null);
    try {
      await upsertInvite({
        email: inviteEmail,
        role: inviteRole,
        displayName: inviteName,
      });
      onNotify(`Invite saved for ${inviteEmail.trim().toLowerCase()} (${inviteRole}).`);
      setInviteEmail('');
      setInviteName('');
      setInviteRole('user');
    } catch (err) {
      setInviteError(err instanceof Error ? err.message : 'Unable to save invite.');
    } finally {
      setSubmittingInvite(false);
    }
  };

  const handleAddLookupItem = async () => {
    if (!isAdmin) return;
    const val = newLookupValue.trim();
    if (!val) return;
    setSavingLookup(true);
    try {
      const current = lookupRecords[selectedLookup]?.items ?? [];
      await saveLookupList(selectedLookup, [...current, val]);
      setNewLookupValue('');
      onNotify(`Added "${val}" to ${DEFAULT_LOOKUPS[selectedLookup].label}.`);
    } finally {
      setSavingLookup(false);
    }
  };

  const handleRemoveLookupItem = async (itemToRemove: string) => {
    if (!isAdmin) return;
    setSavingLookup(true);
    try {
      const current = lookupRecords[selectedLookup]?.items ?? [];
      await saveLookupList(
        selectedLookup,
        current.filter((item) => item !== itemToRemove)
      );
      onNotify(`Removed "${itemToRemove}" from ${DEFAULT_LOOKUPS[selectedLookup].label}.`);
    } finally {
      setSavingLookup(false);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="text-xs font-mono font-medium text-[var(--brand)]">
            Invite-Only Governance · Sheet1 Reference Lists
          </div>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-[var(--text)]">
            Team Access &amp; Lookup Lists
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-3)] max-w-2xl leading-relaxed">
            Registration is invite-only. Users can view records and add new entries; only Admins can
            edit or delete existing records, manage team invites, lookup lists, and workbook
            imports.
          </p>
        </div>

        <div className="neu-well rounded-2xl px-4 py-2.5 text-xs text-[var(--text-2)] font-mono max-w-full break-all sm:break-normal sm:shrink-0">
          Signed in: {currentEmail} · Role:{' '}
          <strong className="text-[var(--brand)]">{role}</strong>
        </div>
      </div>

      {/* Non-admin read-only notice */}
      {!isAdmin ? (
        <div className="neu-card p-5 sm:p-7 flex items-start gap-3.5 sm:gap-4">
          <span
            aria-hidden="true"
            className="neu-well-deep w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center text-[var(--wait)] shrink-0"
          >
            <Lock className="w-5 h-5" />
          </span>
          <div className="space-y-1.5 min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-[var(--text)]">
              Standard Team Member Access
            </h2>
            <p className="text-sm text-[var(--text-3)] leading-relaxed">
              Your account has <strong className="text-[var(--text)]">User</strong> permissions: you
              can view records, add new Integration, POS UAT, and Vendor entries, export Excel
              workbooks, and inspect audit history. Editing or deleting existing records, managing
              team invitations, Sheet1 lookup lists, and bulk workbook imports are restricted to
              workspace Admins.
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Invite Form + Active Invites Table */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Invite Teammate Form */}
            <form
              onSubmit={(e) => void handleInviteSubmit(e)}
              className="lg:col-span-5 neu-card p-5 sm:p-7 space-y-4 sm:space-y-5 h-fit"
            >
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="neu-well-deep w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center text-[var(--brand)] shrink-0"
                >
                  <UserPlus className="w-5 h-5" />
                </span>
                <h2 className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-[var(--text)]">
                  Invite Team Member
                </h2>
              </div>
              <p className="text-xs text-[var(--text-3)] leading-relaxed">
                Add a teammate’s Google email address to grant invite-only access. They can sign in
                immediately using that account—no public sign-up is permitted.
              </p>

              {inviteError && (
                <p
                  role="alert"
                  className="text-xs font-medium text-[var(--accent)] neu-well-deep rounded-2xl p-3.5"
                >
                  {inviteError}
                </p>
              )}

              <div className="space-y-1.5">
                <label htmlFor="invite_email" className="text-xs font-bold text-[var(--text-2)] pl-1">
                  Email Address
                </label>
                <input
                  id="invite_email"
                  type="email"
                  required
                  maxLength={128}
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="teammate@company.com"
                  className="neu-input w-full min-h-[46px] px-4 py-2.5 text-base sm:text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="invite_name" className="text-xs font-bold text-[var(--text-2)] pl-1">
                  Display Name (optional)
                </label>
                <input
                  id="invite_name"
                  type="text"
                  maxLength={120}
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="Operations Engineer"
                  className="neu-input w-full min-h-[46px] px-4 py-2.5 text-base sm:text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="invite_role" className="text-xs font-bold text-[var(--text-2)] pl-1">
                  Workspace Role
                </label>
                <select
                  id="invite_role"
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as UserRole)}
                  className="neu-input w-full min-h-[46px] px-4 py-2.5 text-base sm:text-sm cursor-pointer"
                >
                  <option value="user">User (View &amp; Add New Records)</option>
                  <option value="admin">Admin (Full Access, Edit/Delete, Imports &amp; Team)</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={submittingInvite}
                className="neu-btn-primary w-full min-h-[48px] inline-flex items-center justify-center gap-2 py-3 px-5 text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                {submittingInvite ? 'Saving Invite…' : 'Authorize Email Access'}
              </button>
            </form>

            {/* Invited Directory & Active Members */}
            <div className="lg:col-span-7 space-y-6 sm:space-y-8">
              <div className="neu-card p-5 sm:p-7 space-y-4 sm:space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="neu-well-deep w-10 h-10 rounded-xl flex items-center justify-center text-[var(--brand)] shrink-0"
                    >
                      <Shield className="w-4 h-4" />
                    </span>
                    <h2 className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-[var(--text)]">
                      Invited Accounts ({invites.length + 1})
                    </h2>
                  </div>
                  <span className="text-xs text-[var(--text-3)]">Database-enforced allowlist</span>
                </div>

                <div className="neu-well rounded-[20px] sm:rounded-[24px] px-4 sm:px-5 py-2 divide-y divide-[var(--line)] text-sm">
                  {/* Primary Bootstrapped Admin Row */}
                  <div className="py-3.5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2">
                    <div className="min-w-0">
                      <div className="font-mono text-xs font-bold text-[var(--text)] break-all sm:break-normal">
                        {BOOTSTRAP_ADMIN_EMAIL}
                      </div>
                      <div className="text-xs text-[var(--text-3)]">
                        Primary Workspace Admin · Permanent bootstrap owner
                      </div>
                    </div>
                    <span className="font-mono text-xs text-[var(--ok-text)] font-bold shrink-0">
                      admin · active
                    </span>
                  </div>

                  {invites.length === 0 ? (
                    <div className="py-5 text-xs text-[var(--text-3)] leading-relaxed">
                      No additional teammates invited yet. Add an email above to invite your team.
                    </div>
                  ) : (
                    invites.map((inv) => (
                      <div
                        key={inv.id}
                        className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="font-mono text-xs font-semibold text-[var(--text)] break-all sm:truncate">
                            {inv.email}
                          </div>
                          <div className="text-xs text-[var(--text-3)]">
                            {inv.displayName || 'Invited teammate'} · Invited{' '}
                            {formatTimestamp(inv.createdAt)}
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <select
                            aria-label={`Role for ${inv.email}`}
                            value={inv.role}
                            onChange={(e) =>
                              void updateInviteAccess(inv, { role: e.target.value as UserRole }).then(
                                () => onNotify(`Updated ${inv.email} role to ${e.target.value}.`)
                              )
                            }
                            className="neu-input min-h-[44px] px-3.5 py-2 text-sm sm:text-xs font-semibold cursor-pointer"
                          >
                            <option value="user">user</option>
                            <option value="admin">admin</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => {
                              const nextStatus = inv.status === 'active' ? 'revoked' : 'active';
                              void updateInviteAccess(inv, { status: nextStatus }).then(() =>
                                onNotify(
                                  `${inv.email} access ${nextStatus === 'revoked' ? 'revoked' : 'restored'}.`
                                )
                              );
                            }}
                            className={`neu-btn min-h-[44px] px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                              inv.status === 'active' ? 'text-[var(--accent)]' : 'text-[var(--ok-text)]'
                            }`}
                          >
                            {inv.status === 'active' ? 'Revoke' : 'Restore'}
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Active Signed-In Sessions Directory */}
              <div className="neu-card p-5 sm:p-7 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base sm:text-lg font-extrabold tracking-tight text-[var(--text)]">
                    Signed-In Members ({members.length})
                  </h3>
                  <span className="text-xs text-[var(--text-3)] shrink-0">Last activity</span>
                </div>
                <div className="neu-well rounded-[20px] sm:rounded-[24px] px-4 sm:px-5 py-2 divide-y divide-[var(--line)] text-xs">
                  {members.length === 0 ? (
                    <div className="py-4 text-[var(--text-3)]">No member profiles synced yet.</div>
                  ) : (
                    members.map((m) => (
                      <div
                        key={m.id}
                        className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4"
                      >
                        <div className="min-w-0 flex flex-wrap items-center gap-x-2">
                          <span className="font-semibold text-[var(--text)]">
                            {m.displayName || formatActorLabel(m.email)}
                          </span>
                          <span className="text-[var(--text-3)]" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-mono text-[var(--text-2)] break-all sm:break-normal">
                            {formatActorLabel(m.email, m.displayName)}
                          </span>
                        </div>
                        <div className="font-mono text-[11px] sm:text-xs text-[var(--text-3)] shrink-0">
                          {m.role} · {formatTimestamp(m.lastSeenAt)}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Sheet1 Lookup Lists Manager (Admin Only) */}
          <section className="neu-card p-5 sm:p-7 space-y-5 sm:space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-[var(--text)]">
                  Sheet1 Lookup Lists
                </h2>
                <p className="text-xs text-[var(--text-3)] leading-relaxed">
                  Values configured here power form suggestions and export directly to Sheet1.
                </p>
              </div>
              <div className="neu-well rounded-2xl p-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {LOOKUP_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedLookup(key)}
                    className={`min-h-[42px] px-3.5 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                      selectedLookup === key
                        ? 'neu-btn text-[var(--brand)]'
                        : 'rounded-xl text-[var(--text-3)] hover:text-[var(--text)] transition-colors'
                    }`}
                  >
                    {DEFAULT_LOOKUPS[key].label} ({lookupRecords[key]?.items.length ?? 0})
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 max-w-xl">
              <input
                type="text"
                maxLength={120}
                value={newLookupValue}
                onChange={(e) => setNewLookupValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleAddLookupItem();
                  }
                }}
                placeholder={`Add value to ${DEFAULT_LOOKUPS[selectedLookup].label}…`}
                className="neu-input flex-1 min-h-[46px] px-4 py-2.5 text-base sm:text-sm"
              />
              <button
                type="button"
                disabled={savingLookup || !newLookupValue.trim()}
                onClick={() => void handleAddLookupItem()}
                className="neu-btn-primary min-h-[46px] inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-sm font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </div>

            <div className="neu-well rounded-[20px] sm:rounded-[24px] px-4 sm:px-5 py-2 divide-y divide-[var(--line)]">
              {(lookupRecords[selectedLookup]?.items ?? []).length === 0 ? (
                <div className="py-5 text-xs text-[var(--text-3)] leading-relaxed">
                  No lookup values in {DEFAULT_LOOKUPS[selectedLookup].label} yet. Add values above
                  or import Sheet1 from your workbook.
                </div>
              ) : (
                (lookupRecords[selectedLookup]?.items ?? []).map((item) => (
                  <div
                    key={item}
                    className="py-2.5 sm:py-3 flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="font-medium text-[var(--text)] break-words min-w-0">
                      {item}
                    </span>
                    <button
                      type="button"
                      disabled={savingLookup}
                      onClick={() => void handleRemoveLookupItem(item)}
                      aria-label={`Remove ${item}`}
                      className="neu-btn w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-3)] hover:text-[var(--accent)] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Workspace Data Reset (Admin Only) */}
          <section className="neu-card p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-5">
            <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
              <span
                aria-hidden="true"
                className="neu-well-deep w-11 h-11 rounded-2xl flex items-center justify-center text-[var(--accent)] shrink-0"
              >
                <Trash2 className="w-5 h-5" />
              </span>
              <div className="space-y-1 min-w-0">
                <h2 className="font-display text-base sm:text-lg font-extrabold tracking-tight text-[var(--text)]">
                  Reset Workspace Data
                </h2>
                <p className="text-xs text-[var(--text-3)] leading-relaxed max-w-2xl">
                  Remove all imported Integration, POS UAT, Vendor Information, Sheet1 lookups, and
                  activity logs to return the tracker to a completely blank state. Team invites and
                  Admin access remain preserved.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={!hasWorkspaceData}
              onClick={onOpenClearData}
              className="neu-btn-danger w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-4 h-4" />
              {hasWorkspaceData ? 'Clear All Data' : 'Workspace Already Blank'}
            </button>
          </section>
        </>
      )}

      {/* Supabase Handoff Documentation Summary */}
      <section className="neu-card p-5 sm:p-7 flex items-start gap-3.5 sm:gap-4">
        <span
          aria-hidden="true"
          className="neu-well-deep w-11 h-11 rounded-2xl flex items-center justify-center text-[var(--ok-text)] shrink-0"
        >
          <Database className="w-5 h-5" />
        </span>
        <div className="space-y-2 min-w-0">
          <h2 className="font-display text-base sm:text-lg font-extrabold tracking-tight text-[var(--text)]">
            Supabase Postgres &amp; RLS Handoff Artifacts
          </h2>
          <p className="text-xs text-[var(--text-3)] leading-relaxed max-w-3xl break-words">
            This workspace runs live on Firebase Auth and Firestore with database-enforced invite-only
            rules. When deploying to your own Supabase project, apply{' '}
            <span className="font-mono font-medium text-[var(--text)] break-all">supabase/schema.sql</span> (all 7 tables,
            text MID/TID/Serial columns, optimistic version triggers, invite-only signup trigger, and
            Row Level Security policies) and configure{' '}
            <span className="font-mono font-medium text-[var(--text)] break-all">VITE_SUPABASE_URL</span>,{' '}
            <span className="font-mono font-medium text-[var(--text)] break-all">VITE_SUPABASE_PUBLISHABLE_KEY</span>, and
            server-only{' '}
            <span className="font-mono font-medium text-[var(--text)] break-all">SUPABASE_SERVICE_ROLE_KEY</span> per{' '}
            <span className="font-mono font-medium text-[var(--text)] break-all">supabase/SUPABASE_SETUP.md</span>.
          </p>
        </div>
      </section>
    </div>
  );
}
