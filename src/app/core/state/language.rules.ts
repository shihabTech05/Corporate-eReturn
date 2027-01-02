export type AppLanguage = 'en' | 'bn';

export const UI_TRANSLATIONS = {
  en: {
    // Shell & navigation
    'shell.skipToMain': 'Skip to main content',
    'shell.myTaxReturn': 'Submission',
    'shell.submission': 'Submission',
    'shell.startRegularReturn': 'Start Regular Return',
    'shell.submitRevisedReturn': 'Submit Revised Return',
    'shell.regularReturn': 'Regular eReturn',
    'shell.regularReturnSub': 'Assessment details & return setup',
    'shell.regularReturnSubShort': 'Assessment details',
    'shell.auditedAccounts': 'Audited Accounts',
    'shell.auditedAccountsSub': 'Open audited statements workspace',
    'shell.auditedAccountsSubShort': 'Audited workspace',
    'shell.assessmentYear': 'Assessment Year',
    'shell.openMenu': 'Open navigation menu',
    'shell.closeMenu': 'Close navigation menu',
    'shell.returnShort': 'Return',
    'shell.recordsShort': 'Records',
    'shell.reportShort': 'Report',
    'shell.transactionsShort': 'Transactions',

    // Nav items
    'nav.home': 'Home',
    'nav.businesses': 'Businesses',
    'nav.submission': 'Submission',
    'nav.submission-regular': 'Regular e-Return',
    'nav.revised-return': 'Revised Return U/S-180(2)',
    'nav.tax-record': 'Tax Record',
    'nav.tax-record-return': 'Return',
    'nav.income-computation': 'Income Computation Sheet',
    'nav.payment-transaction-history': 'Payment & Transaction History',
    'nav.ledger': 'Ledger',
    'nav.ledger-status': 'Tax Payment Status',
    'nav.ledger-source-tax': 'Claim Source Tax',
    'nav.ledger-advance-tax': 'Claim AIT',
    'nav.ledger-return-payment': 'Tax Paid With Return',
    'nav.ledger-environmental-surcharge': 'Environmental Surcharge',
    'nav.ledger-refund-adjustment': 'Adjustment of Tax Refund',
    'nav.ledger-carry-forward': 'Carry-forward Tax u/s 163',
    'nav.notifications': 'Notifications',

    // Utility card
    'utility.profile': 'Profile',
    'utility.language': 'Language',
    'utility.logout': 'Logout',
    'utility.languageSwitchAria': 'Switch language to Bangla',

    // Logout dialog
    'logout.title': 'Logout of eReturn?',
    'logout.message':
      'You will return to the Taxpayer Services entry page. Your saved drafts and preferences will be preserved.',
    'logout.confirm': 'Logout',
    'logout.cancel': 'Cancel',
    'logout.toastTitle': 'Logged out',
    'logout.toastDetail': 'Returned to Taxpayer Services entry page.',

    // Language toast
    'lang.switchedTitle': 'Language updated',
    'lang.switchedDetail': 'Interface switched to English.',

    // Notifications page
    'notif.title': 'Notifications',
    'notif.subtitle': 'Filing reminders, reconciliation alerts, and draft activity for your corporate returns.',
    'notif.unreadCount': 'unread',
    'notif.allCaughtUp': 'All caught up',
    'notif.filterAll': 'All',
    'notif.filterUnread': 'Unread',
    'notif.markAllRead': 'Mark all read',
    'notif.markRead': 'Mark read',
    'notif.markUnread': 'Mark unread',
    'notif.open': 'Open',
    'notif.dismiss': 'Dismiss',
    'notif.clearAll': 'Clear all',
    'notif.restoreSamples': 'Restore default notifications',
    'notif.emptyAllTitle': 'No notifications yet',
    'notif.emptyAllBody': 'Filing updates, audit alerts, and draft reminders will appear here.',
    'notif.emptyUnreadTitle': 'No unread notifications',
    'notif.emptyUnreadBody': 'You have reviewed every alert in your workspace.',
    'notif.catDeadline': 'Deadline',
    'notif.catReconciliation': 'Reconciliation',
    'notif.catDocument': 'Document',
    'notif.catDraft': 'Draft',
    'notif.toastAllRead': 'All notifications marked as read',
    'notif.toastDismissed': 'Notification dismissed',
    'notif.toastRestored': 'Default notifications restored',
    'notif.toastCleared': 'All notifications cleared',

    // Profile page
    'profile.title': 'Profile',
    'profile.subtitle': 'Manage authorized representative details, tax circle information, and portal preferences.',
    'profile.activeCompany': 'Active company',
    'profile.manageBusiness': 'Manage Business',
    'profile.sectionRep': 'Authorized representative details',
    'profile.sectionRepDesc': 'Used on return summaries and correspondence.',
    'profile.displayName': 'Full name',
    'profile.designation': 'Designation',
    'profile.email': 'Email address',
    'profile.mobile': 'Mobile number',
    'profile.etin': 'eTIN (12 digits)',
    'profile.etinHint': 'Must be exactly 12 numeric digits.',
    'profile.mobileHint': 'Bangladesh mobile format, e.g. 01712345678.',
    'profile.circle': 'Tax circle',
    'profile.zone': 'Tax zone',
    'profile.save': 'Save profile',
    'profile.reset': 'Reset changes',
    'profile.savedAt': 'Last updated',
    'profile.sectionPrefs': 'Portal preferences',
    'profile.sectionPrefsDesc': 'Choose your preferred display language for eReturn.',
    'profile.langLabel': 'Display language',
    'profile.langEn': 'English',
    'profile.langBn': 'বাংলা',
    'profile.ayLabel': 'Current assessment year',
    'profile.sectionAccount': 'Session',
    'profile.sectionAccountDesc': 'Manage your active portal session.',
    'profile.logoutBtn': 'Logout from session',
    'profile.toastSaved': 'Profile saved',
    'profile.toastSavedDetail': 'Authorized representative details updated.',
    'profile.toastReset': 'Changes discarded',
    'profile.localNotice': 'Preferences are saved automatically.',
  },
  bn: {
    // Shell & navigation
    'shell.skipToMain': 'মূল অংশে যান',
    'shell.myTaxReturn': 'দাখিল',
    'shell.submission': 'দাখিল',
    'shell.startRegularReturn': 'নিয়মিত রিটার্ন শুরু করুন',
    'shell.submitRevisedReturn': 'সংশোধিত রিটার্ন দাখিল করুন',
    'shell.regularReturn': 'নিয়মিত ই-রিটার্ন',
    'shell.regularReturnSub': 'অ্যাসেসমেন্ট তথ্য ও রিটার্ন সেটআপ',
    'shell.regularReturnSubShort': 'অ্যাসেসমেন্ট তথ্য',
    'shell.auditedAccounts': 'নিরীক্ষিত হিসাব',
    'shell.auditedAccountsSub': 'নিরীক্ষিত বিবরণী ওয়ার্কস্পেস খুলুন',
    'shell.auditedAccountsSubShort': 'নিরীক্ষিত ওয়ার্কস্পেস',
    'shell.assessmentYear': 'করবর্ষ',
    'shell.openMenu': 'নেভিগেশন মেনু খুলুন',
    'shell.closeMenu': 'নেভিগেশন মেনু বন্ধ করুন',
    'shell.returnShort': 'রিটার্ন',
    'shell.recordsShort': 'রেকর্ড',
    'shell.reportShort': 'রিপোর্ট',
    'shell.transactionsShort': 'লেনদেন',

    // Nav items
    'nav.home': 'হোম',
    'nav.businesses': 'ব্যবসা সমূহ',
    'nav.submission': 'দাখিল',
    'nav.submission-regular': 'নিয়মিত ই-রিটার্ন',
    'nav.revised-return': 'সংশোধিত রিটার্ন ধারা-১৮০(২)',
    'nav.tax-record': 'কর রেকর্ড',
    'nav.tax-record-return': 'রিটার্ন',
    'nav.income-computation': 'আয় পরিগণনা বিবরণী',
    'nav.payment-transaction-history': 'পেমেন্ট ও লেনদেন ইতিহাস',
    'nav.ledger': 'লেজার',
    'nav.ledger-status': 'কর পরিশোধের অবস্থা',
    'nav.ledger-source-tax': 'উৎসে কর দাবি',
    'nav.ledger-advance-tax': 'অগ্রিম কর দাবি',
    'nav.ledger-return-payment': 'রিটার্নের সঙ্গে পরিশোধিত কর',
    'nav.ledger-environmental-surcharge': 'পরিবেশ সারচার্জ',
    'nav.ledger-refund-adjustment': 'কর ফেরত সমন্বয়',
    'nav.ledger-carry-forward': 'ধারা ১৬৩-এর বহনকৃত কর',
    'nav.notifications': 'নোটিফিকেশন',

    // Utility card
    'utility.profile': 'প্রোফাইল',
    'utility.language': 'ভাষা',
    'utility.logout': 'লগআউট',
    'utility.languageSwitchAria': 'Switch language to English',

    // Logout dialog
    'logout.title': 'ই-রিটার্ন থেকে লগআউট করবেন?',
    'logout.message':
      'আপনি অনলাইন কর সেবা পোর্টালে ফিরে যাবেন। আপনার সংরক্ষিত খসড়া এবং পছন্দসমূহ সংরক্ষিত থাকবে।',
    'logout.confirm': 'লগআউট',
    'logout.cancel': 'বাতিল',
    'logout.toastTitle': 'লগআউট সম্পন্ন',
    'logout.toastDetail': 'অনলাইন কর সেবা পোর্টালে ফিরে যাওয়া হয়েছে।',

    // Language toast
    'lang.switchedTitle': 'ভাষা পরিবর্তিত হয়েছে',
    'lang.switchedDetail': 'ইন্টারফেস বাংলায় প্রদর্শিত হচ্ছে।',

    // Notifications page
    'notif.title': 'নোটিফিকেশন',
    'notif.subtitle': 'আপনার কর্পোরেট রিটার্নের দাখিল স্মারক, সমন্বয় সতর্কতা এবং খসড়া কার্যক্রম।',
    'notif.unreadCount': 'অপঠিত',
    'notif.allCaughtUp': 'সব পড়া হয়েছে',
    'notif.filterAll': 'সবগুলো',
    'notif.filterUnread': 'অপঠিত',
    'notif.markAllRead': 'সব পঠিত চিহ্নিত করুন',
    'notif.markRead': 'পঠিত করুন',
    'notif.markUnread': 'অপঠিত করুন',
    'notif.open': 'খুলুন',
    'notif.dismiss': 'বাদ দিন',
    'notif.clearAll': 'সব মুছুন',
    'notif.restoreSamples': 'ডিফল্ট নোটিফিকেশন ফিরিয়ে আনুন',
    'notif.emptyAllTitle': 'কোনো নোটিফিকেশন নেই',
    'notif.emptyAllBody': 'দাখিল সংক্রান্ত আপডেট, নিরীক্ষা সতর্কতা এবং খসড়া স্মারক এখানে দেখাবে।',
    'notif.emptyUnreadTitle': 'কোনো অপঠিত নোটিফিকেশন নেই',
    'notif.emptyUnreadBody': 'আপনি ওয়ার্কস্পেসের সকল সতর্কতা পর্যালোচনা করেছেন।',
    'notif.catDeadline': 'সময়সীমা',
    'notif.catReconciliation': 'সমন্বয়',
    'notif.catDocument': 'নথি',
    'notif.catDraft': 'খসড়া',
    'notif.toastAllRead': 'সব নোটিফিকেশন পঠিত চিহ্নিত হয়েছে',
    'notif.toastDismissed': 'নোটিফিকেশন বাদ দেওয়া হয়েছে',
    'notif.toastRestored': 'ডিফল্ট নোটিফিকেশন ফিরিয়ে আনা হয়েছে',
    'notif.toastCleared': 'সব নোটিফিকেশন মুছে ফেলা হয়েছে',

    // Profile page
    'profile.title': 'প্রোফাইল',
    'profile.subtitle': 'অনুমোদিত প্রতিনিধির তথ্য, কর সার্কেল বিবরণ এবং পোর্টাল পছন্দসমূহ পরিচালনা করুন।',
    'profile.activeCompany': 'সক্রিয় প্রতিষ্ঠান',
    'profile.manageBusiness': 'প্রতিষ্ঠান পরিচালনা',
    'profile.sectionRep': 'অনুমোদিত প্রতিনিধির তথ্য',
    'profile.sectionRepDesc': 'রিটার্ন সারসংক্ষেপ ও চিঠিপত্রে ব্যবহৃত হবে।',
    'profile.displayName': 'পূর্ণ নাম',
    'profile.designation': 'পদবি',
    'profile.email': 'ইমেইল ঠিকানা',
    'profile.mobile': 'মোবাইল নম্বর',
    'profile.etin': 'ই-টিআইএন (১২ সংখ্যা)',
    'profile.etinHint': 'অবশ্যই ঠিক ১২টি ইংরেজি সংখ্যা হতে হবে।',
    'profile.mobileHint': 'বাংলাদেশি মোবাইল ফরম্যাট, যেমন 01712345678।',
    'profile.circle': 'কর সার্কেল',
    'profile.zone': 'কর অঞ্চল',
    'profile.save': 'প্রোফাইল সংরক্ষণ',
    'profile.reset': 'পরিবর্তন বাতিল',
    'profile.savedAt': 'সর্বশেষ হালনাগাদ',
    'profile.sectionPrefs': 'পোর্টাল পছন্দসমূহ',
    'profile.sectionPrefsDesc': 'ই-রিটার্ন পোর্টালের প্রদর্শনের ভাষা নির্বাচন করুন।',
    'profile.langLabel': 'প্রদর্শনের ভাষা',
    'profile.langEn': 'English',
    'profile.langBn': 'বাংলা',
    'profile.ayLabel': 'বর্তমান করবর্ষ',
    'profile.sectionAccount': 'সেশন',
    'profile.sectionAccountDesc': 'আপনার সক্রিয় পোর্টাল সেশন পরিচালনা করুন।',
    'profile.logoutBtn': 'সেশন থেকে লগআউট',
    'profile.toastSaved': 'প্রোফাইল সংরক্ষিত',
    'profile.toastSavedDetail': 'অনুমোদিত প্রতিনিধির তথ্য হালনাগাদ হয়েছে।',
    'profile.toastReset': 'পরিবর্তন বাতিল করা হয়েছে',
    'profile.localNotice': 'পছন্দসমূহ স্বয়ংক্রিয়ভাবে সংরক্ষিত হয়।',
  },
} as const satisfies Record<AppLanguage, Record<string, string>>;

export type TranslationKey = keyof (typeof UI_TRANSLATIONS)['en'];

export function isAppLanguage(value: unknown): value is AppLanguage {
  return value === 'en' || value === 'bn';
}

export function resolveNextLanguage(current: AppLanguage): AppLanguage {
  return current === 'en' ? 'bn' : 'en';
}

/**
 * Chip label shown inside the Language row — shows the target language
 * to switch to, matching the screenshot direction (`বাংলা` when in English).
 */
export function resolveLanguageToggleLabel(current: AppLanguage): string {
  return current === 'en' ? 'বাংলা' : 'EN';
}

export function translate(lang: AppLanguage, key: TranslationKey): string {
  return UI_TRANSLATIONS[lang][key] ?? UI_TRANSLATIONS.en[key];
}

export function translateNavItem(lang: AppLanguage, itemId: string, fallback: string): string {
  const key = `nav.${itemId}` as TranslationKey;
  if (key in UI_TRANSLATIONS[lang]) {
    return UI_TRANSLATIONS[lang][key];
  }
  return fallback;
}
