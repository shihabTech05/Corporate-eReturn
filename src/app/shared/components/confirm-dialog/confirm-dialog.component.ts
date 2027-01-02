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
import { PanelStateService } from '../../../core/state/panel-state.service';
import { handleFocusTrapKeydown } from '../../utils/focus-trap';
import { AppButtonComponent } from '../app-button/app-button.component';

@Component({
  selector: 'er-confirm-dialog',
  standalone: true,
  imports: [CommonModule, AppButtonComponent],
  template: `
    @if (open) {
      <div
        class="er-confirm-backdrop"
        [class.er-confirm-backdrop--docked]="!isBlocking()"
        (click)="onCancel()"
        aria-hidden="true"
      ></div>
      <aside
        #dialogSurface
        class="er-confirm-panel d-flex flex-column"
        [class.er-confirm-panel--docked]="!isBlocking()"
        [class.er-confirm-panel--centered]="isCenteredModal()"
        [class.er-confirm-panel--tablet]="isTablet() && !isCenteredModal()"
        [class.er-confirm-panel--mobile]="isMobile()"
        role="alertdialog"
        [attr.aria-modal]="isBlocking() ? 'true' : null"
        [attr.aria-labelledby]="titleId"
        [attr.aria-describedby]="descId"
        tabindex="-1"
      >
        <div class="er-confirm-header d-flex align-items-start justify-content-between gap-2">
          <div class="min-w-0">
            <div class="er-confirm-eyebrow">
              {{ eyebrowLabel || (variant === 'destructive' ? 'Confirm action' : 'Confirmation') }}
            </div>
            <h2 [id]="titleId" class="er-confirm-title mb-0">{{ title }}</h2>
          </div>
          <button
            type="button"
            class="er-icon-tile-btn"
            [attr.aria-label]="closeLabel"
            (click)="onCancel()"
          >
            <i class="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>

        <div [id]="descId" class="er-confirm-body flex-grow-1 overflow-auto">
          <div
            class="er-confirm-callout"
            [class.er-confirm-callout--danger]="variant === 'destructive'"
          >
            <i
              class="bi"
              [class.bi-exclamation-triangle-fill]="variant === 'destructive'"
              [class.bi-info-circle-fill]="variant !== 'destructive'"
              aria-hidden="true"
            ></i>
            <p class="mb-0">{{ message }}</p>
          </div>
          <ng-content></ng-content>
        </div>

        <div class="er-confirm-footer d-flex flex-wrap justify-content-end gap-2">
          <er-button
            [label]="cancelLabel"
            variant="secondary"
            size="md"
            (clicked)="onCancel()"
          />
          <er-button
            [label]="confirmLabel"
            [variant]="variant"
            [size]="variant === 'primary' ? 'xl' : 'md'"
            (clicked)="confirmed.emit()"
          />
        </div>
      </aside>
    }
  `,
  styles: [
    `
      @keyframes er-confirm-slide-in {
        from {
          transform: translateX(12px);
          opacity: 1;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }

      @keyframes er-confirm-center-in {
        from {
          transform: translate(-50%, -50%) scale(0.985);
          opacity: 1;
        }
        to {
          transform: translate(-50%, -50%) scale(1);
          opacity: 1;
        }
      }

      .er-confirm-backdrop {
        position: fixed;
        inset: 0;
        background-color: var(--er-backdrop);
        z-index: calc(var(--er-z-modal) - 1);
      }

      .er-confirm-backdrop--docked {
        top: var(--er-panel-top, 18px);
        right: 18px;
        bottom: var(--er-panel-bottom, 18px);
        left: auto;
        width: var(--er-panel-width, clamp(440px, 39vw, 680px));
        background-color: var(--er-backdrop-docked);
        border-radius: var(--er-radius-panel);
      }

      .er-confirm-panel {
        position: fixed;
        top: var(--er-panel-top, 18px);
        right: 18px;
        bottom: var(--er-panel-bottom, 18px);
        left: auto;
        width: var(--er-panel-width, clamp(440px, 39vw, 680px));
        background-color: var(--er-bg-surface);
        border: 1px solid var(--er-border-strong);
        border-radius: var(--er-radius-panel);
        box-shadow: var(--er-shadow-md);
        z-index: var(--er-z-modal);
        outline: none;
        overflow: hidden;
        animation: er-confirm-slide-in 0.16s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .er-confirm-panel--centered {
        top: 50%;
        left: 50%;
        right: auto;
        bottom: auto;
        transform: translate(-50%, -50%);
        width: min(460px, calc(100vw - 32px));
        max-height: calc(100dvh - 40px);
        border-radius: var(--er-radius-lg);
        box-shadow: var(--er-shadow-md);
        animation: er-confirm-center-in 0.12s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .er-confirm-panel--tablet {
        top: 0;
        right: 0;
        bottom: 0;
        width: min(500px, 92vw);
        height: 100dvh;
        border: 0;
        border-left: 1px solid var(--er-border-strong);
        border-radius: var(--er-radius-panel) 0 0 var(--er-radius-panel);
      }

      .er-confirm-panel--mobile {
        top: 0;
        right: 0;
        bottom: 0;
        left: 0;
        width: 100%;
        height: 100dvh;
        border: 0;
        border-radius: 0;
      }

      .er-confirm-header {
        padding: 1rem 1.25rem;
        border-bottom: 1px solid var(--er-border);
        flex-shrink: 0;
      }

      .er-confirm-eyebrow {
        font-size: var(--er-fs-sm);
        font-weight: var(--er-fw-semibold);
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--er-ink-muted);
        margin-bottom: 0.15rem;
      }

      .er-confirm-title {
        font-size: var(--er-fs-lg);
        font-weight: var(--er-fw-semibold);
        color: var(--er-ink);
      }

      .er-confirm-body {
        padding: 1.25rem;
        font-size: var(--er-fs-base);
        color: var(--er-ink-secondary);
      }

      .er-confirm-callout {
        display: flex;
        align-items: flex-start;
        gap: 0.75rem;
        padding: 0.95rem 1rem;
        border-radius: 12px;
        background: var(--er-info-bg);
        border: 1px solid var(--er-info-border);
        color: var(--er-ink);
      }

      .er-confirm-callout--danger {
        background: var(--er-danger-bg);
        border-color: var(--er-danger-border);

        .bi {
          color: var(--er-danger);
        }
      }

      .er-confirm-callout .bi {
        font-size: 1.1rem;
        margin-top: 0.1rem;
        flex-shrink: 0;
      }

      .er-confirm-footer {
        padding: 0.9rem 1.25rem;
        background-color: var(--er-bg-subtle);
        border-top: 1px solid var(--er-border);
        flex-shrink: 0;
      }

      @media (max-width: 760px) {
        .er-confirm-header {
          min-height: 56px;
          padding: calc(0.6rem + env(safe-area-inset-top, 0px)) 0.9rem 0.6rem;
          align-items: center !important;
        }

        .er-confirm-body {
          padding: 1rem 0.95rem;
          background-color: var(--er-bg-page);
          overscroll-behavior: contain;
        }

        .er-confirm-callout {
          border-radius: 14px;
        }

        .er-confirm-footer {
          padding: 0.7rem 0.9rem calc(0.8rem + env(safe-area-inset-bottom, 0px));
          flex-direction: column-reverse;
          align-items: stretch !important;
          gap: 0.5rem !important;
          background: rgba(255, 255, 255, 0.96);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          box-shadow: 0 -4px 16px rgba(15, 23, 42, 0.06);

          ::ng-deep er-button {
            width: 100%;
          }

          ::ng-deep er-button button {
            width: 100%;
            min-height: 48px;
            border-radius: 12px;
            font-size: 0.9375rem;
            justify-content: center;
          }
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .er-confirm-panel {
          animation: none;
        }
      }
    `,
  ],
})
export class ConfirmDialogComponent implements OnChanges, OnDestroy {
  private readonly panelState = inject(PanelStateService);

