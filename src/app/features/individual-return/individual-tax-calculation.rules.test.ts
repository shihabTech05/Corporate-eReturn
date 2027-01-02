import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import {
  INDIVIDUAL_TAX_STATUTORY_AUDIT,
  computeActiveSroTaxRollup,
  computeTaxBasisFingerprint,
  computeTaxValuesFingerprint,
  evaluateTaxBasisStaleness,
  isTaxAffectingRegularPath,
  isTaxLiabilityPaymentPath,
  reconcileWorkingDraftSettlement,
} from './individual-tax-calculation.rules';
import {
  INDIVIDUAL_REGULAR_STORAGE_KEY,
  createLinkedRevisionDraftFromSubmittedOriginal,
  extractRev10TaxPaymentSummary,
  readLinkedRevisionCopyContext,
} from './individual-revised-return.rules';
import {
  SIMULATED_PAYMENT_STORAGE_KEY,
  makeSimulatedPaymentKey,
  completeSimulatedSubmission,
  invalidateStaleSettlement,
  readSimulatedPaymentStore,
  recordSimulatedPaymentAttempt,
} from '../../core/state/simulated-payment.rules';

function createMemoryStorage(initial: Record<string, string> = {}) {
  const mem = new Map<string, string>(Object.entries(initial));
  return {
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
    snapshot: () => Object.fromEntries(mem.entries()),
  };
}

function loadRev10Runtime(options?: {
  year?: string;
  draftId?: string;
  tin?: string;
  initialStorage?: Record<string, string>;
}) {
  const html = readFileSync('public/corporate-ereturn-interactive-prototype-rev10.html', 'utf8');
  const scriptMatches = Array.from(html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi));
  assert.ok(scriptMatches.length > 0, 'Rev10 HTML must contain script block');
  const scriptBody = scriptMatches[scriptMatches.length - 1][1];
  assert.doesNotThrow(() => new vm.Script(scriptBody, { filename: 'rev10.js' }));

  const storage = createMemoryStorage(options?.initialStorage ?? {});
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
  const tinPart = options?.tin ? `&tin=${encodeURIComponent(options.tin)}` : '';
  const search = `?context=individual&year=${encodeURIComponent(year)}${draftPart}${tinPart}`;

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
    localStorage: storage,
    sessionStorage: storage,
    location: {
      search,
      hash: '#/regular',
      href: `http://localhost/corporate-ereturn-interactive-prototype-rev10.html${search}#/regular`,
      pathname: '/corporate-ereturn-interactive-prototype-rev10.html',
    },
    history: { replaceState: noop, pushState: noop },
    navigator: { clipboard: { writeText: async () => undefined } },
    matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop }),
    addEventListener: noop,
    removeEventListener: noop,
    print: noop,
    document: {
      body: makeEl(),
      documentElement: makeEl(),
      activeElement: null,
      getElementById: () => makeEl(),
      querySelector: () => makeEl(),
      querySelectorAll: () => [],
      createElement: () => makeEl(),
      addEventListener: noop,
      removeEventListener: noop,
    },
  };
  sandbox['window'] = sandbox;
  sandbox['self'] = sandbox;
  sandbox['globalThis'] = sandbox;

  const ctx = vm.createContext(sandbox);
  vm.runInContext(scriptBody, ctx, { filename: 'rev10.js' });
  return {
    storage,
    run<T = unknown>(code: string): T {
      return vm.runInContext(code, ctx) as T;
    },
  };
}

test('statutory audit ledger explicitly separates UNVERIFIED rates/caps from EVIDENCED aggregation rules', () => {
  const byId = new Map(INDIVIDUAL_TAX_STATUTORY_AUDIT.map((item) => [item.id, item]));
  assert.equal(byId.get('taxable-income-slabs')?.status, 'EVIDENCED');
  assert.equal(byId.get('regular-salary-exemptions')?.status, 'UNVERIFIED');
  assert.equal(byId.get('vehicle-noncash-valuation')?.status, 'UNVERIFIED');
  assert.equal(byId.get('investment-rebate-caps')?.status, 'EVIDENCED');
  assert.equal(byId.get('minimum-tax-location')?.status, 'EVIDENCED');
  assert.equal(byId.get('wealth-environmental-surcharge')?.status, 'EVIDENCED');
  assert.equal(byId.get('sro-applicable-tax-rollup')?.status, 'EVIDENCED');
  assert.equal(byId.get('tax-aggregation-order')?.status, 'EVIDENCED');
  assert.equal(byId.get('agri-u41-u56-liability')?.status, 'EVIDENCED');
  assert.equal(byId.get('non-taxable-zero-due')?.status, 'EVIDENCED');
});

