import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  Output,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { PortalAccountType } from '../../../core/state/account-session.rules';
import { LanguageService } from '../../../core/state/language.service';
import { ReturnMenuChoice } from './main-nav.rules';

@Component({
  selector: 'er-portal-return-action',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (variant === 'drawer') {
      @if (accountType === 'individual') {
        <div class="er-drawer-cta-wrap">
          <button
            type="button"
            class="er-my-return-btn w-100"
            data-er-individual-primary-return
            (click)="selectChoice(hasSubmittedOriginal ? 'revised-return' : 'regular-return')"
          >
            <span class="er-my-return-lead min-w-0">
              <i
                class="fi er-my-return-icon"
                [class.fi-rr-add]="!hasSubmittedOriginal"
                [class.fi-rr-file-edit]="hasSubmittedOriginal"
                aria-hidden="true"
              ></i>
              <span class="er-btn-label">{{ hasSubmittedOriginal ? i18n.t('shell.submitRevisedReturn') : i18n.t('shell.startRegularReturn') }}</span>
            </span>
          </button>
        </div>
      } @else {
        <div class="er-drawer-cta-wrap">
          <div class="er-drawer-cta-label">{{ i18n.t('shell.myTaxReturn') }}</div>
          <div class="d-grid gap-2">
            <button
              type="button"
              class="btn btn-er-secondary er-drawer-cta d-flex align-items-center justify-content-between"
              (click)="selectChoice('regular-return')"
            >
              <span><i class="fi fi-rr-document me-2" aria-hidden="true"></i>{{ i18n.t('shell.regularReturn') }}</span>
              <i class="fi fi-rr-angle-right er-chevron-sm" aria-hidden="true"></i>
            </button>
            <button
              type="button"
              class="btn btn-primary er-drawer-cta d-flex align-items-center justify-content-between"
              (click)="selectChoice('audited-accounts')"
            >
              <span><i class="fi fi-rr-memo-circle-check me-2" aria-hidden="true"></i>{{ i18n.t('shell.auditedAccounts') }}</span>
              <i class="fi fi-rr-angle-right er-chevron-sm" aria-hidden="true"></i>
            </button>
          </div>
        </div>
      }
    } @else if (variant === 'dock') {
      <div class="er-return-trigger-wrap er-return-trigger-wrap--dock position-relative">
        @if (accountType === 'individual') {
          <button
            #triggerBtn
            type="button"
            class="er-dock-return-btn"
            [attr.aria-label]="hasSubmittedOriginal ? i18n.t('shell.submitRevisedReturn') : i18n.t('shell.startRegularReturn')"
            (click)="selectChoice(hasSubmittedOriginal ? 'revised-return' : 'regular-return')"
          >
            <i
              class="fi"
              [class.fi-rr-plus]="!hasSubmittedOriginal"
              [class.fi-rr-file-edit]="hasSubmittedOriginal"
              aria-hidden="true"
            ></i>
            <span>{{ i18n.t('shell.returnShort') }}</span>
          </button>
        } @else {
          @if (menuOpen()) {
            <div
              class="er-return-menu er-return-menu--dock"
              role="menu"
              [attr.aria-label]="i18n.t('shell.myTaxReturn')"
              (keydown)="onMenuKeydown($event)"
            >
              <button
                type="button"
                role="menuitem"
                class="er-return-menu-item"
                (click)="selectChoice('regular-return')"
              >
                <span class="er-return-menu-icon"><i class="fi fi-rr-document" aria-hidden="true"></i></span>
                <span class="text-start">
                  <span class="d-block er-return-menu-title">{{ i18n.t('shell.regularReturn') }}</span>
                  <span class="d-block er-return-menu-sub">{{ i18n.t('shell.regularReturnSubShort') }}</span>
                </span>
              </button>
              <button
                type="button"
                role="menuitem"
                class="er-return-menu-item"
                (click)="selectChoice('audited-accounts')"
              >
                <span class="er-return-menu-icon"><i class="fi fi-rr-memo-circle-check" aria-hidden="true"></i></span>
                <span class="text-start">
                  <span class="d-block er-return-menu-title">{{ i18n.t('shell.auditedAccounts') }}</span>
                  <span class="d-block er-return-menu-sub">{{ i18n.t('shell.auditedAccountsSubShort') }}</span>
                </span>
              </button>
            </div>
          }

          <button
            #triggerBtn
            type="button"
            class="er-dock-return-btn"
            aria-haspopup="menu"
            [attr.aria-expanded]="menuOpen()"
            (click)="toggleMenu()"
          >
            <i class="fi fi-rr-plus" aria-hidden="true"></i>
            <span>{{ i18n.t('shell.returnShort') }}</span>
          </button>
        }
      </div>
    } @else {
      @if (accountType === 'individual') {
        <button
          #triggerBtn
          type="button"
          class="er-my-return-btn w-100"
          data-er-individual-primary-return
          (click)="selectChoice(hasSubmittedOriginal ? 'revised-return' : 'regular-return')"
        >
          <span class="er-my-return-lead min-w-0">
            <i
              class="fi er-my-return-icon"
              [class.fi-rr-add]="!hasSubmittedOriginal"
              [class.fi-rr-file-edit]="hasSubmittedOriginal"
              aria-hidden="true"
            ></i>
            <span class="er-btn-label">{{ hasSubmittedOriginal ? i18n.t('shell.submitRevisedReturn') : i18n.t('shell.startRegularReturn') }}</span>
          </span>
        </button>
      } @else {
        <div class="er-return-trigger-wrap er-return-trigger-wrap--desktop position-relative">
          <button
            #triggerBtn
            type="button"
            class="er-my-return-btn w-100"
            aria-haspopup="menu"
            [attr.aria-expanded]="menuOpen()"
            (click)="toggleMenu()"
          >
            <span class="er-my-return-lead min-w-0">
              <i class="fi fi-rr-add er-my-return-icon" aria-hidden="true"></i>
              <span class="er-btn-label">{{ i18n.t('shell.myTaxReturn') }}</span>
            </span>
            <i
              class="fi er-my-return-arrow"
              [class.fi-rr-angle-up]="menuOpen()"
              [class.fi-rr-angle-down]="!menuOpen()"
              aria-hidden="true"
            ></i>
          </button>

          @if (menuOpen()) {
            <div
              class="er-return-menu er-return-menu--desktop"
              role="menu"
              [attr.aria-label]="i18n.t('shell.myTaxReturn')"
              (keydown)="onMenuKeydown($event)"
            >
              <button
                type="button"
                role="menuitem"
                class="er-return-menu-item"
                (click)="selectChoice('regular-return')"
              >
                <span class="er-return-menu-icon"><i class="fi fi-rr-document" aria-hidden="true"></i></span>
                <span class="text-start">
                  <span class="d-block er-return-menu-title">{{ i18n.t('shell.regularReturn') }}</span>
                  <span class="d-block er-return-menu-sub">{{ i18n.t('shell.regularReturnSub') }}</span>
                </span>
              </button>
              <button
                type="button"
                role="menuitem"
                class="er-return-menu-item"
                (click)="selectChoice('audited-accounts')"
              >
                <span class="er-return-menu-icon"><i class="fi fi-rr-memo-circle-check" aria-hidden="true"></i></span>
                <span class="text-start">
                  <span class="d-block er-return-menu-title">{{ i18n.t('shell.auditedAccounts') }}</span>
                  <span class="d-block er-return-menu-sub">{{ i18n.t('shell.auditedAccountsSub') }}</span>
                </span>
              </button>
            </div>
          }
        </div>
      }
    }
  `,
  styles: `
    :host {
      display: block;
    }

    @keyframes er-menu-pop {
      from {
        opacity: 0;
        transform: translateY(-4px) scale(0.98);
      }
      to {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }

    .er-my-return-btn {
      appearance: none;
      border: 0;
      background: var(--er-primary);
      color: var(--er-ink-inverse);
      min-height: 2.95rem;
      padding: 0.625rem 0.9375rem;
      border-radius: 0.875rem;
      font-size: var(--er-fs-sm);
      font-weight: var(--er-fw-semibold);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      box-shadow: 0 2px 6px rgba(20, 93, 160, 0.18);
      cursor: pointer;
      transition: background-color 0.16s cubic-bezier(0.16, 1, 0.3, 1), transform 0.14s ease, box-shadow 0.16s ease;

      &:hover {
        background: var(--er-primary-dark);
        box-shadow: 0 4px 12px rgba(20, 93, 160, 0.24);
      }

      &:active {
        transform: scale(0.985);
      }

      &:focus-visible {
        outline: none;
        box-shadow: var(--er-focus-ring);
      }
    }

    .er-my-return-lead {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      text-align: center;
    }

    .er-my-return-icon {
      font-size: 1.05rem;
      line-height: 1;
      flex-shrink: 0;
    }

    .er-my-return-arrow {
      font-size: 0.85rem;
      flex-shrink: 0;
      opacity: 0.9;
    }

    .er-btn-label {
      letter-spacing: -0.005em;
      line-height: 1.25;
      overflow-wrap: break-word;
    }

    .er-drawer-cta-wrap {
      padding: 0.875rem 0.875rem;
      border-bottom: 1px solid var(--er-border);
    }

    .er-drawer-cta-label {
      font-size: var(--er-fs-sm);
      font-weight: var(--er-fw-semibold);
      color: var(--er-ink-muted);
      margin-bottom: 0.5rem;
    }

    .er-drawer-cta {
      min-height: 2.875rem;
      border-radius: 0.75rem;
      font-size: var(--er-fs-base);
      font-weight: var(--er-fw-semibold);
      padding: 0.5rem 0.9rem;
    }

    .er-chevron-sm {
      font-size: var(--er-fs-sm);
    }

    .er-return-trigger-wrap--dock {
      pointer-events: auto;
      flex-shrink: 0;
    }

    .er-dock-return-btn {
      appearance: none;
      border: 0;
      background: var(--er-primary);
      color: var(--er-ink-inverse);
      min-height: 3.5rem;
      padding: 0 0.95rem;
      border-radius: 1.125rem;
      font-size: var(--er-fs-sm);
      font-weight: var(--er-fw-semibold);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.35rem;
      box-shadow: var(--er-shadow-md);
      white-space: nowrap;
      cursor: pointer;
      flex-shrink: 0;
      transition: background-color 0.14s ease, transform 0.12s ease;

      &:hover,
      &:active {
        background: var(--er-primary-dark);
      }

      &:active {
        transform: scale(0.96);
      }
    }

    .er-return-menu {
      position: absolute;
      left: 0;
      right: 0;
      background: var(--er-bg-surface);
      border: 1px solid var(--er-border);
      border-radius: var(--er-radius-panel);
      padding: 0.5rem;
      box-shadow: var(--er-shadow-md);
      z-index: 1055;
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      animation: er-menu-pop 0.16s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .er-return-menu--desktop {
      top: calc(100% + 0.5rem);
    }

    .er-return-menu--dock {
      bottom: calc(100% + 0.75rem);
      left: auto;
      right: 0;
      width: min(18.5rem, calc(100vw - 1.5rem));
      border-radius: 1.125rem;
      box-shadow: 0 18px 42px rgba(15, 23, 42, 0.22);
    }

    .er-return-menu-item {
      appearance: none;
      border: 0;
      background: transparent;
      width: 100%;
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.625rem 0.75rem;
      border-radius: 0.75rem;
      color: var(--er-ink);
      font-size: var(--er-fs-sm);
      font-weight: var(--er-fw-regular);
      cursor: pointer;
      transition: background-color 0.14s ease, color 0.14s ease;

      &:hover,
      &:focus-visible {
        background-color: var(--er-primary-soft);
        color: var(--er-primary-dark);
        outline: none;
      }
    }

    .er-return-menu-icon {
      width: 1.5rem;
      height: 1.5rem;
      color: var(--er-primary);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      font-size: 1.05rem;
    }

    .er-return-menu-title {
      font-weight: var(--er-fw-semibold);
      line-height: 1.3;
    }

    .er-return-menu-sub {
      font-size: 0.78rem;
      font-weight: var(--er-fw-regular);
      color: var(--er-ink-muted);
      line-height: 1.35;
    }

    @media (max-width: 359.98px) {
      .er-dock-return-btn {
        padding: 0 0.625rem;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .er-return-menu {
        animation: none;
      }
    }
  `,
})
export class PortalReturnActionComponent {
  protected readonly i18n = inject(LanguageService);
  private readonly hostRef = inject(ElementRef<HTMLElement>);

  @ViewChild('triggerBtn') triggerBtn?: ElementRef<HTMLButtonElement>;

  @Input() variant: 'sidebar' | 'drawer' | 'dock' = 'sidebar';
  @Input() accountType: PortalAccountType = 'unknown';
  @Input() hasSubmittedOriginal = false;

  @Output() choiceSelected = new EventEmitter<ReturnMenuChoice>();

  readonly menuOpen = signal<boolean>(false);

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  toggleMenu(): void {
    const next = !this.menuOpen();
    this.menuOpen.set(next);
    if (next) {
      queueMicrotask(() => {
        const first = this.hostRef.nativeElement.querySelector('[role="menuitem"]') as HTMLButtonElement | null;
        first?.focus();
      });
    }
  }

  selectChoice(choice: ReturnMenuChoice): void {
    this.menuOpen.set(false);
    this.choiceSelected.emit(choice);
    if (this.variant !== 'drawer') {
      this.triggerBtn?.nativeElement?.focus();
    }
  }

  onMenuKeydown(event: KeyboardEvent): void {
    const items = Array.from(this.hostRef.nativeElement.querySelectorAll('[role="menuitem"]')) as HTMLButtonElement[];
    if (!items.length) {
      return;
    }

    const activeIdx = items.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      items[(activeIdx + 1) % items.length].focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      items[(activeIdx - 1 + items.length) % items.length].focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      items[0].focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      items[items.length - 1].focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.menuOpen.set(false);
      this.triggerBtn?.nativeElement?.focus();
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.menuOpen()) {
      return;
    }
    const target = event.target as Node | null;
    if (target && !this.hostRef.nativeElement.contains(target)) {
      this.menuOpen.set(false);
    }
  }
}
