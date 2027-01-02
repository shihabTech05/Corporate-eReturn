import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { StatusVariant } from '../../../core/models/ui.models';
import { AppButtonComponent } from '../app-button/app-button.component';

@Component({
  selector: 'er-validation-message',
  standalone: true,
  imports: [CommonModule, AppButtonComponent],
  template: `
    @if (mode === 'inline') {
      <div
        class="er-inline-msg d-flex align-items-start gap-1 mt-1"
        [ngClass]="'er-inline-msg--' + variant"
        [attr.id]="messageId || null"
        [attr.role]="variant === 'danger' ? 'alert' : 'status'"
      >
        <i [class]="'fi ' + resolvedIcon + ' flex-shrink-0 mt-1'" aria-hidden="true"></i>
        <span>
          @if (message) {
            {{ message }}
          }
          <ng-content></ng-content>
        </span>
      </div>
    } @else {
      <div
        class="er-callout d-flex flex-column flex-sm-row align-items-start justify-content-between gap-2"
        [class.er-callout--compact]="compact"
        [ngClass]="'er-callout--' + variant"
        [attr.role]="variant === 'danger' || variant === 'warning' ? 'alert' : 'status'"
        [attr.aria-live]="variant === 'danger' ? 'assertive' : 'polite'"
      >
        <div class="d-flex align-items-start gap-2 min-w-0 flex-grow-1">
          <i [class]="'fi ' + resolvedIcon + ' er-callout-icon flex-shrink-0'" aria-hidden="true"></i>
          <div class="min-w-0">
            @if (title) {
              <div class="fw-semibold mb-1">{{ title }}</div>
            }
            <div class="er-callout-body">
              @if (message) {
                {{ message }}
              }
              <ng-content></ng-content>
            </div>
          </div>
        </div>
        <div class="er-callout-actions d-flex flex-wrap align-items-center gap-2 flex-shrink-0">
          @if (actionLabel) {
            <er-button
              [label]="actionLabel"
              variant="secondary"
              size="md"
              (clicked)="actionClicked.emit()"
            />
          }
          <ng-content select="[callout-actions]"></ng-content>
        </div>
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

      .er-callout--compact {
        padding: 0.55rem 0.85rem;
      }

      .er-callout-icon {
        font-size: var(--er-fs-base);
        margin-top: 0.1rem;
      }

      .er-callout-actions:empty {
        display: none !important;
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

        .er-callout-actions {
          width: 100%;
        }
      }
    `,
  ],
})
export class ValidationMessageComponent {
  @Input() message = '';
  @Input() title = '';
  @Input() variant: StatusVariant = 'danger';
  @Input() mode: 'inline' | 'banner' = 'inline';
  @Input() compact = false;
  @Input() messageId = '';
  @Input() actionLabel = '';

  @Output() actionClicked = new EventEmitter<void>();

  get resolvedIcon(): string {
    switch (this.variant) {
      case 'danger':
        return 'fi-rr-octagon-exclamation';
      case 'warning':
        return 'fi-rr-triangle-warning';
      case 'success':
        return 'fi-rr-check-circle';
      default:
        return 'fi-rr-info';
    }
  }
}