test('path classifiers distinguish tax-affecting edits from non-tax metadata and credit edits', () => {
  assert.equal(isTaxAffectingRegularPath('entries.employment.0.taxableIncome'), true);
  assert.equal(isTaxAffectingRegularPath('entries.employment.0.exemptIncome'), true);
  assert.equal(isTaxAffectingRegularPath('assessment.year'), true);
  assert.equal(isTaxAffectingRegularPath('assessment.location'), true);
  assert.equal(isTaxAffectingRegularPath('rebates.0.0.allowableAmount'), true);
  assert.equal(isTaxAffectingRegularPath('donations.0.amount'), true);
  assert.equal(isTaxAffectingRegularPath('lossSetOff.business.setOffCurrentYear'), true);

  assert.equal(isTaxAffectingRegularPath('entries.employment.0.tds'), false);
  assert.equal(isTaxAffectingRegularPath('entries.employment.0.employerName'), false);
  assert.equal(isTaxAffectingRegularPath('assessment.taxpayerName'), false);
  assert.equal(isTaxAffectingRegularPath('payment.method'), false);
  assert.equal(isTaxAffectingRegularPath('payment.advanceTax'), false);
  assert.equal(isTaxAffectingRegularPath('expenditure.family.0.comment'), false);

  assert.equal(isTaxLiabilityPaymentPath('payment.taxRegular'), true);
  assert.equal(isTaxLiabilityPaymentPath('payment.taxSro'), true);
  assert.equal(isTaxLiabilityPaymentPath('payment.investmentRebate'), true);
  assert.equal(isTaxLiabilityPaymentPath('payment.minimumTax'), true);
  assert.equal(isTaxLiabilityPaymentPath('payment.advanceTax'), false);
  assert.equal(isTaxLiabilityPaymentPath('payment.method'), false);
});

