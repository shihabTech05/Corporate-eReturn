import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import {
  computeTaxBasisFingerprint,
  computeTaxValuesFingerprint,
} from './individual-tax-calculation.rules';

/**
 * Loads pure Individual Regular eReturn functions directly from the live Rev10 file
 * into an isolated VM context so tests exercise the actual shipped runtime code with zero drift.
 */
function loadRev10IndividualRuntime(options?: {
  year?: string;
  draftId?: string;
  initialStorage?: Record<string, string>;
}) {
  const html = readFileSync('public/corporate-ereturn-interactive-prototype-rev10.html', 'utf8');
  const scriptMatches = Array.from(html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi));
  assert.ok(scriptMatches.length > 0, 'Rev10 HTML must contain script block');
  const scriptBody = scriptMatches[scriptMatches.length - 1][1];

  // Validate syntax of the entire shipped Rev10 script first
  assert.doesNotThrow(() => new vm.Script(scriptBody, { filename: 'rev10.js' }));

  // Minimal DOM + Storage sandbox sufficient to boot Rev10 in individual mode without real browser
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

  const docListeners: Record<string, Array<(e: unknown) => void>> = {};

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
      addEventListener: (type: string, fn: (e: unknown) => void) => {
        if (!docListeners[type]) docListeners[type] = [];
        docListeners[type].push(fn);
      },
      removeEventListener: noop,
    },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  const ctx = vm.createContext(sandbox);
  vm.runInContext(scriptBody, ctx, { filename: 'rev10.js' });

  return {
    ctx,
    mem,
    run: <T = unknown>(code: string): T => vm.runInContext(code, ctx) as T,
    emitDocEvent: (type: string, ev: unknown) => {
      for (const fn of docListeners[type] ?? []) fn(ev);
    },
  };
}

test('Issue A: rInspectPriorDrafts enforces verified same-taxpayer linkage and never leaks unlinked legacy drafts', () => {
  const seed = JSON.stringify({
    version: 2,
    contexts: {
      'padma|2025-2026': {
        assessment: { year: '2025-2026' },
        assets: { cash: [{ cashInHand: 9000000 }] },
      },
      'individual|2025-2026|p-match-new': {
        updatedAt: '2026-11-10T10:00:00.000Z',
        assessment: { year: '2025-2026', taxpayerName: 'Matched User', tin: '111122223333' },
        assets: { cash: [{ cashInHand: 500000 }] },
      },
      'individual|2024-2025|p-match-old': {
        updatedAt: '2025-11-10T10:00:00.000Z',
        assessment: { year: '2024-2025', taxpayerName: 'Matched User', tin: '111122223333' },
        assets: { cash: [{ cashInHand: 300000 }] },
      },
      'individual|2025-2026|p-other-tin': {
        updatedAt: '2026-12-01T10:00:00.000Z',
        assessment: { year: '2025-2026', taxpayerName: 'Other Taxpayer', tin: '999988887777' },
        assets: { cash: [{ cashInHand: 700000 }] },
      },
      'individual|2025-2026|p-blank-tin': {
        updatedAt: '2026-12-02T10:00:00.000Z',
        assessment: { year: '2025-2026', taxpayerName: 'Matched User', tin: '' },
        assets: { cash: [{ cashInHand: 200000 }] },
      },
      'individual|2026-2027|p-same-year': {
        updatedAt: '2026-12-03T10:00:00.000Z',
        assessment: { year: '2026-2027', taxpayerName: 'Matched User', tin: '111122223333' },
        assets: { cash: [{ cashInHand: 100000 }] },
      },
    },
  });

  const rt = loadRev10IndividualRuntime({
    year: '2026-2027',
    draftId: 'd-target',
    initialStorage: { 'corporate-ereturn-regular-v2': seed },
  });

  // 1. Valid target TIN matches ONLY identical 12-digit TIN prior drafts, rejects mismatched TIN, hides unlinked blank-TIN draft (even with coinciding name)
  rt.run(`regularState.assessment.taxpayerName = 'Matched User'; regularState.assessment.tin = '111122223333';`);
  const matchedCheck = rt.run<{
    curTinValid: boolean;
    matchedKeys: string[];
    legacyLen: number;
    unlinkedLegacyCount: number;
    rejectedMismatchCount: number;
    eligibleKey: string | null;
  }>(`(() => {
    const r = rInspectPriorDrafts();
    return {
      curTinValid: r.curTinValid,
      matchedKeys: r.matched.map(x => x.key),
      legacyLen: r.legacyCandidates.length,
      unlinkedLegacyCount: r.unlinkedLegacyCount,
      rejectedMismatchCount: r.rejectedMismatchCount,
      eligibleKey: rFindEligiblePriorDraft()?.key ?? null,
    };
  })()`);

  assert.equal(matchedCheck.curTinValid, true);
  assert.deepEqual(Array.from(matchedCheck.matchedKeys), [
    'individual|2025-2026|p-match-new',
    'individual|2024-2025|p-match-old',
  ]);
  assert.equal(matchedCheck.legacyLen, 0);
  assert.equal(matchedCheck.unlinkedLegacyCount, 1);
  assert.equal(matchedCheck.rejectedMismatchCount, 1);
  assert.equal(matchedCheck.eligibleKey, 'individual|2025-2026|p-match-new');

  // 2. Blank target TIN must NOT match OR expose ANY draft in legacyCandidates (even with coinciding name)
  rt.run(`regularState.assessment.tin = '';`);
  const blankTarget = rt.run<{
    curTinValid: boolean;
    matchedLen: number;
    legacyLen: number;
    unlinkedLegacyCount: number;
    eligible: unknown;
    assetsHtml: string;
  }>(`(() => {
    const r = rInspectPriorDrafts();
    return {
      curTinValid: r.curTinValid,
      matchedLen: r.matched.length,
      legacyLen: r.legacyCandidates.length,
      unlinkedLegacyCount: r.unlinkedLegacyCount,
      eligible: rFindEligiblePriorDraft(),
      assetsHtml: rAssetsPage(),
    };
  })()`);

  assert.equal(blankTarget.curTinValid, false);
  assert.equal(blankTarget.matchedLen, 0);
  assert.equal(blankTarget.legacyLen, 0);
  assert.equal(blankTarget.unlinkedLegacyCount, 4);
  assert.equal(blankTarget.eligible, null);
  assert.equal(/Other Taxpayer|999988887777|700,000|r-assets-import-legacy/.test(blankTarget.assetsHtml), false);

  // 3. Invalid short TIN (<12 digits) must NOT match or leak
  rt.run(`regularState.assessment.tin = '12345';`);
  const shortTin = rt.run<{ curTinValid: boolean; matchedLen: number; legacyLen: number }>(
    `(() => { const r = rInspectPriorDrafts(); return { curTinValid: r.curTinValid, matchedLen: r.matched.length, legacyLen: r.legacyCandidates.length }; })()`
  );
  assert.equal(shortTin.curTinValid, false);
  assert.equal(shortTin.matchedLen, 0);
  assert.equal(shortTin.legacyLen, 0);
});

test('Issue B: rLossSetOffRows and rValidateIncome block set-off exceeding available loss and negative values', () => {
  const rt = loadRev10IndividualRuntime({ year: '2026-2027', draftId: 'd-loss' });

  // Zero current loss + zero brought-forward + setOff = 100 -> must flag excessSetOff = 100 & fail validation
  rt.run(`
    regularState.assessment.heads = ['business'];
    regularState.entries.business = [];
    regularState.lossSetOff.business = { broughtForward: 0, setOffCurrentYear: 100 };
  `);

  const invalidRes = rt.run<{
    availableLoss: number;
    setOff: number;
    excessSetOff: number;
    invalidSetOff: boolean;
    carried: number;
    stageValid: boolean;
    issues: string[];
  }>(`(() => {
    const row = rLossSetOffRows().find(r => r.key === 'business');
    const v = rValidateIncome();
    return {
      availableLoss: row.availableLoss,
      setOff: row.setOff,
      excessSetOff: row.excessSetOff,
      invalidSetOff: row.invalidSetOff,
      carried: row.carried,
      stageValid: v.valid,
      issues: v.issues,
    };
  })()`);

  assert.equal(invalidRes.availableLoss, 0);
  assert.equal(invalidRes.setOff, 100);
  assert.equal(invalidRes.excessSetOff, 100);
  assert.equal(invalidRes.invalidSetOff, true);
  assert.equal(invalidRes.carried, 0);
  assert.equal(invalidRes.stageValid, false);
  assert.ok(invalidRes.issues.some((i) => /cannot exceed available loss/i.test(i)));

  // Valid case: current loss -150,000 + BF 50,000 -> available 200,000; setOff 40,000 -> carried 160,000
  rt.run(`
    regularState.entries.business = [{ turnover: 200000, costOfGoodsSold: 350000 }];
    regularState.lossSetOff.business = { broughtForward: 50000, setOffCurrentYear: 40000 };
  `);

  const validRes = rt.run<{
    net: number;
    currentLoss: number;
    availableLoss: number;
    excessSetOff: number;
    invalidSetOff: boolean;
    carried: number;
    stageValid: boolean;
  }>(`(() => {
    const row = rLossSetOffRows().find(r => r.key === 'business');
    const v = rValidateIncome();
    return {
      net: row.net,
      currentLoss: row.currentLoss,
      availableLoss: row.availableLoss,
      excessSetOff: row.excessSetOff,
      invalidSetOff: row.invalidSetOff,
      carried: row.carried,
      stageValid: v.valid,
    };
  })()`);

  assert.equal(validRes.net, -150000);
  assert.equal(validRes.currentLoss, 150000);
  assert.equal(validRes.availableLoss, 200000);
  assert.equal(validRes.excessSetOff, 0);
  assert.equal(validRes.invalidSetOff, false);
  assert.equal(validRes.carried, 160000);
  assert.equal(validRes.stageValid, true);
});

test('Issue C: rWealthSummary distinguishes missing previousNetWealth from explicit zero', () => {
  const rt = loadRev10IndividualRuntime({ year: '2026-2027', draftId: 'd-wealth' });

  rt.run(`
    regularState.assessment.heads = ['employment'];
    regularState.entries.employment = [{ basicSalary: 600000 }];
    regularState.expenditure = { essentials: { 0: { amount: 250000 } } };
    regularState.assets = {
      cash: [{ cashInHand: 400000 }],
      outsideBusinessLiabilities: [{ liabilityAmount: 50000 }],
    };
    regularState.previousNetWealth = '';
  `);

  const missing = rt.run<{
    isComplete: boolean;
    reconciliationStatus: string;
    hasPreviousNetWealth: boolean;
    accretion: number | null;
    totalOutflow: number | null;
    reconciliationDiff: number | null;
    netWealth: number;
  }>(`(() => {
    const w = rWealthSummary();
    return {
      isComplete: w.isComplete,
      reconciliationStatus: w.reconciliationStatus,
      hasPreviousNetWealth: w.hasPreviousNetWealth,
      accretion: w.accretion,
      totalOutflow: w.totalOutflow,
      reconciliationDiff: w.reconciliationDiff,
      netWealth: w.netWealth,
    };
  })()`);

  assert.equal(missing.netWealth, 350000);
  assert.equal(missing.isComplete, false);
  assert.equal(missing.reconciliationStatus, 'incomplete');
  assert.equal(missing.hasPreviousNetWealth, false);
  assert.equal(missing.accretion, null);
  assert.equal(missing.totalOutflow, null);
  assert.equal(missing.reconciliationDiff, null);

  // Explicit non-numeric garbage also stays incomplete
  rt.run(`regularState.previousNetWealth = 'abc';`);
  assert.equal(rt.run<boolean>(`rWealthSummary().isComplete`), false);

  // Explicit 0 MUST complete reconciliation normally
  rt.run(`regularState.previousNetWealth = 0;`);
  const explicitZero = rt.run<{
    isComplete: boolean;
    prevNet: number | null;
    accretion: number | null;
    totalOutflow: number | null;
    totalFund: number;
    reconciliationDiff: number | null;
  }>(`(() => {
    const w = rWealthSummary();
    return {
      isComplete: w.isComplete,
      prevNet: w.prevNet,
      accretion: w.accretion,
      totalOutflow: w.totalOutflow,
      totalFund: w.totalFund,
      reconciliationDiff: w.reconciliationDiff,
    };
  })()`);

  assert.equal(explicitZero.isComplete, true);
  assert.equal(explicitZero.prevNet, 0);
  assert.equal(explicitZero.accretion, 350000);
  assert.equal(explicitZero.totalOutflow, 600000); // 350k + 250k
  assert.equal(explicitZero.totalFund, 600000);
  assert.equal(explicitZero.reconciliationDiff, 0);

  // Explicit string '0' also treated as complete
  rt.run(`regularState.previousNetWealth = '0';`);
  assert.equal(rt.run<boolean>(`rWealthSummary().isComplete`), true);
});

test('Issue D: motorVehicle schema matches orig p.246 numeric capacity + unit (CC/KW) and migrates legacy losslessly', () => {
  const rt = loadRev10IndividualRuntime({ year: '2026-2027', draftId: 'd-mv' });

  // Single numeric capacity strings convert cleanly
  const m1 = rt.run<Record<string, unknown>>(
    `migrateLegacyMotorVehicleRow({ engineCapacity: '250 CC', brandModel: 'Honda', assetValue: 180000 })`
  );
  assert.equal(m1.engineCapacityValue, 250);
  assert.equal(m1.engineCapacityUnit, 'CC');
  assert.equal(m1.legacyEngineCapacity, '250 CC');
  assert.equal(m1.brandModel, 'Honda');

  const m2 = rt.run<Record<string, unknown>>(
    `migrateLegacyMotorVehicleRow({ engineCapacity: '100 kw', description: 'EV' })`
  );
  assert.equal(m2.engineCapacityValue, 100);
  assert.equal(m2.engineCapacityUnit, 'KW');
  assert.equal(m2.legacyEngineCapacity, '100 kw');
  assert.equal(m2.description, 'EV');

  // Legacy range strings MUST NOT fabricate a single numeric capacity
  const m3 = rt.run<Record<string, unknown>>(
    `migrateLegacyMotorVehicleRow({ engineCapacity: '1500 CC to 2000 CC', assetValue: 2500000 })`
  );
  assert.equal(m3.engineCapacityValue, undefined);
  assert.equal(m3.engineCapacityUnit, 'CC');
  assert.equal(m3.legacyEngineCapacity, '1500 CC to 2000 CC');

  // Unit validation enforced when numeric engineCapacityValue is entered
  rt.run(`
    regularState.assets.motorVehicle = [
      { registrationNumber: 'DHK-1234', vehicleType: 'Car, Microbus, Zeep', acquisitionType: 'Purchase', engineCapacityValue: 1500, engineCapacityUnit: '', assetValue: 2000000 }
    ];
  `);
  const missingUnit = rt.run<{ valid: boolean; issues: string[] }>(`rValidateAssets()`);
  assert.equal(missingUnit.valid, false);
  assert.ok(missingUnit.issues.some((i) => /CC or KW/i.test(i)));

  rt.run(`regularState.assets.motorVehicle[0].engineCapacityUnit = 'CC';`);
  assert.equal(rt.run<boolean>(`rValidateAssets().valid`), true);
});

test('Issue E: U/S 138 & U/S 130 preserved, 13 Capital Gains categories, foreign tax not domestic TDS, u/s 41(6) liability only, saveRegular corruption guard', () => {
  const rt = loadRev10IndividualRuntime({ year: '2026-2027', draftId: 'd-parity' });

  // Both U/S 138 (PDF p.92 / orig p.91) and preserved legacy U/S 130 exist
  const bizTds = rt.run<string[]>(`regularBusinessTds`);
  assert.equal(bizTds.includes('Commercial Motor Vehicle (TDS U/S 138)'), true);
  assert.equal(bizTds.includes('Commercial Motor Vehicle U/S 130'), true);

  // 13 Capital Gains categories present
  assert.equal(rt.run<number>(`regularTypeOptions.capitalGain.length`), 13);

  // Foreign tax paid is NOT auto-credited as domestic TDS
  const foreignTds = rt.run<number>(
    `rEntryCreditableTds('foreign', { grossForeignIncome: 500000, foreignTaxPaid: 50000 })`
  );
  assert.equal(foreignTds, 0);

  // Special Agricultural Income u/s 41(6) is a liability (152), NOT a source-tax credit (0)
  rt.run(`
    regularState.assessment.heads = ['agriculture'];
    regularState.entries.agriculture = [
      { type: 'Special Agricultural Income', specialType: 'Failure of deduction, collection or Payment of Source Tax [U/S 41(6)]', tdsApplicableAmount: 101 }
    ];
  `);
  assert.equal(
    rt.run<number>(`rEntryCreditableTds('agriculture', regularState.entries.agriculture[0])`),
    0
  );
  assert.equal(rt.run<number>(`rAgriU41LiabilityTotal()`), 152);

  // Mixed-use rent computes residential + commercial accurately
  const mixedRent = rt.run<number>(
    `rRentMixedNetTotal({
      residentialAnnualRent: 240000, residentialRentReceived: 200000, residentialChargePaidByTenant: 12000, residentialVacancyAllowance: 20000,
      commercialAnnualRent: 300000, commercialRentReceived: 360000, commercialChargePaidByTenant: 24000, commercialVacancyAllowance: 0
    })`
  );
  assert.equal(mixedRent, 232000 + 384000);

  // saveRegular() refuses to overwrite corrupted JSON in corporate-ereturn-regular-v2
  rt.mem.set('corporate-ereturn-regular-v2', '{corrupted-json');
  assert.equal(rt.run<boolean>(`saveRegular()`), false);
  assert.equal(rt.mem.get('corporate-ereturn-regular-v2'), '{corrupted-json');

  // rDeleteCurrentContextScoped() removes only current individual draft
  rt.mem.set(
    'corporate-ereturn-regular-v2',
    JSON.stringify({
      version: 2,
      contexts: {
        'individual|2026-2027|d-parity': { assessment: { year: '2026-2027' }, entries: {} },
        'individual|2026-2027|d-keep': { assessment: { year: '2026-2027' }, entries: {} },
        'padma|2026-2027': { assessment: { year: '2026-2027' }, entries: {} },
      },
    })
  );
  const delRes = rt.run<{ ok: boolean }>(`rDeleteCurrentContextScoped()`);
  assert.equal(delRes.ok, true);
  const after = JSON.parse(rt.mem.get('corporate-ereturn-regular-v2') ?? '{}');
  assert.equal('individual|2026-2027|d-parity' in after.contexts, false);
  assert.equal('individual|2026-2027|d-keep' in after.contexts, true);
  assert.equal('padma|2026-2027' in after.contexts, true);

  // 6 validation stages present in rValidateAllStages()
  const stageKeys = rt.run<string[]>(`rValidateAllStages().stages.map(s => s.key)`);
  assert.deepEqual(Array.from(stageKeys), ['assessment', 'income', 'rebate', 'expenditure', 'assets', 'payment']);
});

