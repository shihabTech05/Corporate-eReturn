import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

import {
  buildSroEntryBaseFingerprint,
  computeIndividualAssessmentYearTax,
} from './individual-tax-computation.rules';
import { extractRev10TaxPaymentSummary } from './individual-revised-return.rules';

function loadRev10IndividualRuntime(options?: {
  year?: string;
  draftId?: string;
  initialStorage?: Record<string, string>;
}) {
  const html = readFileSync('public/corporate-ereturn-interactive-prototype-rev10.html', 'utf8');
  const scriptMatches = Array.from(html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi));
  assert.ok(scriptMatches.length > 0, 'Rev10 HTML must contain script block');
  const scriptBody = scriptMatches[scriptMatches.length - 1][1];
  assert.doesNotThrow(() => new vm.Script(scriptBody, { filename: 'rev10.js' }));

  const mem = new Map<string, string>(Object.entries(options?.initialStorage ?? {}));
  const localStorageMock = {
    get length() {
      return mem.size;
    },
    key: (i: number) => Array.from(mem.keys())[i] ?? null,
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mem.set(k, String(v));
    },
    removeItem: (k: string) => {
      mem.delete(k);
    },
    clear: () => {
      mem.clear();
    },
  };

  const noop = () => undefined;
  const makeEl = () => ({
    innerHTML: '',
    textContent: '',
    value: '',
    readOnly: false,
    disabled: false,
    hidden: false,
    style: {},
    dataset: {},
    classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    setAttribute: noop,
    getAttribute: () => null,
    addEventListener: noop,
    removeEventListener: noop,
    querySelector: () => null,
    querySelectorAll: () => [],
    closest: () => null,
    focus: noop,
    scrollIntoView: noop,
    getClientRects: () => [],
  });

  const year = options?.year ?? '2026-2027';
  const draftPart = options?.draftId ? `&draft=${encodeURIComponent(options.draftId)}` : '';
  const search = `?context=individual&year=${encodeURIComponent(year)}${draftPart}`;
  const sandbox: Record<string, unknown> = {
    console,
    URLSearchParams,
    URL,
    Date,
    Math,
    JSON,
    Number,
    String,
    Boolean,
    Array,
    Object,
    RegExp,
    Map,
    Set,
    Error,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    encodeURIComponent,
    decodeURIComponent,
    setTimeout: () => 0,
    clearTimeout: noop,
    localStorage: localStorageMock,
    sessionStorage: localStorageMock,
    location: {
      search,
      hash: '#/regular',
      href: `http://localhost/corporate-ereturn-interactive-prototype-rev10.html${search}#/regular`,
      pathname: '/corporate-ereturn-interactive-prototype-rev10.html',
    },
    history: { replaceState: noop, pushState: noop },
    navigator: { clipboard: { writeText: async () => undefined } },
    matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop }),
    requestAnimationFrame: noop,
    addEventListener: noop,
    removeEventListener: noop,
    innerWidth: 1440,
    innerHeight: 900,
    scrollTo: noop,
    print: noop,
    document: {
      body: makeEl(),
      documentElement: makeEl(),
      activeElement: null,
      title: '',
      baseURI: 'http://localhost/',
      getElementById: () => makeEl(),
      querySelector: () => makeEl(),
      querySelectorAll: () => [],
      createElement: () => makeEl(),
      addEventListener: noop,
      removeEventListener: noop,
    },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  const ctx = vm.createContext(sandbox);
  vm.runInContext(scriptBody, ctx, { filename: 'rev10.js' });

  return {
    mem,
    run: <T = unknown>(code: string): T => vm.runInContext(code, ctx) as T,
  };
}

