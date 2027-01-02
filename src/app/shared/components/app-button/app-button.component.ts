import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ButtonSize, ButtonVariant } from '../../../core/models/ui.models';

@Component({
  selector: 'er-button',
  standalone: true,
  imports: [CommonModule],
  template: `
    <button
      [type]="type"
      class="btn d-inline-flex align-items-center justify-content-center gap-2 er-btn"
      [ngClass]="buttonClasses"
      [disabled]="disabled || loading"
      [attr.aria-busy]="loading ? 'true' : null"
      [attr.aria-label]="ariaLabel || (iconOnly ? label : null)"
      [attr.title]="disabled && disabledReason ? disabledReason : (iconOnly ? label : null)"
      (click)="handleClick($event)"
    >
      @if (loading) {
        <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
      } @else if (icon && iconPosition === 'start') {
        <i [class]="'fi ' + icon" aria-hidden="true"></i>
      }

      @if (!iconOnly) {
        <span class="er-btn-label">{{ loading && loadingLabel ? loadingLabel : label }}</span>
      }

      @if (!loading && icon && iconPosition === 'end') {
        <i [class]="'fi ' + icon" aria-hidden="true"></i>
      }
    </button>
  `,
  styles: [
    `
      .er-btn {
        white-space: nowrap;
        transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
      }

      .er-btn-icon-only {
        padding: 0;
        width: var(--er-btn-secondary-h);
        min-width: var(--er-btn-secondary-h);
        height: var(--er-btn-secondary-h);
        min-height: var(--er-btn-secondary-h);
      }

      @media (max-width: 760px) {
        .er-btn {
          min-height: 44px;
          border-radius: 12px;
          white-space: normal;
          text-align: center;
        }
        .er-btn-icon-only {
          width: 44px;
          min-width: 44px;
          height: 44px;
          min-height: 44px;
          border-radius: 10px;
        }
      }
    `,
  ],
})
export class AppButtonComponent {
  @Input() label = '';
  @Input() loadingLabel = '';
  @Input() variant: ButtonVariant = 'primary';
  @Input() size: ButtonSize = 'md';
  @Input() type: 'button' | 'submit' | 'reset' = 'button';
  @Input() icon = '';
  @Input() iconPosition: 'start' | 'end' = 'start';
  @Input() iconOnly = false;
  @Input() loading = false;
  @Input() disabled = false;
  @Input() disabledReason = '';
  @Input() fullWidth = false;
  @Input() ariaLabel = '';

  @Output() clicked = new EventEmitter<MouseEvent>();

  get isPrimaryTier(): boolean {
    return this.variant === 'primary' || this.size === 'xl';
  }

  get buttonClasses(): Record<string, boolean> {
    return {
      'btn-primary': this.variant === 'primary',
      'btn-er-secondary': this.variant === 'secondary',
      'btn-er-quiet': this.variant === 'quiet',
      'btn-er-destructive': this.variant === 'destructive',
      'btn-er-destructive-outline': this.variant === 'destructive-outline',
      'er-btn--xl': this.isPrimaryTier && !this.iconOnly,
      'er-btn--md': !this.isPrimaryTier && !this.iconOnly,
      'er-btn-icon-only': this.iconOnly,
      'w-100': this.fullWidth,
    };
  }

  handleClick(event: MouseEvent): void {
    if (!this.disabled && !this.loading) {
      this.clicked.emit(event);
    }
  }
}
