import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  MapPin,
  Pin,
  Plus,
  Search,
  Send,
  Table2,
  Upload,
  X,
} from 'lucide-react';
import type { IntegrationFields, IntegrationRecord } from '../types/pos';

const BROWN_COFFEE_LOGO = '/assets/aistudio/images_1401a069.jpeg';
const AEON_MALL_LOGO = '/assets/aistudio/AEON_MALL_corporate_logo_fde3c1d8.png';
const STARBUCKS_LOGO = '/assets/aistudio/Starbucks_Corporation_Logo_2011.svg_4099ec40.webp';
const LUCKY_SUPERMARKET_LOGO = '/assets/aistudio/lucky_17c7faae.jpeg';
const TOTAL_ENERGIES_LOGO = '/assets/aistudio/images_f835ba87.jpeg';

export type VipBrandId =
  | 'brown'
  | 'aeon_mall'
  | 'starbucks'
  | 'lucky_supermarket'
  | 'total_energies';

export function isAbaPosTerminal(rec: IntegrationRecord): boolean {
  const haystack = [
    rec.posType,
    rec.serviceType,
    rec.merchantType,
    rec.systemCompany,
    rec.remark,
    rec.accountName,
  ]
    .join(' ')
    .toLowerCase();

  const hasAba =
    /\baba\b/.test(haystack) ||
    haystack.includes('abapos') ||
    haystack.includes('aba pos') ||
    haystack.includes('aba terminal');

  const hasPosContext =
    rec.posType.trim().length > 0 ||
    haystack.includes('pos') ||
    haystack.includes('terminal');

  return hasAba && hasPosContext;
}

export function isBrownMerchant(rec: IntegrationRecord): boolean {
  const haystack = [
    rec.outletName,
    rec.accountName,
    rec.merchantType,
    rec.remark,
    rec.systemCompany,
    rec.posType,
    rec.location,
  ].join(' ');

  return /\bbrown\b/i.test(haystack) || /brown\s*coffee/i.test(haystack);
}

export function isAeonMallMerchant(rec: IntegrationRecord): boolean {
  const haystack = [
    rec.outletName,
    rec.accountName,
    rec.merchantType,
    rec.location,
    rec.address,
    rec.remark,
    rec.systemCompany,
  ].join(' ');

  return /\baeon\b/i.test(haystack) || /aeon\s*mall/i.test(haystack);
}

export function isStarbucksMerchant(rec: IntegrationRecord): boolean {
  const haystack = [
    rec.outletName,
    rec.accountName,
    rec.merchantType,
    rec.location,
    rec.address,
    rec.remark,
    rec.systemCompany,
  ].join(' ');

  return /\bstarbucks\b/i.test(haystack) || /starbucks\s*coffee/i.test(haystack);
}

export function isLuckySupermarketMerchant(rec: IntegrationRecord): boolean {
  const haystack = [
    rec.outletName,
    rec.accountName,
    rec.merchantType,
    rec.location,
    rec.address,
    rec.remark,
    rec.systemCompany,
  ].join(' ');

  return /\blucky\b/i.test(haystack) || /lucky\s*(supermarket|express|market)/i.test(haystack);
}

export function isTotalEnergiesMerchant(rec: IntegrationRecord): boolean {
  const brandFields = [
    rec.outletName,
    rec.accountName,
    rec.merchantType,
    rec.systemCompany,
  ].join(' ');

  const allFields = [brandFields, rec.location, rec.address, rec.remark].join(' ');

  return (
    /total\s*energies/i.test(allFields) ||
    /\btotal\s*(station|cambodia|cambodge|bonjour|mart|fuel|gas|oil|service|express|cafe|coffee)/i.test(
      allFields
    ) ||
    /\btotal\b/i.test(brandFields)
  );
}

export function countVipDirectoryOutlets(integrations: IntegrationRecord[]): number {
  return integrations.filter(
    (rec) =>
      (isBrownMerchant(rec) && isAbaPosTerminal(rec)) ||
      isAeonMallMerchant(rec) ||
      isStarbucksMerchant(rec) ||
      isLuckySupermarketMerchant(rec) ||
      isTotalEnergiesMerchant(rec)
  ).length;
}

function getStatusTextClass(status: string): string {
  const lower = status.trim().toLowerCase();
  if (!lower) return 'text-[#6E6258] dark:text-[#A3988D]';
  if (lower.includes('live') || lower.includes('done') || lower.includes('complete')) {
    return 'text-[#157A54] dark:text-[#4ADE80]';
  }
  if (lower.includes('pending') || lower.includes('progress') || lower.includes('dev')) {
    return 'text-[#B45309] dark:text-[#FBBF24]';
  }
  if (lower.includes('return') || lower.includes('cancel') || lower.includes('fail')) {
    return 'text-[#B91C1C] dark:text-[#F87171]';
  }
  return 'text-[#6E6258] dark:text-[#B8AEA3]';
}

interface BrandTheme {
  src: string;
  label: string;
  heroTitle: string;
  heroSubtitle: string;
  summaryFirstLabel: string;
  addLabel: string;
  emptyTitle: string;
  emptyDescription: string;
  searchPlaceholder: string;
  prefill: Partial<IntegrationFields>;
  fallbackCode: string;
  fallbackBorder: string;
  fullBleedLogo?: boolean;
  kickerClass: string;
  primaryBtnClass: string;
  activeCardClass: string;
  hoverCardClass: string;
  selectedTextClass: string;
  activeFilterClass: string;
  focusBorderClass: string;
  cardHoverBorder: string;
  pinnedBtnClass: string;
  accentIconClass: string;
  detailBtnHoverClass: string;
}

