import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { LanguageService } from '../../../core/state/language.service';

@Component({
  selector: 'er-portal-utility-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      [class]="variant === 'sidebar' ? 'er-utility-card' : 'er-mobile-utility-footer'"
      aria-label="Account and preferences"
    >
      <button
        type="button"
        class="er-utility-row"
        [class.er-utility-row--mobile]="variant === 'drawer'"
        [class.is-active]="profileActive"
        [attr.aria-current]="profileActive ? 'page' : null"
        (click)="profileRequested.emit()"
      >
        <span class="er-utility-icon-wrap" [class.is-active]="profileActive" aria-hidden="true">
          <i class="fi fi-rr-user er-utility-icon"></i>
        </span>
        <span class="er-utility-label">{{ i18n.t('utility.profile') }}</span>
      </button>

      <div
        class="er-utility-row er-utility-row--language"
        [class.er-utility-row--mobile]="variant === 'drawer'"
      >
        <span class="er-utility-lead">
          <span class="er-utility-icon-wrap" aria-hidden="true">
            <i class="fi fi-rr-language er-utility-icon"></i>
          </span>
          <span class="er-utility-label">{{ i18n.t('utility.language') }}</span>
        </span>
        <button
          type="button"
          class="er-lang-chip"
          [class.er-lang-chip--mobile]="variant === 'drawer'"
          [attr.aria-label]="i18n.t('utility.languageSwitchAria')"
          (click)="languageToggled.emit()"
        >
          {{ i18n.toggleChipLabel() }}
        </button>
      </div>

      <button
        type="button"
        class="er-utility-row er-utility-row--danger"
        [class.er-utility-row--mobile]="variant === 'drawer'"
        (click)="logoutRequested.emit()"
      >
        <span class="er-utility-icon-wrap" aria-hidden="true">
          <i class="fi fi-rr-exit er-utility-icon"></i>
        </span>
        <span class="er-utility-label">{{ i18n.t('utility.logout') }}</span>
      </button>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }

    .er-utility-card {
      background: var(--er-bg-surface);
      border: 1px solid var(--er-border);
      border-radius: 1rem;
      padding: 0.5rem 0.625rem;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
      display: flex;
      flex-direction: column;
      gap: 0.125rem;
    }

    .er-mobile-utility-footer {
      padding: 0.75rem 0.75rem calc(0.875rem + env(safe-area-inset-bottom, 0px));
      border-top: 1px solid var(--er-border);
      background: var(--er-bg-subtle);
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .er-utility-row {
      appearance: none;
      width: 100%;
      min-height: 2.625rem;
      padding: 0.5rem 0.75rem;
      border: 1px solid transparent;
      border-radius: 0.75rem;
      background: transparent;
      color: var(--er-ink-secondary);
      font-size: var(--er-fs-sm);
      font-weight: var(--er-fw-regular);
      display: flex;
      align-items: center;
      gap: 0.75rem;
      text-align: left;
      cursor: pointer;
      transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;

      &:hover:not(.er-utility-row--language):not(.is-active):not(.er-utility-row--danger) {
        background-color: var(--er-bg-hover);
        color: var(--er-ink);

        .er-utility-icon-wrap {
          color: var(--er-ink);
        }
      }

      &:focus-visible {
        outline: none;
        box-shadow: var(--er-focus-ring);
      }

      &.is-active {
        background: var(--er-primary-soft);
        border-color: var(--er-info-border);
        color: var(--er-primary);
        font-weight: var(--er-fw-semibold);
      }
    }

    .er-utility-row--danger {
      &:hover {
        background-color: var(--er-danger-bg);
        color: var(--er-danger);

        .er-utility-icon-wrap {
          color: var(--er-danger);
        }
      }
    }

    .er-utility-row--language {
      justify-content: space-between;
      cursor: default;
      padding-right: 0.375rem;
    }

    .er-utility-lead {
      display: inline-flex;
      align-items: center;
      gap: 0.75rem;
      min-width: 0;
    }

    .er-utility-row--mobile {
      min-height: 2.875rem;
      font-size: var(--er-fs-base);
    }

    .er-utility-icon-wrap {
      width: 1.25rem;
      height: 1.25rem;
      background: transparent;
      border: 0;
      color: var(--er-ink-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      transition: color 0.15s ease;

      &.is-active {
        color: var(--er-primary);
      }
    }

    .er-utility-icon {
      font-size: 1.075rem;
      line-height: 1;
      flex-shrink: 0;
    }

    .er-utility-label {
      line-height: 1.25;
    }

    .er-lang-chip {
      appearance: none;
      border: 1px solid var(--er-border);
      background: var(--er-bg-subtle);
      color: var(--er-ink);
      border-radius: 0.5rem;
      min-height: 1.875rem;
      min-width: 3.375rem;
      padding: 0 0.625rem;
      font-size: 0.8rem;
      font-weight: var(--er-fw-semibold);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease;

      &:hover {
        background: var(--er-primary-soft);
        border-color: var(--er-info-border);
        color: var(--er-primary);
      }

      &:focus-visible {
        outline: none;
        box-shadow: var(--er-focus-ring);
      }
    }

    .er-lang-chip--mobile {
      min-height: 2.25rem;
    }
  `,
})
export class PortalUtilityCardComponent {
  protected readonly i18n = inject(LanguageService);

  @Input() variant: 'sidebar' | 'drawer' = 'sidebar';
  @Input() profileActive = false;

  @Output() profileRequested = new EventEmitter<void>();
  @Output() languageToggled = new EventEmitter<void>();
  @Output() logoutRequested = new EventEmitter<void>();
}
