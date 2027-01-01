import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  INDIVIDUAL_REGULAR_STORAGE_KEY,
  StorageLike,
} from '../../core/state/recent-drafts.rules';
import { RAW_INDIVIDUAL_HISTORICAL_FIXTURE } from './individual-historical-fixture.data';
import {
  INDIVIDUAL_HISTORICAL_IDEMPOTENCY_KEY,
  INDIVIDUAL_HISTORICAL_STORAGE_KEY,
  buildHistoricalSimulatedDocuments,
  cleanHistoricalDisplayLabel,
  confirmAutofillPreviousNetWealthFor2026,
  getDesignatedIndividualDemoAccount,
  getEmptyCategoryStates,
  getHistoricalLedgerGroupSummary,
  getHistoricalRefundLinkage,
  getHistoricalSnapshotsOrdered,
  isDesignatedIndividualDemoAccount,
  seedIndividualHistoricalFixtureForDemo,
  validateHistoricalFixture,
} from './individual-historical-fixture.rules';

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike & {
  dump(): Record<string, string>;
} {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    key(i: number) {
      return Array.from(map.keys())[i] ?? null;
    },
    getItem(k: string) {
      return map.get(k) ?? null;
    },
    setItem(k: string, v: string) {
      map.set(k, v);
    },
    removeItem(k: string) {
      map.delete(k);
    },
    dump() {
      return Object.fromEntries(map.entries());
    },
  };
}

const DEMO_INDIVIDUAL = {
  accountType: 'individual' as const,
  taxpayerTin: '482910374652',
  taxpayerName: 'Nasim Rahman',
};

test('TS fixture data matches attached JSON file verbatim', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'src/app/features/individual-return/fixtures/individual-historical-data.json',
  );
  const disk = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  assert.deepEqual(RAW_INDIVIDUAL_HISTORICAL_FIXTURE, disk);
});

test('validateHistoricalFixture satisfies every JSON reconciliation invariant', () => {
  const report = validateHistoricalFixture();
  assert.equal(report.ok, true, `Errors: ${report.errors.join('; ')}`);
  assert.equal(report.years, 3);
  assert.equal(report.transactionRows, 28);
  assert.equal(report.includedTransactionRows, 27);
  assert.equal(report.incomeSourceRows, 20);
  assert.equal(report.uniqueTransactionIdsAndReferences, true);
  assert.equal(report.incomeTotalsReconciled, true);
  assert.equal(report.taxAndLedgerTotalsReconciled, true);
  assert.equal(report.wealthContinuityReconciled, true);
  assert.equal(report.priorRefundAdjustmentLinkedExactlyOnce, true);
  assert.equal(report.currentYearEmpty, true);
});

test('strict demo-account gating allows ONLY designated individual demo TIN', () => {
  const demo = getDesignatedIndividualDemoAccount();
  assert.equal(isDesignatedIndividualDemoAccount(DEMO_INDIVIDUAL), true);
  assert.equal(
    isDesignatedIndividualDemoAccount({ accountType: 'individual', taxpayerTin: ` ${demo.tin.slice(0, 4)} ${demo.tin.slice(4, 8)} ${demo.tin.slice(8)} ` }),
    true,
  );

  // Reject company, unknown, empty, or other individual TINs
  assert.equal(isDesignatedIndividualDemoAccount({ accountType: 'company', taxpayerTin: demo.tin }), false);
  assert.equal(isDesignatedIndividualDemoAccount({ accountType: 'company', taxpayerTin: '819203746512' }), false);
  assert.equal(isDesignatedIndividualDemoAccount({ accountType: 'unknown', taxpayerTin: demo.tin }), false);
  assert.equal(isDesignatedIndividualDemoAccount({ accountType: 'individual', taxpayerTin: '999988887777' }), false);
  assert.equal(isDesignatedIndividualDemoAccount({ accountType: 'individual', taxpayerTin: '' }), false);
  assert.equal(isDesignatedIndividualDemoAccount(null), false);

  const storage = createMemoryStorage();
  const nonDemoRes = seedIndividualHistoricalFixtureForDemo(storage, {
    accountType: 'individual',
    taxpayerTin: '999988887777',
  });
  assert.equal(nonDemoRes.ok, true);
  assert.equal(nonDemoRes.seeded, false);
  assert.equal(nonDemoRes.skippedNonDemo, true);
  assert.equal(storage.getItem(INDIVIDUAL_HISTORICAL_STORAGE_KEY), null);
});