test('reproduces and fixes SRO salary 97,000 -> 197,000 staleness and unsubmitted paid-not-submitted invalidation in real Rev10 runtime', () => {
  const rt = loadRev10Runtime({
    year: '2026-2027',
    draftId: 'd-sro-probe',
    tin: '445566778899',
  });

  // Set up valid Individual Regular draft with SRO salary (97,000 taxable / 7,600 exempt -> 104,600 total) and 1,200 entered tax
  rt.run(`
    regularState.assessment.taxpayerName = 'Probe Taxpayer';
    regularState.assessment.tin = '445566778899';
    regularState.assessment.scheme = 'Universal Self Assessment';
    regularState.assessment.period = 'July-June';
    regularState.assessment.from = '2025-07-01';
    regularState.assessment.to = '2026-06-30';
    regularState.assessment.resident = 'Resident';
    regularState.assessment.location = 'Dhaka North City Corporation';
    regularState.assessment.taxable = 'Yes';
    regularState.assessment.exempt = 'No';
    regularState.assessment.donation6 = 'No';
    regularState.assessment.investmentRebateClaim = 'No';
    regularState.assessment.heads = ['employment'];
    regularState.entries.employment = [{
      id: 'emp-sro-1',
      type: 'Salary Subject to Reduced Tax Rate',
      employerName: 'Probe Employer',
      taxableIncome: 97000,
      exemptIncome: 7600,
      tds: 0
    }];
    regularState.payment.taxRegular = 1200;
    saveRegular();
  `);

  const beforeSummary = rt.run<{ income: number; taxableIncome: number; exemptIncome: number }>(`rSummary()`);
  assert.equal(beforeSummary.income, 104600);
  assert.equal(beforeSummary.taxableIncome, 97000);
  assert.equal(beforeSummary.exemptIncome, 7600);

  // Pay locally -> paid-not-submitted for 1,200
  rt.run(`rSimRecordAttempt('success')`);
  const paidRec = rt.run<{
    submissionStatus: string;
    paymentOutcome: string;
    settledAmount: number;
    transactionId: string | null;
  }>(`rSimGetRecord()`);
  assert.equal(paidRec.submissionStatus, 'paid-not-submitted');
  assert.equal(paidRec.paymentOutcome, 'success');
  assert.equal(paidRec.settledAmount, 1200);
  assert.ok(paidRec.transactionId && paidRec.transactionId.startsWith('SIM-PAY-'));

  // Non-tax-affecting edit (employerName) MUST NOT mark stale or invalidate paid-not-submitted
  rt.run(`regularInputChange({ dataset: { rbind: 'entries.employment.0.employerName' }, value: 'Updated Employer', type: 'text', tagName: 'INPUT', closest: () => null })`);
  assert.equal(rt.run<boolean>(`rPaymentTotals().isStale`), false);
  assert.equal(rt.run<string>(`rSimGetRecord().submissionStatus`), 'paid-not-submitted');
  assert.equal(rt.run<number>(`rPaymentTotals().netPayable`), 1200);

  // NOW perform the exact reproduced edit: SRO taxable salary 97,000 -> 197,000 via actual regularInputChange
  rt.run(`regularInputChange({ dataset: { rbind: 'entries.employment.0.taxableIncome' }, value: '197000', type: 'number', tagName: 'INPUT', closest: () => null })`);

  const afterSummary = rt.run<{ income: number; taxableIncome: number; exemptIncome: number }>(`rSummary()`);
  assert.equal(afterSummary.income, 204600);
  assert.equal(afterSummary.taxableIncome, 197000);
  assert.equal(afterSummary.exemptIncome, 7600);

  // CRITICAL ASSERTIONS: tax is now STALE, reported netPayable is UNKNOWN (null, NOT 1200),
  // due state is NOT known, Tax & Payment stage validation FAILS, and unsubmitted payment is INVALIDATED to draft!
  const staleTotals = rt.run<{ isStale: boolean; netPayable: number | null; staleReason: string | null }>(`rPaymentTotals()`);
  assert.equal(staleTotals.isStale, true);
  assert.equal(staleTotals.netPayable, null);
  assert.ok(staleTotals.staleReason && staleTotals.staleReason.includes('Review and confirm your tax liability'));

  const staleDue = rt.run<{ known: boolean; amount: number | null; reason: string }>(`rSimDueState()`);
  assert.equal(staleDue.known, false);
  assert.equal(staleDue.amount, null);

  assert.equal(rt.run<boolean>(`rValidatePayment().valid`), false);

  const invalidatedRec = rt.run<{
    submissionStatus: string;
    paymentOutcome: string;
    priorSettledAmount: number;
    priorTransactionId: string | null;
    settledAmountFingerprint: string | null;
  }>(`rSimGetRecord()`);
  assert.equal(invalidatedRec.submissionStatus, 'draft');
  assert.equal(invalidatedRec.paymentOutcome, 'none');
  assert.equal(invalidatedRec.settledAmountFingerprint, null);
  assert.equal(invalidatedRec.priorSettledAmount, 1200);
  assert.equal(invalidatedRec.priorTransactionId, paidRec.transactionId);

  // Attempting to submit locally while stale MUST be blocked
  rt.run(`rSimCompleteSubmit()`);
  assert.equal(rt.run<string>(`rSimGetRecord().submissionStatus`), 'draft');

  // Reload from localStorage: staleness and draft status persist cleanly across reload!
  const rtReloaded = loadRev10Runtime({
    year: '2026-2027',
    draftId: 'd-sro-probe',
    tin: '445566778899',
    initialStorage: rt.storage.snapshot(),
  });
  assert.equal(rtReloaded.run<boolean>(`rPaymentTotals().isStale`), true);
  assert.equal(rtReloaded.run<number | null>(`rPaymentTotals().netPayable`), null);
  assert.equal(rtReloaded.run<string>(`rSimGetRecord().submissionStatus`), 'draft');
});

