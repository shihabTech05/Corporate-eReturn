import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SIMULATED_PAYMENT_STORAGE_KEY,
  completeSimulatedSubmission,
  computeRevisionAdditionalPayable,
  findSubmittedIndividualOriginal,
  invalidateStaleSettlement,
  isIndividualRevisionUnlocked,
  isSettlementStale,
  loadSimulatedPaymentStore,
  recordSimulatedPaymentAttempt,
} from './simulated-payment.rules';

function createMemoryStorage(initial: Record<string, string> = {}) {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    data,
    getItem: (k: string) => (data.has(k) ? data.get(k)! : null),
    setItem: (k: string, v: string) => {
      data.set(k, v);
    },
    removeItem: (k: string) => {
      data.delete(k);
    },
  };
}

test('individual revision stays locked on empty, failed, cancelled, and paid-not-submitted states', () => {
  const storage = createMemoryStorage();
  assert.equal(isIndividualRevisionUnlocked(storage, '2026-2027'), false);

  const failRes = recordSimulatedPaymentAttempt(
    storage,
    {
      context: 'individual-regular',
      entityId: '123456789012',
      entityName: 'Nadia Hasan',
      assessmentYear: '2026-2027',
      returnId: 'ind-draft-1',
      amountDue: 1500,
      method: 'Card',
    },
    'failed',
  );
  assert.equal(failRes.ok, true);
  assert.equal(isIndividualRevisionUnlocked(storage, '2026-2027'), false);

  const cancelRes = recordSimulatedPaymentAttempt(
    storage,
    {
      context: 'individual-regular',
      entityId: '123456789012',
      entityName: 'Nadia Hasan',
      assessmentYear: '2026-2027',
      returnId: 'ind-draft-1',
      amountDue: 1500,
      method: 'Mobile Banking',
    },
    'cancelled',
  );
  assert.equal(cancelRes.ok, true);
  assert.equal(isIndividualRevisionUnlocked(storage, '2026-2027'), false);

  const paidRes = recordSimulatedPaymentAttempt(
    storage,
    {
      context: 'individual-regular',
      entityId: '123456789012',
      entityName: 'Nadia Hasan',
      assessmentYear: '2026-2027',
      returnId: 'ind-draft-1',
      amountDue: 1500,
      method: 'Internet Banking',
    },
    'success',
  );
  assert.equal(paidRes.ok, true);
  if (paidRes.ok) {
    assert.equal(paidRes.record.submissionStatus, 'paid-not-submitted');
    assert.match(paidRes.record.transactionId ?? '', /^SIM-PAY-/);
    assert.equal(paidRes.record.attempts.length, 3);
  }
  // Paid without simulated local submission still keeps revision locked!
  assert.equal(isIndividualRevisionUnlocked(storage, '2026-2027'), false);

  // Duplicate click while already settled returns existing record without creating a new transaction
  const dupRes = recordSimulatedPaymentAttempt(
    storage,
    {
      context: 'individual-regular',
      entityId: '123456789012',
      entityName: 'Nadia Hasan',
      assessmentYear: '2026-2027',
      returnId: 'ind-draft-1',
      amountDue: 1500,
      method: 'Internet Banking',
    },
    'success',
  );
  assert.equal(dupRes.ok, true);
  if (dupRes.ok && paidRes.ok) {
    assert.equal(dupRes.duplicateIgnored, true);
    assert.equal(dupRes.record.transactionId, paidRes.record.transactionId);
  }
});

test('simulated submission requires immutable snapshot and isolates taxpayer/AY', () => {
  const storage = createMemoryStorage();
  recordSimulatedPaymentAttempt(
    storage,
    {
      context: 'individual-regular',
      entityId: '123456789012',
      entityName: 'Nadia Hasan',
      assessmentYear: '2026-2027',
      returnId: 'ind-1',
      amountDue: 2500,
      method: 'Card',
    },
    'success',
  );

  // Missing immutable snapshot is rejected
  const noSnap = completeSimulatedSubmission(
    storage,
    'individual-regular',
    '123456789012',
    '2026-2027',
    'ind-1',
    2500,
    null,
  );
  assert.equal(noSnap.ok, false);
  assert.equal(isIndividualRevisionUnlocked(storage, '2026-2027'), false);

  const snapshot = { assessment: { taxpayerName: 'Nadia Hasan', tin: '123456789012' }, entries: { employment: [{ basicSalary: 600000 }] } };
  const sub = completeSimulatedSubmission(
    storage,
    'individual-regular',
    '123456789012',
    '2026-2027',
    'ind-1',
    2500,
    snapshot,
  );
  assert.equal(sub.ok, true);
  assert.equal(isIndividualRevisionUnlocked(storage, '2026-2027', '123456789012'), true);
  // Different AY and different TIN stay strictly locked
  assert.equal(isIndividualRevisionUnlocked(storage, '2025-2026', '123456789012'), false);
  assert.equal(isIndividualRevisionUnlocked(storage, '2026-2027', '999999999999'), false);

  // Mutating original input object does not mutate stored immutable snapshot
  snapshot.entries.employment[0].basicSalary = 999;
  const loaded = findSubmittedIndividualOriginal(storage, '2026-2027', '123456789012');
  assert.ok(loaded);
  assert.equal(
    ((loaded.immutableOriginalSnapshot as { entries: { employment: Array<{ basicSalary: number }> } }).entries.employment[0].basicSalary),
    600000,
  );
});