test('PDF pp.241-242, 248, 251, 253, 258, 262: Expenditure split totals, Precious Items/Purpose/Reference fields, Tobacco Surcharge, 1st-quarter Incentive, Refundable & Net Payable', () => {
  const rt = loadRev10IndividualRuntime({ year: '2026-2027', draftId: 'd-pdf-parity' });

  // Expenditure: Lifestyle subtotal vs Tax/Charges/Interest/Env surcharge total
  rt.run(`
    regularState.expenditure = {
      essentials: { 0: { amount: 8800, comment: 'Food' } },
      accommodation: { 0: { amount: 9000 } },
      special: { 0: { amount: 1000 }, 1: { amount: 2000 }, 2: { amount: 120 }, 3: { amount: 290 } },
      anyOther: { 0: { amount: 430 } },
      taxPaid: { 0: { amount: 1000 }, 1: { amount: 1000 } },
      interestPersonalLoan: { 0: { amount: 5000 } },
      environmentalSurcharge: { 0: { amount: 800 } },
    };
  `);
  assert.equal(rt.run<number>(`rExpenditureLifestyleTotal()`), 21640);
  assert.equal(rt.run<number>(`rExpenditureTotal()`), 29440);
  assert.equal(rt.run<boolean>(`rValidateExpenditure().valid`), true);

  // Asset / liability / source-of-fund schema additions match orig pp.247, 250, 252
  const sectionFields = rt.run<Record<string, string[]>>(`(() => {
    const out = {};
    for (const s of regularAssetSections) out[s.key] = s.fields.map(f => f[1]);
    return out;
  })()`);
  assert.ok(Array.from(sectionFields.preciousItems).includes('particulars'));
  assert.ok(Array.from(sectionFields.preciousItems).includes('acquisitionType'));
  assert.ok(Array.from(sectionFields.preciousItems).includes('quantity'));
  assert.ok(Array.from(sectionFields.preciousItems).includes('unit'));
  assert.ok(Array.from(sectionFields.outsideBusinessLiabilities).includes('purpose'));
  assert.ok(Array.from(sectionFields.nonInstitutionalLiabilities).includes('purpose'));
  assert.ok(Array.from(sectionFields.sourcesOfFund).includes('reference'));
  assert.ok(Array.from(sectionFields.householdGoods).includes('acquisitionType'));
  assert.ok(Array.from(sectionFields.householdGoods).includes('quantity'));
  assert.ok(Array.from(sectionFields.otherSignificantAssets).includes('relatedDetails'));
  assert.ok(Array.from(sectionFields.cash).includes('accountType'));
  assert.ok(Array.from(sectionFields.giftDonationOutflow).includes('receiverTin'));

  // otherSignificantAssets rolls into grossWealth & giftDonationOutflow rolls into otherOutflows
  rt.run(`
    regularState.previousNetWealth = 0;
    regularState.assets.otherSignificantAssets = [{ particulars: 'Painting', acquisitionType: 'Purchase', relatedDetails: 'Art', assetValue: 50000 }];
    regularState.assets.giftDonationOutflow = [{ particulars: 'Gift', receiverDescription: 'Charity', receiverTin: '123456789012', amount: 8000 }];
  `);
  const wr = rt.run<{ grossWealth: number; otherOutflows: number; isComplete: boolean }>(`rWealthSummary()`);
  assert.equal(wr.grossWealth, 50000);
  assert.equal(wr.otherOutflows, 8000);
  assert.equal(wr.isComplete, true);

  // Negative preciousItems quantity blocked by rValidateAssets()
  rt.run(`regularState.assets.preciousItems = [{ particulars: 'Gold', acquisitionType: 'Purchase', quantity: -2, unit: 'Bhori', assetValue: 100000 }];`);
  assert.equal(rt.run<boolean>(`rValidateAssets().valid`), false);
  rt.run(`regularState.assets.preciousItems[0].quantity = 2;`);
  assert.equal(rt.run<boolean>(`rValidateAssets().valid`), true);

  // Tax & Payment: tobaccoSurcharge, incentive, totalAfterIncentive, refundable & netPayable
  rt.run(`
    regularState.assessment.heads = ['employment'];
    regularState.entries.employment = [];
    regularState.payment = {
      taxRegular: 10000,
      tax163: 2000,
      taxSro: 0,
      investmentRebate: 1000,
      surcharge: 500,
      tobaccoSurcharge: 300,
      environmentalSurcharge: 200,
      delayPenaltyOther: 100,
      incentive: 600,
      advanceTax: 5000,
    };
  `);
  const ptPay = rt.run<{
    surchargeTotal: number;
    totalPayable: number;
    incentive: number;
    totalAfterIncentive: number;
    totalPayment: number;
    refundable: number;
    netPayable: number;
    net: number;
  }>(`rPaymentTotals()`);
  assert.equal(ptPay.surchargeTotal, 1000); // 500 + 300 + 200
  assert.equal(ptPay.totalPayable, 12100); // (12000 - 1000) + 1000 + 100
  assert.equal(ptPay.incentive, 600);
  assert.equal(ptPay.totalAfterIncentive, 11500);
  assert.equal(ptPay.totalPayment, 5000);
  assert.equal(ptPay.refundable, 0);
  assert.equal(ptPay.netPayable, 6500);
  assert.equal(ptPay.net, 6500);

  // Excess payment scenario -> Refundable > 0, Net Payable = 0
  rt.run(`regularState.payment.advanceTax = 14000;`);
  const ptRef = rt.run<{ refundable: number; netPayable: number; net: number }>(`rPaymentTotals()`);
  assert.equal(ptRef.refundable, 2500);
  assert.equal(ptRef.netPayable, 0);
  assert.equal(ptRef.net, -2500);

  // Negative tobaccoSurcharge or incentive blocked by rValidatePayment()
  rt.run(`regularState.payment.tobaccoSurcharge = -50;`);
  assert.equal(rt.run<boolean>(`rValidatePayment().valid`), false);
  rt.run(`regularState.payment.tobaccoSurcharge = 0; regularState.payment.incentive = -10;`);
  assert.equal(rt.run<boolean>(`rValidatePayment().valid`), false);
  rt.run(`regularState.payment.incentive = 600;`);
  assert.equal(rt.run<boolean>(`rValidatePayment().valid`), true);
});

test('Defect 1: legacy draft isolation blocks cross-taxpayer exposure/import, coinciding names, stale/changed selection, and supports safe recovery', () => {
  const seed = {
    version: 2,
    contexts: {
      'individual|2025-2026|t1-old-tin': {
        updatedAt: '2026-10-01T10:00:00.000Z',
        assessment: { year: '2025-2026', taxpayerName: 'Rahim Uddin', tin: '123456789012' },
        assets: { cash: [{ cashInHand: 450000 }] },
      },
      'individual|2024-2025|t1-older-tin': {
        updatedAt: '2025-10-01T10:00:00.000Z',
        assessment: { year: '2024-2025', taxpayerName: 'Rahim Uddin', tin: '123456789012' },
        assets: { cash: [{ cashInHand: 220000 }] },
      },
      'individual|2025-2026|t2-other-tin': {
        updatedAt: '2026-11-01T10:00:00.000Z',
        assessment: { year: '2025-2026', taxpayerName: 'Rahim Uddin', tin: '987654321098' },
        assets: { cash: [{ cashInHand: 999999 }] },
      },
      'individual|2025-2026|legacy-no-tin': {
        updatedAt: '2026-09-01T10:00:00.000Z',
        assessment: { year: '2025-2026', taxpayerName: 'Rahim Uddin', tin: '' },
        assets: { motorVehicle: [{ engineCapacity: '1500 CC to 2000 CC', brandModel: 'Corolla', assetValue: 1500000 }] },
      },
      'individual|2025-2026|linked-legacy': {
        updatedAt: '2026-09-15T10:00:00.000Z',
        assessment: { year: '2025-2026', taxpayerName: 'Karim Begum', tin: '', taxpayerId: 'tp-karim-001' },
        assets: { cash: [{ cashInHand: 310000 }] },
      },
      'individual|2025-2026|linked-tin-conflict': {
        updatedAt: '2026-09-20T10:00:00.000Z',
        assessment: { year: '2025-2026', taxpayerName: 'Karim Begum', tin: '555544443333', taxpayerId: 'tp-karim-001' },
        assets: { cash: [{ cashInHand: 888888 }] },
      },
    },
  };

  const rt = loadRev10IndividualRuntime({
    year: '2026-2027',
    draftId: 'd-iso-target',
    initialStorage: { 'corporate-ereturn-regular-v2': JSON.stringify(seed) },
  });

  // 1. Blank target TIN with coinciding name 'Rahim Uddin' exposes ZERO drafts and blocks r-assets-import-legacy
  rt.run(`
    regularState.assessment.taxpayerName = 'Rahim Uddin';
    regularState.assessment.tin = '';
    regularState.assets = { cash: [{ cashInHand: 111 }] };
    regularClick('r-assets-import-legacy');
  `);
  assert.equal(rt.run<boolean>(`Boolean(ui.rConfirm)`), false);
  rt.run(`regularClick('r-assets-import');`);
  assert.equal(rt.run<boolean>(`Boolean(ui.rConfirm)`), false);
  assert.equal(rt.run<number>(`regularState.assets.cash[0].cashInHand`), 111);

  // 2. Forged manual legacy confirmation payload MUST be rejected without mutating target
  rt.run(`
    ui.rConfirm = { kind: 'import-prior-assets', mode: 'legacy', selectedKey: 'individual|2025-2026|t2-other-tin' };
    regularClick('r-confirm-ok');
  `);
  assert.equal(rt.run<number>(`regularState.assets.cash[0].cashInHand`), 111);
  assert.match(rt.run<string>(`ui.rActionError`), /Unlinked legacy drafts cannot be imported/i);

  // 3. Valid taxpayerId linkage matches blank-TIN legacy draft ONLY when TIN does not conflict
  rt.run(`
    regularState.assessment.taxpayerName = 'Karim Begum';
    regularState.assessment.taxpayerId = 'tp-karim-001';
    regularState.assessment.tin = '222233334444';
  `);
  const linkCheck = rt.run<{ matchedKeys: string[]; rejectedMismatchCount: number; unlinkedLegacyCount: number; source: string }>(`(() => {
    const r = rInspectPriorDrafts();
    return {
      matchedKeys: r.matched.map(x => x.key),
      rejectedMismatchCount: r.rejectedMismatchCount,
      unlinkedLegacyCount: r.unlinkedLegacyCount,
      source: r.matched[0]?.linkageSource ?? '',
    };
  })()`);
  assert.deepEqual(Array.from(linkCheck.matchedKeys), ['individual|2025-2026|linked-legacy']);
  assert.equal(linkCheck.rejectedMismatchCount, 4); // t1-old-tin, t1-older-tin, t2-other-tin, AND linked-tin-conflict all differ from 222233334444!
  assert.equal(linkCheck.unlinkedLegacyCount, 1); // legacy-no-tin
  assert.equal(linkCheck.source, 'taxpayer-id');

  // 4. Stale / changed target TIN between opening dialog and confirming MUST abort import
  rt.run(`
    regularState.assessment.taxpayerId = '';
    regularState.assessment.tin = '123456789012';
    regularClick('r-assets-import');
    regularState.assessment.tin = '987654321098';
    regularClick('r-confirm-ok');
  `);
  assert.equal(rt.run<number>(`regularState.assets.cash[0].cashInHand`), 111);
  assert.match(rt.run<string>(`ui.rActionError`), /changed after opening confirmation/i);

  // 5. Stale / changed source draft updatedAt between opening dialog and confirming MUST abort import
  rt.run(`
    regularState.assessment.tin = '123456789012';
    regularClick('r-assets-import');
    const env = JSON.parse(localStorage.getItem('corporate-ereturn-regular-v2'));
    env.contexts['individual|2025-2026|t1-old-tin'].updatedAt = '2026-12-20T10:00:00.000Z';
    localStorage.setItem('corporate-ereturn-regular-v2', JSON.stringify(env));
    regularClick('r-confirm-ok');
  `);
  assert.equal(rt.run<number>(`regularState.assets.cash[0].cashInHand`), 111);
  assert.match(rt.run<string>(`ui.rActionError`), /changed since opening confirmation/i);

  // 6. Cancel leaves target untouched
  rt.run(`
    regularClick('r-assets-import');
    regularClick('r-confirm-cancel');
  `);
  assert.equal(rt.run<number>(`regularState.assets.cash[0].cashInHand`), 111);

  // 7. Legacy recovery: once the user adds matching 12-digit TIN directly to legacy-no-tin, it matches & imports losslessly
  rt.run(`
    const env2 = JSON.parse(localStorage.getItem('corporate-ereturn-regular-v2'));
    env2.contexts['individual|2025-2026|legacy-no-tin'].assessment.tin = '123456789012';
    env2.contexts['individual|2025-2026|legacy-no-tin'].updatedAt = '2026-12-25T10:00:00.000Z';
    localStorage.setItem('corporate-ereturn-regular-v2', JSON.stringify(env2));
    regularClick('r-assets-import');
    ui.rConfirm.selectedKey = 'individual|2025-2026|legacy-no-tin';
    regularClick('r-confirm-ok');
  `);
  assert.equal(rt.run<string>(`regularState.assets.motorVehicle[0].legacyEngineCapacity`), '1500 CC to 2000 CC');
  assert.equal(rt.run<unknown>(`regularState.assets.motorVehicle[0].engineCapacityValue`), undefined);
  assert.equal(rt.run<number>(`regularState.previousNetWealth`), 1500000);

  // Verify persisted on reload and source legacy draft remained intact
  const rtReload = loadRev10IndividualRuntime({
    year: '2026-2027',
    draftId: 'd-iso-target',
    initialStorage: Object.fromEntries(rt.mem.entries()),
  });
  assert.equal(rtReload.run<number>(`regularState.previousNetWealth`), 1500000);
  const savedEnv = JSON.parse(rt.mem.get('corporate-ereturn-regular-v2') ?? '{}');
  assert.ok(savedEnv.contexts['individual|2025-2026|legacy-no-tin'].assets.motorVehicle.length === 1);
  assert.equal(savedEnv.contexts['individual|2025-2026|t2-other-tin'].assets.cash[0].cashInHand, 999999);
});

