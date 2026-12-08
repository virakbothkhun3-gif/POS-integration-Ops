import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, Check, ChevronDown, ChevronLeft, ChevronRight, RotateCcw, X } from 'lucide-react';
import { parseMonthLabel } from '../lib/filters';

const MONTHS = [
  { index: 1, short: 'Jan', full: 'January' },
  { index: 2, short: 'Feb', full: 'February' },
  { index: 3, short: 'Mar', full: 'March' },
  { index: 4, short: 'Apr', full: 'April' },
  { index: 5, short: 'May', full: 'May' },
  { index: 6, short: 'Jun', full: 'June' },
  { index: 7, short: 'Jul', full: 'July' },
  { index: 8, short: 'Aug', full: 'August' },
  { index: 9, short: 'Sep', full: 'September' },
  { index: 10, short: 'Oct', full: 'October' },
  { index: 11, short: 'Nov', full: 'November' },
  { index: 12, short: 'Dec', full: 'December' },
] as const;

export function formatMonthYear(month: number, year: number): string {
  const m = MONTHS.find((item) => item.index === month) ?? MONTHS[0];
  return `${m.short} ${year}`;
}

interface MonthPickerFieldProps {
  id: string;
  value: string;
  readOnly?: boolean;
  onChange: (nextValue: string) => void;
}

