export type RightPanelMode = 'docked' | 'tablet' | 'mobile';

export interface PanelOverlayEntry {
  readonly id: string;
  readonly kind: 'editor' | 'modal' | 'confirm';
}

export const DESKTOP_SPLIT_MIN_WIDTH = 1024;
export const MOBILE_PANEL_MAX_WIDTH = 760;

export function resolvePanelMode(viewportWidth: number): RightPanelMode {
  if (viewportWidth >= DESKTOP_SPLIT_MIN_WIDTH) {
    return 'docked';
  }
  if (viewportWidth <= MOBILE_PANEL_MAX_WIDTH) {
    return 'mobile';
  }
  return 'tablet';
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
