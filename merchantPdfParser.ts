import { getDocumentProxy } from 'unpdf';

export interface MerchantCatalogRow {
  mid: string;
  tid: string;
  location: string;
  serviceType: string;
  outletName?: string;
  address?: string;
  merchantType?: string;
  posType?: string;
  systemCompany?: string;
  accountName?: string;
}

export const SERVICE_TYPE_FILTER_OPTIONS = [
  'Serial Port - USB',
  'Bluetooth',
  'IP - Wireless',
] as const;

interface RawTextItem {
  str: string;
  x: number;
  y: number;
}

function normalizeServiceType(raw: string): string {
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  const lower = cleaned.toLowerCase();
  if (lower.includes('serial') || lower.includes('usb')) return 'Serial Port - USB';
  if (lower.includes('bluetooth') || lower === 'bt') return 'Bluetooth';
  if (lower.includes('wireless') || lower.includes('wi-fi') || lower.includes('wifi') || /^ip\b/.test(lower)) {
    return 'IP - Wireless';
  }
  return cleaned.slice(0, 120);
}

function cleanText(raw: string, maxLen: number): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function groupPageLines(items: RawTextItem[]): RawTextItem[][] {
  if (items.length === 0) return [];
  const sorted = [...items].sort((a, b) => {
    if (Math.abs(b.y - a.y) > 2.5) return b.y - a.y;
    return a.x - b.x;
  });

  const lines: RawTextItem[][] = [];
  let currentLine: RawTextItem[] = [];
  let currentY = sorted[0].y;

  for (const item of sorted) {
    if (Math.abs(item.y - currentY) > 2.5) {
      if (currentLine.length > 0) {
        currentLine.sort((a, b) => a.x - b.x);
        lines.push(currentLine);
      }
      currentLine = [item];
      currentY = item.y;
    } else {
      currentLine.push(item);
    }
  }
  if (currentLine.length > 0) {
    currentLine.sort((a, b) => a.x - b.x);
    lines.push(currentLine);
  }
  return lines;
}

function extractCellsFromLine(line: RawTextItem[]): { text: string; x: number }[] {
  const cells: { text: string; x: number }[] = [];
  for (const item of line) {
    const trimmed = item.str.trim();
    if (!trimmed) continue;
    cells.push({ text: trimmed, x: item.x });
  }
  return cells;
}

function isHeaderLine(lineText: string): boolean {
  const upper = lineText.toUpperCase();
  return (
    (upper.includes('MID') && upper.includes('TID')) ||
    (upper.includes('LOCATION') && upper.includes('SERVICE TYPE'))
  );
}

function parseTabularLine(cells: { text: string; x: number }[]): MerchantCatalogRow | null {
  if (cells.length < 2) return null;

  const joined = cells.map((c) => c.text).join(' ');
  if (isHeaderLine(joined)) return null;

  // Primary tabular structure: MID (10-20 digits) | TID (6-12 digits) | LOCATION | optional SERVICE TYPE
  const first = cells[0].text.replace(/\s+/g, '');
  const second = cells[1].text.replace(/\s+/g, '');

  if (/^\d{10,20}$/.test(first) && /^\d{5,12}$/.test(second)) {
    const remaining = cells.slice(2).map((c) => c.text);
    let location = '';
    let serviceType = '';

    if (remaining.length === 1) {
      const candidate = remaining[0];
      const normalizedSvc = normalizeServiceType(candidate);
      if (
        normalizedSvc === 'Serial Port - USB' ||
        normalizedSvc === 'Bluetooth' ||
        normalizedSvc === 'IP - Wireless'
      ) {
        serviceType = normalizedSvc;
      } else {
        location = cleanText(candidate, 160);
      }
    } else if (remaining.length >= 2) {
      const last = remaining[remaining.length - 1];
      const lastSvc = normalizeServiceType(last);
      if (
        lastSvc === 'Serial Port - USB' ||
        lastSvc === 'Bluetooth' ||
        lastSvc === 'IP - Wireless'
      ) {
        serviceType = lastSvc;
        location = cleanText(remaining.slice(0, -1).join(' '), 160);
      } else {
        location = cleanText(remaining.join(' '), 160);
      }
    }

    return {
      mid: first,
      tid: second,
      location,
      serviceType,
    };
  }

  // Fallback regex on joined line for PDFs where MID and TID share a single text run
  const lineMatch = joined.match(
    /^(\d{10,20})\s+(\d{5,12})(?:\s+(.+?))?(?:\s+(Serial\s*Port\s*-\s*USB|Bluetooth|IP\s*-\s*Wireless))?$/i
  );
  if (lineMatch) {
    return {
      mid: lineMatch[1],
      tid: lineMatch[2],
      location: cleanText(lineMatch[3] ?? '', 160),
      serviceType: normalizeServiceType(lineMatch[4] ?? ''),
    };
  }

  return null;
}

