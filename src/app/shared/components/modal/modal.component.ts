import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import { handleFocusTrapKeydown } from '../../utils/focus-trap';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl';

@Component({
  selector: 'er-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (open) {
      <div class="er-modal-shell-backdrop" (click)="onBackdropClick()">
        <section
          #dialogSurface
          class="er-modal-shell d-flex flex-column"
          [ngClass]="'er-modal-shell--' + size"
          role="dialog"
          aria-modal="true"
          [attr.aria-labelledby]="title ? titleId : null"
          [attr.aria-label]="!title && ariaLabel ? ariaLabel : null"
          tabindex="-1"
          (click)="$event.stopPropagation()"
        >
          @if (!hideHeader) {
            <header class="er-modal-shell-header d-flex align-items-start justify-content-between gap-2">
              <div class="min-w-0">
                @if (title) {
                  <h2 [id]="titleId" class="er-modal-shell-title mb-0">{{ title }}</h2>
                }
                @if (subtitle) {
                  <p class="er-modal-shell-subtitle mb-0 mt-1">{{ subtitle }}</p>
                }
              </div>
              @if (showClose) {
                <button
                  type="button"
                  class="er-icon-tile-btn flex-shrink-0"
                  [attr.aria-label]="closeAriaLabel"
                  (click)="closed.emit()"
                >
                  <i class="fi fi-rr-cross-small" aria-hidden="true"></i>
                </button>
              }
            </header>
          }

          <div class="er-modal-shell-body flex-grow-1 overflow-auto">
            <ng-content></ng-content>
          </div>

          <footer class="er-modal-shell-footer d-flex flex-wrap align-items-center justify-content-end gap-2">
            <ng-content select="[modal-footer]"></ng-content>
          </footer>
        </section>
      </div>
    }
  `,
  styles: [
    `
      .er-modal-shell-backdrop {
        position: fixed;
        inset: 0;
        z-index: 1060;
        display: grid;
        place-items: center;
        padding: 1rem;
        background: rgba(15, 23, 42, 0.45);
        backdrop-filter: blur(2px);
      }

      .er-modal-shell {
        width: 100%;
        max-height: calc(100vh - 2rem);
        background: var(--er-bg-surface);
        border: 1px solid var(--er-border);
        border-radius: var(--er-radius-lg);
        box-shadow: var(--er-shadow-lg, 0 20px 50px rgba(15, 23, 42, 0.18));
        overflow: hidden;
      }

      .er-modal-shell--sm {
        max-width: 26rem;
      }

      .er-modal-shell--md {
        max-width: 34rem;
      }

      .er-modal-shell--lg {
        max-width: 48rem;
      }

      .er-modal-shell--xl {
        max-width: 64rem;
      }

      .er-modal-shell-header {
        padding: 1.15rem 1.25rem 0.9rem;
        border-bottom: 1px solid var(--er-border);
      }

      .er-modal-shell-title {
        font-size: var(--er-fs-lg);
        font-weight: var(--er-fw-semibold);
        color: var(--er-ink);
        line-height: 1.3;
      }

      .er-modal-shell-subtitle {
        font-size: var(--er-fs-sm);
        color: var(--er-ink-muted);
      }

      .er-modal-shell-body {
        padding: 1.25rem;
      }

      .er-modal-shell-footer {
        padding: 0.9rem 1.25rem;
        border-top: 1px solid var(--er-border);
        background: var(--er-bg-surface);
      }

      .er-modal-shell-footer:empty {
        display: none !important;
      }
    `,
  ],
})
export class ModalComponent implements OnChanges, OnDestroy {
  private static nextId = 1;
  readonly titleId = `er-modal-title-${ModalComponent.nextId++}`;

  @Input() open = false;
  @Input() title = '';
  @Input() subtitle = '';
  @Input() ariaLabel = '';
  @Input() size: ModalSize = 'md';
  @Input() showClose = true;
  @Input() hideHeader = false;
  @Input() closeOnBackdrop = true;
  @Input() closeOnEscape = true;
  @Input() closeAriaLabel = 'Close dialog';

  @Output() closed = new EventEmitter<void>();

  @ViewChild('dialogSurface') dialogSurface?: ElementRef<HTMLElement>;

  private previousActive: HTMLElement | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['open']) {
      return;
    }
    if (this.open) {
      this.previousActive = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setTimeout(() => {
        this.dialogSurface?.nativeElement.focus();
      }, 0);
    } else {
      this.restoreFocus();
    }
  }

  ngOnDestroy(): void {
    this.restoreFocus();
  }

  onBackdropClick(): void {
    if (this.closeOnBackdrop) {
      this.closed.emit();
    }
  }

  @HostListener('document:keydown', ['$event'])
  onDocumentKeydown(event: KeyboardEvent): void {
    if (!this.open) {
      return;
    }
    if (event.key === 'Escape' && this.closeOnEscape) {
      event.preventDefault();
      this.closed.emit();
      return;
    }
    handleFocusTrapKeydown(event, this.dialogSurface?.nativeElement);
  }

  private restoreFocus(): void {
    if (this.previousActive && this.previousActive.isConnected) {
      this.previousActive.focus();
    }
    this.previousActive = null;
  }
}
