import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import {
  KeyValueItem,
  resolveKeyValueDisplay,
  resolveKeyValueGridClass,
} from './key-value-list.rules';

@Component({
  selector: 'er-key-value-list',
  standalone: true,
  imports: [CommonModule],
  template: `
    <dl class="er-kv-grid mb-0" [ngClass]="gridClass" [class.er-kv-grid--divided]="divided">
      @for (item of items; track item.id ?? item.label; let idx = $index) {
        <div class="er-kv-row">
          <dt class="er-kv-label">{{ item.label }}</dt>
          <dd class="er-kv-value mb-0 d-flex align-items-center gap-2" [class.er-tabular]="item.tabular">
            <span class="min-w-0 text-break">{{ displayValue(item, idx) }}</span>
            @if (item.maskedValue) {
              <button
                type="button"
                class="er-kv-icon-btn"
                [attr.aria-label]="(isRevealed(idx) ? 'Hide ' : 'Reveal ') + item.label"
                [attr.title]="(isRevealed(idx) ? 'Hide ' : 'Reveal ') + item.label"
                (click)="toggleReveal(idx)"
              >
                <i
                  class="fi"
                  [class.fi-rr-eye]="!isRevealed(idx)"
                  [class.fi-rr-eye-crossed]="isRevealed(idx)"
                  aria-hidden="true"
                ></i>
              </button>
            }
            @if (item.copyable) {
              <button
                type="button"
                class="er-kv-icon-btn"
                [attr.aria-label]="'Copy ' + item.label"
                [attr.title]="'Copy ' + item.label"
                (click)="copyValue(item)"
              >
                <i class="fi fi-rr-copy" aria-hidden="true"></i>
              </button>
            }
          </dd>
        </div>
      }
    </dl>
  `,
  styles: [
    `
      .er-kv-grid {
        display: grid;
        gap: 0.75rem 1.25rem;
      }

      .er-kv-grid--1 {
        grid-template-columns: minmax(0, 1fr);
      }

      .er-kv-grid--2 {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .er-kv-grid--3 {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }

      .er-kv-grid--divided .er-kv-row {
        padding-bottom: 0.65rem;
        border-bottom: 1px solid var(--er-border);
      }

      .er-kv-grid--divided .er-kv-row:last-child {
        padding-bottom: 0;
        border-bottom: 0;
      }

      .er-kv-label {
        font-size: var(--er-fs-sm);
        font-weight: var(--er-fw-regular);
        color: var(--er-ink-muted);
        margin-bottom: 0.15rem;
      }

      .er-kv-value {
        font-size: var(--er-fs-sm);
        font-weight: var(--er-fw-semibold);
        color: var(--er-ink);
        line-height: 1.45;
      }

      .er-kv-icon-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 1.75rem;
        height: 1.75rem;
        padding: 0;
        border: 0;
        border-radius: var(--er-radius-xs);
        background: transparent;
        color: var(--er-primary);
        cursor: pointer;
        flex-shrink: 0;
      }

      .er-kv-icon-btn:hover {
        background: var(--er-primary-soft);
      }

      .er-kv-icon-btn:focus-visible {
        outline: none;
        box-shadow: var(--er-focus-ring);
      }

      @media (max-width: 760px) {
        .er-kv-grid--2,
        .er-kv-grid--3 {
          grid-template-columns: minmax(0, 1fr);
        }
      }
    `,
  ],
})
export class KeyValueListComponent {
  @Input() items: readonly KeyValueItem[] = [];
  @Input() columns: 1 | 2 | 3 = 2;
  @Input() divided = true;

  @Output() copied = new EventEmitter<KeyValueItem>();

  private readonly revealedSet = signal<ReadonlySet<number>>(new Set());

  get gridClass(): string {
    return resolveKeyValueGridClass(this.columns);
  }

  isRevealed(idx: number): boolean {
    return this.revealedSet().has(idx);
  }

  displayValue(item: KeyValueItem, idx: number): string {
    return resolveKeyValueDisplay(item, this.isRevealed(idx));
  }

  toggleReveal(idx: number): void {
    const next = new Set(this.revealedSet());
    if (next.has(idx)) {
      next.delete(idx);
    } else {
      next.add(idx);
    }
    this.revealedSet.set(next);
  }

  copyValue(item: KeyValueItem): void {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(item.value);
    }
    this.copied.emit(item);
  }
}
