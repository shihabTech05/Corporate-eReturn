import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeRev10AgricultureDraftAmount,
  computeRev10NetAssetsTotal,
  computeRev10RentDraftAmount,
  computeRevisionDiff,
  countIsolatedLegacyCorporateRevisionDrafts,
  createRevisionDraftFromOriginal,
  createZeroIndividualHeads,
  deleteIndividualRevisionDraft,
  INDIVIDUAL_INCOME_HEAD_DEFS,
  INDIVIDUAL_REGULAR_STORAGE_KEY,
  INDIVIDUAL_REVISED_RETURN_STORAGE_KEY,
  isIndividualRegularContextKey,
  isIndividualRevisionKey,
  isLossCapableHead,
  loadIndividualRevisionDrafts,
  loadLocalIndividualRegularRecords,
  makeIndividualRevisionKey,
  OriginalIndividualReturnRecord,
  saveIndividualRevisionDraft,
  validateIndividualOriginalRecord,
  validateIndividualRevisionDraft,
} from './individual-revised-return.rules.ts';

function createMemoryStorage(initial: Record<string, string> = {}) {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
    dump: () => Object.fromEntries(data.entries()),
  };
}

function sampleOriginal(overrides: Partial<OriginalIndividualReturnRecord> = {}): OriginalIndividualReturnRecord {
  return {
    id: 'orig-1',
    assessmentYear: '2026-2027',
    taxpayerName: 'Rahim Uddin',
    taxpayerTin: '123456789012',
    originalReturnRef: 'IND-RET-2026-00142',
    filedDate: '2026-11-20',
    source: 'user-entered',
    heads: {
      ...createZeroIndividualHeads(),
      employment: 650000,
      financialAssets: 45000,
    },
    sourceTaxTds: 12000,
    investmentRebateBase: 100000,
    expenditureTotal: 320000,
    netAssetsTotal: 2500000,
    ...overrides,
  };
}

