import { Injectable, computed, inject, signal } from '@angular/core';
import { AccountSessionService } from './account-session.service';
import {
  NotificationItem,
  countUnreadNotifications,
  defaultSeedNotifications,
  dismissNotificationById,
  filterNotificationsForAccount,
  isNotificationItemArray,
  setNotificationReadState,
} from './notifications.rules';
import { StorageService } from './storage.service';

@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private readonly storage = inject(StorageService);
  private readonly accountSession = inject(AccountSessionService);
  private readonly storageKey = this.storage.makeKey('notifications');

  private readonly itemsSignal = signal<readonly NotificationItem[]>(defaultSeedNotifications());

  readonly items = computed(() =>
    filterNotificationsForAccount(this.itemsSignal(), this.accountSession.accountType()),
  );
  readonly unreadCount = computed(() => countUnreadNotifications(this.items()));

  constructor() {
    this.hydrate();
  }

  private hydrate(): void {
    const saved = this.storage.read<{ readonly items: NotificationItem[] }>(this.storageKey);
    if (saved && isNotificationItemArray(saved.items)) {
      this.itemsSignal.set(saved.items);
    }
  }

  private persist(): void {
    this.storage.write(this.storageKey, { items: [...this.itemsSignal()] });
  }

  markAsRead(id: string): void {
    this.itemsSignal.update((current) => setNotificationReadState(current, id, true));
    this.persist();
  }

  toggleRead(id: string): void {
    const target = this.itemsSignal().find((item) => item.id === id);
    if (!target) {
      return;
    }
    this.itemsSignal.update((current) => setNotificationReadState(current, id, !target.read));
    this.persist();
  }

  markAllRead(): void {
    const visibleIds = new Set(this.items().map((item) => item.id));
    this.itemsSignal.update((current) =>
      current.map((item) => (visibleIds.has(item.id) && !item.read ? { ...item, read: true } : item)),
    );
    this.persist();
  }

  dismiss(id: string): void {
    this.itemsSignal.update((current) => dismissNotificationById(current, id));
    this.persist();
  }

  clearAll(): void {
    const visibleIds = new Set(this.items().map((item) => item.id));
    this.itemsSignal.update((current) => current.filter((item) => !visibleIds.has(item.id)));
    this.persist();
  }

  restoreDefaults(): void {
    this.itemsSignal.set(defaultSeedNotifications());
    this.persist();
  }
}
