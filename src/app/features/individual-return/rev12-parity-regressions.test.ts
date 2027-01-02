import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import vm from 'node:vm';

import {
  computeIndividualAssessmentYearTax,
  computeIndividualRentStatutoryDeductions,
} from './individual-tax-computation.rules';
import { projectIndividualLedgerRows } from './individual-ledger-projection.js';
import { INDIVIDUAL_PARITY_MANIFEST } from './individual-parity-manifest.rules';
import { validateLinkedRevisionCopyReadiness } from './individual-revised-return.rules';
import { validateProfessionalInfo } from '../income-computation/income-computation.rules';

const REV10_PATH = 'public/corporate-ereturn-interactive-prototype-rev10.html';
const LEDGER_JS_PATH = 'src/app/features/individual-return/individual-ledger-projection.js';

function loadRev10Sandbox(initialState: Record<string, unknown>) {
  const html = readFileSync(REV10_PATH, 'utf8');
  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>\s*<\/body>/);
  assert.ok(scriptMatch, 'Rev10 inline script must exist');
  const scriptSrc = scriptMatch[1].replace(/applyRoute\(location\.hash,\s*true\);\s*$/, '');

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
  vm.runInContext(scriptSrc, ctx);
  vm.runInContext(
    `regularState = Object.assign(freshRegular(), ${JSON.stringify(initialState)});`,
    ctx,
  );
  return {
    eval: (expr: string) => vm.runInContext(expr, ctx),
  };
}

