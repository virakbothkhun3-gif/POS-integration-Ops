import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Pin,
  Table2,
} from 'lucide-react';
import { useTween } from './NowPlaying';
import type { IntegrationRecord, PosUatRecord } from '../types/pos';

/* Adapted directly from Bencho's single-number morph geometry:
   one quart-out tween (0 -> 1) drives height, concentric corner radius
   (outer = inner + PAD), hinge square size, transport row position,
   and late-phase reveal (0.6..1.0) so nothing gets out of step. */
const BASE = 460;
const FLAT = (t: number) => t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const stillness = () =>
  typeof window !== 'undefined' &&
  !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const MAX_W = 320;
const MIN_W = 248;
const SHUT = 92;
const PAD = 12;
const ART = { s: [48, 68] } as const;
const CORNER = 14;
const RAIL_GAP = 20;
const CLOCK_GAP = 8;
const OPS_GAP = 14;
const RAIL_H = 3;
const CLOCK_H = 12;
const LEAD = 44;
const LIKE = 36;

const RAIL_Y = PAD + ART.s[1] + RAIL_GAP;
const OPS_Y = RAIL_Y + RAIL_H + CLOCK_GAP + CLOCK_H + OPS_GAP + LEAD / 2;
const OPEN = Math.round(OPS_Y + LEAD / 2 + PAD);
const SHUT_ROW = 30 + 6 + 36 + 6 + 30;

export type FocusItem =
  | { kind: 'integration'; record: IntegrationRecord }
  | { kind: 'pos_uat'; record: PosUatRecord };

interface OpsFocusMorphProps {
  integrations: IntegrationRecord[];
  posUat: PosUatRecord[];
  pinnedIntegrationIds?: Set<string>;
  pinnedPosUatIds?: Set<string>;
  onTogglePin?: (type: 'integration' | 'pos_uat', id: string, label?: string) => void;
  onInspectIntegration: (record: IntegrationRecord) => void;
  onInspectPosUat: (record: PosUatRecord) => void;
  onAddIntegration: () => void;
}

