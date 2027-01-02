import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { StepNavigationConfig } from '../../../core/models/ui.models';
import { AppButtonComponent } from '../app-button/app-button.component';

@Component({
  selector: 'er-mobile-action-bar',
  standalone: true,
  imports: [CommonModule, AppButtonComponent],
  template: `
    <div class="er-step-bar d-flex flex-column flex-md-row align-items-stretch align-items-md-center justify-content-between gap-2">
      <div class="d-flex flex-wrap align-items-center justify-content-between justify-content-md-start gap-2">
        <span class="er-step-indicator">
          Step {{ config.currentStep }} of {{ config.totalSteps }}:
          <strong>{{ config.currentStepLabel }}</strong>
        </span>
        @if (config.lastSavedLabel) {
          <span class="er-draft-stamp d-inline-flex align-items-center gap-1">
            <i class="fi fi-rr-check-circle text-success" aria-hidden="true"></i>
            <span>{{ config.lastSavedLabel }}</span>
          </span>
        }
      </div>

      <div class="er-step-actions d-flex flex-wrap align-items-center justify-content-end gap-2">
        <er-button
          [label]="config.previousLabel || 'Previous'"
          icon="fi-rr-arrow-left"
          variant="secondary"
          size="md"
          [disabled]="!config.canGoPrevious"
          disabledReason="You are on the first step"
          (clicked)="previousClicked.emit()"
        />
        <er-button
          label="Save Draft"
          loadingLabel="Saving..."
          variant="primary"
          size="xl"
          [loading]="!!config.isSavingDraft"
          (clicked)="saveDraftClicked.emit()"
        />
        <er-button
          [label]="config.nextLabel || 'Save & Continue'"
          icon="fi-rr-arrow-right"
          iconPosition="end"
          variant="primary"
          size="xl"
          [disabled]="!config.canGoNext"
          disabledReason="No further step in this view"
          (clicked)="nextClicked.emit()"
        />
      </div>
    </div>
  `,
  styles: [
    `
      .er-step-bar {
        background-color: var(--er-bg-surface);
        border: 1px solid var(--er-border);
        border-radius: var(--er-radius-md);
        padding: 0.75rem 1rem;
        box-shadow: var(--er-shadow-xs);
      }

      .er-step-indicator {
        font-size: var(--er-fs-sm);
        color: var(--er-ink-secondary);
      }

      .er-draft-stamp {
        font-size: var(--er-fs-sm);
        color: var(--er-ink-secondary);
        background-color: var(--er-success-bg);
        border: 1px solid var(--er-success-border);
        border-radius: 4px;
        padding: 0.15rem 0.5rem;
      }

      @media (max-width: 767.98px) {
        .er-step-bar {
          padding: 0.875rem;
        }

        .er-step-actions {
          justify-content: stretch !important;
        }

        .er-step-actions ::ng-deep er-button {
          flex: 1 1 auto;
        }

        .er-step-actions ::ng-deep er-button button {
          width: 100%;
        }
      }
    `,
  ],
})
export class MobileActionBarComponent {
  @Input({ required: true }) config!: StepNavigationConfig;

  @Output() previousClicked = new EventEmitter<void>();
  @Output() saveDraftClicked = new EventEmitter<void>();
  @Output() nextClicked = new EventEmitter<void>();
}
