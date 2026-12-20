import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createAciIncomeStatementData } from './income-statement.mock-data';
import {
  calculateIncomeStatementTotals,
  collectIncomeStatementNoteAssignments,
  getEffectiveIncomeRowAmounts,
  resolveIncomeRowDisplayLabel,
  validateTerminology,
} from './income-statement.rules';

describe('income-statement.rules', () => {
  it('computes exact supplied ACI PLC cumulative totals for 30 JUN 2026 and 01 JUL 2025', () => {
    const aci = createAciIncomeStatementData('biz-aci');
    const totals = calculateIncomeStatementTotals(aci.blocks);

    assert.equal(totals.grossProfit.current, 34335385507);
    assert.equal(totals.grossProfit.prior, 29746936025);

    assert.equal(totals.operatingProfit.current, 10608976098);
    assert.equal(totals.operatingProfit.prior, 7124593507);

    assert.equal(totals.profitBeforeWppf.current, 2164521722);
    assert.equal(totals.profitBeforeWppf.prior, 1204735523);

    assert.equal(totals.profitBeforeTax.current, 1704222316);
    assert.equal(totals.profitBeforeTax.prior, 820320637);

    assert.equal(totals.profitAfterTax.current, -419162346);
    assert.equal(totals.profitAfterTax.prior, -1284704809);
  });

  it('auto-computes parent net value from mixed positive and negative child rows', () => {
    const amounts = getEffectiveIncomeRowAmounts({
      id: 'is-other-income',
      label: 'Other Income',
      noteNumber: '34',
      noteName: 'Other Income',
      noteDescription: '',
      defaultSign: '+',
      currentAmount: 999,
      priorAmount: 888,
      calculationEnabled: true,
      generalRows: [
        {
          id: 'c1',
          particulars: 'Rental income',
          currentSign: '+',
          currentMagnitude: 150000,
          priorSign: '+',
          priorMagnitude: 100000,
        },
        {
          id: 'c2',
          particulars: 'Loss on scrap disposal',
          currentSign: '-',
          currentMagnitude: 250000,
          priorSign: '-',
          priorMagnitude: 40000,
        },
      ],
    });

    assert.equal(amounts.current, -100000);
    assert.equal(amounts.prior, 60000);
  });

  it('supports company-specific terminology overrides for Revenue and Cost of Goods Sold', () => {
    const aci = createAciIncomeStatementData('biz-aci');
    const customTerminology = {
      revenueLabel: 'Turnover',
      costOfSalesLabel: 'Direct Operating Costs',
    };

    const revRow = aci.blocks[0].rows[0];
    const cogsRow = aci.blocks[0].rows[1];

    assert.equal(resolveIncomeRowDisplayLabel(revRow, customTerminology), 'Turnover');
    assert.equal(resolveIncomeRowDisplayLabel(cogsRow, customTerminology), 'Direct Operating Costs');

    const bad = validateTerminology({ revenueLabel: '  ', costOfSalesLabel: '' });
    assert.equal(bad.isValid, false);
    assert.ok(bad.revenueError);
    assert.ok(bad.costOfSalesError);
  });

  it('collects all mapped Income Statement notes for cross-statement duplicate checks', () => {
    const aci = createAciIncomeStatementData('biz-aci');
    const assignments = collectIncomeStatementNoteAssignments(aci.blocks, aci.terminology);
    const numbers = assignments.map((a) => a.noteNumber);

    assert.deepEqual(numbers, ['31', '32', '34', '33', '35', '73', '36']);
  });
});
