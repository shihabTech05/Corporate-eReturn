import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildAllIndividualSimulatedDocuments,
  buildSimulatedDocumentSourceFromSettlement,
} from './individual-simulated-documents.rules';
import {
  evaluateIndividualRevisionEligibility,
  extractIndividualSummaryFromRegularContext,
  extractRev10TaxPaymentSummary,
} from './individual-revised-return.rules';
import { evaluateIndividualIt10bSummary, createDefaultIndividualAssessmentForm } from './individual-assessment-modal/individual-assessment-modal.rules';
import type { SimulatedSettlementRecord } from '../../core/state/simulated-payment.rules';

function sampleOriginal(overrides?: Partial<SimulatedSettlementRecord>): SimulatedSettlementRecord {
  return {
    key: 'individual-regular::123456789012::2026-2027::orig-1',
    context: 'individual-regular',
    entityId: '123456789012',
    entityName: 'Rahim <Test>',
    assessmentYear: '2026-2027',
    returnId: 'orig-1',
    currency: 'BDT',
    amountDue: 10000,
    settledAmount: 10000,
    method: 'Mobile Banking',
    paymentOutcome: 'success',
    paymentAtIso: '2026-10-01T10:00:00.000Z',
    settledAmountFingerprint: '10000',
    transactionId: 'SIM-TX-99',
    submissionStatus: 'submitted',
    submissionRef: 'LOCAL-SUB-ORIG-1',
    submittedAtIso: '2026-10-01T10:00:00.000Z',
    attempts: [],
    updatedAtIso: '2026-10-01T10:00:00.000Z',
    immutableOriginalSnapshot: {
      assessment: {
        year: '2026-2027',
        taxpayerName: 'Rahim <Test>',
        tin: '123456789012',
        zone: 'Barishal',
        circle: 'Circle-1',
      },
      payment: {
        taxRegular: 10000,
      },
    },
    ...overrides,
  };
}

test('buildAllIndividualSimulatedDocuments builds all 4 escaped local HTML documents', () => {
  const src = buildSimulatedDocumentSourceFromSettlement(sampleOriginal(), {
    totalIncome: 950000,
    taxableIncome: 950000,
    exemptIncome: 50000,
    totalPayable: 10000,
    totalCredits: 10000,
    isRevision: true,
    originalRef: 'LOCAL-SUB-ORIG-1',
    revisionReason: 'Added <corrected> bank interest',
  });
  const docs = buildAllIndividualSimulatedDocuments(src);
  assert.equal(docs.length, 4);
  assert.deepEqual(
    docs.map((d) => d.kind),
    ['return', 'acknowledgement', 'certificate', 'challan'],
  );
  for (const d of docs) {
    assert.ok(d.filename.endsWith('.html'));
    assert.ok(d.html.includes('REVISED'));
    assert.ok(!/SIMULATED|SYNTHETIC|NOT OFFICIAL/i.test(d.html));
    assert.ok(!d.html.includes('<Test>'), 'taxpayerName must be HTML-escaped');
    assert.ok(d.html.includes('Rahim &lt;Test&gt;'));
  }
  assert.ok(docs[0].html.includes('Added &lt;corrected&gt; bank interest'));
  assert.ok(docs[1].html.includes('Barishal / Circle-1'));
  assert.ok(docs[3].html.includes('CH-SIM-TX-99'));
});