export function MonthPickerField({
  id,
  value,
  readOnly = false,
  onChange,
}: MonthPickerFieldProps) {
  const now = useMemo(() => new Date(), []);
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const [open, setOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'months' | 'years'>('months');
  const [displayYear, setDisplayYear] = useState<number>(currentYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(currentMonth);
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);

  const openPicker = () => {
    if (readOnly) return;
    const parsed = parseMonthLabel(value);
    const initialYear = parsed?.year ?? currentYear;
    const initialMonth = parsed?.month ?? currentMonth;
    setDisplayYear(initialYear);
    setSelectedYear(initialYear);
    setSelectedMonth(initialMonth);
    setViewMode('months');
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  const decadeStart = Math.floor(displayYear / 12) * 12;
  const yearGrid = useMemo(
    () => Array.from({ length: 12 }, (_, idx) => decadeStart + idx),
    [decadeStart],
  );

  const stagedMonthObj = MONTHS.find((m) => m.index === selectedMonth) ?? MONTHS[0];
  const stagedShortLabel = formatMonthYear(selectedMonth, selectedYear);
  const stagedFullLabel = `${stagedMonthObj.full} ${selectedYear}`;

  const handleStepYear = (delta: number) => {
    if (viewMode === 'months') {
      const nextYr = displayYear + delta;
      setDisplayYear(nextYr);
      setSelectedYear(nextYr);
    } else {
      setDisplayYear((y) => y + delta * 12);
    }
  };

  const handleConfirm = () => {
    onChange(stagedShortLabel);
    setOpen(false);
  };

  const handleClear = () => {
    onChange('');
    setOpen(false);
  };

  const handleJumpToday = () => {
    setDisplayYear(currentYear);
    setSelectedYear(currentYear);
    setSelectedMonth(currentMonth);
    setViewMode('months');
  };

  const pickerDialog = open ? (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Choose month and year"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md neu-modal-glass rounded-t-[28px] rounded-b-none sm:rounded-[32px] text-[var(--text)] flex flex-col overflow-hidden max-h-[90dvh]"
      >
        {/* Mobile Grab Handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
          <span className="w-10 h-1.5 rounded-full bg-[var(--line-strong)]" />
        </div>

        {/* Picker Header */}
        <div className="px-5 sm:px-6 pt-3 pb-4 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--brand)]">
              Calendar Month Picker
            </div>
            <div className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--text)] truncate">
              {stagedFullLabel}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close month picker"
            className="neu-btn w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Year / Decade Navigation Bar */}
        <div className="px-5 sm:px-6 pb-4 shrink-0">
          <div className="neu-well rounded-2xl p-2 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => handleStepYear(-1)}
              aria-label={viewMode === 'months' ? 'Previous year' : 'Previous 12 years'}
              className="neu-btn w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text)] cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setViewMode((m) => (m === 'months' ? 'years' : 'months'))}
              aria-label={
                viewMode === 'months'
                  ? `Current year ${displayYear}. Tap to choose from year grid`
                  : 'Back to month grid'
              }
              className="neu-btn flex-1 min-h-[44px] px-3 py-2 flex items-center justify-center gap-1.5 text-sm sm:text-base font-display font-extrabold tracking-tight text-[var(--text)] cursor-pointer"
            >
              <span className="tabular-nums">
                {viewMode === 'months'
                  ? displayYear
                  : `${decadeStart} – ${decadeStart + 11}`}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-[var(--brand)] transition-transform duration-200 ${
                  viewMode === 'years' ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() => handleStepYear(1)}
              aria-label={viewMode === 'months' ? 'Next year' : 'Next 12 years'}
              className="neu-btn w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text)] cursor-pointer shrink-0"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Calendar Grid (Months or Years) */}
        <div className="px-5 sm:px-6 pb-4 overflow-y-auto">
          {viewMode === 'months' ? (
            <div
              role="grid"
              aria-label={`Months in ${displayYear}`}
              className="grid grid-cols-3 gap-2.5 sm:gap-3"
            >
              {MONTHS.map((m) => {
                const isSelected =
                  selectedMonth === m.index && selectedYear === displayYear;
                const isCurrent =
                  currentMonth === m.index && currentYear === displayYear;

                return (
                  <button
                    key={m.index}
                    type="button"
                    aria-pressed={isSelected}
                    aria-label={`${m.full} ${displayYear}`}
                    onClick={() => {
                      setSelectedMonth(m.index);
                      setSelectedYear(displayYear);
                    }}
                    className={`min-h-[54px] px-3 py-2.5 flex flex-col items-center justify-center gap-0.5 cursor-pointer relative ${
                      isSelected
                        ? 'neu-btn-primary font-bold'
                        : 'neu-btn text-[var(--text)] font-semibold'
                    }`}
                  >
                    <span className="text-sm sm:text-base leading-none tracking-tight">
                      {m.short}
                    </span>
                    <span
                      className={`text-[10px] font-mono tabular-nums leading-none ${
                        isSelected
                          ? 'text-[var(--on-brand)] opacity-85'
                          : isCurrent
                            ? 'text-[var(--brand)] font-bold'
                            : 'text-[var(--text-2)] opacity-80'
                      }`}
                    >
                      {isCurrent ? 'Now' : String(m.index).padStart(2, '0')}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div
              role="grid"
              aria-label={`Years ${decadeStart} to ${decadeStart + 11}`}
              className="grid grid-cols-3 gap-2.5 sm:gap-3"
            >
              {yearGrid.map((yr) => {
                const isSelected = selectedYear === yr;
                const isCurrent = currentYear === yr;

                return (
                  <button
                    key={yr}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setDisplayYear(yr);
                      setSelectedYear(yr);
                      setViewMode('months');
                    }}
                    className={`min-h-[54px] px-3 py-2.5 flex flex-col items-center justify-center gap-0.5 cursor-pointer tabular-nums ${
                      isSelected
                        ? 'neu-btn-primary font-bold'
                        : 'neu-btn text-[var(--text)] font-semibold'
                    }`}
                  >
                    <span className="text-sm sm:text-base leading-none">{yr}</span>
                    {isCurrent && (
                      <span
                        className={`text-[10px] font-mono leading-none ${
                          isSelected
                            ? 'text-[var(--on-brand)] opacity-85'
                            : 'text-[var(--brand)] font-bold'
                        }`}
                      >
                        Current
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Quick Jump to Current Month & Clear */}
          <div className="mt-4 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleJumpToday}
              className="neu-btn min-h-[44px] px-4 py-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand)] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>This Month ({formatMonthYear(currentMonth, currentYear)})</span>
            </button>

            {value && (
              <button
                type="button"
                onClick={handleClear}
                className="neu-btn min-h-[44px] px-4 py-2 text-xs font-semibold text-[var(--accent)] cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Picker Confirmation Footer */}
        <div className="px-5 sm:px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-[var(--line)] flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="neu-btn min-h-[48px] px-4 sm:px-5 py-2.5 text-sm font-semibold text-[var(--text-2)] hover:text-[var(--text)] cursor-pointer whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="neu-btn-primary flex-1 min-h-[48px] px-5 py-2.5 inline-flex items-center justify-center gap-2 text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Confirm · {stagedShortLabel}</span>
          </button>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      <button
        id={id}
        type="button"
        disabled={readOnly}
        onClick={openPicker}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={value ? `Month: ${value}. Tap to change month and year` : 'Select month and year'}
        className={`neu-input w-full min-h-[48px] px-4 py-2.5 text-base sm:text-sm flex items-center justify-between gap-2.5 text-left ${
          readOnly ? 'opacity-85 cursor-default' : 'cursor-pointer'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Calendar
            className={`w-4 h-4 shrink-0 ${
              value ? 'text-[var(--brand)]' : 'text-[var(--text-3)]'
            }`}
            aria-hidden="true"
          />
          <span
            className={`truncate ${
              value ? 'text-[var(--text)] font-medium' : 'text-[var(--placeholder)]'
            }`}
          >
            {value || 'Select month & year'}
          </span>
        </span>
        {!readOnly && (
          <ChevronDown className="w-4 h-4 shrink-0 text-[var(--text-3)]" aria-hidden="true" />
        )}
      </button>

      {pickerDialog && typeof document !== 'undefined'
        ? createPortal(pickerDialog, document.body)
        : null}
    </>
  );
}
