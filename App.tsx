import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Cpu,
  Crown,
  Download,
  Gamepad2,
  LayoutDashboard,
  LogOut,
  Menu,
  Pin,
  PinOff,
  ShieldCheck,
  Snowflake,
  Table2,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  Waves,
  X,
} from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGate } from './components/AuthGate';
import { OverviewView, type OverviewNavPreset } from './components/OverviewView';
import { DataTableView, type TableFilterConfig } from './components/DataTableView';
import { RecordDrawer } from './components/RecordDrawer';
import { ExcelImportModal } from './components/ExcelImportModal';
import { ClearDataModal } from './components/ClearDataModal';
import { TeamAccessView } from './components/TeamAccessView';
import { MerchantVipView, countVipDirectoryOutlets } from './components/MerchantVipView';
import { SeasonOverlay, type SeasonTheme } from './components/SeasonOverlay';
import { ThemeSwitch } from './components/ThemeSwitch';
import { OpsQuickTooltipDock } from './components/OpsQuickTooltipDock';
import { exportWorkbookXlsx } from './lib/excel';
import {
  getClickSoundEnabled,
  installGlobalClickSound,
  playClickSound,
  setClickSoundEnabled,
} from './lib/clickSound';
import {
  getTelegramWebApp,
  initTelegramMiniApp,
  syncTelegramChromeColors,
  triggerTelegramHaptic,
} from './lib/telegramMiniApp';
import {
  createIntegration,
  createPosUat,
  createVendor,
  deleteIntegration,
  deletePosUat,
  deleteVendor,
  subscribeAuditLogs,
  subscribeIntegrations,
  subscribeInvites,
  subscribeLookupLists,
  subscribeMembers,
  subscribePosUat,
  subscribeVendors,
  updateIntegration,
  updatePosUat,
  updateVendor,
  type ClearWorkspaceSummary,
  type ImportSummary,
} from './services/posRepository';
import {
  DEFAULT_LOOKUPS,
  EMPTY_INTEGRATION_FIELDS,
  EMPTY_POS_UAT_FIELDS,
  EMPTY_VENDOR_FIELDS,
  INTEGRATION_COLUMNS,
  POS_TYPE_OPTIONS,
  POS_UAT_COLUMNS,
  SERVICE_TYPE_OPTIONS,
  VENDOR_COLUMNS,
  WORKSPACE_ID,
  formatActorLabel,
  isKhunVirakbothAdmin,
  type ActiveSection,
  type AuditLogRecord,
  type IntegrationFields,
  type IntegrationRecord,
  type InviteRecord,
  type LookupListKey,
  type LookupListRecord,
  type MemberRecord,
  type PosUatFields,
  type PosUatRecord,
  type VendorFields,
  type VendorRecord,
} from './types/pos';

type DrawerTarget =
  | {
      type: 'integration';
      mode: 'create' | 'edit';
      record: IntegrationRecord | null;
      prefill?: Partial<IntegrationFields>;
    }
  | { type: 'pos_uat'; mode: 'create' | 'edit'; record: PosUatRecord | null }
  | { type: 'vendor'; mode: 'create' | 'edit'; record: VendorRecord | null }
  | null;

type PinnedEntityType = 'integration' | 'pos_uat' | 'vendor';

interface PinnedRef {
  type: PinnedEntityType;
  id: string;
}

const NAV_ITEMS: {
  id: ActiveSection;
  label: string;
  mobileLabel: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'overview', label: 'Overview', mobileLabel: 'Home', icon: LayoutDashboard },
  { id: 'integration', label: 'Integration', mobileLabel: 'Integrate', icon: Table2 },
  { id: 'pos_uat', label: 'POS UAT', mobileLabel: 'UAT', icon: Cpu },
  { id: 'merchant_vip', label: 'Merchant VIP', mobileLabel: 'VIP', icon: Crown },
  { id: 'vendors', label: 'Vendors', mobileLabel: 'Vendors', icon: Building2 },
  { id: 'team', label: 'Team Access', mobileLabel: 'Team', icon: ShieldCheck },
];

const INTEGRATION_FILTERS: TableFilterConfig<IntegrationRecord>[] = [
  { key: 'month', label: 'MONTH', allLabel: 'All Months', sortMode: 'month', alwaysVisible: true },
  {
    key: 'posType',
    label: 'POS TYPE',
    allLabel: 'All POS Types',
    staticOptions: POS_TYPE_OPTIONS,
    alwaysVisible: true,
  },
  {
    key: 'serviceType',
    label: 'SERVICE TYPE',
    allLabel: 'All Service Types',
    staticOptions: SERVICE_TYPE_OPTIONS,
    alwaysVisible: true,
  },
  { key: 'systemCompany', label: 'SYSTEM COMPANY', allLabel: 'All Systems', alwaysVisible: true },
];

const POS_UAT_FILTERS: TableFilterConfig<PosUatRecord>[] = [
  {
    key: 'posType',
    label: 'POS Type',
    allLabel: 'All POS Types',
    staticOptions: POS_TYPE_OPTIONS,
    alwaysVisible: true,
  },
  { key: 'systemName', label: 'System Name', allLabel: 'All Systems', alwaysVisible: true },
  {
    key: 'integrationMethod',
    label: 'Integration Method',
    allLabel: 'All Methods',
    alwaysVisible: true,
  },
];

const VENDOR_FILTERS: TableFilterConfig<VendorRecord>[] = [
  { key: 'systemName', label: 'System Name', allLabel: 'All Systems', alwaysVisible: true },
  {
    key: 'integrationMethod',
    label: 'Integration Method',
    allLabel: 'All Methods',
    alwaysVisible: true,
  },
];

