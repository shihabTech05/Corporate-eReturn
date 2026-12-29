import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CORPORATE_DRAFT_SLICES,
  deleteIndividualRegularDraftScoped,
  enumerateAllRecentDrafts,
  enumerateCorporateAuditedDrafts,
  enumerateIndividualRegularDrafts,
  executeAtomicStorageMutations,
  generateUniqueIndividualDraftId,
  hasSavedCorporateWorkspaceDraft,
  INDIVIDUAL_REGULAR_STORAGE_KEY,
  loadHiddenRecentDraftIds,
  makeCorporateSliceStorageKey,
  makeIndividualRegularContextKey,
  parseIndividualRegularContextKey,
  RECENT_HIDDEN_STORAGE_KEY,
  resetCorporateWorkspaceScoped,
  saveHiddenRecentDraftIds,
  SHELL_STORAGE_KEY,
  StorageLike,
} from './recent-drafts.rules.ts';

function createMemoryStorage(
  initial: Record<string, string> = {},
  options?: { failSetOnKey?: string; failSetError?: Error; throwOnGet?: boolean },
): StorageLike & { dump: () => Record<string, string>; clearCalled: boolean } {
  const map = new Map<string, string>(Object.entries(initial));
  const storage = {
    clearCalled: false,
    get length() {
      return map.size;
    },
    key(index: number): string | null {
      return Array.from(map.keys())[index] ?? null;
    },
    getItem(key: string): string | null {
      if (options?.throwOnGet) {
        throw new Error('Storage access denied');
      }
      return map.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      if (options?.failSetOnKey && key === options.failSetOnKey) {
        throw options.failSetError ?? new DOMException('Quota exceeded', 'QuotaExceededError');
      }
      map.set(key, value);
    },
    removeItem(key: string): void {
      map.delete(key);
    },
    dump(): Record<string, string> {
      return Object.fromEntries(map.entries());
    },
  };
  return storage;
}

