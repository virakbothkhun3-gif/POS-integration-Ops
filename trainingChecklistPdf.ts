import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';

export const TRAINING_CHECKLIST_TEMPLATE_URL =
  '/assets/aistudio/Training_Checklist_and_Ackowledgement_Sample_Updated_V_1_5_64cf0d3d.pdf';

export interface TrainingChecklistPdfFields {
  terminalName: string;
  mid: string;
  serialNumber: string;
  integrationMethod: string;
}

let cachedTemplateBytes: ArrayBuffer | null = null;

async function loadTemplateBytes(): Promise<ArrayBuffer> {
  if (cachedTemplateBytes) {
    return cachedTemplateBytes.slice(0);
  }
  const res = await fetch(TRAINING_CHECKLIST_TEMPLATE_URL);
  if (!res.ok) {
    throw new Error('Unable to load the Training Checklist PDF template.');
  }
  const buf = await res.arrayBuffer();
  cachedTemplateBytes = buf;
  return buf.slice(0);
}

function isWinAnsiSafe(text: string): boolean {
  // Standard PDF Helvetica supports basic printable ASCII + Latin-1 range safely
  return /^[\x20-\x7E\xA0-\xFF\r\n\t]*$/.test(text);
}

/**
 * Fallback crisp canvas PNG renderer for non-Latin text (e.g., Khmer script)
 * so pdf-lib never throws WinAnsi encoding errors.
 */
async function drawUnicodeTextViaCanvas(
  pdfDoc: PDFDocument,
  page: PDFPage,
  text: string,
  opts: { x: number; y: number; maxWidth: number; fontSize: number }
): Promise<void> {
  const scale = 3;
  const heightPt = opts.fontSize * 1.45;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(opts.maxWidth * scale));
  canvas.height = Math.max(1, Math.ceil(heightPt * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.scale(scale, scale);
  ctx.fillStyle = '#111827';
  let size = opts.fontSize;
  const family = '"Kantumruy Pro", "DM Sans", sans-serif';
  ctx.font = `500 ${size}px ${family}`;
  while (size > 7.5 && ctx.measureText(text).width > opts.maxWidth) {
    size -= 0.5;
    ctx.font = `500 ${size}px ${family}`;
  }
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, 0, opts.fontSize * 1.05, opts.maxWidth);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return;
  const pngBytes = await blob.arrayBuffer();
  const pngImage = await pdfDoc.embedPng(pngBytes);
  page.drawImage(pngImage, {
    x: opts.x,
    y: opts.y - opts.fontSize * 0.32,
    width: opts.maxWidth,
    height: heightPt,
  });
}

async function drawSingleLineField(
  pdfDoc: PDFDocument,
  page: PDFPage,
  font: PDFFont,
  rawText: string,
  opts: { x: number; y: number; maxWidth: number; fontSize: number }
): Promise<void> {
  const text = rawText.replace(/\s+/g, ' ').trim();
  if (!text) return;

  if (!isWinAnsiSafe(text)) {
    await drawUnicodeTextViaCanvas(pdfDoc, page, text, opts);
    return;
  }

  let size = opts.fontSize;
  while (size > 7.5 && font.widthOfTextAtSize(text, size) > opts.maxWidth) {
    size -= 0.4;
  }

  // Ellipsize only if still wider than cell at minimum readable size
  let finalText = text;
  if (font.widthOfTextAtSize(finalText, size) > opts.maxWidth) {
    while (finalText.length > 1 && font.widthOfTextAtSize(`${finalText}...`, size) > opts.maxWidth) {
      finalText = finalText.slice(0, -1);
    }
    finalText = `${finalText.trimEnd()}...`;
  }

  page.drawText(finalText, {
    x: opts.x,
    y: opts.y,
    size,
    font,
    color: rgb(0.07, 0.09, 0.14),
  });
}

