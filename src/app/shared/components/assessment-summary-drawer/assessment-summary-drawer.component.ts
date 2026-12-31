import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, computed, signal } from '@angular/core';
import { AppButtonComponent } from '../app-button/app-button.component';
import { DetailDrawerComponent } from '../detail-drawer/detail-drawer.component';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';
import {
  AssessmentSummaryInput,
  buildAssessmentSummarySections,
} from './assessment-summary-drawer.rules';

@Component({
  selector: 'er-assessment-summary-drawer',
  standalone: true,
  imports: [CommonModule, AppButtonComponent, DetailDrawerComponent, StatusBadgeComponent],
  template: `
    <er-detail-drawer
      [open]="open"
      [title]="title"
      [subtitle]="subtitle"
      presentation="drawer"
      size="md"
      [contentWidthHint]="540"
      resizeKey="assessment-summary"
      (closed)="closed.emit()"
    >
      <div class="d-flex flex-column gap-3" data-er-assessment-readonly-drawer>
        <div class="d-flex align-items-center justify-content-between gap-2 pb-2 border-bottom">
          <span class="small text-secondary">
            Current assessment configuration for this return workspace.
          </span>
          <er-status-badge label="Read-only" variant="neutral" icon="bi-lock" />
        </div>

        @for (section of sections(); track section.id) {
          <section class="er-card p-3">
            <h3 class="h6 fw-semibold text-dark mb-3">{{ section.title }}</h3>
            <dl class="er-assess-dl mb-0">
              @for (field of section.fields; track field.label) {
                <div class="er-assess-dl-row">
                  <dt class="er-assess-dl-label">{{ field.label }}</dt>
                  <dd class="er-assess-dl-value mb-0">{{ field.value }}</dd>
                </div>
              }
            </dl>
          </section>
        }
      </div>

      <ng-container drawer-footer>
        <div class="d-flex align-items-center justify-content-between gap-2 w-100">
          @if (showGoToAssessment) {
            <er-button
              label="Go to Assessment step"
              icon="bi-sliders"
              variant="quiet"
              size="md"
              (clicked)="goToAssessmentRequested.emit()"
            />
          } @else {
            <span></span>
          }
          <er-button
            label="Close"
            variant="secondary"
            size="md"
            (clicked)="closed.emit()"
          />
        </div>
      </ng-container>
    </er-detail-drawer>
  `,
  styles: [
    `
      .er-assess-dl {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
      }

      .er-assess-dl-row {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
        gap: 0.5rem 1rem;
        padding-bottom: 0.65rem;
        border-bottom: 1px solid var(--er-border, #e2e8f0);

        &:last-child {
          padding-bottom: 0;
          border-bottom: 0;
        }
      }

      .er-assess-dl-label {
        font-size: 0.8125rem;
        font-weight: 500;
        color: var(--er-ink-secondary, #64748b);
      }

      .er-assess-dl-value {
        font-size: 0.875rem;
        font-weight: 600;
        color: var(--er-ink, #0f172a);
        text-align: right;
        word-break: break-word;
      }

      @media (max-width: 575.98px) {
        .er-assess-dl-row {
          grid-template-columns: 1fr;
          gap: 0.15rem;
        }

        .er-assess-dl-value {
          text-align: left;
        }
      }
    `,
  ],
})
export class AssessmentSummaryDrawerComponent {
  private readonly inputSignal = signal<AssessmentSummaryInput>({ context: 'individual' });

  @Input() open = false;
  @Input() title = 'Assessment Information';
  @Input() subtitle = 'Read-only summary of your current assessment details';
  @Input() showGoToAssessment = false;

  @Input() set summary(value: AssessmentSummaryInput) {
    this.inputSignal.set(value);
  }

  @Output() closed = new EventEmitter<void>();
  @Output() goToAssessmentRequested = new EventEmitter<void>();

  protected readonly sections = computed(() => buildAssessmentSummarySections(this.inputSignal()));
}
