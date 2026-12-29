import { Component, Input } from '@angular/core';

@Component({
  selector: 'er-journey-guide',
  standalone: true,
  template: `
    <nav class="guide er-print-hide er-shell-print-hide" aria-label="Return progress">
      @for (group of groups; track group.label) {
        <span class="group" [class.current]="step >= group.from && step <= group.to"
          [attr.aria-current]="step >= group.from && step <= group.to ? 'step' : null">
          {{ group.label }}
        </span>
      }
    </nav>
  `,
  styles: [`
    .guide { display: flex; flex-wrap: wrap; gap: 6px; padding: 8px 0; }
    .group { color: var(--er-ink-muted); background: var(--er-bg-surface); border: 1px solid var(--er-border);
      border-radius: 999px; padding: 4px 12px; font-size: var(--er-fs-sm); font-weight: var(--er-fw-medium); line-height: 1.4; }
    .current { color: var(--er-primary-dark); background: var(--er-primary-soft); border-color: var(--er-info-border); font-weight: var(--er-fw-semibold); }
    @media (max-width: 760px) {
      .guide {
        flex-wrap: nowrap;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
        padding: 4px 0 6px;
        gap: 6px;
      }
      .guide::-webkit-scrollbar { display: none; }
      .group {
        flex: 0 0 auto;
        white-space: nowrap;
        padding: 4px 10px;
        font-size: 0.8125rem;
      }
    }
    @media print { .guide { display: none; } }
  `],
})
export class JourneyGuideComponent {
  @Input() step = 1;
  protected readonly groups = [
    { label: 'Assessment', from: 1, to: 1 },
    { label: 'Auditor’s report', from: 2, to: 2 },
    { label: 'Financial statements', from: 3, to: 6 },
    { label: 'Review & computation', from: 7, to: 10 },
  ];
}
