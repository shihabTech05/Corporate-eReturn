import { Component, Input } from '@angular/core';
import { HelpTipComponent } from '../help-tip/help-tip.component';

@Component({
  selector: 'er-assessment-fieldset',
  standalone: true,
  imports: [HelpTipComponent],
  template: `
    <fieldset
      class="border-0 p-0 m-0"
      [id]="id"
      [attr.aria-describedby]="error ? id + '-error' : null"
      [attr.aria-invalid]="error ? 'true' : null"
    >
      <legend
        [class]="legendClass"
        [class.d-flex]="!!helpText"
        [class.align-items-center]="!!helpText"
        [class.gap-1]="!!helpText"
      >
        <span>{{ label }}@if (required) {<span class="text-danger text-nowrap" aria-hidden="true">&#8288;&nbsp;*</span><span class="visually-hidden"> (required)</span>}</span>
        @if (helpText) {
          <er-help-tip [text]="helpText" [ariaLabel]="helpAriaLabel || ('About ' + label)" />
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
  @Input() helpText = '';
  @Input() helpAriaLabel = '';
  @Input() error: string | null = null;
  @Input() errorClass = 'invalid-feedback d-block mt-1';
}
