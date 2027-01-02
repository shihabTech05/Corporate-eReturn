import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { ValidationMessageComponent } from '../validation-message/validation-message.component';

@Component({
  selector: 'er-form-field',
  standalone: true,
  imports: [CommonModule, ValidationMessageComponent],
  template: `
    <div class="er-form-field mb-3">
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
        <label class="form-label fw-medium mb-0 er-field-label" [attr.for]="controlId">
          <span>{{ label }}</span>
          @if (required) {
            <span class="text-danger ms-1" aria-hidden="true">*</span>
            <span class="visually-hidden">(required)</span>
          } @else if (showOptionalTag) {
            <span class="text-secondary fw-normal ms-1 small">(Optional)</span>
          }
        </label>
        @if (computedReadOnly) {
          <span class="er-computed-tag d-inline-flex align-items-center gap-1">
            <i class="fi fi-rr-calculator-simple" aria-hidden="true"></i>
            <span>Auto-calculated</span>
          </span>
        }
      </div>

      <ng-content></ng-content>

      @if (hint && !error) {
        <div class="form-text er-field-hint" [attr.id]="controlId + '-hint'">
          {{ hint }}
        </div>
      }

      @if (error) {
        <er-validation-message
          mode="inline"
          variant="danger"
          [message]="error"
          [messageId]="controlId + '-error'"
        />
      }
    </div>
  `,
  styles: [
    `
      .er-field-label {
        font-size: var(--er-fs-sm);
        color: var(--er-ink);
      }

      .er-field-hint {
        font-size: var(--er-fs-sm);
        color: var(--er-ink-muted);
        margin-top: 0.25rem;
      }

      .er-computed-tag {
        font-size: var(--er-fs-sm);
        font-weight: var(--er-fw-semibold);
        color: var(--er-primary);
        background-color: var(--er-primary-soft);
        border: 1px solid var(--er-info-border);
        border-radius: var(--er-radius-xs);
        padding: 0.1rem 0.45rem;
      }
    `,
  ],
})
export class FormFieldComponent {
  @Input({ required: true }) label = '';
  @Input({ required: true }) controlId = '';
  @Input() required = false;
  @Input() showOptionalTag = false;
  @Input() computedReadOnly = false;
  @Input() hint = '';
  @Input() error: string | null = null;
}
