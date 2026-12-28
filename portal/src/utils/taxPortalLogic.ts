export type TaxpayerCategory = 'general' | 'woman_senior' | 'freedom_fighter' | 'disabled';

export interface PsrRecord {
  tin: string;
  assessmentYear: string;
  taxpayerName: string;
  circle: string;
  zone: string;
  acknowledgementNo: string;
  submissionDate: string;
  status: 'Verified' | 'Processed';
}

export interface PsrVerificationResult {
  valid: boolean;
  error?: string;
  record?: PsrRecord;
}

export interface TaxSlabBreakdown {
  label: string;
  ratePercent: number;
  taxableAmount: number;
  taxAmount: number;
}

export interface TaxEstimateResult {
  annualIncome: number;
  exemptionThreshold: number;
  taxableIncome: number;
  totalTax: number;
  minimumTaxApplied: boolean;
  effectiveRatePercent: number;
  slabs: TaxSlabBreakdown[];
}

export interface TdsCalculationResult {
  grossAmount: number;
  ratePercent: number;
  tdsAmount: number;
  netPayable: number;
  hasTin: boolean;
}

export interface TinRegistrationInput {
  fullName: string;
  nidNumber: string;
  mobileNumber: string;
  dateOfBirth: string;
}

export interface SupportTicketInput {
  tin: string;
  email: string;
  category: string;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export const DEMO_PSR_RECORDS: PsrRecord[] = [
  {
    tin: '482910384756',
    assessmentYear: '2025-2026',
    taxpayerName: 'Tariqul Islam Chowdhury',
    circle: 'Circle-042 (Salary)',
    zone: 'Taxes Zone-02, Dhaka',
    acknowledgementNo: 'NBR-PSR-2025-8841209',
    submissionDate: '14 Nov 2025',
    status: 'Verified',
  },
  {
    tin: '519044827312',
    assessmentYear: '2025-2026',
    taxpayerName: 'Nusrat Jahan Rahman',
    circle: 'Circle-118 (Companies)',
    zone: 'Taxes Zone-06, Dhaka',
    acknowledgementNo: 'NBR-PSR-2025-9104432',
    submissionDate: '27 Nov 2025',
    status: 'Verified',
  },
  {
    tin: '603827194501',
    assessmentYear: '2024-2025',
    taxpayerName: 'Mahmudul Hasan Bhuiyan',
    circle: 'Circle-015',
    zone: 'Taxes Zone-01, Chattogram',
    acknowledgementNo: 'NBR-PSR-2024-6729104',
    submissionDate: '29 Nov 2024',
    status: 'Processed',
  },
];

export function normalizeTin(raw: string): string {
  return raw.replace(/[\s-]/g, '').trim();
}

export function isValidTinFormat(tin: string): boolean {
  return /^\d{12}$/.test(normalizeTin(tin));
}

export function verifyPsrRecord(
  rawTin: string,
  assessmentYear: string,
  records: PsrRecord[] = DEMO_PSR_RECORDS
): PsrVerificationResult {
  const tin = normalizeTin(rawTin);

  if (!tin) {
    return { valid: false, error: 'Enter a 12-digit eTIN number to verify.' };
  }

  if (!/^\d{12}$/.test(tin)) {
    return {
      valid: false,
      error: 'eTIN must contain exactly 12 numeric digits (e.g., 482910384756).',
    };
  }

  if (!assessmentYear) {
    return { valid: false, error: 'Select an Assessment Year.' };
  }

  const matched = records.find(
    (item) => item.tin === tin && item.assessmentYear === assessmentYear
  );

  if (!matched) {
    return {
      valid: false,
      error: `No PSR record found for TIN ${tin} in Assessment Year ${assessmentYear}.`,
    };
  }

  return { valid: true, record: matched };
}

export function getExemptionThreshold(category: TaxpayerCategory): number {
  switch (category) {
    case 'woman_senior':
      return 400000;
    case 'disabled':
      return 475000;
    case 'freedom_fighter':
      return 500000;
    case 'general':
    default:
      return 350000;
  }
}

export function calculateIncomeTaxEstimate(
  rawAnnualIncome: number,
  category: TaxpayerCategory = 'general'
): TaxEstimateResult {
  const annualIncome = Math.max(0, Math.round(Number.isFinite(rawAnnualIncome) ? rawAnnualIncome : 0));
  const exemptionThreshold = getExemptionThreshold(category);

  const slabConfigs: Array<{ limit: number; rate: number; label: string }> = [
    { limit: exemptionThreshold, rate: 0, label: `First BDT ${formatBdtNumber(exemptionThreshold)} (Tax-Free)` },
    { limit: 100000, rate: 5, label: 'Next BDT 1,00,000' },
    { limit: 400000, rate: 10, label: 'Next BDT 4,00,000' },
    { limit: 500000, rate: 15, label: 'Next BDT 5,00,000' },
    { limit: 500000, rate: 20, label: 'Next BDT 5,00,000' },
    { limit: Number.POSITIVE_INFINITY, rate: 25, label: 'Remaining Balance' },
  ];

  let remaining = annualIncome;
  const slabs: TaxSlabBreakdown[] = [];
  let computedTax = 0;

  for (const slab of slabConfigs) {
    if (remaining <= 0) break;
    const chunk = Math.min(remaining, slab.limit);
    const taxAmount = Math.round((chunk * slab.rate) / 100);
    slabs.push({
      label: slab.label,
      ratePercent: slab.rate,
      taxableAmount: chunk,
      taxAmount,
    });
    computedTax += taxAmount;
    remaining -= chunk;
  }

  const taxableIncome = Math.max(0, annualIncome - exemptionThreshold);
  const minimumTaxApplied = taxableIncome > 0 && computedTax < 5000;
  const totalTax = taxableIncome > 0 ? Math.max(computedTax, 5000) : 0;
  const effectiveRatePercent =
    annualIncome > 0 ? Number(((totalTax / annualIncome) * 100).toFixed(2)) : 0;

  return {
    annualIncome,
    exemptionThreshold,
    taxableIncome,
    totalTax,
    minimumTaxApplied,
    effectiveRatePercent,
    slabs,
  };
}

export function calculateTdsDeduction(
  grossAmount: number,
  baseRatePercent: number,
  hasTin: boolean
): TdsCalculationResult {
  const safeGross = Math.max(0, Math.round(Number.isFinite(grossAmount) ? grossAmount : 0));
  const safeBaseRate = Math.max(0, Number.isFinite(baseRatePercent) ? baseRatePercent : 0);
  // Under Bangladesh Income Tax Act, missing TIN increases TDS rate by 50%
  const effectiveRate = hasTin ? safeBaseRate : Number((safeBaseRate * 1.5).toFixed(2));
  const tdsAmount = Math.round((safeGross * effectiveRate) / 100);
  const netPayable = Math.max(0, safeGross - tdsAmount);

  return {
    grossAmount: safeGross,
    ratePercent: effectiveRate,
    tdsAmount,
    netPayable,
    hasTin,
  };
}

export function validateTinRegistration(input: TinRegistrationInput): ValidationResult {
  const errors: Record<string, string> = {};

  if (!input.fullName.trim() || input.fullName.trim().length < 3) {
    errors.fullName = 'Enter full legal name as printed on your NID.';
  }

  const cleanNid = input.nidNumber.replace(/[\s-]/g, '');
  if (!/^(\d{10}|\d{13}|\d{17})$/.test(cleanNid)) {
    errors.nidNumber = 'NID must be 10, 13, or 17 digits.';
  }

  const cleanMobile = input.mobileNumber.replace(/[\s-]/g, '');
  if (!/^01[3-9]\d{8}$/.test(cleanMobile)) {
    errors.mobileNumber = 'Enter a valid 11-digit Bangladeshi mobile number (01XXXXXXXXX).';
  }

  if (!input.dateOfBirth) {
    errors.dateOfBirth = 'Select your date of birth.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateSupportTicket(input: SupportTicketInput): ValidationResult {
  const errors: Record<string, string> = {};

  if (input.tin.trim() && !isValidTinFormat(input.tin)) {
    errors.tin = 'If provided, eTIN must be 12 numeric digits.';
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
    errors.email = 'Enter a valid email address for follow-up.';
  }

  if (!input.category.trim()) {
    errors.category = 'Select a support topic.';
  }

  if (input.message.trim().length < 15) {
    errors.message = 'Describe your tax query in at least 15 characters.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function formatBdtNumber(amount: number): string {
  return new Intl.NumberFormat('en-IN').format(Math.round(amount));
}
