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
          <div class="min-w-0">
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
          <button
            type="button"
            class="btn btn-sm btn-er-quiet er-drawer-close"
            [attr.aria-label]="closeAriaLabel"
            (click)="requestClose()"
          >
            <i class="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>

        @if (progressPercent !== null) {
          <div class="er-drawer-progress-track" aria-hidden="true">
            <div
              class="er-drawer-progress-fill"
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
        font-size: 0.74rem;
        font-weight: 600;
        color: var(--er-primary);
        margin-bottom: 0.15rem;
        letter-spacing: 0.01em;
      }

      .er-drawer-subtitle {
        font-size: 0.8rem;
        font-weight: 400;
        color: var(--er-ink-secondary);
        margin-top: 0.2rem;
        line-height: 1.35;
      }

      .er-drawer-title {
        font-size: 1.05rem;
        font-weight: 700;
        color: var(--er-ink);
        line-height: 1.3;
      }

      .er-drawer-close {
        min-width: 40px;
        min-height: 40px;
        color: var(--er-ink-secondary);
        border-radius: var(--er-radius-sm);
      }

      .er-drawer-progress-track {
        height: 3px;
        width: 100%;
        background-color: var(--er-border);
        flex-shrink: 0;
      }

      .er-drawer-progress-fill {
        height: 100%;
        background-color: var(--er-primary);
        transition: width 0.22s ease;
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
          padding: calc(0.85rem + env(safe-area-inset-top, 0px)) 1rem 0.75rem;
        }

        .er-drawer-body {
          padding: 1rem;
        }

        .er-drawer-footer {
          padding: 0.75rem 1rem calc(0.85rem + env(safe-area-inset-bottom, 0px));
        }

        .er-drawer-close {
          min-width: 44px;
          min-height: 44px;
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

  @Output() closed = new EventEmitter<void>();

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

  @HostListener('document:keydown.escape', ['$event'])
  onEscape(event?: Event): void {
    if (!this.open || !this.closeOnEscape) {
      return;
    }
    if (!this.panelState.isTop(this.overlayId)) {
      return;
    }
    event?.stopPropagation();
    this.requestClose();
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
