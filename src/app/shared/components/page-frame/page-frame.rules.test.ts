import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  PageFrameTabItem,
  UNIFIED_PAGE_STRUCTURE,
  resolveActivePageTabId,
  toWorkspaceTabItems,
} from './page-frame.rules';

const SAMPLE_TABS: readonly PageFrameTabItem[] = [
  { id: 'transactions', label: 'Transactions', count: 80 },
  { id: 'received', label: 'Received payments', count: 4 },
  { id: 'disabled', label: 'Locked', disabled: true, disabledReason: 'Unavailable' },
];

describe('page-frame.rules', () => {
  it('defines canonical vertical element order for unified portal pages', () => {
    assert.deepEqual(UNIFIED_PAGE_STRUCTURE, [
      'header',
      'tabs',
      'summary',
      'notice',
      'content',
    ]);
  });

  it('resolves active tab ID safely with enabled fallback', () => {
    assert.equal(resolveActivePageTabId([], 'transactions'), '');
    assert.equal(resolveActivePageTabId(SAMPLE_TABS, 'received'), 'received');
    assert.equal(resolveActivePageTabId(SAMPLE_TABS, 'missing'), 'transactions');
    assert.equal(
      resolveActivePageTabId(
        [
          { id: 'a', label: 'A', disabled: true },
          { id: 'b', label: 'B' },
        ],
        'missing',
      ),
      'b',
    );
  });

  it('maps PageFrameTabItem counts and explicit badges to er-tab-nav items', () => {
    const mapped = toWorkspaceTabItems([
      { id: 'one', label: 'One', count: 12 },
      { id: 'two', label: 'Two', count: 5, badge: 'New' },
      { id: 'three', label: 'Three' },
    ]);
    assert.equal(mapped[0].badge, '12');
    assert.equal(mapped[1].badge, 'New');
    assert.equal(mapped[2].badge, undefined);
  });
});
