import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SIMULATED_PAYMENT_BACKUP_PREFIX,
  SIMULATED_PAYMENT_STORAGE_KEY,
  archiveAndResetCorruptPaymentStore,
  completeSimulatedSubmission,
  computeRevisionAdditionalPayable,
  findSubmittedIndividualOriginal,
  findSubmittedIndividualOriginalByKey,
  invalidateStaleSettlement,
  isIndividualRevisionUnlocked,
  isSettlementStale,
  listSubmittedIndividualOriginals,
  loadSimulatedPaymentStore,
  readSimulatedPaymentStore,
  recordSimulatedPaymentAttempt,
} from './simulated-payment.rules.ts';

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
  assert.equal(isIndividualRevisionUnlocked(storage, '2026-2027', '123456789012'), false);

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
  assert.equal(isIndividualRevisionUnlocked(storage, '2026-2027', '123456789012'), false);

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
  assert.equal(isIndividualRevisionUnlocked(storage, '2026-2027', '123456789012'), false);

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
  assert.equal(isIndividualRevisionUnlocked(storage, '2026-2027', '123456789012'), false);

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

test('simulated submission requires immutable snapshot and strictly isolates taxpayer/AY/unknown identity', () => {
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
  assert.equal(isIndividualRevisionUnlocked(storage, '2026-2027', '123456789012'), false);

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
  // Unknown / omitted / invalid TIN stays strictly locked (Finding 2)
  assert.equal(isIndividualRevisionUnlocked(storage, '2026-2027'), false);
  assert.equal(isIndividualRevisionUnlocked(storage, '2026-2027', ''), false);
  assert.equal(isIndividualRevisionUnlocked(storage, '2026-2027', '12345'), false);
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

test('Finding 2: same taxpayer with two submitted originals in same AY binds each by exact key without cross-contamination', () => {
  const storage = createMemoryStorage();
  for (const [returnId, amt] of [
    ['orig-a', 1200],
    ['orig-b', 4500],
  ] as const) {
    assert.equal(
      recordSimulatedPaymentAttempt(
        storage,
        {
          context: 'individual-regular',
          entityId: '111122223333',
          entityName: 'Multi Orig User',
          assessmentYear: '2026-2027',
          returnId,
          amountDue: amt,
          method: 'Card',
        },
        'success',
      ).ok,
      true,
    );
    assert.equal(
      completeSimulatedSubmission(
        storage,
        'individual-regular',
        '111122223333',
        '2026-2027',
        returnId,
        amt,
        { assessment: { year: '2026-2027', tin: '111122223333' }, entries: { employment: [{ basicSalary: amt * 100 }] } },
      ).ok,
      true,
    );
  }
  const list = listSubmittedIndividualOriginals(storage, '2026-2027', '111122223333');
  assert.equal(list.length, 2);
  const recA = findSubmittedIndividualOriginalByKey(storage, 'individual-regular::111122223333::2026-2027::orig-a');
  const recB = findSubmittedIndividualOriginalByKey(storage, 'individual-regular::111122223333::2026-2027::orig-b');
  assert.equal(recA?.settledAmount, 1200);
  assert.equal(recB?.settledAmount, 4500);
  // Another taxpayer in the same AY gets zero matches
  assert.equal(listSubmittedIndividualOriginals(storage, '2026-2027', '999988887777').length, 0);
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
  assert.match(lower.lowerOrEqualNote ?? '', /no additional payment is due/i);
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
  assert.equal(isIndividualRevisionUnlocked(storage, '2026-2027', '123456789012'), false);
  assert.ok(storage.getItem(SIMULATED_PAYMENT_STORAGE_KEY));
});

test('Finding 6: corrupt simulated-payment bytes are preserved on all writes and recovered only via explicit archive-and-reset', () => {
  const corruptRaw = '{"version":1,"records":BROKEN_JSON';
  const storage = createMemoryStorage({ [SIMULATED_PAYMENT_STORAGE_KEY]: corruptRaw });

  const read = readSimulatedPaymentStore(storage);
  assert.equal(read.ok, false);
  if (!read.ok) {
    assert.equal(read.corrupt, true);
    assert.equal(read.raw, corruptRaw);
  }

  // Attempting to record payment, submit, or invalidate MUST refuse and preserve raw bytes
  const payAttempt = recordSimulatedPaymentAttempt(
    storage,
    {
      context: 'individual-regular',
      entityId: '123456789012',
      entityName: 'Corrupt Guard',
      assessmentYear: '2026-2027',
      returnId: 'd-1',
      amountDue: 1000,
      method: 'Card',
    },
    'success',
  );
  assert.equal(payAttempt.ok, false);
  assert.equal(storage.getItem(SIMULATED_PAYMENT_STORAGE_KEY), corruptRaw);

  const subAttempt = completeSimulatedSubmission(
    storage,
    'individual-regular',
    '123456789012',
    '2026-2027',
    'd-1',
    1000,
    { assessment: { year: '2026-2027' } },
  );
  assert.equal(subAttempt.ok, false);
  assert.equal(storage.getItem(SIMULATED_PAYMENT_STORAGE_KEY), corruptRaw);

  const invAttempt = invalidateStaleSettlement(
    storage,
    'individual-regular',
    '123456789012',
    '2026-2027',
    'd-1',
    1200,
  );
  assert.equal(invAttempt.ok, false);
  assert.equal(storage.getItem(SIMULATED_PAYMENT_STORAGE_KEY), corruptRaw);

  // Explicit archive-and-reset preserves original bytes under backup prefix and resets primary key
  const recovery = archiveAndResetCorruptPaymentStore(storage, new Date('2026-12-30T12:00:00.000Z'));
  assert.equal(recovery.ok, true);
  if (recovery.ok) {
    assert.ok(recovery.backupKey?.startsWith(SIMULATED_PAYMENT_BACKUP_PREFIX));
    assert.equal(storage.getItem(recovery.backupKey!), corruptRaw);
  }
  const afterRead = readSimulatedPaymentStore(storage);
  assert.equal(afterRead.ok, true);
});

test('Gap D: submitted original is permanently immutable — invalidateStaleSettlement and recordSimulatedPaymentAttempt never downgrade or overwrite it', () => {
  const storage = createMemoryStorage();
  const snap = {
    assessment: { year: '2026-2027', taxpayerName: 'Immutable Original', tin: '123456789012' },
    entries: { employment: [{ basicSalary: 600000 }] },
    payment: { grossTaxBeforeRebate: 1000 },
  };
  const pay = recordSimulatedPaymentAttempt(
    storage,
    {
      context: 'individual-regular',
      entityId: '123456789012',
      entityName: 'Immutable Original',
      assessmentYear: '2026-2027',
      returnId: 'orig-imm-1',
      amountDue: 1000,
      method: 'Internet Banking',
    },
    'success',
  );
  assert.equal(pay.ok, true);
  const sub = completeSimulatedSubmission(
    storage,
    'individual-regular',
    '123456789012',
    '2026-2027',
    'orig-imm-1',
    1000,
    snap,
  );
  assert.equal(sub.ok, true);
  if (!sub.ok) return;
  const origSubRef = sub.record.submissionRef;
  const origSubmittedAt = sub.record.submittedAtIso;

  // Attempting to invalidate stale settlement after working draft changes due from 1000 -> 2500 MUST NOT downgrade
  const inv = invalidateStaleSettlement(
    storage,
    'individual-regular',
    '123456789012',
    '2026-2027',
    'orig-imm-1',
    2500,
  );
  assert.equal(inv.ok, true);
  if (inv.ok) {
    assert.equal(inv.record.submissionStatus, 'submitted');
    assert.equal(inv.record.submissionRef, origSubRef);
    assert.equal(inv.record.submittedAtIso, origSubmittedAt);
    assert.equal(inv.record.settledAmount, 1000);
    assert.deepEqual(inv.record.immutableOriginalSnapshot, snap);
  }

  // Attempting to record another payment on the already-submitted original MUST be refused
  const repay = recordSimulatedPaymentAttempt(
    storage,
    {
      context: 'individual-regular',
      entityId: '123456789012',
      entityName: 'Immutable Original',
      assessmentYear: '2026-2027',
      returnId: 'orig-imm-1',
      amountDue: 2500,
      method: 'Card',
    },
    'success',
  );
  assert.equal(repay.ok, false);

  // Storage remains 100% intact and unlocked for Revised Return
  assert.equal(isIndividualRevisionUnlocked(storage, '2026-2027', '123456789012'), true);
  const storeAfter = loadSimulatedPaymentStore(storage);
  const persisted = Object.values(storeAfter.records)[0];
  assert.equal(persisted.submissionStatus, 'submitted');
  assert.equal(persisted.submissionRef, origSubRef);
  assert.equal(persisted.settledAmount, 1000);
  assert.deepEqual(persisted.immutableOriginalSnapshot, snap);
});


