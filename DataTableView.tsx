import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Columns3,
  LayoutList,
  Pin,
  Plus,
  Search,
  SlidersHorizontal,
  Table2,
  Upload,
  X,
} from 'lucide-react';
import { sortFilterValues } from '../lib/filters';
import type { BaseAuditMeta, ColumnDef } from '../types/pos';

export interface TableFilterConfig<T> {
  key: keyof T & string;
  label: string;
  allLabel: string;
  sortMode?: 'alpha' | 'month';
  alwaysVisible?: boolean;
  staticOptions?: readonly string[];
}

interface DataTableViewProps<T extends BaseAuditMeta & { id: string }> {
  title: string;
  subtitle: string;
  sheetName: string;
  records: T[];
  columns: ColumnDef<T>[];
  statusKey?: keyof T & string;
  statusLabel?: string;
  filters?: TableFilterConfig<T>[];
  initialStatusFilter?: string;
  initialFilters?: Record<string, string>;
  onClearInitialFilters?: () => void;
  onAddRecord: () => void;
  onSelectRecord: (record: T) => void;
  onImportExcel?: () => void;
  canEdit?: boolean;
  pinnedIds?: Set<string>;
  onTogglePin?: (record: T) => void;
}

function getStatusToneText(raw: string): string {
  const lower = raw.trim().toLowerCase();
  if (lower === 'live') return 'text-[var(--ok-text)]';
  if (lower.includes('pending') || lower.includes('dev')) return 'text-[var(--wait)]';
  if (lower.includes('return') || lower.includes('cancel') || lower.includes('fail')) {
    return 'text-[var(--accent)]';
  }
  return 'text-[var(--brand)]';
}

function renderStatusText(raw: string) {
  const val = raw.trim();
  if (val === '') {
    return null;
  }
  const lower = val.toLowerCase();
  let tone = 'text-[var(--text)]';
  if (lower === 'live') tone = 'text-[var(--ok-text)] font-bold';
  else if (lower.includes('pending') || lower.includes('dev')) tone = 'text-[var(--wait)] font-semibold';
  else if (lower.includes('return') || lower.includes('cancel') || lower.includes('fail')) {
    tone = 'text-[var(--accent)] font-semibold';
  }
  return <span className={tone}>{val}</span>;
}

/** Pick the most recognizable title column for mobile cards */
function getCardTitleColumn<T>(columns: ColumnDef<T>[]): ColumnDef<T> {
  const preferredKeys = ['outletName', 'terminalName', 'vendorCompany', 'serialNumber', 'mid'];
  for (const k of preferredKeys) {
    const found = columns.find((c) => c.key === k);
    if (found) return found;
  }
  return columns[0];
}

