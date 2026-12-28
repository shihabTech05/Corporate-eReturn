import test from 'node:test';
import assert from 'node:assert/strict';
import { getFocusableElements, resolveFocusTrapTarget, type FocusTrapElementLike } from './focus-trap';

function makeEl(id: string, opts: { disabled?: boolean; hidden?: boolean; tabIndex?: string; rects?: number } = {}) {
  const el: FocusTrapElementLike & { id: string; focused: boolean } = {
    id,
    focused: false,
    focus() {
      this.focused = true;
    },
    getAttribute(name: string) {
      if (name === 'tabindex') return opts.tabIndex ?? null;
      if (name === 'aria-hidden') return opts.hidden ? 'true' : null;
      return null;
    },
    hasAttribute(name: string) {
      if (name === 'disabled') return !!opts.disabled;
      if (name === 'hidden') return !!opts.hidden;
      return false;
    },
    getClientRects() {
      return { length: opts.rects ?? 1 };
    },
  };
  return el;
}

test('getFocusableElements filters out disabled, hidden, tabindex=-1, and zero-rect elements', () => {
  const a = makeEl('a');
  const disabled = makeEl('disabled', { disabled: true });
  const hidden = makeEl('hidden', { hidden: true });
  const negTab = makeEl('negTab', { tabIndex: '-1' });
  const invisible = makeEl('invisible', { rects: 0 });
  const b = makeEl('b');

  const result = getFocusableElements({
    querySelectorAll: () => [a, disabled, hidden, negTab, invisible, b],
  });

  assert.deepEqual(
    result.map((el) => (el as { id: string }).id),
    ['a', 'b'],
  );
});

test('resolveFocusTrapTarget wraps Tab from last to first and Shift+Tab from first to last', () => {
  const first = makeEl('first');
  const middle = makeEl('middle');
  const last = makeEl('last');
  const members = new Set<unknown>([first, middle, last]);
  const container = {
    focus() {},
    querySelectorAll: () => [first, middle, last],
    contains: (node: unknown) => members.has(node),
  };

  assert.equal(
    resolveFocusTrapTarget({ shiftKey: false, activeElement: last, focusables: [first, middle, last], container }),
    first,
  );
  assert.equal(
    resolveFocusTrapTarget({ shiftKey: true, activeElement: first, focusables: [first, middle, last], container }),
    last,
  );
  assert.equal(
    resolveFocusTrapTarget({ shiftKey: false, activeElement: middle, focusables: [first, middle, last], container }),
    null,
  );
  assert.equal(
    resolveFocusTrapTarget({ shiftKey: true, activeElement: middle, focusables: [first, middle, last], container }),
    null,
  );
});

test('resolveFocusTrapTarget handles container focus and outside focus gracefully', () => {
  const first = makeEl('first');
  const last = makeEl('last');
  const outside = makeEl('outside');
  const members = new Set<unknown>([first, last]);
  const container = {
    focus() {},
    querySelectorAll: () => [first, last],
    contains: (node: unknown) => members.has(node),
  };

  assert.equal(
    resolveFocusTrapTarget({ shiftKey: false, activeElement: container, focusables: [first, last], container }),
    first,
  );
  assert.equal(
    resolveFocusTrapTarget({ shiftKey: true, activeElement: container, focusables: [first, last], container }),
    last,
  );
  assert.equal(
    resolveFocusTrapTarget({ shiftKey: true, activeElement: outside, focusables: [first, last], container }),
    last,
  );
  assert.equal(
    resolveFocusTrapTarget({ shiftKey: false, activeElement: outside, focusables: [], container }),
    container,
  );
});