  @Input() open = false;
  @Input({ required: true }) title = '';
  @Input({ required: true }) message = '';
  @Input() confirmLabel = 'Confirm';
  @Input() cancelLabel = 'Cancel';
  @Input() eyebrowLabel = '';
  @Input() closeLabel = 'Close confirmation';
  @Input() variant: 'primary' | 'destructive' = 'primary';
  private readonly centeredSignal = signal(false);
  @Input() set centered(value: boolean) {
    this.centeredSignal.set(value);
  }
  get centered(): boolean {
    return this.centeredSignal();
  }

  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  @ViewChild('dialogSurface') private dialogSurface?: ElementRef<HTMLElement>;

  private readonly overlayId = `er-confirm-${Math.random().toString(36).slice(2, 9)}`;
  readonly titleId = `er-dialog-title-${Math.random().toString(36).slice(2, 8)}`;
  readonly descId = `er-dialog-desc-${Math.random().toString(36).slice(2, 8)}`;
  private previouslyFocused: HTMLElement | null = null;
  private isRegistered = false;

  protected readonly isMobile = computed(() => this.panelState.mode() === 'mobile');
  protected readonly isTablet = computed(() => this.panelState.mode() === 'tablet');
  protected readonly isCenteredModal = computed(
    () => !this.isMobile() && (this.centeredSignal() || this.panelState.hasModalOverlay()),
  );
  protected readonly isBlocking = computed(
    () => this.centeredSignal() || this.panelState.mode() !== 'docked' || this.panelState.hasModalOverlay(),
  );

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']) {
      if (this.open) {
        if (!this.isRegistered) {
          this.panelState.register(this.overlayId, 'confirm');
          this.isRegistered = true;
        }
        this.previouslyFocused =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
        window.setTimeout(() => {
          this.panelState.requestMeasure();
          this.dialogSurface?.nativeElement.focus();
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
    if (this.previouslyFocused?.isConnected) {
      const toRestore = this.previouslyFocused;
      this.previouslyFocused = null;
      window.setTimeout(() => {
        if (toRestore.isConnected) {
          toRestore.focus();
        }
      }, 0);
    }
  }

  @HostListener('document:keydown', ['$event'])
  onDocumentKeydown(event: KeyboardEvent): void {
    if (!this.open || !this.panelState.isTop(this.overlayId)) {
      return;
    }
    if (event.key === 'Escape') {
      event.stopPropagation();
      this.onCancel();
      return;
    }
    if (event.key === 'Tab' && this.isBlocking()) {
      handleFocusTrapKeydown(event, this.dialogSurface?.nativeElement);
    }
  }

  onCancel(): void {
    this.cancelled.emit();
  }
}