test('evaluateIndividualRevisionEligibility enforces 180-day window, max 1 revision, audit block, and liability floor', () => {
  const orig = sampleOriginal();
  assert.equal(
    evaluateIndividualRevisionEligibility(orig, [orig], { asOfDate: '2026-12-01' }).eligible,
    true,
  );

  const expired = evaluateIndividualRevisionEligibility(orig, [orig], { asOfDate: '2027-06-01' });
  assert.equal(expired.eligible, false);
  assert.ok(expired.daysSinceOriginal !== null && expired.daysSinceOriginal > 180);

  const priorRev = sampleOriginal({
    key: 'individual-revised::123456789012::2026-2027::rev-1',
    context: 'individual-revised',
    returnId: 'rev-1',
  });
  const maxOne = evaluateIndividualRevisionEligibility(orig, [orig, priorRev], { asOfDate: '2026-12-01' });
  assert.equal(maxOne.eligible, false);
  assert.equal(maxOne.alreadyRevisedCount, 1);

  const audited = evaluateIndividualRevisionEligibility(orig, [orig], {
    asOfDate: '2026-12-01',
    isAuditSelected: true,
  });
  assert.equal(audited.eligible, false);
  assert.equal(audited.auditBlocked, true);

  const lowerFloor = evaluateIndividualRevisionEligibility(orig, [orig], {
    asOfDate: '2026-12-01',
    originalTotalPayable: 25000,
    revisedTotalPayable: 20000,
  });
  assert.equal(lowerFloor.eligible, false);
  assert.equal(lowerFloor.liabilityFloorViolated, true);
});

test('Section 86 cross-head proof dedup credits duplicate Certificate 75 once and enforces ledgerAvailable cap', () => {
  const summary = extractIndividualSummaryFromRegularContext('individual|2026-2027|dedup', {
    assessment: {
      year: '2026-2027',
      taxable: 'Yes',
      heads: ['employment', 'otherSources', 'financialAssets'],
    },
    entries: {
      employment: [
        {
          basicSalary: 400000,
          ledgerClaims: [
            { saved: { documentType: 'TDS Certificate', reference: 'CERT-75', amount: 75, documentAmount: 75 } },
          ],
        },
      ],
      otherSources: [
        {
          type: 'Royalty',
          netIncome: 10000,
          claim: {
            purpose: 'Royalties [ Section-91]',
            incomeType: 'Royalty',
            documentType: 'TDS Certificate',
            reference: 'cert-75',
            documentAmount: 75,
            claimedAmount: 75,
          },
        },
      ],
      financialAssets: [
        {
          type: 'Interest/Profit (Bank/FI)',
          grossInterest: 1000,
          claim: {
            purpose: 'Bank/FI Interest/Profit',
            incomeType: 'Interest/Profit (Bank/FI)',
            documentType: 'iBAS++',
            reference: 'IBAS-CAP-1',
            documentAmount: 200,
            ledgerAvailable: 100,
            claimedAmount: 150,
          },
        },
      ],
    },
  });
  assert.equal(summary.tds, 175, 'Certificate 75 counted once (75) + iBAS capped at available (100) = 175');
});

test('U/S 41(6) agriculture + U/S 56 business source-tax failure liabilities sum to 2,486,514 payable and zero income', () => {
  const ctx = {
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
          tdsApplicableAmount: 1507676,
        },
      ],
      business: [
        {
          businessCategory: 'Special Business Income',
          specialBusinessType: 'Failure of deduction, collection or Payment of Source Tax [U/S 56]',
          tdsApplicableAmount: 150000,
        },
      ],
    },
    payment: {},
  };
  const pay = extractRev10TaxPaymentSummary('individual|2026-2027|u41u56', ctx);
  assert.equal(pay.u41Liability, 2261514);
  assert.equal(pay.u56Liability, 225000);
  assert.equal(pay.totalPayable, 2486514);
  assert.equal(pay.sourceTaxCredit, 0);
});

test('evaluateIndividualIt10bSummary flags IT-10B & IT-10BB accurately', () => {
  const form = createDefaultIndividualAssessmentForm('2026-2027');
  form.taxable = 'Yes';
  form.it10bMotorCar = 'Yes';
  const res = evaluateIndividualIt10bSummary(form);
  assert.equal(res.it10bRequired, true);
  assert.equal(res.it10bbRequired, true);
  assert.ok(res.reasons.includes('Own a motor car'));
});
