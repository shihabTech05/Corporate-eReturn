import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { AppButtonComponent } from '../app-button/app-button.component';

@Component({
  selector: 'er-statement-footer',
  standalone: true,
  imports: [CommonModule, AppButtonComponent],
  template: `
    <div
      class="er-stmt-meta-bar d-flex flex-column flex-sm-row align-items-stretch align-items-sm-center justify-content-between gap-2"
    >
      <div class="small text-secondary d-flex align-items-center gap-2">
        <i class="bi bi-clock-history" aria-hidden="true"></i>
        @if (lastSavedAt) {
          <span>Draft saved at {{ lastSavedAt }} (local UI state)</span>
        } @else {
          <span>{{ defaultLabel }}</span>
        }
      </div>

      <div class="d-flex flex-wrap align-items-center justify-content-end gap-2">
        <er-button
          [label]="saveLabel"
          icon="bi-bookmark-check"
          variant="secondary"
          size="sm"
          (clicked)="saveClicked.emit()"
        />
      </div>
    </div>
  `,
})
export class StatementFooterComponent {
  @Input() lastSavedAt: string | null | undefined = null;
  @Input() defaultLabel = 'Illustrative demo data · Saved locally';
  @Input() saveLabel = 'Save Draft';

  @Output() saveClicked = new EventEmitter<void>();
}
