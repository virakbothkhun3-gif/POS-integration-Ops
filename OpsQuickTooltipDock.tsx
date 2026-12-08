/*
 * From Uiverse.io by Zameerahmad01 - https://uiverse.io/Zameerahmad01/fast-chipmunk-67
 * MIT License, Copyright (c) wilsondesouza (Wilson Souza), Zameerahmad01 (Zameer Amad)
 */
import { Cpu, Crown, Download, FilePlus2 } from 'lucide-react';

interface OpsQuickTooltipDockProps {
  onAddIntegration: () => void;
  onAddPosUat: () => void;
  onOpenMerchantVip: () => void;
  onExportWorkbook: () => void;
}

export function OpsQuickTooltipDock({
  onAddIntegration,
  onAddPosUat,
  onOpenMerchantVip,
  onExportWorkbook,
}: OpsQuickTooltipDockProps) {
  return (
    <aside
      aria-label="Quick POS operations actions"
      className="fixed right-3 sm:right-5 bottom-24 lg:bottom-8 z-30 hidden sm:block"
    >
      <ul className="uiverse-ops-dock">
        <li className="uiverse-ops-dock__item">
          <button
            type="button"
            data-ops-action="integration"
            aria-label="Add Integration Record"
            onClick={onAddIntegration}
            className="uiverse-ops-dock__trigger"
          >
            <div className="uiverse-ops-dock__filled" aria-hidden="true" />
            <FilePlus2 strokeWidth={2} aria-hidden="true" />
          </button>
          <div className="uiverse-ops-dock__tooltip" role="tooltip">
            Add Integration
          </div>
        </li>

        <li className="uiverse-ops-dock__item">
          <button
            type="button"
            data-ops-action="pos_uat"
            aria-label="Add POS UAT Record"
            onClick={onAddPosUat}
            className="uiverse-ops-dock__trigger"
          >
            <div className="uiverse-ops-dock__filled" aria-hidden="true" />
            <Cpu strokeWidth={2} aria-hidden="true" />
          </button>
          <div className="uiverse-ops-dock__tooltip" role="tooltip">
            Add POS UAT
          </div>
        </li>

        <li className="uiverse-ops-dock__item">
          <button
            type="button"
            data-ops-action="vip"
            aria-label="Open Merchant VIP"
            onClick={onOpenMerchantVip}
            className="uiverse-ops-dock__trigger"
          >
            <div className="uiverse-ops-dock__filled" aria-hidden="true" />
            <Crown strokeWidth={2} aria-hidden="true" />
          </button>
          <div className="uiverse-ops-dock__tooltip" role="tooltip">
            Merchant VIP
          </div>
        </li>

        <li className="uiverse-ops-dock__item">
          <button
            type="button"
            data-ops-action="export"
            aria-label="Export Excel Workbook"
            onClick={onExportWorkbook}
            className="uiverse-ops-dock__trigger"
          >
            <div className="uiverse-ops-dock__filled" aria-hidden="true" />
            <Download strokeWidth={2} aria-hidden="true" />
          </button>
          <div className="uiverse-ops-dock__tooltip" role="tooltip">
            Export Excel
          </div>
        </li>
      </ul>
    </aside>
  );
}
