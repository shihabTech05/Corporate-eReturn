import { normalizeTin } from './taxPortalLogic';

export type AuthView = 'signin' | 'signup' | 'forgot-password' | 'change-mobile' | 'nrb';
export type AccountType = 'individual' | 'company';

export interface AuthValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

/**
 * Accepts Bangladeshi mobile numbers entered either with leading 0 (018XXXXXXXX),
 * without leading 0 after +880 prefix (18XXXXXXXX), or with +880/880.
 */
export function normalizeBdLocalMobile(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('880') && digits.length === 13) {
    return digits.slice(3);
  }
  if (digits.startsWith('0') && digits.length === 11) {
    return digits.slice(1);
  }
  return digits;
}

export function isValidBdLocalMobile(raw: string): boolean {
  const local = normalizeBdLocalMobile(raw);
  return /^1[3-9]\d{8}$/.test(local);
}

/**
 * Generates a deterministic masked phone string (e.g. 018*****200) from a TIN
 * for the Forgot Password verification preview.
 */
export function getMaskedRegisteredPhone(rawTin: string): string {
  const tin = normalizeTin(rawTin);
  const operators = ['017', '018', '019', '016', '013'];
  const opIndex = tin.length > 0 ? Number(tin[tin.length - 1]) % operators.length : 1;
  const suffix = tin.length >= 3 ? tin.slice(-3) : '200';
  return `${operators[opIndex]}*****${suffix}`;
}

export function validateSignIn(tin: string, password: string): AuthValidationResult {
  const errors: Record<string, string> = {};
  const cleanTin = normalizeTin(tin);

  if (!cleanTin) {
    errors.tin = 'Enter your 12-digit TIN.';
  } else if (!/^\d{12}$/.test(cleanTin)) {
    errors.tin = 'TIN must contain exactly 12 digits.';
  }

  if (!password.trim()) {
    errors.password = 'Enter your password.';
  } else if (password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateSignUp(params: {
  accountType: AccountType;
  tin: string;
  companyTin: string;
  directorTin: string;
  mobile: string;
}): AuthValidationResult {
  const errors: Record<string, string> = {};

  if (params.accountType === 'individual') {
    const cleanTin = normalizeTin(params.tin);
    if (!/^\d{12}$/.test(cleanTin)) {
      errors.tin = 'Enter a valid 12-digit individual TIN.';
    }
  } else {
    const cleanCompanyTin = normalizeTin(params.companyTin);
    const cleanDirectorTin = normalizeTin(params.directorTin);
    if (!/^\d{12}$/.test(cleanCompanyTin)) {
      errors.companyTin = 'Enter a valid 12-digit company TIN.';
    }
    if (!/^\d{12}$/.test(cleanDirectorTin)) {
      errors.directorTin = "Enter a valid 12-digit director's TIN.";
    }
  }

  if (!isValidBdLocalMobile(params.mobile)) {
    errors.mobile = 'Enter a valid Bangladeshi mobile number (e.g. 1712345678).';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateTinOnly(tin: string): AuthValidationResult {
  const errors: Record<string, string> = {};
  const cleanTin = normalizeTin(tin);
  if (!/^\d{12}$/.test(cleanTin)) {
    errors.tin = 'Enter a valid 12-digit TIN.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateMobileChange(tin: string, newMobile: string): AuthValidationResult {
  const errors: Record<string, string> = {};
  if (!/^\d{12}$/.test(normalizeTin(tin))) {
    errors.tin = 'Enter a valid 12-digit TIN.';
  }
  if (!isValidBdLocalMobile(newMobile)) {
    errors.mobile = 'Enter a valid Bangladeshi mobile number (e.g. 1712345678).';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateOtpCode(otp: string): AuthValidationResult {
  const errors: Record<string, string> = {};
  if (!/^\d{6}$/.test(otp.trim())) {
    errors.otp = 'Enter the 6-digit verification code.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}
