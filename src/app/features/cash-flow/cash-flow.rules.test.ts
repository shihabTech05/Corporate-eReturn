import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createAciCashFlowData } from './cash-flow.mock-data';
import { calculateCashFlowTotals } from './cash-flow.rules';

describe('cash-flow.rules', () => {
  it('computes exact supplied ACI PLC Cash Flow totals (A, B, C, D, E, F, G) for both periods', () => {
    const aci = createAciCashFlowData('biz-aci');
    const totals = calculateCashFlowTotals(aci.groups);

    assert.equal(totals.groupTotals.operating.current, -4535145291);
    assert.equal(totals.groupTotals.operating.prior, 62397369);

    assert.equal(totals.groupTotals.investing.current, -2752226924);
    assert.equal(totals.groupTotals.investing.prior, -1664131455);

    assert.equal(totals.groupTotals.financing.current, 5906173528);
    assert.equal(totals.groupTotals.financing.prior, 2394330507);

    assert.equal(totals.netIncreaseD.current, -1381198687);
    assert.equal(totals.netIncreaseD.prior, 792596421);

    assert.equal(totals.groupTotals['opening-cash'].current, -4788759273);
    assert.equal(totals.groupTotals['opening-cash'].prior, -3107508551);

    assert.equal(totals.closingCashG.current, -6169957960);
    assert.equal(totals.closingCashG.prior, -2314912130);
  });

  it('recomputes D and G dynamically when operating rows or exchange rate fluctuations change', () => {
    const aci = createAciCashFlowData('biz-aci');
    const modifiedGroups = aci.groups.map((g) => {
      if (g.id === 'exchange-effect') {
        return { ...g, aggregateCurrent: 50000000, aggregatePrior: -10000000 };
      }
      return g;
    });

    const totals = calculateCashFlowTotals(modifiedGroups);
    assert.equal(totals.netIncreaseD.current, -1381198687);
    assert.equal(totals.closingCashG.current, -6169957960 + 50000000);
    assert.equal(totals.closingCashG.prior, -2314912130 - 10000000);
  });
});