test('Defect 2: failed storage writes roll back local confirmation, prior import, claims, payment selection, and mutations with actionable errors and clean retry', () => {
  const rt = loadRev10IndividualRuntime({ year: '2026-2027', draftId: 'd-confirm-rb' });

  // Prepare a valid individual draft and persist baseline
  rt.run(`
    regularState.assessment.scheme = 'Self';
    regularState.assessment.period = 'July-June';
    regularState.assessment.resident = 'Resident';
    regularState.assessment.location = 'Dhaka North City Corporation';
    regularState.assessment.taxpayerName = 'Test Taxpayer';
    regularState.assessment.tin = '111122223333';
    regularState.assessment.taxable = 'Yes';
    regularState.assessment.heads = ['employment'];
    regularState.entries.employment = [{ employerName: 'Acme', basicSalary: 600000 }];
    regularState.assets = { cash: [{ cashInHand: 12345 }] };
    regularState.previousNetWealth = 12345;
    regularState.payment.taxRegular = 0;
  `);
  assert.equal(rt.run<boolean>(`saveRegular()`), true);
  const baselineRaw = rt.mem.get('corporate-ereturn-regular-v2') ?? '';

  // 1. Corrupt storage -> r-confirm-local MUST stay unconfirmed, keep exact corrupt bytes, record actionable error
  rt.mem.set('corporate-ereturn-regular-v2', '{not-valid-json');
  rt.run(`regularClick('r-confirm-local');`);
  assert.equal(rt.run<boolean>(`Boolean(regularState.localConfirmed)`), false);
  assert.equal(rt.run<string>(`regularState.localConfirmedAt || ''`), '');
  assert.equal(rt.mem.get('corporate-ereturn-regular-v2'), '{not-valid-json');
  assert.match(rt.run<string>(`ui.rConfirmError`), /corrupted/i);

  // Restore baseline and simulate QuotaExceededError on setItem
  rt.mem.set('corporate-ereturn-regular-v2', baselineRaw);
  const quotaThrow = `(() => {
    const orig = localStorage.setItem;
    localStorage.setItem = () => { const e = new Error('quota full'); e.name = 'QuotaExceededError'; throw e; };
    return () => { localStorage.setItem = orig; };
  })()`;
  rt.run(`globalThis.__restoreSetItem = ${quotaThrow};`);
  const prevUpdatedAt = rt.run<string>(`regularState.updatedAt`);

  // 2. Quota error -> r-confirm-local rolls back localConfirmed & updatedAt
  rt.run(`regularClick('r-confirm-local');`);
  assert.equal(rt.run<boolean>(`Boolean(regularState.localConfirmed)`), false);
  assert.equal(rt.run<string>(`regularState.updatedAt`), prevUpdatedAt);
  assert.match(rt.run<string>(`ui.rConfirmError`), /storage space is full/i);
  assert.equal(rt.mem.get('corporate-ereturn-regular-v2'), baselineRaw);

  // 3. Quota error -> prior-year import rolls back in-memory assets and previousNetWealth
  const envWithPrior = JSON.parse(baselineRaw);
  envWithPrior.contexts['individual|2025-2026|p-ok'] = {
    updatedAt: '2026-10-01T10:00:00.000Z',
    assessment: { year: '2025-2026', taxpayerName: 'Test Taxpayer', tin: '111122223333' },
    assets: { cash: [{ cashInHand: 777777 }] },
  };
  rt.mem.set('corporate-ereturn-regular-v2', JSON.stringify(envWithPrior));
  rt.run(`
    regularClick('r-assets-import');
    regularClick('r-confirm-ok');
  `);
  assert.equal(rt.run<number>(`regularState.assets.cash[0].cashInHand`), 12345);
  assert.equal(rt.run<number>(`regularState.previousNetWealth`), 12345);
  assert.match(rt.run<string>(`ui.rActionError`), /storage space is full/i);

  // 4. Quota error -> addRegularAsset and payment selection roll back cleanly
  rt.run(`
    addRegularAsset('cash');
    regularState.payment.method = 'bKash';
    regularClick('r-payment-select');
  `);
  assert.equal(rt.run<number>(`regularState.assets.cash.length`), 1);
  assert.equal(rt.run<string>(`regularState.payment.status`), 'Not selected');

  // 5. Unavailable storage (SecurityError) -> r-confirm-local rolls back with storage-unavailable message
  rt.run(`
    globalThis.__restoreSetItem();
    const origSec = localStorage.setItem;
    localStorage.setItem = () => { const e = new Error('blocked'); e.name = 'SecurityError'; throw e; };
    globalThis.__restoreSetItem = () => { localStorage.setItem = origSec; };
    regularClick('r-confirm-local');
  `);
  assert.equal(rt.run<boolean>(`Boolean(regularState.localConfirmed)`), false);
  assert.match(rt.run<string>(`ui.rConfirmError`), /unavailable|blocked/i);

  // 6. Retry after storage recovers -> succeeds, clears error, persists across reload
  rt.run(`
    globalThis.__restoreSetItem();
    regularClick('r-confirm-local');
  `);
  assert.equal(rt.run<boolean>(`Boolean(regularState.localConfirmed)`), true);
  assert.equal(rt.run<string>(`ui.rConfirmError`), '');
  const rtReload = loadRev10IndividualRuntime({
    year: '2026-2027',
    draftId: 'd-confirm-rb',
    initialStorage: Object.fromEntries(rt.mem.entries()),
  });
  assert.equal(rtReload.run<boolean>(`Boolean(regularState.localConfirmed)`), true);

  // 7. Edit invalidation clears localConfirmed and persists across reload
  rtReload.run(`
    rInvalidateLocalConfirm();
    assertConfirmed = regularState.localConfirmed;
    saveRegular();
  `);
  const rtAfterEdit = loadRev10IndividualRuntime({
    year: '2026-2027',
    draftId: 'd-confirm-rb',
    initialStorage: Object.fromEntries(rtReload.mem.entries()),
  });
  assert.equal(rtAfterEdit.run<boolean>(`Boolean(regularState.localConfirmed)`), false);

  // 8. clear-start-new with corrupt storage preserves current draft in memory and exact corrupt storage bytes
  rtAfterEdit.mem.set('corporate-ereturn-regular-v2', '{corrupt');
  rtAfterEdit.run(`
    ui.rConfirm = { kind: 'clear-start-new' };
    regularClick('r-confirm-ok');
  `);
  assert.equal(rtAfterEdit.run<number>(`regularState.assets.cash[0].cashInHand`), 12345);
  assert.equal(rtAfterEdit.mem.get('corporate-ereturn-regular-v2'), '{corrupt');
  assert.match(rtAfterEdit.run<string>(`ui.rActionError`), /corrupted/i);
});

test('Individual assessment, IT-10B, active heads, payment readiness, rent and agricultural loss', () => {
  const rt = loadRev10IndividualRuntime({ year: '2026-2027', draftId: 'd-pri' });
  rt.run(`regularState = freshRegular(); regularState.assessment.csr = 'Yes'; regularState.assessment.sit = 'Yes'; regularState.assessment.taxable = 'Yes';`);
  assert.equal(rt.run<string>(`regularState.assessment.csr`), 'Yes');
  assert.equal(rt.run<string>(`regularState.assessment.sit`), 'Yes');
  assert.equal(rt.run<boolean>(`/CSR rebate claimed|SIT Declaration/.test(rAssessment())`), false);
  assert.equal(rt.run<string>(`rSitSection()`), '');
  assert.equal(rt.run<boolean>(`/CSR rebate|SIT declaration|Statement of International Transactions/.test(rReturnPage())`), false);
  assert.equal(rt.run<boolean>(`rValidateAssessment().issues.some(x => /CSR|SIT/.test(x))`), false);
  assert.equal(rt.run<number>(`(rAssessment().match(/data-it10b=/g)||[]).length`), 10);
  assert.equal(rt.run<string>(`rIT10BAnswer('it10bMotorCar')`), '');
  rt.run(`regularState.assessment.it10bGrossWealth=true; regularState.assessment.it10bHouseProperty='No'`);
  assert.equal(rt.run<string>(`rIT10BAnswer('it10bGrossWealth')`), 'Yes');
  assert.equal(rt.run<string>(`rIT10BAnswer('it10bHouseProperty')`), 'No');
  rt.run(`rSetIT10BAnswer('it10bMotorCar','Yes')`);
  assert.equal(rt.run<string>(`rIT10BAnswer('it10bMotorCar')`), 'Yes');
  assert.equal(rt.run<boolean>(`regularState.assessment.it10bMotorCar`), true);
  rt.run(`rSetIT10BAnswer('it10bMotorCar','No')`);
  assert.equal(rt.run<string>(`rIT10BAnswer('it10bMotorCar')`), 'No');
  assert.equal(rt.run<boolean>(`regularState.assessment.it10bMotorCar`), false);
  assert.equal(rt.run<boolean>(`rReturnPage().includes('Own motor car')`), true);
  assert.equal(rt.run<boolean>(`saveRegular()`), true);
  const savedStorage = Object.fromEntries(rt.mem.entries());
  const reloaded = loadRev10IndividualRuntime({ year: '2026-2027', draftId: 'd-pri', initialStorage: savedStorage });
  assert.equal(reloaded.run<string>(`rIT10BAnswer('it10bMotorCar')`), 'No');
  assert.equal(reloaded.run<string>(`rIT10BAnswer('it10bGrossWealth')`), 'Yes');
  assert.equal(reloaded.run<string>(`rIT10BAnswer('it10bHouseProperty')`), 'No');
  assert.equal(reloaded.run<string>(`rIT10BAnswer('it10bOffshoreProperty')`), '');
  assert.equal(reloaded.run<string>(`regularState.assessment.csr`), 'Yes');
  rt.run(`regularState.entries.rent=[{netTotalRent:100}];regularState.entries.employment=[{basicSalary:1000,tds:-1}];regularState.assessment.heads=['rent'];`);
  assert.equal(rt.run<boolean>(`rValidateIncome().issues.some(x=>x.includes('Employment'))`), false);
  assert.equal(rt.run<number>(`rHeadSignedTotal('employment')`), 0);
  assert.equal(rt.run<number>(`regularState.entries.employment[0].basicSalary`), 1000);
  rt.run(`regularState.assessment.heads=['rent','employment']`);
  assert.equal(rt.run<boolean>(`rValidateIncome().issues.some(x=>x.includes('Employment'))`), true);
  rt.run(`regularState.entries.employment[0].tds=0; regularState.assessment.investmentRebateClaim='No'; regularState.rebateEnabled=[regularRebateNames[0]]; regularState.rebates[0]=[{allowableAmount:700}]`);
  assert.equal(rt.run<number>(`rEnabledRebateEntries().length`), 0);
  rt.run(`regularState.assessment.investmentRebateClaim='Yes'`);
  assert.equal(rt.run<number>(`rEnabledRebateEntries().length`), 1);
  assert.equal(rt.run<number>(`rEnabledRebateEntries().reduce((n,row)=>n+rNum(row.allowableAmount),0)`), 700);
  rt.run(`regularState.assessment.investmentRebateClaim='No'`);
  assert.equal(rt.run<number>(`rEnabledRebateEntries().reduce((n,row)=>n+rNum(row.allowableAmount),0)`), 0);
  assert.equal(rt.run<boolean>(`rReturnPage().includes('Not claimed in Assessment')`), true);
  assert.equal(rt.run<boolean>(`rValidateRebate().valid`), true);
  assert.equal(rt.run<boolean>(`rValidatePayment().valid`), false);
  assert.equal(rt.run<boolean>(`rValidateAllStages().stages.find(x=>x.key==='payment').valid`), false);
  rt.run(`regularClick('r-confirm-local')`);
  assert.equal(rt.run<boolean>(`Boolean(regularState.localConfirmed)`), false);
  rt.run(`regularState.payment.surcharge=10`);
  assert.equal(rt.run<boolean>(`rValidatePayment().valid`), false);
  assert.equal(rt.run<boolean>(`rValidateAllStages().stages.find(x=>x.key==='payment').valid`), false);
  rt.run(`regularState.payment.grossTaxBeforeRebate=0`);
  assert.equal(rt.run<boolean>(`rValidatePayment().valid`), true);
  assert.equal(rt.run<boolean>(`rValidateAllStages().stages.find(x=>x.key==='payment').valid`), true);
  assert.equal(rt.run<number>(`rAgriSaleIncome({salesProceed:300,costOfAcquisition:600,writtenDownValue:700})`), -400);
  // Itemized deductions, as well as an explicit override, affect the ownership share.
  assert.equal(rt.run<number>(`rEntryGross('rent',{propertyType:'House Property',residentialAnnualRent:1200,residentialRentReceived:1000,residentialChargePaidByTenant:100,residentialVacancyAllowance:200,commercialAnnualRent:2400,commercialRentReceived:2000,commercialChargePaidByTenant:200,commercialVacancyAllowance:400,municipalTax:100,loanInterest:100,soleOwner:'No',ownershipShare:50})`), 1550);

  assert.equal(rt.run<number>(`rEntryGross('rent',{propertyType:'House Property',residentialAnnualRent:1200,residentialRentReceived:1000,residentialChargePaidByTenant:100,residentialVacancyAllowance:200,commercialAnnualRent:2400,commercialRentReceived:2000,commercialChargePaidByTenant:200,commercialVacancyAllowance:400,allowableDeduction:1149,soleOwner:'No',ownershipShare:50})`), 1075.5);
  const readiness = loadRev10IndividualRuntime({ year: '2026-2027', draftId: 'd-priority-readiness' });
  readiness.run(`
    Object.assign(regularState.assessment, {scheme:'Self',period:'July-June',resident:'Resident',location:'Dhaka North City Corporation',taxpayerName:'Test Taxpayer',tin:'111122223333',taxable:'Yes',heads:['employment']});
    regularState.entries.employment = [{employerName:'Acme',basicSalary:600000}];
    regularState.assets = {cash:[{cashInHand:12345}]};
    regularState.previousNetWealth=12345;
    regularClick('r-confirm-local');
  `);
  assert.equal(readiness.run<boolean>(`Boolean(regularState.localConfirmed)`), false);
  readiness.run(`regularState.payment.taxRegular=0; regularClick('r-confirm-local')`);
  assert.equal(readiness.run<boolean>(`Boolean(regularState.localConfirmed)`), true);
});