test('idempotent merge seeds 3 frozen years without overwriting existing user data or corrupt JSON', () => {
  const storage = createMemoryStorage();
  const first = seedIndividualHistoricalFixtureForDemo(storage, DEMO_INDIVIDUAL, '2027-01-01T00:00:00.000Z');
  assert.equal(first.ok, true);
  assert.equal(first.seeded, true);
  assert.equal(first.envelope?.idempotencyKey, INDIVIDUAL_HISTORICAL_IDEMPOTENCY_KEY);

  const snaps = getHistoricalSnapshotsOrdered(first.envelope);
  assert.deepEqual(
    snaps.map((s) => s.assessmentYear),
    ['2023-2024', '2024-2025', '2025-2026'],
  );
  assert.equal(snaps[0].incomeSummary.grossIncome, 1200000);
  assert.equal(snaps[1].incomeSummary.grossIncome, 1570000);
  assert.equal(snaps[2].incomeSummary.grossIncome, 1940000);
  assert.equal(snaps[0].wealthSnapshot.netWealth, 2280000);
  assert.equal(snaps[1].wealthSnapshot.netWealth, 2900000);
  assert.equal(snaps[2].wealthSnapshot.netWealth, 3600000);

  // Confirm idempotent second call performs no overwrite
  const second = seedIndividualHistoricalFixtureForDemo(storage, DEMO_INDIVIDUAL, '2027-01-02T00:00:00.000Z');
  assert.equal(second.ok, true);
  assert.equal(second.seeded, false);
  assert.equal(second.envelope?.updatedAtIso, '2027-01-01T00:00:00.000Z');

  // Corrupt storage is preserved untouched
  const corruptStorage = createMemoryStorage({ [INDIVIDUAL_HISTORICAL_STORAGE_KEY]: '{not-json' });
  const corruptRes = seedIndividualHistoricalFixtureForDemo(corruptStorage, DEMO_INDIVIDUAL);
  assert.equal(corruptRes.ok, false);
  assert.equal(corruptRes.corrupt, true);
  assert.equal(corruptStorage.getItem(INDIVIDUAL_HISTORICAL_STORAGE_KEY), '{not-json');
});

test('cross-year refund linkage links SIM-2024-REFUND -> SIM-2025-REFUND-ADJ exactly once and empty states match JSON', () => {
  const storage = createMemoryStorage();
  const seeded = seedIndividualHistoricalFixtureForDemo(storage, DEMO_INDIVIDUAL);
  const snaps = getHistoricalSnapshotsOrdered(seeded.envelope);

  const links = getHistoricalRefundLinkage(snaps);
  assert.equal(links.length, 1);
  assert.deepEqual(links[0], {
    originAssessmentYear: '2024-2025',
    originTransactionId: 'SIM-2024-REFUND',
    originAmount: 3000,
    originDisbursedAmount: 0,
    targetAssessmentYear: '2025-2026',
    targetTransactionId: 'SIM-2025-REFUND-ADJ',
    targetIncludedAmount: 3000,
  });

  const groups2024 = getHistoricalLedgerGroupSummary(snaps[1]);
  const refundGroup = groups2024.find((g) => g.group === 'Refund');
  assert.equal(refundGroup?.count, 1);
  assert.equal(refundGroup?.includedCount, 0);
  assert.equal(refundGroup?.availableTotal, 3000);
  assert.equal(refundGroup?.includedTotal, 0);

  assert.deepEqual(getEmptyCategoryStates(), [
    'Environmental surcharge',
    'Unadjusted carry-forward',
    'Section 173 (no sample claim)',
    'Failed or cancelled payment attempts (none in the three frozen records)',
  ]);
});

