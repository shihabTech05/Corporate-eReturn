import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import { AppButtonComponent } from '../app-button/app-button.component';

@Component({
  selector: 'er-confirm-dialog',
  standalone: true,
  imports: [CommonModule, AppButtonComponent],
  template: `
    @if (open) {
      <div class="er-modal-backdrop" (click)="onCancel()" aria-hidden="true"></div>
      <div
        class="er-modal-shell d-flex align-items-center justify-content-center p-3"
        role="presentation"
      >
        <div
          #dialogSurface
          class="er-modal-dialog"
          role="dialog"
          aria-modal="true"
          [attr.aria-labelledby]="titleId"
          [attr.aria-describedby]="descId"
          tabindex="-1"
        >
          <div class="er-modal-header d-flex align-items-center justify-content-between gap-2">
            <h2 [id]="titleId" class="h6 fw-bold mb-0">{{ title }}</h2>
            <button
              type="button"
              class="btn btn-sm btn-er-quiet"
              aria-label="Close dialog"
              (click)="onCancel()"
            >
              <i class="bi bi-x-lg" aria-hidden="true"></i>
            </button>
          </div>
          <div [id]="descId" class="er-modal-body">
            <p class="mb-0 text-secondary">{{ message }}</p>
            <ng-content></ng-content>
          </div>
          <div class="er-modal-footer d-flex flex-wrap justify-content-end gap-2">
            <er-button
              [label]="cancelLabel"
              variant="secondary"
              size="sm"
              (clicked)="onCancel()"
            />
            <er-button
              [label]="confirmLabel"
              [variant]="variant"
              size="sm"
              (clicked)="confirmed.emit()"
            />
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .er-modal-backdrop {
        position: fixed;
        inset: 0;
        background-color: rgba(15, 23, 42, 0.5);
        z-index: var(--er-z-backdrop);
      }

      .er-modal-shell {
        position: fixed;
        inset: 0;
        z-index: var(--er-z-modal);
        pointer-events: none;
      }

      .er-modal-dialog {
        pointer-events: auto;
        width: min(460px, 100%);
        background-color: var(--er-bg-surface);
        border: 1px solid var(--er-border);
        border-radius: var(--er-radius-md);
        box-shadow: var(--er-shadow-md);
        outline: none;
        overflow: hidden;
      }

      .er-modal-header {
        padding: 0.9rem 1.15rem;
        border-bottom: 1px solid var(--er-border);
      }

      .er-modal-body {
        padding: 1.15rem;
        font-size: 0.875rem;
      }

      .er-modal-footer {
        padding: 0.85rem 1.15rem;
        background-color: var(--er-bg-subtle);
        border-top: 1px solid var(--er-border);
      }
    `,
  ],
})
export class ConfirmDialogComponent implements OnChanges {
  @Input() open = false;
  @Input({ required: true }) title = '';
  @Input({ required: true }) message = '';
  @Input() confirmLabel = 'Confirm';
  @Input() cancelLabel = 'Cancel';
  @Input() variant: 'primary' | 'destructive' = 'primary';

  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  @ViewChild('dialogSurface') private dialogSurface?: ElementRef<HTMLElement>;

  readonly titleId = `er-dialog-title-${Math.random().toString(36).slice(2, 8)}`;
  readonly descId = `er-dialog-desc-${Math.random().toString(36).slice(2, 8)}`;
  private previouslyFocused: HTMLElement | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']) {
      if (this.open) {
        this.previouslyFocused =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
        window.setTimeout(() => {
          this.dialogSurface?.nativeElement.focus();
        }, 0);
      } else if (!changes['open'].firstChange && this.previouslyFocused) {
        const toRestore = this.previouslyFocused;
        this.previouslyFocused = null;
        window.setTimeout(() => toRestore.focus(), 0);
      }
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open) {
      this.onCancel();
    }
  }

  onCancel(): void {
    this.cancelled.emit();
  }
}
