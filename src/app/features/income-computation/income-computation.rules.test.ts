import assert from 'node:assert/strict';
import test from 'node:test';
import { createComputationWorkspaceData } from './income-computation.mock-data';
import {
  buildComputationManageFieldOptions,
  calculateIncomeComputationTotals,
  deriveCertificatePeriods,
  getReportedEntertainmentExpense,
  isLockedNegativeComputationLine,
  validateAdmissibleVsSeparateExpenses,
  validateAllowableEntertainment,
  validateProfessionalInfo,
} from './income-computation.rules';

test('income-computation.rules', async (t) => {
  await t.test('computes initial zeroed state cleanly matching screenshot defaults', () => {
    const data = createComputationWorkspaceData('aci-plc', 'ACI PLC (consolidated)', '196297769500');
    const summary = calculateIncomeComputationTotals(data);
    assert.equal(summary.groupSubtotals['separate-income'], 0);
    assert.equal(summary.groupSubtotals['separate-expenses'], 0);
    assert.equal(summary.groupSubtotals['inadmissible-expenses'], 0);
    assert.equal(summary.groupSubtotals['admissible-expenses'], 0);
    assert.equal(summary.incomeBeforeEntertainment, 0);
    assert.equal(summary.incomeFromBusiness, 0);
  });

  await t.test('calculates cumulative income across all four groups and entertainment allowance', () => {
    const base = createComputationWorkspaceData('aci-plc', 'ACI PLC (consolidated)', '196297769500');
    const populated = {
      ...base,
      netProfitBeforeTax: 1_000_000,
      groups: base.groups.map((g) => {
        if (g.id === 'separate-income') {
          return {
            ...g,
            rows: g.rows.map((r, i) => (i === 0 ? { ...r, amount: 150_000 } : r)),
          };
        }
        if (g.id === 'separate-expenses') {
          return {
            ...g,
            rows: g.rows.map((r, i) => (i === 0 ? { ...r, amount: -50_000 } : i === 1 ? { ...r, amount: 80_000 } : r)),
          };
        }
        if (g.id === 'inadmissible-expenses') {
          return {
            ...g,
            rows: g.rows.map((r, i) => (i === 0 ? { ...r, amount: 25_000 } : r)),
          };
        }
        if (g.id === 'admissible-expenses') {
          return {
            ...g,
            rows: g.rows.map((r, i) => (i === 0 ? { ...r, amount: 120_000 } : r)),
          };
        }
        return g;
      }),
      allowableEntertainment: 15_000,
    };

    const summary = calculateIncomeComputationTotals(populated);
    assert.equal(summary.groupCumulatives['separate-income'], 850_000);
    assert.equal(summary.groupSubtotals['separate-expenses'], 30_000);
    assert.equal(summary.groupCumulatives['separate-expenses'], 880_000);
    assert.equal(summary.groupCumulatives['inadmissible-expenses'], 905_000);
    assert.equal(summary.incomeBeforeEntertainment, 785_000);
    assert.equal(summary.incomeFromBusiness, 770_000);
  });

  await t.test('validates required professional signatory fields accurately', () => {
    const invalid = validateProfessionalInfo({
      name: '  ',
      designation: '',
      memberNumber: '',
    });
    assert.equal(invalid.isValid, false);
    assert.ok(invalid.nameError);
    assert.ok(invalid.designationError);
    assert.ok(invalid.memberNumberError);

    const valid = validateProfessionalInfo({
      name: 'Sk Md Tarikul Islam, FCA',
      designation: 'Chartered Accountant',
      memberNumber: '12345',
    });
    assert.equal(valid.isValid, true);
  });

  await t.test('builds Manage Fields options preserving checked values and catalog additions', () => {
    const base = createComputationWorkspaceData('biz-1', 'Test Co', '123');
    const sepGroup = base.groups[0];
    const modifiedGroup = {
      ...sepGroup,
      rows: sepGroup.rows.map((r, i) => (i === 0 ? { ...r, amount: 5000 } : r)),
    };
    const options = buildComputationManageFieldOptions(modifiedGroup, ['Capital Gains', 'Agriculture']);
    assert.equal(options[0].checked, true);
    assert.equal(options[0].hasValues, true);
    const capGains = options.find((o) => o.label === 'Capital Gains');
    assert.ok(capGains);
    assert.equal(capGains.checked, false);
  });

  await t.test('derives formatted certificate dates cleanly', () => {
    const periods = deriveCertificatePeriods('2026-06-30', '2026-2027');
    assert.equal(periods.endOfIncomeYear, '30 June 2026');
    assert.equal(periods.incomeFinancialYear, '2025-2026');
    assert.equal(periods.assessmentYearLabel, '2026-2027');
  });

  await t.test('matches staging numerical trace and validates entertainment limits', () => {
    const base = createComputationWorkspaceData('biz-trace', 'Trace Ltd', '123456789012');
    const populated = {
      ...base,
      netProfitBeforeTax: 1000,
      groups: base.groups.map((g) => {
        if (g.id === 'separate-income') {
          return {
            ...g,
            rows: g.rows.map((r, i) => (i === 0 ? { ...r, amount: 150 } : r)),
          };
        }
        if (g.id === 'separate-expenses') {
          return {
            ...g,
            rows: g.rows.map((r) => (r.id === 'ic-ent-exp' ? { ...r, amount: 40 } : r)),
          };
        }
        if (g.id === 'inadmissible-expenses') {
          return {
            ...g,
            rows: g.rows.map((r, i) => (i === 0 ? { ...r, amount: 30 } : r)),
          };
        }
        if (g.id === 'admissible-expenses') {
          return {
            ...g,
            rows: g.rows.map((r, i) => (i === 0 ? { ...r, amount: 20 } : r)),
          };
        }
        return g;
      }),
      allowableEntertainment: 10,
    };

    const traceSummary = calculateIncomeComputationTotals(populated);
    assert.equal(traceSummary.incomeBeforeEntertainment, 900);
    assert.equal(traceSummary.incomeFromBusiness, 890);
    assert.equal(getReportedEntertainmentExpense(populated), 40);

    const negCheck = validateAllowableEntertainment(-1, 900, 40);
    assert.equal(negCheck.isValid, false);
    assert.ok(negCheck.error);

    const withinCap = validateAllowableEntertainment(36, 900, 40);
    assert.equal(withinCap.isValid, true);
    assert.equal(withinCap.warning, null);
    assert.equal(withinCap.fourPercentCap, 36);

    const aboveCap = validateAllowableEntertainment(37, 900, 40);
    assert.equal(aboveCap.isValid, true);
    assert.ok(aboveCap.warning);

    const zeroReportedExp = validateAllowableEntertainment(10, 900, 0);
    assert.equal(zeroReportedExp.isValid, true);
    assert.ok(zeroReportedExp.warning);
  });

  await t.test('warns non-blockingly when Admissible Expenses exceeds Separate Expenses', () => {
    const warn = validateAdmissibleVsSeparateExpenses({
      'separate-income': 0,
      'separate-expenses': 60,
      'inadmissible-expenses': 0,
      'admissible-expenses': 80,
    });
    assert.ok(warn);
    assert.match(warn, /80 BDT.*exceeds.*60 BDT/i);

    const equal = validateAdmissibleVsSeparateExpenses({
      'separate-income': 0,
      'separate-expenses': 80,
      'inadmissible-expenses': 0,
      'admissible-expenses': 80,
    });
    assert.equal(equal, null);

    const lesser = validateAdmissibleVsSeparateExpenses({
      'separate-income': 0,
      'separate-expenses': 100,
      'inadmissible-expenses': 0,
      'admissible-expenses': 40,
    });
    assert.equal(lesser, null);
  });

  await t.test('R19-05: locks minus sign on Depreciation Of Assets without locking unrelated signed lines', () => {
    const base = createComputationWorkspaceData('biz-dep', 'Dep Co', '123456789012');
    const sepExp = base.groups.find((g) => g.id === 'separate-expenses')!;
    const depRow = sepExp.rows.find((r) => r.id === 'ic-dep-assets')!;
    assert.equal(depRow.defaultSign, '-');
    assert.equal(depRow.hasSignToggle, true);
    assert.equal(depRow.signLocked, true);
    assert.equal(isLockedNegativeComputationLine(depRow), true);
    assert.equal(isLockedNegativeComputationLine({ label: 'Depreciation Of Assets' }), true);

    const sepInc = base.groups.find((g) => g.id === 'separate-income')!;
    const finRow = sepInc.rows.find((r) => r.id === 'ic-fin-assets')!;
    assert.equal(isLockedNegativeComputationLine(finRow), false);
    assert.equal(finRow.hasSignToggle, true);
  });
});