function parseKeyValueDocument(allLines: string[]): MerchantCatalogRow | null {
  const joined = allLines.join('\n');
  const pick = (patterns: RegExp[]): string => {
    for (const re of patterns) {
      const m = joined.match(re);
      if (m && m[1]) return cleanText(m[1], 200);
    }
    return '';
  };

  const mid = pick([
    /(?:^|\n)\s*(?:MERCHANT\s*ID|M\.?I\.?D\.?)\s*[:\-=#]?\s*([A-Z0-9\-]{6,30})/i,
  ]).replace(/\s+/g, '');
  const tid = pick([
    /(?:^|\n)\s*(?:TERMINAL\s*ID|T\.?I\.?D\.?)\s*[:\-=#]?\s*([A-Z0-9\-]{5,20})/i,
  ]).replace(/\s+/g, '');

  if (!mid && !tid) return null;

  const location = pick([
    /(?:^|\n)\s*(?:LOCATION|PROVINCE|CITY)\s*[:\-=#]\s*([^\n]{2,120})/i,
  ]);
  const serviceTypeRaw = pick([
    /(?:^|\n)\s*(?:SERVICE\s*TYPE|CONNECTION\s*TYPE)\s*[:\-=#]\s*([^\n]{2,120})/i,
  ]);
  const outletName = pick([
    /(?:^|\n)\s*(?:OUTLET\s*NAME|MERCHANT\s*NAME|STORE\s*NAME|SHOP\s*NAME)\s*[:\-=#]\s*([^\n]{2,160})/i,
  ]);
  const address = pick([
    /(?:^|\n)\s*(?:ADDRESS|STREET\s*ADDRESS)\s*[:\-=#]\s*([^\n]{2,300})/i,
  ]);
  const merchantType = pick([
    /(?:^|\n)\s*(?:MERCHANT\s*TYPE|BUSINESS\s*TYPE)\s*[:\-=#]\s*([^\n]{2,100})/i,
  ]);
  const posType = pick([
    /(?:^|\n)\s*(?:POS\s*TYPE|TERMINAL\s*TYPE)\s*[:\-=#]\s*([^\n]{2,100})/i,
  ]);
  const systemCompany = pick([
    /(?:^|\n)\s*(?:SYSTEM\s*COMPANY|POS\s*VENDOR|SYSTEM\s*NAME)\s*[:\-=#]\s*([^\n]{2,120})/i,
  ]);
  const accountName = pick([
    /(?:^|\n)\s*(?:ACCOUNT\s*NAME|ACCOUNT\s*OWNER)\s*[:\-=#]\s*([^\n]{2,120})/i,
  ]);

  return {
    mid,
    tid,
    location,
    serviceType: normalizeServiceType(serviceTypeRaw),
    ...(outletName ? { outletName } : {}),
    ...(address ? { address } : {}),
    ...(merchantType ? { merchantType } : {}),
    ...(posType ? { posType } : {}),
    ...(systemCompany ? { systemCompany } : {}),
    ...(accountName ? { accountName } : {}),
  };
}

export async function extractMerchantsFromPdfBuffer(
  pdfBytes: Uint8Array,
  maxPages = 500
): Promise<{
  pageCount: number;
  rows: MerchantCatalogRow[];
}> {
  const pdf = await getDocumentProxy(pdfBytes);
  const pageCount = pdf.numPages;
  const pagesToRead = Math.min(pageCount, maxPages);

  const rows: MerchantCatalogRow[] = [];
  const allPlainLines: string[] = [];

  for (let p = 1; p <= pagesToRead; p += 1) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const rawItems: RawTextItem[] = [];

    for (const item of content.items as Array<{ str?: string; transform?: number[] }>) {
      if (typeof item.str !== 'string' || !Array.isArray(item.transform)) continue;
      rawItems.push({
        str: item.str,
        x: Number(item.transform[4]) || 0,
        y: Number(item.transform[5]) || 0,
      });
    }

    const lines = groupPageLines(rawItems);
    for (const line of lines) {
      const cells = extractCellsFromLine(line);
      if (cells.length === 0) continue;
      const lineText = cells.map((c) => c.text).join(' ');
      if (allPlainLines.length < 400) {
        allPlainLines.push(lineText);
      }
      const parsed = parseTabularLine(cells);
      if (parsed) {
        rows.push(parsed);
      }
    }
  }

  // If no tabular rows matched, try key-value form extraction (single-merchant PDF form)
  if (rows.length === 0 && allPlainLines.length > 0) {
    const kvRow = parseKeyValueDocument(allPlainLines);
    if (kvRow) {
      rows.push(kvRow);
    }
  }

  return { pageCount, rows };
}