test('FA 2026 exemption thresholds, NR foreigner 30% flat, and unverified prior AY', () => {
  const baseEmployment = (amount: number) => ({
    employment: [{ type: 'Regular Salary (u/s 32)', salaryParticularsAmount: amount, taxableIncome: amount, exemptIncome: 0 }],
  });

  const general = computeIndividualAssessmentYearTax({
    assessment: { year: '2026-2027', taxable: 'Yes', resident: 'Resident', heads: ['employment'] },
    entries: baseEmployment(1000000),
  });
  assert.equal(general.isYearVerified, true);
  assert.equal(general.zeroRateThreshold, 400000);
  // 400k @ 0 + 300k @ 10% (30k) + 300k @ 15% (45k) = 75,000
  assert.equal(general.derivedTaxRegular, 75000);
  assert.equal(general.verificationStatus, 'VERIFIED');

  const womanOrSenior = computeIndividualAssessmentYearTax({
    assessment: { year: '2026-2027', taxable: 'Yes', resident: 'Resident', womanOrSenior65: true, heads: ['employment'] },
    entries: baseEmployment(450000),
  });
  assert.equal(womanOrSenior.zeroRateThreshold, 450000);
  assert.equal(womanOrSenior.derivedTaxRegular, 0);

  const pwd = computeIndividualAssessmentYearTax({
    assessment: {
      year: '2026-2027',
      taxable: 'Yes',
      resident: 'Resident',
      disabilityOrThirdGender: true,
      heads: ['employment'],
    },
    entries: baseEmployment(525000),
  });
  assert.equal(pwd.zeroRateThreshold, 525000);
  assert.equal(pwd.derivedTaxRegular, 0);

  const ff = computeIndividualAssessmentYearTax({
    assessment: { year: '2026-2027', taxable: 'Yes', resident: 'Resident', freedomFighter: true, heads: ['employment'] },
    entries: baseEmployment(550000),
  });
  assert.equal(ff.zeroRateThreshold, 550000);
  assert.equal(ff.derivedTaxRegular, 0);

  const guardian = computeIndividualAssessmentYearTax({
    assessment: {
      year: '2026-2027',
      taxable: 'Yes',
      resident: 'Resident',
      guardianOfDisabled: true,
      guardianDependentCount: 2,
      heads: ['employment'],
    },
    entries: baseEmployment(500000),
  });
  assert.equal(guardian.zeroRateThreshold, 500000);
  assert.equal(guardian.derivedTaxRegular, 0);

  const nrBangladeshi = computeIndividualAssessmentYearTax({
    assessment: {
      year: '2026-2027',
      taxable: 'Yes',
      resident: 'Non Resident',
      nonResidentNationality: 'Bangladeshi',
      heads: ['employment'],
    },
    entries: baseEmployment(700000),
  });
  assert.equal(nrBangladeshi.zeroRateThreshold, 400000);
  assert.equal(nrBangladeshi.derivedTaxRegular, 30000);

  const nrForeign = computeIndividualAssessmentYearTax({
    assessment: {
      year: '2026-2027',
      taxable: 'Yes',
      resident: 'Non Resident',
      nonResidentNationality: 'Foreign',
      heads: ['employment'],
    },
    entries: baseEmployment(100000),
  });
  assert.equal(nrForeign.zeroRateThreshold, 0);
  assert.equal(nrForeign.derivedTaxRegular, 30000);

  const priorYear = computeIndividualAssessmentYearTax({
    assessment: { year: '2025-2026', taxable: 'Yes', resident: 'Resident', heads: ['employment'] },
    entries: baseEmployment(1000000),
  });
  assert.equal(priorYear.isYearVerified, false);
  assert.equal(priorYear.derivedTaxRegular, null);
  assert.equal(priorYear.verificationStatus, 'UNVERIFIED');
});

