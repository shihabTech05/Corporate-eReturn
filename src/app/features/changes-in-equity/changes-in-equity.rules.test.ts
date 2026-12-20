import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createAciChangesInEquityData, EQUITY_COLUMN_CATALOG } from './changes-in-equity.mock-data';
import {
  buildManageColumnOptions,
  calculateEquityTotals,
  findPopulatedRemovedColumns,
} from './changes-in-equity.rules';

describe('changes-in-equity.rules', () => {
  it('computes exact supplied ACI PLC row totals, column totals, and grand totals', () => {
    const aci = createAciChangesInEquityData('biz-aci');
    const totals = calculateEquityTotals(aci.columns, aci.rows, aci.priorYearValues);

    assert.equal(totals.rowTotals['eq-opening'], 8557726661);
    assert.equal(totals.rowTotals['eq-profit-after-tax'], -419162344);
    assert.equal(totals.rowTotals['eq-oci'], 1991685841);
    assert.equal(totals.rowTotals['eq-merger-shares'], 0);
    assert.equal(totals.rowTotals['eq-bonus-shares'], 0);
    assert.equal(totals.rowTotals['eq-cash-dividend'], -379734845);
    assert.equal(totals.rowTotals['eq-nci-contribution'], 17300000);

    assert.equal(totals.columnTotals['share-capital'], 878318430);
    assert.equal(totals.columnTotals['share-premium'], 1309015975);
    assert.equal(totals.columnTotals['share-money-deposit'], 0);
    assert.equal(totals.currentGrandTotal, 9767815313);
    assert.equal(totals.priorGrandTotal, 8557726659);
  });

  it('flags populated columns when unchecked in Manage Columns', () => {
    const aci = createAciChangesInEquityData('biz-aci');
    const options = buildManageColumnOptions(
      aci.columns,
      EQUITY_COLUMN_CATALOG,
      aci.rows,
      aci.priorYearValues,
    );

    const toggled = options.map((opt) =>
      opt.id === 'share-money-deposit' ? { ...opt, checked: false } : opt,
    );

    const removedPopulated = findPopulatedRemovedColumns(toggled);
    assert.equal(removedPopulated.length, 1);
    assert.equal(removedPopulated[0].id, 'share-money-deposit');
  });
});
