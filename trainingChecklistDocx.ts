import {
  AlignmentType,
  BorderStyle,
  Document,
  HeightRule,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';
import type { TrainingChecklistPdfFields } from './trainingChecklistPdf';

const ABA_LOGO_URL = '/assets/aistudio/aba_bank_logo.png';
const STANDARD_FONT = 'Calibri';
const FONT_SIZE_BODY = 20; // 10pt in half-points (matches standard ABA Bank form)
const FONT_SIZE_TITLE = 21; // 10.5pt italic red header
const TEAL_HEADER_FILL = '0090A1'; // Exact RGB (0, 0.565, 0.631) from original PDF

const THIN_BORDER = {
  style: BorderStyle.SINGLE,
  size: 4, // 0.5pt crisp black border
  color: '000000',
};

const ALL_BORDERS = {
  top: THIN_BORDER,
  bottom: THIN_BORDER,
  left: THIN_BORDER,
  right: THIN_BORDER,
};

const NO_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
};

const CELL_MARGINS = {
  top: 40,
  bottom: 40,
  left: 95,
  right: 95,
};

const HEADER_CELL_MARGINS = {
  top: 55,
  bottom: 55,
  left: 95,
  right: 95,
};

let cachedLogoBytes: Uint8Array | null = null;

async function loadAbaLogoBytes(): Promise<Uint8Array> {
  if (cachedLogoBytes) return cachedLogoBytes;
  const res = await fetch(ABA_LOGO_URL);
  if (!res.ok) {
    throw new Error('Unable to load the ABA Bank logo asset.');
  }
  const buf = await res.arrayBuffer();
  cachedLogoBytes = new Uint8Array(buf);
  return cachedLogoBytes;
}

function makeRun(
  text: string,
  opts?: { bold?: boolean; italics?: boolean; color?: string; size?: number }
): TextRun {
  return new TextRun({
    text,
    font: {
      name: STANDARD_FONT,
      ascii: STANDARD_FONT,
      hAnsi: STANDARD_FONT,
      cs: STANDARD_FONT,
      eastAsia: STANDARD_FONT,
    },
    size: opts?.size ?? FONT_SIZE_BODY,
    bold: opts?.bold,
    italics: opts?.italics,
    color: opts?.color ?? '000000',
  });
}

function makeHeaderCell(
  text: string,
  widthTwips: number,
  opts?: { columnSpan?: number; align?: (typeof AlignmentType)[keyof typeof AlignmentType] }
): TableCell {
  return new TableCell({
    columnSpan: opts?.columnSpan,
    width: { size: widthTwips, type: WidthType.DXA },
    shading: {
      type: ShadingType.CLEAR,
      color: 'auto',
      fill: TEAL_HEADER_FILL,
    },
    borders: ALL_BORDERS,
    margins: HEADER_CELL_MARGINS,
    verticalAlign: VerticalAlign.CENTER,
    children: [
      new Paragraph({
        alignment: opts?.align ?? AlignmentType.LEFT,
        spacing: { before: 0, after: 0, line: 230 },
        children: [makeRun(text, { color: 'FFFFFF', size: FONT_SIZE_BODY })],
      }),
    ],
  });
}

function makeBodyCell(
  text: string,
  widthTwips: number,
  opts?: {
    columnSpan?: number;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    bold?: boolean;
  }
): TableCell {
  return new TableCell({
    columnSpan: opts?.columnSpan,
    width: { size: widthTwips, type: WidthType.DXA },
    borders: ALL_BORDERS,
    margins: CELL_MARGINS,
    verticalAlign: VerticalAlign.CENTER,
    children: [
      new Paragraph({
        alignment: opts?.align ?? AlignmentType.LEFT,
        spacing: { before: 0, after: 0, line: 225 },
        children: [makeRun(text, { bold: opts?.bold })],
      }),
    ],
  });
}

const PRODUCT_ROWS = [
  'ABA Wizar POS',
  'ABA Sound Box',
  'AC Power Adaptor',
  'AC Power Cable',
  'Charging Dock',
  'SIM Card',
  'POS Stand',
  'Cable Extension',
  'USB Extension',
] as const;

