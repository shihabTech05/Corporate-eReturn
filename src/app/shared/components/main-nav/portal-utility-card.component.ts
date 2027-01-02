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
        <i class="bi bi-person er-utility-icon" aria-hidden="true"></i>
        <span class="er-utility-label">{{ i18n.t('utility.profile') }}</span>
      </button>

      <div
        class="er-utility-row er-utility-row--language"
        [class.er-utility-row--mobile]="variant === 'drawer'"
      >
        <span class="er-utility-label">{{ i18n.t('utility.language') }}</span>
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
        class="er-utility-row"
        [class.er-utility-row--mobile]="variant === 'drawer'"
        (click)="logoutRequested.emit()"
      >
        <i class="bi bi-box-arrow-right er-utility-icon" aria-hidden="true"></i>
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
      border-radius: var(--er-radius-lg);
      padding: 0.625rem;
      box-shadow: var(--er-shadow-xs);
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .er-mobile-utility-footer {
      padding: 0.75rem 0.75rem calc(0.875rem + env(safe-area-inset-bottom, 0px));
      border-top: 1px solid var(--er-border);
      background: var(--er-bg-subtle);
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .er-utility-row {
      appearance: none;
      width: 100%;
      min-height: var(--er-utility-row-h, 2.75rem);
      padding: 0 0.875rem;
      border: 1px solid var(--er-border);
      border-radius: 0.625rem;
      background: var(--er-bg-surface);
      color: var(--er-ink-secondary);
      font-size: var(--er-fs-base);
      font-weight: var(--er-fw-regular);
      display: flex;
      align-items: center;
      gap: 0.625rem;
      text-align: left;
      cursor: pointer;
      transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease;

      &:hover:not(.er-utility-row--language):not(.is-active) {
        background-color: var(--er-bg-subtle);
        border-color: var(--er-border-strong);
        color: var(--er-ink);
      }

      &.is-active {
        background-color: var(--er-primary-soft);
        border-color: var(--er-info-border);
        color: var(--er-primary);
        font-weight: var(--er-fw-semibold);
      }
    }

    .er-utility-row--language {
      justify-content: space-between;
      cursor: default;
      padding-right: 0.625rem;
    }

    .er-utility-row--mobile {
      min-height: 2.875rem;
    }

    .er-utility-icon {
      font-size: 1.08rem;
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
      min-height: 2rem;
      min-width: 3.5rem;
      padding: 0 0.75rem;
      font-size: var(--er-fs-sm);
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
