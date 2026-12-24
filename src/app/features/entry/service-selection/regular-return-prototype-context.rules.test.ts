import assert from 'node:assert/strict';
import test from 'node:test';
import {
  REGULAR_RETURN_CONTEXT_HANDOFF_KEY,
  buildRegularReturnPrototypeContextHandoff,
  writeRegularReturnPrototypeContextHandoff,
} from './regular-return-prototype-context.rules';

const business = {
  id: 'biz-shapla',
  name: 'Shapla Consulting Ltd.',
  categories: ['Service'],
  financialYearEnd: '2026-06-30',
  statementBasis: 'separate',
};

test('creates a normalized handoff for a valid selected business and year', () => {
  assert.deepEqual(buildRegularReturnPrototypeContextHandoff(business, '2025-2026', 123), {
    version: 1,
    createdAt: 123,
    assessmentYear: '2025-2026',
    business,
  });
});

test('rejects incomplete business or invalid assessment year context', () => {
  assert.equal(buildRegularReturnPrototypeContextHandoff({ ...business, name: ' ' }, '2025-2026'), null);
  assert.equal(buildRegularReturnPrototypeContextHandoff(business, '2025-2027'), null);
  assert.equal(buildRegularReturnPrototypeContextHandoff({ ...business, financialYearEnd: '2026-02-31' }, '2025-2026'), null);
});

test('writes the handoff under a same-origin local storage key', () => {
  const entries = new Map<string, string>();
  const storage = { setItem: (key: string, value: string) => entries.set(key, value) };
  assert.equal(writeRegularReturnPrototypeContextHandoff(storage, business, '2025-2026', 123), true);
  assert.deepEqual(JSON.parse(entries.get(REGULAR_RETURN_CONTEXT_HANDOFF_KEY) ?? '{}'), {
    version: 1,
    createdAt: 123,
    assessmentYear: '2025-2026',
    business,
  });
});

test('reports storage failure without navigating', () => {
  const storage = { setItem: () => { throw new Error('blocked'); } };
  assert.equal(writeRegularReturnPrototypeContextHandoff(storage, business, '2025-2026', 123), false);
});