const BRAND_THEMES: Record<VipBrandId, BrandTheme> = {
  brown: {
    src: BROWN_COFFEE_LOGO,
    label: 'BROWN COFFEE',
    heroTitle: 'BROWN COFFEE Outlets',
    heroSubtitle: 'Browse Brown merchant outlets connected to an ABA POS terminal.',
    summaryFirstLabel: 'ABA POS Outlets',
    addLabel: 'Add Brown Outlet',
    emptyTitle: 'No Brown ABA POS outlets recorded yet',
    emptyDescription:
      'This directory displays real Brown merchant outlets from your Integration records whose POS Type includes ABA POS. Add a record or import your workbook to populate this list.',
    searchPlaceholder: 'Search Brown outlets by name, location, MID, or TID…',
    prefill: {
      outletName: 'BROWN Coffee ',
      posType: 'ABA POS Terminal',
      merchantType: 'VIP · Brown',
    },
    fallbackCode: 'BC',
    fallbackBorder: 'border-[#C88F19]',
    kickerClass: 'text-[#9A6B10] dark:text-[#E0A82E]',
    primaryBtnClass:
      'bg-[#2B1D14] hover:bg-[#3F2B1E] dark:bg-[#E0A82E] dark:hover:bg-[#EAB848] text-white dark:text-[#1D150E]',
    activeCardClass:
      'bg-[#FDF8EE] dark:bg-[#262018] border-2 border-[#C88F19] dark:border-[#E0A82E]',
    hoverCardClass: 'hover:border-[#C88F19]/60',
    selectedTextClass: 'text-[#9A6B10] dark:text-[#E0A82E]',
    activeFilterClass: 'bg-[#2B1D14] text-white dark:bg-[#E0A82E] dark:text-[#1D150E]',
    focusBorderClass: 'focus:border-[#C88F19] dark:focus:border-[#E0A82E]',
    cardHoverBorder: 'hover:border-[#C88F19]/65 dark:hover:border-[#E0A82E]/55',
    pinnedBtnClass:
      'bg-[#FDF8EE] text-[#9A6B10] border border-[#C88F19] dark:bg-[#2B2317] dark:text-[#E0A82E] dark:border-[#E0A82E]',
    accentIconClass: 'text-[#C88F19] dark:text-[#E0A82E]',
    detailBtnHoverClass:
      'bg-[#FAF8F5] hover:bg-[#2B1D14] text-[#231912] hover:text-white dark:bg-[#26221E] dark:hover:bg-[#E0A82E] dark:text-[#F6F1EA] dark:hover:text-[#1D150E]',
  },
  aeon_mall: {
    src: AEON_MALL_LOGO,
    label: 'AEON MALL',
    heroTitle: 'AEON MALL Outlets',
    heroSubtitle: 'Browse AEON MALL outlets stored in your Integration records.',
    summaryFirstLabel: 'AEON MALL Outlets',
    addLabel: 'Add AEON MALL Outlet',
    emptyTitle: 'No AEON MALL outlets recorded yet',
    emptyDescription:
      'Any Integration record with AEON or AEON MALL in its outlet name, account name, merchant type, location, or address will automatically appear here.',
    searchPlaceholder: 'Search AEON MALL outlets by name, location, MID, or TID…',
    prefill: {
      outletName: 'AEON MALL ',
      posType: 'ABA POS Terminal',
      merchantType: 'VIP · AEON MALL',
    },
    fallbackCode: 'AM',
    fallbackBorder: 'border-[#B5177B]',
    kickerClass: 'text-[#A0136C] dark:text-[#F071B8]',
    primaryBtnClass:
      'bg-[#B5177B] hover:bg-[#991367] text-white dark:bg-[#D93898] dark:hover:bg-[#E551A8] dark:text-white',
    activeCardClass:
      'bg-[#FDF3F9] dark:bg-[#291924] border-2 border-[#B5177B] dark:border-[#E056A8]',
    hoverCardClass: 'hover:border-[#B5177B]/60',
    selectedTextClass: 'text-[#A0136C] dark:text-[#F071B8]',
    activeFilterClass: 'bg-[#B5177B] text-white dark:bg-[#D93898]',
    focusBorderClass: 'focus:border-[#B5177B] dark:focus:border-[#E056A8]',
    cardHoverBorder: 'hover:border-[#B5177B]/65 dark:hover:border-[#E056A8]/55',
    pinnedBtnClass:
      'bg-[#FDF3F9] text-[#A0136C] border border-[#B5177B] dark:bg-[#291924] dark:text-[#F071B8] dark:border-[#E056A8]',
    accentIconClass: 'text-[#B5177B] dark:text-[#F071B8]',
    detailBtnHoverClass:
      'bg-[#FAF8F5] hover:bg-[#B5177B] text-[#231912] hover:text-white dark:bg-[#26221E] dark:hover:bg-[#D93898] dark:text-[#F6F1EA] dark:hover:text-white',
  },
  starbucks: {
    src: STARBUCKS_LOGO,
    label: 'STARBUCKS COFFEE',
    heroTitle: 'STARBUCKS COFFEE Outlets',
    heroSubtitle: 'Browse STARBUCKS COFFEE outlets stored in your Integration records.',
    summaryFirstLabel: 'STARBUCKS Outlets',
    addLabel: 'Add STARBUCKS Outlet',
    emptyTitle: 'No STARBUCKS COFFEE outlets recorded yet',
    emptyDescription:
      'Any Integration record with Starbucks in its outlet name, account name, merchant type, location, or address will automatically appear here.',
    searchPlaceholder: 'Search STARBUCKS outlets by name, location, MID, or TID…',
    prefill: {
      outletName: 'Starbucks ',
      posType: 'ABA POS Terminal',
      merchantType: 'VIP · STARBUCKS COFFEE',
    },
    fallbackCode: 'SB',
    fallbackBorder: 'border-[#00704A]',
    kickerClass: 'text-[#00704A] dark:text-[#34D399]',
    primaryBtnClass:
      'bg-[#00704A] hover:bg-[#00593B] text-white dark:bg-[#1E9E6E] dark:hover:bg-[#27B27E] dark:text-white',
    activeCardClass:
      'bg-[#EFF8F4] dark:bg-[#142620] border-2 border-[#00704A] dark:border-[#1E9E6E]',
    hoverCardClass: 'hover:border-[#00704A]/60',
    selectedTextClass: 'text-[#00704A] dark:text-[#34D399]',
    activeFilterClass: 'bg-[#00704A] text-white dark:bg-[#1E9E6E]',
    focusBorderClass: 'focus:border-[#00704A] dark:focus:border-[#1E9E6E]',
    cardHoverBorder: 'hover:border-[#00704A]/65 dark:hover:border-[#1E9E6E]/55',
    pinnedBtnClass:
      'bg-[#EFF8F4] text-[#00704A] border border-[#00704A] dark:bg-[#142620] dark:text-[#34D399] dark:border-[#1E9E6E]',
    accentIconClass: 'text-[#00704A] dark:text-[#34D399]',
    detailBtnHoverClass:
      'bg-[#FAF8F5] hover:bg-[#00704A] text-[#231912] hover:text-white dark:bg-[#26221E] dark:hover:bg-[#1E9E6E] dark:text-[#F6F1EA] dark:hover:text-white',
  },
  lucky_supermarket: {
    src: LUCKY_SUPERMARKET_LOGO,
    label: 'LUCKY Supermarket',
    heroTitle: 'LUCKY Supermarket Outlets',
    heroSubtitle: 'Browse LUCKY Supermarket outlets stored in your Integration records.',
    summaryFirstLabel: 'LUCKY Outlets',
    addLabel: 'Add LUCKY Outlet',
    emptyTitle: 'No LUCKY Supermarket outlets recorded yet',
    emptyDescription:
      'Any Integration record with Lucky or Lucky Supermarket in its outlet name, account name, merchant type, location, or address will automatically appear here.',
    searchPlaceholder: 'Search LUCKY Supermarket outlets by name, location, MID, or TID…',
    prefill: {
      outletName: 'Lucky Supermarket ',
      posType: 'ABA POS Terminal',
      merchantType: 'VIP · LUCKY Supermarket',
    },
    fallbackCode: 'LK',
    fallbackBorder: 'border-[#E11D24]',
    fullBleedLogo: true,
    kickerClass: 'text-[#C8141B] dark:text-[#F87171]',
    primaryBtnClass:
      'bg-[#D91920] hover:bg-[#B8141A] text-white dark:bg-[#E63940] dark:hover:bg-[#F05258] dark:text-white',
    activeCardClass:
      'bg-[#FEF2F2] dark:bg-[#2B1718] border-2 border-[#E11D24] dark:border-[#F05258]',
    hoverCardClass: 'hover:border-[#E11D24]/60',
    selectedTextClass: 'text-[#C8141B] dark:text-[#F87171]',
    activeFilterClass: 'bg-[#D91920] text-white dark:bg-[#E63940]',
    focusBorderClass: 'focus:border-[#E11D24] dark:focus:border-[#F05258]',
    cardHoverBorder: 'hover:border-[#E11D24]/65 dark:hover:border-[#F05258]/55',
    pinnedBtnClass:
      'bg-[#FEF2F2] text-[#C8141B] border border-[#E11D24] dark:bg-[#2B1718] dark:text-[#F87171] dark:border-[#F05258]',
    accentIconClass: 'text-[#D91920] dark:text-[#F87171]',
    detailBtnHoverClass:
      'bg-[#FAF8F5] hover:bg-[#D91920] text-[#231912] hover:text-white dark:bg-[#26221E] dark:hover:bg-[#E63940] dark:text-[#F6F1EA] dark:hover:text-white',
  },
  total_energies: {
    src: TOTAL_ENERGIES_LOGO,
    label: 'TOTALEnergies',
    heroTitle: 'TOTALEnergies Outlets',
    heroSubtitle: 'Browse TOTALEnergies outlets stored in your Integration records.',
    summaryFirstLabel: 'TOTALEnergies Outlets',
    addLabel: 'Add TOTALEnergies Outlet',
    emptyTitle: 'No TOTALEnergies outlets recorded yet',
    emptyDescription:
      'Any Integration record with TotalEnergies or Total in its outlet name, account name, merchant type, location, or address will automatically appear here.',
    searchPlaceholder: 'Search TOTALEnergies outlets by name, location, MID, or TID…',
    prefill: {
      outletName: 'TotalEnergies ',
      posType: 'ABA POS Terminal',
      merchantType: 'VIP · TOTALEnergies',
    },
    fallbackCode: 'TE',
    fallbackBorder: 'border-[#0072CE]',
    kickerClass: 'text-[#005EA8] dark:text-[#60A5FA]',
    primaryBtnClass:
      'bg-[#0072CE] hover:bg-[#005BA4] text-white dark:bg-[#2589E6] dark:hover:bg-[#3B9BF0] dark:text-white',
    activeCardClass:
      'bg-[#EFF6FF] dark:bg-[#152233] border-2 border-[#0072CE] dark:border-[#3B9BF0]',
    hoverCardClass: 'hover:border-[#0072CE]/60',
    selectedTextClass: 'text-[#005EA8] dark:text-[#60A5FA]',
    activeFilterClass: 'bg-[#0072CE] text-white dark:bg-[#2589E6]',
    focusBorderClass: 'focus:border-[#0072CE] dark:focus:border-[#3B9BF0]',
    cardHoverBorder: 'hover:border-[#0072CE]/65 dark:hover:border-[#3B9BF0]/55',
    pinnedBtnClass:
      'bg-[#EFF6FF] text-[#005EA8] border border-[#0072CE] dark:bg-[#152233] dark:text-[#60A5FA] dark:border-[#3B9BF0]',
    accentIconClass: 'text-[#0072CE] dark:text-[#60A5FA]',
    detailBtnHoverClass:
      'bg-[#FAF8F5] hover:bg-[#0072CE] text-[#231912] hover:text-white dark:bg-[#26221E] dark:hover:bg-[#2589E6] dark:text-[#F6F1EA] dark:hover:text-white',
  },
};

