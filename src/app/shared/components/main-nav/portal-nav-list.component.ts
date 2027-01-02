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
                <i [class]="'fi ' + item.icon + ' er-v13-nav-icon'"></i>
              </span>
              <span class="er-v13-nav-label">{{ labelResolver(item) }}</span>
            </span>
            @if (item.children?.length) {
              <i
                class="fi er-v13-nav-chevron"
                [class.fi-rr-angle-down]="isExpanded(item.id)"
                [class.fi-rr-angle-right]="!isExpanded(item.id)"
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
      min-height: 0;
      overflow-y: auto;
      overscroll-behavior: contain;
      background: var(--er-bg-surface);
      border: 1px solid var(--er-border);
      border-radius: 1rem;
      padding: 0.625rem;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
    }

    .er-drawer-nav {
      flex: 1 1 auto;
      overflow-y: auto;
      padding: 0.75rem;
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .er-nav-section-caption {
      font-size: 0.75rem;
      font-weight: var(--er-fw-semibold);
      color: var(--er-ink-muted);
      padding: 0.375rem 0.75rem 0.25rem;
      line-height: 1.2;
    }

    .er-v13-nav-item {
      position: relative;
      appearance: none;
      border: 1px solid transparent;
      background: transparent;
      color: var(--er-ink-secondary);
      min-height: 2.75rem;
      padding: 0.625rem 0.75rem;
      border-radius: 0.75rem;
      font-size: var(--er-fs-sm);
      font-weight: var(--er-fw-regular);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.625rem;
      text-align: left;
      cursor: pointer;
      transition: background-color 0.16s cubic-bezier(0.16, 1, 0.3, 1), color 0.16s ease, border-color 0.16s ease, transform 0.14s ease;

      &:hover:not(.is-active) {
        background-color: var(--er-bg-hover);
        color: var(--er-ink);

        .er-v13-nav-icon-wrap {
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

      &:active {
        transform: scale(0.99);
      }
    }

    .er-v13-nav-item--mobile {
      min-height: 3rem;
      padding: 0.625rem 0.875rem;
      font-size: var(--er-fs-base);
    }

    .er-v13-nav-leading {
      display: inline-flex;
      align-items: center;
      gap: 0.75rem;
      min-width: 0;
    }

    .er-v13-nav-icon-wrap {
      width: 1.25rem;
      height: 1.25rem;
      background: transparent;
      border: 0;
      color: var(--er-ink-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      transition: color 0.16s ease;

      &.is-active {
        color: var(--er-primary);
      }
    }

    .er-v13-nav-icon {
      font-size: 1.125rem;
      line-height: 1;
      flex-shrink: 0;
    }

    .er-v13-nav-label {
      line-height: 1.35;
      overflow-wrap: break-word;
    }

    .er-v13-nav-chevron {
      font-size: 0.75rem;
      flex-shrink: 0;
      opacity: 0.65;
    }

    .er-nav-count {
      font-size: 0.8125rem;
      font-weight: var(--er-fw-regular);
      color: var(--er-ink-muted);
      background: transparent;
      border: 0;
      font-variant-numeric: tabular-nums;
      line-height: 1;
      padding: 0 0.125rem;
      flex-shrink: 0;
    }

    .er-v13-nav-item.is-active .er-nav-count {
      color: var(--er-primary);
      font-weight: var(--er-fw-semibold);
    }

    .er-v13-subnav-list {
      margin: 0.1875rem 0 0.375rem 1.375rem;
      padding: 0.125rem 0 0.125rem 0.875rem;
      border-left: 1px solid var(--er-border);
      display: flex;
      flex-direction: column;
      gap: 0.125rem;
    }

    .er-v13-subnav-item {
      appearance: none;
      border: 0;
      background: transparent;
      color: var(--er-ink-muted);
      padding: 0.36rem 0.625rem;
      border-radius: 0.625rem;
      font-size: var(--er-fs-sm);
      font-weight: var(--er-fw-regular);
      line-height: 1.3;
      cursor: pointer;
      transition: background-color 0.14s ease, color 0.14s ease;

      &:hover:not(:disabled) {
        background-color: var(--er-bg-hover);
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