test('2026-2027 previousNetWealth autofill requires explicit confirmation, carries zero credits, and preserves corrupt regular storage', () => {
  const storage = createMemoryStorage();

  // Refuses without explicit user confirmation
  const unconfirmed = confirmAutofillPreviousNetWealthFor2026(storage, DEMO_INDIVIDUAL, false);
  assert.equal(unconfirmed.ok, false);
  assert.equal(storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY), null);

  // Refuses for non-demo account even when confirmed
  const nonDemo = confirmAutofillPreviousNetWealthFor2026(
    storage,
    { accountType: 'individual', taxpayerTin: '123456789012' },
    true,
  );
  assert.equal(nonDemo.ok, false);

  // Succeeds when explicitly confirmed for designated demo account
  const ok = confirmAutofillPreviousNetWealthFor2026(
    storage,
    DEMO_INDIVIDUAL,
    true,
    '2027-01-01T12:00:00.000Z',
  );
  assert.equal(ok.ok, true);
  assert.equal(ok.confirmation?.previousNetWealth, 3600000);
  assert.equal(ok.confirmation?.sourceReturnId, 'SIM-2025-RETURN');
  assert.equal(ok.confirmation?.creditsCarried, 0);

  const regularEnv = JSON.parse(storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY) ?? '{}');
  const draft = regularEnv.contexts[ok.confirmation!.targetDraftKey];
  assert.equal(draft.previousNetWealth, 3600000);
  assert.equal(draft.previousNetWealthSource, 'SIM-2025-RETURN');
  assert.deepEqual(draft.entries, {});
  assert.deepEqual(draft.claims, []);
  assert.deepEqual(draft.extClaims, []);
  assert.equal(draft.priorRefundAdjustment, 0);

  // Corrupt regular storage is preserved untouched
  const corruptRegular = createMemoryStorage({ [INDIVIDUAL_REGULAR_STORAGE_KEY]: '{corrupt' });
  const blocked = confirmAutofillPreviousNetWealthFor2026(corruptRegular, DEMO_INDIVIDUAL, true);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.corrupt, true);
  assert.equal(corruptRegular.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY), '{corrupt');
});

test('historical document generator escapes HTML cleanly without simulation disclaimers', () => {
  const storage = createMemoryStorage();
  const seeded = seedIndividualHistoricalFixtureForDemo(storage, DEMO_INDIVIDUAL);
  const snaps = getHistoricalSnapshotsOrdered(seeded.envelope);

  const docs2023 = buildHistoricalSimulatedDocuments(snaps[0], '<script>alert(1)</script>', '482910374652');
  assert.equal(docs2023.length, 4);
  for (const d of docs2023) {
    assert.equal(d.simulated, true);
    assert.equal(d.readOnly, true);
    assert.doesNotMatch(d.html, /SYNTHETIC|SIMULATED|NOT OFFICIAL/i);
    assert.doesNotMatch(d.html, /<script>alert\(1\)<\/script>/);
    assert.match(d.html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  }
  assert.equal(buildHistoricalSimulatedDocuments(snaps[1], 'Nasim Rahman', '482910374652').length, 3);
  assert.equal(buildHistoricalSimulatedDocuments(snaps[2], 'Nasim Rahman', '482910374652').length, 3);
});

test('cleanHistoricalDisplayLabel strips Sample and Simulated qualifiers cleanly', () => {
  assert.equal(cleanHistoricalDisplayLabel('Sample refund adjustment record'), 'Refund adjustment record');
  assert.equal(cleanHistoricalDisplayLabel('Sample Services Ltd'), 'Dhaka Services Ltd');
  assert.equal(cleanHistoricalDisplayLabel('Internet Banking (simulated)'), 'Internet Banking');
  assert.equal(cleanHistoricalDisplayLabel('Submitted (simulated historical snapshot)'), 'Submitted');
  assert.equal(cleanHistoricalDisplayLabel('Simulated payment with return'), 'Payment with return');
  assert.equal(cleanHistoricalDisplayLabel('Sample custom note'), 'Custom note');
});
