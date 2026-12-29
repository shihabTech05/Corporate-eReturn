import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createAciBalanceSheetData,
  createPadmaBalanceSheetData,
} from './balance-sheet.mock-data';
import {
  buildManageFieldOptions,
  calculateBalanceSheetTotals,
  calculateBankLoanTotals,
  calculateGeneralBreakdownTotals,
  calculatePpeScheduleTotals,
  calculateShareCapitalTotals,
  checkDuplicateBalanceSheetNote,
  computePpeRow,
  findPopulatedRemovedFields,
  getBalanceSheetCashTotal,
  inferBreakdownKindFromLabel,
  isRowComputedFromChildren,
  validateBankLoanRows,
  validateCalculationRows,
  validatePpeRows,
  validateShareholderRows,
} from './balance-sheet.rules';

describe('balance-sheet.rules: totals, reconciliation, and parent-child calculation', () => {
  it('computes ACI PLC totals under the V13 PPE formula (subtracting accumulated depreciation) and detects reconciliation mismatch', () => {
    const aci = createAciBalanceSheetData('biz-aci');
    const summary = calculateBalanceSheetTotals(aci.groups);
    const aciPpeAccumulated = aci.groups[0].rows[0].ppeRows.reduce(
      (sum, r) => sum + r.accumulatedDepreciation,
      0,
    );

    assert.equal(summary.groupTotals['non-current-asset'].current, 41333655749 - aciPpeAccumulated);
    assert.equal(summary.groupTotals['non-current-asset'].prior, 36679359863);
    assert.equal(summary.totalAssetsCurrent, 93382781724 - aciPpeAccumulated);
    assert.equal(summary.totalAssetsPrior, 83093466749);
    assert.equal(summary.totalEquityAndLiabilitiesCurrent, 103986240053);
    assert.equal(summary.totalEquityAndLiabilitiesPrior, 94094730857);
    assert.equal(summary.currentReconciliation.isBalanced, false);
    assert.equal(summary.currentReconciliation.difference, -10603458329 - aciPpeAccumulated);
  });

  it('flips reconciliation to balanced when Total Assets equals Total Equity + Total Liabilities', () => {
    const aci = createAciBalanceSheetData('biz-aci');
    const initial = calculateBalanceSheetTotals(aci.groups);
    const delta = -initial.currentReconciliation.difference;
    const adjustedGroups = aci.groups.map((g) =>
      g.id === 'current-asset'
        ? { ...g, aggregateCurrent: g.aggregateCurrent + delta }
        : g,
    );
    const summary = calculateBalanceSheetTotals(adjustedGroups);

    assert.equal(summary.currentReconciliation.isBalanced, true);
    assert.equal(summary.currentReconciliation.difference, 0);
  });

  it('computes net positive and negative parent values from signed child entries automatically', () => {
    const netPositive = calculateGeneralBreakdownTotals([
      {
        id: '1',
        particulars: 'Addition',
        currentSign: '+',
        currentMagnitude: 500000,
        priorSign: '+',
        priorMagnitude: 300000,
      },
      {
        id: '2',
        particulars: 'Deduction',
        currentSign: '-',
        currentMagnitude: 150000,
        priorSign: '-',
        priorMagnitude: 450000,
      },
    ]);

    assert.equal(netPositive.current, 350000);
    assert.equal(netPositive.prior, -150000);
  });

  it('marks full child-driven rows as computed read-only and keeps partial source rows non-overwriting', () => {
    const aci = createAciBalanceSheetData('biz-aci');
    const nca = aci.groups[0];
    const ppeRow = nca.rows.find((r) => r.id === 'nca-ppe')!;
    const investeesRow = nca.rows.find((r) => r.id === 'nca-investees')!;
    const otherInvRow = nca.rows.find((r) => r.id === 'nca-other-inv')!;
    const rouRow = nca.rows.find((r) => r.id === 'nca-rou')!;

    assert.equal(isRowComputedFromChildren(ppeRow), true);
    assert.equal(isRowComputedFromChildren(investeesRow), true);
    assert.equal(isRowComputedFromChildren(otherInvRow), false);
    assert.equal(isRowComputedFromChildren(rouRow), false);

    assert.ok(validateCalculationRows(true, []));
    assert.equal(validateCalculationRows(false, []), null);
    assert.ok(
      validateCalculationRows(true, [
        {
          id: 'r1',
          particulars: '  ',
          currentSign: '+',
          currentMagnitude: 100,
          priorSign: '+',
          priorMagnitude: 0,
        },
      ]),
    );
    assert.equal(
      validateCalculationRows(true, [
        {
          id: 'r2',
          particulars: 'Valid Item',
          currentSign: '+',
          currentMagnitude: 100,
          priorSign: '+',
          priorMagnitude: 0,
        },
      ]),
      null,
    );
  });
});