test('FA 2026 progressive slabs, 3-way investment rebate, minimum tax, wealth & environmental surcharge', () => {
  const res = computeIndividualAssessmentYearTax({
    assessment: {
      year: '2026-2027',
      taxable: 'Yes',
      resident: 'Resident',
      isNewTaxpayer: true,
      investmentRebateClaim: 'Yes',
      heads: ['employment'],
    },
    entries: {
      employment: [
        { type: 'Regular Salary (u/s 32)', salaryParticularsAmount: 4200000, taxableIncome: 4200000, exemptIncome: 0 },
      ],
    },
    rebateEnabled: [
      'Life Insurance Premium',
      'Deposit Pension Scheme (DPS)',
      'Approved Sanchayapatra and Other Government Securities',
      'Listed Stocks or Shares',
    ],
    rebates: {
      0: [{ allowableAmount: 500000 }],
      1: [{ allowableAmount: 120000 }],
      2: [{ allowableAmount: 500000 }],
      4: [{ allowableAmount: 2000000 }],
    },
    assets: {
      cash: [{ cashInHand: 45000000 }],
      motorVehicle: [
        { vehicleType: 'Sedan', engineCapacityUnit: 'CC', engineCapacityValue: 1500 },
        { vehicleType: 'SUV', engineCapacityUnit: 'CC', engineCapacityValue: 2200 },
      ],
    },
  });
  // Slabs on 4,200,000 (general 400k threshold):
  // 400k@0 + 300k@10% (30k) + 400k@15% (60k) + 500k@20% (100k) + 2,000k@25% (500k) + 600k@30% (180k) = 870,000
  assert.equal(res.derivedTaxRegular, 870000);
  // 3% of 4.2M = 126,000; 10% of 3.12M = 312,000; cap = 750,000 -> min = 126,000
  assert.equal(res.derivedInvestmentRebate, 126000);
  // Net tax after rebate = 870,000 - 126,000 = 744,000
  // Net wealth = 45,000,000 (>4cr & <=10cr => 10% surcharge) + 2 cars => 10% of net tax after rebate = 74,400
  assert.equal(res.wealthSurchargeRatePercent, 10);
  assert.equal(res.derivedWealthSurcharge, 74400);
  // Environmental surcharge: 1500 CC exempt (lowest), 2200 CC (>2000 & <=2500) => 75,000
  assert.equal(res.derivedEnvironmentalSurcharge, 75000);
  assert.equal(res.derivedMinimumTax, 1000); // new taxpayer above threshold

  // Multi-car EV (KW) makes environmental surcharge UNVERIFIED (null)
  const evRes = computeIndividualAssessmentYearTax({
    assessment: { year: '2026-2027', taxable: 'Yes', resident: 'Resident', heads: ['employment'] },
    entries: {
      employment: [{ type: 'Regular Salary (u/s 32)', salaryParticularsAmount: 500000, taxableIncome: 500000, exemptIncome: 0 }],
    },
    assets: {
      motorVehicle: [
        { vehicleType: 'Sedan', engineCapacityUnit: 'KW', engineCapacityValue: 150 },
        { vehicleType: 'Sedan', engineCapacityUnit: 'CC', engineCapacityValue: 1500 },
      ],
    },
  });
  assert.equal(evRes.derivedEnvironmentalSurcharge, null);
  assert.equal(evRes.verificationStatus, 'PARTIAL_UNVERIFIED');
  assert.ok(evRes.unverifiedReasons.some((r) => r.includes('Environmental')));
});

