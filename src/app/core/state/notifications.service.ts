import { Injectable, computed, inject, signal } from '@angular/core';
import {
  NotificationItem,
  countUnreadNotifications,
  defaultSeedNotifications,
  dismissNotificationById,
  isNotificationItemArray,
  markAllNotificationsRead,
  setNotificationReadState,
} from './notifications.rules';
import { StorageService } from './storage.service';

@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private readonly storage = inject(StorageService);
  private readonly storageKey = this.storage.makeKey('notifications');

  private readonly itemsSignal = signal<readonly NotificationItem[]>(defaultSeedNotifications());

  readonly items = this.itemsSignal.asReadonly();
  readonly unreadCount = computed(() => countUnreadNotifications(this.itemsSignal()));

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
    this.itemsSignal.update((current) => markAllNotificationsRead(current));
    this.persist();
  }

  dismiss(id: string): void {
    this.itemsSignal.update((current) => dismissNotificationById(current, id));
    this.persist();
  }

  clearAll(): void {
    this.itemsSignal.set([]);
    this.persist();
  }

  restoreDefaults(): void {
    this.itemsSignal.set(defaultSeedNotifications());
    this.persist();
  }
}