describe('balance-sheet.rules: duplicate note mapping', () => {
  it('blocks duplicate note numbers with conflicting account head name and allows editing own note', () => {
    const aci = createAciBalanceSheetData('biz-aci');

    const conflict = checkDuplicateBalanceSheetNote('8', 'nca-rou', aci.groups);
    assert.equal(conflict.isDuplicate, true);
    assert.ok(conflict.message?.includes('Property, Plant and Equipment'));

    const selfEdit = checkDuplicateBalanceSheetNote('8', 'nca-ppe', aci.groups);
    assert.equal(selfEdit.isDuplicate, false);
    assert.equal(selfEdit.message, null);

    const uniqueNote = checkDuplicateBalanceSheetNote('14', 'nca-rou', aci.groups);
    assert.equal(uniqueNote.isDuplicate, false);
  });
});

describe('balance-sheet.rules: PPE calculation, depreciation rate, and Other property type', () => {
  it('computes PPE row totals and depreciation charge accurately using the V13 formula', () => {
    const aci = createAciBalanceSheetData('biz-aci');
    const ppeRow = aci.groups[0].rows.find((r) => r.id === 'nca-ppe')!;
    const totals = calculatePpeScheduleTotals(ppeRow.ppeRows);
    const aciAccumulated = ppeRow.ppeRows.reduce((sum, r) => sum + r.accumulatedDepreciation, 0);

    assert.equal(totals.openingWdv, 33811986126);
    assert.equal(totals.closingWdv, 37761072494 - aciAccumulated);

    // base = 800,000 + 200,000 - 950,000 - 100,000 = -50,000
    // charge = round2(-50,000 * 10 / 100) = -5,000
    // closing = -50,000 - (-5,000) = -45,000
    const sample = computePpeRow({
      id: 't1',
      propertyType: 'Other',
      customPropertyType: 'Cold storage unit',
      description: 'Unit A',
      value: 1000000,
      openingWdv: 800000,
      addition: 200000,
      accumulatedDepreciation: 950000,
      disposal: 100000,
      depreciationRate: 10,
    });
    assert.equal(sample.total, -50000);
    assert.equal(sample.depreciationCharged, -5000);
    assert.equal(sample.closingWdv, -45000);
    assert.equal(sample.exceedsOpeningWdv, true);
  });

  it('validates depreciation rate 0–100 inclusive, requires details for Other, and does not block accum > WDV', () => {
    const errors = validatePpeRows([
      {
        id: 'ok-0',
        propertyType: 'Furniture and fittings',
        customPropertyType: '',
        description: 'Desks',
        value: 100,
        openingWdv: 50,
        addition: 0,
        accumulatedDepreciation: 200, // exceeds opening WDV — intentionally undecided, not blocked
        disposal: 0,
        depreciationRate: 0,
      },
      {
        id: 'ok-100',
        propertyType: 'Other',
        customPropertyType: 'Solar array',
        description: 'Roof',
        value: 500,
        openingWdv: 400,
        addition: 0,
        accumulatedDepreciation: 100,
        disposal: 0,
        depreciationRate: 100,
      },
      {
        id: 'bad-neg',
        propertyType: 'Other',
        customPropertyType: '   ',
        description: 'Missing detail',
        value: 100,
        openingWdv: 100,
        addition: 0,
        accumulatedDepreciation: 0,
        disposal: 0,
        depreciationRate: -1,
      },
      {
        id: 'bad-over',
        propertyType: 'Furniture and fittings',
        customPropertyType: '',
        description: 'Over 100',
        value: 100,
        openingWdv: 100,
        addition: 0,
        accumulatedDepreciation: 0,
        disposal: 0,
        depreciationRate: 100.5,
      },
    ]);

    assert.equal(errors['ok-0'], undefined);
    assert.equal(errors['ok-100'], undefined);
    assert.ok(errors['bad-neg']?.customPropertyType);
    assert.ok(errors['bad-neg']?.depreciationRate);
    assert.ok(errors['bad-over']?.depreciationRate);
  });
});

