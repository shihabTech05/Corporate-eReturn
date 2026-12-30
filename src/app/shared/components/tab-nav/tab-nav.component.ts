import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { WorkspaceTabItem } from '../../../core/models/ui.models';

@Component({
  selector: 'er-tab-nav',
  standalone: true,
  imports: [CommonModule],
  template: `
    <nav class="er-tab-nav" [class.mb-3]="variant === 'default'" [attr.aria-label]="ariaLabel">
      <!-- Compact dropdown selector on narrow screens for one-tap jumping -->
      <div
        class="align-items-center gap-2"
        [class.d-flex]="true"
        [class.d-md-none]="variant === 'pill'"
        [class.d-sm-none]="variant !== 'pill'"
        [class.mb-2]="variant === 'default'"
      >
        <label class="visually-hidden" [attr.for]="mobileSelectId">{{ ariaLabel }}</label>
        <select
          [id]="mobileSelectId"
          class="form-select er-mobile-tab-select flex-grow-1"
          [class.er-ws-mobile-select]="variant === 'pill'"
          [value]="activeTabId"
          (change)="onMobileSelect($event)"
        >
          @for (tab of tabs; track tab.id) {
            <option
              [value]="tab.id"
              [selected]="tab.id === activeTabId"
              [disabled]="tab.disabled"
            >
              {{ tab.label }}{{ tab.disabled ? ' (Upcoming batch)' : '' }}
            </option>
          }
        </select>
        <ng-content select="[tab-mobile-action]"></ng-content>
      </div>

      <!-- Horizontal scrollable tab strip on tablet/desktop -->
      <div
        [class]="variant === 'pill' ? 'er-ws-pill-strip d-none d-md-inline-flex align-items-center' : variant === 'segmented' ? 'er-ic-pill-strip d-none d-sm-inline-flex align-items-center' : 'er-tab-strip d-none d-sm-flex align-items-center gap-2'"
        role="tablist"
        [attr.aria-label]="ariaLabel"
      >
        @for (tab of tabs; track tab.id) {
          <button
            type="button"
            role="tab"
            [class]="variant === 'pill' ? 'er-ws-pill-tab' : variant === 'segmented' ? 'er-ic-pill-tab' : 'er-tab-btn d-inline-flex align-items-center gap-2'"
            [class.is-active]="tab.id === activeTabId"
            [disabled]="tab.disabled"
            [attr.aria-selected]="tab.id === activeTabId"
            [attr.title]="tab.disabled && tab.disabledReason ? tab.disabledReason : null"
            (click)="selectTab(tab)"
          >
            <span>{{ tab.label }}</span>
            @if (tab.badge) {
              <span class="er-tab-badge ms-1">{{ tab.badge }}</span>
            }
          </button>
        }
      </div>
    </nav>
  `,
  styles: [
    `
      .er-tab-strip {
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        padding-bottom: 4px;
        scrollbar-width: thin;
      }

      .er-tab-btn {
        appearance: none;
        background-color: var(--er-bg-surface);
        color: var(--er-ink);
        border: 1px solid var(--er-border);
        border-radius: var(--er-radius-xs);
        padding: 0.48rem 0.9rem;
        font-size: var(--er-fs-sm);
        font-weight: var(--er-fw-medium);
        white-space: nowrap;
        flex-shrink: 0;
        cursor: pointer;
        transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;

        &:hover:not(:disabled):not(.is-active) {
          background-color: var(--er-primary-soft);
          border-color: var(--er-info-border);
          color: var(--er-primary-dark);
        }

        &.is-active {
          background-color: var(--er-primary);
          border-color: var(--er-primary);
          color: var(--er-ink-inverse);
          font-weight: var(--er-fw-semibold);
        }

        &:disabled {
          opacity: 0.62;
          background-color: var(--er-bg-readonly);
          color: var(--er-ink-muted);
          cursor: not-allowed;
        }
      }

      .er-tab-badge {
        font-size: var(--er-fs-sm);
        font-weight: var(--er-fw-semibold);
        padding: 0.08rem 0.45rem;
        border-radius: 4px;
        background-color: rgba(15, 23, 42, 0.08);
      }

      .er-tab-btn.is-active .er-tab-badge {
        background-color: rgba(255, 255, 255, 0.22);
        color: var(--er-ink-inverse);
      }

      .er-mobile-tab-select {
        min-height: 44px;
        border-color: var(--er-primary);
        font-weight: 500;
      }

      .er-mobile-tab-select.er-ws-mobile-select {
        border-color: var(--er-border);
        border-radius: 14px;
        font-weight: 600;
      }
    `,
  ],
})
export class TabNavComponent {
  @Input({ required: true }) tabs: readonly WorkspaceTabItem[] = [];
  @Input({ required: true }) activeTabId = '';
  @Input() ariaLabel = 'Audited accounts sections';
  @Input() variant: 'default' | 'pill' | 'segmented' = 'default';
  @Input() mobileSelectId = 'er-mobile-tab-select';

  @Output() tabSelected = new EventEmitter<string>();

  selectTab(tab: WorkspaceTabItem): void {
    if (!tab.disabled) {
      this.tabSelected.emit(tab.id);
    }
  }

  onMobileSelect(event: Event): void {
    const target = event.target as HTMLSelectElement | null;
    if (target?.value) {
      this.tabSelected.emit(target.value);
    }
  }
}
