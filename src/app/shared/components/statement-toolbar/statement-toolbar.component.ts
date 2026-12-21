import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { AppButtonComponent } from '../app-button/app-button.component';

export type StatementViewMode = 'summary' | 'extended';

@Component({
  selector: 'er-statement-toolbar',
  standalone: true,
  imports: [CommonModule, AppButtonComponent],
  template: `
    <div
      class="er-stmt-toolbar d-flex flex-column flex-md-row align-items-stretch align-items-md-center justify-content-between gap-2 mb-3"
    >
      <div class="d-flex flex-wrap align-items-center gap-2">
        @if (showViewToggle) {
          <div class="er-view-segmented" role="group" [attr.aria-label]="ariaLabel">
            <button
              type="button"
              class="er-view-segmented-btn"
              [class.is-active]="viewMode === 'summary'"
              [attr.aria-pressed]="viewMode === 'summary'"
              (click)="summarySelected.emit()"
            >
              <i class="bi bi-list-ul" aria-hidden="true"></i>
              <span>Summary View</span>
            </button>
            <button
              type="button"
              class="er-view-segmented-btn"
              [class.is-active]="viewMode === 'extended'"
              [attr.aria-pressed]="viewMode === 'extended'"
              (click)="extendedSelected.emit()"
            >
              <i class="bi bi-layout-text-window-reverse" aria-hidden="true"></i>
              <span>Extended View</span>
            </button>
          </div>
        }

        @if (showExpandToggle) {
          <er-button
            [label]="allExpanded ? collapseLabel : expandLabel"
            [icon]="allExpanded ? 'bi-arrows-collapse' : 'bi-arrows-expand'"
            variant="quiet"
            size="sm"
            (clicked)="onToggleExpand()"
          />
        }

        <ng-content select="[toolbar-left-extra]" />
      </div>

      <div class="d-flex flex-wrap align-items-center justify-content-start justify-content-md-end gap-2">
        <ng-content select="[toolbar-status]" />
        <ng-content select="[toolbar-actions]" />
      </div>
    </div>
  `,
})
export class StatementToolbarComponent {
  @Input() viewMode: StatementViewMode = 'extended';
  @Input() allExpanded = false;
  @Input() showViewToggle = true;
  @Input() showExpandToggle = true;
  @Input() ariaLabel = 'Statement view mode';
  @Input() expandLabel = 'Expand All Groups';
  @Input() collapseLabel = 'Collapse All Groups';

  @Output() summarySelected = new EventEmitter<void>();
  @Output() extendedSelected = new EventEmitter<void>();
  @Output() expandAllClicked = new EventEmitter<void>();
  @Output() collapseAllClicked = new EventEmitter<void>();

  onToggleExpand(): void {
    if (this.allExpanded) {
      this.collapseAllClicked.emit();
    } else {
      this.expandAllClicked.emit();
    }
  }
}