test('reassessment reconciliation: unchanged due reuses prior payment without double charge; higher due charges only delta; lower due fabricates no refund', () => {
  // Case 1: Legitimately unchanged due (1,200) -> Confirm reassessment reuses prior 1,200 payment with zero duplicate charge
  const rtSame = loadRev10Runtime({ year: '2026-2027', draftId: 'd-same', tin: '112233445566' });
  rtSame.run(`
    regularState.assessment.taxpayerName = 'Same Due Taxpayer';
    regularState.assessment.tin = '112233445566';
    regularState.assessment.taxable = 'Yes';
    regularState.assessment.exempt = 'No';
    regularState.assessment.donation6 = 'No';
    regularState.assessment.investmentRebateClaim = 'No';
    regularState.assessment.heads = ['employment'];
    regularState.entries.employment = [{ id: 'e1', type: 'Salary Subject to Reduced Tax Rate', employerName: 'Same Due Employer', taxableIncome: 97000, exemptIncome: 7600, tds: 0 }];
    regularState.payment.taxRegular = 1200;
    saveRegular();
    rSimRecordAttempt('success');
    regularInputChange({ dataset: { rbind: 'entries.employment.0.exemptIncome' }, value: '8000', type: 'number', tagName: 'INPUT', closest: () => null });
  `);
  assert.equal(rtSame.run<boolean>(`rPaymentTotals().isStale`), true);
  assert.equal(rtSame.run<string>(`rSimGetRecord().submissionStatus`), 'draft');

  // Confirm unchanged tax figures via r-confirm-tax-basis
  rtSame.run(`regularClick('r-confirm-tax-basis', '')`);
  assert.equal(rtSame.run<boolean>(`rPaymentTotals().isStale`), false);
  assert.equal(rtSame.run<number>(`rPaymentTotals().netPayable`), 1200);
  const reusedRec = rtSame.run<{
    submissionStatus: string;
    settledAmount: number;
    attempts: Array<{ amount: number }>;
    reconciliationNote: string;
  }>(`rSimGetRecord()`);
  assert.equal(reusedRec.submissionStatus, 'paid-not-submitted');
  assert.equal(reusedRec.settledAmount, 1200);
  assert.equal(reusedRec.attempts.length, 1, 'Must NOT charge a second payment when reassessed due matches prior payment');
  assert.match(reusedRec.reconciliationNote, /No duplicate payment required/i);

  // Case 2: Higher reassessed due (1,200 -> 2,400) -> only incremental 1,200 charged
  rtSame.run(`regularInputChange({ dataset: { rbind: 'payment.taxRegular' }, value: '2400', type: 'number', tagName: 'INPUT', closest: () => null })`);
  assert.equal(rtSame.run<boolean>(`rPaymentTotals().isStale`), false);
  assert.equal(rtSame.run<number>(`rPaymentTotals().netPayable`), 2400);
  assert.equal(rtSame.run<string>(`rSimGetRecord().submissionStatus`), 'draft');

  const panelHigher = rtSame.run<string>(`rSimPanelHtml(rValidateAllStages(), rPaymentTotals())`);
  assert.match(panelHigher, /Pay Additional \(1,200\)/i);
  assert.doesNotMatch(panelHigher, /Simulate/i);
  assert.match(panelHigher, /1,200/);

  // Simulate payment failure and cancel on incremental payment -> draft & prior payment stay intact
  rtSame.run(`rSimRecordAttempt('failed')`);
  assert.equal(rtSame.run<number>(`rSimGetRecord().priorSettledAmount`), 1200);
  rtSame.run(`rSimRecordAttempt('cancelled')`);
  assert.equal(rtSame.run<number>(`rSimGetRecord().priorSettledAmount`), 1200);

  // Succeed incremental payment -> charges 1,200 delta, brings total settled to 2,400
  rtSame.run(`rSimRecordAttempt('success')`);
  const afterHigher = rtSame.run<{
    submissionStatus: string;
    settledAmount: number;
    amountDue: number;
    attempts: Array<{ amount: number; outcome: string }>;
  }>(`rSimGetRecord()`);
  assert.equal(afterHigher.submissionStatus, 'paid-not-submitted');
  assert.equal(afterHigher.settledAmount, 2400);
  assert.equal(afterHigher.amountDue, 2400);
  const lastSuccess = afterHigher.attempts[afterHigher.attempts.length - 1];
  assert.equal(lastSuccess.outcome, 'success');
  assert.equal(lastSuccess.amount, 1200, 'Must charge only the 1,200 incremental delta, never double-charging 2,400');

  // Case 3: Lower reassessed due (2,400 -> 1,500) -> covered by prior 2,400 payment with explicit non-fabricated-refund notice
  rtSame.run(`regularInputChange({ dataset: { rbind: 'payment.taxRegular' }, value: '1500', type: 'number', tagName: 'INPUT', closest: () => null })`);
  const afterLower = rtSame.run<{
    submissionStatus: string;
    settledAmount: number;
    amountDue: number;
    reconciliationNote: string;
  }>(`rSimGetRecord()`);
  assert.equal(afterLower.submissionStatus, 'paid-not-submitted');
  assert.equal(afterLower.amountDue, 1500);
  assert.equal(afterLower.settledAmount, 2400);
  assert.match(afterLower.reconciliationNote, /No additional payment is due/i);

  // Local submission succeeds and permanently freezes original
  rtSame.run(`rSimCompleteSubmit()`);
  const submitted = rtSame.run<{ submissionStatus: string; submissionRef: string; settledAmount: number }>(`rSimGetRecord()`);
  assert.equal(submitted.submissionStatus, 'submitted');
  assert.ok(submitted.submissionRef.startsWith('SIM-SUB-'));

  // Post-submit edits MUST NEVER downgrade or alter submitted original!
  rtSame.run(`regularInputChange({ dataset: { rbind: 'entries.employment.0.taxableIncome' }, value: '500000', type: 'number', tagName: 'INPUT', closest: () => null })`);
  const afterPostSubmitEdit = rtSame.run<{ submissionStatus: string; submissionRef: string; settledAmount: number }>(`rSimGetRecord()`);
  assert.equal(afterPostSubmitEdit.submissionStatus, 'submitted');
  assert.equal(afterPostSubmitEdit.submissionRef, submitted.submissionRef);
  assert.equal(afterPostSubmitEdit.settledAmount, 2400);
});