test('Consolidated Ledger: bounded regression math (235 -> 255 -> 295), dividend snapshot, manual replacement, duplicates, sourceType, refund validation, read-only UI, and safe returnTo', () => {
  const rt = loadRev10IndividualRuntime({ year: '2026-2027', draftId: 'd-ledger-reg' });

  // Verify 8 steps with Ledger between Tax & payment and Return view
  const steps = rt.run<Array<[string, string]>>(`regularSteps`);
  assert.deepEqual(
    Array.from(steps, (s) => s[0]),
    ['assessment', 'income', 'rebate', 'expenditure', 'assets', 'payment', 'ledger', 'return'],
  );

  // Set up exact bounded regression:
  // Bank interest gross 1000 - fees 150 = 850, bank TDS 60 (propagates without separate claim)
  // Dividend saved claim 50 (declared tds 999 does NOT overwrite saved claim 50)
  // Sanchayapatra TDS 10
  // Service saved claim 40
  // Royalty saved claim 75
  // Refund adjustment saved 20 (replaces manual refundAdjustment 500)
  rt.run(`
    regularState = freshRegular();
    regularState.assessment.taxable = 'Yes';
    regularState.assessment.heads = ['financialAssets', 'otherSources'];
    regularState.entries.financialAssets = [
      { type: 'Interest/Profit (Bank/FI)', grossInterest: 1000, relatedFeesCharges: 150, tds: 60 },
      {
        type: 'Dividend (Any kind)',
        grossDividendAmount: 500,
        tds: 999,
        claim: { claimedAmount: 50, purpose: 'Dividend [ Section-117]', incomeType: 'Dividend (Any kind)', documentType: 'Certificate', reference: 'DIV-50', date: '2026-08-01' },
      },
      { type: 'Interest From Sanchayapatra', grossInterest: 200, tds: 10 },
    ];
    regularState.entries.otherSources = [
      {
        type: 'Fees for Technical Services',
        grossAmountReceived: 400,
        claim: { claimedAmount: 40, purpose: 'Service Payment', incomeType: 'Fees for Technical Services', documentType: 'Challan', reference: 'SVC-40', date: '2026-08-02' },
      },
      {
        type: 'Royalty',
        grossAmountReceived: 750,
        tds: 200,
        claim: { claimedAmount: 75, purpose: 'Royalties [ Section-91]', incomeType: 'Royalty', documentType: 'Certificate', reference: 'ROY-75', date: '2026-08-03' },
      },
    ];
    regularState.payment.taxRegular = 1000;
    regularState.payment.refundAdjustment = 500;
    regularState.payment.ledgerItems = [
      { kind: 'refund', draft: { returnRef: 'RET-2025-1', filingDate: '2025-11-15', refundAmount: 100, amount: 20 }, saved: { returnRef: 'RET-2025-1', filingDate: '2025-11-15', reference: 'RET-2025-1', date: '2025-11-15', refundAmount: 100, amount: 20 } },
    ];
  `);

  assert.equal(rt.run<number>(`rEntryGross('financialAssets', regularState.entries.financialAssets[0])`), 850);
  assert.equal(rt.run<number>(`rSummary().tds`), 235);
  assert.equal(rt.run<number>(`rPaymentTotals().totalPayment`), 255);

  // Manual refundAdjustment 500 must be replaced (included: 0) with zero double counting
  const manualRefundRow = rt.run<{ included: number | null; status: string }>(
    `rLedgerRows().find(r => r.kind === 'manual-payment' && r.item === 'Refund adjustment')`,
  );
  assert.equal(manualRefundRow.included, 0);
  assert.equal(manualRefundRow.status, 'Replaced by detailed records');

  // Increasing bank TDS 60 -> 100 changes total payments/adjustments 255 -> 295
  rt.run(`regularState.entries.financialAssets[0].tds = 100`);
  assert.equal(rt.run<number>(`rSummary().tds`), 275);
  assert.equal(rt.run<number>(`rPaymentTotals().totalPayment`), 295);

  // Editing declared dividend tds does NOT alter saved claim snapshot 50
  rt.run(`regularState.entries.financialAssets[1].tds = 1234`);
  assert.equal(rt.run<number>(`rEntryCreditableTds('financialAssets', regularState.entries.financialAssets[1])`), 50);

  // Explicit zero preserved in Bank/FI TDS and Ledger rows
  rt.run(`regularState.entries.financialAssets[0].tds = 0`);
  assert.equal(rt.run<number>(`rEntryCreditableTds('financialAssets', regularState.entries.financialAssets[0])`), 0);
  const zeroBankRow = rt.run<{ declared: number; included: number }>(
    `rLedgerRows().find(r => r.cat === 'financialAssets' && r.index === 0)`,
  );
  assert.equal(zeroBankRow.declared, 0);
  assert.equal(zeroBankRow.included, 0);

  // Duplicate document protection on save + legacy exact duplicate shown as not included
  rt.run(`
    regularState.entries.financialAssets[1].ledgerClaims = [
      { draft: { authority: 'ACME', documentType: 'Certificate', reference: 'div-50', date: '2026-08-01', documentAmount: 50, amount: 50 }, saved: null }
    ];
    regularClick('ext-save-source', 'financialAssets|1|0');
  `);
  assert.equal(rt.run<unknown>(`regularState.entries.financialAssets[1].ledgerClaims[0].saved`), null);
  rt.run(`
    regularState.entries.financialAssets[1].ledgerClaims[0].saved = {
      authority: 'ACME', documentType: 'Certificate', reference: 'div-50', date: '2026-08-01', documentAmount: 50, amount: 50, sourceType: 'Dividend (Any kind)'
    };
  `);
  assert.equal(rt.run<number>(`rEntryCreditableTds('financialAssets', regularState.entries.financialAssets[1])`), 50);
  const dupRow = rt.run<{ included: number; status: string }>(
    `rLedgerRows().find(r => r.kind === 'extra' && String(r.reference).toLowerCase() === 'div-50')`,
  );
  assert.equal(dupRow.included, 0);
  assert.equal(dupRow.status, 'Duplicate document · not included');

  // sourceType preservation: changing income type excludes saved document until reviewed; switching back restores it
  rt.run(`
    regularState.entries.financialAssets[1].ledgerClaims.push({
      draft: {},
      saved: { authority: 'ACME', documentType: 'Challan', reference: 'CH-TYPE-1', date: '2026-08-05', documentAmount: 30, amount: 30, sourceType: 'Dividend (Any kind)' }
    });
  `);
  assert.equal(rt.run<number>(`rEntryCreditableTds('financialAssets', regularState.entries.financialAssets[1])`), 80);
  rt.run(`regularState.entries.financialAssets[1].type = 'Interest From Sanchayapatra'`);
  // Stale Dividend inline claim (50) and ledgerClaims (50, 30) are excluded; only declared Sanchayapatra tds (1234) remains
  assert.equal(rt.run<number>(`rEntryCreditableTds('financialAssets', regularState.entries.financialAssets[1])`), 1234);
  rt.run(`regularState.entries.financialAssets[1].tds = 0`);
  assert.equal(rt.run<number>(`rEntryCreditableTds('financialAssets', regularState.entries.financialAssets[1])`), 0);
  const staleRow = rt.run<{ included: number; status: string }>(
    `rLedgerRows().find(r => r.kind === 'stale' && r.reference === 'CH-TYPE-1')`,
  );
  assert.equal(staleRow.included, 0);
  assert.equal(staleRow.status, 'Review source type');
  rt.run(`regularState.entries.financialAssets[1].type = 'Dividend (Any kind)'`);
  assert.equal(rt.run<number>(`rEntryCreditableTds('financialAssets', regularState.entries.financialAssets[1])`), 80);

  // Environmental surcharge assessed is a liability (not a payment); payment item is Treatment unverified
  rt.run(`
    regularState.payment.environmentalSurcharge = 2500;
    regularState.payment.ledgerItems.push({ kind: 'environment', draft: {}, saved: { reference: 'ENV-1', date: '2026-09-01', amount: 1200 } });
  `);
  const envAssessed = rt.run<{ included: number | null; status: string }>(
    `rLedgerRows().find(r => r.kind === 'liability')`,
  );
  assert.equal(envAssessed.included, null);
  assert.equal(envAssessed.status, 'Liability · not a payment');
  const envPaid = rt.run<{ included: number | null; status: string }>(
    `rLedgerRows().find(r => r.kind === 'payment-item' && r.reference === 'ENV-1')`,
  );
  assert.equal(envPaid.included, null);
  assert.equal(envPaid.status, 'Treatment unverified');

  // Refund validation rejects invalid dates, negative amounts, and claim > refundAmount; migrates legacy reference/date
  rt.run(`
    regularState.payment.ledgerItems.push({ kind: 'refund', draft: { reference: 'LEGACY-REF-1', date: '2026-02-30', refundAmount: 100, amount: 50 }, saved: null });
    regularClick('ext-save-payment', String(regularState.payment.ledgerItems.length - 1));
  `);
  assert.equal(rt.run<unknown>(`regularState.payment.ledgerItems[regularState.payment.ledgerItems.length - 1].saved`), null);
  rt.run(`(() => {
    const idx = regularState.payment.ledgerItems.length - 1;
    regularState.payment.ledgerItems[idx].draft.date = '2026-02-15';
    regularState.payment.ledgerItems[idx].draft.amount = 150;
    regularClick('ext-save-payment', String(idx));
  })()`);
  assert.equal(rt.run<unknown>(`regularState.payment.ledgerItems[regularState.payment.ledgerItems.length - 1].saved`), null);
  rt.run(`(() => {
    const idx = regularState.payment.ledgerItems.length - 1;
    regularState.payment.ledgerItems[idx].draft.amount = 30;
    regularClick('ext-save-payment', String(idx));
  })()`);
  const migrated = rt.run<{ returnRef: string; filingDate: string; amount: number }>(
    `regularState.payment.ledgerItems[regularState.payment.ledgerItems.length - 1].saved`,
  );
  assert.equal(migrated.returnRef, 'LEGACY-REF-1');
  assert.equal(migrated.filingDate, '2026-02-15');
  assert.equal(migrated.amount, 30);

  // Ledger page must be strictly read-only (no Add/Edit/Delete/Save/Remove controls inside Ledger) and have source links
  const ledgerHtml = rt.run<string>(`rLedgerPage()`);
  assert.equal(/ext-add-|ext-save-|ext-remove-|r-save-claim|r-add-entry/.test(ledgerHtml), false);
  assert.equal(/Open income/.test(ledgerHtml), true);
  assert.equal(/Tax &amp; payment/.test(ledgerHtml), true);

  // ct-return-revision blocks unsafe external returnTo URLs
  const rtUnsafe = loadRev10IndividualRuntime({ year: '2026-2027', draftId: 'rvr-safe-test' });
  rtUnsafe.run(`REG_URL_PARAMS.set('returnTo', 'https://evil.example/phish'); regularClick('ct-return-revision');`);
  assert.equal(rtUnsafe.run<string>(`location.href`), './revised-return');
  rtUnsafe.run(`REG_URL_PARAMS.set('returnTo', '//evil.example/phish'); regularClick('ct-return-revision');`);
  assert.equal(rtUnsafe.run<string>(`location.href`), './revised-return');
  rtUnsafe.run(`REG_URL_PARAMS.set('returnTo', '/revised-return?revision=rev-123'); regularClick('ct-return-revision');`);
  assert.equal(rtUnsafe.run<string>(`location.href`), '/revised-return?revision=rev-123');
});

test('Findings 5a-5d: iBAS++ salary fields, 57-row Employment Summary, vehicle unknown valuation blocking, and SRO 97,000 / 7,600 split', () => {
  const rt = loadRev10IndividualRuntime({ year: '2026-2027', draftId: 'd-emp-f5' });

  // 5a: Government Pay Scale (Payment through iBAS++) exposes full salary fields and preserves legacy fields when present
  const ibasCleanFields = rt.run<Array<[string, string]>>(
    `rIncomeSchema('employment', 'Government Pay Scale (Payment through iBAS++)', {})`,
  );
  const ibasCleanKeys = ibasCleanFields.map((f) => f[1]);
  for (const key of ['officeName', 'designation', 'basicSalary', 'houseRentAllowance', 'medicalAllowance', 'banglaNewYearAllowance', 'festivalBonus', 'tds']) {
    assert.ok(ibasCleanKeys.includes(key), `iBAS++ schema includes ${key}`);
  }
  assert.equal(ibasCleanKeys.includes('conveyanceAllowance'), false, 'conveyanceAllowance lives inside Add More on fresh iBAS++ entries');
  assert.equal(ibasCleanKeys.includes('salaryParticularsNote'), false, 'legacy fields hidden when blank');

  const ibasLegacyFields = rt.run<Array<[string, string]>>(
    `rIncomeSchema('employment', 'Government Pay Scale (Payment through iBAS++)', { conveyanceAllowance: 12000, salaryParticularsNote: 'Old note', salaryParticularsAmount: 4500 })`,
  );
  const ibasLegacyKeys = ibasLegacyFields.map((f) => f[1]);
  assert.ok(ibasLegacyKeys.includes('conveyanceAllowance'), 'legacy conveyanceAllowance preserved when non-empty');
  assert.ok(ibasLegacyKeys.includes('salaryParticularsNote'), 'legacy salaryParticularsNote preserved when non-empty');
  assert.ok(ibasLegacyKeys.includes('salaryParticularsAmount'), 'legacy salaryParticularsAmount preserved when non-empty');

  // 5b & 5d: Employment Summary exposes all 57 structured particulars, PDF p. 334 unverified notice, and SRO 97,000 / 7,600 split
  rt.run(`
    regularState = freshRegular();
    Object.assign(regularState.assessment, {
      scheme: 'Self',
      period: 'July-June',
      resident: 'Resident',
      location: 'Dhaka North City Corporation',
      taxpayerName: 'Employment Test User',
      tin: '444455556666',
      taxable: 'Yes',
      exempt: 'No',
      donation6: 'No',
      heads: ['employment'],
    });
    regularState.entries.employment = [
      {
        type: 'Government Pay Scale (Payment through iBAS++)',
        officeName: 'Ministry of Finance',
        designation: 'Senior Assistant Secretary',
        basicSalary: 500000,
        houseRentAllowance: 200000,
        medicalAllowance: 18000,
        conveyanceAllowance: 12000,
        festivalBonus: 80000,
        banglaNewYearAllowance: 16000,
        addMoreAllowances: [{ particular: 'Special Allowance', amount: 15000 }],
        nonCashConcessional: true,
        concessionalValue: 7878,
        concessionalRentPaid: 77,
        tds: 12000,
      },
      {
        type: 'Salary Subject to Reduced Tax Rate',
        employerName: 'SRO Tech Ltd',
        exemptIncome: 7600,
        taxableIncome: 97000,
        applicableTax: 4850,
        tds: 3000,
      },
    ];
    regularState.payment.grossTaxBeforeRebate = 0;
  `);

  // Concessional accommodation benefit = max(0, 7878 - 77) = 7801
  assert.equal(rt.run<number>(`rEmploymentNonCashTotal(regularState.entries.employment[0])`), 7801);

  // 5d: SRO 97,000 taxable + 7,600 exempt -> total income 104,600, taxable 97,000, exempt 7,600
  const regEmpGross = 500000 + 200000 + 18000 + 12000 + 80000 + 16000 + 15000 + 7801; // 848801
  assert.equal(rt.run<number>(`rEntryGross('employment', regularState.entries.employment[0])`), regEmpGross);
  assert.equal(rt.run<number>(`rEntryGross('employment', regularState.entries.employment[1])`), 104600);
  const sum = rt.run<{ income: number; taxableIncome: number; exemptIncome: number; hasUnknownEmploymentValuation: boolean }>(`rSummary()`);
  assert.equal(sum.income, regEmpGross + 104600);
  assert.equal(sum.taxableIncome, regEmpGross + 97000);
  assert.equal(sum.exemptIncome, 7600);
  assert.equal(sum.hasUnknownEmploymentValuation, false);

  // 5b: 57-row structured Employment Summary (including Bangla New Year Allowance at #29) + honest PDF p. 334 notice
  const empData = rt.run<{ rows: Array<{ index: number; key: string; amount: number | null; isUnknownVehicle: boolean }>; regAmt: number; sroAmt: number; sroExempt: number; sroTaxable: number; hasUnknownVehicle: boolean }>(
    `rEmploymentSummaryData(regularState.entries.employment)`,
  );
  assert.equal(empData.rows.length, 57);
  assert.equal(empData.rows.find((r) => r.key === 'banglaNewYearAllowance')?.index, 29);
  assert.equal(empData.rows.find((r) => r.key === 'banglaNewYearAllowance')?.amount, 16000);
  assert.equal(empData.regAmt, regEmpGross);
  assert.equal(empData.sroAmt, 104600);
  assert.equal(empData.sroExempt, 7600);
  assert.equal(empData.sroTaxable, 97000);
  assert.equal(empData.hasUnknownVehicle, false);
  const summaryHtml = rt.run<string>(`rEmploymentSummaryPanel(regularState.entries.employment)`);
  assert.equal(summaryHtml.includes('data-er-employment-summary-rows="57"'), true);
  assert.equal(summaryHtml.includes('Calculated from employment entries.'), true);
  assert.equal(summaryHtml.includes('p. 334'), false);
  assert.equal(summaryHtml.includes('500,000'), false);

  // 5c: Vehicle Facility Provided flags unknown valuation and blocks zero-due / simulated payment
  assert.equal(rt.run<{ known: boolean; amount: number | null }>(`rSimDueState()`).known, true);
  rt.run(`regularState.entries.employment[0].nonCashVehicle = true; regularState.entries.employment[0].vehicleCapacity = 'Up to 2500 cc'; regularState.entries.employment[0].vehicleMonths = 12;`);
  assert.equal(rt.run<boolean>(`rHasUnknownEmploymentValuation()`), true);
  assert.equal(rt.run<{ hasUnknownEmploymentValuation: boolean }>(`rSummary()`).hasUnknownEmploymentValuation, true);
  const dueWithVehicle = rt.run<{ known: boolean; amount: number | null; reason: string }>(`rSimDueState()`);
  assert.equal(dueWithVehicle.known, false);
  assert.equal(dueWithVehicle.amount, null);
  assert.match(dueWithVehicle.reason, /Vehicle facility/i);

  const empDataVeh = rt.run<{ rows: Array<{ key: string; amount: number | null; isUnknownVehicle: boolean }>; hasUnknownVehicle: boolean }>(
    `rEmploymentSummaryData(regularState.entries.employment)`,
  );
  assert.equal(empDataVeh.hasUnknownVehicle, true);
  const vehRow = empDataVeh.rows.find((r) => r.key === 'nonCash:vehicle');
  assert.ok(vehRow);
  assert.equal(vehRow.isUnknownVehicle, true);
  assert.equal(vehRow.amount, null);

  // Attempting zero-due completion with unknown vehicle valuation is blocked and writes no settled record
  rt.run(`rSimRecordAttempt('no-payment-due')`);
  assert.equal(rt.run<unknown>(`rSimGetRecord()`), null);
  const simPanelVeh = rt.run<string>(`rSimPanelHtml(rValidateAllStages(), rPaymentTotals())`);
  assert.equal(simPanelVeh.includes('data-er-sim-unknown-warning'), true);
  assert.equal(simPanelVeh.includes('disabled aria-disabled="true"'), true);
});

test('Finding 6: Rev10 preserves corrupt simulated payment storage, supports explicit archive+reset, and rolls back submission on draft save failure', () => {
  const corruptRaw = '{corrupt-sim-payment-json';
  const rtCorrupt = loadRev10IndividualRuntime({
    year: '2026-2027',
    draftId: 'd-corrupt-sim',
    initialStorage: { 'ereturn-simulated-payment-v1': corruptRaw },
  });
  rtCorrupt.run(`
    Object.assign(regularState.assessment, {
      scheme: 'Self',
      period: 'July-June',
      resident: 'Resident',
      location: 'Dhaka North City Corporation',
      taxpayerName: 'Corrupt Guard User',
      tin: '777788889999',
      taxable: 'Yes',
      exempt: 'No',
      donation6: 'No',
      heads: ['employment'],
    });
    regularState.entries.employment = [{ employerName: 'Acme', basicSalary: 600000 }];
    regularState.payment.grossTaxBeforeRebate = 5000;
  `);

  assert.equal(rtCorrupt.run<{ ok: boolean; corrupt: boolean }>(`rSimReadStore()`).ok, false);
  assert.equal(rtCorrupt.run<{ ok: boolean; corrupt: boolean }>(`rSimReadStore()`).corrupt, true);

  // Attempting payment, submit, or invalidation MUST preserve corrupt bytes untouched
  rtCorrupt.run(`rSimRecordAttempt('success'); rSimCompleteSubmit(); rSimInvalidateIfStale();`);
  assert.equal(rtCorrupt.mem.get('ereturn-simulated-payment-v1'), corruptRaw);

  const panelCorrupt = rtCorrupt.run<string>(`rSimPanelHtml(rValidateAllStages(), rPaymentTotals())`);
  assert.equal(panelCorrupt.includes('data-er-sim-corrupt-banner'), true);
  assert.equal(panelCorrupt.includes('data-act="r-sim-recover-corrupt"'), true);

  // Explicit archive+reset moves corrupt bytes to backup key and initializes a clean store
  const recov = rtCorrupt.run<{ ok: boolean; backupKey: string | null }>(`rSimArchiveAndResetCorrupt()`);
  assert.equal(recov.ok, true);
  assert.ok(recov.backupKey && recov.backupKey.startsWith('ereturn-simulated-payment-corrupt-backup-'));
  assert.equal(rtCorrupt.mem.get(recov.backupKey!), corruptRaw);
  assert.equal(rtCorrupt.run<{ ok: boolean }>(`rSimReadStore()`).ok, true);

  // Submit rollback when saveRegular() fails (e.g., regular draft storage is corrupted)
  const rtRollback = loadRev10IndividualRuntime({ year: '2026-2027', draftId: 'd-submit-rollback' });
  rtRollback.run(`
    Object.assign(regularState.assessment, {
      scheme: 'Self',
      period: 'July-June',
      resident: 'Resident',
      location: 'Dhaka North City Corporation',
      taxpayerName: 'Rollback User',
      tin: '666677778888',
      taxable: 'Yes',
      exempt: 'No',
      donation6: 'No',
      heads: ['employment'],
    });
    regularState.entries.employment = [{ employerName: 'Acme', basicSalary: 600000 }];
    regularState.payment.grossTaxBeforeRebate = 5000;
    regularState.assets = { cash: [{ cashInHand: 1000 }] };
    regularState.previousNetWealth = 1000;
    rSimRecordAttempt('success');
  `);
  assert.equal(rtRollback.run<string>(`rSimGetRecord().submissionStatus`), 'paid-not-submitted');
  // Corrupt REG_KEY so saveRegular() fails during rSimCompleteSubmit()
  rtRollback.mem.set('corporate-ereturn-regular-v2', '{corrupt-regular-storage');
  rtRollback.run(`rSimCompleteSubmit()`);
  assert.equal(rtRollback.run<string>(`rSimGetRecord().submissionStatus`), 'paid-not-submitted', 'simulated submission rolls back when draft save fails');
  assert.equal(rtRollback.run<boolean>(`Boolean(regularState.localConfirmed)`), false, 'localConfirmed rolls back when draft save fails');
  assert.equal(rtRollback.mem.get('corporate-ereturn-regular-v2'), '{corrupt-regular-storage', 'corrupt regular draft storage remains untouched');
});

