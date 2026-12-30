import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

export type StatementViewMode = 'summary' | 'extended';

@Component({
  selector: 'er-statement-toolbar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="er-stmt-toolbar d-flex align-items-center justify-content-between gap-2 mb-3"
    >
      <div class="d-flex align-items-center gap-2 min-w-0">
        @if (heading) {
          <h1 class="er-stmt-page-title mb-0 text-truncate">{{ heading }}</h1>
        }
        <ng-content select="[toolbar-left-extra]" />
      </div>

      <div class="d-flex align-items-center gap-2 flex-shrink-0">
        @if (showViewToggle) {
          <div class="er-view-segmented er-view-segmented--icons" role="group" [attr.aria-label]="ariaLabel">
            <button
              type="button"
              class="er-view-segmented-btn er-view-segmented-btn--icon"
              [class.is-active]="viewMode === 'summary'"
              [attr.aria-pressed]="viewMode === 'summary'"
              aria-label="Summary view"
              title="Summary view"
              (click)="summarySelected.emit()"
            >
              <i class="bi bi-list-ul" aria-hidden="true"></i>
            </button>
            <button
              type="button"
              class="er-view-segmented-btn er-view-segmented-btn--icon"
              [class.is-active]="viewMode === 'extended'"
              [attr.aria-pressed]="viewMode === 'extended'"
              aria-label="Extended view"
              title="Extended view"
              (click)="extendedSelected.emit()"
            >
              <i class="bi bi-layout-text-window-reverse" aria-hidden="true"></i>
            </button>
          </div>
        }

        <ng-content select="[toolbar-actions]" />
      </div>
    </div>
  `,
})
export class StatementToolbarComponent {
  @Input() heading = '';
  @Input() viewMode: StatementViewMode = 'extended';
  @Input() allExpanded = false;
  @Input() showViewToggle = true;
  @Input() showExpandToggle = false;
  @Input() ariaLabel = 'Statement view mode';
  @Input() expandLabel = 'Expand All Groups';
  @Input() collapseLabel = 'Collapse All Groups';

  @Output() summarySelected = new EventEmitter<void>();
  @Output() extendedSelected = new EventEmitter<void>();
  @Output() expandAllClicked = new EventEmitter<void>();
  @Output() collapseAllClicked = new EventEmitter<void>();
}
