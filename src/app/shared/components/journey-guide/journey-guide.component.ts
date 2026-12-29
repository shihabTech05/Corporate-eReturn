import { Component, Input } from '@angular/core';

@Component({
  selector: 'er-journey-guide',
  standalone: true,
  template: `
    <nav class="guide er-print-hide er-shell-print-hide" aria-label="Return progress">
      @for (group of groups; track group.label) {
        <span class="group" [class.current]="step >= group.from && step <= group.to"
          [attr.aria-current]="step >= group.from && step <= group.to ? 'step' : null">
          <span class="group-full">{{ group.label }}</span>
          <span class="group-short">{{ group.shortLabel }}</span>
        </span>
      }
    </nav>
  `,
  styles: [`
    .guide { display: flex; flex-wrap: wrap; gap: 6px; padding: 8px 0; }
    .group { color: var(--er-ink-muted); background: var(--er-bg-surface); border: 1px solid var(--er-border);
      border-radius: 999px; padding: 4px 12px; font-size: var(--er-fs-sm); font-weight: var(--er-fw-medium); line-height: 1.4; }
    .group-short { display: none; }
    .current { color: var(--er-primary-dark); background: var(--er-primary-soft); border-color: var(--er-info-border); font-weight: var(--er-fw-semibold); }
    @media (max-width: 760px) {
      .guide {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 4px;
        padding: 3px;
        margin-bottom: 8px;
        background: var(--er-bg-surface);
        border: 1px solid var(--er-border);
        border-radius: 10px;
      }
      .group {
        display: flex;
        align-items: center;
        justify-content: center;
        text-align: center;
        border: 0;
        border-radius: 7px;
        background: transparent;
        padding: 5px 2px;
        font-size: 0.6875rem;
        line-height: 1.2;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .group.current {
        background: var(--er-primary-soft);
        color: var(--er-primary-dark);
      }
      .group-full { display: none; }
      .group-short { display: inline; }
    }
    @media print { .guide { display: none; } }
  `],
})
export class JourneyGuideComponent {
  @Input() step = 1;
  protected readonly groups = [
    { label: 'Assessment', shortLabel: 'Assess', from: 1, to: 1 },
    { label: 'Auditor’s report', shortLabel: 'Report', from: 2, to: 2 },
    { label: 'Financial statements', shortLabel: 'Accounts', from: 3, to: 6 },
    { label: 'Review & computation', shortLabel: 'Review', from: 7, to: 10 },
  ];
}
