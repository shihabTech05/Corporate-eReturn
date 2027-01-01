import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { INDIVIDUAL_REGULAR_STORAGE_KEY } from '../../core/state/recent-drafts.rules';
import { SimulatedSettlementRecord } from '../../core/state/simulated-payment.rules';
import { resolveIndividualBusinessLinkage } from './individual-business-linkage.rules';

function makeMemoryStorage(initial: Record<string, string>) {
  const map = new Map<string, string>(Object.entries(initial));
  let writes = 0;
  return {
    get length() {
      return map.size;
    },
    get writeCount() {
      return writes;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      writes += 1;
      map.set(key, value);
    },
    removeItem(key: string) {
      writes += 1;
      map.delete(key);
    },
  };
}

describe('individual-business-linkage.rules', () => {
  it('reads active Individual v2 draft business turnover and net profit matching Rev10 while ignoring U/S 56 and other TINs', () => {
    const storage = makeMemoryStorage({
      [INDIVIDUAL_REGULAR_STORAGE_KEY]: JSON.stringify({
        version: 2,
        contexts: {
          'individual|2026-2027|other-tin-draft': {
            assessment: { tin: '999988887777', taxable: 'Yes', heads: ['business'] },
            entries: {
              business: [{ businessCategory: 'Regular Business Income', businessName: 'Other Tin Co', turnover: 999999, netIncome: 500000 }],
            },
            updatedAt: '2027-01-01T09:00:00.000Z',
          },
          'individual|2025-2026|prior-ay': {
            assessment: { tin: '482910374652', taxable: 'Yes', heads: ['business'] },
            entries: {
              business: [{ businessCategory: 'Regular Business Income', businessName: 'Old AY Biz', turnover: 888888, netIncome: 400000 }],
            },
            updatedAt: '2027-01-01T09:00:00.000Z',
          },
          'individual|2026-2027|d-active': {
            assessment: { tin: '482910374652', taxable: 'Yes', heads: ['employment', 'business'] },
            entries: {
              business: [
                {
                  businessCategory: 'Regular Business Income',
                  businessName: 'Delta Consultancy',
                  turnover: 1200000,
                  costOfGoodsSold: 400000,
                  administrativeExpenses: 150000,
                  depreciation: 50000,
                },
                {
                  businessCategory: 'Income Subject to Reduced Tax Rate',
                  businessName: 'IT Export Unit',
                  turnover: 500000,
                  costOfGoodsSold: 100000,
                  exemptIncome: 80000,
                },
                {
                  businessCategory: 'Special Business Income',
                  specialBusinessType: 'Failure of deduction, collection or Payment of Source Tax [U/S 56]',
                  turnover: 900000,
                  tdsApplicableAmount: 100000,
                },
              ],
            },
            updatedAt: '2027-01-01T08:00:00.000Z',
          },
        },
      }),
    });

    const summary = resolveIndividualBusinessLinkage({
      storage,
      activeTin: '482910374652',
      assessmentYear: '2026-2027',
    });

    assert.equal(storage.writeCount, 0, 'read-only lookup never writes storage');
    assert.equal(summary.origin, 'draft');
    assert.equal(summary.draftId, 'd-active');
    assert.equal(summary.entries.length, 2);
    assert.equal(summary.totalTurnover, 1700000);
    assert.equal(summary.totalNetProfit, 1000000); // 600,000 + 400,000
    assert.equal(summary.totalTaxableBusinessIncome, 920000); // 600,000 + (400,000 - 80,000)
  });

  it('excludes business entries when the business head is unchecked or taxable is No', () => {
    const storage = makeMemoryStorage({
      [INDIVIDUAL_REGULAR_STORAGE_KEY]: JSON.stringify({
        version: 2,
        contexts: {
          'individual|2026-2027|d-inactive': {
            assessment: { tin: '482910374652', taxable: 'Yes', heads: ['employment'] },
            entries: {
              business: [{ businessCategory: 'Regular Business Income', turnover: 500000, netIncome: 100000 }],
            },
          },
        },
      }),
    });

    const summary = resolveIndividualBusinessLinkage({
      storage,
      activeTin: '482910374652',
      assessmentYear: '2026-2027',
    });

    assert.equal(summary.origin, 'draft');
    assert.equal(summary.entries.length, 0);
    assert.equal(summary.totalTurnover, 0);
  });

  it('falls back to immutable submitted original snapshot when no active draft has business entries', () => {
    const storage = makeMemoryStorage({});
    const submitted: SimulatedSettlementRecord = {
      key: 'individual-regular::482910374652::2026-2027::orig-1',
      context: 'individual-regular',
      entityId: '482910374652',
      entityName: 'Nasim Rahman',
      assessmentYear: '2026-2027',
      returnId: 'orig-1',
      currency: 'BDT',
      amountDue: 0,
      settledAmount: 0,
      method: 'Internet Banking',
      transactionId: null,
      paymentOutcome: 'no-payment-due',
      paymentAtIso: null,
      settledAmountFingerprint: '0',
      submissionStatus: 'submitted',
      submissionRef: 'SIM-2026-01',
      submittedAtIso: '2027-01-01T07:00:00.000Z',
      immutableOriginalSnapshot: {
        assessment: { tin: '482910374652', taxable: 'Yes', heads: ['business'] },
        entries: {
          business: [{ businessCategory: 'Regular Business Income', businessName: 'Submitted Practice', turnover: 750000, costOfGoodsSold: 430000 }],
        },
      },
      attempts: [],
      updatedAtIso: '2027-01-01T07:00:00.000Z',
    };

    const summary = resolveIndividualBusinessLinkage({
      storage,
      activeTin: '482910374652',
      assessmentYear: '2026-2027',
      submittedOriginal: submitted,
    });

    assert.equal(summary.origin, 'submitted');
    assert.equal(summary.entries.length, 1);
    assert.equal(summary.totalTurnover, 750000);
    assert.equal(summary.totalNetProfit, 320000);
  });
});
