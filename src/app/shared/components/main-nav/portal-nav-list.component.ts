import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { SidebarNavItem } from '../../../core/models/ui.models';
import { isNavItemActive, resolveNavCount } from './main-nav.rules';

@Component({
  selector: 'er-portal-nav-list',
  standalone: true,
  imports: [CommonModule],
  template: `
    <nav
      [class]="variant === 'sidebar' ? 'er-nav-card' : 'er-drawer-nav'"
      aria-label="Portal sections"
    >
      @if (sectionLabel) {
        <div class="er-nav-section-caption" aria-hidden="true">{{ sectionLabel }}</div>
      }

      @for (item of items; track item.id) {
        @let active = checkActive(item);
        <div class="er-nav-group">
          <button
            type="button"
            class="er-v13-nav-item w-100"
            [class.er-v13-nav-item--mobile]="variant === 'drawer'"
            [class.is-active]="active"
            [attr.data-er-nav-item]="item.id"
            [attr.aria-current]="activeId === item.id ? 'page' : null"
            [attr.aria-expanded]="item.children?.length ? isExpanded(item.id) : null"
            (click)="itemSelected.emit(item)"
          >
            <span class="er-v13-nav-leading">
              <span class="er-v13-nav-icon-wrap" [class.is-active]="active" aria-hidden="true">
                <i [class]="'bi ' + item.icon + ' er-v13-nav-icon'"></i>
              </span>
              <span class="er-v13-nav-label">{{ labelResolver(item) }}</span>
            </span>
            @if (item.children?.length) {
              <i
                class="bi er-v13-nav-chevron"
                [class.bi-chevron-down]="isExpanded(item.id)"
                [class.bi-chevron-right]="!isExpanded(item.id)"
                aria-hidden="true"
              ></i>
            } @else if (countFor(item); as count) {
              <span class="er-nav-count">{{ count }}</span>
            }
          </button>

          @if (item.children?.length && isExpanded(item.id)) {
            <div class="er-v13-subnav-list" [class.mb-2]="variant === 'drawer'">
              @for (child of item.children; track child.id) {
                <button
                  type="button"
                  class="er-v13-subnav-item w-100 text-start"
                  [class.er-v13-subnav-item--mobile]="variant === 'drawer'"
                  [class.is-active]="activeId === child.id"
                  [class.is-disabled]="child.disabled"
                  [disabled]="child.disabled"
                  [attr.aria-disabled]="child.disabled ? 'true' : null"
                  [attr.title]="child.disabledReason || null"
                  [attr.data-er-nav-child]="child.id"
                  [attr.aria-current]="activeId === child.id ? 'page' : null"
                  (click)="itemSelected.emit(child)"
                >
                  {{ labelResolver(child) }}
                </button>
              }
            </div>
          }
        </div>
      }
    </nav>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      flex: 1 1 auto;
      min-height: 0;
    }

    .er-nav-card {
      flex: 1 1 auto;
      background: transparent;
      border: 0;
      border-radius: 0;
      padding: 0.125rem 0;
      box-shadow: none;
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .er-drawer-nav {
      flex: 1 1 auto;
      overflow-y: auto;
      padding: 0.75rem 0.75rem 0.5rem;
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .er-nav-section-caption {
      font-size: 0.75rem;
      font-weight: var(--er-fw-semibold);
      color: var(--er-ink-muted);
      padding: 0 0.375rem 0.25rem;
      line-height: 1.2;
    }

    .er-v13-nav-item {
      position: relative;
      appearance: none;
      border: 0;
      background: transparent;
      color: var(--er-ink-secondary);
      padding: 0.4375rem 0.5rem;
      border-radius: 0.75rem;
      font-size: var(--er-fs-sm);
      font-weight: var(--er-fw-regular);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      text-align: left;
      cursor: pointer;
      transition: background-color 0.16s cubic-bezier(0.16, 1, 0.3, 1), color 0.16s ease, box-shadow 0.16s ease, transform 0.14s ease;

      &:hover:not(.is-active) {
        background-color: var(--er-bg-subtle);
        color: var(--er-ink);

        .er-v13-nav-icon-wrap {
          background-color: var(--er-bg-surface);
          border-color: var(--er-border);
          color: var(--er-ink);
        }
      }

      &:focus-visible {
        outline: none;
        box-shadow: var(--er-focus-ring);
      }

      &.is-active {
        background: var(--er-primary-soft);
        color: var(--er-primary);
        font-weight: var(--er-fw-semibold);
        box-shadow: inset 0 0 0 1px rgba(20, 93, 160, 0.14);
      }

      &:active {
        transform: scale(0.99);
      }
    }

    .er-v13-nav-item--mobile {
      min-height: 2.875rem;
      padding: 0.5rem 0.625rem;
      font-size: var(--er-fs-base);
    }

    .er-v13-nav-leading {
      display: inline-flex;
      align-items: center;
      gap: 0.625rem;
      min-width: 0;
    }

    .er-v13-nav-icon-wrap {
      width: 2rem;
      height: 2rem;
      border-radius: 0.5625rem;
      background-color: var(--er-bg-subtle);
      border: 1px solid transparent;
      color: var(--er-ink-secondary);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease;

      &.is-active {
        background: var(--er-bg-surface);
        border-color: rgba(20, 93, 160, 0.18);
        color: var(--er-primary);
      }
    }

    .er-v13-nav-icon {
      font-size: 1rem;
      line-height: 1;
      flex-shrink: 0;
    }

    .er-v13-nav-label {
      line-height: 1.3;
      overflow-wrap: break-word;
    }

    .er-v13-nav-chevron {
      font-size: 0.78rem;
      flex-shrink: 0;
      opacity: 0.72;
    }

    .er-nav-count {
      font-size: 0.75rem;
      font-weight: var(--er-fw-semibold);
      color: var(--er-ink-secondary);
      background-color: var(--er-bg-subtle);
      border: 1px solid var(--er-border);
      border-radius: 0.4375rem;
      font-variant-numeric: tabular-nums;
      line-height: 1;
      padding: 0.25rem 0.4375rem;
      flex-shrink: 0;
    }

    .er-v13-nav-item.is-active .er-nav-count {
      background-color: var(--er-bg-surface);
      border-color: rgba(20, 93, 160, 0.18);
      color: var(--er-primary);
    }

    .er-v13-subnav-list {
      margin: 0.25rem 0 0.25rem 1.4375rem;
      padding: 0.125rem 0 0.125rem 0.75rem;
      border-left: 1px solid var(--er-border);
      display: flex;
      flex-direction: column;
      gap: 0.1875rem;
    }

    .er-v13-subnav-item {
      appearance: none;
      border: 0;
      background: transparent;
      color: var(--er-ink-muted);
      padding: 0.4375rem 0.625rem;
      border-radius: 0.5625rem;
      font-size: var(--er-fs-sm);
      font-weight: var(--er-fw-regular);
      cursor: pointer;
      transition: background-color 0.14s ease, color 0.14s ease;

      &:hover:not(:disabled) {
        background-color: rgba(20, 93, 160, 0.055);
        color: var(--er-ink);
      }

      &:focus-visible {
        outline: none;
        box-shadow: var(--er-focus-ring);
      }

      &.is-active {
        background-color: var(--er-primary-soft);
        color: var(--er-primary);
        font-weight: var(--er-fw-semibold);
      }

      &:disabled,
      &.is-disabled {
        opacity: 0.5;
        cursor: not-allowed;
        pointer-events: auto;
      }
    }

    .er-v13-subnav-item--mobile {
      min-height: 2.75rem;
      display: flex;
      align-items: center;
    }
  `,
})
export class PortalNavListComponent {
  @Input({ required: true }) items: readonly SidebarNavItem[] = [];
  @Input() activeId = '';
  @Input() variant: 'sidebar' | 'drawer' = 'sidebar';
  @Input() sectionLabel = '';
  @Input() expandedIds: ReadonlySet<string> = new Set<string>();
  @Input() unreadNotificationsCount = 0;
  @Input({ required: true }) labelResolver!: (item: SidebarNavItem) => string;

  @Output() itemSelected = new EventEmitter<SidebarNavItem>();

  protected checkActive(item: SidebarNavItem): boolean {
    return isNavItemActive(item, this.activeId);
  }

  protected isExpanded(id: string): boolean {
    return this.expandedIds.has(id);
  }

  protected countFor(item: SidebarNavItem): number | null {
    return resolveNavCount(item, this.unreadNotificationsCount);
  }
}
