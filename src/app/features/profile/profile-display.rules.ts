import { PortalAccountType, isValidTwelveDigitTin } from '../../core/state/account-session.rules';
import { AppLanguage } from '../../core/state/language.rules';
import { TaxpayerProfile } from '../../core/state/profile.rules';

export interface ProfileSummaryCell {
  readonly label: string;
  readonly value: string;
  readonly tabular?: boolean;
}

export interface ProfileDetailRow {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly maskedValue?: string;
  readonly copyValue?: string;
  readonly revealable?: boolean;
  readonly tabular?: boolean;
}

export interface ProfileViewData {
  readonly pageTitle: string;
  readonly accountKicker: string;
  readonly displayName: string;
  readonly tinLabel: string;
  readonly tinMasked: string;
  readonly tinFullFormatted: string;
  readonly tinRaw: string;
  readonly hasTin: boolean;
  readonly downloadLabel: string;
  readonly editLabel: string;
  readonly summaryCells: readonly ProfileSummaryCell[];
  readonly personalHeading: string;
  readonly personalRows: readonly ProfileDetailRow[];
  readonly contactHeading: string;
  readonly contactRows: readonly ProfileDetailRow[];
  readonly certificateHeading: string;
  readonly certificateRows: readonly ProfileDetailRow[];
  readonly revealAriaPrefix: string;
  readonly hideAriaPrefix: string;
  readonly copyAriaPrefix: string;
  readonly copiedLabel: string;
}

export function formatGroupedProfileTin(rawTin: string | undefined | null): string {
  const digits = String(rawTin ?? '').replace(/\D/g, '');
  if (digits.length !== 12) {
    return digits;
  }
  return `${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8, 12)}`;
}

/**
 * Matches the Taxpayer profile reference mask: first 3 digits followed by 9 asterisks for 12-digit TINs.
 */
export function maskProfileTin(rawTin: string | undefined | null): string {
  const digits = String(rawTin ?? '').replace(/\D/g, '');
  if (!digits) {
    return '';
  }
  if (digits.length <= 3) {
    return '*'.repeat(digits.length);
  }
  return `${digits.slice(0, 3)}${'*'.repeat(digits.length - 3)}`;
}

export function formatFullMobile(rawMobile: string | undefined | null): string {
  const cleaned = String(rawMobile ?? '').trim().replace(/[^\d+]/g, '');
  if (!cleaned) {
    return '';
  }
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('01')) {
    return `+880 ${digits.slice(1, 5)}-${digits.slice(5)}`;
  }
  if (digits.length === 13 && digits.startsWith('8801')) {
    return `+880 ${digits.slice(3, 7)}-${digits.slice(7)}`;
  }
  return cleaned;
}

export function maskMobileNumber(rawMobile: string | undefined | null): string {
  const digits = String(rawMobile ?? '').replace(/\D/g, '');
  if (!digits) {
    return '';
  }
  if (digits.startsWith('880') && digits.length >= 10) {
    return `+880${'*'.repeat(digits.length - 3)}`;
  }
  if (digits.startsWith('01') && digits.length === 11) {
    return `+880**********`;
  }
  if (digits.length <= 3) {
    return '*'.repeat(digits.length);
  }
  return `${digits.slice(0, 3)}${'*'.repeat(digits.length - 3)}`;
}

export function maskEmailAddress(rawEmail: string | undefined | null): string {
  const email = String(rawEmail ?? '').trim();
  if (!email) {
    return '';
  }
  const atIndex = email.indexOf('@');
  if (atIndex <= 0 || atIndex === email.length - 1) {
    return '***';
  }
  const local = email.slice(0, atIndex);
  const domain = email.slice(atIndex + 1);
  const dotIndex = domain.lastIndexOf('.');
  const visibleLocal = local.slice(0, Math.min(2, local.length));
  if (dotIndex > 0 && dotIndex < domain.length - 1) {
    const extLen = domain.length - dotIndex - 1;
    return `${visibleLocal}***@${'*'.repeat(Math.max(4, Math.min(dotIndex, 6)))}.${'*'.repeat(Math.max(2, Math.min(extLen, 3)))}`;
  }
  return `${visibleLocal}***@****`;
}

