import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { StatusVariant } from '../../../core/models/ui.models';

@Component({
  selector: 'er-status-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="er-badge d-inline-flex align-items-center gap-1" [ngClass]="'er-badge--' + variant">
      @if (resolvedIcon) {
        <i [class]="'bi ' + resolvedIcon" aria-hidden="true"></i>
      }
      <span>{{ label }}</span>
    </span>
  `,
  styles: [
    `
      .er-badge {
        font-size: var(--er-fs-sm);
        font-weight: var(--er-fw-medium);
        line-height: 1.3;
        padding: 0.25rem 0.65rem;
        border-radius: var(--er-radius-xs);
        border: 1px solid transparent;
        white-space: nowrap;
      }

      .er-badge--neutral {
        background-color: var(--er-neutral-bg);
        color: var(--er-neutral-ink);
        border-color: var(--er-neutral-border);
      }

      .er-badge--info {
        background-color: var(--er-info-bg);
        color: var(--er-info);
        border-color: var(--er-info-border);
      }

      .er-badge--success {
        background-color: var(--er-success-bg);
        color: var(--er-success);
        border-color: var(--er-success-border);
      }

      .er-badge--warning {
        background-color: var(--er-warning-bg);
        color: var(--er-warning);
        border-color: var(--er-warning-border);
      }

      .er-badge--danger {
        background-color: var(--er-danger-bg);
        color: var(--er-danger);
        border-color: var(--er-danger-border);
      }
    `,
  ],
})
export class StatusBadgeComponent {
  @Input({ required: true }) label = '';
  @Input() variant: StatusVariant = 'neutral';
  @Input() icon = '';

  get resolvedIcon(): string {
    if (this.icon) {
      return this.icon;
    }
    switch (this.variant) {
      case 'success':
        return 'bi-check-circle-fill';
      case 'warning':
        return 'bi-exclamation-triangle-fill';
      case 'danger':
        return 'bi-x-octagon-fill';
      case 'info':
        return 'bi-info-circle-fill';
      default:
        return '';
    }
  }
}
