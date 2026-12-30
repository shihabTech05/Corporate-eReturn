import { Injectable, computed, effect, signal } from '@angular/core';
import {
  DRAWER_DEFAULT_SIDEBAR_WIDTH,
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
  resolveWorkspacePushWidth,
} from './panel-state.rules';

const DRAWER_WIDTHS_STORAGE_KEY = 'er.drawerWidths.v1';

@Injectable({ providedIn: 'root' })
export class PanelStateService {
  private readonly stackSignal = signal<readonly PanelOverlayEntry[]>([]);
  private readonly viewportWidthSignal = signal<number>(
    typeof window !== 'undefined' ? window.innerWidth : 1440,
  );
  private readonly drawerWidthsMap = new Map<string, number>();
  private readonly savedWidths = new Map<string, number>();
  private readonly activeDrawerWidthSignal = signal<number | null>(null);
  private readonly isResizingSignal = signal<boolean>(false);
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
  readonly dockedWidthPx = computed<number>(
    () => this.activeDrawerWidthSignal() ?? resolveDockedPanelWidth(this.viewportWidthSignal()),
  );
  readonly isResizing = this.isResizingSignal.asReadonly();
  readonly isDockedFloating = computed<boolean>(() => {
    if (!this.hasDockedPanel()) {
      return false;
    }
    return this.resolveCurrentPushWidth(this.dockedWidthPx()) === 0;
  });

  constructor() {
    this.hydrateSavedWidths();

    if (typeof window !== 'undefined') {
      window.addEventListener('resize', this.boundMeasure, { passive: true });
      window.addEventListener('scroll', this.boundMeasure, { passive: true });
      this.syncLayoutMetrics();
    }

    effect(() => {
      const docked = this.hasDockedPanel();
      const blocking = this.hasBlockingPanel();
      const width = this.dockedWidthPx();
      const resizing = this.isResizingSignal();
      if (typeof document === 'undefined') {
        return;
      }
      const root = document.documentElement;
      const pushWidth = docked ? this.resolveCurrentPushWidth(width) : 0;
      root.classList.toggle('er-has-right-panel', docked);
      root.classList.toggle('er-has-blocking-panel', blocking);
      root.classList.toggle('er-is-resizing-panel', resizing);
      root.classList.toggle('er-right-panel-floating', docked && pushWidth === 0);
      root.style.setProperty('--er-panel-width', `${width}px`);
      root.style.setProperty('--er-panel-push-width', `${pushWidth}px`);

      if (docked) {
        this.scheduleMeasure();
      }
    });
  }

  register(id: string, kind: 'editor' | 'modal' | 'confirm'): void {
    this.stackSignal.update((current) => pushOverlay(current, { id, kind }));
    this.syncActiveDrawerWidth();
    this.scheduleMeasure();
  }

  unregister(id: string): void {
    this.stackSignal.update((current) => removeOverlay(current, id));
    this.drawerWidthsMap.delete(id);
    this.syncActiveDrawerWidth();
    this.scheduleMeasure();
  }

  setDrawerWidth(id: string, widthPx: number): void {
    this.drawerWidthsMap.set(id, Math.round(widthPx));
    this.syncActiveDrawerWidth();
  }

  getSavedWidth(key: string): number | null {
    if (!key) {
      return null;
    }
    const saved = this.savedWidths.get(key);
    return typeof saved === 'number' && Number.isFinite(saved) && saved > 0 ? saved : null;
  }

  saveWidth(key: string, widthPx: number): void {
    if (!key) {
      return;
    }
    this.savedWidths.set(key, Math.round(widthPx));
    this.persistSavedWidths();
  }

  clearSavedWidth(key: string): void {
    if (!key) {
      return;
    }
    if (this.savedWidths.delete(key)) {
      this.persistSavedWidths();
    }
  }

  setResizing(active: boolean): void {
    this.isResizingSignal.set(active);
  }

  isTop(id: string): boolean {
    return isTopOverlay(this.stackSignal(), id);
  }

  requestMeasure(): void {
    this.scheduleMeasure();
  }

  private syncActiveDrawerWidth(): void {
    const stack = this.stackSignal();
    for (let i = stack.length - 1; i >= 0; i -= 1) {
      const entry = stack[i];
      if (entry.kind === 'editor') {
        const w = this.drawerWidthsMap.get(entry.id);
        this.activeDrawerWidthSignal.set(typeof w === 'number' ? w : null);
        return;
      }
    }
    this.activeDrawerWidthSignal.set(null);
  }

  private resolveCurrentPushWidth(drawerWidth: number): number {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return resolveWorkspacePushWidth(drawerWidth, this.viewportWidthSignal(), DRAWER_DEFAULT_SIDEBAR_WIDTH);
    }
    const sidebar = document.querySelector(
      'aside.er-sidebar, aside.er-v13-sidebar',
    ) as HTMLElement | null;
    const sidebarWidth = sidebar ? Math.round(sidebar.getBoundingClientRect().width) : 0;
    return resolveWorkspacePushWidth(drawerWidth, window.innerWidth, sidebarWidth);
  }

  private hydrateSavedWidths(): void {
    if (typeof localStorage === 'undefined') {
      return;
    }
    try {
      const raw = localStorage.getItem(DRAWER_WIDTHS_STORAGE_KEY);
      if (!raw) {
        return;
      }
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'number' && Number.isFinite(v) && v >= 320 && v <= 2400) {
          this.savedWidths.set(k, Math.round(v));
        }
      }
    } catch {
      // Ignore malformed storage data
    }
  }

  private persistSavedWidths(): void {
    if (typeof localStorage === 'undefined') {
      return;
    }
    try {
      const obj: Record<string, number> = {};
      for (const [k, v] of this.savedWidths.entries()) {
        obj[k] = v;
      }
      localStorage.setItem(DRAWER_WIDTHS_STORAGE_KEY, JSON.stringify(obj));
    } catch {
      // Ignore storage quota errors
    }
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
    const width = this.activeDrawerWidthSignal() ?? resolveDockedPanelWidth(window.innerWidth);
    const pushWidth = this.hasDockedPanel() ? this.resolveCurrentPushWidth(width) : 0;
    root.style.setProperty('--er-panel-width', `${width}px`);
    root.style.setProperty('--er-panel-push-width', `${pushWidth}px`);
    root.classList.toggle('er-right-panel-floating', this.hasDockedPanel() && pushWidth === 0);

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

    let bottomOffset = 16;
    if (!this.hasDockedPanel() && footer) {
      const fRect = footer.getBoundingClientRect();
      if (fRect.height > 0 && fRect.top < window.innerHeight) {
        bottomOffset = Math.max(16, Math.round(window.innerHeight - fRect.top) + 12);
      }
    }

    root.style.setProperty('--er-panel-top', `${topOffset}px`);
    root.style.setProperty('--er-panel-bottom', `${bottomOffset}px`);
  }
}