test('Gap D: Rev10 never downgrades or overwrites a locally submitted original when working draft is edited later', () => {
  const rt = loadRev10IndividualRuntime({ year: '2026-2027', draftId: 'd-imm-orig' });
  rt.run(`
    Object.assign(regularState.assessment, {
      scheme: 'Self',
      period: 'July-June',
      resident: 'Resident',
      location: 'Dhaka North City Corporation',
      taxpayerName: 'Immutable Rev10 User',
      tin: '112233445566',
      taxable: 'Yes',
      exempt: 'No',
      donation6: 'No',
      heads: ['employment'],
    });
    regularState.entries.employment = [{ employerName: 'Acme', basicSalary: 600000 }];
    regularState.payment.grossTaxBeforeRebate = 5000;
    regularState.assets = { cash: [{ cashInHand: 1000 }] };
    regularState.previousNetWealth = 1000;
    rSimRecordAttempt('success');
    rSimCompleteSubmit();
  `);
  const before = rt.run<{ submissionStatus: string; submissionRef: string; settledAmount: number; snapGross: number }>(
    `(() => { const r = rSimGetRecord(); return { submissionStatus: r.submissionStatus, submissionRef: r.submissionRef, settledAmount: r.settledAmount, snapGross: r.immutableOriginalSnapshot.payment.grossTaxBeforeRebate }; })()`,
  );
  assert.equal(before.submissionStatus, 'submitted');
  assert.equal(before.settledAmount, 5000);
  assert.equal(before.snapGross, 5000);

  // Now edit working draft tax due to 9,000 and trigger invalidation + attempted re-payment
  rt.run(`
    regularState.payment.grossTaxBeforeRebate = 9000;
    rInvalidateLocalConfirm();
    rSimRecordAttempt('success');
  `);
  const after = rt.run<{ submissionStatus: string; submissionRef: string; settledAmount: number; snapGross: number }>(
    `(() => { const r = rSimGetRecord(); return { submissionStatus: r.submissionStatus, submissionRef: r.submissionRef, settledAmount: r.settledAmount, snapGross: r.immutableOriginalSnapshot.payment.grossTaxBeforeRebate }; })()`,
  );
  assert.equal(after.submissionStatus, 'submitted');
  assert.equal(after.submissionRef, before.submissionRef);
  assert.equal(after.settledAmount, 5000);
  assert.equal(after.snapGross, 5000);
  const panel = rt.run<string>(`rSimPanelHtml(rValidateAllStages(), rPaymentTotals())`);
  assert.equal(panel.includes('>Submitted<'), true);
  assert.equal(panel.includes('Simulated'), false);
  assert.equal(panel.includes('data-er-sim-original-immutable-note'), true);
  assert.equal(panel.includes('data-er-sim-open-revision'), true);
});

test('Non-destructive Individual head/toggle changes preserve entries, claims, losses, and donations while excluding inactive items until re-enabled', () => {
  const rt = loadRev10IndividualRuntime({ year: '2026-2027', draftId: 'd-nondestructive' });

  rt.run(`
    Object.assign(regularState.assessment, {
      scheme: 'Self',
      period: 'July-June',
      resident: 'Resident',
      location: 'Dhaka North City Corporation',
      taxpayerName: 'Toggle Parity Taxpayer',
      tin: '223344556677',
      taxable: 'Yes',
      exempt: 'Yes',
      donation6: 'Yes',
      heads: ['employment', 'agriculture', 'financialAssets'],
      firm: true,
      foreign: true,
    });
    regularState.entries.employment = [
      {
        type: 'Private/Other than Government Pay Scale',
        employerName: 'Alpha Ltd',
        basicSalary: 500000,
        nonCashVehicle: true,
        vehicleMonths: 14, // invalid while employment is active
        ledgerClaims: [
          { saved: { amount: 800, documentType: 'Challan', reference: 'EMP-CH-1', sourceType: 'Private/Other than Government Pay Scale' } },
        ],
      },
    ];
    regularState.entries.agriculture = [
      {
        type: 'Special Agricultural Income',
        specialType: 'Failure of deduction, collection or Payment of Source Tax [U/S 41(6)]',
        tdsApplicableAmount: 2000, // u41Liability = 3000 while agriculture is active
      },
      {
        type: 'Income from Farming',
        salesProceed: 50000,
        costOfProduction: 80000, // loss = 30,000 while agriculture is active
      },
    ];
    regularState.entries.financialAssets = [
      {
        type: 'Dividend (Any kind)',
        grossDividendAmount: 10000,
        claim: {
          purpose: 'Dividend [ Section-117]',
          incomeType: 'Dividend (Any kind)',
          documentType: 'Certificate',
          reference: 'FIN-INLINE-1',
          documentAmount: 4000,
          claimedAmount: 1200,
        },
      },
    ];
    regularState.entries.firm = [{ shareOfIncome: 40000, tds: 500 }];
    regularState.entries.foreign = [{ country: 'Canada', grossForeignIncome: 25000, foreignTaxPaid: 300 }];
    regularState.entries.exempt = [{ type: 'Income from Old Home', grossIncome: 15000, relatedExpenses: 0 }];
    regularState.lossSetOff.agriculture = { broughtForward: 5000, setOffCurrentYear: 90000 }; // invalid > 35000 while agriculture active
    regularState.donations = [{ category: 'As-Sunnah Foundation', institute: 'As-Sunnah Foundation', amount: 12000 }];
    regularState.payment.grossTaxBeforeRebate = 15000;
    saveRegular();
  `);

  // Baseline assertions with everything active
  assert.equal(rt.run<number>(`rSummary().income`), 500000 - 30000 + 10000 + 40000 + 25000 + 15000);
  assert.equal(rt.run<number>(`rSummary().tds`), 800 + 1200 + 500);
  assert.equal(rt.run<number>(`rAgriU41LiabilityTotal()`), 3000);
  assert.equal(rt.run<boolean>(`rHasUnknownEmploymentValuation()`), true);
  assert.equal(rt.run<number>(`rDonationTotal()`), 12000);
  assert.equal(rt.run<boolean>(`rValidateIncome().valid`), false);

  // 1a. Unchecking 'employment' -> confirm copy is non-destructive -> Cancel changes nothing
  rt.emitDocEvent('change', { target: { dataset: { rhead: 'employment' }, checked: false } });
  const empConfirm = rt.run<{ kind: string; title: string; message: string; confirmLabel: string }>(`ui.rConfirm`);
  assert.equal(empConfirm.kind, 'uncheck-head');
  assert.match(empConfirm.message, /exclude and hide/i);
  assert.match(empConfirm.message, /remain saved/i);
  assert.equal(/\b(remove|clear|delete)\b/i.test(empConfirm.message + ' ' + empConfirm.confirmLabel), false);
  rt.run(`regularClick('r-confirm-cancel', '')`);
  assert.equal(rt.run<boolean>(`regularState.assessment.heads.includes('employment')`), true, 'Cancel preserves checked head');
  assert.equal(rt.run<number>(`regularState.entries.employment.length`), 1);

  // 1b. Confirm 'Hide & uncheck' for employment & agriculture -> entries + claims + loss preserved, totals/validation exclude them
  rt.emitDocEvent('change', { target: { dataset: { rhead: 'employment' }, checked: false } });
  rt.run(`regularClick('r-confirm-ok', '')`);
  rt.emitDocEvent('change', { target: { dataset: { rhead: 'agriculture' }, checked: false } });
  rt.run(`regularClick('r-confirm-ok', '')`);

  assert.deepEqual(Array.from(rt.run<string[]>(`regularState.assessment.heads`)), ['financialAssets']);
  assert.equal(rt.run<number>(`regularState.entries.employment.length`), 1, 'employment entry preserved in draft');
  assert.equal(rt.run<number>(`regularState.entries.financialAssets[0].claim.claimedAmount`), 1200, 'inline claim preserved');
  assert.equal(rt.run<number>(`regularState.entries.employment[0].ledgerClaims[0].saved.amount`), 800, 'ledgerClaim preserved');
  assert.equal(rt.run<number>(`regularState.entries.agriculture.length`), 2, 'agriculture entries preserved');
  assert.equal(rt.run<number>(`regularState.lossSetOff.agriculture.setOffCurrentYear`), 90000, 'agriculture lossSetOff preserved');

  assert.equal(rt.run<number>(`rHeadSignedTotal('employment')`), 0, 'inactive employment excluded from signed total');
  assert.equal(rt.run<number>(`rAgriU41LiabilityTotal()`), 0, 'inactive agriculture excludes u/s 41(6) liability');
  assert.equal(rt.run<boolean>(`rHasUnknownEmploymentValuation()`), false, 'inactive employment clears unknown vehicle valuation block');
  assert.equal(rt.run<number>(`rLossTotals().currentLoss`), 0, 'inactive agriculture excluded from rLossTotals');
  assert.equal(rt.run<number>(`rLossTotals().setOff`), 0);
  assert.equal(rt.run<boolean>(`rLossTotals().hasInvalidSetOff`), false);
  assert.equal(rt.run<boolean>(`rValidateIncome().valid`), true, 'inactive invalid employment/agriculture issues excluded from rValidateIncome');
  assert.equal(rt.run<number>(`rSummary().income`), 10000 + 40000 + 25000 + 15000);
  assert.equal(rt.run<number>(`rSummary().tds`), 1200 + 500);
  assert.equal(rt.run<boolean>(`rLedgerRows().some(r => r.cat === 'employment' || r.cat === 'agriculture')`), false, 'Ledger hides inactive head claims');
  assert.equal(rt.run<string>(`rReturnPage()`).includes('EMP-CH-1'), false);

  // 2. Uncheck supplementary 'firm' (Cancel -> Confirm), switch resident='Non Resident' (foreign), exempt='No', donation6='No'
  rt.emitDocEvent('change', { target: { dataset: { rbool: 'firm' }, checked: false } });
  rt.run(`regularClick('r-confirm-cancel', '')`);
  assert.equal(rt.run<boolean>(`regularState.assessment.firm`), true);

  rt.emitDocEvent('change', { target: { dataset: { rbool: 'firm' }, checked: false } });
  rt.run(`regularClick('r-confirm-ok', '')`);
  rt.run(`regularInputChange({ dataset: { rbind: 'assessment.resident' }, value: 'Non Resident', type: 'select-one', tagName: 'SELECT' })`);
  rt.run(`regularState.assessment.country = 'Canada';`);
  rt.run(`regularInputChange({ dataset: { rbind: 'assessment.exempt' }, value: 'No', type: 'radio', tagName: 'INPUT' })`);
  rt.run(`regularClick('r-confirm-ok', '')`);
  rt.run(`regularInputChange({ dataset: { rbind: 'assessment.donation6' }, value: 'No', type: 'radio', tagName: 'INPUT' })`);

  assert.equal(rt.run<boolean>(`regularState.assessment.foreign`), false, 'Resident->Non Resident clears stale foreign toggle while preserving entries');
  assert.equal(rt.run<boolean>(`rHeadKeys().includes('foreign')`), false, 'Non Resident excludes foreign from active rHeadKeys');
  assert.equal(rt.run<number>(`rDonationTotal()`), 0, 'donation6=No excludes donations from rDonationTotal');
  assert.equal(rt.run<string>(`rReturnPage()`).includes('Not claimed in Assessment'), true, 'Return View shows Not claimed in Assessment for donation6=No');
  assert.equal(rt.run<number>(`rSummary().income`), 10000);
  assert.equal(rt.run<number>(`rSummary().tds`), 1200);
  assert.equal(rt.run<number>(`regularState.entries.firm.length`), 1, 'firm entry preserved');
  assert.equal(rt.run<number>(`regularState.entries.foreign.length`), 1, 'foreign entry preserved');
  assert.equal(rt.run<number>(`regularState.entries.exempt.length`), 1, 'exempt entry preserved');
  assert.equal(rt.run<number>(`regularState.donations.length`), 1, 'donation entry preserved');

  // 3. Switch taxable='Yes' -> 'No': Cancel preserves Yes; Confirm sets taxable='No' while preserving heads, bools & all entries
  rt.run(`regularInputChange({ dataset: { rbind: 'assessment.taxable' }, value: 'No', type: 'radio', tagName: 'INPUT' })`);
  const taxNoConfirm = rt.run<{ kind: string; message: string; confirmLabel: string }>(`ui.rConfirm`);
  assert.equal(taxNoConfirm.kind, 'taxable-no');
  assert.match(taxNoConfirm.message, /exclude and hide/i);
  assert.equal(/\b(remove|clear|delete)\b/i.test(taxNoConfirm.message + ' ' + taxNoConfirm.confirmLabel), false);
  rt.run(`regularClick('r-confirm-cancel', '')`);
  assert.equal(rt.run<string>(`regularState.assessment.taxable`), 'Yes');

  rt.run(`regularInputChange({ dataset: { rbind: 'assessment.taxable' }, value: 'No', type: 'radio', tagName: 'INPUT' })`);
  rt.run(`regularClick('r-confirm-ok', '')`);
  assert.equal(rt.run<string>(`regularState.assessment.taxable`), 'No');
  assert.deepEqual(Array.from(rt.run<string[]>(`regularState.assessment.heads`)), ['financialAssets']);
  assert.equal(rt.run<number>(`rSummary().income`), 0);
  assert.equal(rt.run<number>(`rSummary().tds`), 0);
  assert.equal(rt.run<boolean>(`rValidateAssessment().valid`), true);

  // 4. Reload persisted storage and re-enable all switches -> 100% restoration!
  const persistedReg = rt.mem.get('corporate-ereturn-regular-v2')!;
  const rtReload = loadRev10IndividualRuntime({
    year: '2026-2027',
    draftId: 'd-nondestructive',
    initialStorage: { 'corporate-ereturn-regular-v2': persistedReg },
  });
  rtReload.run(`
    regularInputChange({ dataset: { rbind: 'assessment.taxable' }, value: 'Yes', type: 'radio', tagName: 'INPUT' });
    regularInputChange({ dataset: { rbind: 'assessment.exempt' }, value: 'Yes', type: 'radio', tagName: 'INPUT' });
    regularInputChange({ dataset: { rbind: 'assessment.donation6' }, value: 'Yes', type: 'radio', tagName: 'INPUT' });
    regularInputChange({ dataset: { rbind: 'assessment.resident' }, value: 'Resident', type: 'select-one', tagName: 'SELECT' });
  `);
  rtReload.emitDocEvent('change', { target: { dataset: { rhead: 'employment' }, checked: true } });
  rtReload.emitDocEvent('change', { target: { dataset: { rhead: 'agriculture' }, checked: true } });
  rtReload.emitDocEvent('change', { target: { dataset: { rbool: 'firm' }, checked: true } });
  rtReload.emitDocEvent('change', { target: { dataset: { rbool: 'foreign' }, checked: true } });

  assert.equal(rtReload.run<number>(`rSummary().income`), 500000 - 30000 + 10000 + 40000 + 25000 + 15000, 'full income restored after reload + re-enable');
  assert.equal(rtReload.run<number>(`rSummary().tds`), 800 + 1200 + 500, 'full inline + ledgerClaims + firm TDS restored');
  assert.equal(rtReload.run<number>(`rAgriU41LiabilityTotal()`), 3000, 'u/s 41(6) liability restored');
  assert.equal(rtReload.run<boolean>(`rHasUnknownEmploymentValuation()`), true, 'vehicle flag restored');
  assert.equal(rtReload.run<number>(`rDonationTotal()`), 12000, 'donation total restored');
  assert.equal(rtReload.run<number>(`rLossTotals().setOff`), 90000, 'lossSetOff restored');

  // 5. Explicit Remove button still removes only the targeted entry index
  rtReload.run(`regularClick('r-remove-entry', 'agriculture|0')`);
  assert.equal(rtReload.run<number>(`regularState.entries.agriculture.length`), 1);
  assert.equal(rtReload.run<number>(`rAgriU41LiabilityTotal()`), 0);
  assert.equal(rtReload.run<number>(`regularState.entries.agriculture[0].salesProceed`), 50000);
});

