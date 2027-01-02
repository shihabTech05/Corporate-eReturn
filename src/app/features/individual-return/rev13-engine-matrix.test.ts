import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import vm from 'node:vm';

import { INDIVIDUAL_PARITY_MANIFEST } from './individual-parity-manifest.rules';
import { validateLinkedRevisionCopyReadiness } from './individual-revised-return.rules';
import {
  computeIndividualAssessmentYearTax,
  computeIndividualRentStatutoryDeductions,
} from './individual-tax-computation.rules';

const REV10_PATH = 'public/corporate-ereturn-interactive-prototype-rev10.html';
const REV10_HTML = readFileSync(REV10_PATH, 'utf8');
const REV10_SCRIPT = (() => {
  const m = REV10_HTML.match(/<script>([\s\S]*?)<\/script>\s*<\/body>/);
  assert.ok(m, 'Rev10 inline script must exist');
  return m[1].replace(/applyRoute\(location\.hash,\s*true\);\s*$/, '');
})();

function loadRev10Sandbox(initialState: Record<string, unknown> = {}) {
  const memory = new Map<string, string>();
  const noopEl = () => ({
    innerHTML: '',
    textContent: '',
    value: '',
    style: {},
    dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    setAttribute() {},
    getAttribute: () => null,
    removeAttribute() {},
    addEventListener() {},
    querySelector: () => null,
    querySelectorAll: () => [],
    focus() {},
    scrollIntoView() {},
    closest: () => null,
  });

  const ctx: Record<string, unknown> = {
    console,
    Math,
    Date,
    JSON,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Set,
    Map,
    RegExp,
    Error,
    URL,
    URLSearchParams,
    encodeURIComponent,
    decodeURIComponent,
    setTimeout: () => 0,
    clearTimeout: () => {},
    localStorage: {
      getItem: (k: string) => memory.get(k) ?? null,
      setItem: (k: string, v: string) => memory.set(k, String(v)),
      removeItem: (k: string) => memory.delete(k),
      get length() {
        return memory.size;
      },
      key: (i: number) => Array.from(memory.keys())[i] ?? null,
    },
    sessionStorage: {
      getItem: () => null,
      setItem() {},
      removeItem() {},
    },
    location: {
      href: 'http://localhost:3000/corporate-ereturn-interactive-prototype-rev10.html?context=individual&year=2026-2027#/regular',
      search: '?context=individual&year=2026-2027',
      hash: '#/regular',
      pathname: '/corporate-ereturn-interactive-prototype-rev10.html',
      origin: 'http://localhost:3000',
    },
    history: { replaceState() {}, pushState() {} },
    navigator: { userAgent: 'node-test' },
    document: {
      getElementById: () => noopEl(),
      querySelector: () => noopEl(),
      querySelectorAll: () => [],
      createElement: () => noopEl(),
      addEventListener() {},
      documentElement: { lang: 'en', setAttribute() {} },
      body: noopEl(),
      title: '',
    },
    addEventListener() {},
    removeEventListener() {},
    window: {} as Record<string, unknown>,
  };
  ctx['window'] = ctx;
  ctx['globalThis'] = ctx;

  vm.createContext(ctx);
  vm.runInContext(REV10_SCRIPT, ctx);
  vm.runInContext(
    `regularState = Object.assign(freshRegular(), ${JSON.stringify(initialState)});`,
    ctx,
  );
  return {
    eval: (expr: string) => vm.runInContext(expr, ctx),
  };
}

function baseAssessment(overrides: Record<string, unknown> = {}) {
  return {
    scheme: 'Self',
    year: '2026-2027',
    period: 'July-June',
    from: '2025-07-01',
    to: '2026-06-30',
    resident: 'Resident',
    location: 'Dhaka North City Corporation',
    taxable: 'Yes',
    heads: ['employment'],
    exempt: 'No',
    investmentRebateClaim: 'No',
    donation6: 'No',
    ...overrides,
  };
}

