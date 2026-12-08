const MONTH_INDEX: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

export interface ParsedMonth {
  year: number | null;
  month: number;
}

export function parseMonthLabel(raw: string): ParsedMonth | null {
  const s = raw.trim().toLowerCase();
  if (!s) return null;

  // Format: YYYY-MM or YYYY/MM
  const isoMatch = /^(\d{4})[-/\s](\d{1,2})$/.exec(s);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    if (month >= 1 && month <= 12) return { year, month };
  }

  // Format: MM/YYYY or MM-YYYY
  const mmyyyyMatch = /^(\d{1,2})[-/\s](\d{4})$/.exec(s);
  if (mmyyyyMatch) {
    const month = Number(mmyyyyMatch[1]);
    const year = Number(mmyyyyMatch[2]);
    if (month >= 1 && month <= 12) return { year, month };
  }

  // Pure month name or month + year (e.g. "January", "Jan 2026", "Jan-25", "2026 Feb")
  const tokens = s.split(/[\s\-/,._]+/).filter(Boolean);
  let foundMonth: number | null = null;
  let foundYear: number | null = null;

  for (const tok of tokens) {
    if (foundMonth === null && MONTH_INDEX[tok] !== undefined) {
      foundMonth = MONTH_INDEX[tok];
    } else if (foundYear === null && /^\d{4}$/.test(tok)) {
      foundYear = Number(tok);
    } else if (foundYear === null && /^\d{2}$/.test(tok)) {
      foundYear = 2000 + Number(tok);
    }
  }

  if (foundMonth !== null) {
    return { year: foundYear, month: foundMonth };
  }

  // Pure numeric month 1..12
  if (/^\d{1,2}$/.test(s)) {
    const num = Number(s);
    if (num >= 1 && num <= 12) return { year: null, month: num };
  }

  return null;
}

export function compareMonthValues(a: string, b: string): number {
  const pa = parseMonthLabel(a);
  const pb = parseMonthLabel(b);

  if (pa && pb) {
    if (pa.year !== null && pb.year !== null && pa.year !== pb.year) {
      return pa.year - pb.year;
    }
    if (pa.year !== null && pb.year === null) return -1;
    if (pa.year === null && pb.year !== null) return 1;
    if (pa.month !== pb.month) return pa.month - pb.month;
    return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
  }

  if (pa && !pb) return -1;
  if (!pa && pb) return 1;

  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
}

export function sortFilterValues(values: string[], mode: 'alpha' | 'month' = 'alpha'): string[] {
  const copy = [...values];
  if (mode === 'month') {
    return copy.sort(compareMonthValues);
  }
  return copy.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
}
