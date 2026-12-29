import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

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
    ctx,
    mem,
    run: <T = unknown>(code: string): T => vm.runInContext(code, ctx) as T,
  };
}

test('Issue A: rInspectPriorDrafts enforces strict 12-digit TIN matching and separates legacy missing-TIN drafts', () => {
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
        assessment: { year: '2025-2026', taxpayerName: 'Legacy Blank TIN', tin: '' },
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

  // 1. Valid target TIN matches ONLY identical 12-digit TIN prior drafts, rejects mismatched TIN, separates blank TIN to legacyCandidates
  rt.run(`regularState.assessment.tin = '111122223333';`);
  const matchedCheck = rt.run<{
    curTinValid: boolean;
    matchedKeys: string[];
    legacyKeys: string[];
    rejectedMismatchCount: number;
    eligibleKey: string | null;
  }>(`(() => {
    const r = rInspectPriorDrafts();
    return {
      curTinValid: r.curTinValid,
      matchedKeys: r.matched.map(x => x.key),
      legacyKeys: r.legacyCandidates.map(x => x.key),
      rejectedMismatchCount: r.rejectedMismatchCount,
      eligibleKey: rFindEligiblePriorDraft()?.key ?? null,
    };
  })()`);

  assert.equal(matchedCheck.curTinValid, true);
  assert.deepEqual(Array.from(matchedCheck.matchedKeys), [
    'individual|2025-2026|p-match-new',
    'individual|2024-2025|p-match-old',
  ]);
  assert.deepEqual(Array.from(matchedCheck.legacyKeys), ['individual|2025-2026|p-blank-tin']);
  assert.equal(matchedCheck.rejectedMismatchCount, 1);
  assert.equal(matchedCheck.eligibleKey, 'individual|2025-2026|p-match-new');

  // 2. Blank target TIN must NOT auto-match ANY draft; surfaces only as legacyCandidates
  rt.run(`regularState.assessment.tin = '';`);
  const blankTarget = rt.run<{
    curTinValid: boolean;
    matchedLen: number;
    legacyLen: number;
    eligible: unknown;
  }>(`(() => {
    const r = rInspectPriorDrafts();
    return {
      curTinValid: r.curTinValid,
      matchedLen: r.matched.length,
      legacyLen: r.legacyCandidates.length,
      eligible: rFindEligiblePriorDraft(),
    };
  })()`);

  assert.equal(blankTarget.curTinValid, false);
  assert.equal(blankTarget.matchedLen, 0);
  assert.equal(blankTarget.legacyLen, 4); // 2 match + 1 other + 1 blank (all unverified because target TIN is missing)
  assert.equal(blankTarget.eligible, null);

  // 3. Invalid short TIN (<12 digits) must NOT auto-match
  rt.run(`regularState.assessment.tin = '12345';`);
  const shortTin = rt.run<{ curTinValid: boolean; matchedLen: number }>(
    `(() => { const r = rInspectPriorDrafts(); return { curTinValid: r.curTinValid, matchedLen: r.matched.length }; })()`
  );
  assert.equal(shortTin.curTinValid, false);
  assert.equal(shortTin.matchedLen, 0);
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

