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

@Component({
  selector: 'er-detail-drawer',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (open) {
      <div
        class="er-drawer-backdrop"
        (click)="requestClose()"
        aria-hidden="true"
      ></div>
      <aside
        #drawerPanel
        class="er-drawer-panel d-flex flex-column"
        [class.er-drawer-panel--wide]="size === 'lg'"
        [class.er-drawer-panel--xl]="size === 'xl'"
        [class.er-drawer-panel--xxl]="size === 'xxl'"
        [class.er-drawer-panel--modal]="presentation === 'modal'"
        role="dialog"
        aria-modal="true"
        [attr.aria-labelledby]="titleId"
        tabindex="-1"
      >
        <div class="er-drawer-header d-flex align-items-start justify-content-between gap-3">
          <div class="min-w-0">
            @if (subtitle) {
              <div class="er-drawer-subtitle">{{ subtitle }}</div>
            }
            <h2 [id]="titleId" class="er-drawer-title mb-0">{{ title }}</h2>
          </div>
          <button
            type="button"
            class="btn btn-sm btn-er-quiet er-drawer-close"
            [attr.aria-label]="closeAriaLabel"
            (click)="requestClose()"
          >
            <i class="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>

        <div class="er-drawer-body flex-grow-1 overflow-auto">
          <ng-content></ng-content>
        </div>

        <div class="er-drawer-footer d-flex flex-wrap align-items-center justify-content-end gap-2">
          <ng-content select="[drawer-footer]"></ng-content>
        </div>
      </aside>
    }
  `,
  styles: [
    `
      .er-drawer-backdrop {
        position: fixed;
        inset: 0;
        background-color: rgba(15, 23, 42, 0.45);
        z-index: var(--er-z-backdrop);
      }

      .er-drawer-panel {
        position: fixed;
        top: 0;
        right: 0;
        bottom: 0;
        width: min(520px, 100vw);
        background-color: var(--er-bg-surface);
        box-shadow: var(--er-shadow-drawer);
        border-left: 1px solid var(--er-border);
        z-index: var(--er-z-drawer);
        outline: none;
      }

      .er-drawer-panel--wide {
        width: min(680px, 100vw);
      }

      .er-drawer-panel--xl {
        width: min(940px, 100vw);
      }

      .er-drawer-panel--modal {
        top: 50%;
        left: 50%;
        right: auto;
        bottom: auto;
        transform: translate(-50%, -50%);
        width: min(940px, calc(100vw - 2rem));
        max-height: calc(100dvh - 2.5rem);
        border: 1px solid var(--er-border);
        border-radius: var(--er-radius-lg);
        box-shadow: var(--er-shadow-md);
        overflow: hidden;
      }

      .er-drawer-panel--modal.er-drawer-panel--wide {
        width: min(760px, calc(100vw - 2rem));
      }

      .er-drawer-panel--modal.er-drawer-panel--xl {
        width: min(960px, calc(100vw - 2rem));
      }

      .er-drawer-panel--modal.er-drawer-panel--xxl {
        width: min(1320px, calc(100vw - 2rem));
      }

      .er-drawer-header {
        padding: 1rem 1.25rem;
        border-bottom: 1px solid var(--er-border);
        background-color: var(--er-bg-surface);
        flex-shrink: 0;
      }

      .er-drawer-subtitle {
        font-size: 0.75rem;
        font-weight: 600;
        color: var(--er-primary);
        margin-bottom: 0.15rem;
      }

      .er-drawer-title {
        font-size: 1.05rem;
        font-weight: 700;
        color: var(--er-ink);
      }

      .er-drawer-close {
        min-width: 36px;
        min-height: 36px;
        color: var(--er-ink-secondary);
      }

      .er-drawer-body {
        padding: 1.25rem;
      }

      .er-drawer-footer {
        padding: 0.875rem 1.25rem;
        border-top: 1px solid var(--er-border);
        background-color: var(--er-bg-subtle);
        flex-shrink: 0;
      }

      @media (max-width: 760px) {
        .er-drawer-panel,
        .er-drawer-panel--wide,
        .er-drawer-panel--xl,
        .er-drawer-panel--xxl,
        .er-drawer-panel--modal,
        .er-drawer-panel--modal.er-drawer-panel--wide,
        .er-drawer-panel--modal.er-drawer-panel--xl,
        .er-drawer-panel--modal.er-drawer-panel--xxl {
          top: auto;
          left: 0;
          right: 0;
          bottom: 0;
          transform: none;
          width: 100vw;
          height: auto;
          max-height: 92dvh;
          border: 1px solid var(--er-border);
          border-bottom: 0;
          border-radius: 22px 22px 0 0;
          overflow: hidden;
        }

        .er-drawer-header {
          padding: 0.9rem 1rem 0.75rem;
        }

        .er-drawer-body {
          padding: 1rem;
        }

        .er-drawer-footer {
          padding: 0.75rem 1rem calc(0.85rem + env(safe-area-inset-bottom, 0px));
        }

        .er-drawer-close {
          min-width: 44px;
          min-height: 44px;
        }
      }
    `,
  ],
})
export class DetailDrawerComponent implements OnChanges {
  @Input() open = false;
  @Input({ required: true }) title = '';
  @Input() subtitle = '';
  @Input() size: 'md' | 'lg' | 'xl' | 'xxl' = 'md';
  @Input() presentation: 'drawer' | 'modal' = 'drawer';
  @Input() closeOnEscape = true;
  @Input() closeAriaLabel = 'Close panel';

  @Output() closed = new EventEmitter<void>();

  @ViewChild('drawerPanel') private drawerPanel?: ElementRef<HTMLElement>;

  readonly titleId = `er-drawer-title-${Math.random().toString(36).slice(2, 8)}`;
  private previouslyFocused: HTMLElement | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']) {
      if (this.open) {
        this.previouslyFocused =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
        window.setTimeout(() => {
          this.drawerPanel?.nativeElement.focus();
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
    if (this.open && this.closeOnEscape) {
      this.requestClose();
    }
  }

  requestClose(): void {
    this.closed.emit();
  }
}
