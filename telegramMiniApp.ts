/**
 * Telegram Mini App (Web App SDK) integration helpers.
 * Safely no-ops when opened outside of Telegram's WebView.
 */

export interface TelegramBackButton {
  isVisible: boolean;
  show: () => void;
  hide: () => void;
  onClick: (cb: () => void) => void;
  offClick: (cb: () => void) => void;
}

export interface TelegramHapticFeedback {
  impactOccurred: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
  notificationOccurred: (type: 'error' | 'success' | 'warning') => void;
  selectionChanged: () => void;
}

export interface TelegramSafeAreaInset {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface TelegramWebApp {
  initData: string;
  version: string;
  platform: string;
  colorScheme: 'light' | 'dark';
  isExpanded: boolean;
  viewportHeight: number;
  viewportStableHeight: number;
  safeAreaInset?: TelegramSafeAreaInset;
  contentSafeAreaInset?: TelegramSafeAreaInset;
  BackButton?: TelegramBackButton;
  HapticFeedback?: TelegramHapticFeedback;
  ready: () => void;
  expand: () => void;
  close: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  setBottomBarColor?: (color: string) => void;
  disableVerticalSwipes?: () => void;
  enableClosingConfirmation?: () => void;
  onEvent?: (eventType: string, cb: () => void) => void;
  offEvent?: (eventType: string, cb: () => void) => void;
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebApp;
    };
  }
}

/**
 * Returns the Telegram WebApp object only when running inside an actual Telegram Mini App.
 */
export function getTelegramWebApp(): TelegramWebApp | null {
  if (typeof window === 'undefined') return null;
  const tg = window.Telegram?.WebApp;
  if (!tg) return null;

  // Outside Telegram, telegram-web-app.js still defines a stub with empty initData and platform === 'unknown'
  const isInsideTelegram =
    Boolean(tg.initData && tg.initData.length > 0) ||
    (typeof tg.platform === 'string' && tg.platform !== 'unknown' && tg.platform !== '');

  return isInsideTelegram ? tg : null;
}

export function isTelegramMiniApp(): boolean {
  return getTelegramWebApp() !== null;
}

function applyViewportVars(tg: TelegramWebApp): void {
  const root = document.documentElement;
  if (typeof tg.viewportStableHeight === 'number' && tg.viewportStableHeight > 0) {
    root.style.setProperty('--tg-viewport-stable-height', `${tg.viewportStableHeight}px`);
  }
  const topInset =
    (tg.safeAreaInset?.top ?? 0) + (tg.contentSafeAreaInset?.top ?? 0);
  const bottomInset =
    (tg.safeAreaInset?.bottom ?? 0) + (tg.contentSafeAreaInset?.bottom ?? 0);
  root.style.setProperty('--tg-safe-top', `${topInset}px`);
  root.style.setProperty('--tg-safe-bottom', `${bottomInset}px`);
}

/**
 * Initializes Telegram Mini App behavior: marks ready, expands to full height,
 * disables accidental vertical swipe-to-close on tables, and syncs viewport height.
 */
export function initTelegramMiniApp(): () => void {
  const tg = getTelegramWebApp();
  if (!tg) return () => {};

  document.documentElement.classList.add('tg-mini-app');

  try {
    tg.ready();
    tg.expand();
    tg.disableVerticalSwipes?.();
    applyViewportVars(tg);
  } catch {
    // Gracefully ignore unsupported older Telegram client methods
  }

  const handleViewportChange = () => applyViewportVars(tg);
  tg.onEvent?.('viewportChanged', handleViewportChange);
  tg.onEvent?.('safeAreaChanged', handleViewportChange);
  tg.onEvent?.('contentSafeAreaChanged', handleViewportChange);

  return () => {
    tg.offEvent?.('viewportChanged', handleViewportChange);
    tg.offEvent?.('safeAreaChanged', handleViewportChange);
    tg.offEvent?.('contentSafeAreaChanged', handleViewportChange);
  };
}

/**
 * Syncs Telegram's native top header, background, and bottom bar colors to match Light/Dark Liquid Glass.
 */
export function syncTelegramChromeColors(theme: 'light' | 'dark'): void {
  const tg = getTelegramWebApp();
  if (!tg) return;

  const bgColor = theme === 'dark' ? '#141416' : '#eaf0f8';
  try {
    tg.setHeaderColor?.(bgColor);
    tg.setBackgroundColor?.(bgColor);
    tg.setBottomBarColor?.(bgColor);
  } catch {
    // Ignore on older Telegram clients that don't support hex color params
  }
}

export function triggerTelegramHaptic(type: 'light' | 'success' | 'error' = 'light'): void {
  const tg = getTelegramWebApp();
  if (!tg?.HapticFeedback) return;
  try {
    if (type === 'light') {
      tg.HapticFeedback.impactOccurred('light');
    } else {
      tg.HapticFeedback.notificationOccurred(type);
    }
  } catch {
    // Ignore haptic errors
  }
}
