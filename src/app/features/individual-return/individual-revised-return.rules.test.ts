import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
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
});
