import assert from 'node:assert/strict';
import test from 'node:test';
import { AccountSession, createUnknownAccountSession } from './account-session.rules';
import { evaluateRevisionRouteAccess } from './revision-access.rules';
import {
  SIMULATED_PAYMENT_STORAGE_KEY,
  makeSimulatedPaymentKey,
  completeSimulatedSubmission,
  recordSimulatedPaymentAttempt,
} from './simulated-payment.rules';
import {
  createRevisionDraftFromOriginal,
  createZeroIndividualHeads,
  saveIndividualRevisionDraft,
} from '../../features/individual-return/individual-revised-return.rules';

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

function seedSubmittedOriginal(
  storage: StorageLike,
  tin: string,
  year: string,
  returnId: string,
  amountDue = 1000,
): string {
  recordSimulatedPaymentAttempt(
    storage,
    {
      context: 'individual-regular',
      entityId: tin,
      entityName: `Taxpayer ${tin}`,
      assessmentYear: year,
      returnId,
      amountDue,
      method: 'Internet Banking',
    },
    amountDue === 0 ? 'no-payment-due' : 'success',
  );
  completeSimulatedSubmission(storage, 'individual-regular', tin, year, returnId, amountDue, {
    assessment: { year, taxpayerName: `Taxpayer ${tin}`, tin, taxable: 'Yes', heads: ['employment'] },
    entries: { employment: [{ basicSalary: 600000 }] },
    payment: { grossTaxBeforeRebate: amountDue },
  });
  return makeSimulatedPaymentKey('individual-regular', tin, year, returnId);
}

function makeIndividualSession(tin: string): AccountSession {
  return {
    version: 1,
    accountType: 'individual',
    taxpayerTin: tin,
    taxpayerName: `Taxpayer ${tin}`,
    updatedAtIso: '2026-11-15T00:00:00.000Z',
  };
}

function makeCompanySession(companyTin: string, directorTin: string): AccountSession {
  return {
    version: 1,
    accountType: 'company',
    taxpayerTin: companyTin,
    taxpayerName: 'Sample Corp',
    companyTin,
    directorTin,
    updatedAtIso: '2026-11-15T00:00:00.000Z',
  };
}

test('Gap B: denies unknown and company sessions even when submitted originals exist', () => {
  const storage = createMemoryStorage();
  const keyA = seedSubmittedOriginal(storage, '111122223333', '2026-2027', 'orig-a');

  const unknownRes = evaluateRevisionRouteAccess(
    storage,
    createUnknownAccountSession(),
    { origKey: keyA, year: '2026-2027' },
    '2026-2027',
  );
  assert.equal(unknownRes.allowed, false);

  const companyRes = evaluateRevisionRouteAccess(
    storage,
    makeCompanySession('999988887777', '111122223333'),
    { origKey: keyA, year: '2026-2027' },
    '2026-2027',
  );
  assert.equal(companyRes.allowed, false);
});

test('Gap B: blocks cross-taxpayer origKey and tampered tin/year query params even when active taxpayer is unlocked', () => {
  const storage = createMemoryStorage();
  const keyA = seedSubmittedOriginal(storage, '111122223333', '2026-2027', 'orig-a', 1000);
  const keyB = seedSubmittedOriginal(storage, '444455556666', '2026-2027', 'orig-b', 2000);

  const sessionA = makeIndividualSession('111122223333');

  // Active taxpayer A opening their own exact origKey is ALLOWED
  const ownOk = evaluateRevisionRouteAccess(
    storage,
    sessionA,
    { origKey: keyA, tin: '111122223333', year: '2026-2027' },
    '2026-2027',
  );
  assert.equal(ownOk.allowed, true);
  if (ownOk.allowed) {
    assert.equal(ownOk.mode, 'exact-original');
    assert.equal(ownOk.original?.key, keyA);
  }

  // Active taxpayer A trying to open Taxpayer B's origKey MUST be DENIED
  const crossOrig = evaluateRevisionRouteAccess(
    storage,
    sessionA,
    { origKey: keyB, year: '2026-2027' },
    '2026-2027',
  );
  assert.equal(crossOrig.allowed, false);

  // Active taxpayer A passing Taxpayer B's tin param MUST be DENIED
  const tamperedTin = evaluateRevisionRouteAccess(
    storage,
    sessionA,
    { origKey: keyA, tin: '444455556666', year: '2026-2027' },
    '2026-2027',
  );
  assert.equal(tamperedTin.allowed, false);

  // Active taxpayer A passing mismatched year for keyA MUST be DENIED
  const tamperedYear = evaluateRevisionRouteAccess(
    storage,
    sessionA,
    { origKey: keyA, year: '2025-2026' },
    '2026-2027',
  );
  assert.equal(tamperedYear.allowed, false);

  // Paid-not-submitted origKey MUST be DENIED
  recordSimulatedPaymentAttempt(
    storage,
    {
      context: 'individual-regular',
      entityId: '111122223333',
      entityName: 'Taxpayer A',
      assessmentYear: '2025-2026',
      returnId: 'unsub-2025',
      amountDue: 500,
      method: 'Card',
    },
    'success',
  );
  const unsubKey = makeSimulatedPaymentKey('individual-regular', '111122223333', '2025-2026', 'unsub-2025');
  const unsubRes = evaluateRevisionRouteAccess(
    storage,
    sessionA,
    { origKey: unsubKey, year: '2025-2026' },
    '2026-2027',
  );
  assert.equal(unsubRes.allowed, false);
});

