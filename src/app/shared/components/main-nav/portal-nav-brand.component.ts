import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { PortalAccountType } from '../../../core/state/account-session.rules';
import { LanguageService } from '../../../core/state/language.service';
import { resolveNavAccountContext } from './main-nav.rules';

@Component({
  selector: 'er-portal-nav-brand',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="er-nav-brand"
      [class.er-nav-brand--drawer]="variant === 'drawer'"
    >
      <div class="er-nav-brand-top">
        <button
          type="button"
          class="er-brand-lockup"
          aria-label="eReturn Home"
          (click)="homeRequested.emit()"
        >
          <img
            class="er-brand-logo"
            [class.er-brand-logo--desktop]="variant === 'sidebar'"
            src="assets/images/ereturn-logo.svg"
            alt="eReturn"
          />
        </button>

        @if (variant === 'drawer' && showClose) {
          <button
            type="button"
            class="er-drawer-close-btn"
            [attr.aria-label]="i18n.t('shell.closeMenu')"
            (click)="closeRequested.emit()"
          >
            <i class="fi fi-rr-cross-small" aria-hidden="true"></i>
          </button>
        }
      </div>

      @if (showContext) {
        <div class="er-nav-context-card" [attr.title]="context.entityName">
          <span class="er-nav-context-avatar" aria-hidden="true">{{ context.initials }}</span>
          <div class="er-nav-context-meta min-w-0">
            <div class="er-nav-context-name">{{ context.entityName }}</div>
            <div class="er-nav-context-sub tabular-nums">
              {{ context.tinDisplay || context.accountLabel }}
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
    }

    .er-nav-brand {
      display: flex;
      flex-direction: column;
      gap: 0.875rem;
      background: var(--er-bg-surface);
      border: 1px solid var(--er-border);
      border-radius: 1rem;
      padding: 1.125rem 1rem 0.9375rem;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
    }

    .er-nav-brand--drawer {
      border: 0;
      border-radius: 0;
      box-shadow: none;
      padding: calc(1rem + env(safe-area-inset-top, 0px)) 1rem 0.875rem;
      border-bottom: 1px solid var(--er-border);
      background: var(--er-bg-surface);
    }

    .er-nav-brand-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
    }

    .er-brand-lockup {
      appearance: none;
      border: 0;
      background: transparent;
      padding: 0.125rem 0;
      margin: 0;
      border-radius: 0.5rem;
      display: inline-flex;
      align-items: center;
      justify-content: flex-start;
      cursor: pointer;
      transition: opacity 0.15s ease, transform 0.15s cubic-bezier(0.16, 1, 0.3, 1);

      &:hover {
        opacity: 0.86;
      }

      &:active {
        transform: scale(0.98);
      }

      &:focus-visible {
        outline: none;
        box-shadow: var(--er-focus-ring);
      }
    }

    .er-brand-logo {
      display: block;
      height: 1.75rem;
      width: auto;
      object-fit: contain;
    }

    .er-brand-logo--desktop {
      height: clamp(1.625rem, 3.1dvh, 1.95rem);
    }

    .er-drawer-close-btn {
      appearance: none;
      border: 0;
      background: transparent;
      color: var(--er-ink-secondary);
      width: 2.5rem;
      height: 2.5rem;
      border-radius: 0.625rem;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      cursor: pointer;
      transition: background-color 0.14s ease, color 0.14s ease;

      &:hover,
      &:active {
        background: var(--er-bg-subtle);
        color: var(--er-ink);
      }

      &:focus-visible {
        outline: none;
        box-shadow: var(--er-focus-ring);
      }
    }

    .er-nav-context-card {
      display: flex;
      align-items: center;
      gap: 0.625rem;
      padding: 0.75rem 0 0;
      border-top: 1px solid var(--er-border);
      background: transparent;
      min-width: 0;
    }

    .er-nav-context-avatar {
      width: 2rem;
      height: 2rem;
      border-radius: 999px;
      background: var(--er-primary-soft);
      color: var(--er-primary);
      font-size: 0.75rem;
      font-weight: var(--er-fw-semibold);
      letter-spacing: 0.02em;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .er-nav-context-meta {
      display: flex;
      flex-direction: column;
      gap: 0.125rem;
    }

    .er-nav-context-name {
      font-size: var(--er-fs-sm);
      font-weight: var(--er-fw-semibold);
      color: var(--er-ink);
      line-height: 1.25;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .er-nav-context-sub {
      font-size: 0.75rem;
      font-weight: var(--er-fw-regular);
      color: var(--er-ink-muted);
      line-height: 1.2;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  `,
})
export class PortalNavBrandComponent {
  protected readonly i18n = inject(LanguageService);

  @Input() variant: 'sidebar' | 'drawer' = 'sidebar';
  @Input() accountType: PortalAccountType = 'unknown';
  @Input() taxpayerName = '';
  @Input() tin = '';
  @Input() showContext = true;
  @Input() showClose = true;

  @Output() homeRequested = new EventEmitter<void>();
  @Output() closeRequested = new EventEmitter<void>();

  protected get context() {
    return resolveNavAccountContext({
      accountType: this.accountType,
      taxpayerName: this.taxpayerName,
      tin: this.tin,
      lang: this.i18n.lang(),
    });
  }
}
