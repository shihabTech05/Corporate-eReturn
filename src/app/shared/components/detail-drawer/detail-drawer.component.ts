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
} from '@angular/core';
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
          (click)="onBackdropClick()"
          aria-hidden="true"
        ></div>
      }
      <aside
        #drawerPanel
        class="er-drawer-panel d-flex flex-column"
        [class.er-drawer-panel--docked]="!isBlocking()"
        [class.er-drawer-panel--tablet]="isTablet()"
        [class.er-drawer-panel--mobile]="isMobile()"
        [class.er-drawer-panel--wide]="size === 'lg'"
        [class.er-drawer-panel--xl]="size === 'xl'"
        [class.er-drawer-panel--xxl]="size === 'xxl'"
        [class.er-drawer-panel--hidden-by-confirm]="coveredByConfirm()"
        [attr.role]="isBlocking() ? 'dialog' : 'region'"
        [attr.aria-modal]="isBlocking() ? 'true' : null"
        [attr.aria-labelledby]="titleId"
        tabindex="-1"
      >
        <div class="er-drawer-header d-flex align-items-start justify-content-between gap-3">
          <div class="d-flex align-items-start gap-2 min-w-0 flex-grow-1">
            @if (showBack) {
              <button
                type="button"
                class="er-icon-tile-btn flex-shrink-0"
                [attr.aria-label]="backAriaLabel"
                (click)="backClicked.emit()"
              >
                <i class="bi bi-arrow-left" aria-hidden="true"></i>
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
          <button
            type="button"
            class="er-icon-tile-btn flex-shrink-0"
            [attr.aria-label]="closeAriaLabel"
            (click)="requestClose()"
          >
            <i class="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>

        @if (progressPercent !== null) {
          <div class="er-linear-progress-track" aria-hidden="true">
            <div
              class="er-linear-progress-fill"
              [style.width.%]="progressPercent"
            ></div>
          </div>
        }

        <div class="er-drawer-body flex-grow-1 overflow-auto">
          <ng-content></ng-content>
        </div>

        <div class="er-drawer-footer d-flex flex-wrap align-items-center justify-content-end gap-2">
          <ng-content select="[drawer-footer]"></ng-content>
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

      .er-drawer-backdrop {
        position: fixed;
        inset: 0;
        background-color: var(--er-backdrop);
        z-index: var(--er-z-backdrop);
      }

      .er-drawer-panel {
        position: fixed;
        top: var(--er-panel-top, 18px);
        right: 18px;
        bottom: var(--er-panel-bottom, 18px);
        width: var(--er-panel-width, clamp(440px, 39vw, 680px));
        background-color: var(--er-bg-surface);
        border: 1px solid var(--er-border);
        border-radius: var(--er-radius-panel);
        box-shadow: var(--er-shadow-sm);
        z-index: var(--er-z-drawer);
        outline: none;
        overflow: hidden;
        animation: er-panel-slide-in 0.2s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .er-drawer-panel--docked {
        top: var(--er-panel-top, 18px);
        right: 18px;
        bottom: var(--er-panel-bottom, 18px);
        width: var(--er-panel-width, clamp(440px, 39vw, 680px));
      }

      .er-drawer-panel--tablet {
        top: 0;
        right: 0;
        bottom: 0;
        left: auto;
        width: min(560px, 92vw);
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

      .er-drawer-panel--hidden-by-confirm {
        pointer-events: none;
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
        .er-drawer-panel {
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
  @Input() size: 'md' | 'lg' | 'xl' | 'xxl' = 'md';
  /** Retained as a backward-compatible no-op; all panels now render on the right. */
  @Input() presentation: 'drawer' | 'modal' | 'panel' = 'panel';
  @Input() closeOnEscape = true;
  @Input() closeAriaLabel = 'Close panel';
  @Input() showBack = false;
  @Input() backAriaLabel = 'Go back';

  @Output() closed = new EventEmitter<void>();
  @Output() backClicked = new EventEmitter<void>();

  @ViewChild('drawerPanel') private drawerPanel?: ElementRef<HTMLElement>;

  private readonly overlayId = `er-panel-${Math.random().toString(36).slice(2, 9)}`;
  readonly titleId = `er-drawer-title-${Math.random().toString(36).slice(2, 8)}`;
  private previouslyFocused: HTMLElement | null = null;
  private isRegistered = false;

  protected readonly isMobile = computed(() => this.panelState.mode() === 'mobile');
  protected readonly isTablet = computed(() => this.panelState.mode() === 'tablet');
  protected readonly isBlocking = computed(() => this.panelState.mode() !== 'docked');
  protected readonly coveredByConfirm = computed(
    () => this.panelState.hasConfirmOpen() && !this.panelState.isTop(this.overlayId),
  );

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']) {
      if (this.open) {
        if (!this.isRegistered) {
          this.panelState.register(this.overlayId, 'editor');
          this.isRegistered = true;
        }
        this.previouslyFocused =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
        window.setTimeout(() => {
          this.panelState.requestMeasure();
          this.drawerPanel?.nativeElement.focus();
        }, 0);
      } else {
        if (this.isRegistered) {
          this.panelState.unregister(this.overlayId);
          this.isRegistered = false;
        }
        if (!changes['open'].firstChange && this.previouslyFocused) {
          const toRestore = this.previouslyFocused;
          this.previouslyFocused = null;
          window.setTimeout(() => toRestore.focus(), 0);
        }
      }
    }
  }

  ngOnDestroy(): void {
    if (this.isRegistered) {
      this.panelState.unregister(this.overlayId);
      this.isRegistered = false;
    }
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

  requestClose(): void {
    this.closed.emit();
  }
}
