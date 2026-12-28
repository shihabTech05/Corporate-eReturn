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

export function defaultTaxpayerProfile(): TaxpayerProfile {
  return {
    displayName: 'Nasim Rahman',
    designation: 'Chief Financial Officer',
    email: 'nasim@padmatextiles.example',
    mobile: '01711223344',
    eTin: '482910374652',
    circle: 'Circle-04 (Companies)',
    zone: 'Tax Zone-01, Dhaka',
    updatedAtLabel: 'Initial sample profile',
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

export function validateProfile(input: {
  readonly displayName: string;
  readonly designation: string;
  readonly email: string;
  readonly mobile: string;
  readonly eTin: string;
}): ProfileValidationResult {
  const errors: ProfileValidationErrors = {};
  const name = input.displayName.trim();
  const designation = input.designation.trim();
  const email = input.email.trim();
  const mobile = input.mobile.replace(/\s+/g, '');
  const eTin = input.eTin.replace(/\s+/g, '');

  if (name.length < 2) {
    errors.displayName = 'Enter at least 2 characters for full name.';
  }
  if (designation.length < 2) {
    errors.designation = 'Enter the authorized representative designation.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (!/^01\d{9}$/.test(mobile)) {
    errors.mobile = 'Enter an 11-digit mobile number starting with 01.';
  }
  if (!/^\d{12}$/.test(eTin)) {
    errors.eTin = 'eTIN must contain exactly 12 numeric digits.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
