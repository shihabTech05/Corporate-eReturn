import { SidebarNavItem } from '../../../core/models/ui.models';
import { PortalAccountType } from '../../../core/state/account-session.rules';
import { UI_TRANSLATIONS } from '../../../core/state/language.rules';

export type NavLayoutMode = 'mobile' | 'tablet' | 'desktop';
export type ReturnMenuChoice = 'regular-return' | 'audited-accounts' | 'revised-return';
export type DockNavTarget = 'home' | 'tax-record' | 'report' | 'transactions';
export type NavTranslationKey = keyof typeof UI_TRANSLATIONS.en;

export interface TargetResolution {
  readonly width: number;
  readonly height: number;
  readonly label: string;
}

export interface DockNavItem {
  readonly target: DockNavTarget;
  readonly activeId: string;
  readonly icon: string;
  readonly labelKey: NavTranslationKey;
  readonly ariaLabelKey?: NavTranslationKey;
}

export const RESPONSIVE_BREAKPOINTS = {
  phoneMax: 760,
  tabletMax: 1023.98,
  desktopMin: 1024,
  optimalDesktopWidth: 1920,
  optimalDesktopHeight: 1080,
} as const;

export const ROOT_SCALE_FORMULA = {
  minPx: 14,
  maxPx: 17.5,
  interceptPx: 10.8,
  slopePerPx: 0.0027083333,
  mobileBasePx: 16,
} as const;

export const TYPOGRAPHY_SCALE = {
  fontFamily: 'Poppins',
  baseWeight: 400,
  boldWeight: 600,
  smRem: 0.875,
  baseRem: 1,
  h2Rem: 1.25,
  h1Rem: 1.5,
  display2xlRem: 2,
} as const;

/** Exact Windows display resolutions targeted for unified scaling. */
export const WINDOWS_TARGET_RESOLUTIONS: readonly TargetResolution[] = [
  { width: 2560, height: 1440, label: '2560x1440' },
  { width: 1920, height: 1440, label: '1920x1440' },
  { width: 1920, height: 1200, label: '1920x1200' },
  { width: 1920, height: 1080, label: '1920x1080' },
  { width: 1680, height: 1050, label: '1680x1050' },
  { width: 1600, height: 1200, label: '1600x1200' },
  { width: 1600, height: 1024, label: '1600x1024' },
  { width: 1600, height: 900, label: '1600x900' },
  { width: 1440, height: 1080, label: '1440x1080' },
  { width: 1440, height: 900, label: '1440x900' },
  { width: 1366, height: 768, label: '1366x768' },
];

export function resolveNavLayoutMode(viewportWidth: number): NavLayoutMode {
  if (viewportWidth <= RESPONSIVE_BREAKPOINTS.phoneMax) {
    return 'mobile';
  }
  if (viewportWidth < RESPONSIVE_BREAKPOINTS.desktopMin) {
    return 'tablet';
  }
  return 'desktop';
}

export function isDrawerNavMode(viewportWidth: number): boolean {
  return resolveNavLayoutMode(viewportWidth) !== 'desktop';
}

export function computeRootFontSizePx(viewportWidth: number): number {
  if (viewportWidth < RESPONSIVE_BREAKPOINTS.desktopMin) {
    return ROOT_SCALE_FORMULA.mobileBasePx;
  }
  const raw = ROOT_SCALE_FORMULA.interceptPx + ROOT_SCALE_FORMULA.slopePerPx * viewportWidth;
  return Math.min(ROOT_SCALE_FORMULA.maxPx, Math.max(ROOT_SCALE_FORMULA.minPx, Number(raw.toFixed(2))));
}

export function computeScaledTypePx(viewportWidth: number): {
  sm: number;
  base: number;
  h2: number;
  h1: number;
  display2xl: number;
} {
  const root = computeRootFontSizePx(viewportWidth);
  return {
    sm: Number((root * TYPOGRAPHY_SCALE.smRem).toFixed(2)),
    base: Number((root * TYPOGRAPHY_SCALE.baseRem).toFixed(2)),
    h2: Number((root * TYPOGRAPHY_SCALE.h2Rem).toFixed(2)),
    h1: Number((root * TYPOGRAPHY_SCALE.h1Rem).toFixed(2)),
    display2xl: Number((root * TYPOGRAPHY_SCALE.display2xlRem).toFixed(2)),
  };
}

export function isNavItemActive(item: SidebarNavItem, activeId: string): boolean {
  return item.id === activeId || Boolean(item.children?.some((child) => child.id === activeId));
}

export function resolveNavCount(item: SidebarNavItem, unreadNotificationsCount: number): number | null {
  if (typeof item.badgeCount === 'number') {
    return item.badgeCount > 0 ? item.badgeCount : null;
  }
  if (item.id === 'notifications') {
    return unreadNotificationsCount > 0 ? unreadNotificationsCount : null;
  }
  return null;
}

export function resolveDockItems(accountType: PortalAccountType): readonly DockNavItem[] {
  const thirdItem: DockNavItem =
    accountType === 'individual'
      ? {
          target: 'transactions',
          activeId: 'payment-transaction-history',
          icon: 'bi-receipt',
          labelKey: 'shell.transactionsShort',
          ariaLabelKey: 'nav.payment-transaction-history',
        }
      : {
          target: 'report',
          activeId: 'audited-accounts',
          icon: 'bi-file-earmark-text',
          labelKey: 'shell.reportShort',
        };

  return [
    { target: 'home', activeId: 'home', icon: 'bi-house-door', labelKey: 'nav.home' },
    { target: 'tax-record', activeId: 'tax-record', icon: 'bi-folder2-open', labelKey: 'shell.recordsShort' },
    thirdItem,
  ];
}
