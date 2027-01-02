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
      assessment: { tin: '111122223333', taxable: 'Yes', heads: ['employment'] },
      entries: {
        employment: [
          {
            type: 'Private/Other than Government Pay Scale',
            employerName: 'Acme Corp',
            ledgerClaims: [{ saved: {
              sourceType: 'Private/Other than Government Pay Scale',
              documentType: 'Certificate',
              authority: 'Acme Corp',
              reference: 'CERT-75',
              date: '2026-06-30',
              documentAmount: 75,
              amount: 75,
            } }],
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
      assessment: { tin: '111122223333', taxable: 'Yes', heads: ['employment'] },
      entries: {
        employment: [
          {
            type: 'Government Pay Scale (Payment through iBAS++)',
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
      assessment: { tin: '111122223333', taxable: 'Yes', heads: ['employment'] },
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
      [INDIVIDUAL_REGULAR_STORAGE_KEY]: JSON.stringify({version: 2, contexts: {
        'individual|2026-2027|other': {
          assessment: { tin: '999988887777' },
          entries: {},
          payment: { advanceTax: 99999 },
        },
      }}),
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

import { recordSimulatedPaymentAttempt, completeSimulatedSubmission } from '../../core/state/simulated-payment.rules';
it('reads real scoped version-2 contexts and immutable submitted salary details without counting the submitted draft again', () => {
  const tin='111122223333', ay='2026-2027';
  const snapshot={assessment:{tin,year:ay,taxable:'Yes',heads:['employment']},
    entries:{employment:[{type:'Private/Other than Government Pay Scale',basicSalary:1000000,
      ledgerClaims:[{saved:{documentType:'Certificate',authority:'Synthetic employer',reference:'SALARY-75',date:'2026-06-30',documentAmount:75,amount:75}}]}]},
    payment:{}};
  const storage=makeMemoryStorage({[INDIVIDUAL_REGULAR_STORAGE_KEY]:JSON.stringify({version:2,contexts:{
    'individual|2026-2027|salary':snapshot,
    'individual|2026-2027|foreign':{...snapshot,assessment:{...snapshot.assessment,tin:'999988887777'}},
    'individual|2025-2026|other-ay':{...snapshot,assessment:{...snapshot.assessment,year:'2025-2026'},payment:{advanceTax:100}},
  }})});
  const attempt=recordSimulatedPaymentAttempt(storage,{context:'individual-regular',entityId:tin,entityName:'Synthetic taxpayer',assessmentYear:ay,returnId:'salary',amountDue:0,method:'Card'},'no-payment-due');
  assert.equal(attempt.ok,true);
  const submitted=completeSimulatedSubmission(storage,'individual-regular',tin,ay,'salary',0,snapshot);
  assert.equal(submitted.ok,true);
  if(!submitted.ok)return;
  const writes=storage.writeCount;
  const result=buildUnifiedIndividualLedgerRows({storage,activeTin:tin,historicalSnapshots:[],submittedRecords:[submitted.record],selectedAssessmentYear:ay});
  assert.equal(storage.writeCount,writes);
  assert.equal(result.draftOptions.some(d=>d.draftId==='salary'||d.draftId==='foreign'),false);
  const rows=result.rows.filter(r=>r.reference==='SALARY-75'&&r.assessmentYear===ay);
  assert.equal(rows.length,1);
  assert.equal(rows[0]?.origin,'submitted');
  assert.equal(rows[0]?.includedAmount,75);
  assert.equal(rows[0]?.readOnly,true);
  assert.equal(rows[0]?.editStep,null);
  const other=buildUnifiedIndividualLedgerRows({storage,activeTin:'999988887777',historicalSnapshots:[],submittedRecords:[submitted.record]});
  assert.equal(other.rows.some(r=>r.origin==='submitted'),false);
});

it('stores a supplied immutable full revised-return snapshot and excludes its linked mutable revision copy', () => {
  const tin='111122223333', ay='2026-2027', key='individual|2026-2027|rvr-test';
  const snapshot={assessment:{tin,year:ay,taxable:'Yes',heads:['employment']},
    entries:{employment:[{type:'Government Pay Scale (Payment through iBAS++)',ledgerClaims:[{saved:{documentType:'Certificate',reference:'REVISED-75',amount:75,documentAmount:75}}]}]},
    payment:{},_ledgerContextKey:key};
  const storage=makeMemoryStorage({[INDIVIDUAL_REGULAR_STORAGE_KEY]:JSON.stringify({version:2,contexts:{[key]:snapshot}})});
  assert.equal(recordSimulatedPaymentAttempt(storage,{context:'individual-regular',entityId:tin,entityName:'Synthetic taxpayer',assessmentYear:ay,returnId:'original-key',amountDue:0,method:'Card'},'no-payment-due').ok,true);
  const original=completeSimulatedSubmission(storage,'individual-regular',tin,ay,'original-key',0,snapshot);
  assert.equal(original.ok,true);
  if(!original.ok)return;
  const attempt=recordSimulatedPaymentAttempt(storage,{context:'individual-revised',entityId:tin,entityName:'Synthetic taxpayer',assessmentYear:ay,returnId:'revision-key',amountDue:0,method:'Card'},'no-payment-due');
  assert.equal(attempt.ok,true);
  const submitted=completeSimulatedSubmission(storage,'individual-revised',tin,ay,'revision-key',0,{...snapshot,_ledgerOriginalKey:original.record.key});
  assert.equal(submitted.ok,true);
  if(!submitted.ok)return;
  assert.equal(submitted.record.immutableOriginalSnapshot?.['_ledgerContextKey'],key);
  const result=buildUnifiedIndividualLedgerRows({storage,activeTin:tin,historicalSnapshots:[],submittedRecords:[original.record,submitted.record]});
  assert.equal(result.draftOptions.length,0);
  assert.equal(result.rows.find(r=>r.reference==='REVISED-75')?.includedAmount,75);
  assert.equal(result.rows.find(r=>r.reference==='REVISED-75')?.readOnly,true);
  assert.equal(result.rows.filter(r=>r.reference==='REVISED-75').length,2);
  assert.equal(result.rows.filter(r=>r.isSuperseded&&r.reference==='REVISED-75').length,1);
  assert.equal(summarizeUnifiedLedger(result.rows).sourceTaxCredits,75);
});

it('formats tax acronyms and BDT currency fields cleanly inside expanded row details', () => {
  const rows = normalizeDraftLedgerRows(
    {
      assessment: { tin: '111122223333', taxable: 'Yes', heads: ['employment'] },
      entries: {
        employment: [
          {
            type: 'Private/Other than Government Pay Scale',
            basicSalary: 600000,
            tds: 5000,
            ledgerAvailable: 3500,
            paymentAmount: 4500,
            dividend: 12000,
            sharePercent: 25,
            ledgerClaims: [
              {
                saved: {
                  documentType: 'Certificate',
                  authority: 'Acme Corp',
                  reference: 'CERT-600K',
                  date: '2026-06-30',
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
    'individual|2026-2027|fmt',
    '2026-2027',
    'fmt',
    'Draft fmt',
  );
  const claimRow = rows.find((r) => r.reference === 'CERT-600K');
  assert.ok(claimRow);
  assert.equal(claimRow.details['TDS'], '৳ 5,000');
  assert.equal(claimRow.details['Basic Salary'], '৳ 6,00,000');
  assert.equal(claimRow.details['Ledger Available'], '৳ 3,500');
  assert.equal(claimRow.details['Document Amount'], '৳ 4,500');
  assert.equal(claimRow.details['Amount'], '৳ 4,500');
  assert.equal(claimRow.details['Payment Amount'], '৳ 4,500');
  assert.equal(claimRow.details['Dividend'], '৳ 12,000');
  assert.equal(claimRow.details['Share Percent'], '25');
  assert.equal(claimRow.details['Reference'], 'CERT-600K');
  assert.equal(claimRow.details['Date'], '2026-06-30');
});

