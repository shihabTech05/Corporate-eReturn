import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'er-workspace-footer',
  standalone: true,
  imports: [CommonModule],
  styles: [
    `
      :host {
        display: block;
        position: sticky;
        bottom: 0;
        z-index: var(--er-z-sticky-bar);
        transition: opacity 0.16s ease, transform 0.2s cubic-bezier(0.22, 1, 0.36, 1),
          visibility 0.16s ease;
      }
    `,
  ],
  template: `
    <footer class="er-workspace-footer" [class.er-shell-print-hide]="printHide">
      <div class="er-workspace-footer-inner">
        <div class="er-ws-footer-left d-flex align-items-center gap-2 min-w-0">
          @if (showSaveDraft) {
            <button
              type="button"
              class="er-ws-action-btn er-ws-action-btn--save"
              [disabled]="saveDraftDisabled"
              [attr.aria-label]="saveDraftAriaLabel || saveDraftLabel"
              [attr.title]="saveDraftLabel"
              (click)="saveDraftClicked.emit()"
            >
              <i class="fi fi-rr-bookmark" aria-hidden="true"></i>
              <span class="d-none d-sm-inline">{{ saveDraftLabel }}</span>
            </button>
          }
          @if (savedAt) {
            <span class="er-ws-step-context d-none d-md-inline text-muted text-truncate">{{ savedAt }}</span>
          }
          <ng-content select="[footer-left-extra]" />
        </div>

        <div class="er-ws-footer-right d-flex align-items-center gap-2 ms-auto">
          <ng-content select="[footer-right-extra]" />
          @if (showPrevious) {
            <button
              type="button"
              class="er-ws-foot-btn er-ws-foot-btn--prev"
              [disabled]="previousDisabled"
              [attr.aria-label]="previousAriaLabel || previousLabel"
              (click)="previousClicked.emit()"
            >
              <i class="fi fi-rr-arrow-left" aria-hidden="true"></i>
              <span>{{ previousLabel }}</span>
            </button>
          }
          @if (showNext) {
            <button
              [type]="nextType"
              class="er-ws-foot-btn er-ws-foot-btn--next"
              [disabled]="nextDisabled"
              [attr.aria-label]="nextAriaLabel || nextLabel"
              (click)="nextClicked.emit()"
            >
              <span class="d-none d-md-inline">{{ nextLabel }}</span>
              <span class="d-md-none">{{ nextMobileLabel || nextLabel }}</span>
              @if (nextIcon) {
                <i class="fi" [ngClass]="nextIcon" aria-hidden="true"></i>
              }
            </button>
          }
        </div>
      </div>
    </footer>
  `,
})
export class WorkspaceFooterComponent {
  @Input() showSaveDraft = true;
  @Input() saveDraftLabel = 'Save draft';
  @Input() saveDraftAriaLabel = '';
  @Input() saveDraftDisabled = false;
  @Input() savedAt: string | null = null;
  @Input() showPrevious = true;
  @Input() previousLabel = 'Previous';
  @Input() previousAriaLabel = '';
  @Input() previousDisabled = false;
  @Input() showNext = true;
  @Input() nextLabel = 'Next';
  @Input() nextMobileLabel = 'Next';
  @Input() nextAriaLabel = '';
  @Input() nextIcon = 'fi-rr-arrow-right';
  @Input() nextDisabled = false;
  @Input() nextType: 'button' | 'submit' = 'button';
  @Input() printHide = true;

  @Output() saveDraftClicked = new EventEmitter<void>();
  @Output() previousClicked = new EventEmitter<void>();
  @Output() nextClicked = new EventEmitter<void>();
}
