import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, Check, ChevronDown, ChevronLeft, ChevronRight, RotateCcw, X } from 'lucide-react';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;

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

interface ParsedDate {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function isValidYmd(year: number, month: number, day: number): boolean {
  if (year < 1900 || year > 2200 || month < 1 || month > 12 || day < 1) return false;
  return day <= getDaysInMonth(year, month);
}

export function parseDateValue(raw: string): ParsedDate | null {
  const s = raw.trim();
  if (!s) return null;

  // YYYY-MM-DD or YYYY/MM/DD
  const iso = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(s);
  if (iso) {
    const year = Number(iso[1]);
    const month = Number(iso[2]);
    const day = Number(iso[3]);
    if (isValidYmd(year, month, day)) return { year, month, day };
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmy = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(s);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3]);
    if (isValidYmd(year, month, day)) return { year, month, day };
  }

  // Fallback native Date parse for strings like "21 Nov 2026"
  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) {
    const year = parsed.getFullYear();
    const month = parsed.getMonth() + 1;
    const day = parsed.getDate();
    if (isValidYmd(year, month, day)) return { year, month, day };
  }

  return null;
}

export function formatIsoDate(year: number, month: number, day: number): string {
  const y = String(year).padStart(4, '0');
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatReadableDate(year: number, month: number, day: number): string {
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

interface DatePickerFieldProps {
  id: string;
  label: string;
  value: string;
  readOnly?: boolean;
  onChange: (nextValue: string) => void;
}

export function DatePickerField({
  id,
  label,
  value,
  readOnly = false,
  onChange,
}: DatePickerFieldProps) {
  const today = useMemo(() => {
    const d = new Date();
    return {
      year: d.getFullYear(),
      month: d.getMonth() + 1,
      day: d.getDate(),
    };
  }, []);

  const [open, setOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'days' | 'months' | 'years'>('days');
  const [displayYear, setDisplayYear] = useState<number>(today.year);
  const [displayMonth, setDisplayMonth] = useState<number>(today.month);
  const [selected, setSelected] = useState<ParsedDate>(today);

  const openPicker = () => {
    if (readOnly) return;
    const parsed = parseDateValue(value) ?? today;
    setSelected(parsed);
    setDisplayYear(parsed.year);
    setDisplayMonth(parsed.month);
    setViewMode('days');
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

  const firstDayOfWeek = useMemo(
    () => new Date(displayYear, displayMonth - 1, 1).getDay(),
    [displayYear, displayMonth],
  );
  const daysInMonth = useMemo(
    () => getDaysInMonth(displayYear, displayMonth),
    [displayYear, displayMonth],
  );
  const calendarCells = useMemo(() => {
    const cells: Array<number | null> = [];
    for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [firstDayOfWeek, daysInMonth]);

  const decadeStart = Math.floor(displayYear / 12) * 12;
  const yearGrid = useMemo(
    () => Array.from({ length: 12 }, (_, idx) => decadeStart + idx),
    [decadeStart],
  );

  const displayMonthObj = MONTHS.find((m) => m.index === displayMonth) ?? MONTHS[0];
  const stagedIso = formatIsoDate(selected.year, selected.month, selected.day);
  const stagedReadable = formatReadableDate(selected.year, selected.month, selected.day);
  const todayIso = formatIsoDate(today.year, today.month, today.day);

  const handleStep = (delta: number) => {
    if (viewMode === 'days') {
      let nextMonth = displayMonth + delta;
      let nextYear = displayYear;
      if (nextMonth < 1) {
        nextMonth = 12;
        nextYear -= 1;
      } else if (nextMonth > 12) {
        nextMonth = 1;
        nextYear += 1;
      }
      setDisplayMonth(nextMonth);
      setDisplayYear(nextYear);
    } else if (viewMode === 'months') {
      setDisplayYear((y) => y + delta);
    } else {
      setDisplayYear((y) => y + delta * 12);
    }
  };

  const handleHeaderToggle = () => {
    if (viewMode === 'days') setViewMode('months');
    else if (viewMode === 'months') setViewMode('years');
    else setViewMode('days');
  };

  const handleJumpToday = () => {
    setSelected(today);
    setDisplayYear(today.year);
    setDisplayMonth(today.month);
    setViewMode('days');
  };

  const handleConfirm = () => {
    onChange(stagedIso);
    setOpen(false);
  };

  const handleClear = () => {
    onChange('');
    setOpen(false);
  };

  const pickerDialog = open ? (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Choose ${label}`}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md neu-modal-glass rounded-t-[28px] rounded-b-none sm:rounded-[32px] text-[var(--text)] flex flex-col overflow-hidden max-h-[92dvh]"
      >
        {/* Mobile Grab Handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
          <span className="w-10 h-1.5 rounded-full bg-[var(--line-strong)]" />
        </div>

        {/* Picker Header */}
        <div className="px-5 sm:px-6 pt-3 pb-3.5 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--brand)] truncate">
              {label}
            </div>
            <div className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--text)] truncate">
              {stagedReadable}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close date picker"
            className="neu-btn w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Month / Year / Decade Navigation Bar */}
        <div className="px-5 sm:px-6 pb-3.5 shrink-0">
          <div className="neu-well rounded-2xl p-2 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              aria-label={
                viewMode === 'days'
                  ? 'Previous month'
                  : viewMode === 'months'
                    ? 'Previous year'
                    : 'Previous 12 years'
              }
              className="neu-btn w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text)] cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={handleHeaderToggle}
              aria-label={
                viewMode === 'days'
                  ? `${displayMonthObj.full} ${displayYear}. Tap to choose month`
                  : viewMode === 'months'
                    ? `Year ${displayYear}. Tap to choose year`
                    : 'Back to calendar days'
              }
              className="neu-btn flex-1 min-h-[44px] px-3 py-2 flex items-center justify-center gap-1.5 text-sm sm:text-base font-display font-extrabold tracking-tight text-[var(--text)] cursor-pointer"
            >
              <span className="tabular-nums truncate">
                {viewMode === 'days'
                  ? `${displayMonthObj.full} ${displayYear}`
                  : viewMode === 'months'
                    ? displayYear
                    : `${decadeStart} – ${decadeStart + 11}`}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-[var(--brand)] shrink-0 transition-transform duration-200 ${
                  viewMode !== 'days' ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() => handleStep(1)}
              aria-label={
                viewMode === 'days'
                  ? 'Next month'
                  : viewMode === 'months'
                    ? 'Next year'
                    : 'Next 12 years'
              }
              className="neu-btn w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text)] cursor-pointer shrink-0"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Calendar Body (Days / Months / Years) */}
        <div className="px-4 sm:px-6 pb-4 overflow-y-auto">
          {viewMode === 'days' ? (
            <div role="grid" aria-label={`${displayMonthObj.full} ${displayYear}`}>
              {/* Weekday Labels */}
              <div className="grid grid-cols-7 gap-1.5 mb-2 text-center" role="row">
                {WEEKDAYS.map((wd) => (
                  <div
                    key={wd}
                    role="columnheader"
                    className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--text-3)] py-1"
                  >
                    {wd}
                  </div>
                ))}
              </div>

              {/* Day Cells */}
              <div className="grid grid-cols-7 gap-1.5">
                {calendarCells.map((dayNum, idx) => {
                  if (dayNum === null) {
                    return <div key={`empty-${idx}`} className="min-h-[44px]" aria-hidden="true" />;
                  }

                  const isSelected =
                    selected.year === displayYear &&
                    selected.month === displayMonth &&
                    selected.day === dayNum;
                  const isToday =
                    today.year === displayYear &&
                    today.month === displayMonth &&
                    today.day === dayNum;

                  return (
                    <button
                      key={dayNum}
                      type="button"
                      aria-pressed={isSelected}
                      aria-label={formatReadableDate(displayYear, displayMonth, dayNum)}
                      onClick={() =>
                        setSelected({
                          year: displayYear,
                          month: displayMonth,
                          day: dayNum,
                        })
                      }
                      className={`min-h-[44px] w-full flex flex-col items-center justify-center gap-0.5 tabular-nums text-sm cursor-pointer ${
                        isSelected
                          ? 'neu-btn-primary font-bold'
                          : isToday
                            ? 'neu-btn font-bold text-[var(--brand)]'
                            : 'neu-btn font-medium text-[var(--text)]'
                      }`}
                    >
                      <span className="leading-none">{dayNum}</span>
                      {isToday && (
                        <span
                          aria-hidden="true"
                          className={`w-1.5 h-1.5 rounded-full ${
                            isSelected ? 'bg-[var(--on-brand)]' : 'bg-[var(--brand)]'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : viewMode === 'months' ? (
            <div
              role="grid"
              aria-label={`Months in ${displayYear}`}
              className="grid grid-cols-3 gap-2.5 sm:gap-3"
            >
              {MONTHS.map((m) => {
                const isSelectedMonth =
                  selected.month === m.index && selected.year === displayYear;
                const isCurrentMonth =
                  today.month === m.index && today.year === displayYear;

                return (
                  <button
                    key={m.index}
                    type="button"
                    aria-pressed={isSelectedMonth}
                    onClick={() => {
                      setDisplayMonth(m.index);
                      setViewMode('days');
                    }}
                    className={`min-h-[54px] px-3 py-2.5 flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                      isSelectedMonth
                        ? 'neu-btn-primary font-bold'
                        : 'neu-btn text-[var(--text)] font-semibold'
                    }`}
                  >
                    <span className="text-sm sm:text-base leading-none">{m.short}</span>
                    <span
                      className={`text-[10px] font-mono tabular-nums leading-none ${
                        isSelectedMonth
                          ? 'text-[var(--on-brand)] opacity-85'
                          : isCurrentMonth
                            ? 'text-[var(--brand)] font-bold'
                            : 'text-[var(--text-2)] opacity-80'
                      }`}
                    >
                      {isCurrentMonth ? 'Now' : String(m.index).padStart(2, '0')}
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
                const isSelectedYear = selected.year === yr;
                const isCurrentYear = today.year === yr;

                return (
                  <button
                    key={yr}
                    type="button"
                    aria-pressed={isSelectedYear}
                    onClick={() => {
                      setDisplayYear(yr);
                      setViewMode('months');
                    }}
                    className={`min-h-[54px] px-3 py-2.5 flex flex-col items-center justify-center gap-0.5 cursor-pointer tabular-nums ${
                      isSelectedYear
                        ? 'neu-btn-primary font-bold'
                        : 'neu-btn text-[var(--text)] font-semibold'
                    }`}
                  >
                    <span className="text-sm sm:text-base leading-none">{yr}</span>
                    {isCurrentYear && (
                      <span
                        className={`text-[10px] font-mono leading-none ${
                          isSelectedYear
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

          {/* Quick Jump to Today & Clear */}
          <div className="mt-4 flex items-center justify-between gap-2 px-1 sm:px-0">
            <button
              type="button"
              onClick={handleJumpToday}
              className="neu-btn min-h-[44px] px-4 py-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand)] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Today ({todayIso})</span>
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
            <span className="font-mono text-xs sm:text-sm tabular-nums">
              Confirm · {stagedIso}
            </span>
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
        aria-label={value ? `${label}: ${value}. Tap to change date` : `Select ${label}`}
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
            className={`truncate font-mono sm:text-xs tabular-nums ${
              value ? 'text-[var(--text)] font-medium' : 'text-[var(--placeholder)] font-sans sm:text-sm'
            }`}
          >
            {value || 'Select date (YYYY-MM-DD)'}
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
