import { useState } from 'react';
import { AlertTriangle, ShieldCheck, Trash2, X } from 'lucide-react';
import { clearAllWorkspaceData, type ClearWorkspaceSummary } from '../services/posRepository';

interface ClearDataModalProps {
  open: boolean;
  integrationsCount: number;
  posUatCount: number;
  vendorsCount: number;
  lookupsCount: number;
  auditLogsCount: number;
  onClose: () => void;
  onCleared: (summary: ClearWorkspaceSummary) => void;
}

export function ClearDataModal({
  open,
  integrationsCount,
  posUatCount,
  vendorsCount,
  lookupsCount,
  auditLogsCount,
  onClose,
  onCleared,
}: ClearDataModalProps) {
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const totalRecords = integrationsCount + posUatCount + vendorsCount;

  const handleConfirmClear = async () => {
    setClearing(true);
    setError(null);
    try {
      const summary = await clearAllWorkspaceData();
      onCleared(summary);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to clear workspace data. Please try again.'
      );
    } finally {
      setClearing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/40 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="clear-data-title"
    >
      <div className="neu-modal-glass rounded-t-[28px] rounded-b-none sm:rounded-[32px] w-full max-w-lg max-h-[92dvh] overflow-y-auto p-5 sm:p-8 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-5 sm:space-y-6 relative">
        {/* Mobile Grab Handle */}
        <div className="sm:hidden flex justify-center -mt-1 pb-0.5" aria-hidden="true">
          <span className="w-10 h-1.5 rounded-full bg-[var(--line-strong)]" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5 min-w-0">
            <span
              aria-hidden="true"
              className="neu-well-deep w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center text-[var(--accent)] shrink-0"
            >
              <AlertTriangle className="w-5 h-5" />
            </span>
            <div className="space-y-1 min-w-0">
              <p className="text-[11px] font-bold tracking-wide text-[var(--accent)]">
                Admin Workspace Reset
              </p>
              <h2
                id="clear-data-title"
                className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--text)]"
              >
                Clear All Imported Data
              </h2>
            </div>
          </div>

          <button
            type="button"
            disabled={clearing}
            onClick={onClose}
            aria-label="Close modal"
            className="neu-btn w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text)] disabled:opacity-50 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-[var(--text-3)] leading-relaxed">
          This permanently removes all imported records and activity history from the workspace so
          the tracker starts completely blank.
        </p>

        {/* Breakdown of what will be cleared */}
        <div className="neu-well rounded-[20px] sm:rounded-[24px] p-4 sm:p-5 space-y-3">
          <div className="text-[11px] font-bold tracking-wide text-[var(--text-3)]">
            Data to be cleared
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 text-xs">
            <div className="neu-extruded-sm rounded-2xl px-3.5 py-3 flex items-center justify-between gap-2">
              <span className="font-semibold text-[var(--text-2)] truncate">Integration</span>
              <span className="font-mono font-bold tabular-nums text-[var(--text)]">
                {integrationsCount}
              </span>
            </div>
            <div className="neu-extruded-sm rounded-2xl px-3.5 py-3 flex items-center justify-between gap-2">
              <span className="font-semibold text-[var(--text-2)] truncate">POS UAT</span>
              <span className="font-mono font-bold tabular-nums text-[var(--text)]">
                {posUatCount}
              </span>
            </div>
            <div className="neu-extruded-sm rounded-2xl px-3.5 py-3 flex items-center justify-between gap-2">
              <span className="font-semibold text-[var(--text-2)] truncate">Vendors</span>
              <span className="font-mono font-bold tabular-nums text-[var(--text)]">
                {vendorsCount}
              </span>
            </div>
            <div className="neu-extruded-sm rounded-2xl px-3.5 py-3 flex items-center justify-between gap-2">
              <span className="font-semibold text-[var(--text-2)] truncate">Logs &amp; Lists</span>
              <span className="font-mono font-bold tabular-nums text-[var(--text)]">
                {auditLogsCount + lookupsCount}
              </span>
            </div>
          </div>
        </div>

        {/* Access preservation notice */}
        <div className="neu-well-deep rounded-2xl px-4 py-3.5 flex items-center gap-3 text-xs text-[var(--text-2)]">
          <ShieldCheck className="w-4 h-4 text-[var(--ok-text)] shrink-0" aria-hidden="true" />
          <span>
            <strong className="text-[var(--text)]">Team Access Preserved:</strong> Admin access and
            invited accounts will remain untouched.
          </span>
        </div>

        {error && (
          <div
            role="alert"
            className="neu-well-deep rounded-2xl px-4 py-3.5 text-xs font-semibold text-[var(--accent)]"
          >
            {error}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3 pt-1">
          <button
            type="button"
            disabled={clearing}
            onClick={onClose}
            className="neu-btn min-h-[46px] px-5 py-2.5 text-sm font-semibold text-[var(--text-2)] hover:text-[var(--text)] disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={clearing}
            onClick={() => void handleConfirmClear()}
            className="neu-btn-danger min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span>
              {clearing
                ? 'Clearing Workspace…'
                : totalRecords > 0
                  ? `Clear All Data (${totalRecords})`
                  : 'Clear Remaining Logs & Lookups'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
