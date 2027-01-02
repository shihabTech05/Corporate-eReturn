import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'er-workspace-header',
  standalone: true,
  imports: [CommonModule],
  styles: [
    `
      :host {
        display: block;
        position: sticky;
        top: 0;
        z-index: var(--er-z-header);
      }
    `,
  ],
  template: `
    <header
      class="er-workspace-topbar"
      [class.er-shell-print-hide]="printHide"
      [class]="extraHeaderClass"
    >
      <div
        class="er-workspace-topbar-inner er-ws-topbar-grid"
        [class.er-ws-topbar-grid--with-extra]="hasRightExtra"
      >
        <div class="d-flex align-items-center justify-content-start min-w-0">
          <button
            type="button"
            class="er-ws-back-btn"
            [class]="backButtonClass"
            (click)="backClicked.emit()"
            [attr.aria-label]="backAriaLabel || backLabel"
          >
            <i class="fi fi-rr-arrow-left" aria-hidden="true"></i>
            <span class="d-none d-sm-inline">{{ backLabel }}</span>
          </button>
        </div>

        <button
          type="button"
          class="er-ws-company-trigger"
          [attr.aria-label]="triggerAriaLabel || title"
          [attr.title]="triggerTitle || triggerAriaLabel || title"
          (click)="centerClicked.emit()"
        >
          <span class="er-ws-company d-inline-flex align-items-center justify-content-center gap-1 mw-100">
            <span class="text-truncate">{{ title }}</span>
            @if (showTriggerCaret) {
              <i class="fi fi-rr-angle-down er-ws-company-caret flex-shrink-0" aria-hidden="true"></i>
            }
          </span>
          <span class="er-ws-meta">
            <ng-content select="[header-meta]" />
          </span>
        </button>

        <div class="d-flex align-items-center justify-content-end gap-2 flex-shrink-0">
          <ng-content select="[header-right-extra]" />
          @if (showClose) {
            <button
              type="button"
              class="er-ws-close-btn"
              [attr.aria-label]="closeAriaLabel"
              [attr.title]="closeTitle"
              (click)="closeClicked.emit()"
            >
              <i class="fi fi-rr-cross-small" aria-hidden="true"></i>
            </button>
          }
        </div>
      </div>

      @if (progressPercent !== null) {
        <div class="er-ws-progress-track" aria-hidden="true">
          <div class="er-ws-progress-fill" [style.width.%]="progressPercent"></div>
        </div>
      }
    </header>
  `,
})
export class WorkspaceHeaderComponent {
  @Input() title = '';
  @Input() backLabel = 'Return to Dashboard';
  @Input() backAriaLabel = '';
  @Input() backButtonClass = '';
  @Input() extraHeaderClass = '';
  @Input() triggerAriaLabel = '';
  @Input() triggerTitle = '';
  @Input() showTriggerCaret = true;
  @Input() showClose = true;
  @Input() closeAriaLabel = 'Close workspace and return to Dashboard';
  @Input() closeTitle = 'Close workspace';
  @Input() progressPercent: number | null = null;
  @Input() hasRightExtra = false;
  @Input() printHide = true;

  @Output() backClicked = new EventEmitter<void>();
  @Output() centerClicked = new EventEmitter<void>();
  @Output() closeClicked = new EventEmitter<void>();
}