test('Audit failure reproduction: mutating SRO salary 97k->197k marks SRO stale, blocks zero/stale settlement, and revokes paid-not-submitted in Rev10', () => {
  const tin = '111122223333';
  const sessionPayload = JSON.stringify({
    version: 1,
    activeAccountId: 'acct-ind',
    accounts: {
      'acct-ind': {
        id: 'acct-ind',
        accountType: 'individual',
        displayName: 'Audit Taxpayer',
        tin,
        createdAtIso: '2026-07-01T00:00:00.000Z',
      },
    },
  });

  const rt = loadRev10IndividualRuntime({
    year: '2026-2027',
    draftId: 'audit-case',
    initialStorage: {
      'ereturn-account-session-v1': sessionPayload,
    },
  });

  rt.run(`
    const c = regularState;
    c.assessment.taxable = 'Yes';
    c.assessment.taxpayerName = 'Audit Taxpayer';
    c.assessment.tin = '${tin}';
    c.assessment.heads = ['employment', 'financialAssets'];
    c.entries.employment = [{
      type: 'Salary Subject to Reduced Tax Rate',
      employerName: 'Audit Employer',
      sroNo: 'SRO-2025-1',
      grossAmount: 97000,
      exemptIncome: 0,
      taxableIncome: 97000,
      applicableTax: 1200,
      _applicableTaxBaseFp: rSroEntryBaseFingerprint('employment', {
        type: 'Salary Subject to Reduced Tax Rate',
        sroNo: 'SRO-2025-1',
        grossAmount: 97000,
        exemptIncome: 0,
        taxableIncome: 97000
      }),
      _applicableTaxStale: false,
      sourceTax: 0
    }];
    c.entries.financialAssets = [{
      type: 'Bank Interest',
      interestProfit: 7600,
      taxableIncome: 7600,
      exemptIncome: 0,
      sourceTax: 0
    }];
    rSyncDerivedTaxToPayment(true);
    saveRegular();
  `);

  const initialTotals = rt.run<{ effectiveGross: number | null; netPayable: number | null; isTaxStale: boolean }>(
    `rPaymentTotals()`,
  );
  assert.equal(initialTotals.isTaxStale, false);
  // taxable = 104,600 (regular 7,600 below 400k -> 0; SRO tax = 1,200; total taxable <= threshold so minimumTax = 0)
  assert.equal(initialTotals.effectiveGross, 1200);
  assert.equal(initialTotals.netPayable, 1200);

  // Settle simulated payment (paid-not-submitted for 1,200)
  rt.run(`rSimRecordAttempt('success')`);
  assert.equal(
    rt.run<string>(`rSimGetRecord().submissionStatus`),
    'paid-not-submitted',
  );

  // Now mutate SRO taxableIncome from 97,000 -> 197,000 via regularInputChange without updating applicableTax!
  rt.run(`
    regularInputChange({
      type: 'number',
      value: '197000',
      dataset: { rbind: 'entries.employment.0.taxableIncome' },
      closest: () => null
    });
  `);

  const afterSroEdit = rt.run<{
    entryStale: boolean;
    isTaxStale: boolean;
    netPayable: number | null;
    dueKnown: boolean;
    simStatus: string;
    reSettleOutcome: string;
  }>(`
    rSimRecordAttempt('success');
    ({
      entryStale: Boolean(regularState.entries.employment[0]._applicableTaxStale),
      isTaxStale: rPaymentTotals().isTaxStale,
      netPayable: rPaymentTotals().netPayable,
      dueKnown: rSimDueState().known,
      simStatus: rSimGetRecord().submissionStatus,
      reSettleOutcome: rSimGetRecord().paymentOutcome
    })
  `);

  assert.equal(afterSroEdit.entryStale, true);
  assert.equal(afterSroEdit.isTaxStale, true);
  assert.equal(afterSroEdit.netPayable, null);
  assert.equal(afterSroEdit.dueKnown, false);
  // Stale SRO mutation must revoke paid-not-submitted back to draft and block re-settlement
  assert.equal(afterSroEdit.simStatus, 'draft');
  assert.equal(afterSroEdit.reSettleOutcome, 'none');
});