export function maskLandlinePhone(rawPhone: string | undefined | null): string {
  const phone = String(rawPhone ?? '').trim();
  if (!phone) {
    return '';
  }
  const dashIndex = phone.indexOf('-');
  if (dashIndex > 0 && dashIndex < phone.length - 1) {
    const after = phone.slice(dashIndex + 1);
    const keep = after.slice(0, 1);
    const rest = Math.max(4, after.length - 1);
    return `${phone.slice(0, dashIndex + 1)}${keep}${'*'.repeat(rest)}`;
  }
  if (phone.length <= 3) {
    return '*'.repeat(phone.length);
  }
  return `${phone.slice(0, 3)}${'*'.repeat(phone.length - 3)}`;
}

export function resolveProfileViewData(params: {
  readonly accountType: PortalAccountType;
  readonly profile: TaxpayerProfile;
  readonly activeTin: string;
  readonly activeBusinessName: string;
  readonly lang: AppLanguage;
}): ProfileViewData {
  const isBn = params.lang === 'bn';
  const isIndividual = params.accountType === 'individual';
  const rawTin = (params.activeTin || params.profile.eTin || '').replace(/\D/g, '');
  const hasTin = isValidTwelveDigitTin(rawTin);

  const notProvided = isBn ? 'প্রদান করা হয়নি' : 'Not provided';
  const notApplicable = isBn ? 'প্রযোজ্য নয়' : 'Not Applicable';

  const accountSlug = rawTin
    ? `${isIndividual ? 'user' : 'corp'}-${rawTin.slice(-4)}`
    : isIndividual
      ? 'individual'
      : 'company';

  const zoneDisplay = params.profile.zone.trim() || (isBn ? 'নির্ধারিত নয়' : 'Not assigned');
  const circleDisplay = params.profile.circle.trim() || (isBn ? 'নির্ধারিত নয়' : 'Not assigned');
  const rangeDisplay = isIndividual
    ? isBn ? 'রেঞ্জ-১' : 'Range-1'
    : isBn ? 'রেঞ্জ-২' : 'Range-2';

  const officePhoneFull = isIndividual ? '02-9345678' : '02-9564321';
  const officePhoneMasked = maskLandlinePhone(officePhoneFull);

  const mobileClean = params.profile.mobile.trim();
  const mobileFormatted = formatFullMobile(mobileClean);
  const mobileMasked = maskMobileNumber(mobileClean);

  const emailClean = params.profile.email.trim();
  const emailMasked = maskEmailAddress(emailClean);

  const district = isBn ? 'ঢাকা' : 'Dhaka';
  const country = isBn ? 'বাংলাদেশ' : 'Bangladesh';
  const defaultAddress = isBn
    ? 'ঢাকা, ১১২২, ঢাকা, বাংলাদেশ'
    : 'Dhaka, 1122, Dhaka, Bangladesh';

  const registeredSince = isBn ? '১৯ জানুয়ারি ২০২৬' : '19 Jan 2026';
  const lastLogin = isBn ? '১১ নভেম্বর ২০২৬, ১১:২৩ AM' : '11 Nov 2026, 11:23:40 AM';
  const certIssueDate = isBn ? '১৯ জানুয়ারি ২০২৬' : '19 Jan 2026';
  const certLastUpdated = isBn ? '০৪ জুন ২০২৬, ০৫:০৬ PM' : '04 Jun 2026, 05:06:20 PM';

  const taxOfficeAddress = isBn
    ? '৩/৪ পুরানা পল্টন, মদিনা টাওয়ার (৬ষ্ঠ তলা), ঢাকা'
    : '3/4 Purana Paltan, Modina Tower (6th Floor), Dhaka';

  const personalRows: ProfileDetailRow[] = isIndividual
    ? [
        {
          id: 'taxpayer-status',
          label: isBn ? 'করদাতার ধরন' : 'Taxpayer status',
          value: isBn ? 'ব্যক্তি' : 'Individual',
        },
        {
          id: 'tin-classification',
          label: isBn ? 'টিআইএন শ্রেণিবিভাগ' : 'TIN classification',
          value: isBn ? 'বাংলাদেশি → ব্যক্তি' : 'Bangladeshi → Individual',
        },
        {
          id: 'user-type',
          label: isBn ? 'ব্যবহারকারীর ধরন' : 'User type',
          value: isBn ? 'পাবলিক' : 'Public',
        },
        {
          id: 'local-taxpayer',
          label: isBn ? 'স্থানীয় করদাতা' : 'Local taxpayer',
          value: isBn ? 'হ্যাঁ' : 'Yes',
        },
      ]
    : [
        {
          id: 'taxpayer-status',
          label: isBn ? 'করদাতার ধরন' : 'Taxpayer status',
          value: isBn ? 'কোম্পানি' : 'Company',
        },
        {
          id: 'entity-name',
          label: isBn ? 'প্রতিষ্ঠানের নাম' : 'Entity name',
          value: params.activeBusinessName || notProvided,
        },
        {
          id: 'designation',
          label: isBn ? 'পদবি' : 'Designation',
          value: params.profile.designation.trim() || notProvided,
        },
        {
          id: 'user-type',
          label: isBn ? 'ব্যবহারকারীর ধরন' : 'User type',
          value: isBn ? 'অনুমোদিত প্রতিনিধি' : 'Authorized Representative',
        },
        {
          id: 'local-taxpayer',
          label: isBn ? 'স্থানীয় করদাতা' : 'Local taxpayer',
          value: isBn ? 'হ্যাঁ' : 'Yes',
        },
      ];

  const contactRows: ProfileDetailRow[] = [
    {
      id: 'mobile',
      label: isBn ? 'মোবাইল নম্বর' : 'Mobile number',
      value: mobileFormatted || notProvided,
      maskedValue: mobileMasked || undefined,
      copyValue: mobileFormatted || undefined,
      revealable: !!mobileClean,
      tabular: true,
    },
    {
      id: 'email',
      label: isBn ? 'ইমেইল ঠিকানা' : 'Email address',
      value: emailClean || notProvided,
      maskedValue: emailMasked || undefined,
      copyValue: emailClean || undefined,
      revealable: !!emailClean,
    },
    {
      id: 'permanent-address',
      label: isBn ? 'নিবন্ধিত / স্থায়ী ঠিকানা' : 'Registered / permanent address',
      value: defaultAddress,
    },
    {
      id: 'current-address',
      label: isBn ? 'বর্তমান ঠিকানা' : 'Current address',
      value: defaultAddress,
    },
    {
      id: 'district',
      label: isBn ? 'জেলা' : 'District',
      value: district,
    },
    {
      id: 'country',
      label: isBn ? 'দেশ' : 'Country',
      value: country,
    },
  ];

  const certificateRows: ProfileDetailRow[] = [
    {
      id: 'previous-tin',
      label: isBn ? 'পূর্ববর্তী টিআইএন' : 'Previous TIN',
      value: notApplicable,
    },
    {
      id: 'cert-issue-date',
      label: isBn ? 'সার্টিফিকেট ইস্যুর তারিখ' : 'Certificate issue date',
      value: certIssueDate,
      tabular: true,
    },
    {
      id: 'cert-updated',
      label: isBn ? 'সার্টিফিকেট সর্বশেষ হালনাগাদ' : 'Certificate last updated',
      value: certLastUpdated,
      tabular: true,
    },
    {
      id: 'issuing-officer',
      label: isBn ? 'ইস্যুকারী কর কর্মকর্তা' : 'Issuing tax officer',
      value: isBn ? 'উপ কর কমিশনার' : 'Deputy Commissioner of Taxes',
    },
    {
      id: 'office-address',
      label: isBn ? 'কর অফিসের ঠিকানা' : 'Tax office address',
      value: taxOfficeAddress,
    },
    {
      id: 'office-phone',
      label: isBn ? 'কর অফিসের ফোন' : 'Tax office phone',
      value: officePhoneFull,
      maskedValue: officePhoneMasked,
      copyValue: officePhoneFull,
      revealable: true,
      tabular: true,
    },
  ];

  return {
    pageTitle: isBn ? 'করদাতার প্রোফাইল' : 'Taxpayer profile',
    accountKicker: isBn ? `অ্যাকাউন্ট: ${accountSlug}` : `Account: ${accountSlug}`,
    displayName: params.profile.displayName,
    tinLabel: isBn ? 'টিআইএন' : 'TIN',
    tinMasked: hasTin ? maskProfileTin(rawTin) : notProvided,
    tinFullFormatted: hasTin ? formatGroupedProfileTin(rawTin) : notProvided,
    tinRaw: rawTin,
    hasTin,
    downloadLabel: isBn ? 'প্রোফাইল ডাউনলোড' : 'Download profile',
    editLabel: isBn ? 'সম্পাদনা' : 'Edit',
    summaryCells: [
      {
        label: isBn ? 'টিআইএন ধরন' : 'TIN type',
        value: isIndividual ? (isBn ? 'ব্যক্তি' : 'Individual') : (isBn ? 'কোম্পানি' : 'Company'),
      },
      {
        label: isBn ? 'কর অঞ্চল' : 'Tax Zone',
        value: zoneDisplay,
      },
      {
        label: isBn ? 'কর রেঞ্জ' : 'Tax Range',
        value: rangeDisplay,
      },
      {
        label: isBn ? 'কর সার্কেল' : 'Taxes circle',
        value: circleDisplay,
      },
      {
        label: isBn ? 'নিবন্ধনের তারিখ' : 'Registered since',
        value: registeredSince,
        tabular: true,
      },
      {
        label: isBn ? 'সর্বশেষ লগইন' : 'Last account login',
        value: lastLogin,
        tabular: true,
      },
    ],
    personalHeading: isIndividual
      ? (isBn ? 'ব্যক্তিগত তথ্য' : 'Personal information')
      : (isBn ? 'প্রতিনিধি ও প্রতিষ্ঠানের তথ্য' : 'Company & representative'),
    personalRows,
    contactHeading: isBn ? 'যোগাযোগ ও ঠিকানা' : 'Contact and addresses',
    contactRows,
    certificateHeading: isBn ? 'সার্টিফিকেটের বিবরণ' : 'Certificate details',
    certificateRows,
    revealAriaPrefix: isBn ? 'দেখান' : 'Show',
    hideAriaPrefix: isBn ? 'লুকান' : 'Hide',
    copyAriaPrefix: isBn ? 'কপি করুন' : 'Copy',
    copiedLabel: isBn ? 'কপি হয়েছে' : 'Copied',
  };
}

export function buildProfileDownloadContent(data: ProfileViewData): string {
  const lines: string[] = [
    data.pageTitle,
    '='.repeat(40),
    `${data.accountKicker}`,
    `${data.displayName}`,
    `${data.tinLabel}: ${data.hasTin ? data.tinMasked : data.tinFullFormatted}`,
    '',
    '--- Summary ---',
    ...data.summaryCells.map((cell) => `${cell.label}: ${cell.value}`),
    '',
    `--- ${data.personalHeading} ---`,
    ...data.personalRows.map((row) => `${row.label}: ${row.value}`),
    '',
    `--- ${data.contactHeading} ---`,
    ...data.contactRows.map((row) => `${row.label}: ${row.maskedValue ?? row.value}`),
    '',
    `--- ${data.certificateHeading} ---`,
    ...data.certificateRows.map((row) => `${row.label}: ${row.maskedValue ?? row.value}`),
    '',
  ];
  return lines.join('\n');
}
