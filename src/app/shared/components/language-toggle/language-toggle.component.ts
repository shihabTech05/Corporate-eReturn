import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

export type LanguageToggleVariant = 'outline' | 'icon-tile' | 'workspace';

@Component({
  selector: 'er-language-toggle',
  standalone: true,
  imports: [CommonModule],
  template: `
    <button
      type="button"
      class="er-lang-toggle d-inline-flex align-items-center justify-content-center gap-2"
      [ngClass]="'er-lang-toggle--' + variant"
      [attr.aria-label]="resolvedAriaLabel"
      [attr.title]="resolvedAriaLabel"
      (click)="toggled.emit()"
    >
      @if (showIcon) {
        <i class="fi fi-rr-globe" aria-hidden="true"></i>
      }
      @if (!iconOnly) {
        <span [class.d-none]="hideLabelOnXs" [class.d-sm-inline]="hideLabelOnXs">
          {{ lang === 'en' ? 'বাংলা' : 'EN' }}
        </span>
      }
    </button>
  `,
  styles: [
    `
      .er-lang-toggle {
        font-size: var(--er-fs-sm);
        font-weight: var(--er-fw-medium);
        line-height: 1;
        color: var(--er-ink);
        background: var(--er-bg-surface);
        border: 1px solid var(--er-border);
        border-radius: var(--er-radius-sm);
        min-height: 2.35rem;
        padding: 0 0.75rem;
        cursor: pointer;
        white-space: nowrap;
        transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
      }

      .er-lang-toggle:hover {
        background: var(--er-primary-soft);
        border-color: var(--er-info-border);
        color: var(--er-primary);
      }

      .er-lang-toggle:focus-visible {
        outline: none;
        box-shadow: var(--er-focus-ring);
      }

      .er-lang-toggle--icon-tile {
        width: 2.25rem;
        min-width: 2.25rem;
        height: 2.25rem;
        min-height: 2.25rem;
        padding: 0;
        border-radius: var(--er-radius-sm);
      }

      .er-lang-toggle--workspace {
        min-height: 2.25rem;
        padding: 0 0.75rem;
        border-radius: 999px;
      }
    `,
  ],
})
export class LanguageToggleComponent {
  @Input() lang: 'en' | 'bn' = 'en';
  @Input() variant: LanguageToggleVariant = 'outline';
  @Input() showIcon = true;
  @Input() iconOnly = false;
  @Input() hideLabelOnXs = false;
  @Input() ariaLabel = '';

  @Output() toggled = new EventEmitter<void>();

  get resolvedAriaLabel(): string {
    if (this.ariaLabel) {
      return this.ariaLabel;
    }
    return this.lang === 'en' ? 'Switch language to বাংলা' : 'Switch language to English';
  }
}