export function DataTableView<T extends BaseAuditMeta & { id: string }>({
  title,
  subtitle,
  sheetName,
  records,
  columns,
  statusKey,
  statusLabel = 'STATUS',
  filters = [],
  initialStatusFilter = 'ALL',
  initialFilters = {},
  onClearInitialFilters,
  onAddRecord,
  onSelectRecord,
  onImportExcel,
  canEdit = false,
  pinnedIds,
  onTogglePin,
}: DataTableViewProps<T>) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(initialStatusFilter);
  const [filterValues, setFilterValues] = useState<Record<string, string>>(() => ({
    ...initialFilters,
  }));
  const [sortKey, setSortKey] = useState<string>('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [showAllColumns, setShowAllColumns] = useState(false);
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [mobileViewMode, setMobileViewMode] = useState<'cards' | 'table'>('cards');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(
    () =>
      initialStatusFilter !== 'ALL' ||
      Object.values(initialFilters).some((v) => v && v !== 'ALL')
  );

  const getFilterValue = (key: string) => filterValues[key] ?? 'ALL';

  const matchesSearch = (rec: T, normalizedQuery: string) => {
    if (!normalizedQuery) return true;
    return columns.some((col) =>
      String(rec[col.key] ?? '').toLowerCase().includes(normalizedQuery)
    );
  };

  const pinnedCountInSheet = useMemo(() => {
    if (!pinnedIds || pinnedIds.size === 0) return 0;
    return records.filter((rec) => pinnedIds.has(rec.id)).length;
  }, [records, pinnedIds]);

  // Records filtered by search + all non-status filters (used to compute live status summary counts)
  const recordsBeforeStatus = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      if (pinnedOnly && pinnedIds && !pinnedIds.has(rec.id)) {
        return false;
      }
      for (const f of filters) {
        const selected = filterValues[f.key] ?? 'ALL';
        if (selected !== 'ALL') {
          const val = String(rec[f.key] ?? '').trim();
          if (val !== selected) return false;
        }
      }
      return matchesSearch(rec, q);
    });
  }, [records, filters, filterValues, searchQuery, columns, pinnedOnly, pinnedIds]);

  // Faceted options + counts for each configured dropdown filter
  const filterMeta = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const map: Record<string, { options: { value: string; count: number }[]; totalUnique: number }> =
      {};

    for (const target of filters) {
      const staticList = target.staticOptions ? [...target.staticOptions] : [];
      const staticSet = new Set(staticList);
      const dynamicValues = new Set<string>();
      const counts = new Map<string, number>();

      records.forEach((rec) => {
        const val = String(rec[target.key] ?? '').trim();
        if (val !== '' && !staticSet.has(val)) {
          dynamicValues.add(val);
        }
      });

      records.forEach((rec) => {
        const val = String(rec[target.key] ?? '').trim();
        if (val === '') return;

        if (statusKey && statusFilter !== 'ALL') {
          if (String(rec[statusKey] ?? '').trim() !== statusFilter) return;
        }

        for (const other of filters) {
          if (other.key === target.key) continue;
          const selected = filterValues[other.key] ?? 'ALL';
          if (selected !== 'ALL' && String(rec[other.key] ?? '').trim() !== selected) {
            return;
          }
        }

        if (!matchesSearch(rec, q)) return;

        counts.set(val, (counts.get(val) ?? 0) + 1);
      });

      const sortedDynamic = sortFilterValues(Array.from(dynamicValues), target.sortMode ?? 'alpha');
      const orderedValues = [...staticList, ...sortedDynamic];
      map[target.key] = {
        options: orderedValues.map((value) => ({
          value,
          count: counts.get(value) ?? 0,
        })),
        totalUnique: orderedValues.length,
      };
    }

    return map;
  }, [records, filters, filterValues, statusKey, statusFilter, searchQuery, columns]);

  // All non-blank recorded statuses across the dataset + live counts inside recordsBeforeStatus
  const statusBreakdown = useMemo(() => {
    if (!statusKey) return { options: [] as { value: string; count: number }[], totalRecorded: 0 };

    const allStatuses = new Set<string>();
    records.forEach((rec) => {
      const val = String(rec[statusKey] ?? '').trim();
      if (val !== '') allStatuses.add(val);
    });

    const sliceCounts = new Map<string, number>();
    let totalRecorded = 0;
    recordsBeforeStatus.forEach((rec) => {
      const val = String(rec[statusKey] ?? '').trim();
      if (val !== '') {
        totalRecorded += 1;
        sliceCounts.set(val, (sliceCounts.get(val) ?? 0) + 1);
      }
    });

    const options = Array.from(allStatuses)
      .sort((a, b) => {
        const diff = (sliceCounts.get(b) ?? 0) - (sliceCounts.get(a) ?? 0);
        if (diff !== 0) return diff;
        return a.localeCompare(b);
      })
      .map((value) => ({
        value,
        count: sliceCounts.get(value) ?? 0,
      }));

    return { options, totalRecorded };
  }, [records, recordsBeforeStatus, statusKey]);

  const visibleColumns = useMemo(() => {
    if (showAllColumns) return columns;
    return columns.filter((c) => c.defaultVisible !== false);
  }, [columns, showAllColumns]);

  const cardTitleCol = useMemo(() => getCardTitleColumn(columns), [columns]);
  const cardDetailCols = useMemo(
    () =>
      columns
        .filter((c) => c.defaultVisible !== false && c.key !== cardTitleCol.key && c.key !== statusKey)
        .slice(0, 6),
    [columns, cardTitleCol.key, statusKey]
  );

  const filteredAndSorted = useMemo(() => {
    const filtered =
      statusKey && statusFilter !== 'ALL'
        ? recordsBeforeStatus.filter((rec) => String(rec[statusKey] ?? '').trim() === statusFilter)
        : recordsBeforeStatus;

    if (!sortKey) return filtered;

    return [...filtered].sort((a, b) => {
      const av = String(a[sortKey as keyof T] ?? '');
      const bv = String(b[sortKey as keyof T] ?? '');
      const cmp = av.localeCompare(bv, undefined, { numeric: true, sensitivity: 'base' });
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [recordsBeforeStatus, statusKey, statusFilter, sortKey, sortDir]);

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilterValues((prev) => ({ ...prev, [key]: value }));
    if (onClearInitialFilters) onClearInitialFilters();
  };

  const handleStatusChange = (val: string) => {
    setStatusFilter(val);
    if (onClearInitialFilters) onClearInitialFilters();
  };

  const handleResetAll = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
    setFilterValues({});
    setPinnedOnly(false);
    if (onClearInitialFilters) onClearInitialFilters();
  };

  const activeExtraFilters = filters.filter((f) => getFilterValue(f.key) !== 'ALL');
  const activeDropdownFilterCount =
    activeExtraFilters.length + (statusFilter !== 'ALL' ? 1 : 0);
  const hasFilters =
    searchQuery.trim() !== '' ||
    statusFilter !== 'ALL' ||
    activeExtraFilters.length > 0 ||
    pinnedOnly;

  const visibleDropdownFilters = filters.filter(
    (f) => f.alwaysVisible || (filterMeta[f.key]?.totalUnique ?? 0) > 0
  );

  const totalDropdownCount = visibleDropdownFilters.length + (statusKey ? 1 : 0);
  const dropdownGridClass =
    totalDropdownCount >= 5
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5'
      : totalDropdownCount === 4
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
        : totalDropdownCount === 3
          ? 'grid-cols-1 sm:grid-cols-3'
          : totalDropdownCount === 2
            ? 'grid-cols-1 sm:grid-cols-2'
            : 'grid-cols-1';

  const renderEmptyState = () => (
    <div className="px-4 py-10 sm:px-6 sm:py-14 text-center">
      <div className="space-y-3 max-w-md mx-auto">
        <p className="font-display text-base sm:text-lg font-bold text-[var(--text)]">
          {records.length === 0
            ? `No ${sheetName} records yet`
            : 'No records match your search or filters'}
        </p>
        <p className="text-xs sm:text-sm text-[var(--text-3)] leading-relaxed">
          {records.length === 0
            ? 'Add your first record manually or import your Excel workbook.'
            : 'Try resetting your filters or picking another Month, POS Type, or Status.'}
        </p>
        {records.length === 0 ? (
          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 sm:gap-3">
            {onImportExcel && (
              <button
                type="button"
                onClick={onImportExcel}
                className="neu-btn-primary min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Import Excel (.xlsx)
              </button>
            )}
            <button
              type="button"
              onClick={onAddRecord}
              className={`${
                onImportExcel ? 'neu-btn text-[var(--text)]' : 'neu-btn-primary'
              } min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold cursor-pointer`}
            >
              <Plus className="w-4 h-4" />
              Add First Record
            </button>
          </div>
        ) : (
          hasFilters && (
            <div className="pt-2">
              <button
                type="button"
                onClick={handleResetAll}
                className="neu-btn min-h-[46px] inline-flex items-center justify-center gap-1.5 px-5 py-2 text-xs font-semibold text-[var(--text)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Reset Filters
              </button>
            </div>
          )
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-5 sm:space-y-7">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 sm:gap-5">
        <div className="space-y-1 min-w-0">
          <div className="text-xs font-mono font-medium text-[var(--brand)]">
            Workbook Sheet · {sheetName}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-[var(--text)]">
            {title}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-3)] leading-relaxed">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
          {/* Mobile Cards / Table Switcher */}
          <div
            role="group"
            aria-label="Mobile layout view"
            className="md:hidden neu-well rounded-2xl p-1 inline-flex items-center gap-1"
          >
            <button
              type="button"
              onClick={() => setMobileViewMode('cards')}
              aria-pressed={mobileViewMode === 'cards'}
              className={`min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                mobileViewMode === 'cards'
                  ? 'neu-btn text-[var(--brand)]'
                  : 'rounded-xl text-[var(--text-3)]'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileViewMode('table')}
              aria-pressed={mobileViewMode === 'table'}
              className={`min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                mobileViewMode === 'table'
                  ? 'neu-btn text-[var(--brand)]'
                  : 'rounded-xl text-[var(--text-3)]'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Table</span>
            </button>
          </div>

          {/* Desktop Column Density Toggle */}
          <button
            type="button"
            onClick={() => setShowAllColumns((v) => !v)}
            className="hidden md:inline-flex neu-btn min-h-[44px] items-center gap-2 px-4 py-2 text-xs font-semibold text-[var(--text-2)] hover:text-[var(--text)] cursor-pointer whitespace-nowrap"
          >
            <Columns3 className="w-4 h-4 text-[var(--brand)]" />
            <span>
              {showAllColumns
                ? `Compact View (${columns.filter((c) => c.defaultVisible !== false).length})`
                : `All ${columns.length} Columns`}
            </span>
          </button>

          <button
            type="button"
            onClick={onAddRecord}
            className="neu-btn-primary flex-1 sm:flex-none min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Add Record</span>
          </button>
        </div>
      </div>

      {/* Unified Neumorphic Filter & Status Check Card */}
      <section
        aria-label={`Filter ${sheetName} records`}
        className="neu-card p-4 sm:p-6 space-y-4 sm:space-y-5"
      >
        {/* Search Row + Mobile Collapsible Filter Trigger */}
        <div className="flex flex-col md:flex-row md:items-center gap-3 sm:gap-4">
          <div className="hidden md:flex items-center gap-3 shrink-0">
            <span
              aria-hidden="true"
              className="neu-well-deep w-10 h-10 rounded-xl flex items-center justify-center text-[var(--brand)] shrink-0"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </span>
            <div className="flex items-center gap-2">
              <span className="font-display text-sm font-bold text-[var(--text)]">
                Filter &amp; Check
              </span>
              <span className="text-xs text-[var(--text-3)]" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-xs tabular-nums font-medium text-[var(--text-3)]">
                {filteredAndSorted.length} / {records.length}
              </span>
            </div>
          </div>

          <div className="relative flex-1 min-w-0">
            <Search
              className="w-4 h-4 text-[var(--text-3)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${sheetName} (MID, TID, Name, Remarks)…`}
              className="neu-input w-full min-h-[46px] pl-11 pr-4 py-2.5 text-base sm:text-sm"
            />
          </div>

          {/* Mobile Compact Controls Row (Filter Drawer Toggle + Pinned + Reset) */}
          <div className="flex items-center gap-2 md:contents">
            {totalDropdownCount > 0 && (
              <button
                type="button"
                onClick={() => setMobileFiltersOpen((v) => !v)}
                aria-expanded={mobileFiltersOpen}
                className={`md:hidden flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  activeDropdownFilterCount > 0
                    ? 'neu-btn-active'
                    : 'neu-btn text-[var(--text-2)]'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  Filters{activeDropdownFilterCount > 0 ? ` (${activeDropdownFilterCount})` : ''}
                </span>
                {mobileFiltersOpen ? (
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            )}

            {onTogglePin && (pinnedCountInSheet > 0 || pinnedOnly) && (
              <button
                type="button"
                onClick={() => setPinnedOnly((v) => !v)}
                aria-pressed={pinnedOnly}
                className={`${
                  pinnedOnly ? 'neu-btn-active' : 'neu-btn text-[var(--text-2)] hover:text-[var(--text)]'
                } min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0`}
              >
                <Pin
                  className={`w-3.5 h-3.5 ${pinnedOnly ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
                <span>Pinned ({pinnedCountInSheet})</span>
              </button>
            )}

            {hasFilters && (
              <button
                type="button"
                onClick={handleResetAll}
                className="neu-btn min-h-[44px] inline-flex items-center justify-center gap-1 px-3.5 sm:px-4 py-2 text-xs font-semibold text-[var(--text-2)] hover:text-[var(--text)] cursor-pointer whitespace-nowrap shrink-0"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Carved Select Boxes (Collapsible on mobile, always open on md+ desktop) */}
        {totalDropdownCount > 0 && (
          <div className={`${mobileFiltersOpen ? 'block' : 'hidden'} md:block`}>
            <div className={`grid ${dropdownGridClass} gap-3 sm:gap-4`}>
              {visibleDropdownFilters.map((f) => {
                const currentVal = getFilterValue(f.key);
                const opts = filterMeta[f.key]?.options ?? [];
                const isActive = currentVal !== 'ALL';
                const selectId = `filter-${sheetName}-${f.key}`;

                return (
                  <div key={f.key} className="space-y-1.5">
                    <label
                      htmlFor={selectId}
                      className="block text-[11px] font-bold tracking-wide text-[var(--text-3)] pl-1"
                    >
                      {f.label}
                    </label>
                    <select
                      id={selectId}
                      value={currentVal}
                      onChange={(e) => handleFilterChange(f.key, e.target.value)}
                      className={`w-full min-h-[46px] px-3.5 sm:px-4 py-2.5 text-base sm:text-sm cursor-pointer ${
                        isActive ? 'neu-input-active' : 'neu-input'
                      }`}
                    >
                      <option value="ALL">
                        {f.allLabel} ({opts.length})
                      </option>
                      {opts.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.value} ({opt.count})
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}

              {statusKey && (
                <div className="space-y-1.5">
                  <label
                    htmlFor={`filter-${sheetName}-status`}
                    className="block text-[11px] font-bold tracking-wide text-[var(--text-3)] pl-1"
                  >
                    {statusLabel}
                  </label>
                  <select
                    id={`filter-${sheetName}-status`}
                    value={statusFilter}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    className={`w-full min-h-[46px] px-3.5 sm:px-4 py-2.5 text-base sm:text-sm cursor-pointer ${
                      statusFilter !== 'ALL' ? 'neu-input-active' : 'neu-input'
                    }`}
                  >
                    <option value="ALL">
                      All Statuses ({recordsBeforeStatus.length})
                    </option>
                    {statusBreakdown.options.map((st) => (
                      <option key={st.value} value={st.value}>
                        {st.value} ({st.count})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Carved Inset Status Summary Strip (Swipeable single row on mobile, wrapped on desktop) */}
        {statusKey && (
          <div className="neu-well rounded-[18px] sm:rounded-[20px] p-2 sm:p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex flex-nowrap md:flex-wrap items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 md:pb-0">
              <button
                type="button"
                onClick={() => handleStatusChange('ALL')}
                className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                  statusFilter === 'ALL'
                    ? 'neu-btn text-[var(--brand)]'
                    : 'rounded-xl text-[var(--text-2)] hover:text-[var(--text)] transition-colors'
                }`}
              >
                <span>All</span>
                <span className="font-mono tabular-nums text-[11px] opacity-80">
                  {recordsBeforeStatus.length}
                </span>
              </button>

              {statusBreakdown.options.map((st) => {
                const isActive = statusFilter === st.value;
                const toneText = getStatusToneText(st.value);
                return (
                  <button
                    key={st.value}
                    type="button"
                    onClick={() => handleStatusChange(isActive ? 'ALL' : st.value)}
                    className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? `neu-btn ${toneText}`
                        : 'rounded-xl text-[var(--text-2)] hover:text-[var(--text)] transition-colors'
                    }`}
                  >
                    <span>{st.value}</span>
                    <span className="font-mono tabular-nums text-[11px] opacity-80">
                      {st.count}
                    </span>
                  </button>
                );
              })}

              {statusBreakdown.options.length === 0 && (
                <span className="text-xs text-[var(--text-3)] px-2 py-1">
                  No recorded status values in this view
                </span>
              )}
            </div>

            {activeExtraFilters.length > 0 && (
              <div className="text-xs text-[var(--text-3)] flex flex-wrap items-center gap-2 px-2 shrink-0">
                {activeExtraFilters.map((f, idx) => (
                  <span key={f.key} className="inline-flex items-center gap-1.5">
                    {idx > 0 && <span aria-hidden="true">·</span>}
                    <span>
                      {f.label}:{' '}
                      <strong className="font-bold text-[var(--text)]">
                        {getFilterValue(f.key)}
                      </strong>
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Record Count & Tap Guidance Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 sm:px-2 text-xs text-[var(--text-3)]">
        <span className="font-mono tabular-nums font-medium">
          Showing {filteredAndSorted.length} of {records.length} records
        </span>
        <span>
          {canEdit
            ? 'Tap any item to inspect, edit, or view history'
            : 'Tap any item to inspect details or view history'}
        </span>
      </div>

      {/* MOBILE CARD LIST VIEW (Zero Horizontal Scroll on Narrow Screens) */}
      <div className={mobileViewMode === 'cards' ? 'md:hidden space-y-3.5' : 'hidden'}>
        {filteredAndSorted.length === 0 ? (
          <div className="neu-card p-3">
            <div className="neu-well rounded-[20px]">{renderEmptyState()}</div>
          </div>
        ) : (
          filteredAndSorted.map((record) => {
            const isPinned = pinnedIds?.has(record.id) ?? false;
            const primaryTitle =
              String(record[cardTitleCol.key] ?? '').trim() ||
              String(record[columns[0].key] ?? '').trim() ||
              `Untitled ${sheetName}`;
            const rawStatus = statusKey ? String(record[statusKey] ?? '').trim() : '';

            return (
              <article
                key={record.id}
                onClick={() => onSelectRecord(record)}
                className="neu-card-interactive p-4 space-y-3 cursor-pointer"
              >
                {/* Card Header: Title + Status + 44px Pin Action */}
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <h3 className="font-display text-base font-extrabold tracking-tight text-[var(--text)] leading-snug break-words">
                      {primaryTitle}
                    </h3>
                    {rawStatus && (
                      <div className="text-xs leading-snug">{renderStatusText(rawStatus)}</div>
                    )}
                  </div>

                  {onTogglePin && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onTogglePin(record);
                      }}
                      aria-pressed={isPinned}
                      aria-label={isPinned ? 'Unpin from review list' : 'Pin for quick review'}
                      className={`w-11 h-11 min-w-[44px] min-h-[44px] inline-flex items-center justify-center cursor-pointer shrink-0 ${
                        isPinned
                          ? 'neu-btn-active text-[var(--brand)]'
                          : 'neu-btn text-[var(--text-3)]'
                      }`}
                    >
                      <Pin
                        className={`w-4 h-4 ${isPinned ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  )}
                </div>

                {/* Key Fields 2-Column Scannable Grid */}
                <dl className="neu-well rounded-[18px] p-3 grid grid-cols-2 gap-x-3 gap-y-2.5">
                  {cardDetailCols.map((col) => {
                    const val = String(record[col.key] ?? '').trim();
                    return (
                      <div key={col.key} className="min-w-0">
                        <dt className="text-[10px] font-bold tracking-wide text-[var(--text-3)] truncate">
                          {col.label}
                        </dt>
                        <dd
                          className={`mt-0.5 text-xs truncate ${
                            col.mono ? 'font-mono tabular-nums' : 'font-medium'
                          } ${val ? 'text-[var(--text)]' : 'text-[var(--text-3)]'}`}
                        >
                          {val || '—'}
                        </dd>
                      </div>
                    );
                  })}
                </dl>

                {/* Subtle Disclosure Row */}
                <div className="flex items-center justify-between text-[11px] font-medium text-[var(--text-3)] px-0.5">
                  <span>{canEdit ? 'Tap to view or edit all fields' : 'Tap to view all fields'}</span>
                  <ChevronRight className="w-4 h-4 text-[var(--brand)] shrink-0" aria-hidden="true" />
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* DESKTOP DATA TABLE (and optional Mobile Table Mode) */}
      <div className={mobileViewMode === 'table' ? 'block' : 'hidden md:block'}>
        <div className="neu-card p-3 sm:p-4">
          <div className="neu-well rounded-[20px] sm:rounded-[24px] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--line)]">
                    {onTogglePin && (
                      <th
                        className="w-12 pl-3 sm:pl-4 pr-1 py-3.5 text-center text-xs font-bold text-[var(--text-3)] select-none"
                        aria-label="Pin for sidebar review"
                        title="Pin to sidebar for quick review"
                      >
                        <Pin className="w-3.5 h-3.5 mx-auto opacity-65" aria-hidden="true" />
                      </th>
                    )}
                    {visibleColumns.map((col) => {
                      const isSorted = sortKey === col.key;
                      return (
                        <th
                          key={col.key}
                          className="px-3.5 sm:px-4 py-3.5 text-xs font-bold text-[var(--text-3)] whitespace-nowrap select-none"
                        >
                          <button
                            type="button"
                            onClick={() => handleSort(col.key)}
                            className="min-h-[36px] inline-flex items-center gap-1.5 hover:text-[var(--text)] transition-colors cursor-pointer"
                          >
                            <span>{col.label}</span>
                            {isSorted ? (
                              sortDir === 'asc' ? (
                                <ArrowUp className="w-3.5 h-3.5 text-[var(--brand)]" />
                              ) : (
                                <ArrowDown className="w-3.5 h-3.5 text-[var(--brand)]" />
                              )
                            ) : (
                              <ArrowUpDown className="w-3.5 h-3.5 opacity-40" />
                            )}
                          </button>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)] text-sm">
                  {filteredAndSorted.length === 0 ? (
                    <tr>
                      <td colSpan={visibleColumns.length + (onTogglePin ? 1 : 0)}>
                        {renderEmptyState()}
                      </td>
                    </tr>
                  ) : (
                    filteredAndSorted.map((record) => {
                      const isPinned = pinnedIds?.has(record.id) ?? false;
                      return (
                        <tr
                          key={record.id}
                          onClick={() => onSelectRecord(record)}
                          className="hover:bg-black/[0.03] dark:hover:bg-white/[0.03] transition-colors cursor-pointer"
                        >
                          {onTogglePin && (
                            <td
                              className="w-12 pl-3 sm:pl-4 pr-1 py-2 text-center"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => onTogglePin(record)}
                                aria-pressed={isPinned}
                                aria-label={isPinned ? 'Unpin from sidebar' : 'Pin to sidebar for review'}
                                title={isPinned ? 'Pinned to sidebar (click to unpin)' : 'Pin to sidebar'}
                                className={`w-10 h-10 sm:w-9 sm:h-9 inline-flex items-center justify-center cursor-pointer ${
                                  isPinned
                                    ? 'neu-btn-active text-[var(--brand)]'
                                    : 'neu-btn text-[var(--text-3)] hover:text-[var(--brand)] opacity-80 hover:opacity-100'
                                }`}
                              >
                                <Pin
                                  className={`w-3.5 h-3.5 ${isPinned ? 'fill-current' : ''}`}
                                  aria-hidden="true"
                                />
                              </button>
                            </td>
                          )}
                          {visibleColumns.map((col) => {
                            const raw = String(record[col.key] ?? '');
                            return (
                              <td
                                key={col.key}
                                className={`px-3.5 sm:px-4 py-3 max-w-[260px] truncate ${
                                  col.mono ? 'font-mono text-xs tabular-nums' : 'text-sm'
                                } text-[var(--text)]`}
                                title={raw || undefined}
                              >
                                {col.isStatus ? (
                                  renderStatusText(raw)
                                ) : raw ? (
                                  raw
                                ) : (
                                  <span className="text-[var(--text-3)]">—</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
