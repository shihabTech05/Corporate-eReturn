import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ButtonSize, ButtonVariant } from '../../../core/models/ui.models';
import { AppButtonComponent } from '../app-button/app-button.component';

@Component({
  selector: 'er-empty-state',
  standalone: true,
  imports: [AppButtonComponent],
  template: `
    <div class="er-empty-state text-center py-5 px-3" role="status">
      <div class="er-empty-icon mx-auto mb-3 d-inline-flex align-items-center justify-content-center">
        <i [class]="'fi ' + icon" aria-hidden="true"></i>
      </div>
      <h3 class="h6 fw-semibold mb-1">{{ title }}</h3>
      <p class="text-secondary small mx-auto mb-3 er-empty-desc">{{ description }}</p>
      @if (actionLabel) {
        <er-button
          [label]="actionLabel"
          [icon]="actionIcon"
          [variant]="actionVariant"
          [size]="actionSize"
          (clicked)="actionClicked.emit()"
        />
      }
    </div>
  `,
  styles: [
    `
      .er-empty-state {
        background-color: var(--er-bg-subtle);
        border: 1px dashed var(--er-border-strong);
        border-radius: var(--er-radius-md);
      }

      .er-empty-icon {
        width: 48px;
        height: 48px;
        border-radius: 50%;
        background-color: var(--er-primary-soft);
        color: var(--er-primary);
        font-size: 1.35rem;
      }

      .er-empty-desc {
        max-width: 420px;
      }
    `,
  ],
})
export class EmptyStateComponent {
  @Input({ required: true }) title = '';
  @Input({ required: true }) description = '';
  @Input() icon = 'fi-rr-journal-alt';
  @Input() actionLabel = '';
  @Input() actionIcon = 'fi-rr-plus';
  @Input() actionVariant: ButtonVariant = 'primary';
  @Input() actionSize: ButtonSize = 'xl';

  @Output() actionClicked = new EventEmitter<void>();
}
