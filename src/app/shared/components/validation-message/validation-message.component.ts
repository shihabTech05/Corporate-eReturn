import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { StatusVariant } from '../../../core/models/ui.models';

@Component({
  selector: 'er-validation-message',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (mode === 'inline') {
      <div
        class="er-inline-msg d-flex align-items-start gap-1 mt-1"
        [ngClass]="'er-inline-msg--' + variant"
        [attr.id]="messageId || null"
        [attr.role]="variant === 'danger' ? 'alert' : 'status'"
      >
        <i [class]="'bi ' + resolvedIcon + ' flex-shrink-0 mt-1'" aria-hidden="true"></i>
        <span>{{ message }}</span>
      </div>
    } @else {
      <div
        class="er-callout d-flex flex-column flex-sm-row align-items-start justify-content-between gap-3"
        [ngClass]="'er-callout--' + variant"
        [attr.role]="variant === 'danger' || variant === 'warning' ? 'alert' : 'status'"
        [attr.aria-live]="variant === 'danger' ? 'assertive' : 'polite'"
      >
        <div class="d-flex align-items-start gap-2">
          <i [class]="'bi ' + resolvedIcon + ' er-callout-icon flex-shrink-0'" aria-hidden="true"></i>
          <div>
            @if (title) {
              <div class="fw-semibold mb-1">{{ title }}</div>
            }
            <div class="er-callout-body">{{ message }}</div>
          </div>
        </div>
        @if (actionLabel) {
          <button
            type="button"
            class="btn btn-er-secondary d-inline-flex align-items-center justify-content-center flex-shrink-0"
            (click)="actionClicked.emit()"
          >
            {{ actionLabel }}
          </button>
        }
      </div>
    }
  `,
  styles: [
    `
      .er-inline-msg {
        font-size: var(--er-fs-sm);
        line-height: 1.45;
      }

      .er-inline-msg--danger {
        color: var(--er-danger);
      }

      .er-inline-msg--warning {
        color: var(--er-warning);
      }

      .er-inline-msg--info {
        color: var(--er-info);
      }

      .er-inline-msg--success {
        color: var(--er-success);
      }

      .er-callout {
        padding: 0.875rem 1rem;
        border-radius: var(--er-radius-md);
        border: 1px solid transparent;
        border-left-width: 4px;
        font-size: var(--er-fs-sm);
      }

      .er-callout-icon {
        font-size: var(--er-fs-base);
        margin-top: 0.1rem;
      }

      .er-callout--danger {
        background-color: var(--er-danger-bg);
        border-color: var(--er-danger-border);
        border-left-color: var(--er-danger);
        color: var(--er-danger-text);
      }

      .er-callout--warning {
        background-color: var(--er-warning-bg);
        border-color: var(--er-warning-border);
        border-left-color: var(--er-warning-accent);
        color: var(--er-warning-text);
      }

      .er-callout--success {
        background-color: var(--er-success-bg);
        border-color: var(--er-success-border);
        border-left-color: var(--er-success);
        color: var(--er-success-text);
      }

      .er-callout--info,
      .er-callout--neutral {
        background-color: var(--er-info-bg);
        border-color: var(--er-info-border);
        border-left-color: var(--er-primary);
        color: var(--er-ink);
      }

      @media (max-width: 760px) {
        .er-callout {
          padding: 0.62rem 0.8rem;
          gap: 0.55rem !important;
          border-radius: 12px;
        }

        .er-callout > button {
          width: 100%;
          min-height: 38px;
          font-size: 0.8125rem;
          border-radius: 10px;
        }
      }
    `,
  ],
})
export class ValidationMessageComponent {
  @Input({ required: true }) message = '';
  @Input() title = '';
  @Input() variant: StatusVariant = 'danger';
  @Input() mode: 'inline' | 'banner' = 'inline';
  @Input() messageId = '';
  @Input() actionLabel = '';

  @Output() actionClicked = new EventEmitter<void>();

  get resolvedIcon(): string {
    switch (this.variant) {
      case 'danger':
        return 'bi-exclamation-octagon-fill';
      case 'warning':
        return 'bi-exclamation-triangle-fill';
      case 'success':
        return 'bi-check-circle-fill';
      default:
        return 'bi-info-circle-fill';
    }
  }
}
