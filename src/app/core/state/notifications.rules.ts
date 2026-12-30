export type NotificationCategory = 'deadline' | 'reconciliation' | 'document' | 'draft';
export type NotificationFilter = 'all' | 'unread';
export type NotificationAccountScope = 'all' | 'company' | 'individual';

export interface NotificationItem {
  readonly id: string;
  readonly category: NotificationCategory;
  readonly accountScope?: NotificationAccountScope;
  readonly titleEn: string;
  readonly titleBn: string;
  readonly messageEn: string;
  readonly messageBn: string;
  readonly timestampEn: string;
  readonly timestampBn: string;
  readonly read: boolean;
  readonly route?: string;
  readonly queryParams?: Readonly<Record<string, string>>;
}

export function defaultSeedNotifications(): readonly NotificationItem[] {
  return [
    {
      id: 'notif-ay-deadline',
      category: 'deadline',
      accountScope: 'company',
      titleEn: 'AY 2026–2027 filing window open',
      titleBn: 'করবর্ষ ২০২৬–২০২৭ দাখিলের সময়সীমা চালু',
      messageEn:
        'Complete tax assessment and review financial statements before preparing final submission for Padma Textiles Ltd.',
      messageBn:
        'পদ্মা টেক্সটাইলস লিঃ-এর চূড়ান্ত দাখিলের আগে কর অ্যাসেসমেন্ট সম্পন্ন করুন এবং আর্থিক বিবরণী পর্যালোচনা করুন।',
      timestampEn: 'Today, 09:40 AM',
      timestampBn: 'আজ, সকাল ০৯:৪০',
      read: false,
      route: '/regular-return',
    },
    {
      id: 'notif-balance-check',
      category: 'reconciliation',
      accountScope: 'company',
      titleEn: 'Verify Balance Sheet note totals',
      titleBn: 'ব্যালেন্স শিটের নোট যোগফল যাচাই করুন',
      messageEn:
        'Cross-check Property, Plant & Equipment (Note 8) and Cash equivalents against the latest audited schedule.',
      messageBn:
        'সর্বশেষ নিরীক্ষিত শিডিউলের সাথে প্রপার্টি, প্ল্যান্ট অ্যান্ড ইকুইপমেন্ট (নোট ৮) এবং নগদ সমতুল্য মিলিয়ে নিন।',
      timestampEn: 'Yesterday, 04:15 PM',
      timestampBn: 'গতকাল, বিকেল ০৪:১৫',
      read: false,
      route: '/audited-accounts',
      queryParams: { tab: 'balance-sheet' },
    },
    {
      id: 'notif-appendix-10',
      category: 'document',
      accountScope: 'company',
      titleEn: 'Appendix 10 reconciliation ready',
      titleBn: 'অ্যাপেন্ডিক্স ১০ সমন্বয় প্রস্তুত',
      messageEn:
        'Your Income Computation Sheet links are ready to review inside Appendix 10 before printing the summary.',
      messageBn:
        'সারসংক্ষেপ প্রিন্ট করার আগে অ্যাপেন্ডিক্স ১০-এর মধ্যে আপনার আয় পরিগণনা বিবরণীর সংযোগগুলো পর্যালোচনার জন্য প্রস্তুত।',
      timestampEn: '2 days ago',
      timestampBn: '২ দিন আগে',
      read: false,
      route: '/income-computation',
      queryParams: { tab: 'appendix-10' },
    },
    {
      id: 'notif-draft-saved',
      category: 'draft',
      accountScope: 'all',
      titleEn: 'Local draft saved',
      titleBn: 'স্থানীয় খসড়া সংরক্ষিত হয়েছে',
      messageEn:
        'Changes made in this browser workspace remain saved locally until you export or submit.',
      messageBn:
        'এই ব্রাউজার ওয়ার্কস্পেসে করা পরিবর্তনগুলো স্থানীয়ভাবে সংরক্ষিত রয়েছে।',
      timestampEn: '3 days ago',
      timestampBn: '৩ দিন আগে',
      read: false,
      route: '/home',
    },
    {
      id: 'notif-tax-record',
      category: 'draft',
      accountScope: 'all',
      titleEn: 'Prior-year tax records archived',
      titleBn: 'পূর্ববর্তী বছরের কর রেকর্ড সংরক্ষিত',
      messageEn:
        'Open Tax Record to review reference summaries across assessment years 2024–2025 through 2026–2027.',
      messageBn:
        '২০২৪–২০২৫ থেকে ২০২৬–২০২৭ করবর্ষের রেফারেন্স সারসংক্ষেপ দেখতে কর রেকর্ড খুলুন।',
      timestampEn: '1 week ago',
      timestampBn: '১ সপ্তাহ আগে',
      read: true,
      route: '/tax-record',
    },
  ];
}

export function filterNotificationsForAccount(
  items: readonly NotificationItem[],
  accountType: 'individual' | 'company' | 'unknown',
): readonly NotificationItem[] {
  if (accountType === 'individual') {
    return items.filter((item) => {
      if (item.accountScope === 'company') {
        return false;
      }
      if (
        !item.accountScope &&
        (item.route === '/regular-return' ||
          item.route === '/audited-accounts' ||
          item.route === '/income-computation' ||
          item.route === '/businesses')
      ) {
        return false;
      }
      return true;
    });
  }
  if (accountType === 'company') {
    return items.filter((item) => item.accountScope !== 'individual');
  }
  return items;
}

export function countUnreadNotifications(items: readonly NotificationItem[]): number {
  return items.reduce((total, item) => total + (item.read ? 0 : 1), 0);
}

export function filterNotifications(
  items: readonly NotificationItem[],
  filter: NotificationFilter,
): readonly NotificationItem[] {
  if (filter === 'unread') {
    return items.filter((item) => !item.read);
  }
  return items;
}

export function setNotificationReadState(
  items: readonly NotificationItem[],
  id: string,
  read: boolean,
): readonly NotificationItem[] {
  return items.map((item) => (item.id === id ? { ...item, read } : item));
}

export function markAllNotificationsRead(
  items: readonly NotificationItem[],
): readonly NotificationItem[] {
  return items.map((item) => (item.read ? item : { ...item, read: true }));
}

export function dismissNotificationById(
  items: readonly NotificationItem[],
  id: string,
): readonly NotificationItem[] {
  return items.filter((item) => item.id !== id);
}

export function isNotificationItemArray(value: unknown): value is NotificationItem[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        item &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.titleEn === 'string' &&
        typeof item.read === 'boolean',
    )
  );
}
