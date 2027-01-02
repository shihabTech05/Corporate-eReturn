import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { presentDraftStorageMessage, presentIndividualDraft } from './individual-draft-presentation.rules';
import type { RecentDraftEntry } from './recent-drafts.rules';

const draft: RecentDraftEntry = Object.freeze({
  id: 'ind::individual|2026-2027|d-localization',
  journey: 'individual-regular',
  contextKey: 'individual|2026-2027|d-localization',
  title: 'Synthetic Taxpayer',
  subtitle: 'TIN 123456789012 · Draft d-localiza · Stage: Income',
  taxpayerTin: '123456789012',
  draftId: 'd-localization',
  assessmentYear: '2026-2027',
  statusLabel: 'Draft',
  statusVariant: 'warning',
  isConfirmed: false,
  updatedAtIso: '2027-01-01T06:30:00.000Z',
  updatedAtLabel: 'Saved at 12:30 PM',
  lastStepOrTab: 'Income',
});

describe('Individual dashboard draft presentation', () => {
  it('preserves original English entries, corporate entries, ids, taxpayer names, and storage data', () => {
    assert.equal(presentIndividualDraft(draft, false), draft);
    const company = { ...draft, journey: 'corporate-audited' } as const;
    assert.equal(presentIndividualDraft(company, true), company);
    const result = presentIndividualDraft(draft, true);
    assert.equal(result.id, draft.id);
    assert.equal(result.contextKey, draft.contextKey);
    assert.equal(result.title, draft.title);
    assert.equal(result.taxpayerTin, draft.taxpayerTin);
    assert.equal(result.draftId, draft.draftId);
    assert.equal(result.statusVariant, draft.statusVariant);
    assert.equal(result.updatedAtIso, draft.updatedAtIso);
    assert.equal(draft.statusLabel, 'Draft');
  });

  it('translates each stage and draft metadata while retaining identifiers', () => {
    const stages = ['Assessment', 'Income', 'Rebate', 'Expenditure', 'Asset & liabilities', 'Tax & payment', 'Return view'];
    for (const stage of stages) {
      const result = presentIndividualDraft({ ...draft, lastStepOrTab: stage }, true);
      assert.match(result.subtitle, /টিআইএন 123456789012 · খসড়া d-localiza · ধাপ: /);
      assert.ok(!result.subtitle.includes(stage));
      assert.equal(result.statusLabel, 'খসড়া');
      assert.match(result.updatedAtLabel, /^হালনাগাদ /);
    }
  });

  it('distinguishes a missing taxpayer name from a real name and preserves the actual confirmation timestamp', () => {
    const confirmed = { ...draft, isConfirmed: true, title: 'Individual Taxpayer', titleIsFallback: true,
      updatedAtLabel: 'Confirmed 1/1/2027, 12:30:00 PM', statusLabel: 'Review confirmed', statusVariant: 'success' as const };
    const result = presentIndividualDraft(confirmed, true);
    assert.equal(result.title, 'ব্যক্তিগত করদাতা');
    assert.equal(result.statusLabel, 'পর্যালোচনা নিশ্চিত');
    assert.equal(result.updatedAtLabel, 'নিশ্চিত করা হয়েছে 1/1/2027, 12:30:00 PM');
    assert.equal(presentIndividualDraft({ ...confirmed, titleIsFallback: false }, true).title, 'Individual Taxpayer');
  });

  it('retains legacy saved-time information and does not invent dates', () => {
    assert.equal(presentIndividualDraft({ ...draft, updatedAtIso: null }, true).updatedAtLabel, 'সংরক্ষিত 12:30 PM');
    assert.equal(presentIndividualDraft({ ...draft, updatedAtIso: 'invalid', updatedAtLabel: 'Saved' }, true).updatedAtLabel, 'সংরক্ষিত');
  });

  it('translates known storage warnings without suppressing unknown error details', () => {
    const message = 'Storage is full. Previous draft state was preserved.';
    assert.equal(presentDraftStorageMessage(message, false), message);
    assert.equal(presentDraftStorageMessage(message, true), 'সংরক্ষণাগারে জায়গা নেই। আগের খসড়া অপরিবর্তিত আছে।');
    assert.equal(presentDraftStorageMessage('Unknown diagnostic', true), 'Unknown diagnostic');
  });
});
