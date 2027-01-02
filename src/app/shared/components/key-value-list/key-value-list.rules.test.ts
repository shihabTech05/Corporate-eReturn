import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  resolveKeyValueDisplay,
  resolveKeyValueGridClass,
} from './key-value-list.rules';

describe('key-value-list.rules', () => {
  it('returns maskedValue when not revealed and full value when revealed', () => {
    const item = {
      label: 'TIN',
      value: '482910374652',
      maskedValue: '482*********',
    };
    assert.equal(resolveKeyValueDisplay(item, false), '482*********');
    assert.equal(resolveKeyValueDisplay(item, true), '482910374652');
  });

  it('returns raw value when no maskedValue is configured', () => {
    const item = { label: 'District', value: 'Dhaka' };
    assert.equal(resolveKeyValueDisplay(item, false), 'Dhaka');
    assert.equal(resolveKeyValueDisplay(item, true), 'Dhaka');
  });

  it('maps column counts to grid modifier classes', () => {
    assert.equal(resolveKeyValueGridClass(1), 'er-kv-grid--1');
    assert.equal(resolveKeyValueGridClass(2), 'er-kv-grid--2');
    assert.equal(resolveKeyValueGridClass(3), 'er-kv-grid--3');
  });
});