describe('balance-sheet.rules: Manage Fields helpers', () => {
  it('merges existing rows and catalog items and flags populated removed fields', () => {
    const aci = createAciBalanceSheetData('biz-aci');
    const nca = aci.groups[0];
    const options = buildManageFieldOptions(nca, [
      'Property, Plant and Equipment',
      'Investment in subsidiaries',
      'Land & Land Development',
    ]);

    assert.equal(options.find((o) => o.label === 'Property, Plant and Equipment')?.locked, true);
    assert.equal(options.find((o) => o.label === 'Investment in subsidiaries')?.checked, false);

    const toggled = options.map((o) =>
      o.label === 'Intangible assets' ? { ...o, checked: false } : o,
    );
    const removedPopulated = findPopulatedRemovedFields(toggled);
    assert.equal(removedPopulated.length, 1);
    assert.equal(removedPopulated[0].label, 'Intangible assets');
  });
});

describe('balance-sheet.rules: specialized Cash at bank, Long-term loan, and Share Capital schedules', () => {
  it('infers specialized breakdown kinds from standard account head labels', () => {
    assert.equal(inferBreakdownKindFromLabel('Property, Plant and Equipment'), 'ppe');
    assert.equal(inferBreakdownKindFromLabel('Cash at bank'), 'bank');
    assert.equal(inferBreakdownKindFromLabel('Long-term loan'), 'loan');
    assert.equal(inferBreakdownKindFromLabel('Issued and paid-up share capital'), 'shares');
    assert.equal(inferBreakdownKindFromLabel('Intangible assets'), 'general');
  });

  it('calculates net bank/loan totals across signed entries and validates bank selection / Other', () => {
    const totals = calculateBankLoanTotals([
      {
        id: 'b1',
        bankName: 'BRAC Bank PLC',
        customBankName: '',
        branchName: 'Gulshan',
        accountNumber: '1234',
        currentSign: '+',
        currentMagnitude: 800000,
        priorSign: '+',
        priorMagnitude: 500000,
      },
      {
        id: 'b2',
        bankName: 'Other',
        customBankName: 'NRB Bank PLC',
        branchName: 'Motijheel',
        accountNumber: '9988',
        currentSign: '-',
        currentMagnitude: 150000,
        priorSign: '+',
        priorMagnitude: 50000,
      },
    ]);

    assert.equal(totals.current, 650000);
    assert.equal(totals.prior, 550000);

    assert.equal(
      validateBankLoanRows([
        {
          id: 'b-ok',
          bankName: 'BRAC Bank PLC',
          customBankName: '',
          branchName: 'Gulshan',
          accountNumber: '1234',
          currentSign: '+',
          currentMagnitude: 100,
          priorSign: '+',
          priorMagnitude: 100,
        },
      ]),
      null,
    );

    assert.ok(
      validateBankLoanRows([
        {
          id: 'b-other-empty',
          bankName: 'Other',
          customBankName: '  ',
          branchName: '',
          accountNumber: '',
          currentSign: '+',
          currentMagnitude: 0,
          priorSign: '+',
          priorMagnitude: 0,
        },
      ]),
    );
  });

  it('computes shareholder totals and validates 12-digit TIN only when Having TIN? is checked', () => {
    const totals = calculateShareCapitalTotals([
      {
        id: 's1',
        havingTin: true,
        tin: '123456789012',
        name: 'Fayad Mohib Khan',
        currentShares: 10000,
        currentValue: 1000000,
        priorShares: 8000,
        priorValue: 800000,
      },
      {
        id: 's2',
        havingTin: false,
        tin: '',
        name: 'Sponsor Shareholder',
        currentShares: 5000,
        currentValue: 500000,
        priorShares: 5000,
        priorValue: 500000,
      },
    ]);

    assert.equal(totals.currentShares, 15000);
    assert.equal(totals.currentValue, 1500000);
    assert.equal(totals.priorShares, 13000);
    assert.equal(totals.priorValue, 1300000);

    const errors = validateShareholderRows([
      {
        id: 'valid-tin',
        havingTin: true,
        tin: '123456789012',
        name: 'ValidTIN',
        currentShares: 1,
        currentValue: 10,
        priorShares: 1,
        priorValue: 10,
      },
      {
        id: 'valid-no-tin',
        havingTin: false,
        tin: '',
        name: 'NoTIN',
        currentShares: 1,
        currentValue: 10,
        priorShares: 1,
        priorValue: 10,
      },
      {
        id: 'bad-tin',
        havingTin: true,
        tin: '12345',
        name: 'ShortTIN',
        currentShares: 0,
        currentValue: 0,
        priorShares: 0,
        priorValue: 0,
      },
      {
        id: 'missing-name',
        havingTin: false,
        tin: '',
        name: '   ',
        currentShares: 0,
        currentValue: 0,
        priorShares: 0,
        priorValue: 0,
      },
    ]);

    assert.equal(errors['valid-tin'], undefined);
    assert.equal(errors['valid-no-tin'], undefined);
    assert.ok(errors['bad-tin']?.tin);
    assert.ok(errors['missing-name']?.name);
  });
});

