const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

export interface FocusTrapElementLike {
  focus(): void;
  getAttribute?(name: string): string | null;
  hasAttribute?(name: string): boolean;
  offsetParent?: unknown;
  getClientRects?(): { length: number };
}

export interface FocusTrapContainerLike {
  querySelectorAll(selector: string): ArrayLike<FocusTrapElementLike>;
  contains?(node: unknown): boolean;
}

export function isElementVisibleForFocus(el: FocusTrapElementLike): boolean {
  if (el.hasAttribute?.('disabled') || el.hasAttribute?.('hidden')) {
    return false;
  }
  if (el.getAttribute?.('aria-hidden') === 'true') {
    return false;
  }
  if (el.getClientRects) {
    return el.getClientRects().length > 0;
  }
  return true;
}

export function getFocusableElements(container: FocusTrapContainerLike): FocusTrapElementLike[] {
  const candidates = Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR));
  return candidates.filter((el) => {
    const tabIndex = el.getAttribute?.('tabindex');
    if (tabIndex === '-1') {
      return false;
    }
    return isElementVisibleForFocus(el);
  });
}

export function resolveFocusTrapTarget(params: {
  shiftKey: boolean;
  activeElement: FocusTrapElementLike | null;
  focusables: readonly FocusTrapElementLike[];
  container: FocusTrapElementLike & FocusTrapContainerLike;
}): FocusTrapElementLike | null {
  const { shiftKey, activeElement, focusables, container } = params;
  if (focusables.length === 0) {
    return container;
  }

  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const isInside =
    activeElement === container || (activeElement !== null && !!container.contains?.(activeElement));

  if (!isInside) {
    return shiftKey ? last : first;
  }

  if (activeElement === container) {
    return shiftKey ? last : first;
  }

  if (shiftKey && activeElement === first) {
    return last;
  }

  if (!shiftKey && activeElement === last) {
    return first;
  }

  return null;
}

export function handleFocusTrapKeydown(event: KeyboardEvent, container: HTMLElement | null | undefined): boolean {
  if (event.key !== 'Tab' || !container) {
    return false;
  }

  const focusables = getFocusableElements(container);
  const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const target = resolveFocusTrapTarget({
    shiftKey: event.shiftKey,
    activeElement: active,
    focusables,
    container,
  });

  if (!target) {
    return false;
  }

  event.preventDefault();
  target.focus();
  return true;
}