test('Rev10 separates reduced-rate Salary (97,000 taxable / 7,600 exempt) and all 5 reduced-rate category exemptions cleanly', () => {
  const rt = loadRev10IndividualRuntime({ year: '2026-2027', draftId: 'd-reduced-5' });
  rt.run(`
    Object.assign(regularState.assessment, {
      scheme: 'Self',
      period: 'July-June',
      resident: 'Resident',
      location: 'Dhaka North City Corporation',
      taxpayerName: 'SRO Parity User',
      tin: '556677889900',
      taxable: 'Yes',
      exempt: 'No',
      donation6: 'No',
      heads: ['employment', 'business', 'capitalGain', 'financialAssets', 'otherSources'],
    });
    regularState.entries.employment = [
      { type: 'Salary Subject to Reduced Tax Rate', taxableIncome: 97000, exemptIncome: 7600, tds: 400 },
    ];
    regularState.entries.business = [
      { businessCategory: 'Income Subject to Reduced Tax Rate', turnover: 1000, costOfGoodsSold: 400, exemptIncome: 100 },
    ];
    regularState.entries.capitalGain = [
      { type: 'Gain subject to reduced tax rate', saleProceeds: 5000, acquisitionCost: 2000, exemptIncome: 300 },
    ];
    regularState.entries.financialAssets = [
      { type: 'Income Subject to Reduced Tax Rate', grossAmountReceived: 1000, relatedExpenses: 150, exemptIncome: 100 },
    ];
    regularState.entries.otherSources = [
      { type: 'Income Subject to Reduced Tax Rate', grossAmountReceived: 2000, relatedExpenses: 500, exemptIncome: 250 },
    ];
    regularState.payment.taxRegular = 1200;
    saveRegular();
  `);

  const sum = rt.run<{ income: number; taxableIncome: number; exemptIncome: number; tds: number }>(`rSummary()`);
  assert.equal(sum.taxableIncome, 97000 + 500 + 2700 + 750 + 1250);
  assert.equal(sum.exemptIncome, 7600 + 100 + 300 + 100 + 250);
  assert.equal(sum.income, sum.taxableIncome + sum.exemptIncome);
  assert.equal(sum.tds, 400);

  const incomeHtml = rt.run<string>(`rIncomePage()`);
  assert.equal(incomeHtml.includes('data-r-exempt-total'), true, 'Income stage displays Tax-exempt income subtotal when reduced-rate exemptions exist even if assessment.exempt=No');
  assert.equal(incomeHtml.includes('8,350'), true);
  assert.equal(incomeHtml.includes('1,02,200') || incomeHtml.includes('102,200'), true);

  const returnHtml = rt.run<string>(`rReturnPage()`);
  assert.equal(returnHtml.includes('Tax-exempt income subtotal'), true);
  assert.equal(returnHtml.includes('8,350'), true);
});

test('Section H Rev10 parity fixtures: FA 2026 thresholds, wealth cash basis, Firm/AoP, tobacco, u/s 41+56, Sec 86 cap/dedup, 105 banks, Barishal 23 circles', () => {
  const rt = loadRev10IndividualRuntime({ year: '2026-2027', draftId: 'sec-h-parity' });

  // 1. FA 2026 category thresholds + dual-key guardianDependentCount
  assert.equal(rt.run<number>(`(() => { regularState.assessment = { ...regularState.assessment, resident: 'Resident', womanOrSenior65: true, freedomFighter: false, disabilityOrThirdGender: false, guardianOfDisabled: false }; return rComputeIndividualTax(regularState).zeroRateThreshold; })()`), 450000);
  assert.equal(rt.run<number>(`(() => { regularState.assessment = { ...regularState.assessment, womanOrSenior65: false, disabilityOrThirdGender: true }; return rComputeIndividualTax(regularState).zeroRateThreshold; })()`), 525000);
  assert.equal(rt.run<number>(`(() => { regularState.assessment = { ...regularState.assessment, disabilityOrThirdGender: false, freedomFighter: true, guardianOfDisabled: true, guardianDependentCount: 2 }; return rComputeIndividualTax(regularState).zeroRateThreshold; })()`), 650000);

  // 2. Wealth Source of Fund cash basis excludes net non-cash employment benefits (418,002 -> 400,000)
  const cashFund = rt.run<number>(`(() => {
    regularState.assessment = { ...regularState.assessment, taxable: 'Yes', heads: ['employment'], exemption: 'No', freedomFighter: false, guardianOfDisabled: false };
    regularState.entries.employment = [{
      type: 'Private/Other than Government Pay Scale',
      basicSalary: 400000,
      nonCashRentFree: true, rentFreeValue: 7878,
      nonCashConcessional: true, concessionalValue: 7878, concessionalRentPaid: 77,
      nonCashOther: true, otherNonCashValue: 2323,
    }];
    return rWealthSummary().declaredIncome;
  })()`);
  assert.equal(cashFund, 400000);

  // 3. Firm (44,549,049) & AoP (59,696,999) auto share formula
  assert.equal(rt.run<number>(`rEntryGross('firm', { totalEntityIncome: 89098098, ownRemuneration: 898780, otherRemuneration: 898780, sharePercent: 50 })`), 44549049);
  assert.equal(rt.run<number>(`rEntryGross('aop', { totalEntityIncome: 89099999, ownRemuneration: 89099999, otherRemuneration: 89099999, sharePercent: 33 })`), 59696999);

  // 4. Agriculture u/s 41(6) + Business u/s 56 source-tax failure = 2,486,514 payable, zero income & zero TDS
  const u41u56 = rt.run<{ u41Liability: number; u56Liability: number; totalPayable: number | null; bizGross: number }>(`(() => {
    regularState.assessment = { ...regularState.assessment, taxable: 'Yes', heads: ['agriculture', 'business'] };
    regularState.entries.agriculture = [{ type: 'Special Agricultural Income', specialType: 'Failure of deduction, collection or Payment of Source Tax [U/S 41(6)]', tdsApplicableAmount: 1507676 }];
    regularState.entries.business = [{ businessCategory: 'Special Business Income', specialBusinessType: 'Failure of deduction, collection or Payment of Source Tax [U/S 56]', tdsApplicableAmount: 150000 }];
    const pt = rPaymentTotals();
    return { u41Liability: pt.u41Liability, u56Liability: pt.u56Liability, totalPayable: pt.totalPayable, bizGross: rEntryGross('business', regularState.entries.business[0]) };
  })()`);
  assert.equal(u41u56.u41Liability, 2261514);
  assert.equal(u41u56.u56Liability, 225000);
  assert.equal(u41u56.bizGross, 0);
  assert.ok(u41u56.totalPayable !== null && u41u56.totalPayable >= 2486514);

  // 5. Tobacco 2.5% surcharge (903,133 * 2.5% = 22,578)
  const tobaccoSur = rt.run<number>(`(() => {
    regularState.assessment = { ...regularState.assessment, taxable: 'Yes', heads: ['business'] };
    regularState.entries.business = [{ businessCategory: 'Manufacturing of Tobacco Products', netIncome: 903133 }];
    return rComputeIndividualTax(regularState).derivedTobaccoSurcharge;
  })()`);
  assert.equal(tobaccoSur, 22578);

  // 6. Sec 86 cross-head proof dedup (Certificate 75 counted once) & ledgerAvailable cap (100/200/150 -> 100)
  const sec86Tds = rt.run<number>(`(() => {
    regularState.assessment = { ...regularState.assessment, taxable: 'Yes', heads: ['employment', 'otherSources', 'financialAssets'] };
    regularState.entries.employment = [{ type: 'Private/Other than Government Pay Scale', basicSalary: 100000, ledgerClaims: [{ saved: { documentType: 'TDS Certificate', reference: 'CERT-75', documentAmount: 75, amount: 75 } }] }];
    regularState.entries.otherSources = [{ type: 'Royalty', netIncome: 5000, claim: { purpose: 'Royalties [ Section-91]', incomeType: 'Royalty', documentType: 'TDS Certificate', reference: 'cert-75', documentAmount: 75, claimedAmount: 75 } }];
    regularState.entries.financialAssets = [{ type: 'Interest/Profit (Bank/FI)', grossInterest: 1000, claim: { purpose: 'Bank/FI Interest/Profit', incomeType: 'Interest/Profit (Bank/FI)', documentType: 'iBAS++', reference: 'IBAS-100', documentAmount: 200, ledgerAvailable: 100, claimedAmount: 150 } }];
    return rSummary().tds;
  })()`);
  assert.equal(sec86Tds, 175);

  // 7. 105 Bank/FI, Barishal 23 circles, renamed Payment & Transaction History heading, Return View toggles
  assert.equal(rt.run<number>(`regularBankOptions.length`), 105);
  assert.equal(rt.run<number>(`regularLoanBankOptions.length`), 104);
  assert.equal(rt.run<boolean>(`regularLoanBankOptions.includes('Bangladesh Post Office (Savings Bank)')`), false);
  assert.equal(rt.run<number>(`rGetCirclesForZone('Barishal').length`), 23);
  assert.equal(rt.run<string>(`rLedgerPage()`).includes('Payment &amp; Transaction History'), true);
  assert.equal(rt.run<string>(`rReturnPage()`).includes('data-er-return-view-controls'), true);
});

test('Final 8 Rev10 parity micro-gaps: Land-only disable, 104-bank borrowing, U/S 56 form, Firm/AoP share split, Benevolent scalar, legacyOther, Short/BN return view, ait154 Zone->Circle', () => {
  const rt = loadRev10IndividualRuntime({ year: '2026-2027', draftId: 'sec-h-micro-8' });

  // 1. Non-Agricultural Property Land-only disables floorArea & floorUnit
  const landHtml = rt.run<string>(`(() => {
    regularState.assets.nonAgriculturalProperty = [{ propertyType: 'Vacant Land', area: 5 }];
    return rAssetsPage();
  })()`);
  assert.match(landHtml, /<input[^>]*disabled[^>]*data-rbind="assets\.nonAgriculturalProperty\.0\.floorArea"/);
  assert.match(landHtml, /<input[^>]*disabled[^>]*data-rbind="assets\.nonAgriculturalProperty\.0\.floorUnit"/);

  const flatHtml = rt.run<string>(`(() => {
    regularState.assets.nonAgriculturalProperty = [{ propertyType: 'Residential Flat', area: 1200 }];
    return rAssetsPage();
  })()`);
  assert.doesNotMatch(flatHtml, /<input[^>]*disabled[^>]*data-rbind="assets\.nonAgriculturalProperty\.0\.floorArea"/);
  assert.doesNotMatch(flatHtml, /<input[^>]*disabled[^>]*data-rbind="assets\.nonAgriculturalProperty\.0\.floorUnit"/);

  // 2. Institutional Liabilities (Banks / FIs) uses 104-bank dropdown excl. Bangladesh Post Office
  const loanField = rt.run<{ type: string; optionsCount: number; hasPostOffice: boolean }>(`(() => {
    const sec = regularAssetSections.find(x => x.key === 'outsideBusinessLiabilities');
    const f = sec.fields.find(x => x[1] === 'institution');
    return { type: f[2], optionsCount: f[3].length, hasPostOffice: f[3].includes('Bangladesh Post Office (Savings Bank)') };
  })()`);
  assert.equal(loanField.type, 'select');
  assert.equal(loanField.optionsCount, 104);
  assert.equal(loanField.hasPostOffice, false);

  // 3. Business U/S 56 dedicated sub-form renders repeatable table (and omits full P&L turnover)
  const u56Keys = rt.run<string[]>(`rIncomeSchema('business', '', { businessCategory: 'Special Business Income', specialBusinessType: 'Failure of deduction, collection or Payment of Source Tax [U/S 56]' }).map(f => f[1])`);
  assert.equal(u56Keys.includes('turnover'), false);
  const u56TableHtml = rt.run<string>(`rBizU56TableHtml({ businessCategory: 'Special Business Income', specialBusinessType: 'Failure of deduction, collection or Payment of Source Tax [U/S 56]', u56Rows: [{ headOfExpenses: 'Contractor bill', amount: 500000, tdsApplicableAmount: 150000 }] }, 0)`);
  assert.equal(u56TableHtml.includes('data-er-biz-u56-table="0"'), true);
  assert.equal(u56TableHtml.includes('Head of Expenses'), true);
  assert.equal(u56TableHtml.includes('50% of TDS'), true);
  assert.equal(u56TableHtml.includes('2,25,000'), true);

  // 4. Firm / AoP schemas expose shareTaxed & shareNotTaxed
  const firmKeys = rt.run<string[]>(`rIncomeSchema('firm', '', {}).map(f => f[1])`);
  const aopKeys = rt.run<string[]>(`rIncomeSchema('aop', '', {}).map(f => f[1])`);
  assert.ok(firmKeys.includes('shareTaxed') && firmKeys.includes('shareNotTaxed'));
  assert.ok(aopKeys.includes('shareTaxed') && aopKeys.includes('shareNotTaxed'));

  // 5. Benevolent Fund & Group Insurance renders direct scalar inputs without Add / Remove row
  const benHtml = rt.run<string>(`(() => {
    regularState.rebateEnabled = ['Approved Benevolent Fund & Group Insurance Premium'];
    regularState.rebates = {};
    return rRebatePage();
  })()`);
  assert.equal(benHtml.includes('data-er-benevolent-scalar'), true);
  assert.equal(benHtml.includes('Direct inputs'), true);
  assert.equal(benHtml.includes('Remove row'), false);
  assert.equal(benHtml.includes('Add Approved Benevolent Fund &amp; Group Insurance Premium'), false);

  // 6. Employment Summary Panel renders legacyOther footnote when legacy other allowance is > 0
  const empLegacyHtml = rt.run<string>(`rEmploymentSummaryPanel([{ type: 'Private/Other than Government Pay Scale', basicSalary: 100000, addMoreAllowances: [{ particular: 'Custom Unmapped Perk', amount: 12345 }] }])`);
  assert.equal(empLegacyHtml.includes('data-er-emp-legacy-other'), true);
  assert.equal(empLegacyHtml.includes('12,345'), true);

  // 7. Return View renders compact short view and Bengali labels when toggled
  const shortBnHtml = rt.run<string>(`(() => {
    ui.rReturnViewMode = 'short';
    ui.rReturnLang = 'bn';
    return rReturnPage();
  })()`);
  assert.equal(shortBnHtml.includes('data-er-return-short-view'), true);
  assert.equal(shortBnHtml.includes('সংক্ষিপ্ত রিটার্ন সারসংক্ষেপ'), true);
  assert.equal(shortBnHtml.includes('class="r-return-grid"'), false);

  // 8. Tax zones (exact 50), Barishal (exact 22 observed circles), legacy alias, UNVERIFIED non-Barishal, DPS 102 select, reconciled banks (no wallets), 245 countries untouched
  assert.equal(rt.run<number>(`rTaxZones.length`), 50);
  assert.equal(rt.run<number>(`rGetCirclesForZone('Taxes Zone, Barishal').length`), 23);
  assert.equal(rt.run<boolean>(`rGetCirclesForZone('Taxes Zone, Barishal').includes('Circle-01(Companies)')`), true);
  assert.equal(rt.run<boolean>(`rGetCirclesForZone('Taxes Zone, Barishal').includes('Circle-07(Salaries)')`), true);
  assert.equal(rt.run<boolean>(`rGetCirclesForZone('Taxes Zone, Barishal').includes('Circle-09')`), true);
  assert.equal(rt.run<number>(`rGetCirclesForZone('Barishal').length`), 23);
  assert.equal(rt.run<number>(`rGetCirclesForZone('Taxes zone-2, Dhaka').length`), 1);
  assert.equal(rt.run<number>(`regularDpsBankOptions.length`), 102);
  assert.equal(rt.run<number>(`regularCountryOptions.length`), 245);
  assert.equal(rt.run<boolean>(`regularBankOptions.includes('bKash')`), false);
  assert.equal(rt.run<boolean>(`regularBankOptions.includes('Alliance Finance PLC')`), true);
  assert.equal(rt.run<boolean>(`regularBankOptions.includes('The UAE-Bangladesh Investment Company Limited')`), true);
  assert.equal(rt.run<boolean>(`regularBankOptions.includes('Uttara Finance and Investments Limited')`), true);
  assert.equal(rt.run<boolean>(`regularBankOptions.includes('SFIL Finance PLC.')`), true);
  assert.equal(rt.run<boolean>(`regularBankOptions.includes('Other Financial Institutes')`), true);
  assert.equal(rt.run<boolean>(`regularDonationBankOptions.includes('bKash')`), true);
  assert.equal(rt.run<string>(`rResolveBankAlias('Shahjalal Bank PLC')`), 'Shahjalal Islami Bank PLC');
  assert.equal(rt.run<string>(`rebateFieldMap['Deposit Pension Scheme (DPS)'][0][2]`), 'select');
  assert.equal(rt.run<number>(`rebateFieldMap['Deposit Pension Scheme (DPS)'][0][3].length`), 102);
  const ait154Html = rt.run<string>(`(() => {
    regularState.payment.ledgerItems = [{ kind: 'ait154', draft: { zone: 'Taxes Zone, Barishal', circle: 'Circle-07(Salaries)' }, saved: null }];
    return extFields('payment.ledgerItems.0.draft', extKinds.ait154.fields);
  })()`);
  assert.equal(ait154Html.includes('<option value="Taxes Zone, Barishal" selected>Taxes Zone, Barishal</option>'), true);
  assert.equal(ait154Html.includes('<option value="Circle-07(Salaries)" selected>Circle-07(Salaries)</option>'), true);
  assert.equal(ait154Html.includes('<option value="Circle-09"'), true);
  const nonBarishalHtml = rt.run<string>(`(() => {
    regularState.payment.ledgerItems = [{ kind: 'ait154', draft: { zone: 'Taxes zone-2, Dhaka', circle: 'Legacy Circle X' }, saved: null }];
    return extFields('payment.ledgerItems.0.draft', extKinds.ait154.fields);
  })()`);
  assert.equal(nonBarishalHtml.includes('UNVERIFIED'), true);
  assert.equal(nonBarishalHtml.includes('<option value="Legacy Circle X" selected>Legacy Circle X</option>'), true);

  // 9. Navigation label renamed to Payment & Transaction History, grouped summary strip, Section 173, u/s 56 exclusion, and Print button
  assert.equal(rt.run<string>(`regularSteps.find(s => s[0] === 'ledger')[1]`), 'Payment & Transaction History');
  assert.equal(rt.run<string>(`extKinds.returnPayment.label`).includes('Section 173'), true);
  assert.equal(rt.run<boolean>(`rSimDocsBarHtml().includes('data-act="r-print-return"')`), true);
  const groupedLedgerHtml = rt.run<string>(`(() => {
    regularState.assessment = { ...regularState.assessment, taxable: 'Yes', heads: ['business'] };
    regularState.entries.business = [{ businessCategory: 'Special Business Income', specialBusinessType: 'Failure of deduction, collection or Payment of Source Tax [U/S 56]', tdsApplicableAmount: 100000, tds: 5000 }];
    regularState.payment.advanceTax = 2000;
    regularState.payment.taxPaidWithReturn = 3000;
    regularState.payment.refundAdjustment = 500;
    return rLedgerPage();
  })()`);
  assert.equal(groupedLedgerHtml.includes('data-er-ledger-groups'), true);
  assert.equal(groupedLedgerHtml.includes('Source tax (u/s 86)'), true);
  assert.equal(groupedLedgerHtml.includes('Tax paid with return (u/s 173)'), true);
  assert.equal(groupedLedgerHtml.includes('2,000'), true);
  assert.equal(groupedLedgerHtml.includes('3,000'), true);
  assert.equal(groupedLedgerHtml.includes('500'), true);
  assert.equal(rt.run<boolean>(`rLedgerRows().some(r => r.cat === 'business')`), false, 'Business U/S 56 must never appear as a creditable TDS row');
});

