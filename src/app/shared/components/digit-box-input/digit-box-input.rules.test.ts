import test from 'node:test';
import assert from 'node:assert/strict';
import { applyDigitBackspace, applyDigitInputAt, toDigitArray } from './digit-box-input.rules';

test('toDigitArray normalizes non-digits and pads to requested length', () => {
  assert.deepEqual(toDigitArray('1234-56', 12), [
    '1', '2', '3', '4', '5', '6', '', '', '', '', '', '',
  ]);
  assert.equal(toDigitArray('12345678901299', 12).join(''), '123456789012');
});

test('applyDigitInputAt advances one cell per digit and supports pasting full 12-digit TIN', () => {
  const empty = toDigitArray('', 12);
  const single = applyDigitInputAt(empty, 0, '4', 12);
  assert.equal(single.digits[0], '4');
  assert.equal(single.nextFocusIndex, 1);

  const pasted = applyDigitInputAt(single.digits, 3, '1234-5678-9012', 12);
  assert.equal(pasted.value, '123456789012');
  assert.equal(pasted.nextFocusIndex, 11);

  const multiMid = applyDigitInputAt(empty, 4, '987', 12);
  assert.equal(multiMid.digits[4], '9');
  assert.equal(multiMid.digits[5], '8');
  assert.equal(multiMid.digits[6], '7');
  assert.equal(multiMid.nextFocusIndex, 7);
});

test('applyDigitBackspace clears current cell first, then steps backward', () => {
  const initial = toDigitArray('123', 12);
  const clearCurrent = applyDigitBackspace(initial, 2, 12);
  assert.equal(clearCurrent.value, '12');
  assert.equal(clearCurrent.nextFocusIndex, 2);

  const stepBack = applyDigitBackspace(clearCurrent.digits, 2, 12);
  assert.equal(stepBack.value, '1');
  assert.equal(stepBack.nextFocusIndex, 1);

  const atZero = applyDigitBackspace(toDigitArray('', 12), 0, 12);
  assert.equal(atZero.nextFocusIndex, 0);
});
