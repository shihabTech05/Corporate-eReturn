import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computeRevisionAdditionalPayable } from '../../core/state/simulated-payment.rules.ts';
import {
  applyAuthoritativeSummaryToLinkedDraft,
  computeRev10AgricultureDraftAmount,
  computeRev10EntryCreditableTds,
  computeRev10ExemptDraftAmount,
  computeRev10NetAssetsTotal,
  computeRev10RentDraftAmount,
  computeRevisionDiff,
  countIsolatedLegacyCorporateRevisionDrafts,
  createLinkedRevisionDraftFromLocal,
  createLinkedRevisionDraftFromSubmittedOriginal,
  createRevisionDraftFromOriginal,
  createZeroIndividualHeads,
  deleteIndividualRevisionDraft,
  extractIndividualSummaryFromRegularContext,
  extractRev10TaxPaymentSummary,
  hasLinkedRevisionCopySummaryChanged,
  INDIVIDUAL_INCOME_HEAD_DEFS,
  INDIVIDUAL_REGULAR_STORAGE_KEY,
  INDIVIDUAL_REVISED_RETURN_STORAGE_KEY,
  INDIVIDUAL_SUPPLEMENTARY_HEAD_DEFS,
  isIndividualRegularContextKey,
  isIndividualRevisionKey,
  isLinkedFullRevisionDraft,
  isLossCapableHead,
  loadIndividualRevisionDrafts,
  loadLocalIndividualRegularRecords,
  makeIndividualRevisionKey,
  OriginalIndividualReturnRecord,
  readLinkedRevisionCopyContext,
  refreshLinkedRevisionFromCopy,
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
              financialAssets: [{
                type: 'Dividend (Any kind)',
                grossDividendAmount: 22000,
                claim: { claimedAmount: 2200, purpose: 'Dividend [ Section-117]', incomeType: 'Dividend (Any kind)' },
              }],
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
                // Audit v119 Royalty: gross 1000, relatedExpenses 150 -> net 850.
                // Rev10 requires a saved inline claim for Royalty TDS; declared-only tds without claim stays 0.
                {
                  type: 'Royalty',
                  grossAmountReceived: 1000,
                  relatedExpenses: 150,
                  tds: 999,
                  claim: {
                    claimedAmount: 100,
                    purpose: 'Royalties [ Section-91]',
                    incomeType: 'Royalty',
                    documentType: 'Certificate',
                    reference: 'ROY-100',
                  },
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

  it('matches Rev10 TDS credit rules across Bank/FI propagation, inline claim snapshots, duplicates, sourceType, and payment source tax', () => {
    // Bank/FI propagates declared TDS without a separate claim
    assert.equal(
      computeRev10EntryCreditableTds('financialAssets', {
        type: 'Interest/Profit (Bank/FI)',
        grossInterest: 1000,
        relatedFeesCharges: 150,
        tds: 60,
      }),
      60,
    );
    // Royalty without saved claim stays 0 even when declared tds is present
    assert.equal(
      computeRev10EntryCreditableTds('otherSources', {
        type: 'Royalty',
        grossAmountReceived: 1000,
        tds: 75,
      }),
      0,
    );
    // Editing declared dividend tds does NOT alter saved inline claim snapshot
    assert.equal(
      computeRev10EntryCreditableTds('financialAssets', {
        type: 'Dividend (Any kind)',
        grossDividendAmount: 500,
        tds: 999,
        claim: { claimedAmount: 50, purpose: 'Dividend [ Section-117]', incomeType: 'Dividend (Any kind)', documentType: 'Certificate', reference: 'DIV-1' },
      }),
      50,
    );
    // Exact duplicate ledgerClaims row is not double-counted; earlier sourceType is excluded
    assert.equal(
      computeRev10EntryCreditableTds('financialAssets', {
        type: 'Dividend (Any kind)',
        claim: { claimedAmount: 50, purpose: 'Dividend [ Section-117]', incomeType: 'Dividend (Any kind)', documentType: 'Certificate', reference: 'DIV-1' },
        ledgerClaims: [
          { saved: { amount: 50, documentType: 'Certificate', reference: 'div-1', sourceType: 'Dividend (Any kind)' } },
          { saved: { amount: 25, documentType: 'Challan', reference: 'CH-2', sourceType: 'Dividend (Any kind)' } },
          { saved: { amount: 90, documentType: 'Challan', reference: 'CH-OLD', sourceType: 'Interest From Sanchayapatra' } },
        ],
      }),
      75,
    );
    // Agriculture u/s 41(6) liability never creates TDS credit
    assert.equal(
      computeRev10EntryCreditableTds('agriculture', {
        type: 'Special Agricultural Income',
        specialType: 'Failure of deduction, collection or Payment of Source Tax [U/S 41(6)]',
        tds: 500,
      }),
      0,
    );
  });

  it('creates an immutable linked rvr-* revision copy, rejects unsafe/stale sources, rolls back on write error, and refreshes without mutating original', () => {
    const sourceKey = 'individual|2026-2027|orig-local-1';
    const initialRegular = {
      version: 2,
      contexts: {
        'padma|2026-2027': { assessment: { year: '2026-2027' }, entries: {} },
        [sourceKey]: {
          assessment: {
            year: '2026-2027',
            taxpayerName: 'Nadia Karim',
            tin: '555566667777',
            taxable: 'Yes',
            heads: ['employment', 'financialAssets'],
          },
          entries: {
            employment: [{ basicSalary: 600000, tds: 15000 }],
            financialAssets: [{ type: 'Interest/Profit (Bank/FI)', grossInterest: 1000, relatedFeesCharges: 150, tds: 60 }],
          },
          payment: {
            ledgerItems: [{ kind: 'importSource', saved: { amount: 40, reference: 'BOE-1', date: '2026-08-10' } }],
          },
          localConfirmed: true,
        },
        'individual|2026-2027|rvr-existing': {
          assessment: { year: '2026-2027', taxpayerName: 'Copy User', tin: '111100002222', taxable: 'Yes', heads: ['employment'] },
          entries: { employment: [{ basicSalary: 100000 }] },
        },
      },
    };
    const storage = createMemoryStorage({
      [INDIVIDUAL_REGULAR_STORAGE_KEY]: JSON.stringify(initialRegular),
    });

    // loadLocalIndividualRegularRecords must exclude both corporate keys and rvr-* revision copies
    const localList = loadLocalIndividualRegularRecords(storage);
    assert.deepEqual(localList.map((r) => r.contextKey), [sourceKey]);
    assert.equal(localList[0].tds, 15000 + 60 + 40);

    const originalRecord = sampleOriginal({
      id: 'orig-link-1',
      assessmentYear: '2026-2027',
      taxpayerName: 'Nadia Karim',
      taxpayerTin: '555566667777',
      originalReturnRef: 'IND-ORIG-2026-01',
      heads: { ...createZeroIndividualHeads(), employment: 600000, financialAssets: 850 },
      sourceTaxTds: 15100,
      investmentRebateBase: 0,
      expenditureTotal: 0,
      netAssetsTotal: 0,
    });

    // Rejects corporate key, rvr-* source, TIN mismatch, and stale figures
    assert.equal(createLinkedRevisionDraftFromLocal(storage, 'padma|2026-2027', originalRecord).ok, false);
    assert.equal(createLinkedRevisionDraftFromLocal(storage, 'individual|2026-2027|rvr-existing', originalRecord).ok, false);
    assert.equal(
      createLinkedRevisionDraftFromLocal(storage, sourceKey, { ...originalRecord, taxpayerTin: '999999999999' }).ok,
      false,
    );
    assert.equal(
      createLinkedRevisionDraftFromLocal(storage, sourceKey, { ...originalRecord, sourceTaxTds: 99999 }).ok,
      false,
    );

    // Atomic rollback if saving revision store fails
    const failOnRevStore = {
      data: new Map<string, string>(Object.entries(storage.dump())),
      getItem(k: string) { return this.data.get(k) ?? null; },
      setItem(k: string, v: string) {
        if (k === INDIVIDUAL_REVISED_RETURN_STORAGE_KEY) throw new Error('disk full');
        this.data.set(k, v);
      },
    };
    const rollbackRes = createLinkedRevisionDraftFromLocal(failOnRevStore, sourceKey, originalRecord);
    assert.equal(rollbackRes.ok, false);
    const rolledBackRegular = JSON.parse(failOnRevStore.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY) ?? '{}');
    assert.deepEqual(Object.keys(rolledBackRegular.contexts), Object.keys(initialRegular.contexts));

    // Successful creation creates immutable sourceSnapshot + separate rvr-* copy with localConfirmed: false
    const created = createLinkedRevisionDraftFromLocal(storage, sourceKey, originalRecord, new Date('2026-12-30T10:00:00.000Z'));
    assert.equal(created.ok, true);
    assert.ok(created.draft && isLinkedFullRevisionDraft(created.draft));
    assert.match(created.draft.revisionDraftId ?? '', /^rvr-/);
    assert.equal(created.draft.original.sourceContextKey, sourceKey);
    const originalSnapshotBeforeEdit = JSON.stringify(created.draft.original.sourceSnapshot);

    const storeAfterCreate = JSON.parse(storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY) ?? '{}');
    const origEntryBeforeEdit = JSON.stringify(storeAfterCreate.contexts[sourceKey]);
    assert.equal(storeAfterCreate.contexts[created.draft.revisionContextKey!].localConfirmed, false);

    // Repeated invocation reuses active linked revision copy with zero duplicate rvr-* contexts
    const contextCountAfterFirst = Object.keys(storeAfterCreate.contexts).length;
    const repeated = createLinkedRevisionDraftFromLocal(storage, sourceKey, originalRecord, new Date('2026-12-30T10:01:00.000Z'));
    assert.equal(repeated.ok, true);
    if (repeated.ok) {
      assert.equal(repeated.reused, true);
      assert.equal(repeated.draft.revisionDraftId, created.draft.revisionDraftId);
    }
    const storeAfterRepeat = JSON.parse(storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY) ?? '{}');
    assert.equal(Object.keys(storeAfterRepeat.contexts).length, contextCountAfterFirst);

    // Edit the rvr-* copy and refresh
    storeAfterCreate.contexts[created.draft.revisionContextKey!].entries.financialAssets[0].tds = 100;
    storeAfterCreate.contexts[created.draft.revisionContextKey!].entries.employment[0].basicSalary = 650000;
    storage.setItem(INDIVIDUAL_REGULAR_STORAGE_KEY, JSON.stringify(storeAfterCreate));

    const refreshed = refreshLinkedRevisionFromCopy(storage, { ...created.draft, status: 'ready_local' }, new Date('2026-12-30T11:00:00.000Z'));
    assert.equal(refreshed.ok, true);
    assert.ok(refreshed.draft);
    assert.equal(refreshed.draft.status, 'draft');
    assert.equal(refreshed.draft.amendedHeads.employment, 650000);
    assert.equal(refreshed.draft.amendedSourceTaxTds, 15000 + 100 + 40);
    assert.equal(JSON.stringify(refreshed.draft.original.sourceSnapshot), originalSnapshotBeforeEdit);
    const storeAfterRefresh = JSON.parse(storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY) ?? '{}');
    assert.equal(JSON.stringify(storeAfterRefresh.contexts[sourceKey]), origEntryBeforeEdit);

    // Legacy summary-only drafts stay supported and report isLinkedFullRevisionDraft === false
    const legacySummary = createRevisionDraftFromOriginal(originalRecord, new Date('2026-12-30T09:00:00.000Z'));
    assert.equal(isLinkedFullRevisionDraft(legacySummary), false);
  });

  it('Findings 3 & 4: creates linked revision from exact immutable submitted snapshot (surviving mutated/deleted regular draft) and derives tax payable honestly', () => {
    const immutableSnapshot = {
      assessment: {
        year: '2026-2027',
        taxpayerName: 'Imran Chowdhury',
        tin: '777788889999',
        taxable: 'Yes',
        heads: ['employment'],
      },
      entries: {
        employment: [{ employerName: 'Delta Corp', basicSalary: 600000, tds: 2500 }],
      },
      payment: {
        grossTaxBeforeRebate: 10000,
      },
      localConfirmed: true,
    };

    // Simulate mutable regular draft being deleted completely after submission!
    const storage = createMemoryStorage({
      [INDIVIDUAL_REGULAR_STORAGE_KEY]: JSON.stringify({ version: 2, contexts: {} }),
    });

    const submittedRecord = {
      key: 'individual-regular::777788889999::2026-2027::orig-deleted',
      context: 'individual-regular' as const,
      entityId: '777788889999',
      entityName: 'Imran Chowdhury',
      assessmentYear: '2026-2027',
      returnId: 'orig-deleted',
      currency: 'BDT' as const,
      amountDue: 7500,
      settledAmount: 7500,
      method: 'Internet Banking' as const,
      transactionId: 'SIM-PAY-2026-0001',
      paymentOutcome: 'success' as const,
      paymentAtIso: '2026-12-30T09:59:00.000Z',
      settledAmountFingerprint: 'BDT:7500.00',
      submissionStatus: 'submitted' as const,
      submissionRef: 'SIM-SUB-2026-0001',
      submittedAtIso: '2026-12-30T10:00:00.000Z',
      immutableOriginalSnapshot: immutableSnapshot,
      attempts: [],
      updatedAtIso: '2026-12-30T10:00:00.000Z',
    };

    const created = createLinkedRevisionDraftFromSubmittedOriginal(
      storage,
      submittedRecord,
      undefined,
      new Date('2026-12-30T11:00:00.000Z'),
    );

    assert.equal(created.ok, true);
    if (!created.ok) return;
    assert.equal(created.draft.originalSettlementKey, 'individual-regular::777788889999::2026-2027::orig-deleted');
    assert.equal(created.draft.originalSubmissionRef, 'SIM-SUB-2026-0001');
    assert.equal(created.draft.original.heads.employment, 600000);
    assert.equal(created.draft.original.sourceTaxTds, 2500);
    assert.equal(isLinkedFullRevisionDraft(created.draft), true);

    // Derive tax payment from the rvr-* copy: 10,000 gross - 2,500 TDS = 7,500 net payable
    const ctxInitial = readLinkedRevisionCopyContext(storage, created.draft.revisionContextKey);
    assert.ok(ctxInitial);
    const initialSummary = extractRev10TaxPaymentSummary(created.draft.revisionContextKey!, ctxInitial);
    assert.equal(initialSummary.hasUnknownTaxLiability, false);
    assert.equal(initialSummary.hasUnknownVehicleValuation, false);
    assert.equal(initialSummary.netPayable, 7500);

    // Amend rvr-* copy gross tax to 11,500 -> net payable becomes 9,000 (additional payable over 7,500 = 1,500)
    const regStore = JSON.parse(storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY)!);
    regStore.contexts[created.draft.revisionContextKey!].payment.grossTaxBeforeRebate = 11500;
    storage.setItem(INDIVIDUAL_REGULAR_STORAGE_KEY, JSON.stringify(regStore));
    const ctxAmended = readLinkedRevisionCopyContext(storage, created.draft.revisionContextKey);
    assert.ok(ctxAmended);
    const amendedSummary = extractRev10TaxPaymentSummary(created.draft.revisionContextKey!, ctxAmended);
    assert.equal(amendedSummary.hasUnknownTaxLiability, false);
    assert.equal(amendedSummary.netPayable, 9000);

    // Blank grossTaxBeforeRebate -> hasUnknownTaxLiability MUST be true (never treated as 0!)
    regStore.contexts[created.draft.revisionContextKey!].payment.grossTaxBeforeRebate = '';
    storage.setItem(INDIVIDUAL_REGULAR_STORAGE_KEY, JSON.stringify(regStore));
    const ctxBlank = readLinkedRevisionCopyContext(storage, created.draft.revisionContextKey);
    assert.ok(ctxBlank);
    const blankSummary = extractRev10TaxPaymentSummary(created.draft.revisionContextKey!, ctxBlank);
    assert.equal(blankSummary.hasUnknownTaxLiability, true);
    assert.equal(blankSummary.netPayable, null);

    // Vehicle non-cash facility -> hasUnknownVehicleValuation MUST be true & hasUnknownTaxLiability MUST be true
    regStore.contexts[created.draft.revisionContextKey!].payment.grossTaxBeforeRebate = 11500;
    regStore.contexts[created.draft.revisionContextKey!].entries.employment[0].nonCashVehicle = true;
    regStore.contexts[created.draft.revisionContextKey!].entries.employment[0].vehicleCapacity = 'Upto 1500 CC';
    regStore.contexts[created.draft.revisionContextKey!].entries.employment[0].vehicleMonths = 11;
    storage.setItem(INDIVIDUAL_REGULAR_STORAGE_KEY, JSON.stringify(regStore));
    const ctxVehicle = readLinkedRevisionCopyContext(storage, created.draft.revisionContextKey);
    assert.ok(ctxVehicle);
    const vehicleSummary = extractRev10TaxPaymentSummary(created.draft.revisionContextKey!, ctxVehicle);
    assert.equal(vehicleSummary.hasUnknownVehicleValuation, true);
    assert.equal(vehicleSummary.hasUnknownTaxLiability, true);
    assert.equal(vehicleSummary.netPayable, null);

    // Corrupt corporate-ereturn-regular-v2 MUST NOT be overwritten
    const corruptStorage = createMemoryStorage({ [INDIVIDUAL_REGULAR_STORAGE_KEY]: '{corrupt-reg' });
    const corruptRes = createLinkedRevisionDraftFromSubmittedOriginal(corruptStorage, {
      ...submittedRecord,
      key: 'individual-regular::777788889999::2026-2027::orig-2',
      returnId: 'orig-2',
      submissionRef: 'SIM-SUB-2026-0002',
    });
    assert.equal(corruptRes.ok, false);
    assert.equal(corruptStorage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY), '{corrupt-reg');
  });

  it('extractRev10TaxPaymentSummary matches Rev10 rPaymentTotals() and extKinds ledger replacement 1:1', () => {
    const ctxKey = 'individual|2026-2027|rvr-parity-1';
    const fullCtx: Record<string, unknown> = {
      assessment: {
        year: '2026-2027',
        taxable: 'Yes',
        heads: ['employment', 'agriculture'],
      },
      entries: {
        employment: [
          {
            type: 'Private/Other than Government Pay Scale',
            basicSalary: 900000,
            tds: 9999, // replaced by saved ledgerClaims
            ledgerClaims: [
              { saved: { amount: 4000, documentType: 'Certificate', reference: 'SEC86-1', sourceType: 'Private/Other than Government Pay Scale' } },
            ],
          },
        ],
        agriculture: [
          {
            type: 'Special Agricultural Income',
            specialType: 'Failure of deduction, collection or Payment of Source Tax [U/S 41(6)]',
            tdsApplicableAmount: 1000, // u41Liability = 1000 + 500 = 1500 (never a credit)
          },
        ],
      },
      payment: {
        taxRegular: 20000,
        tax163: 5000,
        taxSro: 2000,
        grossTaxBeforeRebate: 999999, // MUST be ignored because taxRegular/163/Sro are entered (no double counting)
        investmentRebate: 3000,
        firmAopRebate: 500,
        foreignRebate: 250,
        otherRebate: 250, // total rebate = 4000 -> netTaxAfterRebate = 27000 - 4000 = 23000
        minimumTax: 5000,
        turnoverTax: 1000, // max(23000, 5000, 1000) = 23000
        surcharge: 1000,
        tobaccoSurcharge: 200,
        environmentalSurcharge: 300, // surchargeTotal = 1500
        delayPenaltyOther: 500,
        incentive: 1000, // totalPayable = 23000 + 1500 + 500 + 1500 = 26500; totalAfterIncentive = 25500
        // Manual summary payment fields — ait/return/refund/carry MUST be replaced by saved ledgerItems below
        advanceTax: 88888,
        taxPaidWithReturn: 77777,
        refundAdjustment: 66666,
        carryForward: 55555,
        ledgerItems: [
          { kind: 'importSource', saved: { amount: 1000, reference: 'BOE-1' } }, // adds to sourceTaxCredit -> 4000 + 1000 = 5000
          { kind: 'aitCar', saved: { amount: 2500, reference: 'AIT-CAR-1' } },
          { kind: 'ait154', saved: { amount: 500, reference: 'AIT-154-1' } }, // replaces advanceTax -> 3000
          { kind: 'returnPayment', saved: { amount: 2000, reference: 'RET-173-1' } }, // replaces taxPaidWithReturn -> 2000
          { kind: 'refund', saved: { amount: 1500, returnRef: 'REF-2025' } }, // replaces refundAdjustment -> 1500
          { kind: 'carry', saved: { amount: 500, returnRef: 'CF-2025' } }, // replaces carryForward -> 500
          { kind: 'environment', saved: { amount: 9000, reference: 'ENV-1' } }, // unverified -> EXCLUDED from credits!
        ],
      },
    };

    const res = extractRev10TaxPaymentSummary(ctxKey, fullCtx);
    assert.equal(res.grossTaxBeforeRebate, 27000);
    assert.equal(res.rebateClaimed, 4000);
    assert.equal(res.netTaxAfterRebate, 23000);
    assert.equal(res.surcharge, 1500);
    assert.equal(res.penaltyInterest, 500);
    assert.equal(res.u41Liability, 1500);
    assert.equal(res.totalPayable, 26500);
    assert.equal(res.incentive, 1000);
    assert.equal(res.totalAfterIncentive, 25500);
    assert.equal(res.sourceTaxCredit, 5000);
    assert.equal(res.advanceTaxPaid, 3000);
    assert.equal(res.paidWithReturn, 2000);
    assert.equal(res.adjustmentTaxRefund, 1500);
    assert.equal(res.carryForward, 500);
    assert.equal(res.totalCredits, 12000); // 5000 + 3000 + 2000 + 1500 + 500 (environment 9000 excluded)
    assert.equal(res.netPayable, 13500); // 25500 - 12000
    assert.equal(res.refundable, 0);
    assert.equal(res.hasUnknownTaxLiability, false);

    // Explicit zero taxRegular -> known zero-due (NOT unknown)
    const explicitZero = extractRev10TaxPaymentSummary(ctxKey, {
      assessment: { year: '2026-2027', taxable: 'Yes', heads: ['employment'] },
      entries: { employment: [{ basicSalary: 200000 }] },
      payment: { taxRegular: 0 },
    });
    assert.equal(explicitZero.hasUnknownTaxLiability, false);
    assert.equal(explicitZero.netPayable, 0);

    // Manual fields remain active when no saved ledgerItems exist for that bucket
    const manualFallback = extractRev10TaxPaymentSummary(ctxKey, {
      assessment: { year: '2026-2027', taxable: 'Yes', heads: ['employment'] },
      entries: { employment: [{ basicSalary: 500000 }] },
      payment: {
        taxRegular: 10000,
        advanceTax: 1500,
        taxPaidWithReturn: 1000,
        refundAdjustment: 500,
        carryForward: 250,
      },
    });
    assert.equal(manualFallback.totalCredits, 3250);
    assert.equal(manualFallback.netPayable, 6750);
  });

  it('Gap E: synthetic double-count fixture derives revised incremental due without double-counting credits or original settlement', () => {
    // Original: gross tax 1,000 - source tax credit 200 = 800 settled
    const origSummary = extractRev10TaxPaymentSummary('individual|2026-2027|orig-e', {
      assessment: { year: '2026-2027', taxable: 'Yes', heads: ['employment'] },
      entries: { employment: [{ basicSalary: 500000, tds: 200 }] },
      payment: { taxRegular: 1000 },
    });
    assert.equal(origSummary.netPayable, 800);
    const originalSettled = origSummary.netPayable!;

    // Case 1: Revised gross tax 1,500 with unchanged 200 credit -> revised net payable 1,300 -> additional due = 1,300 - 800 = 500
    const rev1 = extractRev10TaxPaymentSummary('individual|2026-2027|rvr-e-1', {
      assessment: { year: '2026-2027', taxable: 'Yes', heads: ['employment'] },
      entries: { employment: [{ basicSalary: 600000, tds: 200 }] },
      payment: { taxRegular: 1500 },
    });
    assert.equal(rev1.netPayable, 1300);
    const comp1 = computeRevisionAdditionalPayable(originalSettled, rev1.netPayable!);
    assert.equal(comp1.additionalDue, 500);
    assert.equal(comp1.hasAdditionalDue, true);

    // Case 2: Revised gross tax 1,500 with revised valid credits 300 -> revised net payable 1,200 -> additional due = 1,200 - 800 = 400 (no double-count!)
    const rev2 = extractRev10TaxPaymentSummary('individual|2026-2027|rvr-e-2', {
      assessment: { year: '2026-2027', taxable: 'Yes', heads: ['employment'] },
      entries: { employment: [{ basicSalary: 600000, tds: 300 }] },
      payment: { taxRegular: 1500 },
    });
    assert.equal(rev2.netPayable, 1200);
    const comp2 = computeRevisionAdditionalPayable(originalSettled, rev2.netPayable!);
    assert.equal(comp2.additionalDue, 400);
    assert.equal(comp2.hasAdditionalDue, true);
  });

  it('Gap F: includes Bangla New Year Allowance on Govt Pay Scale and keeps SRO Reduced Tax Rate (97,000 taxable / 7,600 exempt) separate without double counting', () => {
    const summary = extractIndividualSummaryFromRegularContext('individual|2026-2027|emp-f', {
      assessment: {
        year: '2026-2027',
        taxpayerName: 'Govt Officer',
        tin: '112233445566',
        taxable: 'Yes',
        exempt: 'No',
        heads: ['employment'],
      },
      entries: {
        employment: [
          {
            type: 'Government Pay Scale (Payment through iBAS++)',
            basicSalary: 500000,
            houseRentAllowance: 100000,
            medicalAllowance: 18000,
            festivalBonus: 80000,
            banglaNewYearAllowance: 16000,
          },
          {
            type: 'Salary Subject to Reduced Tax Rate',
            taxableIncome: 97000,
            exemptIncome: 7600,
          },
        ],
      },
    });
    // 500,000 + 100,000 + 18,000 + 80,000 + 16,000 = 714,000; SRO taxable = 97,000 -> total taxable employment = 811,000
    assert.equal(summary.heads.employment, 811000);
    // SRO exempt = 7,600 is rolled into exemptIncome separately even when assessment.exempt === 'No'
    assert.equal(summary.exemptIncome, 7600);
  });

  it('excludes inactive heads, Non-Resident foreign income, and taxable=No entries while summing active supplementary TDS cleanly', () => {
    const baseCtx: Record<string, unknown> = {
      assessment: {
        year: '2026-2027',
        taxpayerName: 'Toggle Filter User',
        tin: '334455667788',
        resident: 'Non Resident',
        taxable: 'Yes',
        exempt: 'No',
        heads: ['financialAssets'],
        firm: true,
        foreign: true,
      },
      entries: {
        employment: [{ basicSalary: 500000, tds: 4000, nonCashVehicle: true }],
        agriculture: [
          {
            type: 'Special Agricultural Income',
            specialType: 'Failure of deduction, collection or Payment of Source Tax [U/S 41(6)]',
            tdsApplicableAmount: 2000,
          },
        ],
        financialAssets: [{ type: 'Interest/Profit (Bank/FI)', grossInterest: 10000, tds: 1000 }],
        firm: [{ shareOfIncome: 40000, tds: 500 }],
        foreign: [{ country: 'UK', grossForeignIncome: 25000 }],
        exempt: [{ type: 'Income from Old Home', grossIncome: 15000 }],
      },
      payment: {
        grossTaxBeforeRebate: 8000,
      },
    };

    const summary = extractIndividualSummaryFromRegularContext('individual|2026-2027|toggle-1', baseCtx);
    assert.equal(summary.heads.employment, 0, 'unchecked employment excluded');
    assert.equal(summary.heads.agriculture, 0, 'unchecked agriculture excluded');
    assert.equal(summary.heads.financialAssets, 10000);
    assert.equal(summary.tds, 1500, 'sums active financialAssets TDS (1000) + active firm TDS (500), excluding unchecked employment TDS (4000)');

    // Also add TDS to foreign to confirm Non Resident excludes foreign TDS when foreign=true
    (baseCtx['entries'] as Record<string, Array<Record<string, unknown>>>)['foreign'][0]['tds'] = 900;
    const nonResWithForeignTds = extractIndividualSummaryFromRegularContext('individual|2026-2027|toggle-1', baseCtx);
    assert.equal(nonResWithForeignTds.tds, 1500, 'Non Resident excludes foreign TDS even when foreign=true');

    const resWithForeignTds = extractIndividualSummaryFromRegularContext('individual|2026-2027|toggle-1', {
      ...baseCtx,
      assessment: { ...(baseCtx['assessment'] as Record<string, unknown>), resident: 'Resident' },
    });
    assert.equal(resWithForeignTds.tds, 2400, 'Resident includes active foreign TDS (1500 + 900)');

    const taxSummary = extractRev10TaxPaymentSummary('individual|2026-2027|toggle-1', baseCtx);
    assert.equal(taxSummary.hasUnknownVehicleValuation, false, 'inactive employment vehicle facility does not trigger unknown block');
    assert.equal(taxSummary.u41Liability, 0, 'inactive agriculture excludes u/s 41(6) liability');
    assert.equal(taxSummary.sourceTaxCredit, 1500);
    assert.equal(taxSummary.netPayable, 6500);

    const nilTaxCtx = {
      ...baseCtx,
      assessment: { ...(baseCtx['assessment'] as Record<string, unknown>), taxable: 'No', exempt: 'Yes' },
    };
    const nilSummary = extractIndividualSummaryFromRegularContext('individual|2026-2027|toggle-1', nilTaxCtx);
    assert.equal(nilSummary.heads.financialAssets, 0);
    assert.equal(nilSummary.supplementaryHeads.firm, 0);
    assert.equal(nilSummary.exemptIncome, 15000, 'exempt remains active when exempt===Yes even if taxable===No');
    assert.equal(nilSummary.tds, 0);
  });

  it('extracts supplementary taxable heads, separate foreignTaxPaid, and separate tax-exempt income 1:1 with Rev10', () => {
    assert.equal(INDIVIDUAL_SUPPLEMENTARY_HEAD_DEFS.length, 5);
    assert.equal(
      computeRev10ExemptDraftAmount({ type: 'Income from Old Home', grossIncome: 25000, relatedExpenses: 5000 }),
      20000,
    );
    assert.equal(
      computeRev10ExemptDraftAmount({ type: 'Universal Pension Scheme', grossInterest: 12000, relatedExpenses: 2000 }),
      10000,
    );
    assert.equal(
      computeRev10ExemptDraftAmount({ type: 'Foreign Remittance', amount: 50000 }),
      50000,
    );

    const ctx: Record<string, unknown> = {
      assessment: {
        year: '2026-2027',
        taxpayerName: 'Nadia Karim',
        tin: '445566778899',
        resident: 'Resident',
        taxable: 'Yes',
        exempt: 'Yes',
        heads: ['employment'],
        firm: true,
        aop: true,
        spouseMinor: true,
        foreign: true,
        voluntary: true,
      },
      entries: {
        employment: [{ basicSalary: 600000, tds: 2000 }],
        firm: [{ firmName: 'K&N Associates', shareOfIncome: 40000, tds: 500 }],
        aop: [{ aopName: 'Joint Forum', shareOfIncome: 30000 }],
        spouseMinor: [{ relation: 'Spouse', amount: 20000 }],
        foreign: [{ country: 'United Kingdom', grossForeignIncome: 50000, foreignTaxPaid: 7500, tds: 1200 }],
        voluntary: [{ amountDisclosed: 100000 }],
        exempt: [
          { type: 'Income from Old Home', grossIncome: 18000, relatedExpenses: 3000 },
          { type: 'Universal Pension Scheme', grossInterest: 12000, relatedExpenses: 2000 },
          { type: 'Foreign Remittance', amount: 5000 },
        ],
      },
    };

    const summary = extractIndividualSummaryFromRegularContext('individual|2026-2027|sup-1', ctx);
    assert.equal(summary.heads.employment, 600000);
    assert.equal(summary.supplementaryHeads.firm, 40000);
    assert.equal(summary.supplementaryHeads.aop, 30000);
    assert.equal(summary.supplementaryHeads.spouseMinor, 20000);
    assert.equal(summary.supplementaryHeads.foreign, 50000);
    assert.equal(summary.supplementaryHeads.voluntary, 100000);
    assert.equal(summary.foreignTaxPaid, 7500, 'foreignTaxPaid tracked on its own field');
    assert.equal(summary.tds, 3700, 'domestic TDS = 2000 + 500 + 1200 without merging foreignTaxPaid (7500)');
    assert.equal(summary.exemptIncome, 30000, 'exempt income = 15000 + 10000 + 5000, separate from taxable heads');

    // Non-Resident excludes foreign & foreignTaxPaid + foreign TDS even when foreign=true
    const nonRes = extractIndividualSummaryFromRegularContext('individual|2026-2027|sup-1', {
      ...ctx,
      assessment: { ...(ctx['assessment'] as Record<string, unknown>), resident: 'Non Resident' },
    });
    assert.equal(nonRes.supplementaryHeads.foreign, 0);
    assert.equal(nonRes.foreignTaxPaid, 0);
    assert.equal(nonRes.tds, 2500);

    // Turning exempt=No excludes exemptIncome even when entries.exempt exists (preserving entries in draft)
    const exemptOff = extractIndividualSummaryFromRegularContext('individual|2026-2027|sup-1', {
      ...ctx,
      assessment: { ...(ctx['assessment'] as Record<string, unknown>), exempt: 'No' },
    });
    assert.equal(exemptOff.exemptIncome, 0);
    assert.equal(exemptOff.supplementaryHeads.firm, 40000);
  });

  it('tracks Firm 40,000 -> 80,000 revision with unchanged TDS, preserves immutable original, and keeps exempt/foreignTaxPaid separate in diff', () => {
    const immutableSnapshot: Record<string, unknown> = {
      assessment: {
        year: '2026-2027',
        taxpayerName: 'Kamrul Hasan',
        tin: '667788990011',
        resident: 'Resident',
        taxable: 'Yes',
        exempt: 'Yes',
        heads: ['employment'],
        firm: true,
        foreign: true,
      },
      entries: {
        employment: [{ basicSalary: 500000, tds: 1000 }],
        firm: [{ firmName: 'Delta Associates', shareOfIncome: 40000, tds: 500 }],
        foreign: [{ country: 'Singapore', grossForeignIncome: 25000, foreignTaxPaid: 4000 }],
        exempt: [{ type: 'Income from Old Home', grossIncome: 20000, relatedExpenses: 5000 }],
      },
      payment: {
        taxRegular: 6000,
      },
    };
    const storage = createMemoryStorage({
      [INDIVIDUAL_REGULAR_STORAGE_KEY]: JSON.stringify({ version: 2, contexts: {} }),
    });
    const submittedOriginal = {
      key: 'individual-regular::667788990011::2026-2027::orig-firm',
      context: 'individual-regular' as const,
      entityId: '667788990011',
      entityName: 'Kamrul Hasan',
      assessmentYear: '2026-2027',
      returnId: 'orig-firm',
      currency: 'BDT' as const,
      amountDue: 4500,
      settledAmount: 4500,
      method: 'Card' as const,
      transactionId: 'SIM-PAY-FIRM-1',
      paymentOutcome: 'success' as const,
      paymentAtIso: '2026-12-30T08:00:00.000Z',
      settledAmountFingerprint: 'BDT:4500.00',
      submissionStatus: 'submitted' as const,
      submissionRef: 'SIM-SUB-FIRM-1',
      submittedAtIso: '2026-12-30T08:05:00.000Z',
      immutableOriginalSnapshot: immutableSnapshot,
      attempts: [],
      updatedAtIso: '2026-12-30T08:05:00.000Z',
    };

    const created = createLinkedRevisionDraftFromSubmittedOriginal(
      storage,
      submittedOriginal,
      undefined,
      new Date('2026-12-30T09:00:00.000Z'),
    );
    assert.equal(created.ok, true);
    if (!created.ok) return;

    assert.equal(created.draft.original.supplementaryHeads?.firm, 40000);
    assert.equal(created.draft.original.supplementaryHeads?.foreign, 25000);
    assert.equal(created.draft.original.exemptIncome, 15000);
    assert.equal(created.draft.original.foreignTaxPaid, 4000);
    assert.equal(created.draft.original.sourceTaxTds, 1500);

    // Edit Firm shareOfIncome 40,000 -> 80,000 inside rvr-* copy without changing TDS, plus increase taxRegular 6,000 -> 9,000
    const regStore = JSON.parse(storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY)!);
    const revCtx = regStore.contexts[created.draft.revisionContextKey!];
    revCtx.entries.firm[0].shareOfIncome = 80000;
    revCtx.entries.foreign[0].foreignTaxPaid = 5500;
    revCtx.entries.exempt[0].grossIncome = 28000; // net exempt becomes 23,000
    revCtx.payment.taxRegular = 9000;
    storage.setItem(INDIVIDUAL_REGULAR_STORAGE_KEY, JSON.stringify(regStore));

    const live = extractIndividualSummaryFromRegularContext(created.draft.revisionContextKey!, revCtx);
    assert.equal(hasLinkedRevisionCopySummaryChanged(created.draft, live), true);

    const refreshed = refreshLinkedRevisionFromCopy(
      storage,
      { ...created.draft, status: 'review-confirmed', reason: 'Updated partner firm share & exempt maintenance.' },
      new Date('2026-12-30T09:30:00.000Z'),
    );
    assert.equal(refreshed.ok, true);
    if (!refreshed.ok) return;

    assert.equal(refreshed.draft.status, 'draft');
    assert.equal(refreshed.draft.amendedSupplementaryHeads?.firm, 80000);
    assert.equal(refreshed.draft.amendedForeignTaxPaid, 5500);
    assert.equal(refreshed.draft.amendedExemptIncome, 23000);
    assert.equal(refreshed.draft.amendedSourceTaxTds, 1500, 'TDS remains unchanged at 1500');
    assert.equal(refreshed.draft.original.supplementaryHeads?.firm, 40000, 'immutable original preserved');
    assert.equal(hasLinkedRevisionCopySummaryChanged(refreshed.draft, live), false);

    const diff = computeRevisionDiff(refreshed.draft);
    assert.equal(diff.primaryIncomeBefore, 500000);
    assert.equal(diff.primaryIncomeAfter, 500000);
    assert.equal(diff.supplementaryIncomeBefore, 65000);
    assert.equal(diff.supplementaryIncomeAfter, 105000);
    assert.equal(diff.supplementaryIncomeDelta, 40000);
    assert.equal(diff.totalIncomeBefore, 565000, 'taxable total excludes exemptIncome (15,000)');
    assert.equal(diff.totalIncomeAfter, 605000, 'taxable total excludes exemptIncome (23,000)');
    assert.equal(diff.totalIncomeDelta, 40000);
    assert.equal(diff.exemptIncomeBefore, 15000);
    assert.equal(diff.exemptIncomeAfter, 23000);
    assert.equal(diff.exemptIncomeDelta, 8000);
    assert.equal(diff.rows.find((r) => r.id === 'firm')?.delta, 40000);
    assert.equal(diff.rows.find((r) => r.id === 'foreignTaxPaid')?.delta, 1500);
    assert.equal(diff.rows.find((r) => r.id === 'sourceTaxTds')?.delta, 0);

    const paySummary = extractRev10TaxPaymentSummary(created.draft.revisionContextKey!, revCtx);
    assert.equal(paySummary.netPayable, 7500); // 9000 - 1500
    assert.equal(computeRevisionAdditionalPayable(4500, paySummary.netPayable!).additionalDue, 3000);
  });

  it('maintains backward compatibility for legacy drafts and rejects negative supplementary/exempt/foreignTaxPaid values', () => {
    const legacyDraft = {
      key: 'individual::123456789012::2026-2027::draft::legacy-no-sup',
      assessmentYear: '2026-2027',
      original: sampleOriginal(),
      reason: 'Legacy draft without supplementary fields',
      amendedHeads: { ...createZeroIndividualHeads(), employment: 700000 },
      amendedSourceTaxTds: 12000,
      amendedInvestmentRebateBase: 100000,
      amendedExpenditureTotal: 320000,
      amendedNetAssetsTotal: 2500000,
      status: 'draft' as const,
      savedAtIso: '2026-12-30T00:00:00.000Z',
      updatedAtLabel: 'Saved earlier',
    };
    assert.equal(validateIndividualRevisionDraft(legacyDraft).valid, true);
    const diff = computeRevisionDiff(legacyDraft);
    assert.equal(diff.supplementaryIncomeBefore, 0);
    assert.equal(diff.supplementaryIncomeAfter, 0);
    assert.equal(diff.exemptIncomeBefore, 0);
    assert.equal(diff.exemptIncomeAfter, 0);
    assert.equal(diff.totalIncomeBefore, 695000);
    assert.equal(diff.totalIncomeAfter, 700000);

    const badSup = validateIndividualRevisionDraft({
      ...legacyDraft,
      amendedSupplementaryHeads: { firm: -100, aop: 0, spouseMinor: 0, foreign: 0, voluntary: 0 },
      amendedExemptIncome: -50,
      amendedForeignTaxPaid: -20,
    });
    assert.equal(badSup.valid, false);
    assert.ok(badSup.errors['amended_firm']);
    assert.ok(badSup.errors['amended_exemptIncome']);
    assert.ok(badSup.errors['amended_foreignTaxPaid']);
  });

  it('reconciles reduced-rate Salary (97,000 / 7,600), zero & multi-employer cases, toggle states, linked-copy revision (112,000 / 9,000), and single-source sync', () => {
    // 1. Standalone 97,000 taxable / 7,600 exempt + zero case
    const soloSro = extractIndividualSummaryFromRegularContext('individual|2026-2027|sro-solo', {
      assessment: { year: '2026-2027', taxpayerName: 'SRO Earner', tin: '556677889900', taxable: 'Yes', exempt: 'No', heads: ['employment'] },
      entries: {
        employment: [{ type: 'Salary Subject to Reduced Tax Rate', taxableIncome: 97000, exemptIncome: 7600, tds: 400 }],
      },
      payment: { taxRegular: 1200 },
    });
    assert.equal(soloSro.heads.employment, 97000);
    assert.equal(soloSro.exemptIncome, 7600);
    assert.equal(soloSro.tds, 400);

    const zeroSro = extractIndividualSummaryFromRegularContext('individual|2026-2027|sro-zero', {
      assessment: { year: '2026-2027', taxpayerName: 'Zero SRO', tin: '556677889900', taxable: 'Yes', exempt: 'No', heads: ['employment'] },
      entries: {
        employment: [{ type: 'Salary Subject to Reduced Tax Rate', taxableIncome: 0, exemptIncome: 0 }],
      },
    });
    assert.equal(zeroSro.heads.employment, 0);
    assert.equal(zeroSro.exemptIncome, 0);

    // 2. Multiple employers + head unchecked vs re-enabled + taxable='No'
    const multiCtx: Record<string, unknown> = {
      assessment: { year: '2026-2027', taxpayerName: 'Multi Employer', tin: '556677889900', taxable: 'Yes', exempt: 'Yes', heads: ['employment'] },
      entries: {
        employment: [
          { type: 'Government Pay Scale (Payment through iBAS++)', basicSalary: 300000 },
          { type: 'Salary Subject to Reduced Tax Rate', taxableIncome: 97000, exemptIncome: 7600, tds: 400 },
          { type: 'Private/Other than Government Pay Scale', basicSalary: 120000, tds: 600 },
        ],
        exempt: [{ type: 'Foreign Remittance', amount: 2400 }],
      },
    };
    const multiActive = extractIndividualSummaryFromRegularContext('individual|2026-2027|sro-multi', multiCtx);
    assert.equal(multiActive.heads.employment, 300000 + 97000 + 120000);
    assert.equal(multiActive.exemptIncome, 7600 + 2400);
    assert.equal(multiActive.tds, 1000);

    const headOff = extractIndividualSummaryFromRegularContext('individual|2026-2027|sro-multi', {
      ...multiCtx,
      assessment: { ...(multiCtx['assessment'] as Record<string, unknown>), heads: [] },
    });
    assert.equal(headOff.heads.employment, 0);
    assert.equal(headOff.exemptIncome, 2400, 'unchecked employment drops its reduced-rate exemption while keeping general exempt=Yes');
    assert.equal(headOff.tds, 0);

    const taxOff = extractIndividualSummaryFromRegularContext('individual|2026-2027|sro-multi', {
      ...multiCtx,
      assessment: { ...(multiCtx['assessment'] as Record<string, unknown>), taxable: 'No' },
    });
    assert.equal(taxOff.heads.employment, 0);
    assert.equal(taxOff.exemptIncome, 2400);

    // 3. Revision lifecycle from immutable original (97,000 / 7,600, gross tax 1,200, TDS 400 -> settled 800) to (112,000 / 9,000, gross tax 1,700, TDS 400 -> due 1,300 -> add 500)
    const immutableSnap: Record<string, unknown> = {
      assessment: { year: '2026-2027', taxpayerName: 'SRO Reviser', tin: '556677889900', resident: 'Resident', taxable: 'Yes', exempt: 'No', heads: ['employment'] },
      entries: {
        employment: [{ type: 'Salary Subject to Reduced Tax Rate', taxableIncome: 97000, exemptIncome: 7600, applicableTax: 1200, tds: 400 }],
      },
      payment: { taxRegular: 1200 },
    };
    const storage = createMemoryStorage({
      [INDIVIDUAL_REGULAR_STORAGE_KEY]: JSON.stringify({ version: 2, contexts: {} }),
    });
    const submittedOrig = {
      key: 'individual-regular::556677889900::2026-2027::orig-sro',
      context: 'individual-regular' as const,
      entityId: '556677889900',
      entityName: 'SRO Reviser',
      assessmentYear: '2026-2027',
      returnId: 'orig-sro',
      currency: 'BDT' as const,
      amountDue: 800,
      settledAmount: 800,
      method: 'Card' as const,
      transactionId: 'SIM-PAY-SRO-1',
      paymentOutcome: 'success' as const,
      paymentAtIso: '2026-12-30T08:00:00.000Z',
      settledAmountFingerprint: 'BDT:800.00',
      submissionStatus: 'submitted' as const,
      submissionRef: 'SIM-SUB-SRO-1',
      submittedAtIso: '2026-12-30T08:05:00.000Z',
      immutableOriginalSnapshot: immutableSnap,
      attempts: [],
      updatedAtIso: '2026-12-30T08:05:00.000Z',
    };
    const created = createLinkedRevisionDraftFromSubmittedOriginal(
      storage,
      submittedOrig,
      undefined,
      new Date('2026-12-30T09:00:00.000Z'),
    );
    assert.equal(created.ok, true);
    if (!created.ok) return;
    assert.equal(created.draft.original.heads.employment, 97000);
    assert.equal(created.draft.original.exemptIncome, 7600);
    assert.equal(created.draft.amendedHeads.employment, 97000);
    assert.equal(created.draft.amendedExemptIncome, 7600);

    // Mutate rvr-* copy to 112,000 taxable / 9,000 exempt, taxRegular 1,700 (no timestamp bump to prove sync never skips!)
    const regStore = JSON.parse(storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY)!);
    const revCtx = regStore.contexts[created.draft.revisionContextKey!];
    revCtx.entries.employment[0].taxableIncome = 112000;
    revCtx.entries.employment[0].exemptIncome = 9000;
    revCtx.entries.employment[0].applicableTax = 1700;
    revCtx.payment.taxRegular = 1700;
    storage.setItem(INDIVIDUAL_REGULAR_STORAGE_KEY, JSON.stringify(regStore));

    const refreshed = refreshLinkedRevisionFromCopy(
      storage,
      { ...created.draft, reason: 'Corrected SRO reduced-rate salary & exemption' },
      new Date('2026-12-30T09:05:00.000Z'),
    );
    assert.equal(refreshed.ok, true);
    if (!refreshed.ok) return;

    assert.equal(refreshed.draft.original.heads.employment, 97000, 'original remains immutable');
    assert.equal(refreshed.draft.original.exemptIncome, 7600, 'original exempt remains immutable');
    assert.equal(refreshed.draft.amendedHeads.employment, 112000);
    assert.equal(refreshed.draft.amendedExemptIncome, 9000);

    // Also prove applyAuthoritativeSummaryToLinkedDraft overrides any tampered summary object cleanly
    const tamperedDraft = { ...refreshed.draft, amendedHeads: { ...refreshed.draft.amendedHeads, employment: 999999 }, amendedExemptIncome: 1 };
    const liveSummary = extractIndividualSummaryFromRegularContext(created.draft.revisionContextKey!, revCtx);
    const healed = applyAuthoritativeSummaryToLinkedDraft(tamperedDraft, liveSummary);
    assert.equal(healed.amendedHeads.employment, 112000);
    assert.equal(healed.amendedExemptIncome, 9000);

    const diff = computeRevisionDiff(healed);
    assert.equal(diff.totalIncomeBefore, 97000);
    assert.equal(diff.totalIncomeAfter, 112000);
    assert.equal(diff.totalIncomeDelta, 15000);
    assert.equal(diff.exemptIncomeBefore, 7600);
    assert.equal(diff.exemptIncomeAfter, 9000);
    assert.equal(diff.exemptIncomeDelta, 1400);

    const pay = extractRev10TaxPaymentSummary(created.draft.revisionContextKey!, revCtx);
    assert.equal(pay.netPayable, 1300);
    assert.equal(computeRevisionAdditionalPayable(800, pay.netPayable!).additionalDue, 500);
  });

  it('keeps taxable vs exempt separate across all 5 reduced-rate income heads regardless of assessment.exempt toggle', () => {
    const all5Ctx: Record<string, unknown> = {
      assessment: {
        year: '2026-2027',
        taxpayerName: 'All 5 Reduced Heads',
        tin: '778899001122',
        taxable: 'Yes',
        exempt: 'No',
        heads: ['employment', 'business', 'capitalGain', 'financialAssets', 'otherSources'],
      },
      entries: {
        employment: [{ type: 'Salary Subject to Reduced Tax Rate', taxableIncome: 97000, exemptIncome: 7600, tds: 400 }],
        business: [{ businessCategory: 'Income Subject to Reduced Tax Rate', turnover: 1000, costOfGoodsSold: 400, exemptIncome: 100, tds: 50 }],
        capitalGain: [{ type: 'Gain subject to reduced tax rate', saleProceeds: 5000, acquisitionCost: 2000, exemptIncome: 300, tds: 150 }],
        financialAssets: [{ type: 'Income Subject to Reduced Tax Rate', grossAmountReceived: 1000, relatedExpenses: 150, exemptIncome: 100, tds: 80 }],
        otherSources: [{ type: 'Income Subject to Reduced Tax Rate', grossAmountReceived: 2000, relatedExpenses: 500, exemptIncome: 250, tds: 70 }],
        exempt: [{ type: 'Foreign Remittance', amount: 500 }],
      },
    };
    const summaryNoExemptToggle = extractIndividualSummaryFromRegularContext('individual|2026-2027|all5-no', all5Ctx);
    assert.equal(summaryNoExemptToggle.heads.employment, 97000);
    assert.equal(summaryNoExemptToggle.heads.business, 500);
    assert.equal(summaryNoExemptToggle.heads.capitalGain, 2700);
    assert.equal(summaryNoExemptToggle.heads.financialAssets, 750);
    assert.equal(summaryNoExemptToggle.heads.otherSources, 1250);
    // 7,600 + 100 + 300 + 100 + 250 = 8,350 (entries.exempt=500 excluded when assessment.exempt === 'No')
    assert.equal(summaryNoExemptToggle.exemptIncome, 8350);
    assert.equal(summaryNoExemptToggle.tds, 750);

    const summaryWithExemptToggle = extractIndividualSummaryFromRegularContext('individual|2026-2027|all5-yes', {
      ...all5Ctx,
      assessment: { ...(all5Ctx['assessment'] as Record<string, unknown>), exempt: 'Yes' },
    });
    assert.equal(summaryWithExemptToggle.heads.employment, 97000);
    assert.equal(summaryWithExemptToggle.exemptIncome, 8350 + 500);
  });
});





