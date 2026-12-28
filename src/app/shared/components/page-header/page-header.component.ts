import { Component, Input } from '@angular/core';

@Component({
  selector: 'er-page-header',
  standalone: true,
  template: `
    <header class="er-page-header d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-2 mb-3">
      <div class="min-w-0">
        @if (eyebrow) {
          <div class="er-page-eyebrow mb-1">{{ eyebrow }}</div>
        }
        <h1 class="er-page-title mb-0">{{ title }}</h1>
        @if (subtitle) {
          <p class="er-page-subtitle mb-0 mt-1">{{ subtitle }}</p>
        }
      </div>
      <div class="er-page-actions d-flex flex-wrap align-items-center gap-2 flex-shrink-0">
        <ng-content select="[page-actions]"></ng-content>
      </div>
    </header>
  `,
  styles: [
    `
      .er-page-eyebrow {
        font-size: var(--er-fs-sm);
        font-weight: var(--er-fw-semibold);
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--er-primary);
      }

      .er-page-title {
        font-size: var(--er-fs-xl);
        font-weight: var(--er-fw-semibold);
        color: var(--er-ink);
        line-height: var(--er-lh-heading);
        word-break: break-word;
      }

      .er-page-subtitle {
        font-size: var(--er-fs-sm);
        color: var(--er-ink-muted);
      }
    `,
  ],
})
export class PageHeaderComponent {
  @Input({ required: true }) title = '';
  @Input() subtitle = '';
  @Input() eyebrow = '';
}