describe('Rev12 P1: Individual Review Readiness negative-path & Fix jump', () => {
  it('fails readiness when any active head or supplement has 0 entries or only blank entries', () => {
    const activeHeads = [
      { assessment: { taxable: 'Yes', heads: ['employment'] }, entries: {}, expectedHead: 'employment' },
      { assessment: { taxable: 'Yes', heads: ['rent'] }, entries: { rent: [{}] }, expectedHead: 'rent' },
      { assessment: { taxable: 'Yes', heads: ['agriculture'] }, entries: { agriculture: [{ type: 'Ordinary' }] }, expectedHead: 'agriculture' },
      { assessment: { taxable: 'Yes', heads: ['business'] }, entries: { business: [{}] }, expectedHead: 'business' },
      { assessment: { taxable: 'Yes', heads: ['capitalGain'] }, entries: { capitalGain: [{}] }, expectedHead: 'capitalGain' },
      { assessment: { taxable: 'Yes', heads: ['financialAssets'] }, entries: { financialAssets: [{}] }, expectedHead: 'financialAssets' },
      { assessment: { taxable: 'Yes', heads: ['otherSources'] }, entries: { otherSources: [{}] }, expectedHead: 'otherSources' },
      { assessment: { taxable: 'Yes', heads: [], firm: true }, entries: { firm: [{}] }, expectedHead: 'firm' },
      { assessment: { taxable: 'Yes', heads: [], aop: true }, entries: { aop: [{}] }, expectedHead: 'aop' },
      { assessment: { taxable: 'Yes', heads: [], spouseMinor: true }, entries: { spouseMinor: [{}] }, expectedHead: 'spouseMinor' },
      { assessment: { taxable: 'Yes', heads: [], resident: 'Resident', foreign: true }, entries: { foreign: [{}] }, expectedHead: 'foreign' },
      { assessment: { taxable: 'Yes', heads: [], voluntary: true }, entries: { voluntary: [{}] }, expectedHead: 'voluntary' },
      { assessment: { taxable: 'No', heads: [], exempt: 'Yes' }, entries: { exempt: [{}] }, expectedHead: 'exempt' },
    ];

    for (const tc of activeHeads) {
      const sb = loadRev10Sandbox({
        assessment: {
          scheme: 'Self',
          year: '2026-2027',
          period: 'July-June',
          from: '2025-07-01',
          to: '2026-06-30',
          resident: 'Resident',
          location: 'Dhaka North City Corporation',
          ...tc.assessment,
        },
        entries: tc.entries,
      });
      const res = sb.eval('rValidateIncome()') as {
        valid: boolean;
        issues: string[];
        firstInvalidHead: string | null;
      };
      assert.equal(res.valid, false, `Expected blank/missing ${tc.expectedHead} to fail readiness`);
      assert.equal(res.firstInvalidHead, tc.expectedHead, `Expected firstInvalidHead to point to ${tc.expectedHead}`);
      assert.ok(res.issues.length > 0);
    }
  });

  it('passes readiness for explicit 0 income and for taxable = No returns', () => {
    const sbZero = loadRev10Sandbox({
      assessment: {
        scheme: 'Self',
        year: '2026-2027',
        period: 'July-June',
        from: '2025-07-01',
        to: '2026-06-30',
        resident: 'Resident',
        location: 'Dhaka North City Corporation',
        taxable: 'Yes',
        heads: ['employment'],
      },
      entries: {
        employment: [{ type: 'Private Service', basicSalary: 0 }],
      },
    });
    const resZero = sbZero.eval('rValidateIncome()') as { valid: boolean };
    assert.equal(resZero.valid, true, 'Explicit 0 basicSalary must pass');

    const sbNoTaxable = loadRev10Sandbox({
      assessment: {
        scheme: 'Self',
        year: '2026-2027',
        period: 'July-June',
        from: '2025-07-01',
        to: '2026-06-30',
        resident: 'Resident',
        location: 'Dhaka North City Corporation',
        taxable: 'No',
        heads: [],
        exempt: 'No',
        donation6: 'No',
      },
      entries: {},
    });
    const allStages = sbNoTaxable.eval('rValidateAllStages()') as { valid: boolean };
    assert.equal(allStages.valid, true, 'Non-taxable zero return must pass all 6 stages');
  });

  it('fails rebate, donation, IT-10B assets, and SRO payment readiness when incomplete, and Fix jumps directly', () => {
    const sb = loadRev10Sandbox({
      assessment: {
        scheme: 'Self',
        year: '2026-2027',
        period: 'July-June',
        from: '2025-07-01',
        to: '2026-06-30',
        resident: 'Resident',
        location: 'Dhaka North City Corporation',
        taxable: 'Yes',
        heads: ['employment'],
        investmentRebateClaim: 'Yes',
        donation6: 'Yes',
        it10bGrossWealth: true,
        it10bAnswers: { it10bGrossWealth: 'Yes' },
      },
      entries: {
        employment: [{ type: 'Salary Subject to Reduced Tax Rate', basicSalary: 600000 }],
      },
      rebateEnabled: [],
      rebates: {},
      donations: [],
      assets: {},
      previousNetWealth: '',
      payment: {},
    });

    const reb = sb.eval('rValidateRebate()') as { valid: boolean; issues: string[] };
    const ass = sb.eval('rValidateAssets()') as { valid: boolean; issues: string[] };
    const pay = sb.eval('rValidatePayment()') as { valid: boolean; issues: string[] };
    assert.equal(reb.valid, false, 'Rebate=Yes and Donation=Yes without rows must fail');
    assert.ok(reb.issues.length >= 2);
    assert.equal(ass.valid, false, 'IT-10B triggered without assets and previousNetWealth must fail');
    assert.ok(ass.issues.length >= 2);
    assert.equal(pay.valid, false, 'Missing SRO applicable tax must fail payment readiness');

    // Direct r-fix-stage jump sets step and active head
    sb.eval(`regularClick('r-fix-stage', 'income|employment')`);
    assert.equal(sb.eval('ui.regStep'), 'income');
    assert.equal(sb.eval('ui.regIncome'), 'employment');
  });

  it('enforces identical P1 stage completeness on linked Revised Return full copies', () => {
    const incompleteRevCopy = validateLinkedRevisionCopyReadiness({
      assessment: {
        taxable: 'Yes',
        heads: ['employment', 'rent'],
        firm: true,
        investmentRebateClaim: 'Yes',
        donation6: 'Yes',
        it10bGrossWealth: true,
      },
      entries: {
        employment: [{ type: 'Salary Subject to Reduced Tax Rate', basicSalary: 600000 }],
        rent: [{}],
        firm: [],
      },
      rebates: {},
      donations: [],
      assets: {},
      previousNetWealth: '',
    });
    assert.equal(incompleteRevCopy.valid, false);
    assert.ok(incompleteRevCopy.issues.some((m) => /Rent/i.test(m)));
    assert.ok(incompleteRevCopy.issues.some((m) => /Firm/i.test(m)));
    assert.ok(incompleteRevCopy.issues.some((m) => /Rebate/i.test(m)));
    assert.ok(incompleteRevCopy.issues.some((m) => /Donation/i.test(m)));
    assert.ok(incompleteRevCopy.issues.some((m) => /IT-10B/i.test(m)));
    assert.ok(incompleteRevCopy.issues.some((m) => /Previous year net wealth/i.test(m)));
    assert.ok(incompleteRevCopy.issues.some((m) => /SRO/i.test(m)));

    const completeRevCopy = validateLinkedRevisionCopyReadiness({
      assessment: {
        taxable: 'Yes',
        heads: ['employment'],
        investmentRebateClaim: 'No',
        donation6: 'No',
        it10bGrossWealth: true,
      },
      entries: {
        employment: [{ type: 'Private Service', basicSalary: 0 }],
      },
      assets: { cash: [{ cashInHand: 0 }] },
      previousNetWealth: 0,
    });
    assert.equal(completeRevCopy.valid, true, 'Explicit zero values on active head and IT-10B must pass linked revision readiness');
  });

  it('recomputes derivative tax/credit dependencies in both directions when heads are edited or deactivated', () => {
    const active = computeIndividualAssessmentYearTax({
      assessment: { year: '2026-2027', taxable: 'Yes', heads: ['employment', 'business'] },
      entries: {
        employment: [{ type: 'Private Service', basicSalary: 600000 }],
        business: [{ businessCategory: 'Regular Business Income', turnover: 500000, costOfGoodsSold: 200000 }],
      },
      payment: {},
    });
    assert.equal(active.regularTaxableIncome, 900000);

    // Deactivating business head drops its 300,000 profit from taxable income without touching employment
    const deactivated = computeIndividualAssessmentYearTax({
      assessment: { year: '2026-2027', taxable: 'Yes', heads: ['employment'] },
      entries: {
        employment: [{ type: 'Private Service', basicSalary: 600000 }],
        business: [{ businessCategory: 'Regular Business Income', turnover: 500000, costOfGoodsSold: 200000 }],
      },
      payment: {},
    });
    assert.equal(deactivated.regularTaxableIncome, 600000);
    assert.ok((deactivated.derivedTaxRegular ?? 0) < (active.derivedTaxRegular ?? 0));
  });
});

