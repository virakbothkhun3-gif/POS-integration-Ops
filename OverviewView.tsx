import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Building2,
  ChevronRight,
  Cpu,
  Download,
  FileSpreadsheet,
  Info,
  Plus,
  SlidersHorizontal,
  Table2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { OpsFocusMorph } from './OpsFocusMorph';
import { sortFilterValues } from '../lib/filters';
import {
  POS_TYPE_OPTIONS,
  formatActorLabel,
  formatTimestamp,
  type ActiveSection,
  type AuditLogRecord,
  type IntegrationRecord,
  type PosUatRecord,
  type UserRole,
  type VendorRecord,
} from '../types/pos';

export interface OverviewNavPreset {
  status?: string;
  month?: string;
  posType?: string;
}

interface OverviewViewProps {
  integrations: IntegrationRecord[];
  posUat: PosUatRecord[];
  vendors: VendorRecord[];
  auditLogs: AuditLogRecord[];
  role: UserRole;
  hasWorkspaceData: boolean;
  pinnedIntegrationIds?: Set<string>;
  pinnedPosUatIds?: Set<string>;
  onTogglePin?: (type: 'integration' | 'pos_uat', id: string, label?: string) => void;
  onNavigate: (section: ActiveSection, preset?: OverviewNavPreset) => void;
  onOpenImport: () => void;
  onOpenClearData: () => void;
  onExportWorkbook: () => void;
  onAddIntegration: () => void;
  onInspectIntegration: (record: IntegrationRecord) => void;
  onInspectPosUat: (record: PosUatRecord) => void;
}

function summarizeStatuses(values: string[]) {
  const counts = new Map<string, number>();
  let recordedCount = 0;

  values.forEach((raw) => {
    const trimmed = raw.trim();
    if (trimmed !== '') {
      recordedCount += 1;
      counts.set(trimmed, (counts.get(trimmed) ?? 0) + 1);
    }
  });

  const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  return { sorted, recordedCount };
}

function getStatusColorClass(status: string): string {
  const lower = status.toLowerCase();
  if (lower === 'live') return 'text-[var(--ok-text)]';
  if (lower.includes('pending') || lower.includes('dev')) return 'text-[var(--wait)]';
  if (lower.includes('return') || lower.includes('cancel') || lower.includes('fail')) {
    return 'text-[var(--accent)]';
  }
  return 'text-[var(--text)]';
}

function getStatusBarClass(status: string): string {
  const lower = status.toLowerCase();
  if (lower === 'live') return 'bg-[var(--ok)]';
  if (lower.includes('pending') || lower.includes('dev')) return 'bg-[var(--wait)]';
  if (lower.includes('return') || lower.includes('cancel') || lower.includes('fail')) {
    return 'bg-[var(--accent)]';
  }
  return 'bg-[var(--brand)]';
}

