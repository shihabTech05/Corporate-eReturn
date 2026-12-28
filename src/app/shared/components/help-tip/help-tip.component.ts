import {
  Component,
  ElementRef,
  HostListener,
  Input,
  OnDestroy,
  OnInit,
  inject,
  signal,
} from '@angular/core';

@Component({
  selector: 'er-help-tip',
  standalone: true,
  template: `
    <span class="er-help-tip-wrap">
      <button
        type="button"
        class="er-help-tip-btn"
        [attr.aria-label]="ariaLabel"
        [attr.aria-expanded]="open()"
        [attr.aria-controls]="open() ? tipId : null"
        [attr.title]="text"
        (click)="toggle($event)"
      >
        <span aria-hidden="true">?</span>
      </button>
      @if (open()) {
        <span [id]="tipId" role="tooltip" class="er-help-tip-popover">
          {{ text }}
        </span>
      }
    </span>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
        align-items: center;
        vertical-align: middle;
        position: relative;
      }

      .er-help-tip-wrap {
        position: relative;
        display: inline-flex;
        align-items: center;
      }

      .er-help-tip-btn {
        appearance: none;
        width: 22px;
        height: 22px;
        min-width: 22px;
        min-height: 22px;
        padding: 0;
        border-radius: 50%;
        border: 1.25px solid var(--er-border-strong);
        background: transparent;
        color: var(--er-ink-muted);
        font-size: var(--er-fs-sm);
        font-weight: var(--er-fw-semibold);
        line-height: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: border-color 0.14s ease, color 0.14s ease, background-color 0.14s ease;

        &:hover,
        &:focus-visible {
          border-color: var(--er-primary);
          color: var(--er-primary);
          background-color: var(--er-primary-soft);
        }
      }

      .er-help-tip-popover {
        position: absolute;
        bottom: calc(100% + 8px);
        left: 50%;
        transform: translateX(-50%);
        width: max-content;
        max-width: min(260px, 72vw);
        padding: 0.55rem 0.7rem;
        border-radius: 10px;
        background-color: var(--er-ink);
        color: var(--er-ink-inverse);
        font-size: var(--er-fs-sm);
        font-weight: var(--er-fw-regular);
        line-height: 1.45;
        white-space: normal;
        box-shadow: var(--er-shadow-md);
        z-index: calc(var(--er-z-modal) + 5);
        pointer-events: auto;
      }

      @media (max-width: 760px) {
        .er-help-tip-btn {
          position: relative;
        }

        .er-help-tip-btn::after {
          content: '';
          position: absolute;
          inset: -11px;
        }
      }
    `,
  ],
})
export class HelpTipComponent implements OnInit, OnDestroy {
  private readonly elRef = inject(ElementRef<HTMLElement>);

  @Input({ required: true }) text = '';
  @Input() ariaLabel = 'More information';

  protected readonly open = signal<boolean>(false);
  protected readonly tipId = `er-tip-${Math.random().toString(36).slice(2, 9)}`;

  private readonly onCaptureKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && this.open()) {
      this.open.set(false);
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
    }
  };

  ngOnInit(): void {
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this.onCaptureKeydown, true);
    }
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this.onCaptureKeydown, true);
    }
  }

  protected toggle(event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.open.update((v) => !v);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.open()) {
      return;
    }
    const target = event.target as Node | null;
    if (target && !this.elRef.nativeElement.contains(target)) {
      this.open.set(false);
    }
  }
}