describe('recent-drafts.rules (Section 7D scoped storage, enumeration & atomic reset)', () => {
  it('parses legacy and discriminated individual context keys while rejecting corporate keys', () => {
    assert.deepEqual(parseIndividualRegularContextKey('individual|2026-2027'), {
      assessmentYear: '2026-2027',
      draftId: null,
      legacy: true,
    });
    assert.deepEqual(parseIndividualRegularContextKey('individual|2026-2027|d-m5abc-1234'), {
      assessmentYear: '2026-2027',
      draftId: 'd-m5abc-1234',
      legacy: false,
    });
    assert.equal(parseIndividualRegularContextKey('padma|2026-2027'), null);
    assert.equal(parseIndividualRegularContextKey('individual|2026-2029'), null);
    assert.equal(parseIndividualRegularContextKey('individual|2026-2027|bad/id'), null);
    assert.equal(
      makeIndividualRegularContextKey('2026-2027', 'd-123'),
      'individual|2026-2027|d-123',
    );
    assert.equal(makeIndividualRegularContextKey('2026-2027', null), 'individual|2026-2027');
  });

  it('generates collision-free unique individual draft IDs', () => {
    const fixedNow = new Date('2026-12-29T10:00:00.000Z');
    const existingKey = makeIndividualRegularContextKey(
      '2026-2027',
      `d-${fixedNow.getTime().toString(36)}-dup1`,
    );
    const id = generateUniqueIndividualDraftId([existingKey], '2026-2027', fixedNow, 'dup1');
    assert.notEqual(makeIndividualRegularContextKey('2026-2027', id), existingKey);
    assert.ok(parseIndividualRegularContextKey(makeIndividualRegularContextKey('2026-2027', id)));
  });

  it('enumerates both Individual Regular and Corporate Audited drafts truthfully without inventing submitted records', () => {
    const bsKey = makeCorporateSliceStorageKey('bs', 'biz-padma', '2026-2027');
    const isKey = makeCorporateSliceStorageKey('is', 'biz-padma', '2026-2027');
    const storage = createMemoryStorage({
      [INDIVIDUAL_REGULAR_STORAGE_KEY]: JSON.stringify({
        version: 2,
        contexts: {
          'padma|2026-2027': {
            assessment: { year: '2026-2027' },
            entries: {},
          },
          'individual|2026-2027': {
            lastStep: 'return',
            localConfirmed: true,
            localConfirmedAt: '29 Dec 2026',
            updatedAt: '2026-12-29T10:00:00.000Z',
            assessment: { year: '2026-2027', taxpayerName: 'Farhana Kabir', tin: '123456789012' },
            entries: {},
          },
          'individual|2026-2027|d-new-1': {
            lastStep: 'income',
            updatedAt: '2026-12-29T11:30:00.000Z',
            assessment: { year: '2026-2027', taxpayerName: 'Nadia Rahman' },
            entries: {},
          },
        },
      }),
      [SHELL_STORAGE_KEY]: JSON.stringify({
        version: 1,
        savedAt: '2026-12-29T09:00:00.000Z',
        data: {
          selectedAssessmentYear: '2026-2027',
          assessmentDrafts: {
            'biz-padma::2026-2027': {
              businessId: 'biz-padma',
              assessmentYear: '2026-2027',
              completed: true,
              lastCompletedStep: 3,
              updatedAtLabel: 'Saved at 09:00',
            },
          },
          journeyPositionByWorkspace: {
            'biz-padma::2026-2027': 'balance-sheet',
          },
        },
      }),
      [bsKey]: JSON.stringify({ version: 1, savedAt: '2026-12-29T12:00:00.000Z', data: {} }),
      [isKey]: JSON.stringify({ version: 1, savedAt: '2026-12-29T10:30:00.000Z', data: {} }),
    });

    const snapshot = enumerateAllRecentDrafts(storage, [
      { id: 'biz-padma', name: 'Padma Textile Mills Ltd.' },
    ]);
    assert.equal(snapshot.error, null);
    assert.equal(snapshot.drafts.length, 3);
    // Most recent first (corporate bsKey saved at 12:00 > Nadia 11:30 > Farhana 10:00)
    assert.equal(snapshot.drafts[0].id, 'corp::biz-padma::2026-2027');
    assert.equal(snapshot.drafts[0].journey, 'corporate-audited');
    assert.equal(snapshot.drafts[0].title, 'Padma Textile Mills Ltd.');
    assert.equal(snapshot.drafts[0].statusLabel, 'In progress');
    assert.match(snapshot.drafts[0].subtitle, /Balance sheet/);
    assert.match(snapshot.drafts[0].subtitle, /2 saved modules/);

    assert.equal(snapshot.drafts[1].id, 'ind::individual|2026-2027|d-new-1');
    assert.equal(snapshot.drafts[1].statusLabel, 'Draft');

    assert.equal(snapshot.drafts[2].id, 'ind::individual|2026-2027');
    assert.equal(snapshot.drafts[2].statusLabel, 'Local review confirmed');
    assert.equal(snapshot.drafts[2].isConfirmed, true);
  });

  it('deletes ONLY one scoped individual draft while leaving other individual drafts, corporate regular contexts, and revision drafts untouched', () => {
    const initialRegular = {
      version: 2,
      contexts: {
        'padma|2026-2027': { assessment: { year: '2026-2027' }, entries: { financialAssets: [{ grossInterest: 1000 }] } },
        'individual|2026-2027': { assessment: { year: '2026-2027', taxpayerName: 'Confirmed User' }, localConfirmed: true },
        'individual|2026-2027|d-target': { assessment: { year: '2026-2027', taxpayerName: 'Target Draft' } },
        'individual|2025-2026': { assessment: { year: '2025-2026', taxpayerName: 'Prior Year' } },
      },
    };
    const revisionPayload = JSON.stringify({ version: 1, drafts: { 'individual::123456789012::2026-2027': { reason: 'Keep' } } });
    const storage = createMemoryStorage({
      [INDIVIDUAL_REGULAR_STORAGE_KEY]: JSON.stringify(initialRegular),
      er_v13_individual_revised_returns: revisionPayload,
    });

    // Reject corporate key
    assert.equal(deleteIndividualRegularDraftScoped(storage, 'padma|2026-2027').ok, false);

    // Delete only d-target
    const res = deleteIndividualRegularDraftScoped(storage, 'individual|2026-2027|d-target');
    assert.equal(res.ok, true);

    const updated = JSON.parse(storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY)!) as typeof initialRegular;
    assert.equal(updated.contexts['individual|2026-2027|d-target'], undefined);
    assert.ok(updated.contexts['individual|2026-2027']);
    assert.ok(updated.contexts['individual|2025-2026']);
    assert.ok(updated.contexts['padma|2026-2027']);
    assert.equal(storage.getItem('er_v13_individual_revised_returns'), revisionPayload);
  });

  it('resets ONLY one corporate workspace (businessId::AY), marks it cleared, and leaves all other years, businesses, legacy revisionDrafts, profiles, and individual drafts intact', () => {
    const padma26Keys = CORPORATE_DRAFT_SLICES.map((s) =>
      makeCorporateSliceStorageKey(s, 'biz-padma', '2026-2027'),
    );
    const padma25Bs = makeCorporateSliceStorageKey('bs', 'biz-padma', '2025-2026');
    const shapla26Bs = makeCorporateSliceStorageKey('bs', 'biz-shapla', '2026-2027');
    const businessesPayload = JSON.stringify({ version: 1, data: { businesses: [{ id: 'biz-padma' }, { id: 'biz-shapla' }] } });
    const indivPayload = JSON.stringify({ version: 2, contexts: { 'individual|2026-2027': { assessment: { year: '2026-2027' } } } });
    const langPayload = JSON.stringify({ version: 1, data: 'bn' });

    const initial: Record<string, string> = {
      [SHELL_STORAGE_KEY]: JSON.stringify({
        version: 1,
        savedAt: '2026-12-29T08:00:00.000Z',
        data: {
          selectedAssessmentYear: '2026-2027',
          lastAuditedTabByBusiness: {
            'biz-padma::2026-2027': 'balance-sheet',
            'biz-padma::2025-2026': 'notes',
            'biz-shapla::2026-2027': 'income-statement',
          },
          journeyPositionByWorkspace: {
            'biz-padma::2026-2027': 'balance-sheet',
            'biz-padma::2025-2026': 'notes',
            'biz-shapla::2026-2027': 'income-statement',
          },
          revisionDrafts: {
            'biz-padma::2026-2027': {
              businessId: 'biz-padma',
              assessmentYear: '2026-2027',
              originalReturnRef: 'CORP-LEGACY-KEEP',
              reason: 'Must never be wiped by audited accounts reset',
            },
          },
          assessmentDrafts: {
            'biz-padma::2026-2027': { businessId: 'biz-padma', assessmentYear: '2026-2027', completed: true, lastCompletedStep: 3 },
            'biz-padma::2025-2026': { businessId: 'biz-padma', assessmentYear: '2025-2026', completed: true, lastCompletedStep: 3 },
            'biz-shapla::2026-2027': { businessId: 'biz-shapla', assessmentYear: '2026-2027', completed: false, lastCompletedStep: 1 },
          },
        },
      }),
      er_v13_businesses: businessesPayload,
      er_v13_lang: langPayload,
      [INDIVIDUAL_REGULAR_STORAGE_KEY]: indivPayload,
      [padma25Bs]: JSON.stringify({ version: 1, data: { marker: 'padma-2025' } }),
      [shapla26Bs]: JSON.stringify({ version: 1, data: { marker: 'shapla-2026' } }),
    };
    for (const k of padma26Keys) {
      initial[k] = JSON.stringify({ version: 1, data: { marker: k } });
    }

    const storage = createMemoryStorage(initial);
    assert.equal(hasSavedCorporateWorkspaceDraft(storage, 'biz-padma', '2026-2027'), true);

    const res = resetCorporateWorkspaceScoped(storage, 'biz-padma', '2026-2027');
    assert.equal(res.ok, true);

    // All 7 slices for biz-padma::2026-2027 removed
    for (const k of padma26Keys) {
      assert.equal(storage.getItem(k), null, `Expected ${k} to be removed`);
    }
    assert.equal(hasSavedCorporateWorkspaceDraft(storage, 'biz-padma', '2026-2027'), false);

    // Other years, other businesses, businesses list, lang, individual drafts, and legacy revisionDrafts preserved
    assert.equal(storage.getItem(padma25Bs), initial[padma25Bs]);
    assert.equal(storage.getItem(shapla26Bs), initial[shapla26Bs]);
    assert.equal(storage.getItem('er_v13_businesses'), businessesPayload);
    assert.equal(storage.getItem('er_v13_lang'), langPayload);
    assert.equal(storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY), indivPayload);

    const shell = JSON.parse(storage.getItem(SHELL_STORAGE_KEY)!) as {
      data: {
        assessmentDrafts: Record<string, unknown>;
        lastAuditedTabByBusiness: Record<string, unknown>;
        journeyPositionByWorkspace: Record<string, unknown>;
        revisionDrafts: Record<string, unknown>;
        clearedWorkspaces: Record<string, boolean>;
      };
    };
    assert.equal(shell.data.assessmentDrafts['biz-padma::2026-2027'], undefined);
    assert.ok(shell.data.assessmentDrafts['biz-padma::2025-2026']);
    assert.ok(shell.data.assessmentDrafts['biz-shapla::2026-2027']);
    assert.equal(shell.data.lastAuditedTabByBusiness['biz-padma::2026-2027'], undefined);
    assert.equal(shell.data.lastAuditedTabByBusiness['biz-padma::2025-2026'], 'notes');
    assert.equal(shell.data.journeyPositionByWorkspace['biz-padma::2026-2027'], undefined);
    assert.ok(shell.data.revisionDrafts['biz-padma::2026-2027']);
    assert.equal(shell.data.clearedWorkspaces['biz-padma::2026-2027'], true);
  });

  it('supports non-destructive Clear Recent List and restore without mutating any draft data', () => {
    const payload = JSON.stringify({
      version: 2,
      contexts: { 'individual|2026-2027': { assessment: { year: '2026-2027' } } },
    });
    const storage = createMemoryStorage({ [INDIVIDUAL_REGULAR_STORAGE_KEY]: payload });

    const hideRes = saveHiddenRecentDraftIds(storage, ['ind::individual|2026-2027']);
    assert.equal(hideRes.ok, true);
    assert.deepEqual(loadHiddenRecentDraftIds(storage), ['ind::individual|2026-2027']);
    assert.equal(storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY), payload);

    const restoreRes = saveHiddenRecentDraftIds(storage, []);
    assert.equal(restoreRes.ok, true);
    assert.deepEqual(loadHiddenRecentDraftIds(storage), []);
    assert.equal(storage.getItem(RECENT_HIDDEN_STORAGE_KEY), null);
    assert.equal(storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY), payload);
  });

  it('rolls back all touched storage keys atomically on QuotaExceededError and reports malformed/unavailable storage safely', () => {
    const storage = createMemoryStorage(
      { keyA: 'origA', keyB: 'origB' },
      { failSetOnKey: 'keyB' },
    );
    const res = executeAtomicStorageMutations(storage, [
      { key: 'keyA', action: 'set', value: 'mutatedA' },
      { key: 'keyB', action: 'set', value: 'mutatedB' },
    ]);
    assert.equal(res.ok, false);
    assert.equal(res.rolledBack, true);
    assert.match(res.error ?? '', /QuotaExceededError|full/i);
    assert.equal(storage.getItem('keyA'), 'origA');
    assert.equal(storage.getItem('keyB'), 'origB');

    // Malformed JSON storage surfaces clear error instead of throwing
    const badStorage = createMemoryStorage({
      [INDIVIDUAL_REGULAR_STORAGE_KEY]: '{not valid json',
      [SHELL_STORAGE_KEY]: '{also broken',
    });
    const indBad = enumerateIndividualRegularDrafts(badStorage);
    assert.equal(indBad.drafts.length, 0);
    assert.ok(indBad.error);
    const corpBad = enumerateCorporateAuditedDrafts(badStorage, []);
    assert.equal(corpBad.drafts.length, 0);
    assert.ok(corpBad.error);
    assert.equal(deleteIndividualRegularDraftScoped(badStorage, 'individual|2026-2027').ok, false);
    assert.equal(resetCorporateWorkspaceScoped(badStorage, 'biz-padma', '2026-2027').ok, false);

    // Unavailable storage
    const unavailable = enumerateAllRecentDrafts(null, []);
    assert.equal(unavailable.drafts.length, 0);
    assert.ok(unavailable.error);
  });
});