export function OverviewView({
  integrations,
  posUat,
  vendors,
  auditLogs,
  role,
  hasWorkspaceData,
  pinnedIntegrationIds,
  pinnedPosUatIds,
  onTogglePin,
  onNavigate,
  onOpenImport,
  onOpenClearData,
  onExportWorkbook,
  onAddIntegration,
  onInspectIntegration,
  onInspectPosUat,
}: OverviewViewProps) {
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');
  const [selectedPosType, setSelectedPosType] = useState<string>('ALL');
  const [tipDismissed, setTipDismissed] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.localStorage.getItem('pos_ops_tip_dismissed_v1') === 'true';
    }
    return false;
  });

  const dismissTip = () => {
    setTipDismissed(true);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('pos_ops_tip_dismissed_v1', 'true');
    }
  };

  const monthOptions = useMemo(() => {
    const counts = new Map<string, number>();
    integrations.forEach((r) => {
      const m = r.month.trim();
      if (!m) return;
      if (selectedPosType !== 'ALL' && r.posType.trim() !== selectedPosType) {
        if (!counts.has(m)) counts.set(m, 0);
        return;
      }
      counts.set(m, (counts.get(m) ?? 0) + 1);
    });
    return sortFilterValues(Array.from(counts.keys()), 'month').map((value) => ({
      value,
      count: counts.get(value) ?? 0,
    }));
  }, [integrations, selectedPosType]);

  const posTypeOptions = useMemo(() => {
    const staticList = [...POS_TYPE_OPTIONS];
    const staticSet = new Set<string>(staticList);
    const dynamicTypes = new Set<string>();
    const counts = new Map<string, number>();

    integrations.forEach((r) => {
      const p = r.posType.trim();
      if (!p) return;
      if (!staticSet.has(p)) dynamicTypes.add(p);
      if (selectedMonth === 'ALL' || r.month.trim() === selectedMonth) {
        counts.set(p, (counts.get(p) ?? 0) + 1);
      }
    });

    posUat.forEach((r) => {
      const p = r.posType.trim();
      if (p && !staticSet.has(p)) dynamicTypes.add(p);
    });

    const ordered = [...staticList, ...sortFilterValues(Array.from(dynamicTypes), 'alpha')];
    return ordered.map((value) => ({
      value,
      count: counts.get(value) ?? 0,
    }));
  }, [integrations, posUat, selectedMonth]);

  const filteredIntegrations = useMemo(() => {
    return integrations.filter((r) => {
      if (selectedMonth !== 'ALL' && r.month.trim() !== selectedMonth) return false;
      if (selectedPosType !== 'ALL' && r.posType.trim() !== selectedPosType) return false;
      return true;
    });
  }, [integrations, selectedMonth, selectedPosType]);

  const filteredPosUat = useMemo(() => {
    if (selectedPosType === 'ALL') return posUat;
    return posUat.filter((r) => r.posType.trim() === selectedPosType);
  }, [posUat, selectedPosType]);

  const hasQuickFilter = selectedMonth !== 'ALL' || selectedPosType !== 'ALL';

  const intStats = summarizeStatuses(filteredIntegrations.map((r) => r.status));
  const uatStats = summarizeStatuses(filteredPosUat.map((r) => r.posTestStatus));

  const recentUpdatesCount = auditLogs.filter(
    (log) => log.action === 'create' || log.action === 'update' || log.action === 'import'
  ).length;
  const isEmpty = integrations.length === 0 && posUat.length === 0 && vendors.length === 0;

  const activeIntegrationPreset: OverviewNavPreset = {
    month: selectedMonth !== 'ALL' ? selectedMonth : undefined,
    posType: selectedPosType !== 'ALL' ? selectedPosType : undefined,
  };

  const activePosUatPreset: OverviewNavPreset = {
    posType: selectedPosType !== 'ALL' ? selectedPosType : undefined,
  };

  return (
    <div className="space-y-4 sm:space-y-5 lg:space-y-6">
      {/* First-Open Guided Empty State OR Active Operations Snapshot */}
      {isEmpty ? (
        <section className="neu-card p-5 sm:p-6 lg:p-8 space-y-5 relative overflow-hidden">
          <div className="flex items-start gap-3.5 sm:gap-4">
            <span
              aria-hidden="true"
              className="neu-well-deep w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center text-[var(--brand)] shrink-0"
            >
              <FileSpreadsheet className="w-5 h-5 sm:w-6 sm:h-6" />
            </span>
            <div className="space-y-1.5 min-w-0">
              <p className="text-xs font-bold text-[var(--brand)] tracking-wide">
                Quick Start · Empty Workspace
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight leading-[1.12] text-[var(--text)] text-balance">
                POS Integration Dashboard
              </h1>
              <p className="text-sm text-[var(--text-3)] max-w-2xl leading-relaxed">
                {role === 'admin'
                  ? 'Start by importing your Excel workbook (.xlsx) or logging your first merchant integration. Existing statuses and blank cells stay preserved.'
                  : 'Log a new merchant integration or UAT terminal below, or ask your Admin to import your team workbook.'}
              </p>
            </div>
          </div>

          {/* Primary & Secondary Onboarding Actions */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
            {role === 'admin' ? (
              <>
                <button
                  type="button"
                  onClick={onOpenImport}
                  className="neu-btn-primary w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-4 h-4 shrink-0" />
                  Import Excel Workbook (.xlsx)
                </button>
                <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={onAddIntegration}
                    className="neu-btn min-h-[46px] inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-[var(--text)] cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4 text-[var(--brand)] shrink-0" />
                    <span>Add Record</span>
                  </button>
                  <button
                    type="button"
                    onClick={onExportWorkbook}
                    className="neu-btn min-h-[46px] inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-[var(--text-2)] cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-4 h-4 text-[var(--ok-text)] shrink-0" />
                    <span>Blank Template</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onAddIntegration}
                  className="neu-btn-primary w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  Add First Integration
                </button>
                <button
                  type="button"
                  onClick={onExportWorkbook}
                  className="neu-btn w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-[var(--text-2)] cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-4 h-4 text-[var(--ok-text)] shrink-0" />
                  Download Blank Template
                </button>
              </>
            )}
          </div>

          {/* Brief 3-Step Orientation */}
          <ol className="neu-well rounded-[20px] p-4 sm:p-5 grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-5 text-xs">
            <li className="space-y-1">
              <div className="font-bold text-[var(--text)]">01. Load your sheets</div>
              <p className="text-[var(--text-3)] leading-relaxed">
                Import Integration, POS UAT, Vendor Info, and Sheet1 lookups—or enter rows manually.
              </p>
            </li>
            <li className="space-y-1">
              <div className="font-bold text-[var(--text)]">02. Filter &amp; check status</div>
              <p className="text-[var(--text-3)] leading-relaxed">
                Slice progress by Month, POS Type, or Status to spot pending outlets fast.
              </p>
            </li>
            <li className="space-y-1">
              <div className="font-bold text-[var(--text)]">03. Pin &amp; export anytime</div>
              <p className="text-[var(--text-3)] leading-relaxed">
                Pin priority rows for quick review and export a clean 4-sheet .xlsx whenever needed.
              </p>
            </li>
          </ol>
        </section>
      ) : (
        <>
          {/* Hero Operations Snapshot Card */}
          <section className="neu-card p-5 sm:p-6 lg:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5 lg:gap-6 relative overflow-hidden">
            {/* Ambient Concentric Depth Decoration (Desktop) */}
            <div
              aria-hidden="true"
              className="pointer-events-none hidden lg:flex items-center justify-center absolute -bottom-16 -right-14 w-52 h-52 rounded-full neu-extruded-sm opacity-55 neu-float"
            >
              <div className="w-32 h-32 rounded-full neu-well-deep flex items-center justify-center">
                <div className="w-14 h-14 rounded-full neu-extruded-sm" />
              </div>
            </div>

            <div className="space-y-3.5 sm:space-y-4 max-w-2xl relative z-10 min-w-0">
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-[var(--brand)] tracking-wide">
                  Operations Snapshot
                </p>
                <h1 className="font-display text-2xl sm:text-3xl lg:text-[2rem] font-extrabold tracking-tight leading-[1.12] text-[var(--text)] text-balance">
                  POS Integration &amp; UAT Overview
                </h1>
                <p className="text-sm text-[var(--text-3)] leading-relaxed">
                  Track merchant integrations, terminal UAT, and vendors in real time. Click any
                  count or status bar to jump directly to filtered records.
                </p>
              </div>

              {/* Mobile-Friendly Action Bar: 1 Prominent Primary CTA + Clean Secondary Row */}
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-0.5">
                <button
                  type="button"
                  onClick={onAddIntegration}
                  className="neu-btn-primary w-full sm:w-auto min-h-[44px] sm:min-h-[42px] inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2 text-sm font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  New Integration
                </button>

                <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-2.5">
                  {role === 'admin' && (
                    <button
                      type="button"
                      onClick={onOpenImport}
                      className="neu-btn min-h-[44px] sm:min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-[var(--text)] cursor-pointer whitespace-nowrap"
                    >
                      <Upload className="w-4 h-4 text-[var(--brand)] shrink-0" />
                      <span>Import Excel</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onExportWorkbook}
                    className={`neu-btn min-h-[44px] sm:min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-[var(--text-2)] hover:text-[var(--text)] cursor-pointer whitespace-nowrap ${
                      role !== 'admin' ? 'col-span-2 sm:col-span-1' : ''
                    }`}
                  >
                    <Download className="w-4 h-4 text-[var(--ok-text)] shrink-0" />
                    <span>Export XLSX</span>
                  </button>
                  {role === 'admin' && hasWorkspaceData && (
                    <button
                      type="button"
                      onClick={onOpenClearData}
                      className="neu-btn col-span-2 sm:col-span-1 min-h-[44px] sm:min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-[var(--accent)] cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 className="w-4 h-4 shrink-0" />
                      <span>Clear All Data</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Tactile Morph Focus Queue (Responsive width for narrow phones) */}
            <div className="w-full lg:w-[300px] xl:w-[320px] shrink-0 flex flex-col items-start lg:items-end gap-1.5 relative z-10">
              <span className="text-[11px] font-mono text-[var(--text-3)]">
                Focus Queue · Tap bar to expand
              </span>
              <OpsFocusMorph
                integrations={integrations}
                posUat={posUat}
                pinnedIntegrationIds={pinnedIntegrationIds}
                pinnedPosUatIds={pinnedPosUatIds}
                onTogglePin={onTogglePin}
                onInspectIntegration={onInspectIntegration}
                onInspectPosUat={onInspectPosUat}
                onAddIntegration={onAddIntegration}
              />
            </div>
          </section>

          {/* Brief Dismissible First-Time Navigation Tip */}
          {!tipDismissed && (
            <div className="neu-well rounded-[20px] px-4 py-3 flex items-center justify-between gap-3 text-xs text-[var(--text-2)]">
              <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                <Info className="w-4 h-4 text-[var(--brand)] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
                <p className="leading-relaxed">
                  <strong className="text-[var(--text)]">Tip:</strong> Tap any KPI card or status bar
                  below to open matching records, or pin items to review them from the menu anytime.
                </p>
              </div>
              <button
                type="button"
                onClick={dismissTip}
                aria-label="Dismiss tip"
                className="neu-btn w-10 h-10 min-w-[40px] flex items-center justify-center text-[var(--text-3)] hover:text-[var(--text)] cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Quick Filter Box: Filter Overview Information & Status by MONTH and POS TYPE */}
          <section
            aria-label="Filter overview by Month and POS Type"
            className="neu-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-4"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span
                aria-hidden="true"
                className="neu-well-deep w-10 h-10 rounded-xl flex items-center justify-center text-[var(--brand)] shrink-0"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </span>
              <div className="space-y-0.5 min-w-0">
                <h2 className="font-display text-sm sm:text-base font-bold tracking-tight text-[var(--text)]">
                  Quick Filter by Month &amp; POS Type
                </h2>
                <p className="text-xs text-[var(--text-3)] leading-snug">
                  Narrow counts and status bars below, then open the matching table in one click.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end gap-2.5 flex-1 lg:max-w-xl lg:justify-end">
              <div className="grid grid-cols-1 sm:flex sm:flex-1 gap-2.5">
                <div className="space-y-1 flex-1 sm:max-w-[210px] min-w-0">
                  <label
                    htmlFor="overview-filter-month"
                    className="block text-[10px] font-bold tracking-wide text-[var(--text-3)] pl-1"
                  >
                    MONTH
                  </label>
                  <select
                    id="overview-filter-month"
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className={`w-full min-h-[42px] px-3.5 py-2 text-sm cursor-pointer ${
                      selectedMonth !== 'ALL' ? 'neu-input-active' : 'neu-input'
                    }`}
                  >
                    <option value="ALL">All Months ({monthOptions.length})</option>
                    {monthOptions.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.value} ({m.count})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1 flex-1 sm:max-w-[220px] min-w-0">
                  <label
                    htmlFor="overview-filter-postype"
                    className="block text-[10px] font-bold tracking-wide text-[var(--text-3)] pl-1"
                  >
                    POS TYPE
                  </label>
                  <select
                    id="overview-filter-postype"
                    value={selectedPosType}
                    onChange={(e) => setSelectedPosType(e.target.value)}
                    className={`w-full min-h-[42px] px-3.5 py-2 text-sm cursor-pointer ${
                      selectedPosType !== 'ALL' ? 'neu-input-active' : 'neu-input'
                    }`}
                  >
                    <option value="ALL">All POS Types ({posTypeOptions.length})</option>
                    {posTypeOptions.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.value} ({p.count})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {hasQuickFilter && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onNavigate('integration', activeIntegrationPreset)}
                    className="neu-btn-primary flex-1 sm:flex-none min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <span>Open Table</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMonth('ALL');
                      setSelectedPosType('ALL');
                    }}
                    className="neu-btn min-h-[42px] inline-flex items-center justify-center gap-1 px-3.5 py-2 text-xs font-semibold text-[var(--text-2)] hover:text-[var(--text)] cursor-pointer whitespace-nowrap"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                </div>
              )}
            </div>
          </section>
        </>
      )}

      {/* 2x2 Mobile / 4-Column Desktop Tactile KPI Metric Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 lg:gap-5">
        <button
          type="button"
          onClick={() => onNavigate('integration', activeIntegrationPreset)}
          className="neu-card-interactive p-4 sm:p-5 text-left flex flex-col justify-between gap-2.5 sm:gap-3 cursor-pointer min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold tracking-wide text-[var(--text-3)] truncate">
              Integration
            </span>
            <span
              aria-hidden="true"
              className="neu-well-deep w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-[var(--brand)] shrink-0"
            >
              <Table2 className="w-4 h-4" />
            </span>
          </div>
          <div>
            <div className="font-display font-extrabold text-2xl sm:text-3xl tabular-nums text-[var(--text)]">
              {filteredIntegrations.length}
            </div>
            <div className="mt-0.5 text-[11px] sm:text-xs text-[var(--text-3)] leading-snug">
              {hasQuickFilter
                ? `Filtered · ${integrations.length} total`
                : 'Merchant outlets'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('pos_uat', activePosUatPreset)}
          className="neu-card-interactive p-4 sm:p-5 text-left flex flex-col justify-between gap-2.5 sm:gap-3 cursor-pointer min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold tracking-wide text-[var(--text-3)] truncate">
              POS UAT
            </span>
            <span
              aria-hidden="true"
              className="neu-well-deep w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-[var(--ok-text)] shrink-0"
            >
              <Cpu className="w-4 h-4" />
            </span>
          </div>
          <div>
            <div className="font-display font-extrabold text-2xl sm:text-3xl tabular-nums text-[var(--text)]">
              {filteredPosUat.length}
            </div>
            <div className="mt-0.5 text-[11px] sm:text-xs text-[var(--text-3)] leading-snug">
              {selectedPosType !== 'ALL'
                ? `${selectedPosType} · ${posUat.length} total`
                : 'UAT terminals'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('vendors')}
          className="neu-card-interactive p-4 sm:p-5 text-left flex flex-col justify-between gap-2.5 sm:gap-3 cursor-pointer min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold tracking-wide text-[var(--text-3)] truncate">
              Vendors
            </span>
            <span
              aria-hidden="true"
              className="neu-well-deep w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-[var(--brand)] shrink-0"
            >
              <Building2 className="w-4 h-4" />
            </span>
          </div>
          <div>
            <div className="font-display font-extrabold text-2xl sm:text-3xl tabular-nums text-[var(--text)]">
              {vendors.length}
            </div>
            <div className="mt-0.5 text-[11px] sm:text-xs text-[var(--text-3)] leading-snug">
              Vendor directory
            </div>
          </div>
        </button>

        <div className="neu-card p-4 sm:p-5 flex flex-col justify-between gap-2.5 sm:gap-3 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold tracking-wide text-[var(--text-3)] truncate">
              Updates
            </span>
            <span
              aria-hidden="true"
              className="neu-well-deep w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-[var(--ok-text)] shrink-0"
            >
              <Activity className="w-4 h-4" />
            </span>
          </div>
          <div>
            <div className="font-display font-extrabold text-2xl sm:text-3xl tabular-nums text-[var(--brand)]">
              {recentUpdatesCount}
            </div>
            <div className="mt-0.5 text-[11px] sm:text-xs text-[var(--text-3)] leading-snug">
              Logged changes
            </div>
          </div>
        </div>
      </section>

      {/* Status Breakdown Split Grid (Shown when data exists) */}
      {!isEmpty && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 lg:gap-6">
          {/* Integration Status Distribution */}
          <div className="neu-card p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <h2 className="font-display text-base sm:text-lg font-extrabold tracking-tight text-[var(--text)]">
                  Integration Status
                </h2>
                {hasQuickFilter && (
                  <div className="text-xs font-medium text-[var(--brand)] truncate">
                    {[
                      selectedMonth !== 'ALL' ? `Month: ${selectedMonth}` : null,
                      selectedPosType !== 'ALL' ? `POS Type: ${selectedPosType}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('integration', activeIntegrationPreset)}
                className="neu-btn min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[var(--brand)] cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {intStats.sorted.length === 0 ? (
              <div className="neu-well rounded-2xl p-4 text-sm text-[var(--text-3)]">
                {integrations.length === 0
                  ? 'No Integration records logged yet.'
                  : hasQuickFilter
                    ? 'No recorded status values match the selected Month and POS Type.'
                    : 'No recorded status values yet.'}
              </div>
            ) : (
              <div className="space-y-1.5">
                {intStats.sorted.map(([status, count]) => {
                  const pct = Math.round((count / intStats.recordedCount) * 100);
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() =>
                        onNavigate('integration', { ...activeIntegrationPreset, status })
                      }
                      className="w-full min-h-[46px] text-left group cursor-pointer rounded-2xl px-2.5 py-1.5 -mx-2.5 hover:bg-black/[0.025] dark:hover:bg-white/[0.03] active:bg-black/[0.04] transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span
                          className={`font-semibold group-hover:underline truncate ${getStatusColorClass(status)}`}
                        >
                          {status}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums font-medium text-[var(--text-3)] shrink-0">
                          <span>
                            {count} ({pct}%)
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 opacity-55" aria-hidden="true" />
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full neu-track rounded-full overflow-hidden p-0.5">
                        <div
                          className={`h-full rounded-full ${getStatusBarClass(status)} transition-all duration-300`}
                          style={{ width: `${Math.max(pct, 3)}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* POS UAT Status Distribution */}
          <div className="neu-card p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <h2 className="font-display text-base sm:text-lg font-extrabold tracking-tight text-[var(--text)]">
                  POS UAT Test Status
                </h2>
                {selectedPosType !== 'ALL' && (
                  <div className="text-xs font-medium text-[var(--brand)] truncate">
                    POS Type: {selectedPosType}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('pos_uat', activePosUatPreset)}
                className="neu-btn min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[var(--brand)] cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {uatStats.sorted.length === 0 ? (
              <div className="neu-well rounded-2xl p-4 text-sm text-[var(--text-3)]">
                {posUat.length === 0
                  ? 'No POS UAT terminal records logged yet.'
                  : selectedPosType !== 'ALL'
                    ? 'No recorded test status values match the selected POS Type.'
                    : 'No recorded test status values yet.'}
              </div>
            ) : (
              <div className="space-y-1.5">
                {uatStats.sorted.map(([status, count]) => {
                  const pct = Math.round((count / uatStats.recordedCount) * 100);
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => onNavigate('pos_uat', { ...activePosUatPreset, status })}
                      className="w-full min-h-[46px] text-left group cursor-pointer rounded-2xl px-2.5 py-1.5 -mx-2.5 hover:bg-black/[0.025] dark:hover:bg-white/[0.03] active:bg-black/[0.04] transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span
                          className={`font-semibold group-hover:underline truncate ${getStatusColorClass(status)}`}
                        >
                          {status}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums font-medium text-[var(--text-3)] shrink-0">
                          <span>
                            {count} ({pct}%)
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 opacity-55" aria-hidden="true" />
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full neu-track rounded-full overflow-hidden p-0.5">
                        <div
                          className={`h-full rounded-full ${getStatusBarClass(status)} transition-all duration-300`}
                          style={{ width: `${Math.max(pct, 3)}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Recent Activity Feed */}
      <section className="neu-card p-4 sm:p-6 space-y-3.5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-display text-base sm:text-lg font-extrabold tracking-tight text-[var(--text)]">
            Recent Activity
          </h2>
          <span className="font-mono text-xs tabular-nums text-[var(--text-3)] shrink-0">
            {auditLogs.length} events
          </span>
        </div>

        {auditLogs.length === 0 ? (
          <div className="neu-well rounded-2xl p-4 text-sm text-[var(--text-3)] leading-relaxed">
            Record additions, edits, workbook imports, and team invites will be logged here with
            author email and timestamp.
          </div>
        ) : (
          <div className="neu-well rounded-[20px] px-4 py-1.5 max-h-[300px] overflow-y-auto divide-y divide-[var(--line)]">
            {auditLogs.slice(0, 12).map((log) => (
              <div
                key={log.id}
                className="py-2.5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-3 text-sm"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="text-[var(--text)] font-semibold break-words sm:truncate">
                    {log.summary}
                  </div>
                  <div className="text-xs text-[var(--text-3)] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="font-mono break-all sm:break-normal">
                      {formatActorLabel(log.actorEmail)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{log.entityType.replace('_', ' ')}</span>
                    {log.changedFields.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Fields: {log.changedFields.slice(0, 5).join(', ')}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="font-mono text-[11px] sm:text-xs tabular-nums text-[var(--text-3)] shrink-0">
                  {formatTimestamp(log.createdAt)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
