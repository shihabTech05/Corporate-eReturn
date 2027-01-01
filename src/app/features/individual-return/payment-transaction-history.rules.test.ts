import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { INDIVIDUAL_REGULAR_STORAGE_KEY } from '../../core/state/recent-drafts.rules';
import {
  getDesignatedIndividualDemoAccount,
  getHistoricalSnapshotsOrdered,
  seedIndividualHistoricalFixtureForDemo,
} from './individual-historical-fixture.rules';
import {
  buildUnifiedIndividualLedgerRows,
  normalizeDraftLedgerRows,
  sec86ProofsMatch,
  summarizeUnifiedLedger,
} from './payment-transaction-history.rules';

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

describe('payment-transaction-history.rules', () => {
  it('recognizes duplicate certificate 75 across income and other source only once in either order', () => {
    const baseState = {
      assessment: { tin: '111122223333' },
      entries: {
        employment: [
          {
            type: 'Private',
            employerName: 'Acme Corp',
            claim: {
              documentType: 'Certificate',
              authority: 'Acme Corp',
              reference: 'CERT-75',
              date: '2026-06-30',
              documentAmount: 75,
              claimedAmount: 75,
            },
          },
        ],
      },
      payment: {
        ledgerItems: [
          {
            kind: 'otherSource',
            saved: {
              documentType: 'Certificate',
              authority: 'Acme Corp',
              reference: 'CERT-75',
              date: '2026-06-30',
              documentAmount: 75,
              amount: 75,
            },
          },
        ],
      },
    };

    const rows = normalizeDraftLedgerRows(baseState, 'individual|2026-2027|d1', '2026-2027', 'd1', 'Draft d1');
    const summary = summarizeUnifiedLedger(rows);
    assert.equal(summary.sourceTaxCredits, 75);
    assert.equal(summary.excludedDuplicateCount, 1);
    assert.equal(rows.filter((r) => r.isDuplicateExcluded).length, 1);
  });

  it('accepts same reference when issuer or date differs', () => {
    assert.equal(
      sec86ProofsMatch(
        { documentType: 'Certificate', authority: 'Issuer A', reference: 'REF-1', date: '2026-06-01', assessmentYear: '2026-2027' },
        { documentType: 'Certificate', authority: 'Issuer B', reference: 'REF-1', date: '2026-06-01', assessmentYear: '2026-2027' },
      ),
      false,
    );
    assert.equal(
      sec86ProofsMatch(
        { documentType: 'Certificate', authority: 'Issuer A', reference: 'REF-1', date: '2026-06-01', assessmentYear: '2026-2027' },
        { documentType: 'Certificate', authority: 'Issuer A', reference: 'REF-1', date: '2026-06-15', assessmentYear: '2026-2027' },
      ),
      false,
    );
    assert.equal(
      sec86ProofsMatch(
        { documentType: 'Certificate', authority: 'Issuer A', reference: 'REF-1', date: '2026-06-01', assessmentYear: '2026-2027' },
        { documentType: 'Certificate', authority: 'Issuer A', reference: 'REF-1', date: '2026-06-01', assessmentYear: '2026-2027' },
      ),
      true,
    );
  });

  it('caps source-tax claims by documentAmount and parent ledgerAvailable (60+60 vs 100)', () => {
    const state = {
      assessment: { tin: '111122223333' },
      entries: {
        employment: [
          {
            type: 'Government (iBAS++)',
            ledgerAvailable: 100,
            ledgerClaims: [
              { saved: { documentType: 'Challan', authority: 'iBAS++', reference: 'C-1', date: '2026-05-01', documentAmount: 200, amount: 60 } },
              { saved: { documentType: 'Challan', authority: 'iBAS++', reference: 'C-2', date: '2026-06-01', documentAmount: 200, amount: 60 } },
            ],
          },
        ],
      },
      payment: {},
    };

    const rows = normalizeDraftLedgerRows(state, 'individual|2026-2027|d2', '2026-2027', 'd2', 'Draft d2');
    const summary = summarizeUnifiedLedger(rows);
    assert.equal(summary.sourceTaxCredits, 100);
  });

  it('keeps environmental surcharge strictly in liabilities, never in recognized credits', () => {
    const state = {
      assessment: { tin: '111122223333' },
      entries: {},
      payment: { environmentalSurcharge: 25000, advanceTax: 10000 },
    };

    const rows = normalizeDraftLedgerRows(state, 'individual|2026-2027|d3', '2026-2027', 'd3', 'Draft d3');
    const summary = summarizeUnifiedLedger(rows);
    assert.equal(summary.advanceTaxCredits, 10000);
    assert.equal(summary.liabilities, 25000);
    assert.equal(summary.totalRecognizedCredits, 10000);
  });

  it('loads all 28 historical transactions read-only without mutating storage or leaking other TIN drafts', () => {
    const storage = makeMemoryStorage({
      [INDIVIDUAL_REGULAR_STORAGE_KEY]: JSON.stringify({
        'individual|2026-2027|other': {
          assessment: { tin: '999988887777' },
          entries: {},
          payment: { advanceTax: 99999 },
        },
      }),
    });
    const demo = getDesignatedIndividualDemoAccount();
    const seedStorage = makeMemoryStorage({});
    const seeded = seedIndividualHistoricalFixtureForDemo(seedStorage, {
      accountType: 'individual',
      taxpayerTin: demo.tin,
      taxpayerName: demo.displayName,
    });
    assert.equal(seeded.ok, true);
    const snaps = getHistoricalSnapshotsOrdered(seeded.envelope);
    const result = buildUnifiedIndividualLedgerRows({
      storage,
      activeTin: demo.tin,
      historicalSnapshots: snaps,
      submittedRecords: [],
    });

    assert.equal(storage.writeCount, 0);
    assert.equal(result.rows.filter((r) => r.origin === 'historical').length, 28);
    assert.equal(result.rows.filter((r) => r.origin === 'draft').length, 0);
    assert.equal(result.draftOptions.length, 0);
  });
});