test('SRO applicableTax rollup auto-derives Tax on SRO income without double-counting and flags manual mismatch', () => {
  const ctx: Record<string, unknown> = {
    assessment: {
      year: '2026-2027',
      taxable: 'Yes',
      exempt: 'No',
      heads: ['employment', 'business'],
    },
    entries: {
      employment: [
        {
          type: 'Salary Subject to Reduced Tax Rate',
          taxableIncome: 97000,
          exemptIncome: 7600,
          applicableTax: 4850,
          tds: 1000,
        },
      ],
      business: [
        {
          businessCategory: 'Income Subject to Reduced Tax Rate',
          taxableIncome: 50000,
          exemptIncome: 5000,
          applicableTax: 2500,
          tds: 500,
        },
      ],
    },
    payment: {
      taxRegular: '',
      tax163: '',
      taxSro: '',
    },
  };

  const rollup = computeActiveSroTaxRollup(ctx);
  assert.equal(rollup.sroEntryCount, 2);
  assert.equal(rollup.hasDerivedSroTax, true);
  assert.equal(rollup.derivedSroTax, 7350);

  // When payment.taxSro is blank, derivedSroTax (7,350) flows into grossTaxBeforeRebate and netPayable (7,350 - 1,500 TDS = 5,850)
  const autoSum = extractRev10TaxPaymentSummary('individual|2026-2027|d-sro', ctx);
  assert.equal(autoSum.grossTaxBeforeRebate, 7350);
  assert.equal(autoSum.sourceTaxCredit, 1500);
  assert.equal(autoSum.netPayable, 5850);
  assert.equal(autoSum.hasSroTaxMismatch, false);

  // When manual taxSro disagrees with active SRO applicableTax, manual overrides but mismatch is flagged
  const mismatchCtx = {
    ...ctx,
    payment: { taxRegular: '', tax163: '', taxSro: 5000 },
  };
  const misSum = extractRev10TaxPaymentSummary('individual|2026-2027|d-sro', mismatchCtx);
  assert.equal(misSum.grossTaxBeforeRebate, 5000);
  assert.equal(misSum.hasSroTaxMismatch, true);
  assert.ok(misSum.sroTaxMismatchMessage && misSum.sroTaxMismatchMessage.includes('7,350'));

  // Syncing in Rev10 runtime via r-sync-sro-tax aligns payment.taxSro cleanly
  const rt = loadRev10Runtime({ year: '2026-2027', draftId: 'd-sro-sync', tin: '667788990011' });
  rt.run(`
    regularState.assessment.heads = ['employment'];
    regularState.entries.employment = [{ type: 'Salary Subject to Reduced Tax Rate', taxableIncome: 97000, exemptIncome: 7600, applicableTax: 4850, tds: 1000 }];
    regularState.payment.taxSro = 2000;
    saveRegular();
  `);
  assert.equal(rt.run<boolean>(`rPaymentTotals().hasSroTaxMismatch`), true);
  rt.run(`regularClick('r-sync-sro-tax', '')`);
  assert.equal(rt.run<number>(`regularState.payment.taxSro`), 4850);
  assert.equal(rt.run<boolean>(`rPaymentTotals().hasSroTaxMismatch`), false);
  assert.equal(rt.run<number>(`rPaymentTotals().netPayable`), 3850);
});