test('Auto-sync FA 2026 regular tax on Step 6 and invalidation on salary edit in Rev10', () => {
  const tin = '222233334444';
  const rt = loadRev10IndividualRuntime({
    year: '2026-2027',
    draftId: 'auto-sync-case',
    initialStorage: {
      'ereturn-account-session-v1': JSON.stringify({
        version: 1,
        activeAccountId: 'acct-ind',
        accounts: {
          'acct-ind': { id: 'acct-ind', accountType: 'individual', displayName: 'Slab User', tin, createdAtIso: '2026-07-01T00:00:00.000Z' },
        },
      }),
    },
  });

  rt.run(`
    const c = regularState;
    c.assessment.taxable = 'Yes';
    c.assessment.taxpayerName = 'Slab User';
    c.assessment.tin = '${tin}';
    c.assessment.heads = ['employment'];
    c.entries.employment = [{
      type: 'Regular Salary (u/s 32)',
      employerName: 'Slab Employer',
      salaryParticularsAmount: 1000000,
      taxableIncome: 1000000,
      exemptIncome: 0,
      sourceTax: 0
    }];
    saveRegular();
    stepRegular('payment');
  `);

  const totals = rt.run<{ netPayable: number | null; taxRegular: unknown; dueKnown: boolean }>(`
    ({
      netPayable: rPaymentTotals().netPayable,
      taxRegular: regularState.payment.taxRegular,
      dueKnown: rSimDueState().known
    })
  `);
  assert.equal(totals.taxRegular, 75000);
  assert.equal(totals.netPayable, 75000);
  assert.equal(totals.dueKnown, true);

  // Settle, then change regular salary to 1,200,000 (auto-synced tax updates to 105,000 -> stale 75,000 invalidated)
  rt.run(`
    rSimRecordAttempt('success');
    if (rSimGetRecord().submissionStatus !== 'paid-not-submitted') throw new Error('expected paid-not-submitted');
    regularInputChange({
      type: 'number',
      value: '1200000',
      dataset: { rbind: 'entries.employment.0.salaryParticularsAmount' },
      closest: () => null
    });
    rSimInvalidateIfStale();
  `);

  assert.equal(rt.run<number>(`regularState.payment.taxRegular`), 110000);
  assert.equal(rt.run<string>(`rSimGetRecord().submissionStatus`), 'draft');
});

test('extractRev10TaxPaymentSummary detects stale SRO tax, missing SRO tax, and multi-car EV in amended revision copy', () => {
  const sroInput = {
    type: 'Salary Subject to Reduced Tax Rate',
    sroNo: 'SRO-2025-1',
    grossAmount: 97000,
    exemptIncome: 0,
    taxableIncome: 97000,
  };
  const oldFp = buildSroEntryBaseFingerprint('employment', sroInput);

  // Amended to 197,000 without updating applicableTax / fingerprint
  const staleCopy: Record<string, unknown> = {
    assessment: { year: '2026-2027', taxable: 'Yes', resident: 'Resident', heads: ['employment'] },
    entries: {
      employment: [
        {
          ...sroInput,
          taxableIncome: 197000,
          applicableTax: 1200,
          _applicableTaxBaseFp: oldFp,
        },
      ],
    },
    payment: { taxRegular: 0, taxSro: 1200 },
  };
  const staleSummary = extractRev10TaxPaymentSummary('individual|2026-2027|rvr-1', staleCopy);
  assert.equal(staleSummary.taxComputation.hasStaleSroTax, true);
  assert.equal(staleSummary.hasUnknownTaxLiability, true);
  assert.equal(staleSummary.netPayable, null);
  assert.ok(staleSummary.unknownReason?.includes('applicable SRO tax') || staleSummary.unknownReason?.includes('SRO'));

  const evCopy: Record<string, unknown> = {
    assessment: { year: '2026-2027', taxable: 'Yes', resident: 'Resident', heads: ['employment'] },
    entries: {
      employment: [
        { type: 'Regular Salary (u/s 32)', salaryParticularsAmount: 500000, taxableIncome: 500000, exemptIncome: 0 },
      ],
    },
    assets: {
      motorVehicle: [
        { vehicleType: 'Sedan', engineCapacityUnit: 'KW', engineCapacityValue: 150 },
        { vehicleType: 'Sedan', engineCapacityUnit: 'CC', engineCapacityValue: 1500 },
      ],
    },
    payment: { taxRegular: 10000, minimumTax: 5000 },
  };
  const evSummary = extractRev10TaxPaymentSummary('individual|2026-2027|rvr-2', evCopy);
  assert.equal(evSummary.taxComputation.derivedEnvironmentalSurcharge, null);
  assert.equal(evSummary.hasUnknownTaxLiability, true);
  assert.equal(evSummary.netPayable, null);
});
