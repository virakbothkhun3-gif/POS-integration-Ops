import ExcelJS from 'exceljs';
import {
  INTEGRATION_COLUMNS,
  POS_UAT_COLUMNS,
  VENDOR_COLUMNS,
  type IntegrationFields,
  type IntegrationRecord,
  type LookupListKey,
  type ParsedWorkbookPreview,
  type PosUatFields,
  type PosUatRecord,
  type VendorFields,
  type VendorRecord,
  sanitizeIntegrationFields,
  sanitizePosUatFields,
  sanitizeVendorFields,
} from '../types/pos';

function normalizeHeader(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function formatDateIso(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Converts Excel serial dates ONLY when invoked for explicit date columns.
 * Leaves identifiers (MID, TID, Serial Number, NO.) untouched.
 */
function excelSerialToIsoDate(serial: number): string | null {
  if (!Number.isFinite(serial) || serial < 20000 || serial > 90000) return null;
  // Excel epoch: 1899-12-30 UTC (accounts for Excel's 1900 leap-year bug)
  const utcMs = Math.round((serial - 25569) * 86400 * 1000);
  const date = new Date(utcMs);
  if (Number.isNaN(date.getTime())) return null;
  return formatDateIso(date);
}

/**
 * Extracts raw text strictly preserving leading zeros and exact string identifiers.
 */
function extractCellAsText(cell: ExcelJS.Cell): string {
  const val = cell.value;
  if (val === null || val === undefined) return '';

  if (typeof val === 'string') {
    return val.trim();
  }

  if (typeof val === 'number') {
    if (cell.text && cell.text.trim() !== '' && !cell.text.includes('E+') && !cell.text.includes('e+')) {
      return cell.text.trim();
    }
    return Number.isInteger(val) ? val.toFixed(0) : String(val);
  }

  if (typeof val === 'boolean') {
    return val ? 'TRUE' : 'FALSE';
  }

  if (val instanceof Date) {
    return formatDateIso(val);
  }

  if (typeof val === 'object') {
    if ('richText' in val && Array.isArray(val.richText)) {
      return val.richText.map((part) => part.text ?? '').join('').trim();
    }
    if ('result' in val) {
      const res = val.result;
      if (res === null || res === undefined) return '';
      if (typeof res === 'object' && 'error' in res) return '';
      if (res instanceof Date) return formatDateIso(res);
      if (typeof res === 'number') return Number.isInteger(res) ? res.toFixed(0) : String(res);
      return String(res).trim();
    }
    if ('formula' in val || 'error' in val) {
      return '';
    }
    if ('text' in val && typeof val.text === 'string') {
      return val.text.trim();
    }
  }

  return String(cell.text ?? '').trim();
}

/**
 * Extracts a date column value, converting Excel numeric date serials or Date objects
 * to YYYY-MM-DD while preserving readable date strings verbatim if already formatted.
 */
function extractDateCell(cell: ExcelJS.Cell): { value: string; convertedFromSerial: boolean } {
  const val = cell.value;
  if (val === null || val === undefined) {
    return { value: '', convertedFromSerial: false };
  }

  if (val instanceof Date) {
    return { value: formatDateIso(val), convertedFromSerial: true };
  }

  if (typeof val === 'number') {
    const iso = excelSerialToIsoDate(val);
    if (iso) return { value: iso, convertedFromSerial: true };
    return { value: String(val), convertedFromSerial: false };
  }

  if (typeof val === 'object' && 'result' in val) {
    const res = val.result;
    if (res instanceof Date) {
      return { value: formatDateIso(res), convertedFromSerial: true };
    }
    if (typeof res === 'number') {
      const iso = excelSerialToIsoDate(res);
      if (iso) return { value: iso, convertedFromSerial: true };
    }
  }

  const text = extractCellAsText(cell);
  if (/^\d{5}(\.\d+)?$/.test(text)) {
    const iso = excelSerialToIsoDate(Number(text));
    if (iso) return { value: iso, convertedFromSerial: true };
  }

  return { value: text, convertedFromSerial: false };
}

function findHeaderRow(sheet: ExcelJS.Worksheet, expectedKeywords: string[]): number {
  const maxScan = Math.min(sheet.rowCount, 25);
  let bestRow = 1;
  let bestScore = -1;

  for (let r = 1; r <= maxScan; r++) {
    const row = sheet.getRow(r);
    let score = 0;
    row.eachCell({ includeEmpty: false }, (cell) => {
      const norm = normalizeHeader(extractCellAsText(cell));
      if (norm && expectedKeywords.some((kw) => norm === kw || norm.includes(kw))) {
        score += 1;
      }
    });
    if (score > bestScore) {
      bestScore = score;
      bestRow = r;
    }
  }

  return bestRow;
}

const INTEGRATION_HEADER_MAP: Record<string, keyof IntegrationFields> = {
  month: 'month',
  'pos type': 'posType',
  pos: 'posType',
  'outlet name': 'outletName',
  outlet: 'outletName',
  'merchant name': 'outletName',
  'shop name': 'outletName',
  'store name': 'outletName',
  address: 'address',
  mid: 'mid',
  'merchant id': 'mid',
  tid: 'tid',
  'terminal id': 'tid',
  location: 'location',
  'service type': 'serviceType',
  service: 'serviceType',
  'merchant type': 'merchantType',
  'system company': 'systemCompany',
  'system name': 'systemCompany',
  system: 'systemCompany',
  company: 'systemCompany',
  status: 'status',
  'integration status': 'status',
  'pos status': 'status',
  'account name': 'accountName',
  account: 'accountName',
  'integrated date': 'integratedDate',
  'integration date': 'integratedDate',
  'live date': 'integratedDate',
  date: 'integratedDate',
  'group telegram': 'groupTelegram',
  'telegram group': 'groupTelegram',
  'telegram group channel': 'groupTelegram',
  telegram: 'groupTelegram',
  remark: 'remark',
  remarks: 'remark',
  note: 'remark',
  notes: 'remark',
};

function matchIntegrationHeader(norm: string): keyof IntegrationFields | undefined {
  if (!norm || norm === 'no' || norm === 'num' || norm === 'number') return undefined;
  if (INTEGRATION_HEADER_MAP[norm]) return INTEGRATION_HEADER_MAP[norm];
  if (norm.includes('outlet') || norm.includes('merchant name')) return 'outletName';
  if (norm.includes('integrated date') || norm.includes('integration date')) return 'integratedDate';
  if (norm.includes('system company') || norm.includes('system name')) return 'systemCompany';
  if (norm.includes('group telegram') || norm.includes('telegram')) return 'groupTelegram';
  if (norm.includes('account name')) return 'accountName';
  if (norm.includes('merchant type')) return 'merchantType';
  if (norm.includes('service type')) return 'serviceType';
  if (norm.includes('pos type')) return 'posType';
  if (norm.includes('address')) return 'address';
  if (norm.includes('location')) return 'location';
  if (norm.includes('remark')) return 'remark';
  if (norm.includes('status')) return 'status';
  if (norm.startsWith('mid ')) return 'mid';
  if (norm.startsWith('tid ')) return 'tid';
  return undefined;
}

const POS_UAT_HEADER_MAP: Record<string, keyof PosUatFields> = {
  'serial number': 'serialNumber',
  sn: 'serialNumber',
  mid: 'mid',
  'terminal type': 'terminalType',
  'terminal name': 'terminalName',
  'system name': 'systemName',
  'pos test status': 'posTestStatus',
  'test status': 'posTestStatus',
  'pos type': 'posType',
  'testing reason': 'testingReason',
  'integration method': 'integrationMethod',
  'install date': 'installDate',
  'return date': 'returnDate',
  'install by': 'installBy',
  'telegram group channel': 'telegramGroupChannel',
  'group telegram': 'telegramGroupChannel',
  remarks: 'remarks',
  remark: 'remarks',
};

const VENDOR_HEADER_MAP: Record<string, keyof VendorFields> = {
  'vendor company': 'vendorCompany',
  vendor: 'vendorCompany',
  company: 'vendorCompany',
  'company name': 'vendorCompany',
  'vendor name': 'vendorCompany',
  'supported terminal types': 'supportedTerminalTypes',
  'supported terminal type': 'supportedTerminalTypes',
  remarks: 'remarks',
  remark: 'remarks',
  'system name': 'systemName',
  'contact person number': 'contactPersonNumber',
  'contact person and number': 'contactPersonNumber',
  'contact person': 'contactPersonNumber',
  contact: 'contactPersonNumber',
  'terminal support': 'terminalSupport',
  'integration method': 'integrationMethod',
};

function hasSubstantiveIntegrationData(row: IntegrationFields): boolean {
  return Boolean(
    row.outletName ||
      row.mid ||
      row.tid ||
      row.systemCompany ||
      row.accountName ||
      row.posType ||
      row.address ||
      row.location ||
      row.serviceType ||
      row.merchantType ||
      row.integratedDate ||
      row.groupTelegram ||
      row.remark ||
      row.status
  );
}

function hasSubstantivePosUatData(row: PosUatFields): boolean {
  return Boolean(
    row.serialNumber ||
      row.mid ||
      row.terminalName ||
      row.terminalType ||
      row.systemName ||
      row.posTestStatus ||
      row.posType ||
      row.testingReason ||
      row.integrationMethod ||
      row.installDate ||
      row.returnDate ||
      row.installBy ||
      row.telegramGroupChannel ||
      row.remarks
  );
}

function hasSubstantiveVendorData(row: VendorFields): boolean {
  return Boolean(
    row.vendorCompany ||
      row.systemName ||
      row.supportedTerminalTypes ||
      row.terminalSupport ||
      row.integrationMethod ||
      row.contactPersonNumber ||
      row.remarks
  );
}

function isSyntheticBlankLabel(value: string): boolean {
  const lower = value.trim().toLowerCase();
  return lower === '(blank)' || lower === '(blank status)' || lower === 'blank status';
}

export function getIntegrationMatchKey(
  row: Pick<IntegrationFields, 'mid' | 'tid' | 'outletName' | 'systemCompany'>
): string {
  if (row.mid && row.tid) return `mt:${row.mid.toLowerCase()}::${row.tid.toLowerCase()}`;
  if (row.mid && row.outletName) return `mo:${row.mid.toLowerCase()}::${row.outletName.toLowerCase()}`;
  return '';
}

export function getPosUatMatchKey(row: Pick<PosUatFields, 'serialNumber' | 'mid' | 'terminalName'>): string {
  if (row.serialNumber) return `sn:${row.serialNumber.toLowerCase()}`;
  if (row.mid && row.terminalName) return `mt:${row.mid.toLowerCase()}::${row.terminalName.toLowerCase()}`;
  return '';
}

export function getVendorMatchKey(row: Pick<VendorFields, 'vendorCompany' | 'systemName'>): string {
  if (!row.vendorCompany && !row.systemName) return '';
  return `vs:${row.vendorCompany.toLowerCase()}::${row.systemName.toLowerCase()}`;
}

export async function parseWorkbookFile(
  file: File,
  existingIntegrations: IntegrationRecord[],
  existingPosUat: PosUatRecord[],
  existingVendors: VendorRecord[]
): Promise<ParsedWorkbookPreview> {
  const buffer = await file.arrayBuffer();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);

  const detectedSheets = workbook.worksheets.map((ws) => ws.name);
  const warnings: string[] = [];

  const existingIntKeys = new Set(existingIntegrations.map(getIntegrationMatchKey).filter(Boolean));
  const existingUatKeys = new Set(existingPosUat.map(getPosUatMatchKey).filter(Boolean));
  const existingVendorKeys = new Set(existingVendors.map(getVendorMatchKey).filter(Boolean));

  const integrationRows: IntegrationFields[] = [];
  const integrationDupes: number[] = [];
  let integrationDateConversions = 0;
  let integrationSkippedEmpty = 0;

  const posUatRows: PosUatFields[] = [];
  const posUatDupes: number[] = [];
  let posUatDateConversions = 0;
  let posUatSkippedEmpty = 0;

  const vendorRows: VendorFields[] = [];
  const vendorDupes: number[] = [];
  let vendorSkippedEmpty = 0;

  const lookups: Partial<Record<LookupListKey, string[]>> = {};

  const findSheet = (candidates: string[], fallbackMatcher?: (ws: ExcelJS.Worksheet) => boolean) => {
    const exact = workbook.worksheets.find((ws) =>
      candidates.some((c) => normalizeHeader(ws.name) === normalizeHeader(c))
    );
    if (exact) return exact;
    if (fallbackMatcher) {
      return workbook.worksheets.find(fallbackMatcher);
    }
    return undefined;
  };

  // 1. Parse Integration sheet (skip empty / row-number-only rows)
  const intSheet = findSheet(
    ['Integration', 'Integrations', 'POS Integration', 'Merchant Integration'],
    (ws) => {
      const name = normalizeHeader(ws.name);
      if (name.includes('integration') && !name.includes('uat') && !name.includes('vendor')) {
        return true;
      }
      // Header-based fallback: detect sheet containing OUTLET NAME + (MID or TID)
      const hRow = findHeaderRow(ws, ['outlet name', 'mid', 'tid', 'system company', 'integrated date']);
      const headers = new Set<string>();
      ws.getRow(hRow).eachCell({ includeEmpty: false }, (cell) => {
        const matched = matchIntegrationHeader(normalizeHeader(extractCellAsText(cell)));
        if (matched) headers.add(matched);
      });
      return headers.has('outletName') && (headers.has('mid') || headers.has('tid'));
    }
  );
  if (intSheet) {
    const headerRowIdx = findHeaderRow(intSheet, ['outlet name', 'mid', 'tid', 'pos type', 'system company']);
    const colMap = new Map<number, keyof IntegrationFields>();
    intSheet.getRow(headerRowIdx).eachCell({ includeEmpty: false }, (cell, colNumber) => {
      const mapped = matchIntegrationHeader(normalizeHeader(extractCellAsText(cell)));
      if (mapped) colMap.set(colNumber, mapped);
    });

    if (colMap.size === 0) {
      warnings.push(
        `Sheet "${intSheet.name}" was matched for Integration, but expected column headers were not recognized.`
      );
    } else {
      const seenInFile = new Set<string>();
      for (let r = headerRowIdx + 1; r <= intSheet.rowCount; r++) {
        const row = intSheet.getRow(r);
        const raw: Partial<IntegrationFields> = { no: '' };
        let rowHasAnyRawCell = false;

        row.eachCell({ includeEmpty: false }, (cell) => {
          if (extractCellAsText(cell) !== '') rowHasAnyRawCell = true;
        });

        colMap.forEach((fieldKey, colNumber) => {
          const cell = row.getCell(colNumber);
          if (fieldKey === 'integratedDate') {
            const parsed = extractDateCell(cell);
            raw[fieldKey] = parsed.value;
            if (parsed.convertedFromSerial) integrationDateConversions += 1;
          } else {
            const text = extractCellAsText(cell);
            raw[fieldKey] = fieldKey === 'status' && isSyntheticBlankLabel(text) ? '' : text;
          }
        });

        const clean = sanitizeIntegrationFields(raw);
        if (!hasSubstantiveIntegrationData(clean)) {
          if (rowHasAnyRawCell) integrationSkippedEmpty += 1;
          continue;
        }

        const key = getIntegrationMatchKey(clean);
        if (key && (existingIntKeys.has(key) || seenInFile.has(key))) {
          integrationDupes.push(integrationRows.length);
        }
        if (key) seenInFile.add(key);
        integrationRows.push(clean);
      }
    }
  } else {
    warnings.push(
      `No "Integration" sheet detected in this workbook (found sheets: ${detectedSheets.join(', ') || 'none'}).`
    );
  }

  // 2. Parse POS UAT sheet (skip empty / row-number-only rows)
  const uatSheet = findSheet(['POS UAT', 'POS_UAT', 'UAT']);
  if (uatSheet) {
    const headerRowIdx = findHeaderRow(uatSheet, ['serial number', 'terminal type', 'pos test status', 'install by']);
    const colMap = new Map<number, keyof PosUatFields>();
    uatSheet.getRow(headerRowIdx).eachCell({ includeEmpty: false }, (cell, colNumber) => {
      const mapped = POS_UAT_HEADER_MAP[normalizeHeader(extractCellAsText(cell))];
      if (mapped) colMap.set(colNumber, mapped);
    });

    if (colMap.size === 0) {
      warnings.push('POS UAT sheet found, but expected column headers were not recognized.');
    } else {
      const seenInFile = new Set<string>();
      for (let r = headerRowIdx + 1; r <= uatSheet.rowCount; r++) {
        const row = uatSheet.getRow(r);
        const raw: Partial<PosUatFields> = { no: '' };
        let rowHasAnyRawCell = false;

        row.eachCell({ includeEmpty: false }, (cell) => {
          if (extractCellAsText(cell) !== '') rowHasAnyRawCell = true;
        });

        colMap.forEach((fieldKey, colNumber) => {
          const cell = row.getCell(colNumber);
          if (fieldKey === 'installDate' || fieldKey === 'returnDate') {
            const parsed = extractDateCell(cell);
            raw[fieldKey] = parsed.value;
            if (parsed.convertedFromSerial) posUatDateConversions += 1;
          } else {
            const text = extractCellAsText(cell);
            raw[fieldKey] = fieldKey === 'posTestStatus' && isSyntheticBlankLabel(text) ? '' : text;
          }
        });

        const clean = sanitizePosUatFields(raw);
        if (!hasSubstantivePosUatData(clean)) {
          if (rowHasAnyRawCell) posUatSkippedEmpty += 1;
          continue;
        }

        const key = getPosUatMatchKey(clean);
        if (key && (existingUatKeys.has(key) || seenInFile.has(key))) {
          posUatDupes.push(posUatRows.length);
        }
        if (key) seenInFile.add(key);
        posUatRows.push(clean);
      }
    }
  } else {
    warnings.push('No "POS UAT" sheet detected in this workbook.');
  }

  // 3. Parse Vendor Information sheet
  const vendorSheet = findSheet(['Vendor Information', 'Vendor Info', 'Vendors']);
  if (vendorSheet) {
    const headerRowIdx = findHeaderRow(vendorSheet, ['vendor', 'company', 'system name', 'terminal support', 'integration method']);
    const colMap = new Map<number, keyof VendorFields>();
    const contactCols: number[] = [];

    vendorSheet.getRow(headerRowIdx).eachCell({ includeEmpty: false }, (cell, colNumber) => {
      const norm = normalizeHeader(extractCellAsText(cell));
      if (norm === 'contact number' || norm === 'phone' || norm === 'phone number') {
        contactCols.push(colNumber);
        return;
      }
      const mapped = VENDOR_HEADER_MAP[norm];
      if (mapped) colMap.set(colNumber, mapped);
    });

    if (colMap.size === 0) {
      warnings.push('Vendor Information sheet found, but expected column headers were not recognized.');
    } else {
      const seenInFile = new Set<string>();
      for (let r = headerRowIdx + 1; r <= vendorSheet.rowCount; r++) {
        const row = vendorSheet.getRow(r);
        const raw: Partial<VendorFields> = {};
        let rowHasAnyRawCell = false;

        row.eachCell({ includeEmpty: false }, (cell) => {
          if (extractCellAsText(cell) !== '') rowHasAnyRawCell = true;
        });

        colMap.forEach((fieldKey, colNumber) => {
          raw[fieldKey] = extractCellAsText(row.getCell(colNumber));
        });

        if (contactCols.length > 0) {
          const extras = contactCols
            .map((c) => extractCellAsText(row.getCell(c)))
            .filter(Boolean);
          if (extras.length > 0) {
            raw.contactPersonNumber = [raw.contactPersonNumber, ...extras].filter(Boolean).join(' · ');
          }
        }

        const clean = sanitizeVendorFields(raw);
        if (!hasSubstantiveVendorData(clean)) {
          if (rowHasAnyRawCell) vendorSkippedEmpty += 1;
          continue;
        }

        const key = getVendorMatchKey(clean);
        if (key && (existingVendorKeys.has(key) || seenInFile.has(key))) {
          vendorDupes.push(vendorRows.length);
        }
        if (key) seenInFile.add(key);
        vendorRows.push(clean);
      }
    }
  } else {
    warnings.push('No "Vendor Information" sheet detected in this workbook.');
  }

  // 4. Parse Sheet1 lookup lists (ignoring blank cells and synthetic blank labels)
  const lookupSheet = findSheet(['Sheet1', 'Lookups', 'Lookup']);
  if (lookupSheet) {
    const headerRow = lookupSheet.getRow(1);
    const colToLookup = new Map<number, LookupListKey>();

    headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
      const norm = normalizeHeader(extractCellAsText(cell));
      if (norm.includes('system') || norm.includes('team')) {
        colToLookup.set(colNumber, 'system_teams');
      } else if (norm.includes('installer') || norm.includes('install by')) {
        colToLookup.set(colNumber, 'installers');
      } else if (norm.includes('status')) {
        colToLookup.set(colNumber, 'test_statuses');
      } else if (norm.includes('method') || norm.includes('integration')) {
        colToLookup.set(colNumber, 'integration_methods');
      }
    });

    colToLookup.forEach((lookupKey, colNumber) => {
      const values = new Set<string>();
      for (let r = 2; r <= lookupSheet.rowCount; r++) {
        const text = extractCellAsText(lookupSheet.getRow(r).getCell(colNumber));
        if (text && !(lookupKey === 'test_statuses' && isSyntheticBlankLabel(text))) {
          values.add(text.slice(0, 120));
        }
      }
      if (values.size > 0) {
        lookups[lookupKey] = Array.from(values).slice(0, 100);
      }
    });
  }

  return {
    fileName: file.name,
    detectedSheets,
    integrations: {
      rows: integrationRows,
      duplicateIndices: integrationDupes,
      dateConversions: integrationDateConversions,
      skippedEmptyRows: integrationSkippedEmpty,
    },
    posUat: {
      rows: posUatRows,
      duplicateIndices: posUatDupes,
      dateConversions: posUatDateConversions,
      skippedEmptyRows: posUatSkippedEmpty,
    },
    vendors: {
      rows: vendorRows,
      duplicateIndices: vendorDupes,
      skippedEmptyRows: vendorSkippedEmpty,
    },
    lookups,
    warnings,
  };
}