test('taxable=No produces valid zero-due while taxable=Yes with blank tax or vehicle benefit stays unknown (never false 0)', () => {
  const nonTaxableCtx: Record<string, unknown> = {
    assessment: { year: '2026-2027', taxable: 'No', exempt: 'Yes', heads: ['employment'] },
    entries: { exempt: [{ type: 'Exemption by SRO', amount: 150000 }] },
    payment: {},
  };
  const nilSummary = extractRev10TaxPaymentSummary('individual|2026-2027|d-nil', nonTaxableCtx);
  assert.equal(nilSummary.isNonTaxableZero, true);
  assert.equal(nilSummary.hasUnknownTaxLiability, false);
  assert.equal(nilSummary.netPayable, 0);

  const blankTaxableCtx: Record<string, unknown> = {
    assessment: { year: '2026-2027', taxable: 'Yes', exempt: 'No', heads: ['employment'] },
    entries: { employment: [{ type: 'Private Sector', basicSalary: 500000 }] },
    payment: {},
  };
  const unknownSummary = extractRev10TaxPaymentSummary('individual|2026-2027|d-unk', blankTaxableCtx);
  assert.equal(unknownSummary.hasUnknownTaxLiability, true);
  assert.equal(unknownSummary.netPayable, null);

  const vehicleCtx: Record<string, unknown> = {
    assessment: { year: '2026-2027', taxable: 'Yes', exempt: 'No', heads: ['employment'] },
    entries: { employment: [{ type: 'Private Sector', basicSalary: 500000, nonCashVehicle: true }] },
    payment: { taxRegular: 12000 },
  };
  const vehSummary = extractRev10TaxPaymentSummary('individual|2026-2027|d-veh', vehicleCtx);
  assert.equal(vehSummary.hasUnknownVehicleValuation, true);
  assert.equal(vehSummary.hasUnknownTaxLiability, true);
  assert.equal(vehSummary.netPayable, null);
});

test('TDS credit change updates net payable deterministically without false tax-basis staleness', () => {
  const rt = loadRev10Runtime({ year: '2026-2027', draftId: 'd-tds', tin: '334455667788' });
  rt.run(`
    regularState.assessment.taxpayerName = 'TDS Taxpayer';
    regularState.assessment.tin = '334455667788';
    regularState.assessment.taxable = 'Yes';
    regularState.assessment.exempt = 'No';
    regularState.assessment.donation6 = 'No';
    regularState.assessment.investmentRebateClaim = 'No';
    regularState.assessment.heads = ['employment'];
    regularState.entries.employment = [{ id: 'e1', type: 'Private Sector', employerName: 'TDS Employer', basicSalary: 400000, tds: 500 }];
    regularState.payment.taxRegular = 2500;
    saveRegular();
    rSimRecordAttempt('success');
  `);
  assert.equal(rt.run<number>(`rPaymentTotals().netPayable`), 2000);
  assert.equal(rt.run<string>(`rSimGetRecord().submissionStatus`), 'paid-not-submitted');

  // Edit TDS from 500 -> 1000: basis is NOT stale, net payable drops 2000 -> 1500 cleanly
  rt.run(`regularInputChange({ dataset: { rbind: 'entries.employment.0.tds' }, value: '1000', type: 'number', tagName: 'INPUT', closest: () => null })`);
  assert.equal(rt.run<boolean>(`rPaymentTotals().isStale`), false);
  assert.equal(rt.run<number>(`rPaymentTotals().netPayable`), 1500);
  assert.equal(rt.run<number>(`rSimGetRecord().priorSettledAmount`), 2000);
  assert.match(rt.run<string>(`rSimGetRecord().reconciliationNote`), /No additional payment is due/i);
});

