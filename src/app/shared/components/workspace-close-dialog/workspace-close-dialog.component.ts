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
  computed,
  inject,
} from '@angular/core';
import { LanguageService } from '../../../core/state/language.service';
import { PanelStateService } from '../../../core/state/panel-state.service';
import { handleFocusTrapKeydown } from '../../utils/focus-trap';
import { getWorkspaceCloseCopy } from './workspace-close-dialog.rules';

@Component({
  selector: 'er-workspace-close-dialog',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (open) {
      <div
        class="er-close-backdrop"
        (click)="onCancel()"
        aria-hidden="true"
      ></div>
      <div
        #dialogSurface
        class="er-close-modal"
        role="dialog"
        aria-modal="true"
        [attr.aria-labelledby]="titleId"
        [attr.aria-describedby]="descId"
        tabindex="-1"
        data-er-workspace-close-dialog
      >
        <div class="er-close-header">
          <div class="min-w-0">
            <div class="er-close-eyebrow">{{ copy().eyebrow }}</div>
            <h2 [id]="titleId" class="er-close-title mb-1">{{ title || copy().title }}</h2>
            <p [id]="descId" class="er-close-subtitle mb-0">{{ subtitle || copy().subtitle }}</p>
          </div>
          <button
            type="button"
            class="er-icon-tile-btn flex-shrink-0"
            [attr.aria-label]="copy().closeAriaLabel"
            (click)="onCancel()"
          >
            <i class="fi fi-rr-cross-small" aria-hidden="true"></i>
          </button>
        </div>

        <div class="er-close-options">
          <button
            type="button"
            class="er-close-option er-close-option--primary"
            data-er-close-option="save-and-exit"
            (click)="saveAndExit.emit()"
          >
            <span class="er-close-option-icon" aria-hidden="true">
              <i class="fi fi-rr-bookmark"></i>
            </span>
            <span class="er-close-option-text">
              <span class="er-close-option-title">{{ saveLabel || copy().saveLabel }}</span>
              <span class="er-close-option-desc">{{ saveDescription || copy().saveDescription }}</span>
            </span>
            <i class="fi fi-rr-arrow-right er-close-option-arrow" aria-hidden="true"></i>
          </button>

          <button
            type="button"
            class="er-close-option er-close-option--secondary"
            data-er-close-option="exit-without-saving"
            (click)="exitWithoutSaving.emit()"
          >
            <span class="er-close-option-icon" aria-hidden="true">
              <i class="fi fi-rr-sign-in-alt"></i>
            </span>
            <span class="er-close-option-text">
              <span class="er-close-option-title">{{ discardLabel || copy().discardLabel }}</span>
              <span class="er-close-option-desc">{{ discardDescription || copy().discardDescription }}</span>
            </span>
            <i class="fi fi-rr-angle-right er-close-option-arrow" aria-hidden="true"></i>
          </button>

          @if (showRestart) {
            <div class="er-close-divider" aria-hidden="true"></div>

            <button
              type="button"
              class="er-close-option er-close-option--danger"
              data-er-close-option="restart-work"
              (click)="restartWork.emit()"
            >
              <span class="er-close-option-icon" aria-hidden="true">
                <i class="fi fi-rr-rotate-left"></i>
              </span>
              <span class="er-close-option-text">
                <span class="er-close-option-title">{{ restartLabel || copy().restartLabel }}</span>
                <span class="er-close-option-desc">{{ restartDescription || copy().restartDescription }}</span>
              </span>
              <i class="fi fi-rr-angle-right er-close-option-arrow" aria-hidden="true"></i>
            </button>
          }
        </div>

        <div class="er-close-footer">
          <button
            type="button"
            class="er-close-keep-btn"
            data-er-close-option="cancel"
            (click)="onCancel()"
          >
            {{ keepWorkingLabel || copy().keepWorkingLabel }}
          </button>
        </div>
      </div>
    }
  `,
  styles: [
    `
      @keyframes er-close-pop {
        from {
          transform: translate(-50%, -50%) scale(0.985);
          opacity: 0.9;
        }
        to {
          transform: translate(-50%, -50%) scale(1);
          opacity: 1;
        }
      }

      .er-close-backdrop {
        position: fixed;
        inset: 0;
        background: var(--er-backdrop, rgba(15, 23, 42, 0.42));
        z-index: calc(var(--er-z-modal, 1050) - 1);
      }

      .er-close-modal {
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        width: min(500px, calc(100vw - 28px));
        max-height: calc(100dvh - 36px);
        display: flex;
        flex-direction: column;
        background: var(--er-bg-surface, #ffffff);
        border: 1px solid var(--er-border-strong, #cbd5e1);
        border-radius: var(--er-radius-lg, 18px);
        box-shadow: 0 24px 60px rgba(15, 23, 42, 0.18);
        z-index: var(--er-z-modal, 1050);
        outline: none;
        overflow: hidden;
        animation: er-close-pop 0.14s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .er-close-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        padding: 1.15rem 1.25rem 0.95rem;
        border-bottom: 1px solid var(--er-border, #e2e8f0);
      }

      .er-close-eyebrow {
        font-size: 0.72rem;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: var(--er-primary, #145da0);
        margin-bottom: 0.2rem;
      }

      .er-close-title {
        font-size: 1.125rem;
        font-weight: 600;
        color: var(--er-ink, #0f172a);
        line-height: 1.3;
      }

      .er-close-subtitle {
        font-size: 0.875rem;
        color: var(--er-ink-secondary, #475569);
        line-height: 1.45;
      }

      .er-close-options {
        display: flex;
        flex-direction: column;
        gap: 0.65rem;
        padding: 1.1rem 1.25rem;
        overflow-y: auto;
      }

      .er-close-divider {
        height: 1px;
        background: var(--er-border, #e2e8f0);
        margin: 0.2rem 0;
      }

      .er-close-option {
        appearance: none;
        width: 100%;
        display: flex;
        align-items: center;
        gap: 0.85rem;
        padding: 0.85rem 1rem;
        border-radius: 13px;
        border: 1px solid var(--er-border, #e2e8f0);
        background: var(--er-bg-surface, #ffffff);
        text-align: left;
        cursor: pointer;
        transition: background-color 0.14s ease, border-color 0.14s ease, box-shadow 0.14s ease;

        &:focus-visible {
          outline: none;
          box-shadow: var(--er-focus-ring, 0 0 0 3px rgba(20, 93, 160, 0.24));
        }
      }

      .er-close-option-icon {
        width: 38px;
        height: 38px;
        border-radius: 10px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 1.05rem;
        flex-shrink: 0;
      }

      .er-close-option-text {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
        flex: 1 1 auto;
      }

      .er-close-option-title {
        font-size: 0.9375rem;
        font-weight: 600;
        line-height: 1.3;
      }

      .er-close-option-desc {
        font-size: 0.8rem;
        line-height: 1.4;
      }

      .er-close-option-arrow {
        font-size: 0.95rem;
        flex-shrink: 0;
        opacity: 0.8;
      }

      .er-close-option--primary {
        background: var(--er-primary, #145da0);
        border-color: var(--er-primary, #145da0);
        color: #ffffff;

        .er-close-option-icon {
          background: rgba(255, 255, 255, 0.16);
          color: #ffffff;
        }

        .er-close-option-desc {
          color: rgba(255, 255, 255, 0.86);
        }

        &:hover {
          background: var(--er-primary-dark, #0f4c84);
          border-color: var(--er-primary-dark, #0f4c84);
        }
      }

      .er-close-option--secondary {
        background: var(--er-bg-surface, #ffffff);
        border-color: var(--er-border-strong, #cbd5e1);
        color: var(--er-ink, #0f172a);

        .er-close-option-icon {
          background: var(--er-bg-subtle, #f1f5f9);
          color: var(--er-ink-secondary, #334155);
        }

        .er-close-option-desc {
          color: var(--er-ink-secondary, #64748b);
        }

        &:hover {
          background: var(--er-primary-soft, #eef4fa);
          border-color: var(--er-info-border, #bfd4eb);
        }
      }

      .er-close-option--danger {
        background: var(--er-bg-surface, #ffffff);
        border-color: var(--er-danger-border, #fecaca);
        color: var(--er-danger, #b91c1c);

        .er-close-option-icon {
          background: var(--er-danger-bg, #fef2f2);
          color: var(--er-danger, #b91c1c);
        }

        .er-close-option-desc {
          color: var(--er-ink-secondary, #64748b);
        }

        &:hover {
          background: var(--er-danger-bg, #fef2f2);
          border-color: var(--er-danger, #dc2626);
        }
      }

      .er-close-footer {
        display: flex;
        justify-content: flex-end;
        padding: 0.75rem 1.25rem;
        background: var(--er-bg-subtle, #f8fafc);
        border-top: 1px solid var(--er-border, #e2e8f0);
      }

      .er-close-keep-btn {
        appearance: none;
        border: 1px solid transparent;
        background: transparent;
        color: var(--er-ink-secondary, #475569);
        font-size: 0.875rem;
        font-weight: 600;
        padding: 0.45rem 0.9rem;
        border-radius: 999px;
        cursor: pointer;
        transition: background-color 0.14s ease, color 0.14s ease;

        &:hover {
          background: var(--er-bg-hover, #e2e8f0);
          color: var(--er-ink, #0f172a);
        }

        &:focus-visible {
          outline: none;
          box-shadow: var(--er-focus-ring, 0 0 0 3px rgba(20, 93, 160, 0.24));
        }
      }

      @media (max-width: 575.98px) {
        .er-close-modal {
          width: calc(100vw - 20px);
          border-radius: 16px;
        }

        .er-close-header {
          padding: 1rem 1rem 0.85rem;
        }

        .er-close-options {
          padding: 0.9rem 1rem;
        }

        .er-close-option {
          padding: 0.8rem 0.85rem;
        }

        .er-close-footer {
          padding: 0.7rem 1rem;
          justify-content: stretch;
        }

        .er-close-keep-btn {
          width: 100%;
          min-height: 42px;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .er-close-modal {
          animation: none;
        }
      }
    `,
  ],
})
export class WorkspaceCloseDialogComponent implements OnChanges, OnDestroy {
  private readonly panelState = inject(PanelStateService);
  private readonly i18n = inject(LanguageService);

  @Input() open = false;
  @Input() workspaceName = '';
  @Input() title = '';
  @Input() subtitle = '';
  @Input() saveLabel = '';
  @Input() saveDescription = '';
  @Input() discardLabel = '';
  @Input() discardDescription = '';
  @Input() restartLabel = '';
  @Input() restartDescription = '';
  @Input() keepWorkingLabel = '';
  @Input() showRestart = true;

  @Output() saveAndExit = new EventEmitter<void>();
  @Output() exitWithoutSaving = new EventEmitter<void>();
  @Output() restartWork = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  @ViewChild('dialogSurface') private dialogSurface?: ElementRef<HTMLElement>;

  private readonly overlayId = `er-ws-close-${Math.random().toString(36).slice(2, 9)}`;
  readonly titleId = `er-ws-close-title-${Math.random().toString(36).slice(2, 8)}`;
  readonly descId = `er-ws-close-desc-${Math.random().toString(36).slice(2, 8)}`;
  private previouslyFocused: HTMLElement | null = null;
  private isRegistered = false;

  protected readonly copy = computed(() =>
    getWorkspaceCloseCopy(this.i18n.lang(), this.workspaceName),
  );

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']) {
      if (this.open) {
        if (!this.isRegistered) {
          this.panelState.register(this.overlayId, 'confirm');
          this.isRegistered = true;
        }
        this.previouslyFocused =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
        window.setTimeout(() => {
          this.dialogSurface?.nativeElement.focus();
        }, 0);
      } else {
        if (this.isRegistered) {
          this.panelState.unregister(this.overlayId);
          this.isRegistered = false;
        }
        if (!changes['open'].firstChange && this.previouslyFocused) {
          const toRestore = this.previouslyFocused;
          this.previouslyFocused = null;
          window.setTimeout(() => {
            if (toRestore.isConnected) {
              toRestore.focus();
            }
          }, 0);
        }
      }
    }
  }

  ngOnDestroy(): void {
    if (this.isRegistered) {
      this.panelState.unregister(this.overlayId);
      this.isRegistered = false;
    }
    if (this.previouslyFocused?.isConnected) {
      const toRestore = this.previouslyFocused;
      this.previouslyFocused = null;
      window.setTimeout(() => {
        if (toRestore.isConnected) {
          toRestore.focus();
        }
      }, 0);
    }
  }

  @HostListener('document:keydown', ['$event'])
  onDocumentKeydown(event: KeyboardEvent): void {
    if (!this.open || !this.panelState.isTop(this.overlayId)) {
      return;
    }
    if (event.key === 'Escape') {
      event.stopPropagation();
      this.onCancel();
      return;
    }
    if (event.key === 'Tab') {
      handleFocusTrapKeydown(event, this.dialogSurface?.nativeElement);
    }
  }

  onCancel(): void {
    this.cancelled.emit();
  }
}
