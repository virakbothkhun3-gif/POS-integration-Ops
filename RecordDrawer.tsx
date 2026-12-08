import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  Eye,
  FileText,
  History,
  Loader2,
  Lock,
  Pin,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  formatActorLabel,
  formatTimestamp,
  type AuditLogRecord,
  type BaseAuditMeta,
  type ColumnDef,
  type LookupListKey,
  type UserRole,
} from '../types/pos';
import { StaleRecordConflictError } from '../services/posRepository';
import {
  extractMerchantPdfClient,
  lookupMerchantCatalogClient,
  type MerchantCatalogMatch,
} from '../services/merchantCatalogClient';
import { MonthPickerField } from './MonthPickerField';
import { DatePickerField } from './DatePickerField';
import {
  buildTrainingChecklistFileName,
  downloadTrainingChecklistPdf,
  generateTrainingChecklistPdfBytes,
} from '../lib/trainingChecklistPdf';
import { downloadTrainingChecklistDocx } from '../lib/trainingChecklistDocx';

interface RecordDrawerProps<T extends BaseAuditMeta & { id: string }> {
  open: boolean;
  mode: 'create' | 'edit';
  entityLabel: string;
  record: T | null;
  liveRecord: T | null;
  columns: ColumnDef<T>[];
  emptyFields: Record<string, string>;
  lookups: Record<LookupListKey, string[]>;
  recordLogs: AuditLogRecord[];
  role: UserRole;
  canEditRecord?: boolean;
  canReviewMerchantPdf?: boolean;
  enableMerchantAutofill?: boolean;
  enableTrainingChecklistPdf?: boolean;
  existingRecords?: T[];
  onSwitchToExistingRecord?: (existing: T) => void;
  onStartNewRecord?: () => void;
  onClose: () => void;
  onSave: (fields: Record<string, string>, expectedVersion?: number) => Promise<boolean | void>;
  onDelete?: (record: T) => Promise<boolean | void>;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

interface PdfExtractSession {
  fileName: string;
  pageCount: number;
  totalExtracted: number;
  rows: MerchantCatalogMatch[];
}

function normalizeId(value: string): string {
  return value.replace(/\s+/g, '').trim().toUpperCase();
}

export function RecordDrawer<T extends BaseAuditMeta & { id: string }>({
  open,
  mode,
  entityLabel,
  record,
  liveRecord,
  columns,
  emptyFields,
  lookups,
  recordLogs,
  role,
  canEditRecord,
  canReviewMerchantPdf = false,
  enableMerchantAutofill = false,
  enableTrainingChecklistPdf = false,
  existingRecords = [],
  onSwitchToExistingRecord,
  onStartNewRecord,
  onClose,
  onSave,
  onDelete,
  isPinned = false,
  onTogglePin,
}: RecordDrawerProps<T>) {
  const [activeTab, setActiveTab] = useState<'fields' | 'history'>('fields');
  const [formState, setFormState] = useState<Record<string, string>>(emptyFields);
  const [openedVersion, setOpenedVersion] = useState<number>(1);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [conflictRecord, setConflictRecord] = useState<T | null>(null);

  // Merchant PDF auto-fill & extraction state
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const [catalogCount, setCatalogCount] = useState<number>(0);
  const [activeLookupField, setActiveLookupField] = useState<'mid' | 'tid' | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [catalogSuggestions, setCatalogSuggestions] = useState<MerchantCatalogMatch[]>([]);
  const [autoFilledFields, setAutoFilledFields] = useState<Set<string>>(new Set());
  const [autofillNotice, setAutofillNotice] = useState<{
    tone: 'pdf' | 'saved';
    text: string;
  } | null>(null);
  const [pdfExtracting, setPdfExtracting] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [pdfSession, setPdfSession] = useState<PdfExtractSession | null>(null);
  const [pdfFilterQuery, setPdfFilterQuery] = useState('');
  const lastExactAppliedRef = useRef<string>('');
  const switchedFromCreateRef = useRef<boolean>(false);

  // Training Checklist PDF auto-fill state (POS UAT)
  const [checklistPdfBusy, setChecklistPdfBusy] = useState(false);
  const [checklistPdfError, setChecklistPdfError] = useState<string | null>(null);
  const [checklistPreviewUrl, setChecklistPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (checklistPreviewUrl) {
        URL.revokeObjectURL(checklistPreviewUrl);
      }
    };
  }, [checklistPreviewUrl]);

  const effectiveCanEdit = canEditRecord !== undefined ? canEditRecord : role === 'admin';
  const isReadOnly = mode === 'edit' && !effectiveCanEdit;
  const canUseTrainingChecklist = enableTrainingChecklistPdf && role === 'admin';

  // Map existing saved Firestore records by MID and TID for instant lookup
  const savedRecordIndex = useMemo(() => {
    const byMid = new Map<string, T>();
    const byTid = new Map<string, T>();
    if (!enableMerchantAutofill) return { byMid, byTid };
    for (const item of existingRecords) {
      const rec = item as unknown as Record<string, unknown>;
      const midKey = normalizeId(String(rec.mid ?? ''));
      const tidKey = normalizeId(String(rec.tid ?? ''));
      if (midKey && !byMid.has(midKey)) byMid.set(midKey, item);
      if (tidKey && !byTid.has(tidKey)) byTid.set(tidKey, item);
    }
    return { byMid, byTid };
  }, [enableMerchantAutofill, existingRecords]);

  useEffect(() => {
    if (!open) return;
    setActiveTab('fields');
    setErrorMsg(null);
    setConfirmDelete(false);
    setConflictRecord(null);
    setActiveLookupField(null);
    setCatalogSuggestions([]);
    setPdfError(null);
    setAutoFilledFields(new Set());

    if (mode === 'edit' && record) {
      const next: Record<string, string> = {};
      columns.forEach((col) => {
        next[col.key] = String(record[col.key] ?? '');
      });
      setFormState(next);
      setOpenedVersion(record.version);
      if (switchedFromCreateRef.current) {
        switchedFromCreateRef.current = false;
        setAutofillNotice({
          tone: 'saved',
          text: 'Previously saved merchant information loaded from the database. Review or edit any field and click Update Record.',
        });
      } else if (enableMerchantAutofill) {
        setAutofillNotice({
          tone: 'saved',
          text: 'Displaying previously saved merchant information from the database.',
        });
      } else {
        setAutofillNotice(null);
      }
      lastExactAppliedRef.current = `${normalizeId(next.mid ?? '')}::${normalizeId(next.tid ?? '')}`;
    } else {
      setFormState({ ...emptyFields });
      setOpenedVersion(1);
      setAutofillNotice(null);
      setPdfSession(null);
      setPdfFilterQuery('');
      lastExactAppliedRef.current = '';
    }
  }, [open, mode, record?.id]);

  // Fetch initial catalog count once when Admin KHUN VIRAKBOTH opens the PDF panel
  useEffect(() => {
    if (!open || !enableMerchantAutofill || !canReviewMerchantPdf || isReadOnly) return;
    const controller = new AbortController();
    lookupMerchantCatalogClient({ q: '', limit: 1, signal: controller.signal })
      .then((res) => {
        setCatalogCount(res.catalogCount);
      })
      .catch(() => {
        // Non-blocking
      });
    return () => controller.abort();
  }, [open, enableMerchantAutofill, canReviewMerchantPdf, isReadOnly]);

  // Keep read-only view synced with live updates from Admins without conflict prompts
  useEffect(() => {
    if (!open || !isReadOnly || !liveRecord) return;
    const next: Record<string, string> = {};
    columns.forEach((col) => {
      next[col.key] = String(liveRecord[col.key] ?? '');
    });
    setFormState(next);
    setOpenedVersion(liveRecord.version);
  }, [open, isReadOnly, liveRecord, columns]);

  // Helper to apply extracted/catalog merchant data into the editable form
  const applyMerchantMatch = (
    match: MerchantCatalogMatch,
    sourceLabel: string,
    checkDatabaseFirst = true
  ) => {
    const midKey = normalizeId(match.mid);
    const tidKey = normalizeId(match.tid);

    // If this MID or TID is already permanently saved in Firestore, load the saved record instead
    if (checkDatabaseFirst && mode === 'create' && onSwitchToExistingRecord) {
      const existingMatch =
        (midKey ? savedRecordIndex.byMid.get(midKey) : undefined) ??
        (tidKey ? savedRecordIndex.byTid.get(tidKey) : undefined);
      if (existingMatch) {
        switchedFromCreateRef.current = true;
        setActiveLookupField(null);
        setCatalogSuggestions([]);
        onSwitchToExistingRecord(existingMatch);
        return;
      }
    }

    const patch: Record<string, string> = {};
    const addPatch = (fieldKey: string, value?: string, onlyIfBlank = false) => {
      const clean = (value ?? '').trim();
      if (!clean) return;
      if (onlyIfBlank && (formState[fieldKey] ?? '').trim() !== '') return;
      patch[fieldKey] = clean;
    };

    addPatch('mid', match.mid);
    addPatch('tid', match.tid);
    addPatch('location', match.location);
    addPatch('serviceType', match.serviceType);
    addPatch('outletName', match.outletName, true);
    addPatch('address', match.address, true);
    addPatch('merchantType', match.merchantType, true);
    addPatch('posType', match.posType, true);
    addPatch('systemCompany', match.systemCompany, true);
    addPatch('accountName', match.accountName, true);

    setFormState((prev) => ({ ...prev, ...patch }));
    lastExactAppliedRef.current = `${midKey}::${tidKey}`;
    setAutoFilledFields(new Set(Object.keys(patch)));
    setAutofillNotice({
      tone: 'pdf',
      text: `Auto-filled from ${sourceLabel} (MID ${match.mid || '—'} · TID ${match.tid || '—'}). Review and edit any field before saving.`,
    });
    setActiveLookupField(null);
    setCatalogSuggestions([]);
  };

  // Detect matching saved Firestore record whenever MID or TID changes in create mode
  const matchingSavedInCreate = useMemo(() => {
    if (!enableMerchantAutofill || mode !== 'create') return null;
    const midKey = normalizeId(formState.mid ?? '');
    const tidKey = normalizeId(formState.tid ?? '');
    if (midKey.length >= 6) {
      const found = savedRecordIndex.byMid.get(midKey);
      if (found) return found;
    }
    if (tidKey.length >= 5) {
      const found = savedRecordIndex.byTid.get(tidKey);
      if (found) return found;
    }
    return null;
  }, [enableMerchantAutofill, mode, formState.mid, formState.tid, savedRecordIndex]);

  // Debounced MID / TID lookup against the extracted Merchant PDF catalog
  useEffect(() => {
    if (!open || !enableMerchantAutofill || isReadOnly || !activeLookupField) {
      return;
    }

    const queryValue = (formState[activeLookupField] ?? '').trim();
    if (queryValue.length < 2) {
      setCatalogSuggestions([]);
      setLookupLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLookupLoading(true);
      try {
        const res = await lookupMerchantCatalogClient({
          mid: activeLookupField === 'mid' ? queryValue : undefined,
          tid: activeLookupField === 'tid' ? queryValue : undefined,
          limit: 8,
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;
        setCatalogCount(res.catalogCount);
        setCatalogSuggestions(res.suggestions);

        if (res.exact) {
          const exactSig = `${normalizeId(res.exact.mid)}::${normalizeId(res.exact.tid)}`;
          if (exactSig !== lastExactAppliedRef.current) {
            applyMerchantMatch(res.exact, 'Merchant Information PDF', true);
          }
        }
      } catch (err) {
        if (!controller.signal.aborted && (err as { name?: string })?.name !== 'AbortError') {
          setCatalogSuggestions([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLookupLoading(false);
        }
      }
    }, 170);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, enableMerchantAutofill, isReadOnly, activeLookupField, formState.mid, formState.tid]);

  // Live concurrent-edit detection while drawer is open
  const remoteChangedWhileOpen = useMemo(() => {
    if (isReadOnly || mode !== 'edit' || !liveRecord) return null;
    if (liveRecord.version > openedVersion) return liveRecord;
    return null;
  }, [isReadOnly, mode, liveRecord, openedVersion]);

  const activeConflict = isReadOnly ? null : conflictRecord ?? remoteChangedWhileOpen;

  const changedRemoteFields = useMemo(() => {
    if (!activeConflict) return [];
    return columns
      .filter((col) => String(activeConflict[col.key] ?? '') !== (formState[col.key] ?? ''))
      .map((col) => col.label);
  }, [activeConflict, columns, formState]);

  const filteredPdfRows = useMemo(() => {
    if (!pdfSession) return [];
    const q = pdfFilterQuery.trim().toLowerCase();
    if (!q) return pdfSession.rows.slice(0, 30);
    return pdfSession.rows
      .filter(
        (r) =>
          r.mid.toLowerCase().includes(q) ||
          r.tid.toLowerCase().includes(q) ||
          r.location.toLowerCase().includes(q) ||
          r.serviceType.toLowerCase().includes(q) ||
          (r.outletName ?? '').toLowerCase().includes(q)
      )
      .slice(0, 30);
  }, [pdfSession, pdfFilterQuery]);

  if (!open) return null;

  const handleFieldChange = (fieldKey: string, nextValue: string) => {
    if (isReadOnly) return;
    setFormState((prev) => ({ ...prev, [fieldKey]: nextValue }));
    if (autoFilledFields.has(fieldKey)) {
      setAutoFilledFields((prev) => {
        const next = new Set(prev);
        next.delete(fieldKey);
        return next;
      });
    }
    if (enableMerchantAutofill && (fieldKey === 'mid' || fieldKey === 'tid')) {
      setActiveLookupField(fieldKey);
      lastExactAppliedRef.current = '';
    }
  };

  const handlePdfFileSelect = async (file: File | null) => {
    if (!file || isReadOnly) return;
    setPdfExtracting(true);
    setPdfError(null);
    try {
      const result = await extractMerchantPdfClient(file);
      if (result.totalExtracted === 0 || !result.firstMatch) {
        setPdfError(
          `No MID or TID merchant rows were detected inside "${result.fileName}". You can still enter fields manually.`
        );
        setPdfSession(null);
        return;
      }
      setPdfSession({
        fileName: result.fileName,
        pageCount: result.pageCount,
        totalExtracted: result.totalExtracted,
        rows: result.rows,
      });
      setPdfFilterQuery('');
      applyMerchantMatch(result.firstMatch, result.fileName, true);
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : 'Unable to extract data from PDF.');
    } finally {
      setPdfExtracting(false);
      if (pdfInputRef.current) {
        pdfInputRef.current.value = '';
      }
    }
  };

  const handleReloadLatest = () => {
    if (!activeConflict) return;
    const next: Record<string, string> = {};
    columns.forEach((col) => {
      next[col.key] = String(activeConflict[col.key] ?? '');
    });
    setFormState(next);
    setOpenedVersion(activeConflict.version);
    setConflictRecord(null);
    setErrorMsg(null);
  };

  const formatDrawerError = (err: unknown, fallback: string): string => {
    if (!(err instanceof Error) || !err.message) return fallback;
    if (err.message.startsWith('{')) {
      try {
        const parsed = JSON.parse(err.message) as { error?: string };
        if (typeof parsed.error === 'string' && parsed.error.trim()) {
          if (parsed.error.toLowerCase().includes('permission')) {
            return 'You do not have permission to modify this record.';
          }
          return parsed.error;
        }
      } catch {
        // Fall through to raw message
      }
    }
    return err.message;
  };

  const getChecklistPdfFields = () => ({
    terminalName: formState.terminalName ?? '',
    mid: formState.mid ?? '',
    serialNumber: formState.serialNumber ?? '',
    integrationMethod: formState.integrationMethod ?? '',
  });

  const handleDownloadChecklistDocx = async () => {
    setChecklistPdfBusy(true);
    setChecklistPdfError(null);
    try {
      await downloadTrainingChecklistDocx(getChecklistPdfFields());
    } catch (err) {
      setChecklistPdfError(
        err instanceof Error ? err.message : 'Unable to generate Training Checklist Word document.'
      );
    } finally {
      setChecklistPdfBusy(false);
    }
  };

  const handleDownloadChecklistPdf = async () => {
    setChecklistPdfBusy(true);
    setChecklistPdfError(null);
    try {
      await downloadTrainingChecklistPdf(getChecklistPdfFields());
    } catch (err) {
      setChecklistPdfError(
        err instanceof Error ? err.message : 'Unable to generate Training Checklist PDF.'
      );
    } finally {
      setChecklistPdfBusy(false);
    }
  };

  const handlePreviewChecklistPdf = async () => {
    setChecklistPdfBusy(true);
    setChecklistPdfError(null);
    try {
      const bytes = await generateTrainingChecklistPdfBytes(getChecklistPdfFields());
      const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' });
      const nextUrl = URL.createObjectURL(blob);
      setChecklistPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextUrl;
      });
    } catch (err) {
      setChecklistPdfError(
        err instanceof Error ? err.message : 'Unable to preview Training Checklist PDF.'
      );
    } finally {
      setChecklistPdfBusy(false);
    }
  };

  const closeChecklistPreview = () => {
    setChecklistPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  };

  const handleSubmit = async (forceVersion?: number, downloadDocxAfterSave = false) => {
    if (isReadOnly) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const result = await onSave(
        formState,
        mode === 'edit' ? (forceVersion ?? openedVersion) : undefined
      );
      if (result === false) {
        return;
      }
      if (downloadDocxAfterSave && canUseTrainingChecklist) {
        await downloadTrainingChecklistDocx(getChecklistPdfFields());
      }
      onClose();
    } catch (err) {
      if (err instanceof StaleRecordConflictError) {
        setConflictRecord(err.latestRecord as T);
      } else {
        setErrorMsg(formatDrawerError(err, 'Unable to save record.'));
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!record || !onDelete || role !== 'admin') return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      const result = await onDelete(record);
      if (result === false) {
        return;
      }
      onClose();
    } catch (err) {
      setErrorMsg(formatDrawerError(err, 'Unable to delete record.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-stretch justify-end bg-black/40 backdrop-blur-[2px] p-0 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${mode === 'create' ? 'Add' : isReadOnly ? 'Inspect' : 'Edit'} ${entityLabel}`}
        className="w-full max-w-2xl neu-modal-glass rounded-t-[28px] rounded-b-none sm:rounded-[32px] text-[var(--text)] max-h-[94dvh] sm:max-h-full h-[94dvh] sm:h-full flex flex-col overflow-hidden"
      >
        {/* Mobile Grab Handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
          <span className="w-10 h-1.5 rounded-full bg-[var(--line-strong)]" />
        </div>

        {/* Drawer Header */}
        <div className="px-4 sm:px-8 pt-3 pb-4 sm:py-5 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0 space-y-0.5">
            <div className="text-[11px] sm:text-xs font-mono font-medium text-[var(--brand)] truncate">
              {mode === 'create'
                ? `New ${entityLabel}`
                : isReadOnly
                  ? `${entityLabel} · Rev ${openedVersion} · View Only`
                  : `${entityLabel} · Rev ${openedVersion}`}
            </div>
            <h2 className="font-display text-lg sm:text-2xl font-extrabold tracking-tight truncate text-[var(--text)]">
              {mode === 'create'
                ? `Add ${entityLabel}`
                : formState.outletName ||
                  formState.serialNumber ||
                  formState.vendorCompany ||
                  formState.mid ||
                  entityLabel}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {mode === 'edit' && onTogglePin && (
              <button
                type="button"
                onClick={onTogglePin}
                aria-pressed={isPinned}
                aria-label={isPinned ? 'Unpin from review list' : 'Pin for quick review'}
                title={isPinned ? 'Pinned for quick review' : 'Pin for quick review'}
                className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  isPinned ? 'neu-btn-active' : 'neu-btn text-[var(--text-2)] hover:text-[var(--brand)]'
                }`}
              >
                <Pin className={`w-3.5 h-3.5 ${isPinned ? 'fill-current' : ''}`} aria-hidden="true" />
                <span>{isPinned ? 'Pinned' : 'Pin'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="neu-btn w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text)] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Drawer Tabs (Details / Audit History) inside Carved Well */}
        {mode === 'edit' && (
          <div className="px-4 sm:px-8 pb-3 shrink-0">
            <div className="neu-well rounded-2xl p-1.5 grid grid-cols-2 sm:inline-flex items-center gap-1.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setActiveTab('fields')}
                className={`min-h-[44px] sm:min-h-[40px] px-3 sm:px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap text-center ${
                  activeTab === 'fields'
                    ? 'neu-btn text-[var(--brand)]'
                    : 'rounded-xl text-[var(--text-3)] hover:text-[var(--text)] transition-colors'
                }`}
              >
                Record Fields
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`min-h-[44px] sm:min-h-[40px] px-3 sm:px-4 py-2 inline-flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  activeTab === 'history'
                    ? 'neu-btn text-[var(--brand)]'
                    : 'rounded-xl text-[var(--text-3)] hover:text-[var(--text)] transition-colors'
                }`}
              >
                <History className="w-3.5 h-3.5 shrink-0" />
                <span>History ({recordLogs.length})</span>
              </button>
            </div>
          </div>
        )}

        {/* Concurrent Edit Conflict Banner */}
        {activeConflict && activeTab === 'fields' && (
          <div className="mx-4 sm:mx-8 mt-2 p-4 sm:p-5 rounded-[20px] sm:rounded-[24px] neu-well-deep space-y-3 shrink-0">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[var(--wait)] shrink-0 mt-0.5" />
              <div className="space-y-1 text-sm min-w-0">
                <div className="font-bold text-[var(--text)]">
                  Updated by a teammate since you opened this record
                </div>
                <p className="text-xs text-[var(--text-3)] leading-relaxed break-words">
                  <span className="font-mono font-medium text-[var(--text)]">
                    {formatActorLabel(activeConflict.updatedByEmail)}
                  </span>{' '}
                  saved Rev {activeConflict.version} at {formatTimestamp(activeConflict.updatedAt)}.
                  {changedRemoteFields.length > 0 && (
                    <> Differing fields: {changedRemoteFields.slice(0, 6).join(', ')}.</>
                  )}
                </p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <button
                type="button"
                onClick={handleReloadLatest}
                className="neu-btn-primary min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reload Latest Values
              </button>
              <button
                type="button"
                onClick={() => void handleSubmit(activeConflict.version)}
                disabled={saving}
                className="neu-btn min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-[var(--accent)] cursor-pointer"
              >
                Overwrite With My Edits
              </button>
            </div>
          </div>
        )}

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-4 sm:py-5">
          {errorMsg && (
            <div
              role="alert"
              className="mb-4 p-4 rounded-2xl neu-well-deep text-xs font-medium text-[var(--accent)]"
            >
              {errorMsg}
            </div>
          )}

          {isReadOnly && activeTab === 'fields' && (
            <div className="mb-5 p-3.5 sm:p-4 rounded-2xl neu-well flex items-start gap-3 text-xs text-[var(--text-2)]">
              <span
                aria-hidden="true"
                className="neu-extruded-sm w-8 h-8 rounded-xl flex items-center justify-center text-[var(--brand)] shrink-0"
              >
                <Lock className="w-4 h-4" />
              </span>
              <p className="leading-relaxed">
                This saved record belongs to another user and is view-only for standard accounts.
                You can inspect fields, copy IDs, add new records, and update records you created.
              </p>
            </div>
          )}

          {/* POS UAT Training Checklist Word / PDF Auto-Fill Panel (Admin Only) */}
          {canUseTrainingChecklist && activeTab === 'fields' && (
            <div className="mb-5 p-4 rounded-[22px] neu-well space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="neu-extruded-sm w-9 h-9 rounded-xl flex items-center justify-center text-[var(--brand)] shrink-0"
                  >
                    <FileText className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[var(--text)]">
                      Training Checklist &amp; Acknowledgement Form
                    </div>
                    <p className="text-[11px] text-[var(--text-3)] leading-relaxed">
                      Auto-fills your ABA Bank form (Calibri standard font &amp; logo) as an
                      editable Word Document (.docx) or PDF.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={checklistPdfBusy}
                    onClick={() => void handlePreviewChecklistPdf()}
                    className="neu-btn min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap disabled:opacity-50"
                  >
                    {checklistPdfBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Eye className="w-3.5 h-3.5 text-[var(--brand)]" />
                    )}
                    <span>Preview</span>
                  </button>
                  <button
                    type="button"
                    disabled={checklistPdfBusy}
                    onClick={() => void handleDownloadChecklistPdf()}
                    className="neu-btn min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5 text-[var(--brand)]" />
                    <span>PDF</span>
                  </button>
                  <button
                    type="button"
                    disabled={checklistPdfBusy}
                    onClick={() => void handleDownloadChecklistDocx()}
                    className="neu-btn-primary min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap disabled:opacity-50"
                  >
                    {checklistPdfBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    <span>Download Word (.docx)</span>
                  </button>
                </div>
              </div>

              {/* Live Auto-Fill Mapping Preview */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-0.5">
                <div className="neu-well-deep rounded-xl px-3 py-2 min-w-0">
                  <div className="text-[10px] font-bold tracking-wide text-[var(--text-3)]">
                    Merchant Name
                  </div>
                  <div className="text-xs font-semibold text-[var(--text)] truncate mt-0.5">
                    {formState.terminalName?.trim() || '—'}
                  </div>
                </div>
                <div className="neu-well-deep rounded-xl px-3 py-2 min-w-0">
                  <div className="text-[10px] font-bold tracking-wide text-[var(--text-3)]">
                    Merchant ID
                  </div>
                  <div className="text-xs font-mono font-semibold tabular-nums text-[var(--text)] truncate mt-0.5">
                    {formState.mid?.trim() || '—'}
                  </div>
                </div>
                <div className="neu-well-deep rounded-xl px-3 py-2 min-w-0">
                  <div className="text-[10px] font-bold tracking-wide text-[var(--text-3)]">
                    ABA Wizar POS
                  </div>
                  <div className="text-xs font-mono font-semibold tabular-nums text-[var(--text)] truncate mt-0.5">
                    {formState.serialNumber?.trim() || '—'}
                  </div>
                </div>
                <div className="neu-well-deep rounded-xl px-3 py-2 min-w-0">
                  <div className="text-[10px] font-bold tracking-wide text-[var(--text-3)]">
                    Installer Comment
                  </div>
                  <div className="text-xs font-semibold text-[var(--text)] truncate mt-0.5">
                    {formState.integrationMethod?.trim() || '—'}
                  </div>
                </div>
              </div>

              {checklistPdfError && (
                <p
                  role="alert"
                  className="text-xs font-medium text-[var(--accent)] neu-well-deep rounded-xl px-3 py-2"
                >
                  {checklistPdfError}
                </p>
              )}
            </div>
          )}

          {/* Merchant PDF Auto-Fill & Extract Bar (Visible only to Admin KHUN VIRAKBOTH) */}
          {enableMerchantAutofill && canReviewMerchantPdf && !isReadOnly && activeTab === 'fields' && (
            <div className="mb-5 p-4 rounded-[22px] neu-well space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="neu-extruded-sm w-9 h-9 rounded-xl flex items-center justify-center text-[var(--brand)] shrink-0"
                  >
                    <Sparkles className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[var(--text)]">
                      Merchant PDF Auto-Fill (MID &amp; TID)
                    </div>
                    <p className="text-[11px] text-[var(--text-3)] leading-snug mt-0.5">
                      Type any MID or TID below to auto-fill from{' '}
                      <span className="font-mono font-semibold text-[var(--text-2)]">
                        {catalogCount > 0 ? `${catalogCount.toLocaleString()} indexed PDF entries` : 'Merchant PDF catalog'}
                      </span>
                      , or upload a Merchant PDF to extract directly.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <input
                    ref={pdfInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    className="hidden"
                    onChange={(e) => void handlePdfFileSelect(e.target.files?.[0] ?? null)}
                  />
                  <button
                    type="button"
                    disabled={pdfExtracting}
                    onClick={() => pdfInputRef.current?.click()}
                    className="neu-btn min-h-[42px] px-3.5 py-2 inline-flex items-center justify-center gap-2 text-xs font-semibold text-[var(--brand)] cursor-pointer whitespace-nowrap disabled:opacity-50 w-full sm:w-auto"
                  >
                    {pdfExtracting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    ) : (
                      <Upload className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{pdfExtracting ? 'Extracting PDF…' : 'Extract from PDF'}</span>
                  </button>
                </div>
              </div>

              {pdfError && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 rounded-xl neu-well-deep text-xs font-medium text-[var(--accent)]"
                >
                  {pdfError}
                </div>
              )}

              {autofillNotice && (
                <div className="px-3.5 py-2.5 rounded-xl neu-extruded-sm flex items-start justify-between gap-2.5 text-xs">
                  <div className="flex items-start gap-2 min-w-0">
                    {autofillNotice.tone === 'saved' ? (
                      <Database className="w-4 h-4 text-[var(--ok-text)] shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-[var(--brand)] shrink-0 mt-0.5" />
                    )}
                    <span className="text-[var(--text-2)] leading-snug">{autofillNotice.text}</span>
                  </div>
                  {mode === 'edit' && onStartNewRecord && (
                    <button
                      type="button"
                      onClick={() => onStartNewRecord()}
                      className="text-[11px] font-bold text-[var(--brand)] hover:underline shrink-0 cursor-pointer"
                    >
                      New Blank
                    </button>
                  )}
                </div>
              )}

              {/* Multi-Row Uploaded PDF Picker */}
              {pdfSession && pdfSession.rows.length > 1 && (
                <div className="pt-2 border-t border-[var(--line)] space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text)] min-w-0">
                      <FileText className="w-3.5 h-3.5 text-[var(--brand)] shrink-0" />
                      <span className="truncate">{pdfSession.fileName}</span>
                      <span className="text-[11px] font-mono text-[var(--text-3)] shrink-0">
                        ({pdfSession.totalExtracted.toLocaleString()} rows)
                      </span>
                    </div>
                    <div className="relative flex-1 sm:max-w-[230px]">
                      <Search className="w-3.5 h-3.5 text-[var(--text-3)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={pdfFilterQuery}
                        onChange={(e) => setPdfFilterQuery(e.target.value)}
                        placeholder="Filter extracted MID / TID..."
                        className="neu-input w-full pl-8 pr-3 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                  <div className="max-h-36 overflow-y-auto rounded-xl neu-well-deep divide-y divide-[var(--line)]">
                    {filteredPdfRows.length === 0 ? (
                      <div className="px-3 py-2.5 text-xs text-[var(--text-3)]">
                        No extracted rows match &ldquo;{pdfFilterQuery}&rdquo;.
                      </div>
                    ) : (
                      filteredPdfRows.map((row) => (
                        <button
                          key={`${row.mid}_${row.tid}`}
                          type="button"
                          onClick={() => applyMerchantMatch(row, pdfSession.fileName, true)}
                          className="w-full px-3 py-2 text-left hover:bg-[var(--surface)]/70 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                            <span className="font-mono font-bold text-[var(--text)]">{row.mid}</span>
                            <span className="font-mono text-[var(--brand)]">{row.tid}</span>
                            {row.location && (
                              <span className="text-[var(--text-2)]">{row.location}</span>
                            )}
                          </div>
                          {row.serviceType && (
                            <span className="text-[11px] font-semibold text-[var(--text-3)] shrink-0">
                              {row.serviceType}
                            </span>
                          )}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Matched Saved Database Record Prompt (while creating) */}
          {enableMerchantAutofill && !isReadOnly && activeTab === 'fields' && matchingSavedInCreate && onSwitchToExistingRecord && (
            <div className="mb-5 px-4 py-3 rounded-2xl neu-well-deep flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
              <div className="flex items-start gap-2 min-w-0">
                <Database className="w-4 h-4 text-[var(--ok-text)] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <span className="font-bold text-[var(--text)]">
                    Saved record already exists in database
                  </span>
                  <p className="text-[11px] text-[var(--text-3)] truncate">
                    {String((matchingSavedInCreate as unknown as Record<string, unknown>).outletName || 'Merchant')}
                    {' · '}MID {String((matchingSavedInCreate as unknown as Record<string, unknown>).mid || '—')}
                    {' · '}TID {String((matchingSavedInCreate as unknown as Record<string, unknown>).tid || '—')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  switchedFromCreateRef.current = true;
                  onSwitchToExistingRecord(matchingSavedInCreate);
                }}
                className="neu-btn-primary min-h-[38px] px-3.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                Load Saved Info
              </button>
            </div>
          )}

          {activeTab === 'fields' ? (
            <form
              id="record-drawer-form"
              onSubmit={(e) => {
                e.preventDefault();
                if (!isReadOnly) void handleSubmit();
              }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5"
            >
              {columns.filter((col) => !col.hideInForm).map((col) => {
                const listId =
                  !isReadOnly && (col.lookupKey || col.staticOptions)
                    ? `lookup_${col.lookupKey ?? 'static'}_${col.key}`
                    : undefined;
                const lookupItems = Array.from(
                  new Set([
                    ...(col.staticOptions ?? []),
                    ...(col.lookupKey ? lookups[col.lookupKey] ?? [] : []),
                  ])
                );
                const val = formState[col.key] ?? '';
                const isAutofilled = autoFilledFields.has(col.key);
                const isMerchantIdField =
                  enableMerchantAutofill && !isReadOnly && (col.key === 'mid' || col.key === 'tid');
                const showSuggestions =
                  isMerchantIdField &&
                  activeLookupField === col.key &&
                  (lookupLoading || catalogSuggestions.length > 0);

                return (
                  <div
                    key={col.key}
                    className={
                      col.multiline || col.staticOptions
                        ? 'sm:col-span-2 space-y-1.5 relative'
                        : 'space-y-1.5 relative'
                    }
                  >
                    <label
                      htmlFor={`field_${col.key}`}
                      className="flex items-center justify-between gap-2 text-xs font-bold text-[var(--text-2)] px-1"
                    >
                      <span className="truncate">{col.label}</span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        {isAutofilled && (
                          <span className="text-[10px] font-semibold text-[var(--brand)]">
                            Auto-filled
                          </span>
                        )}
                        {!isReadOnly && col.isStatus && (
                          <span className="text-[11px] font-normal text-[var(--text-3)]">
                            Optional
                          </span>
                        )}
                        {col.mono && !col.isDate && (
                          <span className="text-[11px] font-mono font-normal text-[var(--text-3)]">
                            {isMerchantIdField ? 'Auto-fill' : 'Text'}
                          </span>
                        )}
                      </span>
                    </label>

                    {col.key === 'month' ? (
                      <MonthPickerField
                        id={`field_${col.key}`}
                        value={val}
                        readOnly={isReadOnly}
                        onChange={(nextMonth) => handleFieldChange(col.key, nextMonth)}
                      />
                    ) : col.isDate ? (
                      <DatePickerField
                        id={`field_${col.key}`}
                        label={col.label}
                        value={val}
                        readOnly={isReadOnly}
                        onChange={(nextDate) => handleFieldChange(col.key, nextDate)}
                      />
                    ) : col.multiline ? (
                      <textarea
                        id={`field_${col.key}`}
                        rows={2}
                        maxLength={col.maxLength}
                        readOnly={isReadOnly}
                        value={val}
                        onChange={(e) => handleFieldChange(col.key, e.target.value)}
                        className={`neu-input w-full px-4 py-3 text-base sm:text-sm ${
                          isReadOnly ? 'opacity-85 cursor-default' : ''
                        }`}
                      />
                    ) : (
                      <>
                        <div className="relative">
                          <input
                            id={`field_${col.key}`}
                            type="text"
                            inputMode="text"
                            autoComplete="off"
                            list={listId}
                            maxLength={col.maxLength}
                            readOnly={isReadOnly}
                            value={val}
                            placeholder={
                              isReadOnly
                                ? ''
                                : col.key === 'mid' && enableMerchantAutofill
                                  ? 'Type MID to auto-fill TID & Location'
                                  : col.key === 'tid' && enableMerchantAutofill
                                    ? 'Type TID to auto-fill MID & Location'
                                    : col.staticOptions
                                      ? `Select or type ${col.label}`
                                      : col.isDate
                                        ? 'YYYY-MM-DD'
                                        : ''
                            }
                            onFocus={() => {
                              if (isMerchantIdField && val.trim().length >= 2) {
                                setActiveLookupField(col.key as 'mid' | 'tid');
                              }
                            }}
                            onBlur={() => {
                              if (isMerchantIdField) {
                                window.setTimeout(() => {
                                  setActiveLookupField((curr) => (curr === col.key ? null : curr));
                                }, 180);
                              }
                            }}
                            onChange={(e) => handleFieldChange(col.key, e.target.value)}
                            className={`neu-input w-full min-h-[46px] px-4 py-2.5 text-base sm:text-sm ${
                              isReadOnly ? 'opacity-85 cursor-default' : ''
                            } ${col.mono ? 'font-mono sm:text-xs tabular-nums' : ''}`}
                          />

                          {/* Live MID / TID Auto-Fill Suggestions Dropdown */}
                          {showSuggestions && (
                            <div
                              role="listbox"
                              aria-label={`${col.label} suggestions`}
                              className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 rounded-2xl neu-modal-glass overflow-hidden shadow-xl max-h-56 overflow-y-auto"
                            >
                              {lookupLoading && catalogSuggestions.length === 0 ? (
                                <div className="px-3.5 py-3 text-xs text-[var(--text-3)] flex items-center gap-2">
                                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--brand)]" />
                                  Searching Merchant PDF catalog…
                                </div>
                              ) : (
                                catalogSuggestions.map((item) => {
                                  const isSaved =
                                    savedRecordIndex.byMid.has(normalizeId(item.mid)) ||
                                    savedRecordIndex.byTid.has(normalizeId(item.tid));
                                  return (
                                    <button
                                      key={`${item.mid}_${item.tid}`}
                                      type="button"
                                      onMouseDown={(e) => {
                                        e.preventDefault();
                                        applyMerchantMatch(item, 'Merchant Information PDF', true);
                                      }}
                                      className="w-full px-3.5 py-2.5 text-left hover:bg-[var(--surface-alt)] transition-colors border-b border-[var(--line)] last:border-b-0 cursor-pointer flex items-center justify-between gap-2"
                                    >
                                      <div className="min-w-0 space-y-0.5">
                                        <div className="flex items-center gap-2 text-xs font-mono">
                                          <span className="font-bold text-[var(--text)]">
                                            {item.mid}
                                          </span>
                                          <span className="text-[var(--brand)] font-semibold">
                                            {item.tid}
                                          </span>
                                        </div>
                                        <div className="text-[11px] text-[var(--text-3)] truncate">
                                          {item.location || 'No location'}
                                          {item.serviceType ? ` · ${item.serviceType}` : ''}
                                        </div>
                                      </div>
                                      {isSaved && (
                                        <span className="text-[10px] font-bold text-[var(--ok-text)] shrink-0">
                                          Saved
                                        </span>
                                      )}
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          )}
                        </div>

                        {/* Quick-select buttons for SERVICE TYPE (Serial Port - USB, Bluetooth, IP - Wireless) */}
                        {col.staticOptions && !isReadOnly && (
                          <div className="flex flex-wrap items-center gap-2 pt-1.5">
                            {col.staticOptions.map((option) => {
                              const selected = val.trim().toLowerCase() === option.toLowerCase();
                              return (
                                <button
                                  key={option}
                                  type="button"
                                  aria-pressed={selected}
                                  onClick={() =>
                                    handleFieldChange(col.key, selected ? '' : option)
                                  }
                                  className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                                    selected
                                      ? 'neu-btn-active text-[var(--brand)]'
                                      : 'neu-btn text-[var(--text-2)] hover:text-[var(--text)]'
                                  }`}
                                >
                                  {option}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {listId && lookupItems.length > 0 && (
                          <datalist id={listId}>
                            {lookupItems.map((item) => (
                              <option key={item} value={item} />
                            ))}
                          </datalist>
                        )}
                      </>
                    )}
                  </div>
                );
              })}

              {mode === 'edit' && record && (
                <div className="sm:col-span-2 mt-2 p-4 rounded-2xl neu-well flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs text-[var(--text-3)]">
                  <span className="break-all sm:break-normal">
                    Created by{' '}
                    <span className="font-mono text-[var(--text)]">
                      {formatActorLabel(record.createdByEmail)}
                    </span>{' '}
                    · {formatTimestamp(record.createdAt)}
                  </span>
                  <span className="break-all sm:break-normal">
                    Last edit by{' '}
                    <span className="font-mono text-[var(--text)]">
                      {formatActorLabel(record.updatedByEmail)}
                    </span>{' '}
                    · {formatTimestamp(record.updatedAt)}
                  </span>
                </div>
              )}
            </form>
          ) : (
            <div className="space-y-3">
              {recordLogs.length === 0 ? (
                <div className="neu-well rounded-2xl p-6 text-sm text-[var(--text-3)]">
                  No audit entries recorded for this item yet.
                </div>
              ) : (
                <div className="neu-well rounded-[20px] sm:rounded-[24px] px-4 sm:px-5 py-2 divide-y divide-[var(--line)]">
                  {recordLogs.map((log) => (
                    <div key={log.id} className="py-3.5 space-y-1">
                      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-4">
                        <span className="text-sm font-semibold text-[var(--text)] break-words">
                          {log.summary}
                        </span>
                        <span className="font-mono text-[11px] sm:text-xs tabular-nums text-[var(--text-3)] shrink-0">
                          {formatTimestamp(log.createdAt)}
                        </span>
                      </div>
                      <div className="text-xs text-[var(--text-3)] flex flex-wrap gap-x-2">
                        <span className="font-mono break-all sm:break-normal">
                          {formatActorLabel(log.actorEmail)}
                        </span>
                        {log.changedFields.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Changed: {log.changedFields.join(', ')}</span>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Drawer Footer (Zero-Overflow Stacked Mobile Layout + Safe Area) */}
        <div className="px-4 sm:px-8 py-4 sm:py-5 pb-[max(1rem,env(safe-area-inset-bottom))] flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 shrink-0 border-t border-[var(--line)]">
          <div className="w-full sm:w-auto">
            {mode === 'edit' && role === 'admin' && onDelete && (
              confirmDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => void handleDelete()}
                    className="neu-btn-danger flex-1 sm:flex-none min-h-[44px] px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    {deleting ? 'Deleting…' : 'Confirm Delete'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="neu-btn min-h-[44px] px-4 py-2 text-xs font-semibold text-[var(--text-2)] cursor-pointer whitespace-nowrap"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="neu-btn w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-[var(--accent)] cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Record
                </button>
              )
            )}
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className={`neu-btn min-h-[46px] px-4 sm:px-5 py-2 text-sm font-semibold text-[var(--text-2)] hover:text-[var(--text)] cursor-pointer whitespace-nowrap ${
                isReadOnly || activeTab !== 'fields' ? 'w-full sm:w-auto' : ''
              }`}
            >
              {isReadOnly ? 'Close' : 'Cancel'}
            </button>
            {activeTab === 'fields' && !isReadOnly && (
              <>
                {canUseTrainingChecklist && (
                  <button
                    type="button"
                    disabled={saving || checklistPdfBusy || Boolean(activeConflict)}
                    onClick={() => void handleSubmit(undefined, true)}
                    className="neu-btn min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-4 h-4 text-[var(--brand)] shrink-0" />
                    <span>{saving ? 'Saving…' : 'Save & Word'}</span>
                  </button>
                )}
                <button
                  type="submit"
                  form="record-drawer-form"
                  disabled={saving || Boolean(activeConflict)}
                  className="neu-btn-primary flex-1 sm:flex-none min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <Save className="w-4 h-4 shrink-0" />
                  {saving ? 'Saving…' : mode === 'create' ? 'Save Record' : 'Update Record'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* In-App Training Checklist PDF Preview Modal */}
      {checklistPreviewUrl && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-6 bg-black/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Training Checklist Form Preview"
          onClick={closeChecklistPreview}
        >
          <div
            className="w-full max-w-4xl h-[90dvh] neu-modal-glass rounded-[24px] sm:rounded-[32px] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3 border-b border-[var(--line)] shrink-0">
              <div className="min-w-0">
                <div className="text-[11px] font-mono font-semibold text-[var(--brand)]">
                  Auto-Filled Form Preview
                </div>
                <div className="font-display text-sm sm:text-base font-bold text-[var(--text)] truncate">
                  {buildTrainingChecklistFileName(getChecklistPdfFields())}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleDownloadChecklistDocx()}
                  className="neu-btn-primary min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Word (.docx)</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDownloadChecklistPdf()}
                  className="neu-btn min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-[var(--brand)]" />
                  <span>PDF</span>
                </button>
                <button
                  type="button"
                  onClick={closeChecklistPreview}
                  aria-label="Close form preview"
                  className="neu-btn w-10 h-10 inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-white">
              <iframe
                src={checklistPreviewUrl}
                title="Auto-Filled Training Checklist PDF"
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