const CHECKLIST_ROWS = [
  'ABA POS Terminal Manual & Usage',
  'Card Acceptance Guide ( Visa, MC , UPI , Alipay & WeChat )',
  'Card Transaction Supporting Documentation',
  'Training material and Sticker provided',
] as const;

export function buildTrainingChecklistDocxFileName(fields: TrainingChecklistPdfFields): string {
  const rawSlug = fields.terminalName.trim() || fields.mid.trim() || 'POS_UAT';
  const safeSlug = rawSlug
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return `Training_Checklist_${safeSlug || 'POS_UAT'}.docx`;
}

/**
 * Generates an editable Microsoft Word (.docx) document replicating the exact
 * ABA Bank "POS Installation, Training Checklist, and acknowledgement of POS Service"
 * form on a single A4 page using the standard Calibri font and original ABA Bank logo,
 * with auto-filled fields:
 *   - Terminal Name -> Merchant Name
 *   - MID -> Merchant ID
 *   - Integration Method -> Installer Comment
 */
export async function generateTrainingChecklistDocxBlob(
  fields: TrainingChecklistPdfFields
): Promise<Blob> {
  const logoBytes = await loadAbaLogoBytes();

  const merchantName = fields.terminalName.replace(/\s+/g, ' ').trim();
  const merchantId = fields.mid.replace(/\s+/g, ' ').trim();
  const serialNumber = fields.serialNumber.replace(/\s+/g, ' ').trim();
  const installerComment = fields.integrationMethod.replace(/\s+/g, ' ').trim();

  // Total printable width: 10106 twips (A4 11906 - 900 left - 900 right)
  const TOTAL_W = 10106;

  // 1. Header Banner (Logo on left, red italic document title on right)
  const headerBanner = new Table({
    width: { size: TOTAL_W, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    borders: NO_BORDERS,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 2200, type: WidthType.DXA },
            borders: NO_BORDERS,
            margins: { top: 0, bottom: 0, left: 0, right: 0 },
            children: [
              new Paragraph({
                spacing: { before: 0, after: 0 },
                children: [
                  new ImageRun({
                    data: logoBytes,
                    type: 'png',
                    transformation: {
                      width: 74,
                      height: 93,
                    },
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: TOTAL_W - 2200, type: WidthType.DXA },
            borders: NO_BORDERS,
            margins: { top: 60, bottom: 0, left: 80, right: 0 },
            verticalAlign: VerticalAlign.TOP,
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                spacing: { before: 0, after: 0 },
                children: [
                  makeRun('POS  Installation, Training Checklist, and acknowledgement of POS  Service', {
                    italics: true,
                    color: 'FF0000',
                    size: FONT_SIZE_TITLE,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  // 2. Training Type checkbox bar (borderless 4-column row matching original spacing)
  const trainingTypeTable = new Table({
    width: { size: TOTAL_W, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    borders: NO_BORDERS,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 2800, type: WidthType.DXA },
            borders: NO_BORDERS,
            margins: { top: 0, bottom: 0, left: 0, right: 0 },
            children: [
              new Paragraph({
                spacing: { before: 0, after: 0 },
                children: [makeRun('Training Type : '), makeRun('POS', { bold: true })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 2100, type: WidthType.DXA },
            borders: NO_BORDERS,
            margins: { top: 0, bottom: 0, left: 0, right: 0 },
            children: [
              new Paragraph({
                spacing: { before: 0, after: 0 },
                children: [makeRun('☐  New')],
              }),
            ],
          }),
          new TableCell({
            width: { size: 2500, type: WidthType.DXA },
            borders: NO_BORDERS,
            margins: { top: 0, bottom: 0, left: 0, right: 0 },
            children: [
              new Paragraph({
                spacing: { before: 0, after: 0 },
                children: [makeRun('☐  Replacement')],
              }),
            ],
          }),
          new TableCell({
            width: { size: TOTAL_W - 7400, type: WidthType.DXA },
            borders: NO_BORDERS,
            margins: { top: 0, bottom: 0, left: 0, right: 0 },
            children: [
              new Paragraph({
                spacing: { before: 0, after: 0 },
                children: [makeRun('☐  Refreshment')],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  // 3. Merchant Information Table (2 columns: 2600 + 7506 = 10106)
  const merchantInfoRows: [string, string][] = [
    ['Merchant Name', merchantName],
    ['Merchant ID', merchantId],
    ['Merchant Address', ''],
    ['TID', ''],
    ['Merchant Representative', ''],
    ['Phone Number', ''],
    ['Email', ''],
    ['Google Pin (Lat, Long)', ''],
  ];

  const merchantInfoTable = new Table({
    width: { size: TOTAL_W, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    columnWidths: [2600, 7506],
    rows: [
      new TableRow({
        height: { value: 360, rule: HeightRule.ATLEAST },
        children: [makeHeaderCell('Merchant Information', TOTAL_W, { columnSpan: 2 })],
      }),
      ...merchantInfoRows.map(
        ([label, value]) =>
          new TableRow({
            height: { value: 270, rule: HeightRule.ATLEAST },
            children: [makeBodyCell(label, 2600), makeBodyCell(value, 7506)],
          })
      ),
    ],
  });

  // 4. Product List Table (6 columns summing to 10106; col1+col2 = 2600 aligns with Merchant Info)
  const productColWidths = [685, 1915, 3920, 860, 1296, 1430];
  const productTable = new Table({
    width: { size: TOTAL_W, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    columnWidths: productColWidths,
    rows: [
      new TableRow({
        height: { value: 340, rule: HeightRule.ATLEAST },
        children: [
          makeHeaderCell('No.', productColWidths[0], { align: AlignmentType.CENTER }),
          makeHeaderCell('Product Name', productColWidths[1], { align: AlignmentType.CENTER }),
          makeHeaderCell('Product Code', productColWidths[2], { align: AlignmentType.CENTER }),
          makeHeaderCell('Unit', productColWidths[3], { align: AlignmentType.CENTER }),
          makeHeaderCell('Status', productColWidths[4], { align: AlignmentType.CENTER }),
          makeHeaderCell('Remark', productColWidths[5], { align: AlignmentType.CENTER }),
        ],
      }),
      ...PRODUCT_ROWS.map(
        (product, idx) =>
          new TableRow({
            height: { value: 265, rule: HeightRule.ATLEAST },
            children: [
              makeBodyCell(String(idx + 1), productColWidths[0], { align: AlignmentType.CENTER }),
              makeBodyCell(product, productColWidths[1]),
              makeBodyCell(idx === 0 ? serialNumber : '', productColWidths[2]),
              makeBodyCell('', productColWidths[3], { align: AlignmentType.CENTER }),
              makeBodyCell('☐', productColWidths[4], { align: AlignmentType.CENTER }),
              makeBodyCell('', productColWidths[5]),
            ],
          })
      ),
    ],
  });

  // 5. Training Checklist + Certification + Installer Comment Table (3 columns summing to 10106)
  const checklistColWidths = [4986, 916, 4204];
  const checklistTable = new Table({
    width: { size: TOTAL_W, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    columnWidths: checklistColWidths,
    rows: [
      new TableRow({
        height: { value: 360, rule: HeightRule.ATLEAST },
        children: [
          makeHeaderCell('Training Checklist', checklistColWidths[0], { align: AlignmentType.LEFT }),
          makeHeaderCell('Status', checklistColWidths[1], { align: AlignmentType.CENTER }),
          makeHeaderCell('Remark', checklistColWidths[2], { align: AlignmentType.CENTER }),
        ],
      }),
      ...CHECKLIST_ROWS.map(
        (item) =>
          new TableRow({
            height: { value: 280, rule: HeightRule.ATLEAST },
            children: [
              makeBodyCell(item, checklistColWidths[0]),
              makeBodyCell('☐', checklistColWidths[1], { align: AlignmentType.CENTER }),
              makeBodyCell('', checklistColWidths[2]),
            ],
          })
      ),
      new TableRow({
        height: { value: 580, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            columnSpan: 3,
            width: { size: TOTAL_W, type: WidthType.DXA },
            borders: ALL_BORDERS,
            margins: { top: 65, bottom: 65, left: 95, right: 95 },
            verticalAlign: VerticalAlign.CENTER,
            children: [
              new Paragraph({
                spacing: { before: 0, after: 35, line: 230 },
                children: [
                  makeRun(
                    'This is to certify that I/ We have fully and completely participated in above training.'
                  ),
                ],
              }),
              new Paragraph({
                spacing: { before: 0, after: 0, line: 230 },
                children: [
                  makeRun(
                    'I agree to comply with Card Payment Acceptance Guideline instructed by ABA Bank.'
                  ),
                ],
              }),
            ],
          }),
        ],
      }),
      new TableRow({
        height: { value: 660, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            columnSpan: 3,
            width: { size: TOTAL_W, type: WidthType.DXA },
            borders: ALL_BORDERS,
            margins: { top: 75, bottom: 75, left: 95, right: 95 },
            verticalAlign: VerticalAlign.TOP,
            children: [
              new Paragraph({
                spacing: { before: 0, after: 0, line: 235 },
                children: [
                  makeRun('Installer Comment: '),
                  ...(installerComment ? [makeRun(installerComment)] : []),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  // 6. Signature Block (borderless 2-column table matching exact bottom section)
  const signatureTable = new Table({
    width: { size: TOTAL_W, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    borders: NO_BORDERS,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 5053, type: WidthType.DXA },
            borders: NO_BORDERS,
            margins: { top: 40, bottom: 0, left: 0, right: 120 },
            children: [
              new Paragraph({
                spacing: { before: 0, after: 340 },
                children: [makeRun('Installed and Trained by')],
              }),
              new Paragraph({
                spacing: { before: 0, after: 140 },
                children: [makeRun('Name    : _________________________')],
              }),
              new Paragraph({
                spacing: { before: 0, after: 140 },
                children: [makeRun('Position: _________________________')],
              }),
              new Paragraph({
                spacing: { before: 0, after: 0 },
                children: [makeRun('Date    : _________________________')],
              }),
            ],
          }),
          new TableCell({
            width: { size: 5053, type: WidthType.DXA },
            borders: NO_BORDERS,
            margins: { top: 40, bottom: 0, left: 260, right: 0 },
            children: [
              new Paragraph({
                spacing: { before: 0, after: 340 },
                children: [makeRun('Acknowledgement and Acceptance')],
              }),
              new Paragraph({
                spacing: { before: 0, after: 140 },
                children: [makeRun('Name    : _________________________')],
              }),
              new Paragraph({
                spacing: { before: 0, after: 140 },
                children: [makeRun('Position: _________________________')],
              }),
              new Paragraph({
                spacing: { before: 0, after: 0 },
                children: [makeRun('Date    : _________________________')],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const doc = new Document({
    creator: 'POS Integration Ops',
    title: 'POS Installation, Training Checklist, and Acknowledgement of POS Service',
    styles: {
      default: {
        document: {
          run: {
            font: STANDARD_FONT,
            size: FONT_SIZE_BODY,
            color: '000000',
          },
          paragraph: {
            spacing: { before: 0, after: 0, line: 230 },
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 11906, // A4 width in twips
              height: 16838, // A4 height in twips
            },
            margin: {
              top: 560,
              bottom: 480,
              left: 900,
              right: 900,
            },
          },
        },
        children: [
          headerBanner,
          new Paragraph({
            spacing: { before: 140, after: 120 },
            children: [makeRun('Date:')],
          }),
          new Paragraph({
            spacing: { before: 0, after: 120 },
            children: [
              makeRun('Re: '),
              makeRun('POS', { bold: true }),
              makeRun(' Installation, Training Checklist and Acknowledgement'),
            ],
          }),
          trainingTypeTable,
          new Paragraph({
            spacing: { before: 100, after: 0 },
            children: [],
          }),
          merchantInfoTable,
          productTable,
          checklistTable,
          new Paragraph({
            spacing: { before: 60, after: 0 },
            children: [],
          }),
          signatureTable,
        ],
      },
    ],
  });

  return Packer.toBlob(doc);
}

export async function downloadTrainingChecklistDocx(
  fields: TrainingChecklistPdfFields
): Promise<void> {
  const blob = await generateTrainingChecklistDocxBlob(fields);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = buildTrainingChecklistDocxFileName(fields);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
