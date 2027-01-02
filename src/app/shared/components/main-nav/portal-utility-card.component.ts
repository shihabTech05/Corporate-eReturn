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
          <i class="bi bi-person er-utility-icon"></i>
        </span>
        <span class="er-utility-label">{{ i18n.t('utility.profile') }}</span>
      </button>

      <div
        class="er-utility-row er-utility-row--language"
        [class.er-utility-row--mobile]="variant === 'drawer'"
      >
        <span class="er-utility-lead">
          <span class="er-utility-icon-wrap" aria-hidden="true">
            <i class="bi bi-translate er-utility-icon"></i>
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
          <i class="bi bi-box-arrow-right er-utility-icon"></i>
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
      background: transparent;
      border: 0;
      border-top: 1px solid rgba(20, 93, 160, 0.11);
      border-radius: 0;
      padding: 0.625rem 0 0;
      box-shadow: none;
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .er-mobile-utility-footer {
      padding: 0.75rem 0.75rem calc(0.875rem + env(safe-area-inset-bottom, 0px));
      border-top: 1px solid var(--er-border);
      background: var(--er-bg-subtle);
      display: flex;
      flex-direction: column;
      gap: 0.375rem;
    }

    .er-utility-row {
      appearance: none;
      width: 100%;
      min-height: 2.5rem;
      padding: 0.3125rem 0.5rem;
      border: 0;
      border-radius: 0.6875rem;
      background: transparent;
      color: var(--er-ink-secondary);
      font-size: var(--er-fs-sm);
      font-weight: var(--er-fw-regular);
      display: flex;
      align-items: center;
      gap: 0.625rem;
      text-align: left;
      cursor: pointer;
      transition: background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;

      &:hover:not(.er-utility-row--language):not(.is-active):not(.er-utility-row--danger) {
        background-color: rgba(20, 93, 160, 0.055);
        color: var(--er-ink);

        .er-utility-icon-wrap {
          background-color: var(--er-primary-soft);
          color: var(--er-primary);
        }
      }

      &:focus-visible {
        outline: none;
        box-shadow: var(--er-focus-ring);
      }

      &.is-active {
        background: linear-gradient(90deg, rgba(20, 93, 160, 0.11) 0%, rgba(20, 93, 160, 0.04) 100%);
        color: var(--er-primary-dark);
        font-weight: var(--er-fw-semibold);
        box-shadow: inset 0 0 0 1px rgba(20, 93, 160, 0.16);
      }
    }

    .er-utility-row--danger {
      &:hover {
        background-color: var(--er-danger-bg);
        color: var(--er-danger);

        .er-utility-icon-wrap {
          background-color: rgba(180, 35, 24, 0.12);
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
      gap: 0.625rem;
      min-width: 0;
    }

    .er-utility-row--mobile {
      min-height: 2.875rem;
      font-size: var(--er-fs-base);
    }

    .er-utility-icon-wrap {
      width: 1.875rem;
      height: 1.875rem;
      border-radius: 0.5rem;
      background: rgba(15, 23, 42, 0.045);
      color: var(--er-ink-secondary);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      transition: background-color 0.15s ease, color 0.15s ease;

      &.is-active {
        background: linear-gradient(135deg, var(--er-primary) 0%, var(--er-primary-dark) 100%);
        color: var(--er-ink-inverse);
      }
    }

    .er-utility-icon {
      font-size: 0.96rem;
      line-height: 1;
      flex-shrink: 0;
    }

    .er-utility-label {
      line-height: 1.25;
    }

    .er-lang-chip {
      appearance: none;
      border: 1px solid rgba(20, 93, 160, 0.16);
      background: var(--er-bg-surface);
      color: var(--er-primary);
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
      box-shadow: var(--er-shadow-xs);
      transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease;

      &:hover {
        background: var(--er-primary-soft);
        border-color: var(--er-primary);
        color: var(--er-primary-dark);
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