test('linked revised return (rvr-*): editing income without updating tax marks revision stale and invalidates unsubmitted revision settlement', () => {
  const storage = createMemoryStorage();
  const tin = '778899001122';
  const ay = '2026-2027';
  const origReturnId = 'd-orig-1';

  const origSnapshot: Record<string, unknown> = {
    assessment: {
      year: ay,
      taxpayerName: 'Revision Taxpayer',
      tin,
      resident: 'Resident',
      taxable: 'Yes',
      exempt: 'No',
      heads: ['employment'],
    },
    entries: {
      employment: [
        {
          id: 'emp-1',
          type: 'Salary Subject to Reduced Tax Rate',
          taxableIncome: 97000,
          exemptIncome: 7600,
          tds: 0,
        },
      ],
    },
    payment: {
      taxRegular: 1200,
      method: 'Internet Banking',
    },
  };

  // Seed submitted original with immutable snapshot
  const payOrig = recordSimulatedPaymentAttempt(
    storage,
    {
      context: 'individual-regular',
      entityId: tin,
      entityName: 'Revision Taxpayer',
      assessmentYear: ay,
      returnId: origReturnId,
      amountDue: 1200,
      method: 'Internet Banking',
    },
    'success',
  );
  assert.equal(payOrig.ok, true);
  const subOrig = completeSimulatedSubmission(
    storage,
    'individual-regular',
    tin,
    ay,
    origReturnId,
    1200,
    origSnapshot,
  );
  assert.equal(subOrig.ok, true);
  if (!subOrig.ok) return;

  // Create linked full revision draft from immutable original (stamps taxBasisFingerprint & taxValuesFingerprint)
  const created = createLinkedRevisionDraftFromSubmittedOriginal(storage, subOrig.record);
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const draft = created.draft;
  assert.ok(draft.revisionContextKey);

  // Settle revised return initially (0 additional due) -> paid-not-submitted
  const payRev = recordSimulatedPaymentAttempt(
    storage,
    {
      context: 'individual-revised',
      entityId: tin,
      entityName: 'Revision Taxpayer',
      assessmentYear: ay,
      returnId: draft.key,
      amountDue: 0,
      method: 'Internet Banking',
    },
    'no-payment-due',
  );
  assert.equal(payRev.ok, true);

  // Mutate SRO taxable salary inside rvr-* copy WITHOUT updating payment.taxRegular
  const regRaw = JSON.parse(storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY)!) as {
    version: number;
    contexts: Record<string, Record<string, unknown>>;
  };
  const revCtx = regRaw.contexts[draft.revisionContextKey!];
  ((revCtx['entries'] as Record<string, Array<Record<string, unknown>>>)['employment'][0])['taxableIncome'] = 197000;
  storage.setItem(INDIVIDUAL_REGULAR_STORAGE_KEY, JSON.stringify(regRaw));

  const readBack = readLinkedRevisionCopyContext(storage, draft.revisionContextKey!);
  assert.ok(readBack);
  const revTaxSummary = extractRev10TaxPaymentSummary(draft.revisionContextKey!, readBack);
  assert.equal(revTaxSummary.isTaxComputationStale, true);
  assert.equal(revTaxSummary.hasUnknownTaxLiability, true);
  assert.equal(revTaxSummary.netPayable, null);

  // Invalidate unsubmitted revision settlement when liability becomes null (stale)
  const invRes = invalidateStaleSettlement(
    storage,
    'individual-revised',
    tin,
    ay,
    draft.key,
    null,
  );
  assert.equal(invRes.ok, true);
  if (!invRes.ok) return;
  assert.equal(invRes.record.submissionStatus, 'draft');
  assert.equal(invRes.record.paymentOutcome, 'none');
  const storeAfterInv = readSimulatedPaymentStore(storage);
  assert.equal(storeAfterInv.ok, true);
  if (!storeAfterInv.ok) return;
  const revKey = makeSimulatedPaymentKey('individual-revised', tin, ay, draft.key);
  assert.equal(storeAfterInv.store.records[revKey]?.submissionStatus, 'draft');
  assert.equal(storeAfterInv.store.records[revKey]?.paymentOutcome, 'none');

  // Original submitted record remains 100% untouched & immutable!
  const origRecAfter = storeAfterInv.store.records[subOrig.record.key];
  assert.equal(origRecAfter?.submissionStatus, 'submitted');
  assert.equal(origRecAfter?.settledAmount, 1200);
  const origSnapEmp = ((origRecAfter?.immutableOriginalSnapshot as Record<string, unknown>)['entries'] as Record<
    string,
    Array<Record<string, unknown>>
  >)['employment'][0];
  assert.equal(origSnapEmp['taxableIncome'], 97000);

  // Updating taxRegular in rvr-* to 2,200 clears staleness and establishes netPayable = 2,200 (additional due = 1,000)
  (revCtx['payment'] as Record<string, unknown>)['taxRegular'] = 2200;
  storage.setItem(INDIVIDUAL_REGULAR_STORAGE_KEY, JSON.stringify(regRaw));
  const reassessed = extractRev10TaxPaymentSummary(draft.revisionContextKey!, revCtx);
  assert.equal(reassessed.isTaxComputationStale, false);
  assert.equal(reassessed.netPayable, 2200);

  // Direct pure helper check on reconcileWorkingDraftSettlement
  assert.equal(reconcileWorkingDraftSettlement(1200, null).status, 'reassessment-required');
  assert.equal(reconcileWorkingDraftSettlement(1200, 1200).status, 'unchanged-reusable');
  assert.equal(reconcileWorkingDraftSettlement(1200, 1200).additionalDue, 0);
  assert.equal(reconcileWorkingDraftSettlement(1200, 2200).status, 'additional-due');
  assert.equal(reconcileWorkingDraftSettlement(1200, 2200).additionalDue, 1000);
  assert.equal(reconcileWorkingDraftSettlement(1200, 800).status, 'overpaid-no-fake-refund');
  assert.equal(reconcileWorkingDraftSettlement(1200, 800).additionalDue, 0);
});

