import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  countUnreadNotifications,
  defaultSeedNotifications,
  dismissNotificationById,
  filterNotifications,
  filterNotificationsForAccount,
  markAllNotificationsRead,
  setNotificationReadState,
} from './notifications.rules';

describe('notifications.rules', () => {
  it('seeds corporate eReturn alerts with both read and unread entries', () => {
    const items = defaultSeedNotifications();
    assert.ok(items.length >= 4);
    assert.equal(countUnreadNotifications(items), 4);
    assert.equal(filterNotifications(items, 'unread').length, 4);
    assert.equal(filterNotifications(items, 'all').length, items.length);
  });

  it('toggles single item read state without mutating source array', () => {
    const items = defaultSeedNotifications();
    const targetId = items[0].id;
    const readNext = setNotificationReadState(items, targetId, true);
    assert.equal(countUnreadNotifications(items), 4);
    assert.equal(countUnreadNotifications(readNext), 3);

    const unreadAgain = setNotificationReadState(readNext, targetId, false);
    assert.equal(countUnreadNotifications(unreadAgain), 4);
  });

  it('marks all notifications read and dismisses single entries cleanly', () => {
    const items = defaultSeedNotifications();
    const allRead = markAllNotificationsRead(items);
    assert.equal(countUnreadNotifications(allRead), 0);

    const remaining = dismissNotificationById(items, items[0].id);
    assert.equal(remaining.length, items.length - 1);
    assert.equal(remaining.some((item) => item.id === items[0].id), false);
  });

  it('filters corporate-only alerts out of Individual sessions including legacy unannotated items', () => {
    const seeded = defaultSeedNotifications();
    const individualItems = filterNotificationsForAccount(seeded, 'individual');
    assert.equal(individualItems.length, 2);
    assert.equal(
      individualItems.some((item) =>
        item.route === '/audited-accounts' ||
        item.route === '/income-computation' ||
        item.route === '/regular-return',
      ),
      false,
    );
    assert.equal(countUnreadNotifications(individualItems), 1);

    const legacy = seeded.map(({ accountScope: _drop, ...rest }) => rest);
    const legacyIndividual = filterNotificationsForAccount(legacy, 'individual');
    assert.equal(legacyIndividual.length, 2);
  });
});