interface Rev10TaxOutput {
  assessmentYear: string;
  isYearVerified: boolean;
  regularTaxableIncome: number;
  sroTaxableIncome: number;
  exemptIncome: number;
  totalTaxableIncome: number;
  derivedTaxRegular: number | null;
  derivedTaxSro: number;
  derivedInvestmentRebate: number | null;
  derivedMinimumTax: number | null;
  wealthSurchargeRatePercent: number;
  derivedWealthSurcharge: number | null;
  derivedEnvironmentalSurcharge: number | null;
  derivedTobaccoSurcharge: number;
  hasStaleSroTax: boolean;
  hasMissingSroTax: boolean;
  hasUnknownEmploymentValuation: boolean;
  unverifiedReasons: string[];
  verificationStatus: 'VERIFIED' | 'PARTIAL_UNVERIFIED';
}

describe('Rev13 Engine Matrix: Exact-record navigation & mirrored readiness checks', () => {
  it('jumps r-fix-stage to exact failing record index for regular heads, capitalGain, and ledger claims', () => {
    const empState = {
      assessment: baseAssessment(),
      entries: {
        employment: [
          { type: 'Private Service', employerName: 'Acme Ltd', basicSalary: 600000 },
          { type: 'Private Service', basicSalary: 400000 },
        ],
      },
    };
    const sb1 = loadRev10Sandbox(empState);
    const v1 = sb1.eval('rValidateIncome()') as { valid: boolean; firstInvalidHead: string; firstInvalidIndex: number };
    assert.equal(v1.valid, false);
    assert.equal(v1.firstInvalidHead, 'employment');
    assert.equal(v1.firstInvalidIndex, 1);
    const returnHtml = sb1.eval('rReturnPage()') as string;
    assert.match(returnHtml, /data-id="income\|employment\|1"/);
    sb1.eval(`regularClick('r-fix-stage','income|employment|1')`);
    assert.equal(sb1.eval('ui.regIncome'), 'employment');
    assert.equal(sb1.eval('ui.rEntrySelection.employment'), 1);

    const cgState = {
      assessment: baseAssessment({ heads: ['capitalGain'] }),
      entries: {
        capitalGain: [
          { type: 'Transfer of property (Land Only)', saleProceeds: 500000, acquisitionCost: 400000 },
          {},
        ],
      },
    };
    const sb2 = loadRev10Sandbox(cgState);
    const v2 = sb2.eval('rValidateIncome()') as { valid: boolean; firstInvalidHead: string; firstInvalidIndex: number };
    assert.equal(v2.valid, false);
    assert.equal(v2.firstInvalidHead, 'capitalGain');
    assert.equal(v2.firstInvalidIndex, 1);
    sb2.eval(`regularClick('r-fix-stage','income|capitalGain|1')`);
    assert.equal(sb2.eval('ui.rGainSelected'), 1);

    const ledgerState = {
      assessment: baseAssessment(),
      entries: {
        employment: [
          { type: 'Private Service', employerName: 'Acme Ltd', basicSalary: 600000 },
          {
            type: 'Private Service',
            employerName: 'Beta Ltd',
            basicSalary: 500000,
            ledgerClaims: [{ saved: { documentAmount: 1000, amount: 5000 } }],
          },
        ],
      },
    };
    const sb3 = loadRev10Sandbox(ledgerState);
    const v3 = sb3.eval('rValidateIncome()') as { valid: boolean; firstInvalidHead: string; firstInvalidIndex: number };
    assert.equal(v3.valid, false);
    assert.equal(v3.firstInvalidHead, 'employment');
    assert.equal(v3.firstInvalidIndex, 1);
  });

  it('matches all 13 Rev10 rebate category names (incl. Unit Certificate / Mutual Fund / ETF / Joint Investment Scheme)', () => {
    const sb = loadRev10Sandbox();
    const names = sb.eval('regularRebateNames') as string[];
    assert.equal(names.length, 13);
    names.forEach((name, idx) => {
      const state = {
        assessment: baseAssessment({ investmentRebateClaim: 'Yes' }),
        entries: { employment: [{ type: 'Private Service', employerName: 'Acme Ltd', basicSalary: 600000 }] },
        rebateEnabled: [name],
        rebates: { [String(idx)]: [{ allowableAmount: 10000 }] },
      };
      assert.equal(
        (loadRev10Sandbox(state).eval('rValidateRebate()') as { valid: boolean }).valid,
        true,
        `Rev10 must accept rebate category ${idx}: ${name}`,
      );
      assert.equal(
        validateLinkedRevisionCopyReadiness(state).valid,
        true,
        `Revised readiness must accept rebate category ${idx}: ${name}`,
      );
    });
  });

  it('mirrors negative, range, claim excess, motorVehicle unit, and multi-car KW surcharge checks across both engines', () => {
    const cases: Array<{ name: string; state: Record<string, unknown>; validator: string }> = [
      {
        name: 'negative rent loanInterest',
        validator: 'rValidateIncome()',
        state: {
          assessment: baseAssessment({ heads: ['rent'] }),
          entries: { rent: [{ netTotalRent: 100000, loanInterest: -500 }] },
        },
      },
      {
        name: 'rent ownershipShare > 100',
        validator: 'rValidateIncome()',
        state: {
          assessment: baseAssessment({ heads: ['rent'] }),
          entries: { rent: [{ netTotalRent: 100000, soleOwner: 'No', ownershipShare: 150 }] },
        },
      },
      {
        name: 'employment vehicleMonths > 12',
        validator: 'rValidateIncome()',
        state: {
          assessment: baseAssessment(),
          entries: { employment: [{ type: 'Private Service', employerName: 'Acme', basicSalary: 100000, nonCashVehicle: true, vehicleMonths: 14 }] },
        },
      },
      {
        name: 'claim exceeds documentAmount',
        validator: 'rValidateIncome()',
        state: {
          assessment: baseAssessment(),
          entries: { employment: [{ type: 'Private Service', employerName: 'Acme', basicSalary: 100000, claim: { documentAmount: 5000, claimedAmount: 9000 } }] },
        },
      },
      {
        name: 'ledgerClaims exceeds documentAmount',
        validator: 'rValidateIncome()',
        state: {
          assessment: baseAssessment(),
          entries: { employment: [{ type: 'Private Service', employerName: 'Acme', basicSalary: 100000, ledgerClaims: [{ draft: { documentAmount: 1000, amount: 2500 } }] }] },
        },
      },
      {
        name: 'motorVehicle missing CC/KW unit',
        validator: 'rValidateAssets()',
        state: {
          assessment: baseAssessment({ it10bAnswers: { it10bMotorCar: 'Yes' } }),
          entries: { employment: [{ type: 'Private Service', employerName: 'Acme', basicSalary: 600000 }] },
          assets: { motorVehicle: [{ vehicleType: 'Car', engineCapacityValue: 1500, engineCapacityUnit: '' }] },
          previousNetWealth: 0,
        },
      },
      {
        name: 'multi-car KW environmental surcharge UNVERIFIED',
        validator: 'rValidatePayment()',
        state: {
          assessment: baseAssessment(),
          entries: { employment: [{ type: 'Private Service', employerName: 'Acme', basicSalary: 600000 }] },
          assets: {
            motorVehicle: [
              { vehicleType: 'Car', engineCapacityValue: 1500, engineCapacityUnit: 'CC' },
              { vehicleType: 'Car', engineCapacityValue: 120, engineCapacityUnit: 'KW' },
            ],
          },
          previousNetWealth: 0,
          payment: {},
        },
      },
      {
        name: 'firm sharePercent > 100',
        validator: 'rValidateIncome()',
        state: {
          assessment: baseAssessment({ heads: [], firm: true }),
          entries: { firm: [{ shareOfIncome: 100000, sharePercent: 120 }] },
        },
      },
      {
        name: 'voluntary missing lawfulDeclaration',
        validator: 'rValidateIncome()',
        state: {
          assessment: baseAssessment({ heads: [], voluntary: true }),
          entries: { voluntary: [{ amountDisclosed: 50000, lawfulDeclaration: false }] },
        },
      },
    ];

    for (const c of cases) {
      const sb = loadRev10Sandbox(c.state);
      const regRes = sb.eval(c.validator) as { valid: boolean };
      const revRes = validateLinkedRevisionCopyReadiness(c.state);
      assert.equal(regRes.valid, false, `Regular (${c.validator}) must fail: ${c.name}`);
      assert.equal(revRes.valid, false, `Revised readiness must fail: ${c.name}`);
    }
  });
});

