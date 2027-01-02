import type { RecentDraftEntry } from './recent-drafts.rules';

const STAGES: Readonly<Record<string, string>> = {
  Assessment: 'কর নির্ধারণ',
  Income: 'আয়',
  Rebate: 'কর রেয়াত',
  Expenditure: 'ব্যয়',
  'Asset & liabilities': 'সম্পদ ও দায়',
  'Tax & payment': 'কর ও পরিশোধ',
  'Return view': 'রিটার্ন পর্যালোচনা',
};

/** Display only: never alter stored metadata, names, TINs, identifiers or account scope. */
export function presentIndividualDraft(draft: RecentDraftEntry, bangla: boolean): RecentDraftEntry {
  if (!bangla || draft.journey !== 'individual-regular') return draft;
  const confirmed = draft.updatedAtLabel.startsWith('Confirmed ');
  const date = draft.updatedAtIso ? new Date(draft.updatedAtIso) : null;
  const updatedAtLabel = confirmed
    ? 'নিশ্চিত করা হয়েছে ' + draft.updatedAtLabel.slice('Confirmed '.length)
    : date && !Number.isNaN(date.getTime())
      ? 'হালনাগাদ ' + new Intl.DateTimeFormat('bn-BD', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(date)
      : draft.updatedAtLabel.startsWith('Saved at ')
        ? 'সংরক্ষিত ' + draft.updatedAtLabel.slice('Saved at '.length)
        : 'সংরক্ষিত';
  return {
    ...draft,
    title: draft.titleIsFallback ? 'ব্যক্তিগত করদাতা' : draft.title,
    statusLabel: draft.isConfirmed ? 'পর্যালোচনা নিশ্চিত' : 'খসড়া',
    subtitle: [
      draft.taxpayerTin ? 'টিআইএন ' + draft.taxpayerTin : null,
      draft.draftId ? 'খসড়া ' + draft.draftId.slice(0, 10) : null,
      'ধাপ: ' + (STAGES[draft.lastStepOrTab] ?? draft.lastStepOrTab),
    ].filter(Boolean).join(' · '),
    updatedAtLabel,
  };
}

const STORAGE_MESSAGES: Readonly<Record<string, string>> = {
  'Storage is unavailable in this session.': 'এই সেশনে স্থানীয় সংরক্ষণাগার পাওয়া যাচ্ছে না।',
  'Unable to read saved drafts before updating.': 'হালনাগাদের আগে সংরক্ষিত খসড়া পড়া যায়নি।',
  'Unable to read saved individual drafts.': 'সংরক্ষিত ব্যক্তিগত খসড়া পড়া যায়নি।',
  'Saved individual draft storage appears corrupted and could not be parsed.': 'সংরক্ষিত ব্যক্তিগত খসড়ার তথ্য ক্ষতিগ্রস্ত; পড়া যায়নি।',
  'Saved individual draft storage has an unrecognized format.': 'সংরক্ষিত ব্যক্তিগত খসড়ার বিন্যাস চেনা যাচ্ছে না।',
  'Unable to read saved audited-account drafts.': 'সংরক্ষিত নিরীক্ষিত হিসাবের খসড়া পড়া যায়নি।',
  'Saved workspace shell metadata has an unrecognized format.': 'সংরক্ষিত কর্মস্থলের তথ্যের বিন্যাস চেনা যাচ্ছে না।',
  'Saved workspace shell metadata appears corrupted and could not be parsed.': 'সংরক্ষিত কর্মস্থলের তথ্য ক্ষতিগ্রস্ত; পড়া যায়নি।',
  'Unable to inspect saved corporate drafts.': 'সংরক্ষিত প্রাতিষ্ঠানিক খসড়া পরীক্ষা করা যায়নি।',
  'Storage is full. Previous draft state was preserved.': 'সংরক্ষণাগারে জায়গা নেই। আগের খসড়া অপরিবর্তিত আছে।',
  'Save failed and partial rollback encountered an error. Reload to verify state.': 'সংরক্ষণ ব্যর্থ হয়েছে এবং আগের অবস্থা ফেরানোর সময় ত্রুটি হয়েছে। অবস্থা যাচাই করতে পৃষ্ঠা আবার লোড করুন।',
  'Unable to update saved drafts. Previous draft state was restored.': 'সংরক্ষিত খসড়া হালনাগাদ করা যায়নি। আগের অবস্থা ফিরিয়ে আনা হয়েছে।',
  'Only individual regular-return drafts can be removed with this action.': 'এই কাজটি দিয়ে শুধু ব্যক্তিগত নিয়মিত রিটার্নের খসড়া মোছা যায়।',
  'Unable to read individual drafts.': 'ব্যক্তিগত খসড়া পড়া যায়নি।',
  'Individual draft storage is malformed; deletion aborted to avoid data loss.': 'খসড়ার তথ্য ত্রুটিপূর্ণ; তথ্য হারানো এড়াতে মোছা বন্ধ করা হয়েছে।',
  'Individual draft storage format is unrecognized; deletion aborted.': 'খসড়ার তথ্যের বিন্যাস চেনা যাচ্ছে না; মোছা বন্ধ করা হয়েছে।',
  'Draft could not be updated. Previous draft state was preserved.': 'খসড়া হালনাগাদ করা যায়নি। আগের খসড়া অপরিবর্তিত আছে।',
  'Recent list could not be updated.': 'সাম্প্রতিক তালিকা হালনাগাদ করা যায়নি।',
};

/** Retain unknown diagnostic details while translating the known storage messages. */
export function presentDraftStorageMessage(message: string, bangla: boolean): string {
  if (!bangla) return message;
  return Object.entries(STORAGE_MESSAGES).reduce((result, [en, bn]) => result.replaceAll(en, bn), message);
}