describe('balance-sheet.rules: Padma Textiles Ltd. V13 seed dataset', () => {
  it('reconciles at 26,000,000 / 21,000,000 with Buildings 8.1M + Machinery 3.9M = 12M and Cash total 5M / 4M', () => {
    const padma = createPadmaBalanceSheetData('biz-padma');
    const summary = calculateBalanceSheetTotals(padma.groups);

    assert.equal(summary.totalAssetsCurrent, 26000000);
    assert.equal(summary.totalAssetsPrior, 21000000);
    assert.equal(summary.totalEquityAndLiabilitiesCurrent, 26000000);
    assert.equal(summary.totalEquityAndLiabilitiesPrior, 21000000);
    assert.equal(summary.currentReconciliation.isBalanced, true);
    assert.equal(summary.priorReconciliation.isBalanced, true);

    const ppeRow = padma.groups[0].rows.find((r) => r.id === 'nca-ppe')!;
    const bld = computePpeRow(ppeRow.ppeRows[0]);
    const mach = computePpeRow(ppeRow.ppeRows[1]);
    assert.equal(bld.closingWdv, 8100000);
    assert.equal(mach.closingWdv, 3900000);
    assert.equal(bld.closingWdv + mach.closingWdv, 12000000);

    const cash = getBalanceSheetCashTotal(padma.groups);
    assert.equal(cash.hasCashLine, true);
    assert.equal(cash.current, 5000000);
    assert.equal(cash.prior, 4000000);
  });

  it('flags -100,000 reconciliation discrepancy when BRAC Bank drops from 2.5M to 2.4M and rejects 111% PPE rate', () => {
    const padma = createPadmaBalanceSheetData('biz-padma');
    const modifiedGroups = padma.groups.map((g) =>
      g.id !== 'current-asset'
        ? g
        : {
            ...g,
            rows: g.rows.map((r) =>
              r.id !== 'ca-bank'
                ? r
                : {
                    ...r,
                    bankLoanRows: (r.bankLoanRows ?? []).map((b) =>
                      b.id === 'padma-bank-1' ? { ...b, currentMagnitude: 2400000 } : b,
                    ),
                  },
            ),
          },
    );
    const summary = calculateBalanceSheetTotals(modifiedGroups);
    assert.equal(summary.currentReconciliation.isBalanced, false);
    assert.equal(summary.currentReconciliation.difference, -100000);

    const rateErrors = validatePpeRows([
      {
        id: 'rate-111',
        propertyType: 'Furniture and fittings',
        customPropertyType: '',
        description: 'Invalid rate',
        value: 100000,
        openingWdv: 100000,
        addition: 0,
        accumulatedDepreciation: 0,
        disposal: 0,
        depreciationRate: 111,
      },
    ]);
    assert.ok(rateErrors['rate-111']?.depreciationRate);
  });
});