test('Gap B: scopes ?revision= deep links strictly to active individual TIN and matching year', () => {
  const storage = createMemoryStorage();
  seedSubmittedOriginal(storage, '111122223333', '2026-2027', 'orig-a');
  const draftB = createRevisionDraftFromOriginal({
    id: 'orig-b',
    assessmentYear: '2026-2027',
    taxpayerName: 'Taxpayer B',
    taxpayerTin: '444455556666',
    originalReturnRef: 'SIM-SUB-B',
    filedDate: '2026-11-15',
    source: 'user-entered',
    heads: createZeroIndividualHeads(),
    sourceTaxTds: 0,
    investmentRebateBase: 0,
    expenditureTotal: 0,
    netAssetsTotal: 0,
  });
  saveIndividualRevisionDraft(storage, draftB);

  const sessionA = makeIndividualSession('111122223333');
  const sessionB = makeIndividualSession('444455556666');

  // Taxpayer A cannot open Taxpayer B's saved revision draft
  const crossRev = evaluateRevisionRouteAccess(
    storage,
    sessionA,
    { revision: draftB.key },
    '2026-2027',
  );
  assert.equal(crossRev.allowed, false);

  // Taxpayer B CAN open their own saved revision draft (including legacy recovery drafts)
  const ownRev = evaluateRevisionRouteAccess(
    storage,
    sessionB,
    { revision: draftB.key },
    '2026-2027',
  );
  assert.equal(ownRev.allowed, true);
  if (ownRev.allowed) {
    assert.equal(ownRev.mode, 'existing-revision');
    assert.equal(ownRev.draft?.key, draftB.key);
  }

  // Mismatched ?year= with ?revision= MUST be DENIED
  const badYearRev = evaluateRevisionRouteAccess(
    storage,
    sessionB,
    { revision: draftB.key, year: '2025-2026' },
    '2026-2027',
  );
  assert.equal(badYearRev.allowed, false);
});

test('Shared revision eligibility denies expired (>180d) and already-revised originals in route access', () => {
  const storage = createMemoryStorage();
  const expiredKey = seedSubmittedOriginal(storage, '111122223333', '2026-2027', 'orig-exp');
  // Force submission date far in the past (>180 days ago)
  const raw = JSON.parse(storage.getItem(SIMULATED_PAYMENT_STORAGE_KEY) || '{}');
  raw.records[expiredKey].submittedAtIso = '2025-01-01T00:00:00.000Z';
  raw.records[expiredKey].updatedAtIso = '2025-01-01T00:00:00.000Z';
  storage.setItem(SIMULATED_PAYMENT_STORAGE_KEY, JSON.stringify(raw));

  const session = makeIndividualSession('111122223333');
  const expiredRes = evaluateRevisionRouteAccess(
    storage,
    session,
    { origKey: expiredKey, year: '2026-2027', tin: '111122223333' },
    '2026-2027',
  );
  assert.equal(expiredRes.allowed, false);
  if (!expiredRes.allowed) {
    assert.match(expiredRes.reason, /180-day/);
  }

  // Now test fresh original with an already-submitted revision
  const storage2 = createMemoryStorage();
  const freshKey = seedSubmittedOriginal(storage2, '222233334444', '2026-2027', 'orig-rev');
  const revStore = JSON.parse(storage2.getItem(SIMULATED_PAYMENT_STORAGE_KEY) || '{}');
  revStore.records['rev-done'] = {
    ...revStore.records[freshKey],
    key: 'rev-done',
    context: 'individual-revised',
    returnId: 'rvr-1',
    submissionStatus: 'submitted',
    submittedAtIso: new Date().toISOString(),
  };
  storage2.setItem(SIMULATED_PAYMENT_STORAGE_KEY, JSON.stringify(revStore));
  const session2 = makeIndividualSession('222233334444');
  const alreadyRevRes = evaluateRevisionRouteAccess(
    storage2,
    session2,
    { origKey: freshKey, year: '2026-2027', tin: '222233334444' },
    '2026-2027',
  );
  assert.equal(alreadyRevRes.allowed, false);
  if (!alreadyRevRes.allowed) {
    assert.match(alreadyRevRes.reason, /already been submitted/);
  }
});