const VIP_BRAND_ORDER: VipBrandId[] = [
  'brown',
  'aeon_mall',
  'starbucks',
  'lucky_supermarket',
  'total_energies',
];

function MerchantLogoMark({
  brand,
  size = 'md',
  alt,
}: {
  brand: VipBrandId;
  size?: 'sm' | 'md' | 'lg';
  alt?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const meta = BRAND_THEMES[brand];

  const dims = meta.fullBleedLogo
    ? size === 'sm'
      ? 'w-11 h-11 rounded-xl'
      : size === 'lg'
        ? 'w-16 h-16 sm:w-20 sm:h-20 rounded-2xl'
        : 'w-12 h-12 sm:w-14 sm:h-14 rounded-2xl'
    : size === 'sm'
      ? 'w-11 h-11 rounded-xl p-1'
      : size === 'lg'
        ? 'w-16 h-16 sm:w-20 sm:h-20 rounded-2xl p-1.5'
        : 'w-12 h-12 sm:w-14 sm:h-14 rounded-2xl p-1';

  if (imgFailed) {
    return (
      <div
        aria-hidden="true"
        className={`${dims} bg-white border border-[#E7DFD3] dark:border-[#3A322B] flex items-center justify-center shrink-0 p-1`}
      >
        <span
          className={`w-full h-full rounded-xl border-2 ${meta.fallbackBorder} flex items-center justify-center font-display text-xs font-extrabold text-[#2B1D14]`}
        >
          {meta.fallbackCode}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`${dims} ${
        meta.fullBleedLogo ? 'bg-[#ED1C24]' : 'bg-white'
      } border border-[#E7DFD3] dark:border-[#3A322B] flex items-center justify-center shrink-0 overflow-hidden`}
    >
      <img
        src={meta.src}
        alt={alt ?? `${meta.label} logo`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`w-full h-full block ${meta.fullBleedLogo ? 'object-cover' : 'object-contain'}`}
      />
    </div>
  );
}

interface MerchantVipViewProps {
  integrations: IntegrationRecord[];
  pinnedIds: Set<string>;
  onTogglePin: (record: IntegrationRecord) => void;
  onSelectRecord: (record: IntegrationRecord) => void;
  onAddVipOutlet: (prefill: Partial<IntegrationFields>) => void;
  onOpenIntegrations: () => void;
  onImportExcel?: () => void;
}

export function MerchantVipView({
  integrations,
  pinnedIds,
  onTogglePin,
  onSelectRecord,
  onAddVipOutlet,
  onOpenIntegrations,
  onImportExcel,
}: MerchantVipViewProps) {
  const [selectedMerchant, setSelectedMerchant] = useState<VipBrandId>('brown');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [abaOnlyToggle, setAbaOnlyToggle] = useState(false);

  const outletsByBrand = useMemo(() => {
    const brown = integrations.filter((rec) => isBrownMerchant(rec) && isAbaPosTerminal(rec));
    const aeon_mall = integrations.filter((rec) => isAeonMallMerchant(rec));
    const starbucks = integrations.filter((rec) => isStarbucksMerchant(rec));
    const lucky_supermarket = integrations.filter((rec) => isLuckySupermarketMerchant(rec));
    const total_energies = integrations.filter((rec) => isTotalEnergiesMerchant(rec));
    return { brown, aeon_mall, starbucks, lucky_supermarket, total_energies };
  }, [integrations]);

  const abaOutletsByBrand = useMemo(
    () => ({
      brown: outletsByBrand.brown,
      aeon_mall: outletsByBrand.aeon_mall.filter((rec) => isAbaPosTerminal(rec)),
      starbucks: outletsByBrand.starbucks.filter((rec) => isAbaPosTerminal(rec)),
      lucky_supermarket: outletsByBrand.lucky_supermarket.filter((rec) => isAbaPosTerminal(rec)),
      total_energies: outletsByBrand.total_energies.filter((rec) => isAbaPosTerminal(rec)),
    }),
    [outletsByBrand]
  );

  // Real count of Brown records that do not yet have ABA POS specified
  const brownNonAbaCount = useMemo(
    () => integrations.filter((rec) => isBrownMerchant(rec) && !isAbaPosTerminal(rec)).length,
    [integrations]
  );

  const activeTheme = BRAND_THEMES[selectedMerchant];

  const activeOutlets = useMemo(() => {
    if (selectedMerchant === 'brown') return outletsByBrand.brown;
    return abaOnlyToggle ? abaOutletsByBrand[selectedMerchant] : outletsByBrand[selectedMerchant];
  }, [selectedMerchant, outletsByBrand, abaOutletsByBrand, abaOnlyToggle]);

  // Dynamic status options strictly derived from available data
  const availableStatuses = useMemo(() => {
    const set = new Set<string>();
    activeOutlets.forEach((rec) => {
      const s = rec.status.trim();
      if (s) set.add(s);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [activeOutlets]);

  const effectiveStatusFilter =
    statusFilter === 'ALL' || availableStatuses.includes(statusFilter) ? statusFilter : 'ALL';

  const visibleOutlets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeOutlets.filter((rec) => {
      if (effectiveStatusFilter !== 'ALL' && rec.status.trim() !== effectiveStatusFilter) {
        return false;
      }
      if (!q) return true;
      return [
        rec.outletName,
        rec.accountName,
        rec.location,
        rec.address,
        rec.mid,
        rec.tid,
        rec.posType,
        rec.status,
        rec.systemCompany,
        rec.serviceType,
        rec.merchantType,
        rec.month,
        rec.integratedDate,
        rec.groupTelegram,
        rec.remark,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [activeOutlets, effectiveStatusFilter, searchQuery]);

  // Real summary figures derived strictly from activeOutlets
  const summaryStats = useMemo(() => {
    const liveCount = activeOutlets.filter((rec) => {
      const s = rec.status.trim().toLowerCase();
      return s.includes('live') || s.includes('done') || s.includes('complete');
    }).length;
    const locations = new Set(
      activeOutlets
        .map((rec) => rec.location.trim().toLowerCase())
        .filter((loc) => loc.length > 0)
    );
    return {
      total: activeOutlets.length,
      live: liveCount,
      locations: locations.size,
    };
  }, [activeOutlets]);

  const handleAddForSelected = () => {
    onAddVipOutlet(activeTheme.prefill);
  };

  const handleSelectMerchant = (next: VipBrandId) => {
    setSelectedMerchant(next);
    setStatusFilter('ALL');
    setSearchQuery('');
    setAbaOnlyToggle(false);
  };

  const currentBrandAbaCount = abaOutletsByBrand[selectedMerchant].length;
  const currentBrandTotalCount = outletsByBrand[selectedMerchant].length;

  const showBrandAbaToggle =
    selectedMerchant !== 'brown' &&
    currentBrandAbaCount > 0 &&
    currentBrandAbaCount < currentBrandTotalCount;

  return (
    <div className="space-y-6 sm:space-y-8 min-w-0">
      {/* Editorial Merchant VIP Header Surface */}
      <section
        aria-labelledby="merchant-vip-title"
        className="rounded-3xl bg-white dark:bg-[#1B1917] border border-[#E7DFD3] dark:border-[#2E2924] shadow-[0_1px_3px_rgba(35,25,18,0.05)] dark:shadow-[0_4px_18px_rgba(0,0,0,0.28)] p-5 sm:p-7 space-y-6"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <MerchantLogoMark
              brand={selectedMerchant}
              size="lg"
              alt={`${activeTheme.label} official logo`}
            />

            <div className="min-w-0 space-y-1">
              <p className={`text-xs font-medium ${activeTheme.kickerClass}`}>
                Merchant VIP · Outlet Directory
              </p>
              <h1
                id="merchant-vip-title"
                className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#231912] dark:text-[#F6F1EA] leading-tight text-balance"
              >
                {activeTheme.heroTitle}
              </h1>
              <p className="text-sm text-[#63574D] dark:text-[#B5AAA0] leading-relaxed">
                {activeTheme.heroSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleAddForSelected}
              className={`w-full sm:w-auto min-h-[48px] px-5 py-2.5 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${activeTheme.primaryBtnClass}`}
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{activeTheme.addLabel}</span>
            </button>
          </div>
        </div>

        {/* Hairline Divider */}
        <div className="border-t border-[#EFE9DF] dark:border-[#2C2722]" />

        {/* Choose VIP Merchant Selector */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#231912] dark:text-[#F6F1EA]">
              Choose VIP Merchant
            </h2>
            <span className="text-xs text-[#72665B] dark:text-[#A3988D]">
              Tap a merchant card to browse stored outlets
            </span>
          </div>

          <div
            role="radiogroup"
            aria-label="Choose merchant"
            className="grid grid-cols-1 sm:grid-cols-2 gap-3"
          >
            {VIP_BRAND_ORDER.map((brandId) => {
              const theme = BRAND_THEMES[brandId];
              const isSelected = selectedMerchant === brandId;
              const outletCount = outletsByBrand[brandId].length;

              return (
                <button
                  key={brandId}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => handleSelectMerchant(brandId)}
                  className={`min-h-[76px] p-3.5 sm:p-4 rounded-2xl text-left flex items-center justify-between gap-3 transition-colors duration-150 cursor-pointer ${
                    isSelected
                      ? theme.activeCardClass
                      : `bg-[#FAF8F5] dark:bg-[#221F1C] border border-[#E7DFD3] dark:border-[#322C27] ${theme.hoverCardClass}`
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <MerchantLogoMark brand={brandId} size="sm" alt={theme.label} />
                    <span className="min-w-0">
                      <span className="block font-display text-sm sm:text-base font-bold text-[#231912] dark:text-[#F6F1EA] truncate">
                        {theme.label}
                      </span>
                      <span className="block text-xs text-[#6B5E53] dark:text-[#ABA095] mt-0.5 tabular-nums truncate">
                        {outletCount} Outlets
                      </span>
                    </span>
                  </span>

                  <span className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap">
                    {isSelected ? (
                      <span className={`inline-flex items-center gap-1 ${theme.selectedTextClass}`}>
                        <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Selected</span>
                      </span>
                    ) : (
                      <span className="text-[#7B6F64] dark:text-[#9D9287]">Choose</span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Unboxed Tabular Summary Rail */}
        <div className="pt-4 border-t border-[#EFE9DF] dark:border-[#2C2722] grid grid-cols-3 divide-x divide-[#EFE9DF] dark:divide-[#2C2722]">
          <div className="pr-3 sm:pr-5">
            <div className="text-xs text-[#72665B] dark:text-[#A3988D]">
              {activeTheme.summaryFirstLabel}
            </div>
            <div className="font-display text-xl sm:text-2xl font-extrabold text-[#231912] dark:text-[#F6F1EA] tabular-nums mt-0.5">
              {summaryStats.total}
            </div>
          </div>
          <div className="px-3 sm:px-5">
            <div className="text-xs text-[#72665B] dark:text-[#A3988D]">Live</div>
            <div className="font-display text-xl sm:text-2xl font-extrabold text-[#157A54] dark:text-[#4ADE80] tabular-nums mt-0.5">
              {summaryStats.live}
            </div>
          </div>
          <div className="pl-3 sm:pl-5">
            <div className="text-xs text-[#72665B] dark:text-[#A3988D]">Number Location</div>
            <div className="font-display text-xl sm:text-2xl font-extrabold text-[#231912] dark:text-[#F6F1EA] tabular-nums mt-0.5">
              {summaryStats.locations}
            </div>
          </div>
        </div>
      </section>

      {/* Search & Filter Toolbar (only shown when matching outlets exist) */}
      {(activeOutlets.length > 0 || showBrandAbaToggle) && (
        <section
          aria-label="Filter outlets"
          className="rounded-2xl bg-white dark:bg-[#1B1917] border border-[#E7DFD3] dark:border-[#2E2924] p-4 sm:p-5 space-y-3.5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-4 h-4 text-[#85786C] dark:text-[#988D82] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={activeTheme.searchPlaceholder}
                aria-label="Search outlets"
                className={`w-full min-h-[46px] pl-10 pr-11 py-2 rounded-xl bg-[#FAF8F5] dark:bg-[#23201D] border border-[#E4DCD0] dark:border-[#342E28] text-base sm:text-sm text-[#231912] dark:text-[#F6F1EA] placeholder:text-[#8E8175] dark:placeholder:text-[#7E746B] focus:outline-none transition-colors ${activeTheme.focusBorderClass}`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="w-10 h-10 flex items-center justify-center rounded-lg text-[#72665B] hover:text-[#231912] dark:text-[#A3988D] dark:hover:text-[#F6F1EA] absolute right-1 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="text-xs font-mono tabular-nums text-[#72665B] dark:text-[#A3988D] whitespace-nowrap shrink-0">
              Showing {visibleOutlets.length} of {activeOutlets.length}
            </div>
          </div>

          {(availableStatuses.length > 1 || showBrandAbaToggle) && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
              {showBrandAbaToggle && (
                <button
                  type="button"
                  onClick={() => setAbaOnlyToggle((prev) => !prev)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    abaOnlyToggle
                      ? activeTheme.activeFilterClass
                      : 'bg-[#F5F1EB] text-[#5C5047] hover:bg-[#EBE4DA] dark:bg-[#26221E] dark:text-[#BDB3A8] dark:hover:bg-[#312C27]'
                  }`}
                >
                  ABA POS only ({currentBrandAbaCount})
                </button>
              )}

              {availableStatuses.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setStatusFilter('ALL')}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      effectiveStatusFilter === 'ALL'
                        ? activeTheme.activeFilterClass
                        : 'bg-[#F5F1EB] text-[#5C5047] hover:bg-[#EBE4DA] dark:bg-[#26221E] dark:text-[#BDB3A8] dark:hover:bg-[#312C27]'
                    }`}
                  >
                    All statuses
                  </button>
                  {availableStatuses.map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        effectiveStatusFilter === status
                          ? activeTheme.activeFilterClass
                          : 'bg-[#F5F1EB] text-[#5C5047] hover:bg-[#EBE4DA] dark:bg-[#26221E] dark:text-[#BDB3A8] dark:hover:bg-[#312C27]'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </section>
      )}

      {/* Outlet Directory Grid or Honest Empty States */}
      {activeOutlets.length === 0 ? (
        <section
          aria-label="No matching outlets"
          className="rounded-3xl bg-white dark:bg-[#1B1917] border border-[#E7DFD3] dark:border-[#2E2924] p-6 sm:p-10 text-center space-y-5"
        >
          <div className="flex justify-center">
            <MerchantLogoMark
              brand={selectedMerchant}
              size="lg"
              alt={`${activeTheme.label} logo`}
            />
          </div>

          <div className="max-w-lg mx-auto space-y-2">
            <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[#231912] dark:text-[#F6F1EA] text-balance">
              {activeTheme.emptyTitle}
            </h2>
            <p className="text-sm text-[#63574D] dark:text-[#B5AAA0] leading-relaxed">
              {activeTheme.emptyDescription}
            </p>
            {selectedMerchant === 'brown' && brownNonAbaCount > 0 && (
              <p className="text-xs font-medium text-[#9A6B10] dark:text-[#E0A82E] pt-1">
                Found {brownNonAbaCount} Brown{' '}
                {brownNonAbaCount === 1 ? 'record' : 'records'} in Integration without
                &ldquo;ABA POS&rdquo; in POS Type. Update the POS Type field to display{' '}
                {brownNonAbaCount === 1 ? 'it' : 'them'} here.
              </p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleAddForSelected}
              className={`min-h-[48px] px-6 py-2.5 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${activeTheme.primaryBtnClass}`}
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {selectedMerchant === 'brown'
                  ? 'Add Brown · ABA POS Outlet'
                  : activeTheme.addLabel}
              </span>
            </button>

            {onImportExcel ? (
              <button
                type="button"
                onClick={onImportExcel}
                className="min-h-[48px] px-5 py-2.5 rounded-full bg-[#FAF8F5] hover:bg-[#F2ECE2] dark:bg-[#26221E] dark:hover:bg-[#312C27] border border-[#E2D9CC] dark:border-[#3A332D] text-[#231912] dark:text-[#F6F1EA] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Import Excel</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenIntegrations}
                className="min-h-[48px] px-5 py-2.5 rounded-full bg-[#FAF8F5] hover:bg-[#F2ECE2] dark:bg-[#26221E] dark:hover:bg-[#312C27] border border-[#E2D9CC] dark:border-[#3A332D] text-[#231912] dark:text-[#F6F1EA] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Table2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Open Integration</span>
              </button>
            )}
          </div>
        </section>
      ) : visibleOutlets.length === 0 ? (
        <section
          aria-label="No matching search results"
          className="rounded-2xl bg-white dark:bg-[#1B1917] border border-[#E7DFD3] dark:border-[#2E2924] p-6 sm:p-8 text-center space-y-4"
        >
          <p className="text-sm text-[#63574D] dark:text-[#B5AAA0]">
            No outlets match your current search or status filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setStatusFilter('ALL');
              setAbaOnlyToggle(false);
            }}
            className="min-h-[44px] px-5 py-2 rounded-full bg-[#FAF8F5] hover:bg-[#F2ECE2] dark:bg-[#26221E] dark:hover:bg-[#312C27] border border-[#E2D9CC] dark:border-[#3A332D] text-xs font-semibold text-[#231912] dark:text-[#F6F1EA] cursor-pointer whitespace-nowrap"
          >
            Reset Filters
          </button>
        </section>
      ) : (
        <section
          aria-label={`${activeTheme.label} outlets`}
          className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5"
        >
          {visibleOutlets.map((outlet) => {
            const isPinned = pinnedIds.has(outlet.id);
            const displayName =
              outlet.outletName.trim() || outlet.accountName.trim() || 'Unnamed Outlet';

            // Build unboxed subtitle metadata strictly from available fields
            const subtitleParts: Array<{ key: string; text: string; toneClass?: string }> = [];
            if (outlet.status.trim()) {
              subtitleParts.push({
                key: 'status',
                text: outlet.status.trim(),
                toneClass: `font-semibold ${getStatusTextClass(outlet.status)}`,
              });
            }
            if (outlet.posType.trim()) {
              subtitleParts.push({ key: 'posType', text: outlet.posType.trim() });
            }
            if (outlet.month.trim()) {
              subtitleParts.push({ key: 'month', text: outlet.month.trim() });
            }

            // Build detail grid strictly from non-empty fields available on the record
            const detailItems: Array<{ label: string; value: string; mono?: boolean }> = [
              { label: 'MID', value: outlet.mid, mono: true },
              { label: 'TID', value: outlet.tid, mono: true },
              { label: 'System Company', value: outlet.systemCompany },
              { label: 'Integrated Date', value: outlet.integratedDate, mono: true },
              { label: 'Service Type', value: outlet.serviceType },
              { label: 'Merchant Type', value: outlet.merchantType },
              { label: 'Account Name', value: outlet.accountName },
            ].filter((item) => item.value.trim().length > 0);

            return (
              <article
                key={outlet.id}
                className={`rounded-2xl bg-white dark:bg-[#1B1917] border border-[#E7DFD3] dark:border-[#2E2924] shadow-[0_1px_2px_rgba(35,25,18,0.04)] transition-colors duration-150 p-5 sm:p-6 flex flex-col justify-between gap-4 min-w-0 ${activeTheme.cardHoverBorder}`}
              >
                <div className="space-y-4 min-w-0">
                  {/* Outlet Identity Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <MerchantLogoMark
                        brand={selectedMerchant}
                        size="md"
                        alt={`${displayName} logo`}
                      />

                      <div className="min-w-0 space-y-1">
                        <h3 className="font-display text-base sm:text-lg font-bold tracking-tight text-[#231912] dark:text-[#F6F1EA] leading-snug break-words">
                          {displayName}
                        </h3>
                        {subtitleParts.length > 0 && (
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6E6258] dark:text-[#A3988D]">
                            {subtitleParts.map((part, index) => (
                              <span key={part.key} className="inline-flex items-center gap-2">
                                {index > 0 && (
                                  <span aria-hidden="true" className="opacity-50">
                                    ·
                                  </span>
                                )}
                                <span className={part.toneClass}>{part.text}</span>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onTogglePin(outlet)}
                      aria-pressed={isPinned}
                      aria-label={isPinned ? 'Unpin outlet' : 'Pin outlet for sidebar review'}
                      title={isPinned ? 'Pinned in sidebar' : 'Pin for sidebar review'}
                      className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        isPinned
                          ? activeTheme.pinnedBtnClass
                          : 'bg-[#FAF8F5] text-[#7A6E63] border border-[#EAE2D7] hover:text-[#231912] dark:bg-[#23201D] dark:text-[#9D9287] dark:border-[#342E28] dark:hover:text-[#F6F1EA]'
                      }`}
                    >
                      <Pin
                        className={`w-4 h-4 ${isPinned ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  {/* Location & Address (only when available) */}
                  {(outlet.location.trim() || outlet.address.trim()) && (
                    <div className="pt-3.5 border-t border-[#F1ECE4] dark:border-[#2A2520] flex items-start gap-2.5 text-sm">
                      <MapPin
                        className={`w-4 h-4 shrink-0 mt-0.5 ${activeTheme.accentIconClass}`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 space-y-0.5">
                        {outlet.location.trim() && (
                          <div className="font-semibold text-[#231912] dark:text-[#F6F1EA] break-words">
                            {outlet.location.trim()}
                          </div>
                        )}
                        {outlet.address.trim() && (
                          <p className="text-xs text-[#6B5E53] dark:text-[#ABA095] leading-relaxed break-words">
                            {outlet.address.trim()}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Unboxed Available Details Grid (no nested cards) */}
                  {detailItems.length > 0 && (
                    <dl className="pt-3.5 border-t border-[#F1ECE4] dark:border-[#2A2520] grid grid-cols-2 gap-x-4 gap-y-3">
                      {detailItems.map((item) => (
                        <div key={item.label} className="min-w-0 space-y-0.5">
                          <dt className="text-xs text-[#7D7065] dark:text-[#9A8F84] truncate">
                            {item.label}
                          </dt>
                          <dd
                            className={`text-xs sm:text-sm font-semibold text-[#231912] dark:text-[#F6F1EA] break-words ${
                              item.mono ? 'font-mono tabular-nums' : ''
                            }`}
                          >
                            {item.value.trim()}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}

                  {/* Telegram Group & Remarks (only when available) */}
                  {(outlet.groupTelegram.trim() || outlet.remark.trim()) && (
                    <div className="pt-3.5 border-t border-[#F1ECE4] dark:border-[#2A2520] space-y-2 text-xs text-[#63574D] dark:text-[#B5AAA0]">
                      {outlet.groupTelegram.trim() && (
                        <div className="flex items-start gap-2">
                          <Send
                            className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${activeTheme.accentIconClass}`}
                            aria-hidden="true"
                          />
                          <span className="break-words">{outlet.groupTelegram.trim()}</span>
                        </div>
                      )}
                      {outlet.remark.trim() && (
                        <p className="leading-relaxed break-words">{outlet.remark.trim()}</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Card Footer Action */}
                <div className="pt-3.5 border-t border-[#F1ECE4] dark:border-[#2A2520] flex items-center justify-between gap-3">
                  <span className="text-xs font-mono tabular-nums text-[#7D7065] dark:text-[#9A8F84] truncate">
                    {outlet.no.trim() ? `Ref #${outlet.no.trim()}` : 'Integration record'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectRecord(outlet)}
                    className={`min-h-[44px] px-4 py-2 rounded-full border border-[#E4DCD0] dark:border-[#36302A] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${activeTheme.detailBtnHoverClass}`}
                  >
                    <span>View Details</span>
                    <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Quiet Directory Footer Link to Full Integration Sheet */}
      {activeOutlets.length > 0 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onOpenIntegrations}
            className="min-h-[44px] px-2 text-xs font-semibold text-[#7A6B5D] hover:text-[#231912] dark:text-[#A3988D] dark:hover:text-[#F6F1EA] inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Manage all records in Integration</span>
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
