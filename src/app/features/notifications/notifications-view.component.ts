import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AccountSessionService } from '../../core/state/account-session.service';
import { LanguageService } from '../../core/state/language.service';
import {
  NotificationCategory,
  NotificationFilter,
  NotificationItem,
  filterNotifications,
} from '../../core/state/notifications.rules';
import { NotificationsService } from '../../core/state/notifications.service';
import { ToastService } from '../../core/state/toast.service';
import { AppButtonComponent } from '../../shared/components/app-button/app-button.component';

@Component({
  selector: 'er-notifications-view',
  standalone: true,
  imports: [CommonModule, AppButtonComponent],
  template: `
    <section class="er-page-shell" aria-labelledby="er-notif-heading">
      <header class="er-page-header d-flex flex-wrap align-items-start justify-content-between gap-3">
        <div class="min-w-0">
          <h1 id="er-notif-heading" class="er-page-title mb-1">
            {{ i18n.t('notif.title') }}
          </h1>
          <p class="er-page-subtitle mb-0">
            @if (accountSession.isIndividual()) {
              {{ i18n.isBangla()
                ? 'আপনার ব্যক্তিগত রিটার্নের সময়সীমা ও খসড়া কার্যক্রমের বিজ্ঞপ্তি।'
                : 'Filing reminders and draft activity for your individual returns.' }}
            } @else {
              {{ i18n.t('notif.subtitle') }}
            }
          </p>
        </div>

        <div class="d-flex flex-wrap align-items-center gap-2">
          @if (notifications.unreadCount() > 0) {
            <er-button
              [label]="i18n.t('notif.markAllRead')"
              variant="secondary"
              size="md"
              icon="bi-check2-all"
              (clicked)="markAllRead()"
            />
          }
          @if (notifications.items().length > 0) {
            <er-button
              [label]="i18n.t('notif.clearAll')"
              variant="quiet"
              size="md"
              icon="bi-trash3"
              (clicked)="clearAll()"
            />
          } @else {
            <er-button
              [label]="i18n.t('notif.restoreSamples')"
              variant="secondary"
              size="md"
              icon="bi-arrow-counterclockwise"
              (clicked)="restoreSamples()"
            />
          }
        </div>
      </header>

      <div class="er-notif-toolbar d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div class="er-notif-segmented" role="tablist" [attr.aria-label]="i18n.t('notif.title')">
          <button
            type="button"
            role="tab"
            class="er-notif-tab"
            [class.is-active]="filter() === 'all'"
            [attr.aria-selected]="filter() === 'all'"
            (click)="filter.set('all')"
          >
            <span>{{ i18n.t('notif.filterAll') }}</span>
            <span class="er-notif-tab-count">{{ notifications.items().length }}</span>
          </button>
          <button
            type="button"
            role="tab"
            class="er-notif-tab"
            [class.is-active]="filter() === 'unread'"
            [attr.aria-selected]="filter() === 'unread'"
            (click)="filter.set('unread')"
          >
            <span>{{ i18n.t('notif.filterUnread') }}</span>
            <span class="er-notif-tab-count">{{ notifications.unreadCount() }}</span>
          </button>
        </div>

        <span class="er-notif-summary">
          @if (notifications.unreadCount() > 0) {
            {{ notifications.unreadCount() }} {{ i18n.t('notif.unreadCount') }}
          } @else {
            {{ i18n.t('notif.allCaughtUp') }}
          }
        </span>
      </div>

      @if (filteredItems().length > 0) {
        <div class="er-notif-list" role="list">
          @for (item of filteredItems(); track item.id) {
            <article
              role="listitem"
              class="er-notif-card"
              [class.is-unread]="!item.read"
            >
              <div class="er-notif-icon-tile" [attr.data-category]="item.category" aria-hidden="true">
                <i [class]="'bi ' + categoryIcon(item.category)"></i>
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
                      <i class="bi bi-x-lg" aria-hidden="true"></i>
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
                        icon="bi-arrow-right"
                        iconPosition="end"
                        (clicked)="openNotification(item)"
                      />
                    }
                    <er-button
                      [label]="item.read ? i18n.t('notif.markUnread') : i18n.t('notif.markRead')"
                      variant="quiet"
                      size="md"
                      [icon]="item.read ? 'bi-envelope' : 'bi-check2'"
                      (clicked)="toggleRead(item.id)"
                    />
                    <er-button
                      class="er-notif-dismiss-desktop"
                      [label]="i18n.t('notif.dismiss')"
                      variant="quiet"
                      size="md"
                      [iconOnly]="true"
                      icon="bi-x-lg"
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
            <i class="bi bi-bell-slash"></i>
          </span>
          <h2 class="er-notif-empty-title mb-1">
            {{ filter() === 'unread' ? i18n.t('notif.emptyUnreadTitle') : i18n.t('notif.emptyAllTitle') }}
          </h2>
          <p class="er-notif-empty-body mb-3">
            {{ filter() === 'unread' ? i18n.t('notif.emptyUnreadBody') : i18n.t('notif.emptyAllBody') }}
          </p>
          @if (filter() === 'unread' && notifications.items().length > 0) {
            <er-button
              [label]="i18n.t('notif.filterAll')"
              variant="secondary"
              size="md"
              (clicked)="filter.set('all')"
            />
          } @else {
            <er-button
              [label]="i18n.t('notif.restoreSamples')"
              variant="secondary"
              size="md"
              icon="bi-arrow-counterclockwise"
              (clicked)="restoreSamples()"
            />
          }
        </div>
      }
    </section>
  `,
  styles: [
    `
      .er-page-shell {
        display: flex;
        flex-direction: column;
        gap: 20px;
        width: 100%;
      }

      .er-page-header {
        background: var(--er-bg-surface);
        border: 1px solid var(--er-border);
        border-radius: var(--er-radius-lg);
        padding: 22px 24px;
        box-shadow: var(--er-shadow-xs);
      }

      .er-page-title {
        font-size: var(--er-fs-xl);
        font-weight: var(--er-fw-semibold);
        color: var(--er-ink);
        letter-spacing: -0.02em;
      }

      .er-page-subtitle {
        font-size: var(--er-fs-sm);
        color: var(--er-ink-muted);
        max-width: 68ch;
      }

      .er-notif-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
      }

      .er-notif-segmented {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        background: var(--er-bg-surface);
        border: 1px solid var(--er-border);
        border-radius: var(--er-radius-pill);
        padding: 4px;
        box-shadow: var(--er-shadow-xs);
      }

      .er-notif-tab {
        appearance: none;
        border: 0;
        background: transparent;
        color: var(--er-ink-secondary);
        min-height: 36px;
        padding: 0 14px;
        border-radius: var(--er-radius-pill);
        font-size: var(--er-fs-sm);
        font-weight: var(--er-fw-medium);
        display: inline-flex;
        align-items: center;
        gap: 8px;
        cursor: pointer;
        transition: background-color 0.14s ease, color 0.14s ease;

        &:hover:not(.is-active) {
          background: var(--er-bg-subtle);
          color: var(--er-ink);
        }

        &.is-active {
          background: var(--er-primary-soft);
          color: var(--er-primary);
          font-weight: var(--er-fw-semibold);
        }
      }

      .er-notif-tab-count {
        font-size: var(--er-fs-sm);
        font-variant-numeric: tabular-nums;
        color: inherit;
        opacity: 0.8;
      }

      .er-notif-summary {
        font-size: var(--er-fs-sm);
        font-weight: var(--er-fw-medium);
        color: var(--er-ink-muted);
        font-variant-numeric: tabular-nums;
      }

      .er-notif-list {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .er-notif-card {
        background: var(--er-bg-surface);
        border: 1px solid var(--er-border);
        border-radius: var(--er-radius-lg);
        padding: 18px 20px;
        box-shadow: var(--er-shadow-xs);
        display: flex;
        align-items: flex-start;
        gap: 16px;
        transition: border-color 0.15s ease, box-shadow 0.15s ease;

        &.is-unread {
          border-color: var(--er-info-border);
          background: linear-gradient(90deg, rgba(238, 244, 255, 0.55) 0%, var(--er-bg-surface) 140px);
        }
      }

      .er-notif-icon-tile {
        width: 40px;
        height: 40px;
        border-radius: 12px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 1.1rem;
        flex-shrink: 0;
        background: var(--er-bg-subtle);
        color: var(--er-ink-secondary);
        border: 1px solid var(--er-border);

        &[data-category='deadline'] {
          background: var(--er-warning-bg);
          color: var(--er-warning-ink);
          border-color: var(--er-warning-border);
        }

        &[data-category='reconciliation'] {
          background: var(--er-primary-soft);
          color: var(--er-primary);
          border-color: var(--er-info-border);
        }

        &[data-category='document'] {
          background: var(--er-success-bg);
          color: var(--er-success-ink);
          border-color: var(--er-success-border);
        }
      }

      .er-notif-unread-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--er-primary);
        flex-shrink: 0;
      }

      .er-notif-card-title {
        font-size: var(--er-fs-base);
        font-weight: var(--er-fw-semibold);
        color: var(--er-ink);
        line-height: 1.35;
      }

      .er-notif-time {
        font-size: var(--er-fs-sm);
        color: var(--er-ink-muted);
        white-space: nowrap;
      }

      .er-notif-card-body {
        font-size: var(--er-fs-sm);
        color: var(--er-ink-secondary);
        line-height: 1.5;
        max-width: 78ch;
      }

      .er-notif-category {
        font-size: var(--er-fs-sm);
        font-weight: var(--er-fw-medium);
        color: var(--er-ink-muted);
        padding: 4px 10px;
        border-radius: 8px;
        background: var(--er-bg-subtle);
        border: 1px solid var(--er-border);
      }

      .er-notif-empty {
        background: var(--er-bg-surface);
        border: 1px solid var(--er-border);
        border-radius: var(--er-radius-lg);
        padding: 48px 24px;
        text-align: center;
        box-shadow: var(--er-shadow-xs);
        display: flex;
        flex-direction: column;
        align-items: center;
      }

      .er-notif-empty-icon {
        width: 52px;
        height: 52px;
        border-radius: 14px;
        background: var(--er-bg-subtle);
        border: 1px solid var(--er-border);
        color: var(--er-ink-muted);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: var(--er-fs-lg);
        margin-bottom: 14px;
      }

      .er-notif-empty-title {
        font-size: var(--er-fs-lg);
        font-weight: var(--er-fw-semibold);
        color: var(--er-ink);
      }

      .er-notif-empty-body {
        font-size: var(--er-fs-base);
        color: var(--er-ink-muted);
        max-width: 46ch;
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
        .er-page-shell {
          gap: 12px;
        }

        .er-page-header {
          padding: 14px 14px 12px;
          border-radius: 16px;
          gap: 10px !important;

          .er-page-title {
            font-size: 1.25rem;
          }

          .er-page-subtitle {
            font-size: 0.8125rem;
            line-height: 1.35;
          }

          > .d-flex {
            width: 100%;
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 8px !important;

            ::ng-deep er-button {
              width: 100%;
            }

            ::ng-deep er-button button {
              width: 100%;
              min-height: 40px;
              padding: 0 10px;
              border-radius: 10px;
              font-size: 0.8125rem;
              justify-content: center;
            }
          }
        }

        .er-notif-toolbar {
          gap: 8px !important;
        }

        .er-notif-segmented {
          width: 100%;
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          border-radius: 12px;
        }

        .er-notif-tab {
          min-height: 40px;
          justify-content: center;
          border-radius: 9px;
          font-size: 0.8125rem;
        }

        .er-notif-summary {
          display: none;
        }

        .er-notif-list {
          gap: 10px;
        }

        .er-notif-card {
          padding: 13px 12px;
          gap: 10px;
          border-radius: 14px;
        }

        .er-notif-icon-tile {
          width: 34px;
          height: 34px;
          border-radius: 10px;
          font-size: 0.95rem;
        }

        .er-notif-head {
          flex-wrap: nowrap !important;
          align-items: flex-start !important;
          gap: 6px !important;

          > .d-flex:first-child {
            align-items: flex-start !important;
          }
        }

        .er-notif-unread-dot {
          margin-top: 6px;
          flex-shrink: 0;
        }

        .er-notif-card-title {
          font-size: 0.9rem;
          line-height: 1.3;
        }

        .er-notif-time {
          font-size: 0.72rem;
          display: none;
        }

        .er-notif-dismiss-mobile {
          display: inline-flex;
          margin: -6px -6px 0 0;
        }

        .er-notif-dismiss-desktop {
          display: none;
        }

        .er-notif-card-body {
          font-size: 0.8125rem;
          line-height: 1.4;
          margin-bottom: 8px !important;
        }

        .er-notif-footer {
          flex-wrap: nowrap !important;
          gap: 6px !important;
          align-items: center !important;
          justify-content: space-between !important;
        }

        .er-notif-category {
          font-size: 0.6875rem;
          padding: 2px 7px;
          border-radius: 6px;
          white-space: nowrap;
          flex-shrink: 1;
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .er-notif-actions {
          flex-wrap: nowrap !important;
          flex-shrink: 0;
          gap: 6px !important;

          ::ng-deep er-button button {
            min-height: 34px;
            padding: 0 9px;
            border-radius: 9px;
            font-size: 0.75rem;
            white-space: nowrap;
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

  protected readonly filter = signal<NotificationFilter>('all');
  protected readonly filteredItems = computed(() =>
    filterNotifications(this.notifications.items(), this.filter()),
  );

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
        return 'bi-calendar-event';
      case 'reconciliation':
        return 'bi-check2-square';
      case 'document':
        return 'bi-file-earmark-text';
      case 'draft':
      default:
        return 'bi-journal-text';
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
    this.filter.set('all');
    this.toast.show(this.i18n.t('notif.toastRestored'), 'success');
  }
}
