import { AppLanguage } from '../../../core/state/language.rules';

export type WorkspaceCloseActionId = 'save-and-exit' | 'exit-without-saving' | 'restart-work';

export interface WorkspaceCloseCopy {
  readonly eyebrow: string;
  readonly title: string;
  readonly subtitle: string;
  readonly saveLabel: string;
  readonly saveDescription: string;
  readonly discardLabel: string;
  readonly discardDescription: string;
  readonly restartLabel: string;
  readonly restartDescription: string;
  readonly keepWorkingLabel: string;
  readonly closeAriaLabel: string;
}

export function getWorkspaceCloseCopy(
  lang: AppLanguage = 'en',
  workspaceName?: string,
): WorkspaceCloseCopy {
  const scope = workspaceName?.trim();
  if (lang === 'bn') {
    return {
      eyebrow: scope ? `${scope} বন্ধ করুন` : 'ওয়ার্কস্পেস বন্ধ করুন',
      title: 'এই ওয়ার্কস্পেস থেকে বের হবেন?',
      subtitle: 'বন্ধ করার আগে আপনার বর্তমান কাজের অগ্রগতি কীভাবে সংরক্ষণ করবেন তা নির্বাচন করুন।',
      saveLabel: 'খসড়া সংরক্ষণ করে বের হন',
      saveDescription: 'আপনার বর্তমান তথ্য এই ব্রাউজারে সংরক্ষণ করে ড্যাশবোর্ডে ফিরে যান।',
      discardLabel: 'সংরক্ষণ না করেই বের হন',
      discardDescription: 'এই সেশনের অসংরক্ষিত পরিবর্তন ছাড়াই ড্যাশবোর্ডে ফিরে যান।',
      restartLabel: 'নতুন করে শুরু করুন',
      restartDescription: 'এই ওয়ার্কস্পেসের খসড়া মুছে প্রথম ধাপ থেকে পরিষ্কারভাবে আবার শুরু করুন।',
      keepWorkingLabel: 'কাজ চালিয়ে যান',
      closeAriaLabel: 'বন্ধ করার বিকল্প বাতিল করুন',
    };
  }

  return {
    eyebrow: scope ? `Close ${scope}` : 'Close workspace',
    title: 'Leave this workspace?',
    subtitle: 'Choose what you want to do with your current progress before closing.',
    saveLabel: 'Save draft & exit',
    saveDescription: 'Save your current progress in this browser and return to the Dashboard.',
    discardLabel: 'Exit without saving',
    discardDescription: 'Close this workspace and return to the Dashboard without saving unsaved changes.',
    restartLabel: 'Start over',
    restartDescription: 'Clear this workspace draft and begin again cleanly from the first step.',
    keepWorkingLabel: 'Keep working',
    closeAriaLabel: 'Cancel and keep working',
  };
}

export function getOrderedWorkspaceCloseActions(showRestart: boolean): readonly WorkspaceCloseActionId[] {
  return showRestart
    ? ['save-and-exit', 'exit-without-saving', 'restart-work']
    : ['save-and-exit', 'exit-without-saving'];
}
