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
      @for (item of items; track item.id) {
        <div class="er-nav-group">
          <button
            type="button"
            class="er-v13-nav-item w-100"
            [class.er-v13-nav-item--mobile]="variant === 'drawer'"
            [class.is-active]="checkActive(item)"
            [attr.data-er-nav-item]="item.id"
            [attr.aria-current]="activeId === item.id ? 'page' : null"
            [attr.aria-expanded]="item.children?.length ? isExpanded(item.id) : null"
            (click)="itemSelected.emit(item)"
          >
            <span class="er-v13-nav-leading">
              <i [class]="'bi ' + item.icon + ' er-v13-nav-icon'" aria-hidden="true"></i>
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
      background: var(--er-bg-surface);
      border: 1px solid var(--er-border);
      border-radius: var(--er-radius-lg);
      padding: 0.625rem;
      box-shadow: var(--er-shadow-xs);
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .er-drawer-nav {
      flex: 1 1 auto;
      overflow-y: auto;
      padding: 0.5rem;
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .er-v13-nav-item {
      position: relative;
      appearance: none;
      border: 0;
      background: transparent;
      color: var(--er-ink-secondary);
      padding: var(--er-nav-item-py, 0.6875rem) var(--er-nav-item-px, 0.875rem);
      border-radius: 0.75rem;
      font-size: var(--er-fs-base);
      font-weight: var(--er-fw-regular);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      text-align: left;
      cursor: pointer;
      transition: background-color 0.15s ease, color 0.15s ease;

      &:hover:not(.is-active) {
        background-color: var(--er-bg-subtle);
        color: var(--er-ink);
      }

      &.is-active {
        background-color: var(--er-primary-soft);
        color: var(--er-primary);
        font-weight: var(--er-fw-semibold);

        &::before {
          content: '';
          position: absolute;
          left: 0;
          top: 0.4375rem;
          bottom: 0.4375rem;
          width: 0.1875rem;
          border-radius: 0 0.1875rem 0.1875rem 0;
          background-color: var(--er-primary);
        }
      }
    }

    .er-v13-nav-item--mobile {
      min-height: 2.875rem;
    }

    .er-v13-nav-leading {
      display: inline-flex;
      align-items: center;
      gap: 0.6875rem;
      min-width: 0;
    }

    .er-v13-nav-icon {
      font-size: var(--er-fs-lg);
      line-height: 1;
      flex-shrink: 0;
    }

    .er-v13-nav-label {
      line-height: 1.3;
      overflow-wrap: break-word;
    }

    .er-v13-nav-chevron {
      font-size: var(--er-fs-sm);
      flex-shrink: 0;
    }

    .er-nav-count {
      font-size: var(--er-fs-sm);
      font-weight: var(--er-fw-regular);
      color: var(--er-ink-muted);
      font-variant-numeric: tabular-nums;
      line-height: 1;
      padding-left: 0.375rem;
      flex-shrink: 0;
    }

    .er-v13-nav-item.is-active .er-nav-count {
      color: var(--er-primary);
      font-weight: var(--er-fw-semibold);
    }

    .er-v13-subnav-list {
      padding: 0.25rem 0 0.25rem 2.25rem;
      display: flex;
      flex-direction: column;
      gap: 0.125rem;
    }

    .er-v13-subnav-item {
      appearance: none;
      border: 0;
      background: transparent;
      color: var(--er-ink-muted);
      padding: 0.5rem 0.75rem;
      border-radius: 0.625rem;
      font-size: var(--er-fs-sm);
      font-weight: var(--er-fw-regular);
      cursor: pointer;
      transition: background-color 0.14s ease, color 0.14s ease;

      &:hover:not(:disabled) {
        background-color: var(--er-bg-subtle);
        color: var(--er-ink);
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
