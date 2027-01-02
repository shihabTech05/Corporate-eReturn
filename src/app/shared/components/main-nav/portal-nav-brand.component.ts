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
            <i class="bi bi-x-lg" aria-hidden="true"></i>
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
      gap: 0.625rem;
    }

    .er-nav-brand--drawer {
      padding: calc(0.875rem + env(safe-area-inset-top, 0px)) 0.875rem 0.75rem;
      border-bottom: 1px solid var(--er-border);
      background:
        radial-gradient(120% 80% at 15% 0%, rgba(20, 93, 160, 0.08) 0%, rgba(20, 93, 160, 0) 72%),
        var(--er-bg-surface);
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
      padding: 0.25rem 0.125rem;
      margin: 0;
      border-radius: 0.625rem;
      display: inline-flex;
      align-items: center;
      justify-content: flex-start;
      cursor: pointer;
      transition: opacity 0.15s ease, transform 0.15s cubic-bezier(0.16, 1, 0.3, 1);

      &:hover {
        opacity: 0.88;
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
      height: clamp(1.625rem, 3.2dvh, 2rem);
    }

    .er-drawer-close-btn {
      appearance: none;
      border: 1px solid var(--er-border);
      background: var(--er-bg-subtle);
      color: var(--er-ink);
      width: 2.75rem;
      height: 2.75rem;
      border-radius: 0.75rem;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      cursor: pointer;
      transition: background-color 0.14s ease, color 0.14s ease;

      &:hover,
      &:active {
        background: var(--er-primary-soft);
        color: var(--er-primary);
      }
    }

    .er-nav-context-card {
      display: flex;
      align-items: center;
      gap: 0.5625rem;
      padding: 0.5rem 0.5625rem;
      border-radius: 0.75rem;
      background: rgba(20, 93, 160, 0.045);
      border: 1px solid rgba(20, 93, 160, 0.11);
      min-width: 0;
    }

    .er-nav-context-avatar {
      width: 1.95rem;
      height: 1.95rem;
      border-radius: 0.5625rem;
      background: linear-gradient(135deg, var(--er-primary) 0%, var(--er-primary-dark) 100%);
      color: var(--er-ink-inverse);
      font-size: 0.75rem;
      font-weight: var(--er-fw-semibold);
      letter-spacing: 0.02em;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      box-shadow: 0 3px 8px -2px rgba(20, 93, 160, 0.3);
    }

    .er-nav-context-meta {
      display: flex;
      flex-direction: column;
      gap: 0.0625rem;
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
      font-size: 0.74rem;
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
