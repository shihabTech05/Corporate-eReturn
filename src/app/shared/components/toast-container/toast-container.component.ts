import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ToastService } from '../../../core/state/toast.service';

@Component({
  selector: 'er-toast-container',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="er-toast-stack"
      aria-live="polite"
      aria-atomic="false"
    >
      @for (toast of toastService.messages(); track toast.id) {
        <div
          class="er-toast d-flex align-items-start justify-content-between gap-2"
          [ngClass]="'er-toast--' + toast.variant"
          role="status"
        >
          <div class="d-flex align-items-start gap-2 min-w-0">
            <i [class]="'bi ' + iconFor(toast.variant) + ' flex-shrink-0 mt-1'" aria-hidden="true"></i>
            <div class="min-w-0">
              <div class="fw-semibold small">{{ toast.title }}</div>
              @if (toast.detail) {
                <div class="er-toast-detail">{{ toast.detail }}</div>
              }
            </div>
          </div>
          <button
            type="button"
            class="er-icon-close-btn"
            aria-label="Dismiss notification"
            (click)="toastService.dismiss(toast.id)"
          >
            <i class="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .er-toast-stack {
        position: fixed;
        bottom: 5rem;
        right: 1.25rem;
        left: auto;
        transform: none;
        z-index: var(--er-z-toast);
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        width: min(380px, calc(100vw - 2.5rem));
        pointer-events: none;
      }

      :host-context(.er-has-right-panel) .er-toast-stack {
        right: calc(var(--er-panel-push-width, 0px) + 1.25rem);
        left: auto;
        width: min(380px, calc(100vw - var(--er-panel-push-width, 0px) - 2.5rem));
      }

      .er-toast {
        pointer-events: auto;
        padding: 0.75rem 0.9rem;
        border-radius: var(--er-radius-md);
        border: 1px solid var(--er-border);
        border-left-width: 4px;
        background-color: var(--er-bg-surface);
        box-shadow: var(--er-shadow-md);
      }

      @media (max-width: 760px) {
        .er-toast-stack {
          right: auto;
          left: 50%;
          transform: translateX(-50%);
          bottom: calc(74px + env(safe-area-inset-bottom, 0px));
          width: calc(100vw - 24px);
          max-width: 380px;
        }

        .er-toast {
          border-radius: 12px;
          padding: 0.65rem 0.8rem;
        }
      }

      .er-toast-detail {
        font-size: var(--er-fs-sm);
        color: var(--er-ink-muted);
        margin-top: 0.15rem;
      }

      .er-toast--success {
        border-left-color: var(--er-success);
        background-color: var(--er-success-bg);
        color: var(--er-success);
      }

      .er-toast--danger {
        border-left-color: var(--er-danger);
        background-color: var(--er-danger-bg);
        color: var(--er-danger);
      }

      .er-toast--warning {
        border-left-color: var(--er-warning-accent);
        background-color: var(--er-warning-bg);
        color: var(--er-warning);
      }

      .er-toast--info,
      .er-toast--neutral {
        border-left-color: var(--er-primary);
        background-color: var(--er-info-bg);
        color: var(--er-primary-dark);
      }
    `,
  ],
})
export class ToastContainerComponent {
  protected readonly toastService = inject(ToastService);

  iconFor(variant: string): string {
    switch (variant) {
      case 'success':
        return 'bi-check-circle-fill';
      case 'danger':
        return 'bi-x-octagon-fill';
      case 'warning':
        return 'bi-exclamation-triangle-fill';
      default:
        return 'bi-info-circle-fill';
    }
  }
}