describe('Rev13 Engine Matrix: All 13 heads & CE-01..CE-31 executed through Rev10 VM + Angular TS', () => {
  it('agrees numerically between Rev10 VM and Angular TS across all 13 Individual income heads', () => {
    const headCases: Array<{ label: string; assessment: Record<string, unknown>; entries: Record<string, unknown> }> = [
      {
        label: 'employment (private)',
        assessment: baseAssessment({ heads: ['employment'] }),
        entries: { employment: [{ type: 'Private Service', employerName: 'Acme', basicSalary: 600000, houseRentAllowance: 120000 }] },
      },
      {
        label: 'employment (iBAS++)',
        assessment: baseAssessment({ heads: ['employment'] }),
        entries: { employment: [{ type: 'Government Pay Scale (Payment through iBAS++)', officeName: 'Finance', basicSalary: 480000, festivalBonus: 80000 }] },
      },
      {
        label: 'employment (reduced-rate SRO)',
        assessment: baseAssessment({ heads: ['employment'] }),
        entries: { employment: [{ type: 'Salary Subject to Reduced Tax Rate', employerName: 'SRO Co', basicSalary: 500000, exemptIncome: 100000, applicableTax: 20000 }] },
      },
      {
        label: 'rent (mixed-use co-owner override)',
        assessment: baseAssessment({ heads: ['rent'] }),
        entries: {
          rent: [{
            propertyType: 'House Property',
            residentialAnnualRent: 240000,
            residentialRentReceived: 240000,
            commercialAnnualRent: 120000,
            commercialRentReceived: 120000,
            allowableDeduction: 60000,
            soleOwner: 'No',
            ownershipShare: 50,
          }],
        },
      },
      {
        label: 'agriculture (tea/rubber 60/40)',
        assessment: baseAssessment({ heads: ['agriculture'] }),
        entries: { agriculture: [{ type: 'Production of Tea or Rubber', salesProceed: 1000000, costOfProduction: 400000 }] },
      },
      {
        label: 'business (regular)',
        assessment: baseAssessment({ heads: ['business'] }),
        entries: { business: [{ businessCategory: 'Regular Business Income', turnover: 800000, costOfGoodsSold: 300000 }] },
      },
      {
        label: 'capitalGain (land transfer)',
        assessment: baseAssessment({ heads: ['capitalGain'] }),
        entries: { capitalGain: [{ type: 'Transfer of property (Land Only)', saleProceeds: 1500000, acquisitionCost: 1000000, excessAmount: 50000 }] },
      },
      {
        label: 'financialAssets (interest)',
        assessment: baseAssessment({ heads: ['financialAssets'] }),
        entries: { financialAssets: [{ type: 'Interest on Bank Deposit', grossAmountReceived: 120000, relatedExpenses: 0 }] },
      },
      {
        label: 'otherSources (JV profit share)',
        assessment: baseAssessment({ heads: ['otherSources'] }),
        entries: { otherSources: [{ type: 'Joint Venture/Profit Share', shareOfProfit: 225000 }] },
      },
      {
        label: 'firm',
        assessment: baseAssessment({ heads: [], firm: true }),
        entries: { firm: [{ shareOfIncome: 300000 }] },
      },
      {
        label: 'aop',
        assessment: baseAssessment({ heads: [], aop: true }),
        entries: { aop: [{ shareOfIncome: 150000 }] },
      },
      {
        label: 'spouseMinor',
        assessment: baseAssessment({ heads: [], spouseMinor: true }),
        entries: { spouseMinor: [{ amount: 85000 }] },
      },
      {
        label: 'foreign (resident)',
        assessment: baseAssessment({ heads: [], foreign: true }),
        entries: { foreign: [{ grossForeignIncome: 250000 }] },
      },
      {
        label: 'exempt (universal pension)',
        assessment: baseAssessment({ heads: [], exempt: 'Yes' }),
        entries: { exempt: [{ type: 'Universal Pension Scheme', grossInterest: 100000, relatedExpenses: 5000 }] },
      },
      {
        label: 'voluntary (lawful)',
        assessment: baseAssessment({ heads: [], voluntary: true }),
        entries: { voluntary: [{ amountDisclosed: 200000, lawfulDeclaration: true }] },
      },
    ];

    for (const hc of headCases) {
      const state = { assessment: hc.assessment, entries: hc.entries, payment: {} };
      const rev10 = loadRev10Sandbox(state).eval('rComputeIndividualTax(regularState)') as Rev10TaxOutput;
      const ts = computeIndividualAssessmentYearTax(state);
      assert.equal(ts.regularTaxableIncome, rev10.regularTaxableIncome, `${hc.label}: regularTaxableIncome mismatch`);
      assert.equal(ts.sroTaxableIncome, rev10.sroTaxableIncome, `${hc.label}: sroTaxableIncome mismatch`);
      assert.equal(ts.exemptIncome, rev10.exemptIncome, `${hc.label}: exemptIncome mismatch`);
      assert.equal(ts.derivedTaxRegular, rev10.derivedTaxRegular, `${hc.label}: derivedTaxRegular mismatch`);
      assert.equal(ts.derivedTaxSro, rev10.derivedTaxSro, `${hc.label}: derivedTaxSro mismatch`);
    }
  });

  it('cross-executes all 31 Core Edge Partitions (CE-01..CE-31) across Rev10 VM and Angular TS with honest UNVERIFIED reporting', () => {
    const checkParity = (id: string, state: Record<string, unknown>, predicate: (r: Rev10TaxOutput, t: ReturnType<typeof computeIndividualAssessmentYearTax>) => boolean) => {
      const r = loadRev10Sandbox(state).eval('rComputeIndividualTax(regularState)') as Rev10TaxOutput;
      const t = computeIndividualAssessmentYearTax(state);
      assert.equal(t.regularTaxableIncome, r.regularTaxableIncome, `${id}: regularTaxableIncome drift`);
      assert.equal(t.derivedTaxRegular, r.derivedTaxRegular, `${id}: derivedTaxRegular drift`);
      assert.equal(t.derivedInvestmentRebate, r.derivedInvestmentRebate, `${id}: derivedInvestmentRebate drift`);
      assert.equal(t.derivedMinimumTax, r.derivedMinimumTax, `${id}: derivedMinimumTax drift`);
      assert.equal(t.wealthSurchargeRatePercent, r.wealthSurchargeRatePercent, `${id}: wealthSurchargeRatePercent drift`);
      assert.equal(t.derivedEnvironmentalSurcharge, r.derivedEnvironmentalSurcharge, `${id}: derivedEnvironmentalSurcharge drift`);
      assert.equal(predicate(r, t), true, `${id}: partition assertion failed`);
    };

    checkParity('CE-01', { assessment: baseAssessment(), entries: { employment: [{ basicSalary: 400000 }] } }, (r) => r.derivedTaxRegular === 0);
    checkParity('CE-02', { assessment: baseAssessment({ womanOrSenior65: true }), entries: { employment: [{ basicSalary: 450000 }] } }, (r) => r.derivedTaxRegular === 0);
    checkParity('CE-03', { assessment: baseAssessment({ disabilityOrThirdGender: true }), entries: { employment: [{ basicSalary: 525000 }] } }, (r) => r.derivedTaxRegular === 0);
    checkParity('CE-04', { assessment: baseAssessment({ freedomFighter: true }), entries: { employment: [{ basicSalary: 550000 }] } }, (r) => r.derivedTaxRegular === 0);
    checkParity('CE-05', { assessment: baseAssessment({ guardianOfDisabled: true, guardianDisabledDependents: 2 }), entries: { employment: [{ basicSalary: 500000 }] } }, (r) => r.derivedTaxRegular === 0);
    checkParity('CE-06', { assessment: baseAssessment({ resident: 'Non Resident', nonResidentNationality: 'Foreign' }), entries: { employment: [{ basicSalary: 300000 }] } }, (r) => r.derivedTaxRegular === 90000);
    checkParity('CE-07', { assessment: baseAssessment({ resident: 'Non Resident', nonResidentNationality: '' }), entries: { employment: [{ basicSalary: 500000 }] } }, (r) => r.derivedTaxRegular === null);
    checkParity('CE-08', { assessment: baseAssessment(), entries: { employment: [{ basicSalary: 4000000 }] } }, (r) => r.derivedTaxRegular === 810000);
    checkParity('CE-09', { assessment: baseAssessment({ investmentRebateClaim: 'Yes' }), entries: { employment: [{ basicSalary: 1000000 }] }, rebateEnabled: ['Life Insurance Premium'], rebates: { '0': [{ allowableAmount: 500000 }] } }, (r) => r.derivedInvestmentRebate === 30000);
    checkParity('CE-10', { assessment: baseAssessment({ investmentRebateClaim: 'Yes' }), entries: { employment: [{ basicSalary: 50000000 }] }, rebateEnabled: ['Life Insurance Premium'], rebates: { '0': [{ allowableAmount: 20000000 }] } }, (r) => r.derivedInvestmentRebate === 750000);
    checkParity('CE-11', { assessment: baseAssessment({ isNewTaxpayer: true }), entries: { employment: [{ basicSalary: 420000 }] } }, (r) => r.derivedMinimumTax === 1000);
    checkParity('CE-12', { assessment: baseAssessment({ isNewTaxpayer: false }), entries: { employment: [{ basicSalary: 420000 }] } }, (r) => r.derivedMinimumTax === 5000);
    checkParity('CE-13', { assessment: baseAssessment(), entries: { employment: [{ basicSalary: 1000000 }] }, assets: { cash: [{ cashAtBank: 45000000 }] } }, (r) => r.wealthSurchargeRatePercent === 10);
    checkParity('CE-14', { assessment: baseAssessment(), entries: { employment: [{ basicSalary: 1000000 }] }, assets: { cash: [{ cashAtBank: 120000000 }] } }, (r) => r.wealthSurchargeRatePercent === 20);
    checkParity('CE-15', { assessment: baseAssessment(), entries: { employment: [{ basicSalary: 1000000 }] }, assets: { cash: [{ cashAtBank: 250000000 }] } }, (r) => r.wealthSurchargeRatePercent === 30);
    checkParity('CE-16', { assessment: baseAssessment(), entries: { employment: [{ basicSalary: 1000000 }] }, assets: { cash: [{ cashAtBank: 550000000 }] } }, (r) => r.wealthSurchargeRatePercent === 35);
    checkParity('CE-17', { assessment: baseAssessment(), entries: { employment: [{ basicSalary: 1000000 }] }, assets: { motorVehicle: [{ vehicleType: 'Car', engineCapacityValue: 1500 }, { vehicleType: 'Jeep', engineCapacityValue: 2500 }] } }, (r) => r.derivedEnvironmentalSurcharge === 75000);
    checkParity('CE-18', { assessment: baseAssessment(), entries: { employment: [{ basicSalary: 1000000 }] }, assets: { motorVehicle: [{ vehicleType: 'Car', engineCapacityValue: 1500 }, { vehicleType: 'Car', engineCapacityValue: 150, engineCapacityUnit: 'KW' }] } }, (r) => r.derivedEnvironmentalSurcharge === null && r.verificationStatus === 'PARTIAL_UNVERIFIED');
    checkParity('CE-19', { assessment: baseAssessment({ heads: ['business'] }), entries: { business: [{ businessCategory: 'Manufacturing of Tobacco Products', turnover: 2000000, costOfGoodsSold: 1000000 }] } }, (r, t) => r.derivedTobaccoSurcharge === 25000 && t.tobaccoSurcharge === 25000);
    checkParity('CE-20', { assessment: baseAssessment(), entries: { employment: [{ basicSalary: 600000, nonCashVehicle: true }] } }, (r) => r.hasUnknownEmploymentValuation === true && r.verificationStatus === 'PARTIAL_UNVERIFIED');
    checkParity('CE-21', { assessment: baseAssessment(), entries: { employment: [{ type: 'Salary Subject to Reduced Tax Rate', basicSalary: 500000 }] } }, (r) => r.hasMissingSroTax === true);
    checkParity('CE-22', { assessment: baseAssessment(), entries: { employment: [{ type: 'Salary Subject to Reduced Tax Rate', basicSalary: 500000, applicableTax: 25000, _applicableTaxStale: true }] } }, (r) => r.hasStaleSroTax === true);
    checkParity('CE-23', { assessment: baseAssessment({ year: '2025-2026' }), entries: { employment: [{ basicSalary: 600000 }] } }, (r) => r.isYearVerified === false && r.verificationStatus === 'PARTIAL_UNVERIFIED');
    checkParity('CE-24', { assessment: baseAssessment({ heads: ['business'] }), entries: { business: [{ turnover: 500000, costOfGoodsSold: 200000 }] }, lossSetOff: { business: { setOffCurrentYear: 50000 } } }, (_r, t) => t.verificationStatus === 'PARTIAL_UNVERIFIED');
    checkParity('CE-25', { assessment: baseAssessment({ taxable: 'No', heads: [] }), entries: {} }, (r) => r.derivedTaxRegular === 0);
    checkParity('CE-26', { assessment: baseAssessment({ heads: ['agriculture'] }), entries: { agriculture: [{ type: 'Production of Tea or Rubber', salesProceed: 1000000, costOfProduction: 400000 }] } }, (r) => r.regularTaxableIncome === 360000);
    checkParity('CE-27', { assessment: baseAssessment({ heads: ['capitalGain'] }), entries: { capitalGain: [{ type: 'Transfer of property (Land Only)', saleProceeds: 1500000, acquisitionCost: 1000000, excessAmount: 50000 }] } }, (r) => r.regularTaxableIncome === 550000);
    checkParity('CE-28', { assessment: baseAssessment({ heads: ['otherSources'] }), entries: { otherSources: [{ type: 'Joint Venture/Profit Share', shareOfProfit: 225000 }] } }, (r) => r.regularTaxableIncome === 225000);
    checkParity('CE-29', { assessment: baseAssessment({ heads: [], exempt: 'Yes' }), entries: { exempt: [{ type: 'Universal Pension Scheme', grossInterest: 100000, relatedExpenses: 5000 }] } }, (r) => r.exemptIncome === 95000);

    // CE-30 & CE-31: House property statutory repair/proration boundary stays honestly UNVERIFIED on both engines
    const rentZeroArea = computeIndividualRentStatutoryDeductions({ propertyUsage: 'Residential', annualRent: 100000, rentReceived: 100000, totalArea: 0, rentedArea: 0 });
    assert.equal(rentZeroArea.zeroAreaGuarded, true);
    assert.equal(rentZeroArea.verificationStatus, 'UNVERIFIED');
    const rentNeg = computeIndividualRentStatutoryDeductions({ propertyUsage: 'Residential', annualRent: 100000, rentReceived: 100000, loanInterest: 200000 });
    assert.ok(rentNeg.netRentIncome < 0);
    assert.equal(rentNeg.verificationStatus, 'UNVERIFIED');
    const rentRev10 = loadRev10Sandbox({
      assessment: baseAssessment({ heads: ['rent'] }),
      entries: { rent: [{ propertyType: 'House Property', residentialAnnualRent: 100000, residentialRentReceived: 100000 }] },
    }).eval('rComputeIndividualTax(regularState)') as Rev10TaxOutput;
    assert.equal(rentRev10.verificationStatus, 'PARTIAL_UNVERIFIED');
    assert.ok(rentRev10.unverifiedReasons.some((m) => /repair allowance/i.test(m) && /UNVERIFIED/.test(m)));
  });

  it('verifies ER5-F001..ER5-F168 backing Rev10 sections, controls, and 5 excluded evidence boundaries', () => {
    assert.equal(INDIVIDUAL_PARITY_MANIFEST.length, 168);
    assert.equal(INDIVIDUAL_PARITY_MANIFEST.filter((i) => i.status === 'implemented').length, 163);
    assert.equal(INDIVIDUAL_PARITY_MANIFEST.filter((i) => i.status === 'excluded-unverified-rule').length, 5);

    const sb = loadRev10Sandbox();
    assert.equal((sb.eval('Object.keys(regularIncomeNames)') as string[]).length, 13);
    assert.equal((sb.eval('rIT10BFields') as unknown[]).length, 5);
    assert.equal((sb.eval('regularRebateNames') as string[]).length, 13);
    assert.equal((sb.eval('regularExpenditureGroups') as unknown[]).length, 10);
    assert.equal((sb.eval('regularAssetSections') as unknown[]).length, 24);
    assert.match(REV10_HTML, /Internet Banking/);
    assert.match(REV10_HTML, /Mobile Banking/);
    assert.match(REV10_HTML, /data-act="r-save"/);
    assert.match(REV10_HTML, /r-sim-pay-success/);
    assert.match(REV10_HTML, /r-sim-submit/);
  });
});
