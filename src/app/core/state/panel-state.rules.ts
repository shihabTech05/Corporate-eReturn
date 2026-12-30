export type RightPanelMode = 'docked' | 'tablet' | 'mobile';
export type PanelPresentation = 'drawer' | 'modal' | 'panel';
export type CanonicalPanelPresentation = 'drawer' | 'modal';
export type DrawerSize = 'sm' | 'md' | 'lg' | 'xl' | 'xxl' | 'auto';

export interface PanelOverlayEntry {
  readonly id: string;
  readonly kind: 'editor' | 'modal' | 'confirm';
}

export interface DrawerWidthOptions {
  readonly viewportWidth: number;
  readonly size: DrawerSize;
  readonly contentWidth?: number | null;
  readonly userOverrideWidth?: number | null;
}

export const DESKTOP_SPLIT_MIN_WIDTH = 1024;
export const MOBILE_PANEL_MAX_WIDTH = 760;
export const DRAWER_MIN_WIDTH = 380;
export const DRAWER_RIGHT_GAP = 18;
export const DRAWER_VIEWPORT_MIN_LEFT_GUTTER = 24;
export const DRAWER_COMFORTABLE_WORKSPACE_MIN = 520;
export const DRAWER_DEFAULT_SIDEBAR_WIDTH = 252;

const DRAWER_SIZE_BASELINES: Readonly<Record<DrawerSize, number>> = {
  sm: 440,
  md: 540,
  lg: 680,
  xl: 860,
  xxl: 1080,
  auto: 520,
};

export function resolvePanelMode(viewportWidth: number): RightPanelMode {
  if (viewportWidth >= DESKTOP_SPLIT_MIN_WIDTH) {
    return 'docked';
  }
  if (viewportWidth <= MOBILE_PANEL_MAX_WIDTH) {
    return 'mobile';
  }
  return 'tablet';
}

export function normalizePresentation(
  presentation: PanelPresentation | undefined | null,
): CanonicalPanelPresentation {
  return presentation === 'modal' ? 'modal' : 'drawer';
}

export function resolveOverlayKind(
  presentation: PanelPresentation | undefined | null,
): 'editor' | 'modal' {
  return normalizePresentation(presentation) === 'modal' ? 'modal' : 'editor';
}

export function isTopOverlay(stack: readonly PanelOverlayEntry[], id: string): boolean {
  if (stack.length === 0) {
    return false;
  }
  return stack[stack.length - 1].id === id;
}

export function pushOverlay(
  stack: readonly PanelOverlayEntry[],
  entry: PanelOverlayEntry,
): readonly PanelOverlayEntry[] {
  const withoutExisting = stack.filter((item) => item.id !== entry.id);
  return [...withoutExisting, entry];
}

export function removeOverlay(
  stack: readonly PanelOverlayEntry[],
  id: string,
): readonly PanelOverlayEntry[] {
  return stack.filter((item) => item.id !== id);
}

export function hasModalOverlay(stack: readonly PanelOverlayEntry[]): boolean {
  return stack.some((entry) => entry.kind === 'modal');
}

export function hasDockedEditorOverlay(
  stack: readonly PanelOverlayEntry[],
  mode: RightPanelMode,
): boolean {
  return mode === 'docked' && stack.some((entry) => entry.kind === 'editor') && !hasModalOverlay(stack);
}

export function hasBlockingOverlay(
  stack: readonly PanelOverlayEntry[],
  mode: RightPanelMode,
): boolean {
  if (stack.length === 0) {
    return false;
  }
  return mode !== 'docked' || hasModalOverlay(stack);
}

export function resolveDockedPanelWidth(viewportWidth: number): number {
  if (viewportWidth < DESKTOP_SPLIT_MIN_WIDTH) {
    return Math.min(540, viewportWidth);
  }
  const target = Math.round(viewportWidth * 0.39);
  return Math.max(440, Math.min(680, target));
}

export function resolveDrawerMaxWidth(viewportWidth: number): number {
  const mode = resolvePanelMode(viewportWidth);
  if (mode === 'mobile') {
    return Math.max(320, viewportWidth);
  }
  if (mode === 'tablet') {
    return Math.max(DRAWER_MIN_WIDTH, Math.round(viewportWidth * 0.94));
  }
  return Math.max(DRAWER_MIN_WIDTH, viewportWidth - DRAWER_RIGHT_GAP - DRAWER_VIEWPORT_MIN_LEFT_GUTTER);
}

export function clampDrawerWidth(
  width: number,
  viewportWidth: number,
  minWidth = DRAWER_MIN_WIDTH,
): number {
  const maxWidth = resolveDrawerMaxWidth(viewportWidth);
  const safeMin = Math.min(minWidth, maxWidth);
  return Math.round(Math.max(safeMin, Math.min(maxWidth, width)));
}

export function resolveDrawerContentWidth(options: DrawerWidthOptions): number {
  const { viewportWidth, size, contentWidth, userOverrideWidth } = options;
  const maxWidth = resolveDrawerMaxWidth(viewportWidth);
  const mode = resolvePanelMode(viewportWidth);

  if (mode === 'mobile') {
    return viewportWidth;
  }

  if (typeof userOverrideWidth === 'number' && Number.isFinite(userOverrideWidth) && userOverrideWidth > 0) {
    return clampDrawerWidth(userOverrideWidth, viewportWidth);
  }

  const baseline = DRAWER_SIZE_BASELINES[size] ?? DRAWER_SIZE_BASELINES.md;
  const measured =
    typeof contentWidth === 'number' && Number.isFinite(contentWidth) && contentWidth > 0
      ? Math.ceil(contentWidth)
      : 0;

  let target = measured > 0 ? measured : baseline;
  if (size !== 'auto') {
    target = Math.max(baseline, measured);
  }

  // On desktop, avoid opening wider than the comfortable viewport ceiling by default
  // while still letting users drag wider if they want.
  const defaultCeiling =
    mode === 'tablet'
      ? Math.round(viewportWidth * 0.92)
      : Math.min(maxWidth, Math.max(680, Math.round(viewportWidth * 0.86)));

  const safeMin = Math.min(DRAWER_MIN_WIDTH, defaultCeiling);
  return Math.round(Math.max(safeMin, Math.min(defaultCeiling, target)));
}

export function resolveDrawerResizeWidth(
  startWidth: number,
  startClientX: number,
  currentClientX: number,
  viewportWidth: number,
): number {
  const deltaX = startClientX - currentClientX;
  return clampDrawerWidth(startWidth + deltaX, viewportWidth);
}

/**
 * Computes how much right padding the workspace should reserve when a docked
 * drawer is open. If a drawer is wide enough that pushing would crush the
 * workspace content area below a readable width, return 0 so the drawer
 * smoothly floats over the workspace instead of breaking table columns.
 */
export function resolveWorkspacePushWidth(
  drawerWidth: number,
  viewportWidth: number,
  sidebarWidth = DRAWER_DEFAULT_SIDEBAR_WIDTH,
): number {
  if (viewportWidth < DESKTOP_SPLIT_MIN_WIDTH) {
    return 0;
  }
  const availableForWorkspace = viewportWidth - sidebarWidth - drawerWidth - DRAWER_RIGHT_GAP;
  if (availableForWorkspace < DRAWER_COMFORTABLE_WORKSPACE_MIN) {
    return 0;
  }
  return drawerWidth + DRAWER_RIGHT_GAP;
}

