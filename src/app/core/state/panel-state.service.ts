import { Injectable, computed, effect, signal } from '@angular/core';
import {
  PanelOverlayEntry,
  RightPanelMode,
  hasBlockingOverlay,
  hasDockedEditorOverlay,
  hasModalOverlay,
  isTopOverlay,
  pushOverlay,
  removeOverlay,
  resolveDockedPanelWidth,
  resolvePanelMode,
} from './panel-state.rules';

@Injectable({ providedIn: 'root' })
export class PanelStateService {
  private readonly stackSignal = signal<readonly PanelOverlayEntry[]>([]);
  private readonly viewportWidthSignal = signal<number>(
    typeof window !== 'undefined' ? window.innerWidth : 1440,
  );
  private boundMeasure = () => this.syncLayoutMetrics();
  private measureRaf: number | null = null;

  readonly stack = this.stackSignal.asReadonly();
  readonly viewportWidth = this.viewportWidthSignal.asReadonly();
  readonly mode = computed<RightPanelMode>(() => resolvePanelMode(this.viewportWidthSignal()));
  readonly hasAnyPanel = computed<boolean>(() => this.stackSignal().length > 0);
  readonly hasModalOverlay = computed<boolean>(() => hasModalOverlay(this.stackSignal()));
  readonly hasDockedPanel = computed<boolean>(() =>
    hasDockedEditorOverlay(this.stackSignal(), this.mode()),
  );
  readonly hasBlockingPanel = computed<boolean>(() =>
    hasBlockingOverlay(this.stackSignal(), this.mode()),
  );
  readonly hasConfirmOpen = computed<boolean>(() =>
    this.stackSignal().some((entry) => entry.kind === 'confirm'),
  );
  readonly dockedWidthPx = computed<number>(() =>
    resolveDockedPanelWidth(this.viewportWidthSignal()),
  );

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', this.boundMeasure, { passive: true });
      window.addEventListener('scroll', this.boundMeasure, { passive: true });
      this.syncLayoutMetrics();
    }

    effect(() => {
      const docked = this.hasDockedPanel();
      const blocking = this.hasBlockingPanel();
      const width = this.dockedWidthPx();
      if (typeof document === 'undefined') {
        return;
      }
      const root = document.documentElement;
      root.classList.toggle('er-has-right-panel', docked);
      root.classList.toggle('er-has-blocking-panel', blocking);
      root.style.setProperty('--er-panel-width', `${width}px`);

      if (docked) {
        this.scheduleMeasure();
      }
    });
  }

  register(id: string, kind: 'editor' | 'modal' | 'confirm'): void {
    this.stackSignal.update((current) => pushOverlay(current, { id, kind }));
    this.scheduleMeasure();
  }

  unregister(id: string): void {
    this.stackSignal.update((current) => removeOverlay(current, id));
    this.scheduleMeasure();
  }

  isTop(id: string): boolean {
    return isTopOverlay(this.stackSignal(), id);
  }

  requestMeasure(): void {
    this.scheduleMeasure();
  }

  private scheduleMeasure(): void {
    if (typeof window === 'undefined') {
      return;
    }
    if (this.measureRaf !== null) {
      window.cancelAnimationFrame(this.measureRaf);
    }
    this.measureRaf = window.requestAnimationFrame(() => {
      this.measureRaf = null;
      this.syncLayoutMetrics();
    });
  }

  private syncLayoutMetrics(): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    this.viewportWidthSignal.set(window.innerWidth);
    const root = document.documentElement;
    const width = resolveDockedPanelWidth(window.innerWidth);
    root.style.setProperty('--er-panel-width', `${width}px`);

    if (window.innerWidth < 1024) {
      root.style.setProperty('--er-panel-top', '0px');
      root.style.setProperty('--er-panel-bottom', '0px');
      return;
    }

    const header = document.querySelector(
      '.er-workspace-topbar, .er-ic-topbar, header.er-topbar',
    ) as HTMLElement | null;
    const tabs = document.querySelector(
      '.er-workspace-tabs, .er-ic-tabs-wrap',
    ) as HTMLElement | null;
    const footer = document.querySelector(
      '.er-workspace-footer, .er-ic-footer',
    ) as HTMLElement | null;

    let topOffset = 18;
    if (header) {
      const hRect = header.getBoundingClientRect();
      topOffset = Math.max(16, Math.round(hRect.bottom) + 12);
    }
    if (tabs) {
      const tRect = tabs.getBoundingClientRect();
      if (tRect.height > 0 && tRect.bottom > 0) {
        topOffset = Math.max(topOffset, Math.round(tRect.bottom) + 12);
      }
    }

    let bottomOffset = 18;
    if (footer) {
      const fRect = footer.getBoundingClientRect();
      if (fRect.height > 0 && fRect.top < window.innerHeight) {
        bottomOffset = Math.max(16, Math.round(window.innerHeight - fRect.top) + 12);
      }
    }

    root.style.setProperty('--er-panel-top', `${topOffset}px`);
    root.style.setProperty('--er-panel-bottom', `${bottomOffset}px`);
  }
}