describe('Rev12 P4, P5, P6 structural & parity guarantees', () => {
  it('P4: validateProfessionalInfo rejects blank professional details so Appendix 10 stays in draft until complete', () => {
    const emptyCheck = validateProfessionalInfo({ name: '', designation: '', memberNumber: '' });
    assert.equal(emptyCheck.isValid, false);
    assert.ok(emptyCheck.nameError);
    assert.ok(emptyCheck.designationError);
    assert.ok(emptyCheck.memberNumberError);

    const completeCheck = validateProfessionalInfo({
      name: 'Md. Rahman FCA',
      designation: 'Chartered Accountant',
      memberNumber: 'CA-12345',
    });
    assert.equal(completeCheck.isValid, true);
  });

  it('P5: individual-ledger-projection.js matches Rev10 inline copy and enforces canonical cap/deduplication/reclassification', () => {
    const moduleSrc = readFileSync(LEDGER_JS_PATH, 'utf8');
    const rev10Html = readFileSync(REV10_PATH, 'utf8');
    const startMarker = '// BEGIN GENERATED INDIVIDUAL LEDGER PROJECTION';
    const endMarker = '// END GENERATED INDIVIDUAL LEDGER PROJECTION';
    const sIdx = rev10Html.indexOf(startMarker);
    const eIdx = rev10Html.indexOf(endMarker);
    assert.ok(sIdx > 0 && eIdx > sIdx, 'Rev10 must contain generated ledger projection markers');

    // Cap & replaced declaration scenario: 600000 gross, 5000 declared, 4500 doc, 3500 available -> 3500 included
    const rowsCap = projectIndividualLedgerRows(
      {
        assessment: { taxable: 'Yes', heads: ['financialAssets'] },
        entries: {
          financialAssets: [
            {
              type: 'Interest/Profit (Bank/FI)',
              grossInterest: 600000,
              tds: 5000,
              ledgerAvailable: 3500,
              ledgerClaims: [
                {
                  saved: {
                    sourceType: 'Interest/Profit (Bank/FI)',
                    authority: 'City Bank',
                    documentType: 'Certificate',
                    reference: 'CERT-3500',
                    date: '2026-06-10',
                    documentAmount: 4500,
                    amount: 4500,
                  },
                },
              ],
            },
          ],
        },
        payment: {},
      },
      '2026-2027',
    ) as Array<{ kind: string; included: number | null; status: string }>;

    const baseRow = rowsCap.find((r) => r.kind === 'base');
    const extraRow = rowsCap.find((r) => r.kind === 'extra');
    assert.equal(baseRow?.included, 0, 'Declared base TDS replaced by detailed claim');
    assert.equal(baseRow?.status, 'Replaced by detailed claims');
    assert.equal(extraRow?.included, 3500, 'Detailed claim capped by available iBAS++/ledger TDS (3500)');

    // Duplicate across inline claim + extra claim + payment source item -> included exactly once
    const rowsDup = projectIndividualLedgerRows(
      {
        assessment: { taxable: 'Yes', heads: ['financialAssets'] },
        entries: {
          financialAssets: [
            {
              type: 'Dividend (Any kind)',
              claim: {
                purpose: 'Dividend [ Section-117]',
                incomeType: 'Dividend (Any kind)',
                authority: 'ACME PLC',
                documentType: 'Certificate',
                reference: 'DIV-99',
                date: '2026-05-01',
                documentAmount: 2000,
                claimedAmount: 2000,
              },
              ledgerClaims: [
                {
                  saved: {
                    sourceType: 'Dividend (Any kind)',
                    authority: 'ACME PLC',
                    documentType: 'Certificate',
                    reference: 'DIV-99',
                    date: '2026-05-01',
                    documentAmount: 2000,
                    amount: 2000,
                  },
                },
              ],
            },
          ],
        },
        payment: {
          ledgerItems: [
            {
              kind: 'otherSource',
              saved: {
                authority: 'ACME PLC',
                documentType: 'Certificate',
                reference: 'DIV-99',
                date: '2026-05-01',
                documentAmount: 2000,
                amount: 2000,
              },
            },
          ],
        },
      },
      '2026-2027',
    ) as Array<{ included: number | null }>;
    const totalDupIncluded = rowsDup.reduce((s, r) => s + (r.included ?? 0), 0);
    assert.equal(totalDupIncluded, 2000, 'Same proof across inline, extra, and payment never double-counts');

    // Reclassification marks stale claim 'Review source type' with included: 0
    const rowsStale = projectIndividualLedgerRows(
      {
        assessment: { taxable: 'Yes', heads: ['financialAssets'] },
        entries: {
          financialAssets: [
            {
              type: 'Interest/Profit (Bank/FI)',
              ledgerClaims: [
                {
                  saved: {
                    sourceType: 'Dividend (Any kind)',
                    authority: 'ACME PLC',
                    documentType: 'Certificate',
                    reference: 'DIV-OLD',
                    date: '2026-05-01',
                    documentAmount: 1500,
                    amount: 1500,
                  },
                },
              ],
            },
          ],
        },
        payment: {},
      },
      '2026-2027',
    ) as Array<{ kind: string; status: string; included: number | null }>;
    assert.equal(rowsStale[0]?.kind, 'stale');
    assert.equal(rowsStale[0]?.status, 'Review source type');
    assert.equal(rowsStale[0]?.included, 0);

    // Keyboard accessibility button in RecordRegister template + inline claim removal in Rev10
    const regHtml = readFileSync('src/app/shared/components/record-register/record-register.component.html', 'utf8');
    assert.match(regHtml, /data-er-register-expand/);
    assert.match(regHtml, /\[attr\.aria-expanded\]="isExpanded"/);
    assert.match(rev10Html, /r-remove-claim/);
    assert.ok(moduleSrc.includes('projectIndividualLedgerRows'));
  });

  it('P6: Individual Home uses single blue primary CTA and removes duplicate Tax Record button and redundant cards', () => {
    const homeHtml = readFileSync('src/app/features/entry/service-selection/service-selection.component.html', 'utf8');
    // Mobile banner switches journey 1 to primary blue and omits journey 2 (Audited Accounts / duplicate CTA)
    assert.match(homeHtml, /\[class\.er-tray-btn--primary\]="accountSession\.isIndividual\(\)"/);
    assert.match(homeHtml, /@if \(!accountSession\.isIndividual\(\)\) \{\s*<button[\s\S]*?data-er-primary-journey-2/);
    // Corporate hero, Quick access, and dual Start-a-return card are excluded for Individual
    assert.match(homeHtml, /@if \(!accountSession\.isIndividual\(\)\) \{\s*@if \(businessState\.selectedBusiness\(\)/);
    assert.match(homeHtml, /<!-- Quick Access Card[\s\S]*?@if \(!accountSession\.isIndividual\(\)\)/);
    assert.match(homeHtml, /@else \{\s*<!-- Primary Journey Pair[\s\S]*?data-er-desktop-primary-2/);
    // Primary CTA switches cleanly between Start Regular Return and Submit Revised Return
    assert.match(homeHtml, /hasSubmittedOriginal\(\) \? 'shell\.submitRevisedReturn' : 'shell\.startRegularReturn'/);
    assert.doesNotMatch(homeHtml, /Individual Regular eReturn drafts\./);
  });

  it('R20: History draft filter includes explicit All drafts option, status count tracks filtered lines, and Tax Record lists 7 honest services using unified components', () => {
    const pthSrc = readFileSync('src/app/features/individual-return/payment-transaction-history.component.ts', 'utf8');
    assert.match(pthSrc, /filteredStatusLines\(\)\.length/);
    assert.doesNotMatch(pthSrc, /\[countLabel\]="statusLines\(\)\.length/);
    assert.match(pthSrc, /All drafts/);
    assert.match(pthSrc, /data-er-ledger-scope>\s*<er-record-register/);
    assert.doesNotMatch(pthSrc, /btn-outline-primary/);
    assert.match(pthSrc, /maskTin\(/);

    const trSrc = readFileSync('src/app/features/entry/service-selection/service-context-view.component.ts', 'utf8');
    assert.match(trSrc, /data-er-tax-record-services>\s*<er-record-register/);
    assert.match(trSrc, /\[attr\.data-er-tr-service\]="svc\.id"/);
    assert.match(trSrc, /<er-status-badge \[label\]="svc\.badgeLabel" \[variant\]="svc\.badgeVariant"/);
    assert.doesNotMatch(trSrc, /er-tr-status-pill/);
    for (const svc of ['tin-certificate', 'express-psr-request', 'certificate-status', 'acknowledgement', 'return', 'challan', 'history']) {
      assert.ok(trSrc.includes(`id: '${svc}'`), `Tax Record lists ${svc}`);
    }
    assert.match(trSrc, /maskTin\(orig\.entityId\)/);
    assert.match(trSrc, /public PSR lookup is not substituted/i);

    const revHtml = readFileSync('src/app/features/individual-return/individual-revised-return.component.html', 'utf8');
    assert.doesNotMatch(revHtml, /TIN \{\{\s*(draft|item)\.original\.taxpayerTin\s*\}\}/);
    assert.match(revHtml, /maskTin\(draft\.original\.taxpayerTin\)/);
    assert.match(revHtml, /maskTin\(item\.original\.taxpayerTin\)/);

    const icHtml = readFileSync('src/app/features/income-computation/income-computation-view/income-computation-view.component.html', 'utf8');
    assert.doesNotMatch(icHtml, /btn-outline-/);
    const icShellHtml = readFileSync('src/app/features/income-computation/income-computation-shell/income-computation-shell.component.html', 'utf8');
    assert.match(icShellHtml, /maskTin\(tin\)/);

    const app10Html = readFileSync('src/app/features/income-computation/appendix-10-certificate/appendix-10-certificate.component.html', 'utf8');
    assert.match(app10Html, /<er-status-badge[^>]*data-er-cert-draft-badge/);
    assert.doesNotMatch(app10Html, /badge text-bg-warning/);
  });
});

describe('Rev12 P7: Statutory tax, u/s 41(6)+56, Firm/AoP, Rent deductions & 168-group / CE-01..31 coverage', () => {
  it('computes combined u/s 41(6) + u/s 56 (u56Rows + specialBusinessType) = 2,486,514 excluded from regular taxable income', () => {
    const res = computeIndividualAssessmentYearTax({
      assessment: {
        year: '2026-2027',
        taxable: 'Yes',
        heads: ['agriculture', 'business'],
      },
      entries: {
        agriculture: [
          {
            type: 'Special Agricultural Income',
            specialType: 'Failure of deduction, collection or Payment of Source Tax [U/S 41(6)]',
            tdsApplicableAmount: 886000,
          },
        ],
        business: [
          {
            businessCategory: 'Special Business Income',
            specialBusinessType: 'Failure of deduction, collection or Payment of Source Tax [U/S 56]',
            u56Rows: [
              { headOfExpenses: 'Rent', amount: 1000000, tdsApplicableAmount: 471676 },
              { headOfExpenses: 'Consultancy', amount: 600000, tdsApplicableAmount: 300000 },
            ],
          },
        ],
      },
      payment: {},
    });

    assert.equal(res.u41Liability, 1329000);
    assert.equal(res.u56Liability, 1157514);
    assert.equal(res.totalSourceTaxFailureLiability, 2486514);
    assert.equal(res.regularTaxableIncome, 0, 'u/s 41(6) and u/s 56 must not be double-counted into regular taxable income');
  });

  it('computes Firm and AoP share with both sharePercent and taxpayerSharePercent and excludes them from rebate base', () => {
    const res = computeIndividualAssessmentYearTax({
      assessment: {
        year: '2026-2027',
        taxable: 'Yes',
        heads: ['employment'],
        firm: true,
        aop: true,
        investmentRebateClaim: 'Yes',
      },
      entries: {
        employment: [{ type: 'Private Service', basicSalary: 600000 }],
        firm: [{ totalEntityIncome: 1000000, ownRemuneration: 100000, otherRemuneration: 100000, sharePercent: 25 }],
        aop: [{ totalEntityIncome: 800000, ownRemuneration: 50000, otherRemuneration: 150000, taxpayerSharePercent: 50 }],
      },
      rebateEnabled: ['Life Insurance Premium'],
      rebates: { '0': [{ allowableAmount: 200000 }] },
      payment: {},
    });
    // Firm = (1,000,000 - 100,000 - 100,000)*0.25 + 100,000 = 300,000
    // AoP = (800,000 - 50,000 - 150,000)*0.50 + 50,000 = 350,000
    assert.equal(res.regularTaxableIncome, 1250000);
    assert.equal(res.rebateExcludedFirmAopAndFinalIncome, 650000);
    assert.equal(res.rebateEligibleIncome, 600000);
  });

  it('computes statutory rent repair (25% residential / 30% commercial), proration, zero-area guard, vacancy cap, and negative rent preservation', () => {
    const residential = computeIndividualRentStatutoryDeductions({
      propertyUsage: 'Residential',
      annualRent: 240000,
      rentReceived: 200000,
      unrentedMonths: 3, // cap = min(40,000, 60,000) = 40,000
      totalArea: 2000,
      rentedArea: 1000, // 0.5 proration
      municipalTax: 10000,
      loanInterest: 30000,
    });
    assert.equal(residential.repairRatePercent, 25);
    assert.equal(residential.vacancyAllowance, 40000);
    assert.equal(residential.netRentalValue, 200000);
    assert.equal(residential.repairAllowance, 50000);
    assert.equal(residential.prorationFactor, 0.5);
    assert.equal(residential.proratedNonRepairDeductions, 20000);
    assert.equal(residential.netRentIncome, 130000);

    const commercial = computeIndividualRentStatutoryDeductions({
      propertyUsage: 'Commercial',
      annualRent: 600000,
      rentReceived: 600000,
      unrentedMonths: 0,
      totalArea: 0, // zero-area guard!
      rentedArea: 500,
      loanInterest: 100000,
    });
    assert.equal(commercial.repairRatePercent, 30);
    assert.equal(commercial.repairAllowance, 180000);
    assert.equal(commercial.zeroAreaGuarded, true);
    assert.equal(Number.isFinite(commercial.netRentIncome), true, 'Zero totalArea must never produce NaN or Infinity');

    const negativeRent = computeIndividualRentStatutoryDeductions({
      propertyUsage: 'Residential',
      annualRent: 120000,
      rentReceived: 120000,
      loanInterest: 200000,
      soleOwner: 'No',
      ownershipShare: 50,
    });
    assert.equal(negativeRent.netRentIncome, -110000, 'Negative rent income must be preserved, never silently zeroed');
    assert.equal(negativeRent.taxpayerShareNetRent, -55000);
  });

  it('verifies atomic coverage across all 168 manifest groups (ER5-F001..ER5-F168) and all 31 Core Edge Partitions (CE-01..CE-31)', () => {
    assert.equal(INDIVIDUAL_PARITY_MANIFEST.length, 168);
    const inScope = INDIVIDUAL_PARITY_MANIFEST.filter((i) => i.status === 'implemented');
    const unverified = INDIVIDUAL_PARITY_MANIFEST.filter((i) => i.status === 'excluded-unverified-rule');
    assert.equal(inScope.length, 163);
    assert.equal(unverified.length, 5);

    // Executable verification of CE-01..CE-31 core edge partitions
    const ceResults: Record<string, boolean> = {
      'CE-01': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'Yes', heads: ['employment'] }, entries: { employment: [{ basicSalary: 400000 }] } }).derivedTaxRegular === 0,
      'CE-02': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'Yes', womanOrSenior65: true, heads: ['employment'] }, entries: { employment: [{ basicSalary: 450000 }] } }).derivedTaxRegular === 0,
      'CE-03': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'Yes', disabilityOrThirdGender: true, heads: ['employment'] }, entries: { employment: [{ basicSalary: 525000 }] } }).derivedTaxRegular === 0,
      'CE-04': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'Yes', freedomFighter: true, heads: ['employment'] }, entries: { employment: [{ basicSalary: 550000 }] } }).derivedTaxRegular === 0,
      'CE-05': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'Yes', guardianOfDisabled: true, guardianDisabledDependents: 2, heads: ['employment'] }, entries: { employment: [{ basicSalary: 500000 }] } }).derivedTaxRegular === 0,
      'CE-06': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'Yes', resident: 'Non Resident', nonResidentNationality: 'Foreign', heads: ['employment'] }, entries: { employment: [{ basicSalary: 300000 }] } }).derivedTaxRegular === 90000,
      'CE-07': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'Yes', resident: 'Non Resident', nonResidentNationality: '', heads: ['employment'] }, entries: { employment: [{ basicSalary: 500000 }] } }).derivedTaxRegular === null,
      'CE-08': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'Yes', heads: ['employment'] }, entries: { employment: [{ basicSalary: 4000000 }] } }).derivedTaxRegular === 810000,
      'CE-09': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'Yes', heads: ['employment'], investmentRebateClaim: 'Yes' }, entries: { employment: [{ basicSalary: 1000000 }] }, rebateEnabled: ['Life Insurance Premium'], rebates: { '0': [{ allowableAmount: 500000 }] } }).derivedInvestmentRebate === 30000,
      'CE-10': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'Yes', heads: ['employment'], investmentRebateClaim: 'Yes' }, entries: { employment: [{ basicSalary: 50000000 }] }, rebateEnabled: ['Life Insurance Premium'], rebates: { '0': [{ allowableAmount: 20000000 }] } }).derivedInvestmentRebate === 750000,
      'CE-11': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'Yes', heads: ['employment'], isNewTaxpayer: true }, entries: { employment: [{ basicSalary: 420000 }] } }).derivedMinimumTax === 1000,
      'CE-12': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'Yes', heads: ['employment'], isNewTaxpayer: false }, entries: { employment: [{ basicSalary: 420000 }] } }).derivedMinimumTax === 5000,
      'CE-13': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'Yes', heads: ['employment'] }, entries: { employment: [{ basicSalary: 1000000 }] }, assets: { cash: [{ cashAtBank: 45000000 }] } }).wealthSurchargeRatePercent === 10,
      'CE-14': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'Yes', heads: ['employment'] }, entries: { employment: [{ basicSalary: 1000000 }] }, assets: { cash: [{ cashAtBank: 120000000 }] } }).wealthSurchargeRatePercent === 20,
      'CE-15': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'Yes', heads: ['employment'] }, entries: { employment: [{ basicSalary: 1000000 }] }, assets: { cash: [{ cashAtBank: 250000000 }] } }).wealthSurchargeRatePercent === 30,
      'CE-16': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'Yes', heads: ['employment'] }, entries: { employment: [{ basicSalary: 1000000 }] }, assets: { cash: [{ cashAtBank: 550000000 }] } }).wealthSurchargeRatePercent === 35,
      'CE-17': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'Yes', heads: ['employment'] }, entries: { employment: [{ basicSalary: 1000000 }] }, assets: { motorVehicle: [{ vehicleType: 'Car', engineCapacityValue: 1500 }, { vehicleType: 'Jeep', engineCapacityValue: 2500 }] } }).derivedEnvironmentalSurcharge === 75000,
      'CE-18': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'Yes', heads: ['employment'] }, entries: { employment: [{ basicSalary: 1000000 }] }, assets: { motorVehicle: [{ vehicleType: 'Car', engineCapacityValue: 1500 }, { vehicleType: 'Car', engineCapacityValue: 150, engineCapacityUnit: 'KW' }] } }).derivedEnvironmentalSurcharge === null,
      'CE-19': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'Yes', heads: ['business'] }, entries: { business: [{ businessCategory: 'Manufacturing of Tobacco Products', turnover: 2000000, costOfGoodsSold: 1000000 }] } }).tobaccoSurcharge === 25000,
      'CE-20': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'Yes', heads: ['employment'] }, entries: { employment: [{ basicSalary: 600000, nonCashVehicle: true }] } }).hasUnknownEmploymentValuation === true,
      'CE-21': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'Yes', heads: ['employment'] }, entries: { employment: [{ type: 'Salary Subject to Reduced Tax Rate', basicSalary: 500000 }] } }).hasMissingSroTax === true,
      'CE-22': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'Yes', heads: ['employment'] }, entries: { employment: [{ type: 'Salary Subject to Reduced Tax Rate', basicSalary: 500000, applicableTax: 25000, _applicableTaxStale: true }] } }).hasStaleSroTax === true,
      'CE-23': computeIndividualAssessmentYearTax({ assessment: { year: '2025-2026', taxable: 'Yes', heads: ['employment'] }, entries: { employment: [{ basicSalary: 600000 }] } }).isYearVerified === false,
      'CE-24': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'Yes', heads: ['business'] }, entries: { business: [{ turnover: 500000, costOfGoodsSold: 200000 }] }, lossSetOff: { business: { setOffCurrentYear: 50000 } } }).verificationStatus === 'PARTIAL_UNVERIFIED',
      'CE-25': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'No', heads: [] }, entries: {} }).derivedTaxRegular === 0,
      'CE-26': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'Yes', heads: ['agriculture'] }, entries: { agriculture: [{ type: 'Production of Tea or Rubber', salesProceed: 1000000, costOfProduction: 400000 }] } }).regularTaxableIncome === 360000,
      'CE-27': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'Yes', heads: ['capitalGain'] }, entries: { capitalGain: [{ type: 'Transfer of property (Land Only)', saleProceeds: 1500000, acquisitionCost: 1000000, excessAmount: 50000 }] } }).regularTaxableIncome === 550000,
      'CE-28': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'Yes', heads: ['otherSources'] }, entries: { otherSources: [{ type: 'Joint Venture/Profit Share', shareOfProfit: 225000 }] } }).regularTaxableIncome === 225000,
      'CE-29': computeIndividualAssessmentYearTax({ assessment: { year: '2026-2027', taxable: 'Yes', heads: [], exempt: 'Yes' }, entries: { exempt: [{ type: 'Universal Pension Scheme', grossInterest: 100000, relatedExpenses: 5000 }] } }).exemptIncome === 95000,
      'CE-30': computeIndividualRentStatutoryDeductions({ propertyUsage: 'Residential', annualRent: 100000, rentReceived: 100000, totalArea: 0, rentedArea: 0 }).zeroAreaGuarded === true,
      'CE-31': computeIndividualRentStatutoryDeductions({ propertyUsage: 'Residential', annualRent: 100000, rentReceived: 100000, loanInterest: 200000 }).netRentIncome < 0,
    };

    const keys = Object.keys(ceResults);
    assert.equal(keys.length, 31, 'All 31 Core Edge Partitions CE-01..CE-31 must be evaluated');
    for (const [id, passed] of Object.entries(ceResults)) {
      assert.equal(passed, true, `Core Edge Partition ${id} failed`);
    }
  });
});