export function OpsFocusMorph({
  integrations,
  posUat,
  pinnedIntegrationIds,
  pinnedPosUatIds,
  onTogglePin,
  onInspectIntegration,
  onInspectPosUat,
  onAddIntegration,
}: OpsFocusMorphProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const skin = useRef<HTMLDivElement | null>(null);
  const [boxWidth, setBoxWidth] = useState(MAX_W);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [localPinnedIds, setLocalPinnedIds] = useState<string[]>([]);
  const still = stillness();

  // Adapt morph width smoothly to narrow smartphone containers (never overflows 360px screens)
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const sync = () => {
      const measured = Math.floor(el.getBoundingClientRect().width);
      if (measured > 0) {
        setBoxWidth(clamp(measured, MIN_W, MAX_W));
      }
    };
    sync();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(sync);
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, []);

  // Prioritize active/pending or recently updated records across both sheets
  const queue = useMemo<FocusItem[]>(() => {
    const items: { item: FocusItem; score: number; updatedMs: number }[] = [];
    integrations.forEach((r) => {
      const lower = r.status.trim().toLowerCase();
      const score = lower.includes('pending') ? 2 : 1;
      items.push({
        item: { kind: 'integration', record: r },
        score,
        updatedMs: r.updatedAt?.toMillis() ?? 0,
      });
    });
    posUat.forEach((r) => {
      const lower = r.posTestStatus.trim().toLowerCase();
      const score = lower.includes('pending') ? 2 : 1;
      items.push({
        item: { kind: 'pos_uat', record: r },
        score,
        updatedMs: r.updatedAt?.toMillis() ?? 0,
      });
    });

    items.sort((a, b) => b.score - a.score || b.updatedMs - a.updatedMs);
    return items.slice(0, 20).map((entry) => entry.item);
  }, [integrations, posUat]);

  const safeIndex = queue.length > 0 ? index % queue.length : 0;
  const active = queue[safeIndex] ?? null;

  // LIVE progress ratio across all Integration + POS UAT records
  const progress = useMemo(() => {
    const total = integrations.length + posUat.length;
    if (total === 0) return { live: 0, total: 0, pct: 0 };
    const liveInt = integrations.filter((r) => r.status.trim().toLowerCase() === 'live').length;
    const liveUat = posUat.filter((r) => r.posTestStatus.trim().toLowerCase() === 'live').length;
    const live = liveInt + liveUat;
    return { live, total, pct: Math.round((live / total) * 100) };
  }, [integrations, posUat]);

  const p = useTween(open ? 1 : 0, BASE, still);
  const u = useTween(open ? 1 : 0, BASE, still, FLAT);
  const swell = Math.sin(Math.PI * clamp(u, 0, 1) ** 1.5);
  const zoom = open ? 1 : 1 - 0.035 * swell;

  const W = boxWidth;
  const artR = [(CORNER * ART.s[0]) / ART.s[1], CORNER] as const;
  const boxR = [artR[0] + PAD, artR[1] + PAD] as const;
  const h = mix(SHUT, OPEN, p);
  const artS = mix(ART.s[0], ART.s[1], p);
  const side = mix(30, 38, p);
  const lead = mix(36, LEAD, p);
  const gap = mix(6, 14, p);
  const opsX = mix(W - PAD - SHUT_ROW / 2, W / 2, p);
  const opsY = mix(PAD + ART.s[0] / 2, OPS_Y, p);
  const late = clamp((p - 0.6) / 0.4, 0, 1);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!e.isTrusted) return;
      const el = skin.current;
      if (el && !el.contains(e.target as Node)) setOpen(false);
    };
    const id = window.setTimeout(() => document.addEventListener('pointerdown', away), 0);
    return () => {
      window.clearTimeout(id);
      document.removeEventListener('pointerdown', away);
    };
  }, [open]);

  const activeId = active ? `${active.kind}:${active.record.id}` : '';
  const isPinned = active
    ? active.kind === 'integration'
      ? pinnedIntegrationIds
        ? pinnedIntegrationIds.has(active.record.id)
        : localPinnedIds.includes(activeId)
      : pinnedPosUatIds
        ? pinnedPosUatIds.has(active.record.id)
        : localPinnedIds.includes(activeId)
    : false;

  const title = active
    ? active.kind === 'integration'
      ? active.record.outletName || active.record.mid || 'Untitled Outlet'
      : active.record.terminalName || active.record.serialNumber || 'UAT Terminal'
    : 'No Active Records';

  const subtitle = active
    ? active.kind === 'integration'
      ? [
          active.record.mid ? `MID ${active.record.mid}` : 'Integration',
          active.record.status.trim(),
        ]
          .filter(Boolean)
          .join(' · ')
      : [
          active.record.serialNumber ? `SN ${active.record.serialNumber}` : 'POS UAT',
          active.record.posTestStatus.trim(),
        ]
          .filter(Boolean)
          .join(' · ')
    : 'Import workbook or log first entry';

  const secondaryMeta = active
    ? active.kind === 'integration'
      ? active.record.systemCompany || 'Integration Queue'
      : active.record.systemName || 'POS UAT Queue'
    : '0 records';

  const handleOpenActive = () => {
    if (!active) {
      onAddIntegration();
      return;
    }
    if (active.kind === 'integration') onInspectIntegration(active.record);
    else onInspectPosUat(active.record);
  };

  const handleTogglePin = () => {
    if (!active) return;
    if (onTogglePin) {
      onTogglePin(active.kind, active.record.id, title);
      return;
    }
    setLocalPinnedIds((prev) =>
      prev.includes(activeId) ? prev.filter((id) => id !== activeId) : [...prev, activeId]
    );
  };

  const stepQueue = (delta: number) => {
    if (queue.length === 0) return;
    setIndex((prev) => (prev + delta + queue.length) % queue.length);
  };

  return (
    <div ref={hostRef} className="w-full max-w-[320px]">
      <div className="snd" data-stroke="on" style={{ width: W, height: h }}>
        <div
          className="snd-box"
          ref={skin}
          data-open={open || undefined}
          style={{
            width: W,
            height: h,
            borderRadius: mix(boxR[0], boxR[1], p),
            scale: zoom,
          }}
        >
          {/* Concentric hinge square (carved deep inset well with sheet icon) */}
          <span
            className="snd-art flex items-center justify-center"
            aria-hidden="true"
            style={{
              left: PAD,
              top: PAD,
              width: artS,
              height: artS,
              borderRadius: mix(artR[0], artR[1], p),
              color: 'var(--brand)',
            }}
          >
            {active?.kind === 'pos_uat' ? (
              <Cpu size={mix(18, 24, p)} strokeWidth={2} />
            ) : (
              <Table2 size={mix(18, 24, p)} strokeWidth={2} />
            )}
          </span>

          {/* Title & subtitle block aligned to hinge height */}
          <span
            className="snd-say"
            style={{
              left: mix(PAD + ART.s[0] + 12, PAD + ART.s[1] + 12, p),
              top: PAD,
              height: artS,
              width: Math.max(
                72,
                mix(
                  W - PAD - SHUT_ROW - 8 - (PAD + ART.s[0] + 12),
                  W - PAD - (PAD + ART.s[1] + 12) - (LIKE + 10),
                  p
                )
              ),
            }}
          >
            <span className="snd-title" style={{ fontSize: mix(13.5, 16, p) }}>
              {title}
            </span>
            <span className="snd-by font-mono" style={{ fontSize: mix(11, 12, p) }}>
              {subtitle}
            </span>
          </span>

          {/* LIVE progress rail inset by PAD */}
          <span
            className="snd-bar"
            style={{
              top: mix(SHUT - PAD - RAIL_H, RAIL_Y, p),
              left: PAD,
              width: W - PAD * 2,
            }}
          >
            <span className="snd-rail">
              <span
                className="snd-run"
                style={{
                  width: `${progress.total > 0 ? Math.max(progress.pct, 4) : 0}%`,
                  background: 'var(--ok)',
                }}
              />
            </span>
            <span className="snd-clock" style={{ opacity: late }}>
              <span>
                {progress.live}/{progress.total} LIVE ({progress.pct}%)
              </span>
              <span className="truncate max-w-[115px]">{secondaryMeta}</span>
            </span>
          </span>

          {/* Morph toggle hit area */}
          <button
            type="button"
            className="snd-tap"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? 'Collapse operations focus card' : 'Expand operations focus card'}
            style={{
              left: mix(0, PAD, p),
              top: mix(0, PAD, p),
              width: mix(W, W - PAD * 2, p),
              height: mix(SHUT, ART.s[1], p),
              borderRadius: mix(boxR[0], artR[1], p),
            }}
          />

          {/* Pin toggle in top-right (late phase reveal, synced with sidebar shortlist) */}
          <button
            type="button"
            className="snd-like"
            data-on={isPinned || undefined}
            onClick={handleTogglePin}
            aria-label={isPinned ? 'Unpin record' : 'Pin record for review'}
            aria-pressed={isPinned}
            tabIndex={open ? 0 : -1}
            style={{
              left: W - PAD - LIKE - 2,
              top: PAD,
              width: LIKE,
              height: LIKE,
              opacity: late,
              pointerEvents: late > 0.9 ? 'auto' : 'none',
            }}
          >
            <Pin size={18} strokeWidth={2} fill={isPinned ? 'currentColor' : 'none'} />
          </button>

          {/* Transport row: Prev / Open Drawer / Next */}
          <span className="snd-ops" style={{ left: opsX, top: opsY, gap }}>
            <button
              type="button"
              className="snd-op"
              style={{ width: side, height: side }}
              onClick={() => stepQueue(-1)}
              disabled={queue.length <= 1}
              aria-label="Previous focus record"
            >
              <ChevronLeft size={mix(16, 18, p)} strokeWidth={2} />
            </button>

            <button
              type="button"
              className="snd-op"
              data-lead
              style={{ width: lead, height: lead }}
              onClick={handleOpenActive}
              aria-label={active ? 'Open record details' : 'Add first integration'}
            >
              <ArrowUpRight size={mix(16, 20, p)} strokeWidth={2} />
            </button>

            <button
              type="button"
              className="snd-op"
              style={{ width: side, height: side }}
              onClick={() => stepQueue(1)}
              disabled={queue.length <= 1}
              aria-label="Next focus record"
            >
              <ChevronRight size={mix(16, 18, p)} strokeWidth={2} />
            </button>
          </span>
        </div>
      </div>
    </div>
  );
}