test('Rev10 historical demo bridge shows strictly for designated demo TIN and displays previousNetWealthSource provenance', () => {
  const histEnv = {
    version: 1,
    snapshotsByYear: {
      '2023-2024': {
        assessmentYear: '2023-2024',
        returnId: 'SIM-2023-RETURN',
        incomeSummary: { grossIncome: 1200000 },
        taxSummary: { netTaxLiability: 85000, creditsBeforeSettlement: 71000, refundAtSubmission: 0 },
        wealthSnapshot: { netWealth: 2280000 },
        ledgerTransactions: Array.from({ length: 6 }, () => ({ includedAmount: 1 })),
      },
      '2024-2025': {
        assessmentYear: '2024-2025',
        returnId: 'SIM-2024-RETURN',
        incomeSummary: { grossIncome: 1570000 },
        taxSummary: { netTaxLiability: 90000, creditsBeforeSettlement: 93000, refundAtSubmission: 3000 },
        wealthSnapshot: { netWealth: 2900000 },
        ledgerTransactions: [
          ...Array.from({ length: 7 }, () => ({ includedAmount: 1 })),
          { includedAmount: 0 },
        ],
      },
      '2025-2026': {
        assessmentYear: '2025-2026',
        returnId: 'SIM-2025-RETURN',
        incomeSummary: { grossIncome: 1940000 },
        taxSummary: { netTaxLiability: 137000, creditsBeforeSettlement: 137000, refundAtSubmission: 0 },
        wealthSnapshot: { netWealth: 3600000 },
        ledgerTransactions: Array.from({ length: 14 }, () => ({ includedAmount: 1 })),
      },
    },
  };

  // 1. Designated individual demo account sees 3-year read-only bridge
  const rtDemo = loadRev10IndividualRuntime({
    year: '2026-2027',
    draftId: 'demo-2026-2027',
    initialStorage: {
      'ereturn-account-session-v1': JSON.stringify({
        version: 1,
        accountType: 'individual',
        taxpayerTin: '482910374652',
        taxpayerName: 'Nasim Rahman',
      }),
      'ereturn-individual-historical-v1': JSON.stringify(histEnv),
    },
  });
  const demoLedgerHtml = rtDemo.run<string>(`rLedgerPage()`);
  assert.equal(demoLedgerHtml.includes('data-er-rev10-historical'), true);
  assert.equal(demoLedgerHtml.includes('Previous returns'), true);
  assert.equal(demoLedgerHtml.includes('r-hist-ay-filter'), true);
  assert.equal(demoLedgerHtml.includes('All years'), true);
  assert.equal(demoLedgerHtml.includes('SIM-2023-RETURN'), true);
  assert.equal(demoLedgerHtml.includes('SIM-2025-RETURN'), true);
  assert.equal(demoLedgerHtml.includes('Empty category states:'), false);
  assert.equal(demoLedgerHtml.includes('482910374652'), false);

  // 2. previousNetWealthSource provenance badge renders only when set
  assert.equal(rtDemo.run<string>(`rAssetsPage()`).includes('data-er-prev-wealth-source'), false);
  const assetsWithSource = rtDemo.run<string>(`(() => {
    regularState.previousNetWealth = 3600000;
    regularState.previousNetWealthSource = 'SIM-2025-RETURN';
    return rAssetsPage();
  })()`);
  assert.equal(assetsWithSource.includes('data-er-prev-wealth-source'), true);
  assert.equal(assetsWithSource.includes('SIM-2025-RETURN'), true);

  // 3. Non-demo individual TIN & company accounts NEVER see historical demo bridge
  const rtNonDemo = loadRev10IndividualRuntime({
    year: '2026-2027',
    draftId: 'd-other',
    initialStorage: {
      'ereturn-account-session-v1': JSON.stringify({
        version: 1,
        accountType: 'individual',
        taxpayerTin: '999988887777',
      }),
      'ereturn-individual-historical-v1': JSON.stringify(histEnv),
    },
  });
  assert.equal(rtNonDemo.run<string>(`rLedgerPage()`).includes('data-er-rev10-historical'), false);

  const rtCompany = loadRev10IndividualRuntime({
    year: '2026-2027',
    draftId: 'd-comp',
    initialStorage: {
      'ereturn-account-session-v1': JSON.stringify({
        version: 1,
        accountType: 'company',
        companyTin: '819203746512',
      }),
      'ereturn-individual-historical-v1': JSON.stringify(histEnv),
    },
  });
  assert.equal(rtCompany.run<string>(`rLedgerPage()`).includes('data-er-rev10-historical'), false);

  // 4. Corrupt historical JSON fails silently without breaking rLedgerPage
  const rtCorrupt = loadRev10IndividualRuntime({
    year: '2026-2027',
    draftId: 'd-corrupt',
    initialStorage: {
      'ereturn-account-session-v1': JSON.stringify({
        version: 1,
        accountType: 'individual',
        taxpayerTin: '482910374652',
      }),
      'ereturn-individual-historical-v1': '{broken-json',
    },
  });
  assert.equal(rtCorrupt.run<string>(`rLedgerPage()`).includes('data-er-rev10-historical'), false);
});

test('Exact 57 ordered salary particulars match Section A with Bangla New Year Allowance at row 29', () => {
  const rt = loadRev10IndividualRuntime({ year: '2026-2027', draftId: 'd-emp-57-exact' });
  const labels = rt.run<string[]>(`rEmploymentSummaryParticularRows.map(r => r[1])`);
  assert.equal(labels.length, 57);
  assert.equal(labels[0], 'Basic Pay');
  assert.equal(labels[1], 'House Rent Allowance');
  assert.equal(labels[2], 'Medical Allowance');
  assert.equal(labels[3], 'Conveyance Allowance');
  assert.equal(labels[4], 'Festival Allowance');
  assert.equal(labels[5], 'Special Benefit/Dearness Allowance');
  assert.equal(labels[28], 'Bangla New Year Allowance'); // row 29 (1-based)
  assert.equal(labels[52], 'Arrear Pay');
  assert.equal(labels[53], 'Deemed Income for Rent Free Accommodation');
  assert.equal(labels[54], 'Deemed Income for Free/Concessional Accommodation');
  assert.equal(labels[55], 'Deemed Income for Transport Facility');
  assert.equal(labels[56], 'Deemed Income for Other Non-Cash Benefit');
});

test('Section 86 parent-employer available cap blocks 150 > 100, 101 > 100, and 60+60 > 100 while allowing 100 <= 100', () => {
  const rt = loadRev10IndividualRuntime({ year: '2026-2027', draftId: 'd-s86-parent-cap' });
  rt.run(`
    regularState = freshRegular();
    regularState.assessment.taxable = 'Yes';
    regularState.assessment.heads = ['employment'];
    regularState.entries.employment = [
      {
        type: 'Government Pay Scale (Payment through iBAS++)',
        officeName: 'Office A',
        basicSalary: 100000,
        ledgerAvailable: 100,
        ledgerClaims: [
          { draft: { authority: 'iBAS++', documentType: 'Certificate', reference: 'CAP-150', date: '2026-08-01', documentAmount: 200, amount: 150 }, saved: null },
        ],
      },
      {
        type: 'Government Pay Scale (Payment through iBAS++)',
        officeName: 'Office B',
        basicSalary: 100000,
        ledgerAvailable: 100,
        ledgerClaims: [
          { draft: { authority: 'iBAS++', documentType: 'Certificate', reference: 'CAP-100', date: '2026-08-02', documentAmount: 200, amount: 100 }, saved: null },
        ],
      },
    ];
    regularClick('ext-save-source', 'employment|0|0');
  `);
  // 150 > parent available 100 must be rejected
  assert.equal(rt.run<unknown>(`regularState.entries.employment[0].ledgerClaims[0].saved`), null);

  // 101 > 100 must be rejected
  rt.run(`
    regularState.entries.employment[0].ledgerClaims[0].draft.amount = 101;
    regularClick('ext-save-source', 'employment|0|0');
  `);
  assert.equal(rt.run<unknown>(`regularState.entries.employment[0].ledgerClaims[0].saved`), null);

  // 100 <= 100 on Office B succeeds (independent employer cap)
  rt.run(`regularClick('ext-save-source', 'employment|1|0');`);
  assert.equal(rt.run<number>(`regularState.entries.employment[1].ledgerClaims[0].saved.amount`), 100);

  // Aggregate sibling claims 60 + 60 > 100 on Office A must block the second 60
  rt.run(`
    regularState.entries.employment[0].ledgerClaims = [
      { draft: { authority: 'iBAS++', documentType: 'Certificate', reference: 'SIB-60A', date: '2026-08-03', documentAmount: 100, amount: 60 }, saved: null },
      { draft: { authority: 'iBAS++', documentType: 'Certificate', reference: 'SIB-60B', date: '2026-08-04', documentAmount: 100, amount: 60 }, saved: null },
    ];
    regularClick('ext-save-source', 'employment|0|0');
    regularClick('ext-save-source', 'employment|0|1');
  `);
  assert.equal(rt.run<number>(`regularState.entries.employment[0].ledgerClaims[0].saved.amount`), 60);
  assert.equal(rt.run<unknown>(`regularState.entries.employment[0].ledgerClaims[1].saved`), null);
  assert.equal(rt.run<number>(`rSummary().tds`), 160);
});

test('Cross-head proof deduplication counts identical certificate once in BOTH rSummary and rLedgerRows, while distinct issuers sharing ref "1" both count', () => {
  const rt = loadRev10IndividualRuntime({ year: '2026-2027', draftId: 'd-proof-dedup' });
  rt.run(`
    regularState = freshRegular();
    regularState.assessment.taxable = 'Yes';
    regularState.assessment.heads = ['employment', 'otherSources'];
    regularState.entries.employment = [
      {
        type: 'Private/Other than Government Pay Scale',
        employerName: 'Acme Corp',
        basicSalary: 500000,
        ledgerClaims: [
          {
            draft: {},
            saved: { authority: 'Issuer X', documentType: 'Certificate', reference: 'DUP-75', date: '2026-08-10', documentAmount: 75, amount: 75, sourceType: 'Private/Other than Government Pay Scale' },
          },
          {
            draft: {},
            saved: { authority: 'Issuer Alpha', documentType: 'Certificate', reference: '1', date: '2026-08-11', documentAmount: 40, amount: 40, sourceType: 'Private/Other than Government Pay Scale' },
          },
        ],
      },
    ];
    regularState.entries.otherSources = [
      {
        type: 'Any Other Income',
        grossAmountReceived: 1000,
        ledgerClaims: [
          {
            draft: {},
            saved: { authority: 'Issuer X', documentType: 'Certificate', reference: 'DUP-75', date: '2026-08-10', documentAmount: 75, amount: 75, sourceType: 'Any Other Income' },
          },
          {
            draft: {},
            saved: { authority: 'Issuer Beta', documentType: 'Certificate', reference: '1', date: '2026-08-11', documentAmount: 35, amount: 35, sourceType: 'Any Other Income' },
          },
        ],
      },
    ];
  `);

  const summaryTds = rt.run<number>(`rSummary().tds`);
  const ledgerRows = rt.run<Array<{ reference: string; included: number; status: string }>>(`rLedgerRows()`);
  const ledgerIncludedSum = ledgerRows.reduce((acc, r) => acc + (Number(r.included) || 0), 0);

  // 75 (once) + 40 (Issuer Alpha ref 1) + 35 (Issuer Beta ref 1) = 150
  assert.equal(summaryTds, 150);
  assert.equal(ledgerIncludedSum, 150);
  const dupRows = ledgerRows.filter((r) => r.reference === 'DUP-75');
  assert.equal(dupRows.length, 2);
  assert.equal(dupRows.filter((r) => r.included === 75).length, 1);
  assert.equal(dupRows.filter((r) => r.included === 0 && /Duplicate document/i.test(r.status)).length, 1);
});

test('Combined Agriculture u/s 41(6) (2,261,514) + Business u/s 56 repeatable table (225,000) = 2,486,514 payable liability', () => {
  const rt = loadRev10IndividualRuntime({ year: '2026-2027', draftId: 'd-u41-u56' });
  rt.run(`
    regularState = freshRegular();
    regularState.assessment.taxable = 'Yes';
    regularState.assessment.heads = ['agriculture', 'business'];
    regularState.entries.agriculture = [
      {
        type: 'Special Agricultural Income',
        specialType: 'Failure of deduction, collection or Payment of Source Tax [U/S 41(6)]',
        expenseAmount: 5000000,
        tdsApplicableAmount: 1507676,
      },
    ];
    regularState.entries.business = [
      {
        businessCategory: 'Special Business Income',
        specialBusinessType: 'Failure of deduction, collection or Payment of Source Tax [U/S 56]',
        u56Rows: [
          { headOfExpenses: 'Contractor payment', amount: 1000000, tdsApplicableAmount: 100000 },
          { headOfExpenses: 'Supplier payment', amount: 500000, tdsApplicableAmount: 50000 },
        ],
      },
    ];
  `);
  const totals = rt.run<{ u41Liability: number; u56Liability: number; totalPayable: number; totalPayment: number }>(`rPaymentTotals()`);
  assert.equal(totals.u41Liability, 2261514);
  assert.equal(totals.u56Liability, 225000);
  assert.equal(totals.totalPayable, 2486514);
  assert.equal(totals.totalPayment, 0);
  const payHtml = rt.run<string>(`rPaymentPage()`);
  assert.equal(payHtml.includes('id="r-agri-u41-liability"'), true);
  assert.equal(payHtml.includes('id="r-biz-u56-liability"'), true);
  assert.equal(payHtml.includes('Section 56 liability'), true);
});

test('Firm and AoP remuneration share formulas match reference fixtures', () => {
  const rt = loadRev10IndividualRuntime({ year: '2026-2027', draftId: 'd-firm-aop' });
  const firmShare = rt.run<number>(`rEntryGross('firm', { totalEntityIncome: 100000000, ownRemuneration: 1000000, otherRemuneration: 10000000, sharePercent: 48.931516 })`);
  assert.equal(firmShare, 44549049);
  const aopShare = rt.run<number>(`rEntryGross('aop', { totalEntityIncome: 100000000, ownRemuneration: 1000000, otherRemuneration: 10000000, sharePercent: 65.951684 })`);
  assert.equal(aopShare, 59696999);
});

test('Historical summary AY filter scopes rendered rows to selected assessment year', () => {
  const histEnv = {
    version: 1,
    snapshotsByYear: {
      '2023-2024': { assessmentYear: '2023-2024', returnId: 'SIM-2023-RETURN', incomeSummary: { grossIncome: 1200000 }, taxSummary: { netTaxLiability: 85000, creditsBeforeSettlement: 71000, refundAtSubmission: 0 }, wealthSnapshot: { netWealth: 2280000 }, ledgerTransactions: [] },
      '2024-2025': { assessmentYear: '2024-2025', returnId: 'SIM-2024-RETURN', incomeSummary: { grossIncome: 1570000 }, taxSummary: { netTaxLiability: 90000, creditsBeforeSettlement: 93000, refundAtSubmission: 3000 }, wealthSnapshot: { netWealth: 2900000 }, ledgerTransactions: [] },
      '2025-2026': { assessmentYear: '2025-2026', returnId: 'SIM-2025-RETURN', incomeSummary: { grossIncome: 1940000 }, taxSummary: { netTaxLiability: 137000, creditsBeforeSettlement: 137000, refundAtSubmission: 0 }, wealthSnapshot: { netWealth: 3600000 }, ledgerTransactions: [] },
    },
  };
  const rt = loadRev10IndividualRuntime({
    year: '2026-2027',
    draftId: 'd-hist-filter',
    initialStorage: {
      'ereturn-account-session-v1': JSON.stringify({ version: 1, accountType: 'individual', taxpayerTin: '482910374652' }),
      'ereturn-individual-historical-v1': JSON.stringify(histEnv),
    },
  });
  rt.run(`ui.rHistAyFilter = '2024-2025';`);
  const filteredHtml = rt.run<string>(`rDemoHistoricalSummaryHtml()`);
  assert.equal(filteredHtml.includes('SIM-2024-RETURN'), true);
  assert.equal(filteredHtml.includes('SIM-2023-RETURN'), false);
  assert.equal(filteredHtml.includes('SIM-2025-RETURN'), false);
});