const INITIAL_LOOKUP_RECORDS: Record<LookupListKey, LookupListRecord> = {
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

function WorkspaceShell() {
  const { user, role, accessState, signOutUser, refreshAccess } = useAuth();
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('pos_ops_theme_v2');
      if (saved === 'dark' || saved === 'light') return saved;
    }
    return 'dark';
  });

  const [season, setSeason] = useState<SeasonTheme>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('pos_ops_season_v4');
      if (
        saved === 'standard' ||
        saved === 'christmas' ||
        saved === 'water_festival' ||
        saved === 'gta_vi'
      ) {
        return saved;
      }
    }
    return 'standard';
  });

  const [activeSection, setActiveSection] = useState<ActiveSection>('overview');
  const [presetStatusFilter, setPresetStatusFilter] = useState<string>('ALL');
  const [presetTableFilters, setPresetTableFilters] = useState<Record<string, string>>({});
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [integrations, setIntegrations] = useState<IntegrationRecord[]>([]);
  const [posUat, setPosUat] = useState<PosUatRecord[]>([]);
  const [vendors, setVendors] = useState<VendorRecord[]>([]);
  const [lookupRecords, setLookupRecords] =
    useState<Record<LookupListKey, LookupListRecord>>(INITIAL_LOOKUP_RECORDS);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [invites, setInvites] = useState<InviteRecord[]>([]);
  const [members, setMembers] = useState<MemberRecord[]>([]);

  const [drawerTarget, setDrawerTarget] = useState<DrawerTarget>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [sidebarPinned, setSidebarPinned] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.localStorage.getItem('pos_ops_sidebar_pinned') !== 'false';
    }
    return true;
  });

  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => getClickSoundEnabled());

  const [pinnedRefs, setPinnedRefs] = useState<PinnedRef[]>([]);

  useEffect(() => installGlobalClickSound(), []);

  useEffect(() => initTelegramMiniApp(), []);

  useEffect(() => {
    window.localStorage.setItem('pos_ops_sidebar_pinned', String(sidebarPinned));
  }, [sidebarPinned]);

  // Load user-scoped pinned review shortlist from localStorage
  useEffect(() => {
    const emailKey = user?.email?.toLowerCase();
    if (!emailKey) return;
    try {
      const raw = window.localStorage.getItem(`pos_ops_pinned_refs_${emailKey}`);
      if (!raw) {
        setPinnedRefs([]);
        return;
      }
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        const valid = parsed.filter(
          (item): item is PinnedRef =>
            typeof item === 'object' &&
            item !== null &&
            'id' in item &&
            typeof (item as PinnedRef).id === 'string' &&
            'type' in item &&
            ((item as PinnedRef).type === 'integration' ||
              (item as PinnedRef).type === 'pos_uat' ||
              (item as PinnedRef).type === 'vendor')
        );
        setPinnedRefs(valid);
      }
    } catch {
      setPinnedRefs([]);
    }
  }, [user?.email]);

  const persistPinnedRefs = (next: PinnedRef[]) => {
    setPinnedRefs(next);
    const emailKey = user?.email?.toLowerCase();
    if (emailKey) {
      window.localStorage.setItem(`pos_ops_pinned_refs_${emailKey}`, JSON.stringify(next));
    }
  };

  const togglePinRecord = (type: PinnedEntityType, id: string, label?: string) => {
    const exists = pinnedRefs.some((p) => p.type === type && p.id === id);
    if (exists) {
      persistPinnedRefs(pinnedRefs.filter((p) => !(p.type === type && p.id === id)));
      notify(label ? `Unpinned "${label}" from sidebar.` : 'Removed from pinned review.');
    } else {
      persistPinnedRefs([{ type, id }, ...pinnedRefs.slice(0, 29)]);
      notify(label ? `Pinned "${label}" to sidebar for quick review.` : 'Pinned to sidebar.');
    }
  };

  const clearAllPins = () => {
    persistPinnedRefs([]);
    notify('Cleared pinned review list.');
  };

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    window.localStorage.setItem('pos_ops_theme_v2', theme);
    syncTelegramChromeColors(theme);
  }, [theme]);

  // Wire Telegram Mini App native BackButton to close drawers/modals or return to Overview
  useEffect(() => {
    const tg = getTelegramWebApp();
    const backBtn = tg?.BackButton;
    if (!backBtn) return;

    const hasOverlay =
      drawerTarget !== null || importOpen || clearModalOpen || mobileMenuOpen;
    const shouldShow =
      accessState === 'authorized' && (hasOverlay || activeSection !== 'overview');

    if (!shouldShow) {
      backBtn.hide();
      return;
    }

    const handleBack = () => {
      triggerTelegramHaptic('light');
      if (drawerTarget !== null) {
        setDrawerTarget(null);
      } else if (importOpen) {
        setImportOpen(false);
      } else if (clearModalOpen) {
        setClearModalOpen(false);
      } else if (mobileMenuOpen) {
        setMobileMenuOpen(false);
      } else if (activeSection !== 'overview') {
        setActiveSection('overview');
      }
    };

    backBtn.show();
    backBtn.onClick(handleBack);
    return () => {
      backBtn.offClick(handleBack);
    };
  }, [accessState, activeSection, clearModalOpen, drawerTarget, importOpen, mobileMenuOpen]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('christmas', 'water-festival', 'gta-vi');
    if (season === 'christmas') root.classList.add('christmas');
    else if (season === 'water_festival') root.classList.add('water-festival');
    else if (season === 'gta_vi') root.classList.add('gta-vi');
    window.localStorage.setItem('pos_ops_season_v4', season);
  }, [season]);

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 4500);
  };

  // Attach Firestore listeners strictly after authorization is confirmed
  useEffect(() => {
    const activeUid = user?.uid;
    if (accessState !== 'authorized' || !role || !activeUid) {
      setIntegrations([]);
      setPosUat([]);
      setVendors([]);
      setLookupRecords(INITIAL_LOOKUP_RECORDS);
      setAuditLogs([]);
      setInvites([]);
      setMembers([]);
      return;
    }

    let revokedHandled = false;
    const subOptions = {
      expectedUid: activeUid,
      onPermissionDenied: () => {
        if (revokedHandled) return;
        revokedHandled = true;
        void refreshAccess();
      },
    };

    const unsubs = [
      subscribeIntegrations(setIntegrations, subOptions),
      subscribePosUat(setPosUat, subOptions),
      subscribeVendors(setVendors, subOptions),
      subscribeLookupLists(setLookupRecords, subOptions),
      subscribeAuditLogs(setAuditLogs, subOptions),
    ];

    if (role === 'admin') {
      unsubs.push(subscribeInvites(setInvites, subOptions));
      unsubs.push(subscribeMembers(setMembers, subOptions));
    } else {
      setInvites([]);
      setMembers([]);
    }

    return () => {
      revokedHandled = true;
      unsubs.forEach((fn) => fn());
    };
  }, [accessState, role, user?.uid, refreshAccess]);

  const lookupMap = useMemo<Record<LookupListKey, string[]>>(
    () => ({
      system_teams: lookupRecords.system_teams.items,
      installers: lookupRecords.installers.items,
      test_statuses: lookupRecords.test_statuses.items,
      integration_methods: lookupRecords.integration_methods.items,
    }),
    [lookupRecords]
  );

  const pinnedIntegrationIds = useMemo(
    () => new Set(pinnedRefs.filter((p) => p.type === 'integration').map((p) => p.id)),
    [pinnedRefs]
  );

  const vipDirectoryOutletCount = useMemo(
    () => countVipDirectoryOutlets(integrations),
    [integrations]
  );

  const pinnedPosUatIds = useMemo(
    () => new Set(pinnedRefs.filter((p) => p.type === 'pos_uat').map((p) => p.id)),
    [pinnedRefs]
  );
  const pinnedVendorIds = useMemo(
    () => new Set(pinnedRefs.filter((p) => p.type === 'vendor').map((p) => p.id)),
    [pinnedRefs]
  );

  // Resolve live pinned records for instant sidebar review
  const resolvedPinnedItems = useMemo(() => {
    const intMap = new Map(integrations.map((r) => [r.id, r]));
    const uatMap = new Map(posUat.map((r) => [r.id, r]));
    const vndMap = new Map(vendors.map((r) => [r.id, r]));

    return pinnedRefs
      .map((ref) => {
        if (ref.type === 'integration') {
          const rec = intMap.get(ref.id);
          if (!rec) return null;
          return {
            ref,
            title: rec.outletName || rec.mid || rec.tid || 'Integration Record',
            meta: [rec.mid || rec.tid, rec.status].filter(Boolean).join(' · ') || 'Integration',
            onOpen: () => {
              setDrawerTarget({ type: 'integration', mode: 'edit', record: rec });
              setMobileMenuOpen(false);
            },
          };
        }
        if (ref.type === 'pos_uat') {
          const rec = uatMap.get(ref.id);
          if (!rec) return null;
          return {
            ref,
            title: rec.terminalName || rec.serialNumber || rec.mid || 'POS UAT Terminal',
            meta:
              [rec.serialNumber, rec.posTestStatus].filter(Boolean).join(' · ') || 'POS UAT',
            onOpen: () => {
              setDrawerTarget({ type: 'pos_uat', mode: 'edit', record: rec });
              setMobileMenuOpen(false);
            },
          };
        }
        const rec = vndMap.get(ref.id);
        if (!rec) return null;
        return {
          ref,
          title: rec.vendorCompany || rec.systemName || 'Vendor Record',
          meta: [rec.systemName, rec.integrationMethod].filter(Boolean).join(' · ') || 'Vendor',
          onOpen: () => {
            setDrawerTarget({ type: 'vendor', mode: 'edit', record: rec });
            setMobileMenuOpen(false);
          },
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [pinnedRefs, integrations, posUat, vendors]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      setClickSoundEnabled(next);
      playClickSound(next ? 'enable' : 'disable', true);
      return next;
    });
  };

  if (accessState !== 'authorized' || !user || !role) {
    return (
      <>
        <SeasonOverlay season={season} theme={theme} />
        <AuthGate
          theme={theme}
          onToggleTheme={toggleTheme}
          season={season}
          onChangeSeason={setSeason}
          soundEnabled={soundEnabled}
          onToggleSound={toggleSound}
        />
      </>
    );
  }

  const handleNavigate = (section: ActiveSection, preset?: OverviewNavPreset) => {
    setActiveSection(section);
    setPresetStatusFilter(preset?.status ?? 'ALL');
    const nextFilters: Record<string, string> = {};
    if (preset?.month) nextFilters.month = preset.month;
    if (preset?.posType) nextFilters.posType = preset.posType;
    setPresetTableFilters(nextFilters);
    setMobileMenuOpen(false);
  };

  const clearPresetFilters = () => {
    setPresetStatusFilter('ALL');
    setPresetTableFilters({});
  };

  const handleExportWorkbook = async () => {
    await exportWorkbookXlsx({
      integrations,
      posUat,
      vendors,
      lookups: lookupMap,
    });
    notify('Exported POS Integration workbook (.xlsx) with all 4 sheets preserved.');
  };

  const handleImportSuccess = (summary: ImportSummary) => {
    notify(
      `Import applied: +${summary.integrationsCreated}/${summary.integrationsUpdated} Integration, +${summary.posUatCreated}/${summary.posUatUpdated} POS UAT, +${summary.vendorsCreated}/${summary.vendorsUpdated} Vendors.`
    );
  };

  const handleClearSuccess = (summary: ClearWorkspaceSummary) => {
    clearPresetFilters();
    persistPinnedRefs([]);
    notify(
      `Workspace cleared (${summary.totalDeleted} items removed). The tracker is now blank and ready for fresh data.`
    );
  };

  const storedLookupsCount = Object.values(lookupRecords).filter(
    (l) => l.updatedByUid !== ''
  ).length;
  const hasWorkspaceData =
    integrations.length > 0 ||
    posUat.length > 0 ||
    vendors.length > 0 ||
    auditLogs.length > 0 ||
    storedLookupsCount > 0;

  const activeNavLabel = NAV_ITEMS.find((i) => i.id === activeSection)?.label ?? 'Overview';

  // Live copy of currently opened record for concurrent-edit detection
  const liveDrawerIntegration =
    drawerTarget?.type === 'integration' && drawerTarget.record
      ? integrations.find((r) => r.id === drawerTarget.record?.id) ?? drawerTarget.record
      : null;

  const liveDrawerPosUat =
    drawerTarget?.type === 'pos_uat' && drawerTarget.record
      ? posUat.find((r) => r.id === drawerTarget.record?.id) ?? drawerTarget.record
      : null;

  const liveDrawerVendor =
    drawerTarget?.type === 'vendor' && drawerTarget.record
      ? vendors.find((r) => r.id === drawerTarget.record?.id) ?? drawerTarget.record
      : null;

  const activeRecordId = drawerTarget?.record?.id ?? null;
  const recordAuditLogs = activeRecordId
    ? auditLogs.filter((l) => l.recordId === activeRecordId)
    : [];

  return (
    <div className="min-h-screen flex bg-transparent text-[var(--text)]">
      <SeasonOverlay season={season} theme={theme} />

      {/* Desktop Sidebar Navigation (Pinnable Full / Compact Rail) */}
      <aside
        className={`hidden lg:flex lg:flex-col neu-sidebar shrink-0 sticky top-0 h-screen z-20 transition-[width] duration-200 ease-out ${
          sidebarPinned ? 'lg:w-[248px]' : 'lg:w-[76px]'
        }`}
      >
        <div
          className={`h-16 flex items-center shrink-0 ${
            sidebarPinned ? 'px-4 justify-between gap-2' : 'px-3 justify-center'
          }`}
        >
          {sidebarPinned ? (
            <>
              <div className="flex items-center gap-3 min-w-0">
                <span
                  aria-hidden="true"
                  className="neu-well-deep w-10 h-10 rounded-2xl flex items-center justify-center text-[var(--brand)] shrink-0"
                >
                  <ShieldCheck className="w-5 h-5" strokeWidth={2} />
                </span>
                <span className="font-display text-base font-extrabold tracking-tight text-[var(--text)] truncate">
                  POS Integration Ops
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSidebarPinned(false)}
                aria-pressed={sidebarPinned}
                aria-label="Unpin sidebar to compact rail"
                title="Unpin sidebar (more space for wide tables)"
                className="neu-btn-active w-9 h-9 inline-flex items-center justify-center cursor-pointer shrink-0"
              >
                <Pin className="w-3.5 h-3.5 fill-current" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setSidebarPinned(true)}
              aria-pressed={sidebarPinned}
              aria-label="Pin sidebar open"
              title="Pin sidebar open"
              className="neu-btn w-11 h-11 inline-flex items-center justify-center text-[var(--brand)] cursor-pointer shrink-0"
            >
              <PinOff className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Scrollable Navigation + Pinned Review Tray */}
        <div className={`flex-1 overflow-y-auto ${sidebarPinned ? 'px-3.5' : 'px-2.5'} py-2.5 space-y-4`}>
          <nav className="space-y-1.5" aria-label="Workspace navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              const count =
                item.id === 'integration'
                  ? integrations.length
                  : item.id === 'pos_uat'
                    ? posUat.length
                    : item.id === 'merchant_vip'
                      ? vipDirectoryOutletCount
                      : item.id === 'vendors'
                        ? vendors.length
                        : null;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  title={!sidebarPinned ? item.label : undefined}
                  aria-label={!sidebarPinned ? item.label : undefined}
                  className={`w-full min-h-[42px] flex items-center ${
                    sidebarPinned ? 'justify-between px-3.5' : 'justify-center px-0'
                  } py-2 text-sm font-semibold cursor-pointer whitespace-nowrap ${
                    active ? 'neu-btn-active' : 'text-[var(--text-2)] hover:text-[var(--text)] neu-btn'
                  }`}
                >
                  <span className="inline-flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${active ? 'text-[var(--brand)]' : 'text-[var(--text-3)]'}`}
                      strokeWidth={2}
                    />
                    {sidebarPinned && <span>{item.label}</span>}
                  </span>
                  {sidebarPinned && count !== null && (
                    <span className="font-mono text-xs tabular-nums opacity-80">{count}</span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Pinned for Review Section */}
          {sidebarPinned ? (
            <section
              aria-label="Pinned records for review"
              className="neu-well rounded-[22px] p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text)]">
                  <Pin className="w-3.5 h-3.5 text-[var(--brand)] fill-current" aria-hidden="true" />
                  <span>Pinned Review</span>
                  <span className="font-mono text-[11px] tabular-nums text-[var(--text-3)]">
                    ({resolvedPinnedItems.length})
                  </span>
                </div>
                {resolvedPinnedItems.length > 0 && (
                  <button
                    type="button"
                    onClick={clearAllPins}
                    className="text-[11px] font-semibold text-[var(--text-3)] hover:text-[var(--accent)] transition-colors cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              {resolvedPinnedItems.length === 0 ? (
                <p className="px-1 text-[11px] leading-relaxed text-[var(--text-3)]">
                  Click the Pin icon on any Integration, POS UAT, or Vendor row to keep it here for
                  fast review.
                </p>
              ) : (
                <ul className="space-y-2 max-h-[210px] overflow-y-auto pr-0.5">
                  {resolvedPinnedItems.map((item) => {
                    const ItemIcon =
                      item.ref.type === 'integration'
                        ? Table2
                        : item.ref.type === 'pos_uat'
                          ? Cpu
                          : Building2;
                    return (
                      <li key={`${item.ref.type}-${item.ref.id}`} className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={item.onOpen}
                          className="neu-btn flex-1 min-w-0 px-3 py-2 text-left flex items-center gap-2 cursor-pointer"
                        >
                          <ItemIcon
                            className="w-3.5 h-3.5 text-[var(--brand)] shrink-0"
                            aria-hidden="true"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block text-xs font-bold text-[var(--text)] truncate">
                              {item.title}
                            </span>
                            <span className="block font-mono text-[10px] text-[var(--text-3)] truncate">
                              {item.meta}
                            </span>
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => togglePinRecord(item.ref.type, item.ref.id, item.title)}
                          aria-label={`Unpin ${item.title}`}
                          title="Unpin"
                          className="neu-btn w-7 h-7 inline-flex items-center justify-center text-[var(--text-3)] hover:text-[var(--accent)] cursor-pointer shrink-0"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          ) : (
            <button
              type="button"
              onClick={() => setSidebarPinned(true)}
              title={`Pinned Review (${resolvedPinnedItems.length}) — click to expand`}
              aria-label={`Pinned Review (${resolvedPinnedItems.length})`}
              className={`w-full min-h-[46px] flex flex-col items-center justify-center gap-0.5 py-2 cursor-pointer ${
                resolvedPinnedItems.length > 0 ? 'neu-btn-active' : 'neu-btn text-[var(--text-3)]'
              }`}
            >
              <Pin
                className={`w-4 h-4 ${resolvedPinnedItems.length > 0 ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
              <span className="font-mono text-[10px] tabular-nums font-bold">
                {resolvedPinnedItems.length}
              </span>
            </button>
          )}
        </div>

        {/* Account & Sign-Out Footer */}
        <div className={`${sidebarPinned ? 'p-4' : 'p-3'} shrink-0`}>
          {sidebarPinned ? (
            <div className="neu-well rounded-[24px] p-4 space-y-3.5">
              <div className="px-1 space-y-0.5">
                <div className="text-xs font-bold text-[var(--text)] truncate">
                  {user.displayName || formatActorLabel(user.email)}
                </div>
                <div className="text-[11px] font-mono text-[var(--text-3)] truncate">
                  {formatActorLabel(user.email, user.displayName)} · {role}
                </div>
              </div>
              {/* Seasonal Theme Switcher */}
              <div className="space-y-1.5">
                <div className="px-1 flex items-center justify-between text-[11px] font-medium text-[var(--text-3)]">
                  <span>Season Theme</span>
                  <span className="font-mono text-[10px] text-[var(--brand)]">
                    {season === 'gta_vi'
                      ? 'Vice Sunset'
                      : season === 'water_festival'
                        ? 'Bon Om Touk'
                        : season === 'christmas'
                          ? 'Winter Snow'
                          : 'Classic'}
                  </span>
                </div>
                <div
                  role="group"
                  aria-label="Season theme selector"
                  className="neu-well-deep rounded-2xl p-1 grid grid-cols-2 gap-1"
                >
                  <button
                    type="button"
                    onClick={() => setSeason('gta_vi')}
                    aria-pressed={season === 'gta_vi'}
                    title="GTA VI (Vice Sunset)"
                    className={`min-h-[36px] inline-flex items-center justify-center gap-1.5 px-2 py-1.5 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                      season === 'gta_vi'
                        ? 'neu-btn text-[var(--brand)]'
                        : 'rounded-xl text-[var(--text-3)] hover:text-[var(--text)] transition-colors'
                    }`}
                  >
                    <Gamepad2 className="w-3.5 h-3.5 shrink-0" />
                    <span>GTA VI</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSeason('water_festival')}
                    aria-pressed={season === 'water_festival'}
                    title="Water Festival (Cambodia · Bon Om Touk)"
                    className={`min-h-[36px] inline-flex items-center justify-center gap-1.5 px-2 py-1.5 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                      season === 'water_festival'
                        ? 'neu-btn text-[var(--brand)]'
                        : 'rounded-xl text-[var(--text-3)] hover:text-[var(--text)] transition-colors'
                    }`}
                  >
                    <Waves className="w-3.5 h-3.5 shrink-0" />
                    <span>Water</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSeason('christmas')}
                    aria-pressed={season === 'christmas'}
                    title="Christmas Winter Snow"
                    className={`min-h-[36px] inline-flex items-center justify-center gap-1.5 px-2 py-1.5 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                      season === 'christmas'
                        ? 'neu-btn text-[var(--brand)]'
                        : 'rounded-xl text-[var(--text-3)] hover:text-[var(--text)] transition-colors'
                    }`}
                  >
                    <Snowflake className="w-3.5 h-3.5 shrink-0" />
                    <span>Snow</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSeason('standard')}
                    aria-pressed={season === 'standard'}
                    title="Standard Surface"
                    className={`min-h-[36px] inline-flex items-center justify-center px-2 py-1.5 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                      season === 'standard'
                        ? 'neu-btn text-[var(--brand)]'
                        : 'rounded-xl text-[var(--text-3)] hover:text-[var(--text)] transition-colors'
                    }`}
                  >
                    <span>Classic</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex-1 flex items-center justify-start pl-0.5">
                  <ThemeSwitch theme={theme} onToggle={toggleTheme} />
                </div>
                <button
                  type="button"
                  onClick={toggleSound}
                  data-sound="none"
                  aria-pressed={soundEnabled}
                  aria-label={soundEnabled ? 'Mute click sounds' : 'Enable click sounds'}
                  title={soundEnabled ? 'Click sounds on' : 'Click sounds muted'}
                  className="neu-btn w-11 h-11 inline-flex items-center justify-center text-[var(--text-2)] hover:text-[var(--brand)] cursor-pointer shrink-0"
                >
                  {soundEnabled ? (
                    <Volume2 className="w-4 h-4 text-[var(--brand)]" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-[var(--text-3)]" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  aria-label="Sign out"
                  title="Sign out"
                  className="neu-btn w-11 h-11 inline-flex items-center justify-center text-[var(--text-2)] hover:text-[var(--accent)] cursor-pointer shrink-0"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2.5">
              <button
                type="button"
                onClick={toggleSound}
                data-sound="none"
                aria-pressed={soundEnabled}
                aria-label={soundEnabled ? 'Mute click sounds' : 'Enable click sounds'}
                title={soundEnabled ? 'Click sounds on (click to mute)' : 'Click sounds muted (click to enable)'}
                className="neu-btn w-11 h-11 inline-flex items-center justify-center text-[var(--text-2)] hover:text-[var(--brand)] cursor-pointer"
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-[var(--brand)]" />
                ) : (
                  <VolumeX className="w-4 h-4 text-[var(--text-3)]" />
                )}
              </button>
              <ThemeSwitch theme={theme} onToggle={toggleTheme} />
              <button
                type="button"
                onClick={() => void signOutUser()}
                aria-label="Sign out"
                title="Sign out"
                className="neu-btn w-11 h-11 inline-flex items-center justify-center text-[var(--text-2)] hover:text-[var(--accent)] cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Navigation & Pinned Review Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-black/40 backdrop-blur-[2px]"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-80 max-w-[86vw] h-full flex flex-col neu-modal-glass border-r border-[var(--glass-border)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 px-4 flex items-center justify-between gap-2 shrink-0 border-b border-[var(--line)]">
              <span className="font-display text-base font-extrabold tracking-tight text-[var(--text)] truncate">
                POS Integration Ops
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="neu-btn w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-2)] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
              {/* Collapsible Mobile Sidebar Navigation */}
              <nav className="space-y-2" aria-label="Mobile workspace navigation">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  const count =
                    item.id === 'integration'
                      ? integrations.length
                      : item.id === 'pos_uat'
                        ? posUat.length
                        : item.id === 'merchant_vip'
                          ? vipDirectoryOutletCount
                          : item.id === 'vendors'
                            ? vendors.length
                            : null;
                  return (
                    <button
                      key={`mob-nav-${item.id}`}
                      type="button"
                      onClick={() => handleNavigate(item.id)}
                      aria-current={active ? 'page' : undefined}
                      className={`w-full min-h-[46px] flex items-center justify-between px-4 py-2.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                        active ? 'neu-btn-active' : 'neu-btn text-[var(--text-2)]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-3 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {count !== null && (
                        <span className="font-mono text-xs tabular-nums opacity-80">{count}</span>
                      )}
                    </button>
                  );
                })}
              </nav>

              {/* Mobile Pinned Review Section */}
              <section
                aria-label="Pinned records for review"
                className="neu-well rounded-[20px] p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text)]">
                    <Pin className="w-3.5 h-3.5 text-[var(--brand)] fill-current" aria-hidden="true" />
                    <span>Pinned Review ({resolvedPinnedItems.length})</span>
                  </div>
                  {resolvedPinnedItems.length > 0 && (
                    <button
                      type="button"
                      onClick={clearAllPins}
                      className="min-h-[44px] px-2.5 text-xs font-semibold text-[var(--text-3)] hover:text-[var(--accent)] cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
                {resolvedPinnedItems.length === 0 ? (
                  <p className="px-1 text-xs leading-relaxed text-[var(--text-3)]">
                    Tap the Pin button on any Integration, POS UAT, or Vendor card to keep it here
                    for fast review.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {resolvedPinnedItems.map((item) => (
                      <li key={`m-${item.ref.type}-${item.ref.id}`} className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={item.onOpen}
                          className="neu-btn flex-1 min-w-0 min-h-[46px] px-3.5 py-2 text-left cursor-pointer"
                        >
                          <span className="block text-xs font-bold text-[var(--text)] truncate">
                            {item.title}
                          </span>
                          <span className="block font-mono text-[10px] text-[var(--text-3)] truncate">
                            {item.meta}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => togglePinRecord(item.ref.type, item.ref.id, item.title)}
                          aria-label={`Unpin ${item.title}`}
                          className="neu-btn w-11 h-11 min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[var(--text-3)] hover:text-[var(--accent)] cursor-pointer shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Quick Admin & Workbook Actions inside Mobile Drawer */}
              {role === 'admin' && hasWorkspaceData && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setClearModalOpen(true);
                  }}
                  className="neu-btn w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[var(--accent)] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Clear All Workspace Data</span>
                </button>
              )}
            </div>

            <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-[var(--line)]">
              <div className="neu-well rounded-[20px] p-3.5 space-y-3">
                <div className="text-xs font-mono text-[var(--text-3)] truncate px-0.5">
                  {formatActorLabel(user.email, user.displayName)} ({role})
                </div>
                <div
                  role="group"
                  aria-label="Season theme selector"
                  className="neu-well-deep rounded-2xl p-1 grid grid-cols-2 gap-1"
                >
                  <button
                    type="button"
                    onClick={() => setSeason('gta_vi')}
                    aria-pressed={season === 'gta_vi'}
                    className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 px-2 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      season === 'gta_vi'
                        ? 'neu-btn text-[var(--brand)]'
                        : 'rounded-xl text-[var(--text-3)]'
                    }`}
                  >
                    <Gamepad2 className="w-3.5 h-3.5" />
                    <span>GTA VI</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSeason('water_festival')}
                    aria-pressed={season === 'water_festival'}
                    className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 px-2 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      season === 'water_festival'
                        ? 'neu-btn text-[var(--brand)]'
                        : 'rounded-xl text-[var(--text-3)]'
                    }`}
                  >
                    <Waves className="w-3.5 h-3.5" />
                    <span>Water</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSeason('christmas')}
                    aria-pressed={season === 'christmas'}
                    className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 px-2 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      season === 'christmas'
                        ? 'neu-btn text-[var(--brand)]'
                        : 'rounded-xl text-[var(--text-3)]'
                    }`}
                  >
                    <Snowflake className="w-3.5 h-3.5" />
                    <span>Snow</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSeason('standard')}
                    aria-pressed={season === 'standard'}
                    className={`min-h-[44px] inline-flex items-center justify-center px-2 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      season === 'standard'
                        ? 'neu-btn text-[var(--brand)]'
                        : 'rounded-xl text-[var(--text-3)]'
                    }`}
                  >
                    <span>Classic</span>
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex-1 flex items-center justify-start pl-0.5">
                    <ThemeSwitch theme={theme} onToggle={toggleTheme} />
                  </div>
                  <button
                    type="button"
                    onClick={toggleSound}
                    data-sound="none"
                    aria-pressed={soundEnabled}
                    aria-label={soundEnabled ? 'Mute click sounds' : 'Enable click sounds'}
                    className="neu-btn w-11 min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[var(--text-2)] cursor-pointer shrink-0"
                  >
                    {soundEnabled ? (
                      <Volume2 className="w-4 h-4 text-[var(--brand)]" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-[var(--text-3)]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void signOutUser()}
                    className="neu-btn min-h-[44px] px-4 py-2 text-xs font-semibold text-[var(--accent)] cursor-pointer whitespace-nowrap"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Contextual Bar (Compact 56px on Mobile, 64px on Desktop) */}
        <header className="neu-header h-14 lg:h-16 px-3.5 sm:px-6 lg:px-8 flex items-center justify-between gap-2.5 sm:gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label={
                resolvedPinnedItems.length > 0
                  ? `Open menu and ${resolvedPinnedItems.length} pinned records`
                  : 'Open menu and settings'
              }
              className="lg:hidden neu-btn min-w-[44px] min-h-[44px] px-2.5 inline-flex items-center justify-center gap-1.5 text-[var(--text-2)] hover:text-[var(--text)] cursor-pointer shrink-0"
            >
              <Menu className="w-4 h-4 shrink-0" />
              {resolvedPinnedItems.length > 0 && (
                <span className="inline-flex items-center gap-0.5 font-mono text-[11px] font-bold text-[var(--brand)] tabular-nums">
                  <Pin className="w-3 h-3 fill-current" aria-hidden="true" />
                  {resolvedPinnedItems.length}
                </span>
              )}
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[var(--text-3)] hidden sm:inline font-medium whitespace-nowrap">
                POS Operations
              </span>
              <span className="text-[var(--text-3)] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-display font-bold text-base text-[var(--text)] truncate">
                {activeNavLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleSound}
              data-sound="none"
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? 'Mute click sounds' : 'Enable click sounds'}
              title={soundEnabled ? 'Click sounds on' : 'Click sounds muted'}
              className="lg:hidden neu-btn min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[var(--text-2)] hover:text-[var(--brand)] cursor-pointer shrink-0"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[var(--brand)]" />
              ) : (
                <VolumeX className="w-4 h-4 text-[var(--text-3)]" />
              )}
            </button>
            {role === 'admin' && hasWorkspaceData && (
              <button
                type="button"
                onClick={() => setClearModalOpen(true)}
                aria-label="Clear workspace data"
                title="Clear workspace data"
                className="hidden md:inline-flex neu-btn min-h-[44px] items-center gap-2 px-4 py-2 text-xs font-semibold text-[var(--accent)] cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-4 h-4" />
                <span>Clear Data</span>
              </button>
            )}
            {role === 'admin' && (
              <button
                type="button"
                onClick={() => setImportOpen(true)}
                aria-label="Import Excel workbook"
                title="Import Excel workbook (.xlsx)"
                className="neu-btn min-w-[44px] min-h-[44px] inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-2 text-xs font-semibold text-[var(--text)] cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-4 h-4 text-[var(--brand)] shrink-0" />
                <span className="hidden sm:inline">Import Excel</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleExportWorkbook()}
              aria-label="Export Excel workbook"
              title="Export Excel workbook (.xlsx)"
              className="neu-btn-primary min-w-[44px] min-h-[44px] inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Export Excel</span>
            </button>
          </div>
        </header>

        {/* Main Viewport (Bottom padding on mobile clears fixed bottom tab bar) */}
        <main className="flex-1 px-3.5 pt-4 pb-24 sm:px-6 sm:pt-5 lg:px-8 lg:py-6 max-w-[1440px] w-full mx-auto">
          {toast && (
            <div
              role="status"
              className="mb-4 sm:mb-5 px-4 sm:px-5 py-3 sm:py-3.5 neu-card rounded-[20px] sm:rounded-[24px] text-xs font-semibold text-[var(--text)] flex items-center justify-between gap-3"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--ok)] shrink-0" aria-hidden="true" />
                <span className="leading-snug">{toast}</span>
              </span>
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Dismiss message"
                className="neu-btn w-10 h-10 min-w-[40px] min-h-[40px] flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text)] cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {activeSection === 'overview' && (
            <OverviewView
              integrations={integrations}
              posUat={posUat}
              vendors={vendors}
              auditLogs={auditLogs}
              role={role}
              hasWorkspaceData={hasWorkspaceData}
              pinnedIntegrationIds={pinnedIntegrationIds}
              pinnedPosUatIds={pinnedPosUatIds}
              onTogglePin={(type, id, label) => togglePinRecord(type, id, label)}
              onNavigate={handleNavigate}
              onOpenImport={() => setImportOpen(true)}
              onOpenClearData={() => setClearModalOpen(true)}
              onExportWorkbook={() => void handleExportWorkbook()}
              onAddIntegration={() =>
                setDrawerTarget({ type: 'integration', mode: 'create', record: null })
              }
              onInspectIntegration={(record) =>
                setDrawerTarget({ type: 'integration', mode: 'edit', record })
              }
              onInspectPosUat={(record) =>
                setDrawerTarget({ type: 'pos_uat', mode: 'edit', record })
              }
            />
          )}

          {activeSection === 'integration' && (
            <DataTableView<IntegrationRecord>
              title="Merchant Integration Tracker"
              subtitle="Preserves exact Integration sheet columns, text MID/TID values, and original blank cells."
              sheetName="Integration"
              records={integrations}
              columns={INTEGRATION_COLUMNS}
              statusKey="status"
              statusLabel="STATUS"
              filters={INTEGRATION_FILTERS}
              initialStatusFilter={presetStatusFilter}
              initialFilters={presetTableFilters}
              onClearInitialFilters={clearPresetFilters}
              canEdit={role === 'admin'}
              pinnedIds={pinnedIntegrationIds}
              onTogglePin={(rec) =>
                togglePinRecord('integration', rec.id, rec.outletName || rec.mid || 'Integration')
              }
              onImportExcel={role === 'admin' ? () => setImportOpen(true) : undefined}
              onAddRecord={() =>
                setDrawerTarget({ type: 'integration', mode: 'create', record: null })
              }
              onSelectRecord={(record) =>
                setDrawerTarget({ type: 'integration', mode: 'edit', record })
              }
            />
          )}

          {activeSection === 'pos_uat' && (
            <DataTableView<PosUatRecord>
              title="POS UAT Terminal Tracker"
              subtitle="Tracks terminal serial numbers, test status, install/return dates, and installers."
              sheetName="POS UAT"
              records={posUat}
              columns={POS_UAT_COLUMNS}
              statusKey="posTestStatus"
              statusLabel="POS Test Status"
              filters={POS_UAT_FILTERS}
              initialStatusFilter={presetStatusFilter}
              initialFilters={presetTableFilters}
              onClearInitialFilters={clearPresetFilters}
              canEdit={role === 'admin'}
              pinnedIds={pinnedPosUatIds}
              onTogglePin={(rec) =>
                togglePinRecord(
                  'pos_uat',
                  rec.id,
                  rec.terminalName || rec.serialNumber || 'POS UAT'
                )
              }
              onImportExcel={role === 'admin' ? () => setImportOpen(true) : undefined}
              onAddRecord={() =>
                setDrawerTarget({ type: 'pos_uat', mode: 'create', record: null })
              }
              onSelectRecord={(record) =>
                setDrawerTarget({ type: 'pos_uat', mode: 'edit', record })
              }
            />
          )}

          {activeSection === 'merchant_vip' && (
            <MerchantVipView
              integrations={integrations}
              pinnedIds={pinnedIntegrationIds}
              onTogglePin={(rec) =>
                togglePinRecord(
                  'integration',
                  rec.id,
                  rec.outletName || rec.mid || 'Integration'
                )
              }
              onSelectRecord={(record) =>
                setDrawerTarget({ type: 'integration', mode: 'edit', record })
              }
              onAddVipOutlet={(prefill) =>
                setDrawerTarget({
                  type: 'integration',
                  mode: 'create',
                  record: null,
                  prefill,
                })
              }
              onOpenIntegrations={() => handleNavigate('integration')}
              onImportExcel={role === 'admin' ? () => setImportOpen(true) : undefined}
            />
          )}

          {activeSection === 'vendors' && (
            <DataTableView<VendorRecord>
              title="Vendor Information Directory"
              subtitle="Supported terminal types, integration methods, and private vendor support contacts."
              sheetName="Vendor Information"
              records={vendors}
              columns={VENDOR_COLUMNS}
              filters={VENDOR_FILTERS}
              canEdit={role === 'admin'}
              pinnedIds={pinnedVendorIds}
              onTogglePin={(rec) =>
                togglePinRecord('vendor', rec.id, rec.vendorCompany || rec.systemName || 'Vendor')
              }
              onImportExcel={role === 'admin' ? () => setImportOpen(true) : undefined}
              onAddRecord={() =>
                setDrawerTarget({ type: 'vendor', mode: 'create', record: null })
              }
              onSelectRecord={(record) =>
                setDrawerTarget({ type: 'vendor', mode: 'edit', record })
              }
            />
          )}

          {activeSection === 'team' && (
            <TeamAccessView
              role={role}
              currentEmail={formatActorLabel(user.email, user.displayName)}
              invites={invites}
              members={members}
              lookupRecords={lookupRecords}
              hasWorkspaceData={hasWorkspaceData}
              onOpenClearData={() => setClearModalOpen(true)}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Record Detail / Create / Edit Drawers */}
      {drawerTarget?.type === 'integration' && (
        <RecordDrawer<IntegrationRecord>
          open
          mode={drawerTarget.mode}
          entityLabel="Merchant Information"
          record={drawerTarget.record}
          liveRecord={liveDrawerIntegration}
          columns={INTEGRATION_COLUMNS}
          emptyFields={
            {
              ...EMPTY_INTEGRATION_FIELDS,
              ...(drawerTarget.prefill ?? {}),
            } as unknown as Record<string, string>
          }
          lookups={lookupMap}
          recordLogs={recordAuditLogs}
          role={role}
          canEditRecord={
            role === 'admin' ||
            Boolean(drawerTarget.record && drawerTarget.record.createdByUid === user.uid)
          }
          canReviewMerchantPdf={isKhunVirakbothAdmin(user.email, role)}
          enableMerchantAutofill
          existingRecords={integrations}
          onSwitchToExistingRecord={(existing) =>
            setDrawerTarget({ type: 'integration', mode: 'edit', record: existing })
          }
          onStartNewRecord={() =>
            setDrawerTarget({ type: 'integration', mode: 'create', record: null })
          }
          onClose={() => setDrawerTarget(null)}
          isPinned={
            drawerTarget.record ? pinnedIntegrationIds.has(drawerTarget.record.id) : false
          }
          onTogglePin={
            drawerTarget.record
              ? () =>
                  togglePinRecord(
                    'integration',
                    drawerTarget.record!.id,
                    drawerTarget.record!.outletName || drawerTarget.record!.mid || 'Integration'
                  )
              : undefined
          }
          onSave={async (fields, expectedVersion) => {
            if (drawerTarget.mode === 'create') {
              await createIntegration(fields as Partial<IntegrationFields>);
              notify('Merchant information saved permanently to the database.');
            } else if (drawerTarget.record) {
              const canUpdateThis =
                role === 'admin' || drawerTarget.record.createdByUid === user.uid;
              if (!canUpdateThis) {
                throw new Error('Only Admins or the record creator can edit this merchant record.');
              }
              await updateIntegration(
                drawerTarget.record.id,
                fields as Partial<IntegrationFields>,
                expectedVersion ?? drawerTarget.record.version
              );
              notify('Merchant information updated permanently in the database.');
            }
          }}
          onDelete={async (rec) => {
            await deleteIntegration(rec);
            notify('Integration record deleted.');
          }}
        />
      )}

      {drawerTarget?.type === 'pos_uat' && (
        <RecordDrawer<PosUatRecord>
          open
          mode={drawerTarget.mode}
          entityLabel="POS UAT Terminal"
          record={drawerTarget.record}
          liveRecord={liveDrawerPosUat}
          columns={POS_UAT_COLUMNS}
          emptyFields={EMPTY_POS_UAT_FIELDS as unknown as Record<string, string>}
          lookups={lookupMap}
          recordLogs={recordAuditLogs}
          role={role}
          enableTrainingChecklistPdf={role === 'admin'}
          onClose={() => setDrawerTarget(null)}
          isPinned={drawerTarget.record ? pinnedPosUatIds.has(drawerTarget.record.id) : false}
          onTogglePin={
            drawerTarget.record
              ? () =>
                  togglePinRecord(
                    'pos_uat',
                    drawerTarget.record!.id,
                    drawerTarget.record!.terminalName ||
                      drawerTarget.record!.serialNumber ||
                      'POS UAT'
                  )
              : undefined
          }
          onSave={async (fields, expectedVersion) => {
            if (drawerTarget.mode === 'create') {
              await createPosUat(fields as Partial<PosUatFields>);
              notify('POS UAT terminal record created.');
            } else if (drawerTarget.record) {
              if (role !== 'admin') {
                throw new Error('Only Admins can edit existing records.');
              }
              await updatePosUat(
                drawerTarget.record.id,
                fields as Partial<PosUatFields>,
                expectedVersion ?? drawerTarget.record.version
              );
              notify('POS UAT terminal record updated.');
            }
          }}
          onDelete={async (rec) => {
            await deletePosUat(rec);
            notify('POS UAT terminal record deleted.');
          }}
        />
      )}

      {drawerTarget?.type === 'vendor' && (
        <RecordDrawer<VendorRecord>
          open
          mode={drawerTarget.mode}
          entityLabel="Vendor Information"
          record={drawerTarget.record}
          liveRecord={liveDrawerVendor}
          columns={VENDOR_COLUMNS}
          emptyFields={EMPTY_VENDOR_FIELDS as unknown as Record<string, string>}
          lookups={lookupMap}
          recordLogs={recordAuditLogs}
          role={role}
          onClose={() => setDrawerTarget(null)}
          isPinned={drawerTarget.record ? pinnedVendorIds.has(drawerTarget.record.id) : false}
          onTogglePin={
            drawerTarget.record
              ? () =>
                  togglePinRecord(
                    'vendor',
                    drawerTarget.record!.id,
                    drawerTarget.record!.vendorCompany ||
                      drawerTarget.record!.systemName ||
                      'Vendor'
                  )
              : undefined
          }
          onSave={async (fields, expectedVersion) => {
            if (drawerTarget.mode === 'create') {
              await createVendor(fields as Partial<VendorFields>);
              notify('Vendor record added.');
            } else if (drawerTarget.record) {
              if (role !== 'admin') {
                throw new Error('Only Admins can edit existing records.');
              }
              await updateVendor(
                drawerTarget.record.id,
                fields as Partial<VendorFields>,
                expectedVersion ?? drawerTarget.record.version
              );
              notify('Vendor record updated.');
            }
          }}
          onDelete={async (rec) => {
            await deleteVendor(rec);
            notify('Vendor record deleted.');
          }}
        />
      )}

      {/* Admin-Only Excel Import & Clear Data Modals */}
      {role === 'admin' && (
        <>
          <ExcelImportModal
            open={importOpen}
            existingIntegrations={integrations}
            existingPosUat={posUat}
            existingVendors={vendors}
            existingLookups={lookupMap}
            onClose={() => setImportOpen(false)}
            onSuccess={handleImportSuccess}
          />
          <ClearDataModal
            open={clearModalOpen}
            integrationsCount={integrations.length}
            posUatCount={posUat.length}
            vendorsCount={vendors.length}
            lookupsCount={storedLookupsCount}
            auditLogsCount={auditLogs.length}
            onClose={() => setClearModalOpen(false)}
            onCleared={handleClearSuccess}
          />
        </>
      )}

      {/* Floating Vertical Quick-Action Tooltip Dock */}
      {!drawerTarget && !importOpen && !clearModalOpen && (
        <OpsQuickTooltipDock
          onAddIntegration={() =>
            setDrawerTarget({ type: 'integration', mode: 'create', record: null })
          }
          onAddPosUat={() => setDrawerTarget({ type: 'pos_uat', mode: 'create', record: null })}
          onOpenMerchantVip={() => handleNavigate('merchant_vip')}
          onExportWorkbook={() => void handleExportWorkbook()}
        />
      )}

      {/* Mobile Fixed Bottom Tab Navigation (Thumb-Zone Ergonomics) */}
      <nav
        aria-label="Primary mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 neu-bottom-nav border-t border-[var(--line)]"
      >
        <div className="grid grid-cols-6 items-center h-[60px] px-1 gap-0.5 max-w-lg mx-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={`tab-${item.id}`}
                type="button"
                onClick={() => handleNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1 cursor-pointer transition-colors ${
                  active
                    ? 'neu-btn-active text-[var(--brand)]'
                    : 'text-[var(--text-3)] hover:text-[var(--text)]'
                }`}
              >
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-[var(--brand)]' : ''}`}
                  strokeWidth={active ? 2.4 : 2}
                  aria-hidden="true"
                />
                <span className="text-[10px] font-semibold tracking-tight leading-none truncate max-w-full">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* End workspace modals */}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <WorkspaceShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