async function drawInstallerCommentField(
  pdfDoc: PDFDocument,
  page: PDFPage,
  font: PDFFont,
  rawText: string
): Promise<void> {
  const text = rawText.replace(/\s+/g, ' ').trim();
  if (!text) return;

  // Installer Comment box: x 54.38..575.64, y 177.58..212.86
  // "Installer Comment:" sits at x 59.45..145.54, baseline y 198.10
  const line1X = 152;
  const line1Y = 198.1;
  const line1MaxW = 416;

  if (!isWinAnsiSafe(text)) {
    await drawUnicodeTextViaCanvas(pdfDoc, page, text, {
      x: line1X,
      y: line1Y,
      maxWidth: line1MaxW,
      fontSize: 10,
    });
    return;
  }

  const fontSize = 9.5;
  if (font.widthOfTextAtSize(text, fontSize) <= line1MaxW) {
    page.drawText(text, {
      x: line1X,
      y: line1Y,
      size: fontSize,
      font,
      color: rgb(0, 0, 0),
    });
    return;
  }

  // Wrap smoothly across line 1 (after label) and line 2 (full box width)
  const words = text.split(' ');
  let line1 = '';
  let idx = 0;
  while (idx < words.length) {
    const candidate = line1 ? `${line1} ${words[idx]}` : words[idx];
    if (font.widthOfTextAtSize(candidate, fontSize) <= line1MaxW) {
      line1 = candidate;
      idx += 1;
    } else {
      break;
    }
  }
  const line2 = words.slice(idx).join(' ');

  if (line1) {
    page.drawText(line1, {
      x: line1X,
      y: line1Y,
      size: fontSize,
      font,
      color: rgb(0, 0, 0),
    });
  }
  if (line2) {
    await drawSingleLineField(pdfDoc, page, font, line2, {
      x: 59.45,
      y: 184.5,
      maxWidth: 508,
      fontSize,
    });
  }
}

/**
 * Loads the exact uploaded ABA Bank Training Checklist PDF template (preserving
 * all logos, tables, checkboxes, and styling) and stamps:
 *   - Terminal Name -> Merchant Name
 *   - MID -> Merchant ID
 *   - Integration Method -> Installer Comment
 */
export async function generateTrainingChecklistPdfBytes(
  fields: TrainingChecklistPdfFields
): Promise<Uint8Array> {
  const templateBytes = await loadTemplateBytes();
  const pdfDoc = await PDFDocument.load(templateBytes);
  const page = pdfDoc.getPage(0);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

  // Exact cell coordinates measured from the template PDF vector stream:
  // Merchant Name cell: x 188.76..575.64, y 596.06..610.10 (label baseline y=599.30)
  await drawSingleLineField(pdfDoc, page, font, fields.terminalName, {
    x: 194.5,
    y: 599.3,
    maxWidth: 374,
    fontSize: 9.5,
  });

  // Merchant ID cell: x 188.76..575.64, y 581.64..595.70 (label baseline y=584.90)
  await drawSingleLineField(pdfDoc, page, font, fields.mid, {
    x: 194.5,
    y: 584.9,
    maxWidth: 374,
    fontSize: 9.5,
  });

  // Row 1 (ABA Wizar POS) -> Product Code cell: x 188.76..390.12, y 458.47..473.97 (baseline y=462.43)
  await drawSingleLineField(pdfDoc, page, font, fields.serialNumber, {
    x: 194.5,
    y: 462.43,
    maxWidth: 190,
    fontSize: 9.5,
  });

  // Installer Comment box: x 54.38..575.64, y 177.58..212.86
  await drawInstallerCommentField(pdfDoc, page, font, fields.integrationMethod);

  return pdfDoc.save();
}

export function buildTrainingChecklistFileName(fields: TrainingChecklistPdfFields): string {
  const rawSlug = fields.terminalName.trim() || fields.mid.trim() || 'POS_UAT';
  const safeSlug = rawSlug
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return `Training_Checklist_${safeSlug || 'POS_UAT'}.pdf`;
}

export async function downloadTrainingChecklistPdf(
  fields: TrainingChecklistPdfFields
): Promise<void> {
  const pdfBytes = await generateTrainingChecklistPdfBytes(fields);
  const blob = new Blob([pdfBytes as BlobPart], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = buildTrainingChecklistFileName(fields);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