test('two same-year submitted originals stay completely isolated in simulated payment store', () => {
  const storage = createMemoryStorage();
  const tin = '889900112233';
  const ay = '2026-2027';

  for (const [returnId, due] of [
    ['d-orig-a', 1500],
    ['d-orig-b', 3000],
  ] as const) {
    const p = recordSimulatedPaymentAttempt(
      storage,
      {
        context: 'individual-regular',
        entityId: tin,
        entityName: 'Dual Orig Taxpayer',
        assessmentYear: ay,
        returnId,
        amountDue: due,
        method: 'Card',
      },
      'success',
    );
    assert.equal(p.ok, true);
    const s = completeSimulatedSubmission(
      storage,
      'individual-regular',
      tin,
      ay,
      returnId,
      due,
      { assessment: { year: ay, tin, taxpayerName: 'Dual Orig Taxpayer' }, payment: { taxRegular: due } },
    );
    assert.equal(s.ok, true);
  }

  // Attempting to invalidate either submitted original with null or changed amount MUST leave both intact
  const invA = invalidateStaleSettlement(storage, 'individual-regular', tin, ay, 'd-orig-a', null);
  const invB = invalidateStaleSettlement(storage, 'individual-regular', tin, ay, 'd-orig-b', 9999);
  assert.equal(invA.ok, true);
  assert.equal(invB.ok, true);
  if (invA.ok) assert.equal(invA.record.submissionStatus, 'submitted');
  if (invB.ok) assert.equal(invB.record.submissionStatus, 'submitted');

  const loaded = readSimulatedPaymentStore(storage);
  assert.equal(loaded.ok, true);
  if (!loaded.ok) return;
  const kA = makeSimulatedPaymentKey('individual-regular', tin, ay, 'd-orig-a');
  const kB = makeSimulatedPaymentKey('individual-regular', tin, ay, 'd-orig-b');
  assert.equal(loaded.store.records[kA]?.settledAmount, 1500);
  assert.equal(loaded.store.records[kB]?.settledAmount, 3000);
  assert.equal(loaded.store.records[kA]?.submissionStatus, 'submitted');
  assert.equal(loaded.store.records[kB]?.submissionStatus, 'submitted');
  assert.ok(SIMULATED_PAYMENT_STORAGE_KEY);
});

test('computeTaxBasisFingerprint and computeTaxValuesFingerprint remain stable and deterministic across reloads', () => {
  const ctxA: Record<string, unknown> = {
    assessment: { year: '2026-2027', taxable: 'Yes', exempt: 'No', resident: 'Resident', heads: ['employment'] },
    entries: { employment: [{ type: 'Private Sector', basicSalary: 300000, employerName: 'Alpha', tds: 500 }] },
    payment: { taxRegular: 5000 },
  };
  const ctxB: Record<string, unknown> = {
    assessment: { year: '2026-2027', taxable: 'Yes', exempt: 'No', resident: 'Resident', heads: ['employment'] },
    entries: { employment: [{ type: 'Private Sector', basicSalary: 300000, employerName: 'Beta', tds: 1500 }] },
    payment: { taxRegular: 5000 },
  };
  assert.equal(computeTaxBasisFingerprint(ctxA), computeTaxBasisFingerprint(ctxB));
  assert.equal(computeTaxValuesFingerprint(ctxA), computeTaxValuesFingerprint(ctxB));

  const stamped = {
    ...ctxA,
    payment: {
      ...(ctxA['payment'] as Record<string, unknown>),
      taxBasisFingerprint: computeTaxBasisFingerprint(ctxA),
      taxValuesFingerprint: computeTaxValuesFingerprint(ctxA),
    },
  };
  assert.equal(evaluateTaxBasisStaleness(stamped).isStale, false);

  const mutatedYear = {
    ...stamped,
    assessment: { ...(stamped['assessment'] as Record<string, unknown>), year: '2025-2026' },
  };
  assert.equal(evaluateTaxBasisStaleness(mutatedYear).isStale, true);
});