test('Cross-path Section 86 dedup blocks duplicate certificate across income claims and Other source tax (both orders)', () => {
  // Order 1: employment ledger claim saved first -> ext-save-payment otherSource rejected
  const rt1 = loadRev10IndividualRuntime({ year: '2026-2027', draftId: 'd-cross-1' });
  rt1.run(`
    regularState.assessment = { ...regularState.assessment, taxable: 'Yes', heads: ['employment'] };
    regularState.entries.employment = [{
      type: 'Private/Other than Government Pay Scale',
      basicSalary: 100000,
      ledgerClaims: [{
        draft: {},
        saved: { authority: 'ACME Ltd', documentType: 'Certificate', reference: 'CERT-75', date: '2026-08-01', documentAmount: 75, amount: 75 },
      }],
    }];
    regularState.payment.ledgerItems = [{
      kind: 'otherSource',
      draft: { purpose: 'Interest of Resident [104]', authority: 'ACME Ltd', reference: 'cert-75', date: '2026-08-01', documentAmount: 75, amount: 75 },
      saved: null,
    }];
    regularClick('ext-save-payment', '0');
  `);
  assert.equal(rt1.run<unknown>(`regularState.payment.ledgerItems[0].saved`), null);
  assert.equal(rt1.run<number>(`rSummary().tds`), 75);

  // Order 2: ext-save-payment otherSource saved first -> ext-save-source on employment rejected
  const rt2 = loadRev10IndividualRuntime({ year: '2026-2027', draftId: 'd-cross-2' });
  rt2.run(`
    regularState.assessment = { ...regularState.assessment, taxable: 'Yes', heads: ['employment'] };
    regularState.entries.employment = [{
      type: 'Private/Other than Government Pay Scale',
      basicSalary: 100000,
      ledgerClaims: [{
        draft: { authority: 'ACME Ltd', documentType: 'Certificate', reference: 'CERT-75', date: '2026-08-01', documentAmount: 75, amount: 75 },
        saved: null,
      }],
    }];
    regularState.payment.ledgerItems = [{
      kind: 'otherSource',
      draft: { purpose: 'Interest of Resident [104]', authority: 'ACME Ltd', reference: 'CERT-75', date: '2026-08-01', documentAmount: 75, amount: 75 },
      saved: null,
    }];
    regularClick('ext-save-payment', '0');
    regularClick('ext-save-source', 'employment|0|0');
  `);
  assert.equal(rt2.run<unknown>(`regularState.entries.employment[0].ledgerClaims[0].saved`), null);
  assert.equal(rt2.run<number>(`rSummary().tds`), 75);

  // Distinct date with same issuer & reference is ALLOWED (75 + 75 = 150)
  const rtDate = loadRev10IndividualRuntime({ year: '2026-2027', draftId: 'd-cross-date' });
  rtDate.run(`
    regularState.assessment = { ...regularState.assessment, taxable: 'Yes', heads: ['employment'] };
    regularState.entries.employment = [{
      type: 'Private/Other than Government Pay Scale',
      basicSalary: 100000,
      ledgerClaims: [{
        draft: {},
        saved: { authority: 'ACME Ltd', documentType: 'Certificate', reference: 'CERT-75', date: '2026-08-01', documentAmount: 75, amount: 75 },
      }],
    }];
    regularState.payment.ledgerItems = [{
      kind: 'otherSource',
      draft: { purpose: 'Interest of Resident [104]', authority: 'ACME Ltd', reference: 'CERT-75', date: '2026-08-15', documentAmount: 75, amount: 75 },
      saved: null,
    }];
    regularClick('ext-save-payment', '0');
  `);
  assert.equal(rtDate.run<number>(`rSummary().tds`), 150);

  // Restored cross-path duplicate in storage: rSummary().tds === 75, ledger shows 75 + 0 included
  const rtRestored = loadRev10IndividualRuntime({ year: '2026-2027', draftId: 'd-cross-restored' });
  const recon = rtRestored.run<{ tds: number; payTotal: number; rows: Array<{ included: number | null; status: string; bucket?: string; cat: string }> }>(`(() => {
    regularState.assessment = { ...regularState.assessment, taxable: 'Yes', heads: ['employment'] };
    regularState.entries.employment = [{
      type: 'Private/Other than Government Pay Scale',
      basicSalary: 100000,
      ledgerClaims: [{
        draft: {},
        saved: { authority: 'ACME Ltd', documentType: 'Certificate', reference: 'CERT-75', date: '2026-08-01', documentAmount: 75, amount: 75 },
      }],
    }];
    regularState.payment.ledgerItems = [{
      kind: 'otherSource',
      draft: {},
      saved: { purpose: 'Interest of Resident [104]', authority: 'ACME Ltd', reference: 'CERT-75', date: '2026-08-01', documentAmount: 75, amount: 75 },
    }];
    const rows = rLedgerRows();
    return { tds: rSummary().tds, payTotal: rPaymentTotals().totalPayment, rows: rows.map(r => ({ included: r.included, status: r.status, bucket: r.bucket, cat: r.cat })) };
  })()`);
  assert.equal(recon.tds, 75);
  assert.equal(recon.payTotal, 75);
  const includedValues = Array.from(recon.rows.filter(r => r.cat !== 'payment' || r.bucket === 'source').map(r => r.included));
  assert.deepEqual(includedValues, [75, 0]);
  assert.equal(recon.rows.find(r => r.bucket === 'source')?.status, 'Duplicate document · not included');
});

test('Rev10 and TypeScript tax basis and tax values fingerprints match identically across all taxpayer status flags', () => {
  const scenarios = [
    {
      assessment: {
        year: '2026-2027',
        taxable: 'Yes',
        exempt: 'No',
        resident: 'Resident',
        location: 'Dhaka North City Corporation',
        heads: ['employment'],
      },
      entries: {
        employment: [{ type: 'Private/Other than Government Pay Scale', basicSalary: 600000 }],
      },
      payment: { taxRegular: 6300, taxSro: 1200, minimumTax: 5000 },
      previousNetWealth: 3600000,
    },
    {
      assessment: {
        year: '2026-2027',
        taxable: 'Yes',
        exempt: 'No',
        resident: 'Non Resident',
        nonResidentNationality: 'Foreigner',
        location: 'Any Other Area',
        womanOrSenior65: true,
        freedomFighter: true,
        disabilityOrThirdGender: false,
        guardianOfDisabled: true,
        guardianDependentCount: 2,
        isNewTaxpayer: true,
        investmentRebateClaim: 'Yes',
        donation6: 'Yes',
        heads: ['employment'],
      },
      entries: {
        employment: [{ type: 'Private/Other than Government Pay Scale', basicSalary: 850000 }],
      },
      payment: { taxRegular: 12000, tax163: 0, incentive: 250 },
    },
  ];

  for (let i = 0; i < scenarios.length; i++) {
    const s = scenarios[i];
    const rt = loadRev10IndividualRuntime({ year: '2026-2027', draftId: `d-fp-parity-${i}` });
    const rev = rt.run<{ basis: string; values: string }>(`(() => {
      regularState = ${JSON.stringify(s)};
      return { basis: rTaxBasisFingerprint(), values: rTaxValuesFingerprint() };
    })()`);
    assert.equal(rev.basis, computeTaxBasisFingerprint(s), `scenario ${i} basis fingerprint must match TS`);
    assert.equal(rev.values, computeTaxValuesFingerprint(s), `scenario ${i} values fingerprint must match TS`);
  }
});



// Actual Rev10 -> persisted version-2 envelope -> standalone history acceptance.
// The synthetic values are deliberately tiny, no real payments or external records.
import { buildUnifiedIndividualLedgerRows, summarizeUnifiedLedger, buildSourceEditUrl } from './payment-transaction-history.rules';
import { extractRev10TaxPaymentSummary } from './individual-revised-return.rules';
import { INDIVIDUAL_REGULAR_STORAGE_KEY } from '../../core/state/recent-drafts.rules';
test('Canonical ledger projection is identical in the active Rev10 runtime and standalone history source', () => {
  const module = readFileSync('src/app/features/individual-return/individual-ledger-projection.js', 'utf8');
  const html = readFileSync('public/corporate-ereturn-interactive-prototype-rev10.html', 'utf8');
  const inline = html.split('// BEGIN GENERATED INDIVIDUAL LEDGER PROJECTION\n')[1]?.split('// END GENERATED INDIVIDUAL LEDGER PROJECTION')[0];
  assert.equal(inline, module.replace('export function projectIndividualLedgerRows', 'function projectIndividualLedgerRows'));
});

test('Actual saved salary and unconfirmed dividend / inactive income reconcile in return, payment and standalone history', () => {
  const rt=loadRev10IndividualRuntime({year:'2026-2027',draftId:'ledger-real'});
  const types = ['Government Pay Scale (Payment through iBAS++)','Government Pay Scale (Payment not through iBAS++)','Private/Other than Government Pay Scale','Salary Subject to Reduced Tax Rate'];
  for (const type of types) {
    rt.run(`regularState.assessment={...regularState.assessment,tin:'111122223333',taxable:'Yes',heads:['employment','financialAssets']};
    regularState.entries.employment=[{type:${JSON.stringify(type)},employerName:'Synthetic employer',basicSalary:1000000,ledgerClaims:[{saved:{sourceType:${JSON.stringify(type)},documentType:'TDS Certificate',authority:'Synthetic employer',reference:'SALARY-75',date:'2026-06-30',documentAmount:75,amount:75}}]}];
    regularState.entries.financialAssets=[{type:'Dividend (Any kind)',tds:50,grossDividend:1000}];
    regularState.entries.otherSources=[{type:'Other',sourceTax:25}];
    regularState.payment={...regularState.payment,advanceTax:10};
    if(!saveRegular())throw Error('save failed');`);
    const storage={getItem:(k:string)=>rt.mem.get(k)??null,setItem:()=>{throw Error('history write')},removeItem:()=>{throw Error('history write')}};
    const stored=JSON.parse(rt.mem.get(INDIVIDUAL_REGULAR_STORAGE_KEY)!);
    assert.equal(stored.version,2);
    const result=buildUnifiedIndividualLedgerRows({storage,activeTin:'111122223333',historicalSnapshots:[],submittedRecords:[]});
    assert.equal(result.draftOptions.length,1);
    const summary=summarizeUnifiedLedger(result.rows);
    assert.equal(summary.sourceTaxCredits,75,type);
    assert.equal(rt.run<number>('rSummary().tds'),75,type);
    assert.equal(summary.totalRecognizedCredits,rt.run<number>('rPaymentTotals().totalPayment'),type);
    const key=Object.keys(stored.contexts)[0];
    const amended=extractRev10TaxPaymentSummary(key,stored.contexts[key]);
    assert.equal(amended.sourceTaxCredit,75,type);
    assert.equal(amended.totalCredits,summary.totalRecognizedCredits,type);
    assert.equal(result.rows.find(x=>x.reference==='SALARY-75')?.includedAmount,75);
    const salaryRow=result.rows.find(x=>x.reference==='SALARY-75')!;
    const editUrl=new URL(buildSourceEditUrl('http://localhost/',salaryRow,'111122223333')!);
    assert.equal(editUrl.searchParams.get('source-head'),'employment');
    assert.equal(editUrl.searchParams.get('source-index'),'0');
    assert.equal(editUrl.searchParams.get('draft'),'ledger-real');
    assert.equal(result.rows.find(x=>x.item==='Dividend (Any kind)')?.includedAmount,0);
    assert.equal(buildUnifiedIndividualLedgerRows({storage,activeTin:'999988887777',historicalSnapshots:[],submittedRecords:[]}).rows.length,0);
  }
});

import { resolveIndividualBusinessLinkage } from '../income-computation/individual-business-linkage.rules';
import { calculateIncomeComputationTotals } from '../income-computation/income-computation.rules';
import { createComputationWorkspaceData } from '../income-computation/income-computation.mock-data';
import { findSubmittedIndividualOriginal } from '../../core/state/simulated-payment.rules';
import type { SimulatedSettlementRecord } from '../../core/state/simulated-payment.rules';

test('Actual modal default context -> individual return -> Income Computation Sheet uses identical business basis, then excludes inactive business', () => {
  const rt = loadRev10IndividualRuntime({year:'2026-2027'});
  rt.run(`Object.assign(regularState.assessment,{tin:'111122223333',taxable:'Yes',heads:['business']});
    regularState.entries.business=[
      {businessCategory:'Regular Business Income',businessName:'Synthetic',turnover:750000,costOfGoodsSold:430000,netIncome:987654},
      {businessCategory:'Regular Business Income',businessName:'Loss',turnover:100000,administrativeExpenses:150000},
      {businessCategory:'Special Business Income',specialBusinessType:'Source-Tax Failure u/s 56',turnover:900000,tdsApplicableAmount:100000},
      {businessCategory:'Income Subject to Reduced Tax Rate',turnover:500000,costOfGoodsSold:100000,exemptIncome:80000}
    ]; if(!saveRegular()) throw Error('save');`);
  const storage={get length(){return rt.mem.size},key:(i:number)=>Array.from(rt.mem.keys())[i]??null,getItem:(k:string)=>rt.mem.get(k)??null,setItem:()=>{throw Error('ICS write')},removeItem:()=>{throw Error('ICS write')}};
  const options={storage,activeTin:'111122223333',assessmentYear:'2026-2027'};
  let result=resolveIndividualBusinessLinkage(options);
  assert.equal(result.origin,'draft');
  assert.equal(result.draftId,null);
  assert.equal(result.totalTurnover,1350000);
  assert.equal(result.totalNetProfit,670000);
  assert.equal(result.totalTaxableBusinessIncome,590000);
  assert.equal(result.totalTaxableBusinessIncome,rt.run<number>("regularState.entries.business.reduce((sum,e)=>sum+rEntryGross('business',e),0)"));
  const blank=createComputationWorkspaceData('ind-111122223333','Synthetic','111122223333');
  const groups=blank.groups.map(g=>({...g,rows:g.rows.map((r,i)=>({...r,amount:g.id==='separate-income'&&i===0?80000:0}))}));
  const calc=calculateIncomeComputationTotals({netProfitBeforeTax:result.totalNetProfit,groups,allowableEntertainment:0});
  assert.equal(calc.incomeFromBusiness,result.totalTaxableBusinessIncome);
  // Latest inactive context must not resurrect old declared business.
  const stored=JSON.parse(rt.mem.get(INDIVIDUAL_REGULAR_STORAGE_KEY)!);
  stored.contexts['individual|2026-2027|older']={...stored.contexts['individual|2026-2027'],updatedAt:'2000-01-01T00:00:00.000Z'};
  rt.mem.set(INDIVIDUAL_REGULAR_STORAGE_KEY,JSON.stringify(stored));
  rt.run(`regularState.assessment.heads=['employment']; if(!saveRegular()) throw Error('save');`);
  result=resolveIndividualBusinessLinkage(options);
  assert.equal(result.entries.length,0);
  assert.equal(result.totalNetProfit,0);
});

test('Actual regular return zero-due submission -> immutable business figures and source tax in ICS/history, independent of later draft edits', () => {
  const rt=loadRev10IndividualRuntime({year:'2026-2027'});
  rt.run(`Object.assign(regularState.assessment,{
    scheme:'Self',period:'July-June',resident:'Resident',location:'Dhaka North City Corporation',taxpayerName:'Synthetic individual',tin:'111122223333',taxable:'Yes',exempt:'No',donation6:'No',heads:['employment','business']});
    regularState.entries.employment=[{type:'Private/Other than Government Pay Scale',employerName:'Synthetic employer',basicSalary:100000,ledgerClaims:[{saved:{documentType:'TDS Certificate',authority:'Synthetic employer',reference:'TDS-75',documentAmount:75,amount:75}}]}];
    regularState.entries.business=[{businessCategory:'Regular Business Income',businessName:'Synthetic practice',turnover:200000,costOfGoodsSold:100000}];
    regularState.payment.grossTaxBeforeRebate=0;
    regularState.assets={cash:[{cashInHand:1000}]}; regularState.previousNetWealth=1000;
    if(!saveRegular())throw Error('save failed');
    rSimRecordAttempt('no-payment-due');
    rSimCompleteSubmit();`);
  const storage={get length(){return rt.mem.size},key:(i:number)=>Array.from(rt.mem.keys())[i]??null,getItem:(k:string)=>rt.mem.get(k)??null,setItem:()=>{throw Error('read-only')},removeItem:()=>{throw Error('read-only')}};
  const submitted=findSubmittedIndividualOriginal(storage,'2026-2027','111122223333');
  assert.ok(submitted,'zero-due original must be submitted without recording payment: '+JSON.stringify(rt.run('({validation:rValidateAllStages(),due:rSimDueState(),record:rSimGetRecord()})')));
  assert.equal(submitted.amountDue,0);
  assert.equal(submitted.settledAmount,0);
  const options={storage,activeTin:'111122223333',assessmentYear:'2026-2027',submittedOriginal:submitted};
  assert.equal(resolveIndividualBusinessLinkage(options).totalNetProfit,100000);
  rt.run(`regularState.entries.business[0].turnover=999999; if(!saveRegular())throw Error('save failed');`);
  assert.equal(resolveIndividualBusinessLinkage(options).totalNetProfit,100000);
  const ledger=buildUnifiedIndividualLedgerRows({storage,activeTin:'111122223333',historicalSnapshots:[],submittedRecords:[submitted]});
  assert.equal(summarizeUnifiedLedger(ledger.rows).sourceTaxCredits,75);
  const snapshot=JSON.parse(JSON.stringify(submitted.immutableOriginalSnapshot));
  snapshot.entries.business[0].turnover=250000;
  const revised:SimulatedSettlementRecord={...submitted,context:'individual-revised',key:'revision-test',returnId:'revision-test',immutableOriginalSnapshot:{...snapshot,_ledgerOriginalKey:submitted.key}};
  assert.equal(resolveIndividualBusinessLinkage({...options,submittedRecords:[submitted,revised]}).totalNetProfit,150000);
  assert.equal(resolveIndividualBusinessLinkage({...options,submittedRecords:[{...revised,entityId:'999988887777'}]}).totalNetProfit,100000);
});
