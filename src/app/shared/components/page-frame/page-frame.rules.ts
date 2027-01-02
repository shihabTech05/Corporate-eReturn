export interface PageFrameTabItem {
  readonly id: string;
  readonly label: string;
  readonly count?: number;
  readonly badge?: string;
  readonly disabled?: boolean;
  readonly disabledReason?: string;
}

/**
 * Canonical vertical order of elements for every unified portal page.
 * Page width is governed by the shell layout container, never hardcoded inside the frame.
 */
export const UNIFIED_PAGE_STRUCTURE = [
  'header',
  'tabs',
  'summary',
  'notice',
  'content',
] as const;

export type UnifiedPageSlot = (typeof UNIFIED_PAGE_STRUCTURE)[number];

/**
 * Resolves a valid active tab ID from the provided list, falling back to the
 * first enabled tab if the requested ID is missing or empty.
 */
export function resolveActivePageTabId(
  tabs: readonly PageFrameTabItem[],
  requestedTabId: string | null | undefined,
): string {
  if (tabs.length === 0) {
    return '';
  }
  const normalized = String(requestedTabId ?? '').trim();
  if (normalized && tabs.some((tab) => tab.id === normalized)) {
    return normalized;
  }
  const firstEnabled = tabs.find((tab) => !tab.disabled);
  return firstEnabled?.id ?? tabs[0].id;
}

/**
 * Maps lightweight page-frame tabs to the shared er-tab-nav contract.
 */
export function toWorkspaceTabItems(tabs: readonly PageFrameTabItem[]): readonly {
  readonly id: string;
  readonly label: string;
  readonly badge?: string;
  readonly disabled?: boolean;
  readonly disabledReason?: string;
}[] {
  return tabs.map((tab) => ({
    id: tab.id,
    label: tab.label,
    badge: tab.badge !== undefined ? tab.badge : tab.count !== undefined ? String(tab.count) : undefined,
    disabled: tab.disabled,
    disabledReason: tab.disabledReason,
  }));
}
