import { SidebarNavItem } from '../../../core/models/ui.models';
import { PortalAccountType } from '../../../core/state/account-session.rules';
import { UI_TRANSLATIONS } from '../../../core/state/language.rules';

export type NavLayoutMode = 'mobile' | 'tablet' | 'desktop';
export type ReturnMenuChoice = 'regular-return' | 'audited-accounts' | 'revised-return';
export type DockNavTarget = 'home' | 'tax-record' | 'report' | 'ledger';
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

export function isLedgerNavActive(activeId: string): boolean {
  return activeId === 'ledger' || activeId.startsWith('ledger-') || activeId === 'payment-transaction-history';
}

export function isDockItemActive(item: DockNavItem, activeId: string): boolean {
  return item.target === 'ledger' ? isLedgerNavActive(activeId) : activeId === item.activeId;
}

export function resolveDockItems(accountType: PortalAccountType): readonly DockNavItem[] {
  const thirdItem: DockNavItem =
    accountType === 'individual'
      ? {
          target: 'ledger',
          activeId: 'ledger-status',
          icon: 'fi-rr-journal-alt',
          labelKey: 'nav.ledger',
          ariaLabelKey: 'nav.ledger',
        }
      : {
          target: 'report',
          activeId: 'audited-accounts',
          icon: 'fi-rr-document',
          labelKey: 'shell.reportShort',
        };

  return [
    { target: 'home', activeId: 'home', icon: 'fi-rr-home', labelKey: 'nav.home' },
    { target: 'tax-record', activeId: 'tax-record', icon: 'fi-rr-folder-open', labelKey: 'shell.recordsShort' },
    thirdItem,
  ];
}

export interface NavAccountContext {
  readonly accountLabel: string;
  readonly entityName: string;
  readonly tinDisplay: string;
  readonly initials: string;
}

export function formatGroupedTin(rawTin: string | undefined | null): string {
  const digits = String(rawTin ?? '').replace(/\D/g, '');
  if (digits.length !== 12) {
    return digits;
  }
  return `${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8, 12)}`;
}

export function maskTin(rawTin: string | undefined | null): string {
  const digits = String(rawTin ?? '').replace(/\D/g, '');
  if (!digits) {
    return '';
  }
  if (digits.length === 12) {
    return `•••• •••• ${digits.slice(-4)}`;
  }
  if (digits.length <= 4) {
    return '•'.repeat(digits.length);
  }
  return `${'•'.repeat(digits.length - 4)}${digits.slice(-4)}`;
}

export function resolveNavInitials(name: string | undefined | null, accountType: PortalAccountType): string {
  const cleaned = String(name ?? '')
    .trim()
    .replace(/\b(ltd\.?|limited|plc\.?|inc\.?)\b/gi, '')
    .trim();
  if (cleaned) {
    const words = cleaned.split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
      return `${words[0][0]}${words[1][0]}`.toUpperCase();
    }
    if (words.length === 1 && words[0].length >= 2) {
      return words[0].slice(0, 2).toUpperCase();
    }
    if (words.length === 1) {
      return words[0][0].toUpperCase();
    }
  }
  return accountType === 'company' ? 'CO' : accountType === 'individual' ? 'IN' : 'ER';
}

export function resolveNavAccountContext(params: {
  readonly accountType: PortalAccountType;
  readonly taxpayerName?: string | null;
  readonly tin?: string | null;
  readonly lang: 'en' | 'bn';
}): NavAccountContext {
  const isBn = params.lang === 'bn';
  const accountLabel =
    params.accountType === 'company'
      ? isBn
        ? 'কোম্পানি পোর্টাল'
        : 'Corporate Portal'
      : params.accountType === 'individual'
        ? isBn
          ? 'ব্যক্তিগত পোর্টাল'
          : 'Individual Portal'
        : isBn
          ? 'ই-রিটার্ন পোর্টাল'
          : 'eReturn Portal';

  const fallbackEntity =
    params.accountType === 'company'
      ? isBn
        ? 'কোম্পানি অ্যাকাউন্ট'
        : 'Company Account'
      : params.accountType === 'individual'
        ? isBn
          ? 'ব্যক্তিগত অ্যাকাউন্ট'
          : 'Individual Account'
        : 'eReturn Taxpayer';

  const entityName = String(params.taxpayerName ?? '').trim() || fallbackEntity;
  const maskedTin = maskTin(params.tin);
  const tinDisplay = maskedTin ? `TIN ${maskedTin}` : '';
  const initials = resolveNavInitials(params.taxpayerName, params.accountType);

  return {
    accountLabel,
    entityName,
    tinDisplay,
    initials,
  };
}

