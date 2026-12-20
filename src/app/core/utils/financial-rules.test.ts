import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  calculateParentNetFromChildren,
  deriveStatementPeriodLabels,
  formatBdCurrency,
  parseCurrencyInput,
  reconcileBalanceSheet,
  validateDepreciationRate,
  validateUniqueNoteMapping,
} from './financial-rules.ts';

describe('financial-rules: Bangladesh currency formatting & parsing', () => {
  it('formats large positive integers with Indian/Bangladesh grouping', () => {
    assert.equal(formatBdCurrency(37761072494), '37,76,10,72,494');
    assert.equal(formatBdCurrency(0), '0');
  });

  it('formats negative values in accounting parentheses', () => {
    assert.equal(formatBdCurrency(-2914578773), '(2,91,45,78,773)');
  });

  it('parses comma-formatted and parenthesized negative inputs', () => {
    assert.equal(parseCurrencyInput('37,76,10,72,494'), 37761072494);
    assert.equal(parseCurrencyInput('(2,91,45,78,773)'), -2914578773);
    assert.equal(parseCurrencyInput('-12500.5'), -12500.5);
    assert.equal(parseCurrencyInput('not-a-number'), null);
  });
});

describe('financial-rules: parent-child signed net calculation', () => {
  it('computes net positive parent total from mixed signed children', () => {
    const result = calculateParentNetFromChildren([
      { id: 'c1', label: 'Cash in hand', sign: '+', magnitude: 500000 },
      { id: 'c2', label: 'Bank overdraft offset', sign: '-', magnitude: 120000 },
    ]);
    assert.equal(result.netValue, 380000);
    assert.equal(result.sign, '+');
    assert.equal(result.isNegative, false);
  });

  it('retains negative sign automatically when child deductions exceed additions', () => {
    const result = calculateParentNetFromChildren([
      { id: 'c1', label: 'Gross right-of-use asset', sign: '+', magnitude: 1000000 },
      { id: 'c2', label: 'Accumulated amortization & impairment', sign: '-', magnitude: 3914578773 },
    ]);
    assert.equal(result.netValue, -3913578773);
    assert.equal(result.sign, '-');
    assert.equal(result.isNegative, true);
  });
});

describe('financial-rules: balance sheet equation validation', () => {
  it('detects balanced sheet when Total Assets equals Equity + Liabilities', () => {
    const result = reconcileBalanceSheet(93382781724, 9767815312, 83614966412);
    assert.equal(result.isBalanced, true);
    assert.equal(result.difference, 0);
  });

  it('reports explicit mismatch amount when Total Assets differs from Equity + Liabilities', () => {
    const result = reconcileBalanceSheet(93382781724, 9767815312, 94218424741);
    assert.equal(result.isBalanced, false);
    assert.equal(result.difference, -10603458329);
    assert.match(result.message, /10,60,34,58,329/);
  });
});

describe('financial-rules: duplicate note mapping & depreciation rate', () => {
  const existing = [
    { locationId: 'ppe', locationLabel: 'Property, Plant and Equipment', noteNumber: '8' },
    { locationId: 'equity-inv', locationLabel: 'Equity-accounted investees', noteNumber: '10' },
  ];

  it('rejects duplicate note mapped to another account head', () => {
    const check = validateUniqueNoteMapping('8', 'intangibles', existing);
    assert.equal(check.isDuplicate, true);
    assert.equal(check.conflictingLocationLabel, 'Property, Plant and Equipment');
  });

  it('allows keeping the same note on the same account head', () => {
    const check = validateUniqueNoteMapping('8', 'ppe', existing);
    assert.equal(check.isDuplicate, false);
  });

  it('restricts depreciation rate strictly to 0%–100% inclusive', () => {
    assert.equal(validateDepreciationRate(0).isValid, true);
    assert.equal(validateDepreciationRate(20).isValid, true);
    assert.equal(validateDepreciationRate(100).isValid, true);
    assert.equal(validateDepreciationRate(-0.1).isValid, false);
    assert.equal(validateDepreciationRate(100.5).isValid, false);
    assert.equal(validateDepreciationRate('').isValid, false);
  });
});

describe('financial-rules: statement period label derivation', () => {
  it('derives current and prior reporting dates from standard Bangladesh FY end', () => {
    const june = deriveStatementPeriodLabels('2026-06-30');
    assert.equal(june.currentPeriodLabel, '30 JUN 2026');
    assert.equal(june.priorPeriodLabel, '01 JUL 2025');

    const dec = deriveStatementPeriodLabels('2025-12-31');
    assert.equal(dec.currentPeriodLabel, '31 DEC 2025');
    assert.equal(dec.priorPeriodLabel, '01 JAN 2025');
  });

  it('falls back safely when financialYearEnd is empty or malformed', () => {
    const fallback = deriveStatementPeriodLabels('');
    assert.equal(fallback.currentPeriodLabel, '30 JUN 2026');
    assert.equal(fallback.priorPeriodLabel, '01 JUL 2025');
  });
});
