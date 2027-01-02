import { PortalAccountType, isValidTwelveDigitTin, normalizeSessionTin } from './account-session.rules';

export interface TaxpayerProfile {
  readonly displayName: string;
  readonly designation: string;
  readonly email: string;
  readonly mobile: string;
  readonly eTin: string;
  readonly circle: string;
  readonly zone: string;
  readonly updatedAtLabel: string;
}

export interface ProfileValidationErrors {
  displayName?: string;
  designation?: string;
  email?: string;
  mobile?: string;
  eTin?: string;
}

export interface ProfileValidationResult {
  readonly isValid: boolean;
  readonly errors: ProfileValidationErrors;
}

export function makeProfileStorageSlot(accountType: PortalAccountType, tin: string): string {
  const scope = accountType === 'individual' ? 'individual' : 'company';
  const cleanTin = normalizeSessionTin(tin);
  return `profile::${scope}::${cleanTin || 'default'}`;
}

export function defaultTaxpayerProfile(): TaxpayerProfile {
  return {
    displayName: 'Nasim Rahman',
    designation: 'Chief Financial Officer',
    email: 'nasim@padmatextiles.com.bd',
    mobile: '01711223344',
    eTin: '482910374652',
    circle: 'Circle-04 (Companies)',
    zone: 'Tax Zone-01, Dhaka',
    updatedAtLabel: 'Default profile',
  };
}

export function defaultProfileForAccount(
  accountType: PortalAccountType,
  context?: {
    readonly taxpayerName?: string;
    readonly taxpayerTin?: string;
  },
): TaxpayerProfile {
  const cleanTin = normalizeSessionTin(context?.taxpayerTin ?? '');
  if (accountType === 'individual') {
    const name = String(context?.taxpayerName ?? '').trim() || 'Individual Taxpayer';
    return {
      displayName: name,
      designation: '',
      email: '',
      mobile: '',
      eTin: isValidTwelveDigitTin(cleanTin) ? cleanTin : '',
      circle: '',
      zone: '',
      updatedAtLabel: 'Default profile',
    };
  }
  const companyDef = defaultTaxpayerProfile();
  return {
    ...companyDef,
    eTin: isValidTwelveDigitTin(cleanTin) ? cleanTin : companyDef.eTin,
  };
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) {
    return 'ER';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function validateProfile(
  input: {
    readonly displayName: string;
    readonly designation: string;
    readonly email: string;
    readonly mobile: string;
    readonly eTin: string;
  },
  accountType: PortalAccountType = 'company',
  lockedSessionTin?: string,
): ProfileValidationResult {
  const errors: ProfileValidationErrors = {};
  const isIndividual = accountType === 'individual';
  const name = input.displayName.trim();
  const designation = input.designation.trim();
  const email = input.email.trim();
  const mobile = input.mobile.replace(/\s+/g, '');
  const eTin = input.eTin.replace(/\s+/g, '');
  const cleanSessionTin = (lockedSessionTin ?? '').replace(/\D/g, '');

  if (name.length < 2) {
    errors.displayName = 'Enter at least 2 characters for full name.';
  }
  if (!isIndividual && designation.length < 2) {
    errors.designation = 'Enter the authorized representative designation.';
  }
  if (email.length > 0 || !isIndividual) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Enter a valid email address.';
    }
  }
  if (mobile.length > 0 || !isIndividual) {
    if (!/^01\d{9}$/.test(mobile)) {
      errors.mobile = 'Enter an 11-digit mobile number starting with 01.';
    }
  }
  if (!/^\d{12}$/.test(eTin)) {
    errors.eTin = 'eTIN must contain exactly 12 numeric digits.';
  } else if (isIndividual && isValidTwelveDigitTin(cleanSessionTin) && eTin !== cleanSessionTin) {
    errors.eTin = 'Individual eTIN is bound to the signed-in account and cannot be changed here.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