test('zero-due path records no-payment-due without fake transaction ID', () => {
  const storage = createMemoryStorage();
  const wrongCall = recordSimulatedPaymentAttempt(
    storage,
    {
      context: 'individual-regular',
      entityId: '111222333444',
      entityName: 'Zero Due User',
      assessmentYear: '2026-2027',
      returnId: 'ind-zero',
      amountDue: 0,
      method: 'Card',
    },
    'success',
  );
  assert.equal(wrongCall.ok, false);

  const zero = recordSimulatedPaymentAttempt(
    storage,
    {
      context: 'individual-regular',
      entityId: '111222333444',
      entityName: 'Zero Due User',
      assessmentYear: '2026-2027',
      returnId: 'ind-zero',
      amountDue: 0,
      method: 'Internet Banking',
    },
    'no-payment-due',
  );
  assert.equal(zero.ok, true);
  if (zero.ok) {
    assert.equal(zero.record.paymentOutcome, 'no-payment-due');
    assert.equal(zero.record.transactionId, null);
    assert.equal(zero.record.settledAmount, 0);
  }

  const submitted = completeSimulatedSubmission(
    storage,
    'individual-regular',
    '111222333444',
    '2026-2027',
    'ind-zero',
    0,
    { assessment: { year: '2026-2027' } },
  );
  assert.equal(submitted.ok, true);
  assert.equal(isIndividualRevisionUnlocked(storage, '2026-2027', '111222333444'), true);
});

test('changing amount due invalidates stale settlement and blocks submission until re-settled', () => {
  const storage = createMemoryStorage();
  recordSimulatedPaymentAttempt(
    storage,
    {
      context: 'individual-regular',
      entityId: '555666777888',
      entityName: 'Edit After Pay',
      assessmentYear: '2026-2027',
      returnId: 'ind-edit',
      amountDue: 1000,
      method: 'Card',
    },
    'success',
  );
  const store = loadSimulatedPaymentStore(storage);
  const rec = Object.values(store.records)[0];
  assert.equal(isSettlementStale(rec, 1000), false);
  assert.equal(isSettlementStale(rec, 1250), true);

  const blockedSubmit = completeSimulatedSubmission(
    storage,
    'individual-regular',
    '555666777888',
    '2026-2027',
    'ind-edit',
    1250,
    { assessment: { year: '2026-2027' } },
  );
  assert.equal(blockedSubmit.ok, false);

  const invalidated = invalidateStaleSettlement(
    storage,
    'individual-regular',
    '555666777888',
    '2026-2027',
    'ind-edit',
    1250,
  );
  assert.equal(invalidated.ok, true);
  if (invalidated.ok) {
    assert.equal(invalidated.record.paymentOutcome, 'none');
    assert.equal(invalidated.record.submissionStatus, 'draft');
    assert.equal(invalidated.record.attempts.length, 1);
  }
});

test('revision additional payable never fabricates refund or credit when revised <= original settled', () => {
  const higher = computeRevisionAdditionalPayable(1000, 1450);
  assert.equal(higher.hasAdditionalDue, true);
  assert.equal(higher.additionalDue, 450);
  assert.equal(higher.lowerOrEqualNote, null);

  const equal = computeRevisionAdditionalPayable(1000, 1000);
  assert.equal(equal.hasAdditionalDue, false);
  assert.equal(equal.additionalDue, 0);
  assert.ok(equal.lowerOrEqualNote);

  const lower = computeRevisionAdditionalPayable(1000, 600);
  assert.equal(lower.hasAdditionalDue, false);
  assert.equal(lower.additionalDue, 0);
  assert.match(lower.lowerOrEqualNote ?? '', /no refund/i);
});

test('corporate simulated payment keeps completion isolated from individual revision unlocking', () => {
  const storage = createMemoryStorage();
  const corp = recordSimulatedPaymentAttempt(
    storage,
    {
      context: 'corporate-audited',
      entityId: 'padma',
      entityName: 'Padma Textiles Ltd.',
      assessmentYear: '2026-2027',
      returnId: 'padma',
      amountDue: 5000,
      method: 'Internet Banking',
    },
    'success',
  );
  assert.equal(corp.ok, true);
  const corpSub = completeSimulatedSubmission(
    storage,
    'corporate-audited',
    'padma',
    '2026-2027',
    'padma',
    5000,
  );
  assert.equal(corpSub.ok, true);
  assert.equal(isIndividualRevisionUnlocked(storage, '2026-2027'), false);
  assert.ok(storage.getItem(SIMULATED_PAYMENT_STORAGE_KEY));
});