export async function exportWorkbookXlsx(params: {
  integrations: IntegrationRecord[];
  posUat: PosUatRecord[];
  vendors: VendorRecord[];
  lookups: Record<LookupListKey, string[]>;
  fileName?: string;
}): Promise<void> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'POS Integration Ops';
  wb.created = new Date();

  const styleHeaderRow = (sheet: ExcelJS.Worksheet) => {
    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF004C4C' },
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'left' };
    headerRow.height = 24;
    sheet.views = [{ state: 'frozen', ySplit: 1 }];
  };

  const blankIfEmpty = (val: string) => (val === '' ? undefined : val);

  // Sheet 1: Integration
  const intSheet = wb.addWorksheet('Integration');
  intSheet.columns = INTEGRATION_COLUMNS.map((c) => ({
    header: c.label,
    key: c.key,
    width: c.multiline ? 34 : c.mono ? 20 : 22,
    style: c.mono ? { numFmt: '@' } : undefined,
  }));
  styleHeaderRow(intSheet);
  for (const rec of params.integrations) {
    const row = intSheet.addRow({
      month: blankIfEmpty(rec.month),
      posType: blankIfEmpty(rec.posType),
      outletName: blankIfEmpty(rec.outletName),
      address: blankIfEmpty(rec.address),
      mid: blankIfEmpty(rec.mid),
      tid: blankIfEmpty(rec.tid),
      location: blankIfEmpty(rec.location),
      serviceType: blankIfEmpty(rec.serviceType),
      merchantType: blankIfEmpty(rec.merchantType),
      systemCompany: blankIfEmpty(rec.systemCompany),
      status: blankIfEmpty(rec.status),
      accountName: blankIfEmpty(rec.accountName),
      integratedDate: blankIfEmpty(rec.integratedDate),
      groupTelegram: blankIfEmpty(rec.groupTelegram),
      remark: blankIfEmpty(rec.remark),
    });
    // Explicitly enforce text formatting on MID and TID
    ['mid', 'tid'].forEach((k) => {
      row.getCell(k).numFmt = '@';
    });
  }

  // Sheet 2: POS UAT
  const uatSheet = wb.addWorksheet('POS UAT');
  uatSheet.columns = POS_UAT_COLUMNS.map((c) => ({
    header: c.label,
    key: c.key,
    width: c.multiline ? 34 : c.mono ? 20 : 22,
    style: c.mono ? { numFmt: '@' } : undefined,
  }));
  styleHeaderRow(uatSheet);
  for (const rec of params.posUat) {
    const row = uatSheet.addRow({
      serialNumber: blankIfEmpty(rec.serialNumber),
      mid: blankIfEmpty(rec.mid),
      terminalType: blankIfEmpty(rec.terminalType),
      terminalName: blankIfEmpty(rec.terminalName),
      systemName: blankIfEmpty(rec.systemName),
      posTestStatus: blankIfEmpty(rec.posTestStatus),
      posType: blankIfEmpty(rec.posType),
      testingReason: blankIfEmpty(rec.testingReason),
      integrationMethod: blankIfEmpty(rec.integrationMethod),
      installDate: blankIfEmpty(rec.installDate),
      returnDate: blankIfEmpty(rec.returnDate),
      installBy: blankIfEmpty(rec.installBy),
      telegramGroupChannel: blankIfEmpty(rec.telegramGroupChannel),
      remarks: blankIfEmpty(rec.remarks),
    });
    ['serialNumber', 'mid'].forEach((k) => {
      row.getCell(k).numFmt = '@';
    });
  }

  // Sheet 3: Vendor Information
  const vendorSheet = wb.addWorksheet('Vendor Information');
  vendorSheet.columns = VENDOR_COLUMNS.map((c) => ({
    header: c.label,
    key: c.key,
    width: c.multiline ? 36 : 24,
  }));
  styleHeaderRow(vendorSheet);
  for (const rec of params.vendors) {
    vendorSheet.addRow({
      vendorCompany: blankIfEmpty(rec.vendorCompany),
      supportedTerminalTypes: blankIfEmpty(rec.supportedTerminalTypes),
      remarks: blankIfEmpty(rec.remarks),
      systemName: blankIfEmpty(rec.systemName),
      contactPersonNumber: blankIfEmpty(rec.contactPersonNumber),
      terminalSupport: blankIfEmpty(rec.terminalSupport),
      integrationMethod: blankIfEmpty(rec.integrationMethod),
    });
  }

  // Sheet 4: Sheet1 (Lookup Lists)
  const sheet1 = wb.addWorksheet('Sheet1');
  sheet1.columns = [
    { header: 'System Teams', key: 'system_teams', width: 26 },
    { header: 'Installers', key: 'installers', width: 24 },
    { header: 'Test Statuses', key: 'test_statuses', width: 28 },
    { header: 'Integration Methods', key: 'integration_methods', width: 26 },
  ];
  styleHeaderRow(sheet1);
  const maxRows = Math.max(
    params.lookups.system_teams.length,
    params.lookups.installers.length,
    params.lookups.test_statuses.length,
    params.lookups.integration_methods.length
  );
  for (let i = 0; i < maxRows; i++) {
    sheet1.addRow({
      system_teams: params.lookups.system_teams[i] ?? '',
      installers: params.lookups.installers[i] ?? '',
      test_statuses: params.lookups.test_statuses[i] ?? '',
      integration_methods: params.lookups.integration_methods[i] ?? '',
    });
  }

  const outBuffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([outBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = params.fileName ?? `POS_Integration_Export_${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
