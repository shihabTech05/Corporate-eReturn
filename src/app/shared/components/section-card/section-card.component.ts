import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'er-section-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section
      class="er-card er-section-card"
      [class.er-section-card--flush]="flush"
      [class.er-section-card--compact]="compact"
      [attr.aria-labelledby]="title && headingId ? headingId : null"
    >
      @if (title || subtitle || countLabel || hasHeaderActions) {
        <div
          class="er-section-card-head d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-2"
          [class.er-section-card-head--divided]="divider"
        >
          <div class="min-w-0">
            <div class="d-flex flex-wrap align-items-center gap-2">
              @if (title) {
                <h2 [attr.id]="headingId || null" class="er-section-card-title mb-0">
                  {{ title }}
                </h2>
              }
              @if (countLabel) {
                <span class="er-section-card-count er-tabular">{{ countLabel }}</span>
              }
            </div>
            @if (subtitle) {
              <p class="er-section-card-subtitle mb-0 mt-1">{{ subtitle }}</p>
            }
          </div>
          <div class="er-section-card-actions d-flex flex-wrap align-items-center gap-2 flex-shrink-0">
            <ng-content select="[card-actions]"></ng-content>
          </div>
        </div>
      }

      <div class="er-section-card-body" [class.er-section-card-body--flush]="flush">
        <ng-content></ng-content>
      </div>
    </section>
  `,
  styles: [
    `
      .er-section-card {
        overflow: hidden;
      }

      .er-section-card-head {
        padding: 1rem 1.25rem;
      }

      .er-section-card--compact .er-section-card-head {
        padding: 0.75rem 1rem;
      }

      .er-section-card-head--divided {
        border-bottom: 1px solid var(--er-border);
      }

      .er-section-card-title {
        font-size: var(--er-fs-base);
        font-weight: var(--er-fw-semibold);
        color: var(--er-ink);
        line-height: 1.35;
      }

      .er-section-card-count {
        font-size: var(--er-fs-sm);
        font-weight: var(--er-fw-regular);
        color: var(--er-ink-muted);
      }

      .er-section-card-subtitle {
        font-size: var(--er-fs-sm);
        color: var(--er-ink-muted);
        line-height: 1.45;
      }

      .er-section-card-actions:empty {
        display: none !important;
      }

      .er-section-card-body {
        padding: 1rem 1.25rem;
      }

      .er-section-card--compact .er-section-card-body {
        padding: 0.75rem 1rem;
      }

      .er-section-card-body--flush {
        padding: 0 !important;
      }

      @media (max-width: 760px) {
        .er-section-card-head,
        .er-section-card-body {
          padding: 0.875rem 1rem;
        }
      }
    `,
  ],
})
export class SectionCardComponent {
  @Input() title = '';
  @Input() subtitle = '';
  @Input() countLabel = '';
  @Input() headingId = '';
  @Input() flush = false;
  @Input() compact = false;
  @Input() divider = true;
  @Input() hasHeaderActions = false;
}
