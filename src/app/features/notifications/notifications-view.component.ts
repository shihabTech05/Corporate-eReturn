import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AccountSessionService } from '../../core/state/account-session.service';
import { LanguageService } from '../../core/state/language.service';
import {
  NotificationCategory,
  NotificationItem,
} from '../../core/state/notifications.rules';
import { NotificationsService } from '../../core/state/notifications.service';
import { ToastService } from '../../core/state/toast.service';
import { AppButtonComponent } from '../../shared/components/app-button/app-button.component';
import { PageFrameComponent } from '../../shared/components/page-frame/page-frame.component';
import { RecordRegisterComponent } from '../../shared/components/record-register/record-register.component';
import {
  RegisterFilterField,
  RegisterFilterValues,
  RegisterTabOption,
} from '../../shared/components/record-register/record-register.rules';

type NotificationTabId = 'all' | 'unread' | NotificationCategory;

@Component({
  selector: 'er-notifications-view',
  standalone: true,
  imports: [CommonModule, AppButtonComponent, PageFrameComponent, RecordRegisterComponent],
  template: `
    <section class="er-page-shell" aria-labelledby="er-notif-heading">
      <er-page-frame
        [title]="i18n.t('notif.title')"
        [subtitle]="accountSession.isIndividual()
          ? (i18n.isBangla()
            ? 'আপনার ব্যক্তিগত রিটার্নের সময়সীমা ও খসড়া কার্যক্রমের বিজ্ঞপ্তি।'
            : 'Filing reminders and draft activity for your individual returns.')
          : i18n.t('notif.subtitle')"
        [tabs]="tabs()"
        [tabsAriaLabel]="i18n.t('notif.title')"
        [activeTabId]="activeTab()"
        tabsMobileSelectId="er-notif-tab-select"
        (tabChange)="onTabChange($event)"
      >
        <div page-actions class="d-flex flex-wrap align-items-center gap-2">
          @if (notifications.unreadCount() > 0) {
            <er-button
              [label]="i18n.t('notif.markAllRead')"
              variant="secondary"
              size="md"
              icon="fi-rr-check-double"
              (clicked)="markAllRead()"
            />
          }
          @if (notifications.items().length > 0) {
            <er-button
              [label]="i18n.t('notif.clearAll')"
              variant="quiet"
              size="md"
              icon="fi-rr-trash"
              (clicked)="clearAll()"
            />
          } @else {
            <er-button
              [label]="i18n.t('notif.restoreSamples')"
              variant="secondary"
              size="md"
              icon="fi-rr-rotate-left"
              (clicked)="restoreSamples()"
            />
          }
        </div>

        <er-record-register
          [title]="i18n.isBangla() ? 'বিজ্ঞপ্তি তালিকা' : 'Activity register'"
          [countLabel]="filteredItems().length + (filteredItems().length === 1 ? ' item' : ' items')"
          [searchable]="true"
          [searchPlaceholder]="i18n.isBangla() ? 'বিজ্ঞপ্তি খুঁজুন' : 'Search notifications'"
          [searchAriaLabel]="i18n.isBangla() ? 'বিজ্ঞপ্তি খুঁজুন' : 'Search notifications'"
          [searchQuery]="searchQuery()"
          [filters]="notificationFilterFields()"
          [filterValues]="notificationFilterValues()"
          [filterButtonAriaLabel]="i18n.isBangla() ? 'বিজ্ঞপ্তি ফিল্টার করুন' : 'Filter notifications by status or category'"
          [applyFilterLabel]="i18n.isBangla() ? 'ফিল্টার প্রয়োগ করুন' : 'Apply filters'"
          [resetFilterLabel]="i18n.isBangla() ? 'রিসেট' : 'Reset'"
          [clearSearchAriaLabel]="i18n.isBangla() ? 'অনুসন্ধান মুছুন' : 'Clear search'"
          [isBangla]="i18n.isBangla()"
          filterPanelTestId="notification-filters"
          [customBody]="true"
          (searchChange)="searchQuery.set($event)"
          (filtersApply)="onFiltersApply($event)"
          (filtersReset)="resetFilters()"
        >
        <div register-body>
          @if (filteredItems().length > 0) {
            <div class="er-notif-list" role="list">
              @for (item of filteredItems(); track item.id) {
                <article
                  role="listitem"
                  class="er-notif-card"
                  [class.is-unread]="!item.read"
                >
                  <div class="er-notif-icon-tile" [attr.data-category]="item.category" aria-hidden="true">
                    <i [class]="'fi ' + categoryIcon(item.category)"></i>
                  </div>

                  <div class="er-notif-content min-w-0 flex-grow-1">
                    <div class="er-notif-head d-flex flex-wrap align-items-start justify-content-between gap-2 mb-1">
                      <div class="d-flex align-items-center gap-2 min-w-0">
                        @if (!item.read) {
                          <span class="er-notif-unread-dot" [attr.aria-label]="i18n.t('notif.unreadCount')"></span>
                        }
                        <h2 class="er-notif-card-title mb-0">{{ titleOf(item) }}</h2>
                      </div>
                      <div class="er-notif-head-meta d-flex align-items-center gap-2 flex-shrink-0">
                        <span class="er-notif-time">{{ timestampOf(item) }}</span>
                        <button
                          type="button"
                          class="er-notif-dismiss-mobile"
                          [attr.aria-label]="i18n.t('notif.dismiss') + ': ' + titleOf(item)"
                          (click)="dismiss(item.id)"
                        >
                          <i class="fi fi-rr-cross-small" aria-hidden="true"></i>
                        </button>
                      </div>
                    </div>

                    <p class="er-notif-card-body mb-2">{{ messageOf(item) }}</p>

                    <div class="er-notif-footer d-flex flex-wrap align-items-center justify-content-between gap-2">
                      <span class="er-notif-category">{{ categoryLabel(item.category) }}</span>

                      <div class="er-notif-actions d-flex flex-wrap align-items-center gap-2">
                        @if (item.route) {
                          <er-button
                            [label]="i18n.t('notif.open')"
                            variant="secondary"
                            size="md"
                            icon="fi-rr-arrow-right"
                            iconPosition="end"
                            (clicked)="openNotification(item)"
                          />
                        }
                        <er-button
                          [label]="item.read ? i18n.t('notif.markUnread') : i18n.t('notif.markRead')"
                          variant="quiet"
                          size="md"
                          [icon]="item.read ? 'fi-rr-envelope' : 'fi-rr-check'"
                          (clicked)="toggleRead(item.id)"
                        />
                        <er-button
                          class="er-notif-dismiss-desktop"
                          [label]="i18n.t('notif.dismiss')"
                          variant="quiet"
                          size="md"
                          [iconOnly]="true"
                          icon="fi-rr-cross-small"
                          [ariaLabel]="i18n.t('notif.dismiss') + ': ' + titleOf(item)"
                          (clicked)="dismiss(item.id)"
                        />
                      </div>
                    </div>
                  </div>
                </article>
              }
            </div>
          } @else {
            <div class="er-notif-empty">
              <span class="er-notif-empty-icon" aria-hidden="true">
                <i class="fi fi-rr-bell-slash"></i>
              </span>
              <h2 class="er-notif-empty-title mb-1">
                {{ activeTab() === 'unread' ? i18n.t('notif.emptyUnreadTitle') : i18n.t('notif.emptyAllTitle') }}
              </h2>
              <p class="er-notif-empty-body mb-3">
                {{ activeTab() === 'unread' ? i18n.t('notif.emptyUnreadBody') : i18n.t('notif.emptyAllBody') }}
              </p>
              @if (activeTab() !== 'all' || statusFilter() !== 'all' || categoryFilter() !== 'all' || searchQuery()) {
                <er-button
                  [label]="i18n.t('notif.filterAll')"
                  variant="secondary"
                  size="md"
                  (clicked)="resetFilters()"
                />
              } @else {
                <er-button
                  [label]="i18n.t('notif.restoreSamples')"
                  variant="secondary"
                  size="md"
                  icon="fi-rr-rotate-left"
                  (clicked)="restoreSamples()"
                />
              }
            </div>
          }
        </div>
      </er-record-register>
      </er-page-frame>
    </section>
  `,
  styles: [
    `
      .er-page-shell {
        display: flex;
        flex-direction: column;
        gap: 14px;
        width: 100%;
      }

      .er-notif-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .er-notif-card {
        background: var(--er-bg-surface);
        border: 1px solid var(--er-border);
        border-radius: var(--er-radius-md);
        padding: 0.95rem 1.15rem;
        box-shadow: var(--er-shadow-xs);
        display: flex;
        align-items: flex-start;
        gap: 0.875rem;
        transition: border-color 0.14s ease, background-color 0.14s ease;

        &:hover {
          border-color: var(--er-border-strong);
          background: var(--er-bg-hover);
        }

        &.is-unread {
          border-color: var(--er-info-border);
          background: linear-gradient(90deg, rgba(232, 241, 250, 0.5) 0%, var(--er-bg-surface) 140px);
        }
      }

      .er-notif-icon-tile {
        width: 38px;
        height: 38px;
        border-radius: 10px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 1rem;
        flex-shrink: 0;
        background: var(--er-bg-subtle);
        color: var(--er-ink-secondary);
        border: 1px solid var(--er-border);

        &[data-category='deadline'] {
          background: var(--er-warning-bg);
          color: var(--er-warning);
          border-color: var(--er-warning-border);
        }

        &[data-category='reconciliation'] {
          background: var(--er-primary-soft);
          color: var(--er-primary);
          border-color: var(--er-info-border);
        }

        &[data-category='document'] {
          background: var(--er-success-bg);
          color: var(--er-success);
          border-color: var(--er-success-border);
        }
      }

      .er-notif-unread-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: var(--er-primary);
        flex-shrink: 0;
      }

      .er-notif-card-title {
        font-size: 0.94rem;
        font-weight: var(--er-fw-semibold);
        color: var(--er-ink);
        line-height: 1.32;
      }

      .er-notif-time {
        font-size: 0.8rem;
        color: var(--er-ink-muted);
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
      }

      .er-notif-card-body {
        font-size: 0.84rem;
        color: var(--er-ink-secondary);
        line-height: 1.45;
        max-width: 78ch;
      }

      .er-notif-category {
        font-size: 0.78rem;
        font-weight: var(--er-fw-medium);
        color: var(--er-ink-muted);
      }

      .er-notif-empty {
        background: var(--er-bg-subtle);
        border: 1px dashed var(--er-border-strong);
        border-radius: 12px;
        padding: 36px 20px;
        text-align: center;
        display: flex;
        flex-direction: column;
        align-items: center;
      }

      .er-notif-empty-icon {
        width: 44px;
        height: 44px;
        border-radius: 12px;
        background: var(--er-bg-surface);
        border: 1px solid var(--er-border);
        color: var(--er-ink-muted);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 1.15rem;
        margin-bottom: 10px;
      }

      .er-notif-empty-title {
        font-size: 1rem;
        font-weight: var(--er-fw-semibold);
        color: var(--er-ink);
      }

      .er-notif-empty-body {
        font-size: 0.875rem;
        color: var(--er-ink-muted);
        max-width: 44ch;
      }

      .er-notif-dismiss-mobile {
        display: none;
        appearance: none;
        border: 0;
        background: transparent;
        color: var(--er-ink-muted);
        width: 34px;
        height: 34px;
        border-radius: 10px;
        align-items: center;
        justify-content: center;
        cursor: pointer;

        &:active {
          background: var(--er-bg-subtle);
          color: var(--er-ink);
        }
      }

      @media (max-width: 760px) {
        .er-notif-card {
          padding: 13px 12px;
          gap: 10px;
        }

        .er-notif-icon-tile {
          width: 34px;
          height: 34px;
          border-radius: 9px;
          font-size: 0.95rem;
        }

        .er-notif-head {
          flex-wrap: nowrap !important;
          align-items: flex-start !important;
          gap: 6px !important;
        }

        .er-notif-time {
          display: none;
        }

        .er-notif-dismiss-mobile {
          display: inline-flex;
          margin: -6px -6px 0 0;
        }

        .er-notif-dismiss-desktop {
          display: none;
        }

        .er-notif-card-title {
          font-size: 0.9rem;
        }

        .er-notif-card-body {
          font-size: 0.8125rem;
          margin-bottom: 8px !important;
        }

        .er-notif-actions {
          gap: 6px !important;

          ::ng-deep er-button button {
            min-height: 36px;
            padding: 0 10px;
            border-radius: 9px;
            font-size: 0.78rem;
          }
        }
      }
    `,
  ],
})
export class NotificationsViewComponent {
  protected readonly accountSession = inject(AccountSessionService);
  protected readonly notifications = inject(NotificationsService);
  protected readonly i18n = inject(LanguageService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly activeTab = signal<NotificationTabId>('all');
  protected readonly searchQuery = signal<string>('');
  protected readonly statusFilter = signal<'all' | 'unread' | 'read'>('all');
  protected readonly categoryFilter = signal<'all' | NotificationCategory>('all');

  protected readonly notificationFilterFields = computed<readonly RegisterFilterField[]>(() => [
    {
      id: 'status',
      label: this.i18n.isBangla() ? 'অবস্থা' : 'Status',
      testId: 'notification-status-filter',
      options: [
        { value: 'all', label: this.i18n.isBangla() ? 'সব' : 'All notifications' },
        { value: 'unread', label: this.i18n.isBangla() ? 'অপঠিত' : 'Unread' },
        { value: 'read', label: this.i18n.isBangla() ? 'পঠিত' : 'Read' },
      ],
    },
    {
      id: 'category',
      label: this.i18n.isBangla() ? 'ধরন' : 'Category',
      testId: 'notification-category-filter',
      options: [
        { value: 'all', label: this.i18n.isBangla() ? 'সব ধরন' : 'All categories' },
        { value: 'deadline', label: this.categoryLabel('deadline') },
        { value: 'reconciliation', label: this.categoryLabel('reconciliation') },
        { value: 'document', label: this.categoryLabel('document') },
        { value: 'draft', label: this.categoryLabel('draft') },
      ],
    },
  ]);

  protected readonly notificationFilterValues = computed<RegisterFilterValues>(() => ({
    status: this.statusFilter(),
    category: this.categoryFilter(),
  }));

  protected readonly tabs = computed<readonly RegisterTabOption[]>(() => {
    const items = this.notifications.items();
    const countCat = (cat: NotificationCategory) =>
      items.reduce((sum, i) => sum + (i.category === cat ? 1 : 0), 0);
    const list: RegisterTabOption[] = [
      { id: 'all', label: this.i18n.t('notif.filterAll'), count: items.length },
      { id: 'unread', label: this.i18n.t('notif.filterUnread'), count: this.notifications.unreadCount() },
    ];
    const cats: readonly NotificationCategory[] = ['deadline', 'reconciliation', 'document', 'draft'];
    for (const cat of cats) {
      const c = countCat(cat);
      if (c > 0 || this.activeTab() === cat) {
        list.push({ id: cat, label: this.categoryLabel(cat), count: c });
      }
    }
    return list;
  });

  protected readonly filteredItems = computed(() => {
    const tab = this.activeTab();
    const status = this.statusFilter();
    const cat = this.categoryFilter();
    const needle = this.searchQuery().trim().toLowerCase();
    return this.notifications.items().filter((item) => {
      if (tab === 'unread' && item.read) return false;
      if (tab !== 'all' && tab !== 'unread' && item.category !== tab) return false;
      if (status === 'unread' && item.read) return false;
      if (status === 'read' && !item.read) return false;
      if (cat !== 'all' && item.category !== cat) return false;
      if (!needle) return true;
      const text = `${item.titleEn} ${item.titleBn} ${item.messageEn} ${item.messageBn}`.toLowerCase();
      return text.includes(needle);
    });
  });

  onTabChange(tabId: string): void {
    this.activeTab.set(tabId as NotificationTabId);
    if (tabId === 'all') {
      this.statusFilter.set('all');
      this.categoryFilter.set('all');
    } else if (tabId === 'unread') {
      this.statusFilter.set('unread');
      this.categoryFilter.set('all');
    } else {
      this.statusFilter.set('all');
      this.categoryFilter.set(tabId as NotificationCategory);
    }
  }

  onFiltersApply(values: Record<string, string>): void {
    const nextStatus = (values['status'] || 'all') as 'all' | 'unread' | 'read';
    const nextCat = (values['category'] || 'all') as 'all' | NotificationCategory;
    this.statusFilter.set(nextStatus);
    this.categoryFilter.set(nextCat);
    if (nextCat !== 'all') {
      this.activeTab.set(nextCat);
    } else if (nextStatus === 'unread') {
      this.activeTab.set('unread');
    } else {
      this.activeTab.set('all');
    }
  }

  resetFilters(): void {
    this.activeTab.set('all');
    this.statusFilter.set('all');
    this.categoryFilter.set('all');
    this.searchQuery.set('');
  }

  titleOf(item: NotificationItem): string {
    return this.i18n.isBangla() ? item.titleBn : item.titleEn;
  }

  messageOf(item: NotificationItem): string {
    return this.i18n.isBangla() ? item.messageBn : item.messageEn;
  }

  timestampOf(item: NotificationItem): string {
    return this.i18n.isBangla() ? item.timestampBn : item.timestampEn;
  }

  categoryIcon(category: NotificationCategory): string {
    switch (category) {
      case 'deadline':
        return 'fi-rr-calendar';
      case 'reconciliation':
        return 'fi-rr-checkbox';
      case 'document':
        return 'fi-rr-document';
      case 'draft':
      default:
        return 'fi-rr-journal-alt';
    }
  }

  categoryLabel(category: NotificationCategory): string {
    switch (category) {
      case 'deadline':
        return this.i18n.t('notif.catDeadline');
      case 'reconciliation':
        return this.i18n.t('notif.catReconciliation');
      case 'document':
        return this.i18n.t('notif.catDocument');
      case 'draft':
      default:
        return this.i18n.t('notif.catDraft');
    }
  }

  openNotification(item: NotificationItem): void {
    this.notifications.markAsRead(item.id);
    if (item.route) {
      void this.router.navigate([item.route], { queryParams: item.queryParams });
    }
  }

  toggleRead(id: string): void {
    this.notifications.toggleRead(id);
  }

  markAllRead(): void {
    this.notifications.markAllRead();
    this.toast.show(this.i18n.t('notif.toastAllRead'), 'success');
  }

  dismiss(id: string): void {
    this.notifications.dismiss(id);
    this.toast.show(this.i18n.t('notif.toastDismissed'), 'info');
  }

  clearAll(): void {
    this.notifications.clearAll();
    this.toast.show(this.i18n.t('notif.toastCleared'), 'info');
  }

  restoreSamples(): void {
    this.notifications.restoreDefaults();
    this.activeTab.set('all');
    this.searchQuery.set('');
    this.toast.show(this.i18n.t('notif.toastRestored'), 'success');
  }
}
