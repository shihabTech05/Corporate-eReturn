import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'er-document-table',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="er-doc-table-wrap table-responsive"
      [class.er-doc-table-wrap--bordered]="bordered"
      [class.er-doc-table-wrap--compact]="compact"
      [attr.aria-label]="ariaLabel || null"
    >
      <ng-content></ng-content>
    </div>
  `,
  styles: [
    `
      .er-doc-table-wrap {
        width: 100%;
        background: var(--er-bg-surface);
      }

      .er-doc-table-wrap--bordered {
        border: 1px solid var(--er-border);
        border-radius: var(--er-radius-md);
      }

      .er-doc-table-wrap :where(table) {
        width: 100%;
        margin-bottom: 0;
        border-collapse: collapse;
        color: var(--er-ink);
        font-size: var(--er-fs-sm);
      }

      .er-doc-table-wrap :where(thead th) {
        background: var(--er-bg-subtle, var(--er-bg-readonly));
        color: var(--er-ink-secondary);
        font-size: 0.75rem;
        font-weight: var(--er-fw-semibold);
        text-transform: uppercase;
        letter-spacing: 0.03em;
        white-space: nowrap;
        padding: 0.65rem 0.875rem;
        border-bottom: 1px solid var(--er-border);
        vertical-align: middle;
      }

      .er-doc-table-wrap :where(tbody td, tfoot td, tfoot th) {
        padding: 0.65rem 0.875rem;
        border-bottom: 1px solid var(--er-border);
        vertical-align: middle;
      }

      .er-doc-table-wrap :where(tbody tr:last-child td) {
        border-bottom: 0;
      }

      .er-doc-table-wrap--compact :where(thead th, tbody td, tfoot td, tfoot th) {
        padding: 0.45rem 0.65rem;
      }
    `,
  ],
})
export class DocumentTableComponent {
  @Input() bordered = false;
  @Input() compact = false;
  @Input() ariaLabel = '';
}