describe('individual-revised-return.rules', () => {
  it('defines all seven individual income heads including Employment', () => {
    assert.equal(INDIVIDUAL_INCOME_HEAD_DEFS.length, 7);
    assert.ok(INDIVIDUAL_INCOME_HEAD_DEFS.some((head) => head.key === 'employment'));
  });

  it('uses distinct individual keys isolated from legacy corporate keys', () => {
    const key = makeIndividualRevisionKey('1234-5678-9012', '2026-2027');
    assert.equal(key, 'individual::123456789012::2026-2027');
    assert.equal(isIndividualRevisionKey(key), true);
    assert.equal(isIndividualRevisionKey('biz-padma::2026-2027'), false);
    assert.equal(isIndividualRegularContextKey('individual|2026-2027'), true);
    assert.equal(isIndividualRegularContextKey('padma|2026-2027'), false);
  });

  it('retains separate revision drafts for the same taxpayer and year', () => {
    const storage = createMemoryStorage();
    const now = new Date('2026-12-28T10:00:00Z');
    const a = createRevisionDraftFromOriginal(sampleOriginal({ originalReturnRef: 'ORIGINAL-A' }), now);
    const b = createRevisionDraftFromOriginal(sampleOriginal({ originalReturnRef: 'ORIGINAL-B' }), now);
    const sameOriginalNewDraft = createRevisionDraftFromOriginal(sampleOriginal({ originalReturnRef: 'ORIGINAL-A' }), now);
    assert.equal(new Set([a.key, b.key, sameOriginalNewDraft.key]).size, 3);
    assert.equal(saveIndividualRevisionDraft(storage, a).ok, true);
    assert.equal(saveIndividualRevisionDraft(storage, b).ok, true);
    assert.equal(saveIndividualRevisionDraft(storage, sameOriginalNewDraft).ok, true);
    assert.equal(Object.keys(loadIndividualRevisionDrafts(storage)).length, 3);
    assert.equal(deleteIndividualRevisionDraft(storage, b.key).ok, true);
    const retained = loadIndividualRevisionDrafts(storage);
    assert.ok(retained[a.key]);
    assert.ok(retained[sameOriginalNewDraft.key]);
    assert.equal(retained[b.key], undefined);
  });

  it('preserves legacy-key drafts and prevents a different original from replacing one', () => {
    const legacyKey = makeIndividualRevisionKey('123456789012', '2026-2027');
    const legacy = { ...createRevisionDraftFromOriginal(sampleOriginal({ originalReturnRef: 'ORIGINAL-A' })), key: legacyKey };
    const raw = JSON.stringify({ version: 1, drafts: { [legacyKey]: legacy } });
    const storage = createMemoryStorage({ [INDIVIDUAL_REVISED_RETURN_STORAGE_KEY]: raw });
    const different = { ...createRevisionDraftFromOriginal(sampleOriginal({ originalReturnRef: 'ORIGINAL-B' })), key: legacyKey };
    assert.equal(saveIndividualRevisionDraft(storage, different).ok, false);
    assert.equal(storage.getItem(INDIVIDUAL_REVISED_RETURN_STORAGE_KEY), raw);
    assert.ok(loadIndividualRevisionDrafts(storage)[legacyKey]);
    const independent = createRevisionDraftFromOriginal(sampleOriginal({ originalReturnRef: 'ORIGINAL-B' }));
    assert.equal(saveIndividualRevisionDraft(storage, independent).ok, true);
    const saved = loadIndividualRevisionDrafts(storage);
    assert.equal(saved[legacyKey].original.originalReturnRef, 'ORIGINAL-A');
    assert.equal(saved[independent.key].original.originalReturnRef, 'ORIGINAL-B');
  });

  it('validates original individual return identity fields before starting revision', () => {
    const invalid = sampleOriginal({
      taxpayerName: '',
      taxpayerTin: '12345',
      originalReturnRef: '',
      filedDate: '2026-02-31',
    });
    const res = validateIndividualOriginalRecord(invalid);
    assert.equal(res.valid, false);
    assert.ok(res.errors['taxpayerName']);
    assert.ok(res.errors['taxpayerTin']);
    assert.ok(res.errors['originalReturnRef']);
    assert.ok(res.errors['filedDate']);

    assert.equal(validateIndividualOriginalRecord(sampleOriginal()).valid, true);
  });

  it('creates an immutable separate copy and computes live before/after diff', () => {
    const orig = sampleOriginal();
    const draft = createRevisionDraftFromOriginal(orig, new Date('2026-12-28T10:00:00Z'));
    const updated = {
      ...draft,
      reason: 'Forgot to declare secondary bank interest and bonus arrears.',
      amendedHeads: {
        ...draft.amendedHeads,
        employment: 710000,
        financialAssets: 60000,
      },
      amendedSourceTaxTds: 14500,
    };

    // Original snapshot stays intact
    assert.equal(updated.original.heads.employment, 650000);
    assert.equal(updated.original.heads.financialAssets, 45000);

    const diff = computeRevisionDiff(updated);
    assert.equal(diff.totalIncomeBefore, 695000);
    assert.equal(diff.totalIncomeAfter, 770000);
    assert.equal(diff.totalIncomeDelta, 75000);
    assert.equal(diff.changedCount, 3);
    assert.equal(validateIndividualRevisionDraft(updated).valid, true);
  });

  it('requires a reason for revision and rejects negative amended values', () => {
    const draft = createRevisionDraftFromOriginal(sampleOriginal());
    const invalid = {
      ...draft,
      reason: '   ',
      amendedHeads: { ...draft.amendedHeads, rent: -500 },
    };
    const res = validateIndividualRevisionDraft(invalid);
    assert.equal(res.valid, false);
    assert.ok(res.errors['reason']);
    assert.ok(res.errors['amended_rent']);
  });

  it('persists, reloads, and deletes only individual revision drafts without touching legacy corporate storage', () => {
    const legacyShellPayload = JSON.stringify({
      version: 1,
      data: {
        selectedAssessmentYear: '2026-2027',
        revisionDrafts: {
          'biz-padma::2026-2027': {
            businessId: 'biz-padma',
            assessmentYear: '2026-2027',
            originalReturnRef: 'CORP-LEGACY-001',
            reason: 'Legacy corporate draft preserved untouched',
            updatedAtLabel: 'Saved earlier',
          },
        },
      },
    });
    const storage = createMemoryStorage({ er_v13_shell: legacyShellPayload });
    const draft = {
      ...createRevisionDraftFromOriginal(sampleOriginal()),
      reason: 'Correction of employment arrears.',
    };

    assert.equal(saveIndividualRevisionDraft(storage, draft).ok, true);
    const loaded = loadIndividualRevisionDrafts(storage);
    assert.equal(Object.keys(loaded).length, 1);
    assert.equal(loaded[draft.key]?.original.originalReturnRef, 'IND-RET-2026-00142');
    assert.equal(countIsolatedLegacyCorporateRevisionDrafts(storage), 1);

    // Reject corporate keys inside individual storage helpers
    const badDelete = deleteIndividualRevisionDraft(storage, 'biz-padma::2026-2027');
    assert.equal(badDelete.ok, false);

    // Legacy corporate payload stays byte-identical
    assert.equal(storage.getItem('er_v13_shell'), legacyShellPayload);

    // Deleting individual draft keeps corporate untouched
    assert.equal(deleteIndividualRevisionDraft(storage, draft.key).ok, true);
    assert.deepEqual(loadIndividualRevisionDrafts(storage), {});
    assert.equal(storage.getItem('er_v13_shell'), legacyShellPayload);
  });

  it('does not overwrite malformed or unsupported revision storage when saving or deleting', () => {
    const draft = createRevisionDraftFromOriginal(sampleOriginal());
    const invalidStores = [
      '{corrupted-json',
      '',
      JSON.stringify({ version: 2, drafts: { future: { value: 1 } } }),
      JSON.stringify({ version: 1, drafts: [] }),
      JSON.stringify({ version: 1, drafts: null }),
    ];
    for (const raw of invalidStores) {
      const storage = createMemoryStorage({ [INDIVIDUAL_REVISED_RETURN_STORAGE_KEY]: raw });
      assert.equal(saveIndividualRevisionDraft(storage, draft).ok, false);
      assert.equal(storage.getItem(INDIVIDUAL_REVISED_RETURN_STORAGE_KEY), raw);
      assert.equal(deleteIndividualRevisionDraft(storage, draft.key).ok, false);
      assert.equal(storage.getItem(INDIVIDUAL_REVISED_RETURN_STORAGE_KEY), raw);
    }
  });

  it('preserves unrelated and unrecognized entries when saving and deleting a revision', () => {
    const draft = createRevisionDraftFromOriginal(sampleOriginal());
    const other = { note: 'retain this unrecognized record', nested: { value: 42 } };
    const storage = createMemoryStorage({
      [INDIVIDUAL_REVISED_RETURN_STORAGE_KEY]: JSON.stringify({
        version: 1,
        metadata: { source: 'existing' },
        drafts: { 'legacy-corporate-key': other },
      }),
    });
    assert.equal(saveIndividualRevisionDraft(storage, draft).ok, true);
    let saved = JSON.parse(storage.getItem(INDIVIDUAL_REVISED_RETURN_STORAGE_KEY)!);
    assert.deepEqual(saved.drafts['legacy-corporate-key'], other);
    assert.deepEqual(saved.metadata, { source: 'existing' });
    assert.equal(deleteIndividualRevisionDraft(storage, draft.key).ok, true);
    saved = JSON.parse(storage.getItem(INDIVIDUAL_REVISED_RETURN_STORAGE_KEY)!);
    assert.deepEqual(saved.drafts['legacy-corporate-key'], other);
    assert.deepEqual(saved.metadata, { source: 'existing' });
  });

  it('does not replace or delete an unrecognized record at the selected revision key', () => {
    const draft = createRevisionDraftFromOriginal(sampleOriginal());
    for (const entry of [{ unrecognized: true }, { ...draft, key: 'individual::other::2026-2027' }]) {
      const raw = JSON.stringify({ version: 1, drafts: { [draft.key]: entry } });
      const storage = createMemoryStorage({ [INDIVIDUAL_REVISED_RETURN_STORAGE_KEY]: raw });
      assert.equal(saveIndividualRevisionDraft(storage, draft).ok, false);
      assert.equal(deleteIndividualRevisionDraft(storage, draft.key).ok, false);
      assert.equal(storage.getItem(INDIVIDUAL_REVISED_RETURN_STORAGE_KEY), raw);
    }
  });

  it('reports read or write failures without changing the saved revision store', () => {
    const draft = createRevisionDraftFromOriginal(sampleOriginal());
    const raw = JSON.stringify({ version: 1, drafts: { [draft.key]: draft } });
    const cannotRead = {
      getItem: (_key: string): string | null => { throw new Error('unavailable'); },
      setItem: (_key: string, _value: string): void => { assert.fail('must not write after read failure'); },
    };
    assert.equal(saveIndividualRevisionDraft(cannotRead, draft).ok, false);
    assert.equal(deleteIndividualRevisionDraft(cannotRead, draft.key).ok, false);

    const cannotWrite = {
      getItem: (_key: string): string | null => raw,
      setItem: (_key: string, _value: string): void => { throw new Error('quota'); },
    };
    assert.equal(saveIndividualRevisionDraft(cannotWrite, draft).ok, false);
    assert.equal(deleteIndividualRevisionDraft(cannotWrite, draft.key).ok, false);
    assert.equal(cannotWrite.getItem(INDIVIDUAL_REVISED_RETURN_STORAGE_KEY), raw);
  });

  it('ignores corporate regular-return drafts when loading local individual regular records', () => {
    const storage = createMemoryStorage({
      [INDIVIDUAL_REGULAR_STORAGE_KEY]: JSON.stringify({
        version: 2,
        contexts: {
          'padma|2026-2027': {
            assessment: { year: '2026-2027' },
            entries: { financialAssets: [{ grossInterest: 999999, tds: 50000 }] },
          },
          'individual|2026-2027': {
            assessment: { year: '2026-2027' },
            entries: {
              employment: [{ basicSalary: 480000, tds: 9000 }],
              financialAssets: [{ grossInterest: 22000, claim: { claimedAmount: 2200 } }],
            },
          },
        },
      }),
    });

    const records = loadLocalIndividualRegularRecords(storage);
    assert.equal(records.length, 1);
    assert.equal(records[0].contextKey, 'individual|2026-2027');
    assert.equal(records[0].heads.employment, 480000);
    assert.equal(records[0].heads.financialAssets, 22000);
    assert.equal(records[0].tds, 11200);
  });

  it('maps Rev10 iBAS++, private employment allowances/non-cash, rent, agriculture, business, and TDS aliases', () => {
    const storage = createMemoryStorage({
      [INDIVIDUAL_REGULAR_STORAGE_KEY]: JSON.stringify({
        version: 2,
        contexts: {
          'individual|2026-2027': {
            assessment: { year: '2026-2027' },
            entries: {
              employment: [
                { salaryParticularsAmount: 500000, sourceTax: 15000 },
                {
                  basicSalary: 300000,
                  houseRentAllowance: 100000,
                  festivalBonus: 50000,
                  addMoreAllowances: [{ particular: 'Charge Allowance', amount: 25000 }],
                  nonCashConcessional: true,
                  concessionalValue: 40000,
                  concessionalRentPaid: 10000,
                  taxDeducted: 5000,
                },
              ],
              rent: [{ netTotalRent: 180000 }],
              agriculture: [{ agriculturalIncome: 75000 }],
              business: [{ businessIncome: 220000 }],
              otherSources: [{ grossAmountReceived: 30000, relatedExpenses: 5000, tds: 3000 }],
            },
          },
        },
      }),
    });

    const [rec] = loadLocalIndividualRegularRecords(storage);
    assert.equal(rec.heads.employment, 500000 + 300000 + 100000 + 50000 + 25000 + 30000);
    assert.equal(rec.heads.rent, 180000);
    assert.equal(rec.heads.agriculture, 75000);
    assert.equal(rec.heads.business, 220000);
    assert.equal(rec.heads.otherSources, 25000);
    assert.equal(rec.tds, 23000);
  });

  it('reconciles all 13 Rev10 Capital Gain branches plus taxpayerName, TIN, rebate base, and expenditure total', () => {
    const storage = createMemoryStorage({
      [INDIVIDUAL_REGULAR_STORAGE_KEY]: JSON.stringify({
        version: 2,
        contexts: {
          'padma|2026-2027': {
            assessment: { year: '2026-2027', taxpayerName: 'Padma Ltd', tin: '999999999999' },
            entries: {
              capitalGain: [{ type: 'Signing Money/Other benefits from the Developer', grossAmount: 900000 }],
            },
            rebates: { '0': [{ allowableAmount: 500000 }] },
            expenditure: { personal: { food: { amount: 400000 } } },
          },
          'individual|2026-2027': {
            assessment: { year: '2026-2027', taxpayerName: 'Farhana Kabir', tin: '1234-5678-9012' },
            entries: {
              capitalGain: [
                { type: 'Transfer of property (Land Only)', saleProceeds: 1000, acquisitionCost: 400, excessAmount: 250 }, // 850
                { type: 'Transfer of property (House/Apartment)', saleProceeds: 1000, acquisitionCost: 1200, excessAmount: 250 }, // 50
                { type: 'Value of Flat/Apartment/Floor Space/Any other non-cash benefits etc.', propertyReceivedValue: 1000, acquisitionCost: 400 }, // 600
                { type: 'Signing Money/Other benefits from the Developer', grossAmount: 1000, claim: { claimedAmount: 75 } }, // 1000 (+75 tds)
                { type: 'Compensation against property acquisition', saleProceeds: 1000, acquisitionCost: 400 }, // 600
                { type: 'Transfer of share of listed Company (Individual)', grossRealized: 1000, relatedExpenses: 100 }, // 900
                { type: 'Transfer of share of listed Company (Director/Sponsor/Placement Shareholder)', saleProceeds: 1000, acquisitionCost: 400, relatedExpenses: 100 }, // 500
                { type: 'Transfer of share of not-listed Company/Private Limited Company', saleProceeds: 1000, acquisitionCost: 1200, relatedExpenses: 100 }, // -300 -> clamped 0
                { type: 'Transfer of business or undertaking', saleProceeds: 1000, acquisitionCost: 400, relatedExpenses: 100 }, // 500
                { type: 'Transfer of personal effects (Gold, Silver, Gems, Diamond, Coin, Metal, Ornament)', saleProceeds: 1000, acquisitionCost: 400, relatedExpenses: 100 }, // 500
                { type: 'Transfer of valuable assets (Painting, Antiques, Club Membership)', saleProceeds: 1000, acquisitionCost: 400, relatedExpenses: 100 }, // 500
                { type: 'Other capital gain', saleProceeds: 1000, acquisitionCost: 400, relatedExpenses: 100 }, // 500
                { type: 'Gain subject to reduced tax rate', saleProceeds: 1000, acquisitionCost: 400, relatedExpenses: 100, exemptIncome: 100 }, // 400
              ],
            },
            rebates: {
              '0': [{ premiumPaid: 60000 }, { depositAmount: 120000 }],
              '3': [{ investmentAmount: 50000 }],
            },
            expenditure: {
              household: {
                food: { amount: 180000 },
                utility: { amount: 42000 },
              },
              education: {
                tuition: { amount: 78000 },
              },
            },
          },
        },
      }),
    });

    const records = loadLocalIndividualRegularRecords(storage);
    assert.equal(records.length, 1);
    const [rec] = records;
    assert.equal(rec.taxpayerName, 'Farhana Kabir');
    assert.equal(rec.taxpayerTin, '123456789012');
    assert.equal(rec.heads.capitalGain, 850 + 50 + 600 + 1000 + 600 + 900 + 500 + 0 + 500 + 500 + 500 + 500 + 400);
    assert.equal(rec.tds, 75);
    assert.equal(rec.investmentRebateBase, 230000);
    assert.equal(rec.expenditureTotal, 300000);
  });

  it('reconciles Rev10 Agriculture Cultivation, Tea/Rubber 60% split, Special Sale of Capital Asset, and excludes U/S 41(6) liability from income & TDS credit', () => {
    const storage = createMemoryStorage({
      [INDIVIDUAL_REGULAR_STORAGE_KEY]: JSON.stringify({
        version: 2,
        contexts: {
          'individual|2026-2027': {
            assessment: { year: '2026-2027', taxpayerName: 'Kamal Hossain', tin: '555566667777' },
            entries: {
              agriculture: [
                // Cultivation, books No: otherAllowableDeduction ignored -> 1000 - 400 = 600
                {
                  type: 'Cultivation',
                  maintainBooks: 'No',
                  salesProceed: 1000,
                  costOfProduction: 400,
                  otherAllowableDeduction: 100,
                  tds: 20,
                },
                // Cultivation, books Yes: 1000 - 400 - 100 = 500
                {
                  type: 'Cultivation',
                  maintainBooks: 'Yes',
                  salesProceed: 1000,
                  costOfProduction: 400,
                  otherAllowableDeduction: 100,
                },
                // Tea/Rubber: net 600 -> 60% agricultural income = 360
                {
                  type: 'Production of Tea or Rubber',
                  maintainBooks: 'No',
                  salesProceed: 1000,
                  costOfProduction: 400,
                },
                // Special Sale of Capital Asset: min(1000, 600) - 400 = 200
                {
                  type: 'Special Agricultural Income',
                  specialType: 'Sale of Capital Asset',
                  salesProceed: 1000,
                  costOfAcquisition: 600,
                  writtenDownValue: 400,
                },
                // Special U/S 41(6) failure of deduction: liability, NOT income and NOT TDS credit
                {
                  type: 'Special Agricultural Income',
                  specialType: 'Failure of deduction, collection or Payment of Source Tax [U/S 41(6)]',
                  expenseHead: 'AUDIT SECTION 41 TEST',
                  expenseAmount: 1000,
                  tdsApplicableAmount: 101,
                  tds: 999,
                },
              ],
            },
          },
        },
      }),
    });

    const [rec] = loadLocalIndividualRegularRecords(storage);
    assert.equal(rec.heads.agriculture, 600 + 500 + 360 + 200);
    assert.equal(rec.tds, 20);
  });

  it('reconciles Rev10 Business P&L net profit and Financial Assets / Other Sources reduced-rate taxable amounts', () => {
    const storage = createMemoryStorage({
      [INDIVIDUAL_REGULAR_STORAGE_KEY]: JSON.stringify({
        version: 2,
        contexts: {
          'individual|2026-2027': {
            assessment: { year: '2026-2027', taxpayerName: 'Sadia Islam', tin: '888877776666' },
            entries: {
              business: [
                // Audit v119: sales 1000, cost 400 -> gross 600; dep 150 + amort 50 -> net 400
                {
                  turnover: 1000,
                  costOfGoodsSold: 400,
                  depreciation: 150,
                  amortization: 50,
                },
                // Audit v119 Contract/Supply u/s 89: sales 1000, cost 400, TDS 75 -> net 600, tds 75
                {
                  turnover: 1000,
                  costOfGoodsSold: 400,
                  tds: 75,
                },
                // Reduced-rate Business: sales 1000, cost 400, exempt 100 -> taxable 500
                {
                  businessCategory: 'Income Subject to Reduced Tax Rate',
                  turnover: 1000,
                  costOfGoodsSold: 400,
                  exemptIncome: 100,
                },
              ],
              financialAssets: [
                // Audit v119 Bank/FI: gross 1000, fees 150, tds 100 -> net 850
                {
                  type: 'Interest/Profit (Bank/FI)',
                  grossInterest: 1000,
                  relatedFeesCharges: 150,
                  tds: 100,
                },
                // Audit v119 Reduced-rate: gross 1000, expenses 150, exempt 100 -> taxable 750
                {
                  type: 'Income Subject to Reduced Tax Rate',
                  grossAmountReceived: 1000,
                  relatedExpenses: 150,
                  exemptIncome: 100,
                },
              ],
              otherSources: [
                // Audit v119 Royalty: gross 1000, relatedExpenses 150, tds 100 -> net 850
                {
                  type: 'Royalty',
                  grossAmountReceived: 1000,
                  relatedExpenses: 150,
                  tds: 100,
                },
                // Reduced-rate Other Sources: gross 1000, expenses 150, exempt 100 -> taxable 750
                {
                  type: 'Income Subject to Reduced Tax Rate',
                  grossAmountReceived: 1000,
                  relatedExpenses: 150,
                  exemptIncome: 100,
                },
                // Joint Venture/Profit Share: shareOfProfit 420
                {
                  type: 'Joint Venture/Profit Share',
                  ventureName: 'Padma JV',
                  shareOfProfit: 420,
                },
                // WPPF: grossAmountReceived 300, tds 15
                {
                  type: 'Payment from WPPF',
                  companyName: 'Alpha Ltd',
                  grossAmountReceived: 300,
                  tds: 15,
                },
              ],
            },
          },
        },
      }),
    });

    const [rec] = loadLocalIndividualRegularRecords(storage);
    assert.equal(rec.heads.business, 400 + 600 + 500);
    assert.equal(rec.heads.financialAssets, 850 + 750);
    assert.equal(rec.heads.otherSources, 850 + 750 + 420 + 300);
    assert.equal(rec.tds, 75 + 100 + 100 + 15);
  });

  it('reconciles Rev10 mixed-use House Property rent alongside single-use, zero, legacy, and Other Property entries', () => {
    const storage = createMemoryStorage({
      [INDIVIDUAL_REGULAR_STORAGE_KEY]: JSON.stringify({
        version: 2,
        contexts: {
          'individual|2026-2027': {
            assessment: { year: '2026-2027', taxpayerName: 'Rafiq Ahmed', tin: '222233334444' },
            entries: {
              rent: [
                // Mixed-use House Property: (1000 + 100) + (2000 + 200) = 3300
                {
                  propertyType: 'House Property',
                  personalArea: 50,
                  residentialAreaRentedOut: 100,
                  residentialRentReceived: 1000,
                  residentialChargePaidByTenant: 100,
                  commercialAreaRentedOut: 200,
                  commercialRentReceived: 2000,
                  commercialChargePaidByTenant: 200,
                },
                // Residential-only House Property: 1200 + 200 = 1400
                {
                  propertyType: 'House Property',
                  residentialRentReceived: 1200,
                  residentialChargePaidByTenant: 200,
                },
                // Commercial-only House Property: 2500
                {
                  propertyType: 'House Property',
                  commercialRentReceived: 2500,
                },
                // Explicit zero values: 0 (does not fall back to stale netTotalRent)
                {
                  propertyType: 'House Property',
                  residentialRentReceived: 0,
                  commercialRentReceived: 0,
                  netTotalRent: 9999,
                },
                // Annual value vs received rent and vacancy allowance, both uses.
                {
                  propertyType: 'House Property',
                  residentialAnnualRent: 1200, residentialRentReceived: 800,
                  residentialChargePaidByTenant: 100, residentialVacancyAllowance: 200,
                  commercialAnnualRent: 500, commercialRentReceived: 700,
                  commercialChargePaidByTenant: 50, commercialVacancyAllowance: 0,
                },
                // A migrated legacy draft keeps its previously saved aggregate.
                {
                  propertyType: 'House Property', rentLegacyRetainTotal: true,
                  residentialRentReceived: 1000, netTotalRent: 550,
                },
                // Legacy House Property entry without split fields: falls back to netTotalRent = 48000
                {
                  propertyType: 'House Property',
                  netTotalRent: 48000,
                },
                // Other Property entry: uses netTotalRent = 15000
                {
                  propertyType: 'Other Property',
                  propertyCategory: 'Machineries',
                  netTotalRent: 15000,
                },
              ],
            },
          },
        },
      }),
    });

    const [rec] = loadLocalIndividualRegularRecords(storage);
    assert.equal(rec.heads.rent, 3300 + 1400 + 2500 + 0 + 1100 + 750 + 550 + 48000 + 15000);
  });

  it('never leaks non-individual keys injected into storage', () => {
    const storage = createMemoryStorage({
      [INDIVIDUAL_REVISED_RETURN_STORAGE_KEY]: JSON.stringify({
        version: 1,
        drafts: {
          'biz-shapla::2025-2026': {
            key: 'biz-shapla::2025-2026',
            assessmentYear: '2025-2026',
            reason: 'should be filtered out',
            original: { originalReturnRef: 'CORP-99' },
            amendedHeads: {},
          },
        },
      }),
    });
    assert.deepEqual(loadIndividualRevisionDrafts(storage), {});
  });

  it('loads discriminated multi-draft individual keys and preserves legitimate business/agriculture/capital losses', () => {
    const storage = createMemoryStorage({
      [INDIVIDUAL_REGULAR_STORAGE_KEY]: JSON.stringify({
        version: 2,
        contexts: {
          'individual|2026-2027|d-loss-case': {
            assessment: { year: '2026-2027', taxpayerName: 'Tariq Mahmud', tin: '111122223333' },
            entries: {
              employment: [{ basicSalary: 600000 }],
              business: [{ turnover: 200000, costOfGoodsSold: 350000 }], // -150,000 loss
              agriculture: [{ type: 'Cultivation', maintainBooks: 'No', salesProceed: 50000, costOfProduction: 90000 }], // -40,000 loss
              capitalGain: [{ type: 'Transfer of share of not-listed Company/Private Limited Company', saleProceeds: 100000, acquisitionCost: 180000, relatedExpenses: 10000 }], // -90,000 loss
            },
          },
        },
      }),
    });

    assert.equal(isIndividualRegularContextKey('individual|2026-2027|d-loss-case'), true);
    const records = loadLocalIndividualRegularRecords(storage);
    assert.equal(records.length, 1);
    const [rec] = records;
    assert.equal(rec.assessmentYear, '2026-2027');
    assert.equal(rec.contextKey, 'individual|2026-2027|d-loss-case');
    assert.equal(rec.heads.business, -150000);
    assert.equal(rec.heads.agriculture, -40000);
    assert.equal(rec.signedHeads.business, -150000);
    assert.equal(rec.signedHeads.agriculture, -40000);
    assert.equal(rec.signedHeads.capitalGain, -90000);
    assert.equal(rec.headLosses.business, 150000);
    assert.equal(rec.headLosses.agriculture, 40000);
    assert.equal(rec.headLosses.capitalGain, 90000);

    // Original record and revision draft allow legitimate losses on business, agriculture, and capitalGain
    const lossOriginal = sampleOriginal({
      heads: {
        ...createZeroIndividualHeads(),
        employment: 600000,
        business: -150000,
        agriculture: -40000,
        capitalGain: -90000,
      },
    });
    assert.equal(validateIndividualOriginalRecord(lossOriginal).valid, true);

    const draft = {
      ...createRevisionDraftFromOriginal(lossOriginal),
      reason: 'Amended business loss after audited stock valuation.',
      amendedHeads: {
        ...lossOriginal.heads,
        business: -120000,
      },
    };
    assert.equal(validateIndividualRevisionDraft(draft).valid, true);
    const diff = computeRevisionDiff(draft);
    assert.equal(diff.totalIncomeBefore, 320000);
    assert.equal(diff.totalIncomeAfter, 350000);
    assert.equal(diff.totalIncomeDelta, 30000);
  });

  it('computes netAssetsTotal from Rev10 assets and liabilities and classifies loss-capable heads accurately', () => {
    assert.equal(isLossCapableHead('business'), true);
    assert.equal(isLossCapableHead('agriculture'), true);
    assert.equal(isLossCapableHead('capitalGain'), true);
    assert.equal(isLossCapableHead('employment'), false);
    assert.equal(isLossCapableHead('rent'), false);
    assert.equal(isLossCapableHead('financialAssets'), false);
    assert.equal(isLossCapableHead('otherSources'), false);

    assert.equal(
      computeRev10NetAssetsTotal({
        directorShares: [{ shareValue: 200000 }],
        nonAgriculturalProperty: [{ endingCost: 800000 }],
        loansGiven: [{ assetValue: 50000 }],
        providentFunds: [{ assetValue: 150000 }],
        motorVehicle: [{ assetValue: 300000 }],
        cash: [{ cashInHand: 20000, cashAtBank: 80000 }],
        outsideBusinessLiabilities: [{ liabilityAmount: 100000 }],
        nonInstitutionalLiabilities: [{ liabilityAmount: 50000 }],
        otherLiabilities: [{ liabilityAmount: 25000 }],
      }),
      1425000,
    );

    const storage = createMemoryStorage({
      [INDIVIDUAL_REGULAR_STORAGE_KEY]: JSON.stringify({
        version: 2,
        contexts: {
          'individual|2026-2027': {
            assessment: { year: '2026-2027', taxpayerName: 'Net Worth User', tin: '444455556666' },
            assets: {
              cash: [{ cashInHand: 100000 }],
              nonInstitutionalLiabilities: [{ liabilityAmount: 150000 }],
            },
          },
        },
      }),
    });
    const [rec] = loadLocalIndividualRegularRecords(storage);
    assert.equal(rec.netAssetsTotal, -50000);
  });

  it('filters inactive heads, non-taxable drafts, unchecked rebates, and respects investmentRebateClaim=No on import', () => {
    const storage = createMemoryStorage({
      [INDIVIDUAL_REGULAR_STORAGE_KEY]: JSON.stringify({
        version: 2,
        contexts: {
          'individual|2026-2027|d-active': {
            assessment: {
              year: '2026-2027',
              taxable: 'Yes',
              investmentRebateClaim: 'Yes',
              heads: ['employment'],
              taxpayerName: 'Active Filter User',
              tin: '111122223333',
            },
            entries: {
              employment: [{ basicSalary: 400000, tds: 5000 }],
              business: [{ turnover: 300000, costOfGoodsSold: 100000, tds: 9000 }],
            },
            rebateEnabled: ['Life Insurance Premium'],
            rebates: {
              '0': [{ allowableAmount: 25000 }],
              '1': [{ allowableAmount: 60000 }],
            },
          },
          'individual|2026-2027|d-nontax': {
            assessment: {
              year: '2026-2027',
              taxable: 'No',
              investmentRebateClaim: 'No',
              heads: ['employment'],
              taxpayerName: 'Nil User',
              tin: '444455556666',
            },
            entries: {
              employment: [{ basicSalary: 200000, tds: 2000 }],
            },
            rebateEnabled: ['Life Insurance Premium'],
            rebates: { '0': [{ allowableAmount: 15000 }] },
          },
        },
      }),
    });

    const records = loadLocalIndividualRegularRecords(storage);
    const active = records.find((r) => r.contextKey === 'individual|2026-2027|d-active');
    const nilRec = records.find((r) => r.contextKey === 'individual|2026-2027|d-nontax');
    assert.ok(active && nilRec);
    assert.equal(active.heads.employment, 400000);
    assert.equal(active.heads.business, 0);
    assert.equal(active.tds, 5000);
    assert.equal(active.investmentRebateBase, 25000);

    assert.equal(nilRec.heads.employment, 0);
    assert.equal(nilRec.tds, 0);
    assert.equal(nilRec.investmentRebateBase, 0);
  });

  it('preserves negative agricultural asset disposal losses and reconciles mixed-use rent deductions & ownership share', () => {
    const agriLoss = computeRev10AgricultureDraftAmount({
      type: 'Special Agricultural Income',
      specialType: 'Sale of Capital Asset',
      salesProceed: 300,
      costOfAcquisition: 500,
      writtenDownValue: 700,
    });
    assert.equal(agriLoss, -400);

    const rentSingleDeduction = computeRev10RentDraftAmount({
      propertyType: 'House Property',
      residentialRentReceived: 1200,
      insurancePremium: 120,
      repairCollections: 300,
    });
    assert.equal(rentSingleDeduction, 780);

    const rentCoOwnerLoss = computeRev10RentDraftAmount({
      propertyType: 'House Property',
      residentialRentReceived: 1200,
      allowableDeduction: 2700,
      soleOwner: 'No',
      ownershipShare: 50,
    });
    assert.equal(rentCoOwnerLoss, -750);
  });
});


