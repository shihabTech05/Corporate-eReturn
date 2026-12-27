import { Component, Input } from '@angular/core';

@Component({
  selector: 'er-assessment-fieldset',
  standalone: true,
  template: `
    <fieldset
      class="border-0 p-0 m-0"
      [id]="id"
      [attr.aria-describedby]="error ? id + '-error' : null"
      [attr.aria-invalid]="error ? 'true' : null"
    >
      <legend [class]="legendClass">
        {{ label }}
        @if (required) {
          <span class="text-danger" aria-hidden="true">*</span>
          <span class="visually-hidden">(required)</span>
        }
      </legend>

      <ng-content></ng-content>

      @if (error) {
        <div [class]="errorClass" [id]="id + '-error'">{{ error }}</div>
      }
    </fieldset>
  `,
})
export class AssessmentFieldsetComponent {
  @Input({ required: true }) id = '';
  @Input({ required: true }) label = '';
  @Input() required = false;
  @Input() legendClass = 'form-label small fw-semibold text-dark mb-2';
  @Input() error: string | null = null;
  @Input() errorClass = 'invalid-feedback d-block mt-1';
}
