import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  DRAWER_MIN_WIDTH,
  DrawerSize,
  PanelPresentation,
  clampDrawerWidth,
  normalizePresentation,
  resolveDrawerContentWidth,
  resolveDrawerMaxWidth,
  resolveDrawerResizeWidth,
  resolveOverlayKind,
} from '../../../core/state/panel-state.rules';
import { PanelStateService } from '../../../core/state/panel-state.service';
import { handleFocusTrapKeydown } from '../../utils/focus-trap';

@Component({
  selector: 'er-detail-drawer',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (open) {
      @if (isBlocking()) {
        <div
          class="er-drawer-backdrop"
          [class.er-drawer-backdrop--modal]="isModal()"
          (click)="onBackdropClick()"
          aria-hidden="true"
        ></div>
      }

      <aside
        #drawerPanel
        class="er-drawer-panel d-flex flex-column"
        [class.er-drawer-panel--modal]="isModal() && !isMobile()"
        [class.er-drawer-panel--modal-sm]="isModal() && !isMobile() && size === 'sm'"
        [class.er-drawer-panel--modal-md]="isModal() && !isMobile() && (size === 'md' || size === 'auto')"
        [class.er-drawer-panel--modal-lg]="isModal() && !isMobile() && size === 'lg'"
        [class.er-drawer-panel--modal-xl]="isModal() && !isMobile() && size === 'xl'"
        [class.er-drawer-panel--modal-xxl]="isModal() && !isMobile() && size === 'xxl'"
        [class.er-drawer-panel--docked]="!isModal() && !isBlocking()"
        [class.er-drawer-panel--floating]="!isModal() && !isBlocking() && isFloating()"
        [class.er-drawer-panel--tablet]="!isModal() && isTablet()"
        [class.er-drawer-panel--mobile]="isMobile()"
        [class.er-drawer-panel--resizing]="isResizing()"
        [class.er-drawer-panel--hidden-by-confirm]="coveredByConfirm()"
        [style.width.px]="!isModal() && !isMobile() ? computedWidthPx() : null"
        [attr.role]="isBlocking() ? 'dialog' : 'region'"
        [attr.aria-modal]="isBlocking() ? 'true' : null"
        [attr.aria-labelledby]="titleId"
        [attr.data-presentation]="isModal() ? 'modal' : 'drawer'"
        [attr.data-drawer-width]="!isModal() && !isMobile() ? computedWidthPx() : null"
        tabindex="-1"
      >
        @if (canResize()) {
          <div
            class="er-drawer-resize-handle"
            [class.is-active]="isResizing()"
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize detail drawer"
            [attr.aria-valuemin]="minWidthPx()"
            [attr.aria-valuemax]="maxWidthPx()"
            [attr.aria-valuenow]="computedWidthPx()"
            [attr.title]="'Drag to resize · Double-click to fit content'"
            tabindex="0"
            (pointerdown)="onResizePointerDown($event)"
            (dblclick)="resetWidthToContent()"
            (keydown)="onResizeKeydown($event)"
          >
            <span class="er-drawer-resize-grip" aria-hidden="true"></span>
            @if (isResizing()) {
              <span class="er-drawer-resize-badge" aria-hidden="true">
                {{ computedWidthPx() }} px
              </span>
            }
          </div>
        }

        <div class="er-drawer-surface d-flex flex-column">
          <div class="er-drawer-header d-flex align-items-start justify-content-between gap-3">
            <div class="d-flex align-items-start gap-2 min-w-0 flex-grow-1">
              @if (showBack) {
                <button
                  type="button"
                  class="er-icon-tile-btn flex-shrink-0"
                  [attr.aria-label]="backAriaLabel"
                  (click)="backClicked.emit()"
                >
                  <i class="fi fi-rr-arrow-left" aria-hidden="true"></i>
                </button>
              }
              <div class="min-w-0 flex-grow-1">
                @if (stepLabel) {
                  <div class="er-drawer-step-label">
                    {{ stepLabel }}
                  </div>
                }
                <h2 [id]="titleId" class="er-drawer-title mb-0">{{ title }}</h2>
                @if (subtitle && !stepLabel) {
                  <div class="er-drawer-subtitle">
                    {{ subtitle }}
                  </div>
                }
              </div>
            </div>
            <div class="d-flex align-items-center gap-2 flex-shrink-0">
              @if (canResize() && hasUserOverride()) {
                <button
                  type="button"
                  class="er-icon-tile-btn er-drawer-reset-btn"
                  aria-label="Reset drawer width to fit content"
                  title="Reset width to fit content"
                  (click)="resetWidthToContent()"
                >
                  <i class="fi fi-rr-compress-alt" aria-hidden="true"></i>
                </button>
              }
              <button
                type="button"
                class="er-icon-tile-btn flex-shrink-0"
                [attr.aria-label]="closeAriaLabel"
                (click)="requestClose()"
              >
                <i class="fi fi-rr-cross-small" aria-hidden="true"></i>
              </button>
            </div>
          </div>

          @if (progressPercent !== null) {
            <div class="er-linear-progress-track" aria-hidden="true">
              <div
                class="er-linear-progress-fill"
                [style.width.%]="progressPercent"
              ></div>
            </div>
          }

          <div #drawerBody class="er-drawer-body flex-grow-1 overflow-auto">
            <ng-content></ng-content>
          </div>

          <div class="er-drawer-footer d-flex flex-wrap align-items-center justify-content-end gap-2">
            <ng-content select="[drawer-footer]"></ng-content>
          </div>
        </div>
      </aside>
    }
  `,
  styles: [
    `
      @keyframes er-panel-slide-in {
        from {
          transform: translateX(100%);
          opacity: 0.92;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }

      @keyframes er-modal-pop-in {
        from {
          opacity: 0.94;
          transform: translate(-50%, -49%) scale(0.988);
        }
        to {
          opacity: 1;
          transform: translate(-50%, -50%) scale(1);
        }
      }

      .er-drawer-backdrop {
        position: fixed;
        inset: 0;
        background-color: var(--er-backdrop);
        z-index: var(--er-z-backdrop);
      }

      .er-drawer-backdrop--modal {
        backdrop-filter: blur(2px);
        -webkit-backdrop-filter: blur(2px);
      }

      .er-drawer-panel {
        position: fixed;
        top: var(--er-panel-top, 18px);
        right: 18px;
        bottom: var(--er-panel-bottom, 18px);
        width: clamp(380px, 39vw, 1180px);
        background-color: var(--er-bg-surface);
        border: 1px solid var(--er-border);
        border-radius: var(--er-radius-panel);
        box-shadow: var(--er-shadow-sm);
        z-index: var(--er-z-drawer);
        outline: none;
        overflow: visible;
        animation: er-panel-slide-in 0.2s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .er-drawer-surface {
        width: 100%;
        height: 100%;
        min-height: 0;
        border-radius: inherit;
        overflow: hidden;
        background-color: var(--er-bg-surface);
      }

      .er-drawer-panel--docked {
        top: var(--er-panel-top, 18px);
        right: 18px;
        bottom: var(--er-panel-bottom, 18px);
        transition: box-shadow 0.18s ease;
      }

      .er-drawer-panel--floating {
        border-color: var(--er-border-strong);
        box-shadow: var(--er-shadow-drawer);
      }

      .er-drawer-panel--resizing {
        transition: none !important;
        user-select: none;
      }

      .er-drawer-panel--tablet {
        top: 0;
        right: 0;
        bottom: 0;
        left: auto;
        height: 100dvh;
        border: 0;
        border-left: 1px solid var(--er-border);
        border-radius: var(--er-radius-panel) 0 0 var(--er-radius-panel);
        box-shadow: var(--er-shadow-drawer);
      }

      .er-drawer-panel--mobile {
        top: 0;
        right: 0;
        bottom: 0;
        left: 0;
        width: 100vw;
        height: 100dvh;
        border: 0;
        border-radius: 0;
        box-shadow: none;
      }

      .er-drawer-panel--modal {
        position: fixed;
        top: 50%;
        left: 50%;
        right: auto;
        bottom: auto;
        transform: translate(-50%, -50%);
        max-height: calc(100dvh - 48px);
        width: min(620px, calc(100vw - 32px));
        border: 1px solid var(--er-border);
        border-radius: 20px;
        box-shadow: 0 22px 54px rgba(15, 23, 42, 0.2);
        overflow: hidden;
        animation: er-modal-pop-in 0.18s cubic-bezier(0.22, 1, 0.36, 1);

        .er-drawer-surface {
          height: auto;
          max-height: calc(100dvh - 48px);
          flex: 1 1 auto;
          min-height: 0;
        }

        .er-drawer-body {
          min-height: 0;
          overflow-y: auto;
          flex: 1 1 auto;
        }
      }

      .er-drawer-panel--modal-sm {
        width: min(460px, calc(100vw - 32px));
      }

      .er-drawer-panel--modal-md {
        width: min(620px, calc(100vw - 32px));
      }

      .er-drawer-panel--modal-lg {
        width: min(780px, calc(100vw - 40px));
      }

      .er-drawer-panel--modal-xl {
        width: min(1040px, calc(100vw - 48px));
      }

      .er-drawer-panel--modal-xxl {
        width: min(1260px, calc(100vw - 48px));
      }

      .er-drawer-panel--hidden-by-confirm {
        pointer-events: none;
      }

      /* Draggable vertical resize handle straddling left drawer edge */
      .er-drawer-resize-handle {
        position: absolute;
        top: 12px;
        bottom: 12px;
        left: -7px;
        width: 14px;
        cursor: col-resize;
        touch-action: none;
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 6;
        outline: none;
        border-radius: 999px;
      }

      .er-drawer-resize-grip {
        width: 4px;
        height: 44px;
        border-radius: 999px;
        background-color: var(--er-border-strong);
        transition: background-color 0.14s ease, height 0.14s ease, width 0.14s ease,
          box-shadow 0.14s ease;
      }

      .er-drawer-resize-handle:hover .er-drawer-resize-grip,
      .er-drawer-resize-handle:focus-visible .er-drawer-resize-grip,
      .er-drawer-resize-handle.is-active .er-drawer-resize-grip {
        background-color: var(--er-primary);
        width: 5px;
        height: 68px;
      }

      .er-drawer-resize-handle:focus-visible .er-drawer-resize-grip {
        box-shadow: var(--er-focus-ring);
      }

      .er-drawer-resize-badge {
        position: absolute;
        right: 18px;
        top: 50%;
        transform: translateY(-50%);
        padding: 0.2rem 0.55rem;
        border-radius: var(--er-radius-xs);
        background-color: var(--er-ink);
        color: var(--er-ink-inverse);
        font-size: 0.75rem;
        font-weight: var(--er-fw-semibold);
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        pointer-events: none;
        box-shadow: var(--er-shadow-sm);
      }

      .er-drawer-reset-btn {
        color: var(--er-ink-muted);
      }

      .er-drawer-header {
        padding: 0.95rem 1.25rem;
        border-bottom: 1px solid var(--er-border);
        background-color: var(--er-bg-surface);
        flex-shrink: 0;
      }

      .er-drawer-step-label {
        font-size: var(--er-fs-sm);
        font-weight: var(--er-fw-semibold);
        color: var(--er-primary);
        margin-bottom: 0.15rem;
        letter-spacing: 0.01em;
      }

      .er-drawer-subtitle {
        font-size: var(--er-fs-sm);
        font-weight: var(--er-fw-regular);
        color: var(--er-ink-muted);
        margin-top: 0.2rem;
        line-height: 1.4;
      }

      .er-drawer-title {
        font-size: var(--er-fs-lg);
        font-weight: var(--er-fw-semibold);
        color: var(--er-ink);
        line-height: var(--er-lh-heading);
      }

      .er-drawer-body {
        padding: 1.15rem 1.25rem;
        -webkit-overflow-scrolling: touch;
      }

      .er-drawer-footer {
        padding: 0.85rem 1.25rem;
        border-top: 1px solid var(--er-border);
        background-color: var(--er-bg-subtle);
        flex-shrink: 0;
      }

      .er-drawer-footer:empty {
        display: none !important;
      }

      @media (max-width: 760px) {
        .er-drawer-header {
          width: 100%;
          max-width: 100%;
          overflow: hidden;
          min-height: 56px;
          padding: calc(0.55rem + env(safe-area-inset-top, 0px)) 0.85rem 0.55rem;
          align-items: center !important;
          gap: 0.5rem !important;
          position: sticky;
          top: 0;
          z-index: 2;
          background: rgba(255, 255, 255, 0.96);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
        }

        .er-drawer-header > div:first-child {
          flex: 1 1 0;
          min-width: 0;
          overflow: hidden;
        }

        .er-drawer-header > div:first-child > div {
          flex: 1 1 0;
          min-width: 0;
          overflow: hidden;
        }

        .er-drawer-header .er-icon-tile-btn {
          width: 40px;
          height: 40px;
          min-width: 40px;
          min-height: 40px;
          border-radius: 12px;
        }

        .er-drawer-step-label {
          font-size: 0.75rem;
          line-height: 1.2;
          margin-bottom: 1px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .er-drawer-title {
          font-size: 1.05rem;
          line-height: 1.25;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .er-drawer-subtitle {
          font-size: 0.75rem;
          line-height: 1.25;
          margin-top: 1px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .er-drawer-body {
          padding: 0.9rem 0.95rem 1.5rem;
          overscroll-behavior: contain;
          background-color: var(--er-bg-page);

          ::ng-deep .form-control,
          ::ng-deep .form-select,
          ::ng-deep textarea {
            font-size: 1rem;
            min-height: 46px;
            border-radius: 10px;
          }
        }

        .er-drawer-footer {
          padding: 0.6rem 0.85rem calc(0.65rem + env(safe-area-inset-bottom, 0px));
          display: flex;
          flex-wrap: nowrap;
          align-items: center;
          gap: 0.5rem;
          background: rgba(255, 255, 255, 0.96);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          box-shadow: 0 -4px 16px rgba(15, 23, 42, 0.06);

          ::ng-deep .er-assess-drawer-footer {
            display: flex;
            flex-wrap: nowrap;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            width: 100%;
          }

          ::ng-deep .er-assess-footer-meta {
            display: flex;
            align-items: center;
            gap: 6px;
            flex: 0 0 auto;
          }

          ::ng-deep .er-assess-footer-status {
            display: none;
          }

          ::ng-deep .er-assess-footer-actions {
            display: flex;
            align-items: center;
            gap: 8px;
            flex: 1 1 auto;
            justify-content: flex-end;
            margin-left: 0 !important;
          }

          ::ng-deep .er-assess-footer-cancel {
            display: none;
          }

          ::ng-deep .er-assess-footer-actions er-button {
            flex: 1 1 auto;
          }

          ::ng-deep > er-button,
          ::ng-deep > button {
            flex: 1 1 0;
          }

          ::ng-deep er-button button,
          ::ng-deep > button {
            width: 100%;
            min-height: 46px;
            padding: 0 14px;
            border-radius: 12px;
            font-size: 0.875rem;
            justify-content: center;
            white-space: nowrap;
          }
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .er-drawer-panel,
        .er-drawer-panel--modal {
          animation: none;
        }
      }
    `,
  ],
})
export class DetailDrawerComponent implements OnChanges, OnDestroy {
  private readonly panelState = inject(PanelStateService);

  @Input() open = false;
  @Input({ required: true }) title = '';
  @Input() subtitle = '';
  @Input() stepLabel = '';
  @Input() progressPercent: number | null = null;
  @Input() size: DrawerSize = 'md';
  /**
   * Unified input presentation:
   * - `'drawer'` (or legacy `'panel'`): right-side resizable detail drawer for table inputs & inspectors.
   * - `'modal'`: centered dialog for standalone workflows, configuration checklists, and wizards.
   */
  @Input() presentation: PanelPresentation = 'drawer';
  /** Allows disabling drag-to-resize on a specific drawer when needed. */
  @Input() resizable = true;
  /** Optional explicit width hint (in px) derived from drawer content before DOM measurement. */
  @Input() contentWidthHint: number | null = null;
  /** Optional storage key so user-adjusted width persists for this drawer type. */
  @Input() resizeKey = '';
  /** Optional content key; changing it re-measures the content-based default width. */
  @Input() contentKey = '';
  @Input() closeOnEscape = true;
  @Input() closeAriaLabel = 'Close panel';
  @Input() showBack = false;
  @Input() backAriaLabel = 'Go back';

  @Output() closed = new EventEmitter<void>();
  @Output() backClicked = new EventEmitter<void>();
  @Output() widthChanged = new EventEmitter<number>();

  @ViewChild('drawerPanel') private drawerPanel?: ElementRef<HTMLElement>;
  @ViewChild('drawerBody') private drawerBody?: ElementRef<HTMLElement>;

  private readonly overlayId = `er-panel-${Math.random().toString(36).slice(2, 9)}`;
  readonly titleId = `er-drawer-title-${Math.random().toString(36).slice(2, 8)}`;
  private previouslyFocused: HTMLElement | null = null;
  private isRegistered = false;
  private registeredKind: 'editor' | 'modal' | null = null;
  private measureRaf: number | null = null;
  private dragStartX = 0;
  private dragStartWidth = 540;
  private activePointerId: number | null = null;

  private readonly measuredContentWidthSignal = signal<number | null>(null);
  private readonly userWidthOverrideSignal = signal<number | null>(null);
  private readonly isResizingSignal = signal<boolean>(false);
  private readonly presentationSignal = signal<PanelPresentation>('drawer');
  private readonly sizeSignal = signal<DrawerSize>('md');
  private readonly contentWidthHintSignal = signal<number | null>(null);
  private readonly resizableSignal = signal<boolean>(true);

  protected readonly isModal = computed(
    () => normalizePresentation(this.presentationSignal()) === 'modal',
  );
  protected readonly isMobile = computed(() => this.panelState.mode() === 'mobile');
  protected readonly isTablet = computed(() => this.panelState.mode() === 'tablet');
  protected readonly isBlocking = computed(
    () => this.isModal() || this.panelState.mode() !== 'docked',
  );
  protected readonly isFloating = computed(() => this.panelState.isDockedFloating());
  protected readonly canResize = computed(
    () => !this.isModal() && !this.isMobile() && this.resizableSignal(),
  );
  protected readonly isResizing = this.isResizingSignal.asReadonly();
  protected readonly hasUserOverride = computed(() => this.userWidthOverrideSignal() !== null);
  protected readonly minWidthPx = computed(() => DRAWER_MIN_WIDTH);
  protected readonly maxWidthPx = computed(() =>
    resolveDrawerMaxWidth(this.panelState.viewportWidth()),
  );
  protected readonly computedWidthPx = computed(() => {
    const viewportWidth = this.panelState.viewportWidth();
    const contentWidth = this.resolvePreferredContentWidth();
    return resolveDrawerContentWidth({
      viewportWidth,
      size: this.sizeSignal(),
      contentWidth,
      userOverrideWidth: this.userWidthOverrideSignal(),
    });
  });
  protected readonly coveredByConfirm = computed(
    () => this.panelState.hasConfirmOpen() && !this.panelState.isTop(this.overlayId),
  );

  private readonly onWindowPointerMove = (event: PointerEvent) => {
    if (!this.isResizingSignal()) {
      return;
    }
    if (this.activePointerId !== null && event.pointerId !== this.activePointerId) {
      return;
    }
    const nextWidth = resolveDrawerResizeWidth(
      this.dragStartWidth,
      this.dragStartX,
      event.clientX,
      window.innerWidth,
    );
    this.userWidthOverrideSignal.set(nextWidth);
    this.panelState.setDrawerWidth(this.overlayId, nextWidth);
    this.widthChanged.emit(nextWidth);
  };

  private readonly onWindowPointerUp = (event: PointerEvent) => {
    if (!this.isResizingSignal()) {
      return;
    }
    if (this.activePointerId !== null && event.pointerId !== this.activePointerId) {
      return;
    }
    this.finishDrag();
  };

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['presentation']) {
      this.presentationSignal.set(this.presentation);
    }
    if (changes['size']) {
      this.sizeSignal.set(this.size);
    }
    if (changes['contentWidthHint']) {
      this.contentWidthHintSignal.set(this.contentWidthHint);
    }
    if (changes['resizable']) {
      this.resizableSignal.set(this.resizable);
    }

    if (changes['resizeKey'] && this.open && !this.isModal()) {
      this.userWidthOverrideSignal.set(this.readSavedWidthOverride());
    }

    if (changes['open']) {
      if (this.open) {
        this.registerOverlay();
        this.previouslyFocused =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;

        if (!this.isModal()) {
          this.userWidthOverrideSignal.set(this.readSavedWidthOverride());
          this.measuredContentWidthSignal.set(null);
          this.syncPanelWidthToService();
          this.scheduleContentMeasure();
        }

        window.setTimeout(() => {
          this.panelState.requestMeasure();
          this.drawerPanel?.nativeElement.focus();
        }, 0);
      } else {
        this.finishDrag(false);
        this.cancelMeasure();
        this.unregisterOverlay();
        if (!changes['open'].firstChange && this.previouslyFocused) {
          const toRestore = this.previouslyFocused;
          this.previouslyFocused = null;
          window.setTimeout(() => toRestore.focus(), 0);
        }
      }
      return;
    }

    if (this.open && changes['presentation'] && !changes['presentation'].firstChange) {
      this.registerOverlay();
    }

    if (
      this.open &&
      !this.isModal() &&
      (changes['size'] || changes['contentKey'] || changes['contentWidthHint'])
    ) {
      if (changes['contentKey'] && !changes['contentKey'].firstChange) {
        this.userWidthOverrideSignal.set(this.readSavedWidthOverride());
      }
      this.measuredContentWidthSignal.set(null);
      this.syncPanelWidthToService();
      this.scheduleContentMeasure();
    }
  }

  ngOnDestroy(): void {
    this.finishDrag(false);
    this.cancelMeasure();
    this.unregisterOverlay();
  }

  @HostListener('document:keydown', ['$event'])
  onDocumentKeydown(event: KeyboardEvent): void {
    if (!this.open || !this.panelState.isTop(this.overlayId)) {
      return;
    }
    if (event.key === 'Escape' && this.closeOnEscape) {
      event.stopPropagation();
      this.requestClose();
      return;
    }
    if (event.key === 'Tab' && this.isBlocking()) {
      handleFocusTrapKeydown(event, this.drawerPanel?.nativeElement);
    }
  }

  onBackdropClick(): void {
    if (this.panelState.isTop(this.overlayId)) {
      this.requestClose();
    }
  }

  onResizePointerDown(event: PointerEvent): void {
    if (!this.canResize() || event.button !== 0) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();

    this.dragStartX = event.clientX;
    this.dragStartWidth = this.computedWidthPx();
    this.activePointerId = event.pointerId;
    this.isResizingSignal.set(true);
    this.panelState.setResizing(true);

    window.addEventListener('pointermove', this.onWindowPointerMove);
    window.addEventListener('pointerup', this.onWindowPointerUp);
    window.addEventListener('pointercancel', this.onWindowPointerUp);
  }

  onResizeKeydown(event: KeyboardEvent): void {
    if (!this.canResize()) {
      return;
    }
    const step = event.shiftKey ? 64 : 24;
    let nextWidth: number | null = null;
    if (event.key === 'ArrowLeft') {
      nextWidth = this.computedWidthPx() + step;
    } else if (event.key === 'ArrowRight') {
      nextWidth = this.computedWidthPx() - step;
    } else if (event.key === 'Home') {
      nextWidth = this.minWidthPx();
    } else if (event.key === 'End') {
      nextWidth = this.maxWidthPx();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.resetWidthToContent();
      return;
    }
    if (nextWidth !== null) {
      event.preventDefault();
      const clamped = clampDrawerWidth(nextWidth, window.innerWidth);
      this.userWidthOverrideSignal.set(clamped);
      this.panelState.setDrawerWidth(this.overlayId, clamped);
      this.persistWidthOverride(clamped);
      this.widthChanged.emit(clamped);
    }
  }

  resetWidthToContent(): void {
    this.userWidthOverrideSignal.set(null);
    const key = this.effectiveResizeKey();
    if (key) {
      this.panelState.clearSavedWidth(key);
    }
    this.measuredContentWidthSignal.set(null);
    this.syncPanelWidthToService();
    this.scheduleContentMeasure();
    window.setTimeout(() => {
      this.widthChanged.emit(this.computedWidthPx());
    }, 0);
  }

  requestClose(): void {
    this.closed.emit();
  }

  private resolvePreferredContentWidth(): number | null {
    const measured = this.measuredContentWidthSignal();
    const hint = this.contentWidthHintSignal();
    if (measured !== null && hint !== null) {
      return Math.max(measured, hint);
    }
    return measured ?? hint;
  }

  private registerOverlay(): void {
    const desiredKind = resolveOverlayKind(this.presentationSignal());
    if (this.isRegistered && this.registeredKind === desiredKind) {
      return;
    }
    this.panelState.register(this.overlayId, desiredKind);
    this.isRegistered = true;
    this.registeredKind = desiredKind;
  }

  private unregisterOverlay(): void {
    if (this.isRegistered) {
      this.panelState.unregister(this.overlayId);
      this.isRegistered = false;
      this.registeredKind = null;
    }
  }

  private effectiveResizeKey(): string {
    if (this.resizeKey.trim()) {
      return this.resizeKey.trim();
    }
    if (this.contentKey.trim()) {
      return this.contentKey.trim();
    }
    return '';
  }

  private readSavedWidthOverride(): number | null {
    const key = this.effectiveResizeKey();
    return key ? this.panelState.getSavedWidth(key) : null;
  }

  private persistWidthOverride(widthPx: number): void {
    const key = this.effectiveResizeKey();
    if (key) {
      this.panelState.saveWidth(key, widthPx);
    }
  }

  private syncPanelWidthToService(): void {
    if (!this.open || this.isModal()) {
      return;
    }
    this.panelState.setDrawerWidth(this.overlayId, this.computedWidthPx());
  }

  private finishDrag(save = true): void {
    const wasResizing = this.isResizingSignal();
    this.isResizingSignal.set(false);
    this.activePointerId = null;
    window.removeEventListener('pointermove', this.onWindowPointerMove);
    window.removeEventListener('pointerup', this.onWindowPointerUp);
    window.removeEventListener('pointercancel', this.onWindowPointerUp);
    if (wasResizing) {
      this.panelState.setResizing(false);
      if (save) {
        const finalWidth = this.userWidthOverrideSignal();
        if (finalWidth !== null) {
          this.persistWidthOverride(finalWidth);
        }
      }
      this.panelState.requestMeasure();
    }
  }

  private cancelMeasure(): void {
    if (typeof window !== 'undefined' && this.measureRaf !== null) {
      window.cancelAnimationFrame(this.measureRaf);
      this.measureRaf = null;
    }
  }

  private scheduleContentMeasure(): void {
    if (typeof window === 'undefined') {
      return;
    }
    this.cancelMeasure();
    // Double rAF lets Angular finish projecting dynamic table content before reading widths
    this.measureRaf = window.requestAnimationFrame(() => {
      this.measureRaf = window.requestAnimationFrame(() => {
        this.measureRaf = null;
        this.measureContentIdealWidth();
      });
    });
  }

  private measureContentIdealWidth(): void {
    if (!this.open || this.isModal() || this.isMobile()) {
      return;
    }
    const bodyEl = this.drawerBody?.nativeElement;
    if (!bodyEl) {
      return;
    }

    const bodyStyle = window.getComputedStyle(bodyEl);
    const padX =
      (parseFloat(bodyStyle.paddingLeft) || 20) +
      (parseFloat(bodyStyle.paddingRight) || 20) +
      4; // Account for panel border + scrollbar comfort

    let widest = 0;

    // Inspect explicit hints inside projected content
    bodyEl.querySelectorAll<HTMLElement>('[data-drawer-ideal-width]').forEach((el) => {
      const hint = Number(el.getAttribute('data-drawer-ideal-width'));
      if (Number.isFinite(hint) && hint > 0) {
        widest = Math.max(widest, hint);
      }
    });

    // Inspect tables inside the drawer (their CSS min-width or natural scrollWidth)
    bodyEl.querySelectorAll<HTMLElement>('table').forEach((table) => {
      const tableStyle = window.getComputedStyle(table);
      const cssMin = parseFloat(tableStyle.minWidth);
      if (Number.isFinite(cssMin) && cssMin > 0) {
        widest = Math.max(widest, cssMin + padX);
      }
      const naturalScroll = table.scrollWidth;
      if (Number.isFinite(naturalScroll) && naturalScroll > 0) {
        widest = Math.max(widest, naturalScroll + padX);
      }
    });

    // Respect scrollable horizontal containers inside the drawer body
    const bodyOverflow = bodyEl.scrollWidth;
    if (Number.isFinite(bodyOverflow) && bodyOverflow > bodyEl.clientWidth + 8) {
      widest = Math.max(widest, bodyOverflow + 8);
    }

    if (widest > 0) {
      this.measuredContentWidthSignal.set(Math.ceil(widest));
      this.syncPanelWidthToService();
    }
  }
}
