import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import { parseWorkbookFile } from '../lib/excel';
import { applyWorkbookImport, type ImportSummary } from '../services/posRepository';
import type {
  DuplicateResolutionMode,
  IntegrationRecord,
  LookupListKey,
  ParsedWorkbookPreview,
  PosUatRecord,
  VendorRecord,
} from '../types/pos';

interface ExcelImportModalProps {
  open: boolean;
  existingIntegrations: IntegrationRecord[];
  existingPosUat: PosUatRecord[];
  existingVendors: VendorRecord[];
  existingLookups: Record<LookupListKey, string[]>;
  onClose: () => void;
  onSuccess: (summary: ImportSummary) => void;
}

export function ExcelImportModal({
  open,
  existingIntegrations,
  existingPosUat,
  existingVendors,
  existingLookups,
  onClose,
  onSuccess,
}: ExcelImportModalProps) {
  const [parsing, setParsing] = useState(false);
  const [applying, setApplying] = useState(false);
  const [preview, setPreview] = useState<ParsedWorkbookPreview | null>(null);
  const [duplicateMode, setDuplicateMode] = useState<DuplicateResolutionMode>('skip');
  const [previewTab, setPreviewTab] = useState<'integration' | 'pos_uat' | 'vendors'>('integration');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleFileChange = async (file: File | null) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      setErrorMsg('Please select a valid .xlsx Excel workbook (e.g., POS Integration (2).xlsx).');
      return;
    }

    setParsing(true);
    setErrorMsg(null);
    setPreview(null);
    try {
      const parsed = await parseWorkbookFile(
        file,
        existingIntegrations,
        existingPosUat,
        existingVendors
      );
      setPreview(parsed);
      if (parsed.integrations.rows.length > 0) setPreviewTab('integration');
      else if (parsed.posUat.rows.length > 0) setPreviewTab('pos_uat');
      else setPreviewTab('vendors');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to parse workbook. Check that the .xlsx file is not encrypted.'
      );
    } finally {
      setParsing(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!preview) return;
    setApplying(true);
    setErrorMsg(null);
    try {
      const result = await applyWorkbookImport({
        preview,
        duplicateMode,
        existingIntegrations,
        existingPosUat,
        existingVendors,
        existingLookups,
      });
      onSuccess(result);
      setPreview(null);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setApplying(false);
    }
  };

  const totalDuplicates = preview
    ? preview.integrations.duplicateIndices.length +
      preview.posUat.duplicateIndices.length +
      preview.vendors.duplicateIndices.length
    : 0;

  const totalRows = preview
    ? preview.integrations.rows.length +
      preview.posUat.rows.length +
      preview.vendors.rows.length
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/40 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Import Excel Workbook"
        className="w-full max-w-4xl max-h-[92dvh] sm:max-h-[90vh] neu-modal-glass rounded-t-[28px] rounded-b-none sm:rounded-[32px] text-[var(--text)] flex flex-col overflow-hidden"
      >
        {/* Mobile Grab Handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
          <span className="w-10 h-1.5 rounded-full bg-[var(--line-strong)]" />
        </div>

        {/* Header */}
        <div className="px-4 sm:px-8 pt-3 pb-4 sm:py-5 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="text-[11px] sm:text-xs font-mono font-medium text-[var(--brand)]">
              Admin Workbook Importer
            </div>
            <h2 className="font-display text-lg sm:text-2xl font-extrabold tracking-tight text-[var(--text)] truncate">
              Import Excel Workbook (.xlsx)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close import modal"
            className="neu-btn w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-4 space-y-5 sm:space-y-6">
          {errorMsg && (
            <div
              role="alert"
              className="p-4 rounded-2xl neu-well-deep text-xs font-medium text-[var(--accent)]"
            >
              {errorMsg}
            </div>
          )}

          {/* File Selector (Carved Inset Dropzone) */}
          <label className="neu-well-deep rounded-[20px] sm:rounded-[24px] p-4 sm:p-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 sm:gap-5 cursor-pointer transition-all">
            <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
              <span
                aria-hidden="true"
                className="neu-extruded-sm w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center text-[var(--brand)] shrink-0"
              >
                <FileSpreadsheet className="w-5 h-5 sm:w-6 sm:h-6" />
              </span>
              <div className="space-y-1 min-w-0">
                <div className="text-sm font-bold text-[var(--text)] break-words">
                  {preview ? preview.fileName : 'Select your .xlsx Excel workbook'}
                </div>
                <div className="text-xs text-[var(--text-3)] leading-relaxed">
                  Reads Integration, POS UAT, Vendor Information, and Sheet1. Keeps MID/TID/Serials
                  as text and leaves blank cells unchanged.
                </div>
              </div>
            </div>
            <span className="neu-btn-primary w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold whitespace-nowrap shrink-0">
              <Upload className="w-4 h-4" />
              {parsing ? 'Inspecting…' : preview ? 'Choose Another File' : 'Select .xlsx File'}
            </span>
            <input
              type="file"
              accept=".xlsx"
              className="hidden"
              onChange={(e) => void handleFileChange(e.target.files?.[0] ?? null)}
            />
          </label>

          {/* Preview & Validation Feedback */}
          {preview && (
            <div className="space-y-6">
              {/* Sheet Summary Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="neu-extruded-sm rounded-2xl p-4">
                  <div className="text-xs font-medium text-[var(--text-3)]">Integration Rows</div>
                  <div className="mt-1.5 font-display text-2xl font-extrabold tabular-nums text-[var(--text)]">
                    {preview.integrations.rows.length}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-3)]">
                    {preview.integrations.duplicateIndices.length} duplicate
                    {preview.integrations.skippedEmptyRows > 0
                      ? ` · ${preview.integrations.skippedEmptyRows} empty skipped`
                      : ''}
                  </div>
                </div>
                <div className="neu-extruded-sm rounded-2xl p-4">
                  <div className="text-xs font-medium text-[var(--text-3)]">POS UAT Rows</div>
                  <div className="mt-1.5 font-display text-2xl font-extrabold tabular-nums text-[var(--text)]">
                    {preview.posUat.rows.length}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-3)]">
                    {preview.posUat.duplicateIndices.length} duplicate
                    {preview.posUat.skippedEmptyRows > 0
                      ? ` · ${preview.posUat.skippedEmptyRows} empty skipped`
                      : ''}
                  </div>
                </div>
                <div className="neu-extruded-sm rounded-2xl p-4">
                  <div className="text-xs font-medium text-[var(--text-3)]">Vendor Rows</div>
                  <div className="mt-1.5 font-display text-2xl font-extrabold tabular-nums text-[var(--text)]">
                    {preview.vendors.rows.length}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-3)]">
                    {preview.vendors.duplicateIndices.length} duplicate
                    {preview.vendors.skippedEmptyRows > 0
                      ? ` · ${preview.vendors.skippedEmptyRows} empty skipped`
                      : ''}
                  </div>
                </div>
                <div className="neu-extruded-sm rounded-2xl p-4">
                  <div className="text-xs font-medium text-[var(--text-3)]">Date Serials Converted</div>
                  <div className="mt-1.5 font-display text-2xl font-extrabold tabular-nums text-[var(--ok-text)]">
                    {preview.integrations.dateConversions + preview.posUat.dateConversions}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-3)]">
                    Sheet1 lookups: {Object.keys(preview.lookups).length} list(s)
                  </div>
                </div>
              </div>

              {/* Validation & Warnings */}
              {preview.warnings.length > 0 && (
                <div className="p-4 rounded-2xl neu-well space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[var(--wait)]">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Validation Notes</span>
                  </div>
                  <ul className="text-xs text-[var(--text-2)] list-disc list-inside space-y-0.5">
                    {preview.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Duplicate Resolution Control */}
              <div className="neu-well rounded-[24px] p-5 space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-bold text-[var(--text)]">
                    Duplicate Handling ({totalDuplicates} matching record{totalDuplicates === 1 ? '' : 's'} detected)
                  </span>
                  <span className="text-xs text-[var(--text-3)]">
                    Matched by MID+TID (Integration), Serial Number (POS UAT), Vendor+System (Vendors)
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {(
                    [
                      {
                        id: 'skip',
                        title: 'Skip Duplicates',
                        desc: 'Preserve existing records and add only new rows.',
                      },
                      {
                        id: 'update',
                        title: 'Update Matching',
                        desc: 'Increment revision and overwrite matched records.',
                      },
                      {
                        id: 'create_new',
                        title: 'Import All as New',
                        desc: 'Insert every row from the workbook as a new entry.',
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDuplicateMode(opt.id)}
                      className={`p-4 text-left cursor-pointer ${
                        duplicateMode === opt.id
                          ? 'neu-btn-active'
                          : 'neu-btn text-[var(--text)]'
                      }`}
                    >
                      <div className="text-xs font-bold">{opt.title}</div>
                      <div className="mt-1 text-[11px] text-[var(--text-3)] font-normal">
                        {opt.desc}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Sample Preview Table */}
              <div className="space-y-3.5">
                <div className="neu-well rounded-2xl p-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {(
                    [
                      { id: 'integration', label: `Integration (${preview.integrations.rows.length})` },
                      { id: 'pos_uat', label: `POS UAT (${preview.posUat.rows.length})` },
                      { id: 'vendors', label: `Vendors (${preview.vendors.rows.length})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPreviewTab(tab.id)}
                      className={`min-h-[42px] px-3.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                        previewTab === tab.id
                          ? 'neu-btn text-[var(--brand)]'
                          : 'rounded-xl text-[var(--text-3)] hover:text-[var(--text)] transition-colors'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="neu-well rounded-[20px] overflow-x-auto max-h-56">
                  {previewTab === 'integration' && (
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[var(--line)] text-[var(--text-3)]">
                        <tr>
                          <th className="px-3.5 py-2.5 font-bold">MONTH</th>
                          <th className="px-3.5 py-2.5 font-bold">OUTLET NAME</th>
                          <th className="px-3.5 py-2.5 font-bold">MID</th>
                          <th className="px-3.5 py-2.5 font-bold">TID</th>
                          <th className="px-3.5 py-2.5 font-bold">SYSTEM COMPANY</th>
                          <th className="px-3.5 py-2.5 font-bold">STATUS</th>
                          <th className="px-3.5 py-2.5 font-bold">INTEGRATED DATE</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--line)]">
                        {preview.integrations.rows.slice(0, 12).map((row, idx) => {
                          const isDupe = preview.integrations.duplicateIndices.includes(idx);
                          return (
                            <tr key={idx} className={isDupe ? 'bg-black/[0.03] dark:bg-white/[0.03]' : ''}>
                              <td className="px-3.5 py-2">{row.month || '—'}</td>
                              <td className="px-3.5 py-2 max-w-[180px] truncate">{row.outletName || '—'}</td>
                              <td className="px-3.5 py-2 font-mono">{row.mid || '—'}</td>
                              <td className="px-3.5 py-2 font-mono">{row.tid || '—'}</td>
                              <td className="px-3.5 py-2">{row.systemCompany || '—'}</td>
                              <td className="px-3.5 py-2">{row.status}</td>
                              <td className="px-3.5 py-2 font-mono">{row.integratedDate || '—'}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}

                  {previewTab === 'pos_uat' && (
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[var(--line)] text-[var(--text-3)]">
                        <tr>
                          <th className="px-3.5 py-2.5 font-bold">Serial Number</th>
                          <th className="px-3.5 py-2.5 font-bold">MID</th>
                          <th className="px-3.5 py-2.5 font-bold">Terminal Name</th>
                          <th className="px-3.5 py-2.5 font-bold">System Name</th>
                          <th className="px-3.5 py-2.5 font-bold">POS Test Status</th>
                          <th className="px-3.5 py-2.5 font-bold">Install Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--line)]">
                        {preview.posUat.rows.slice(0, 12).map((row, idx) => (
                          <tr key={idx}>
                            <td className="px-3.5 py-2 font-mono">{row.serialNumber || '—'}</td>
                            <td className="px-3.5 py-2 font-mono">{row.mid || '—'}</td>
                            <td className="px-3.5 py-2">{row.terminalName || '—'}</td>
                            <td className="px-3.5 py-2">{row.systemName || '—'}</td>
                            <td className="px-3.5 py-2">{row.posTestStatus}</td>
                            <td className="px-3.5 py-2 font-mono">{row.installDate || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}

                  {previewTab === 'vendors' && (
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[var(--line)] text-[var(--text-3)]">
                        <tr>
                          <th className="px-3.5 py-2.5 font-bold">Vendor / Company</th>
                          <th className="px-3.5 py-2.5 font-bold">System Name</th>
                          <th className="px-3.5 py-2.5 font-bold">Supported Terminal Types</th>
                          <th className="px-3.5 py-2.5 font-bold">Integration Method</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--line)]">
                        {preview.vendors.rows.slice(0, 12).map((row, idx) => (
                          <tr key={idx}>
                            <td className="px-3.5 py-2">{row.vendorCompany || '—'}</td>
                            <td className="px-3.5 py-2">{row.systemName || '—'}</td>
                            <td className="px-3.5 py-2">{row.supportedTerminalTypes || '—'}</td>
                            <td className="px-3.5 py-2">{row.integrationMethod || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
                <p className="text-[11px] text-[var(--text-3)] px-1">
                  Preview displays up to 12 rows per sheet. All {totalRows} parsed rows will be
                  processed according to your duplicate policy upon confirmation.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-8 py-4 sm:py-5 pb-[max(1rem,env(safe-area-inset-bottom))] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 border-t border-[var(--line)]">
          <div className="text-xs text-[var(--text-3)]">
            {preview
              ? `Detected sheets: ${preview.detectedSheets.join(', ')}`
              : 'No changes are written until you confirm.'}
          </div>
          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onClose}
              className="neu-btn min-h-[46px] px-5 py-2 text-sm font-semibold text-[var(--text-2)] hover:text-[var(--text)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!preview || totalRows === 0 || applying}
              onClick={() => void handleConfirmImport()}
              className="neu-btn-primary min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {applying ? 'Applying Import…' : `Confirm & Apply (${totalRows} rows)`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
