import { isValidIsoDate } from '../../core/state/workspace-slice.rules';
import type { AssessmentDraft } from '../../core/state/shell-state.service';
import { BUSINESS_CATEGORIES, BusinessCategory } from '../business/business.models';
import { IncomeStatementTerminology } from '../income-statement/income-statement.models';

export const ASSESSEE_STATUS_OPTIONS: readonly string[] = [
  'Company',
  'Firm',
  'AOP',
  'Trust',
  'Co-Operative',
  'Other Artificial Juridical Person',
  'Local Authority',
  'NGO',
  'Corporation',
  'Fund',
];

export const LOCATION_OPTIONS: readonly ('City Corporation' | 'EPZ' | 'Others')[] = [
  'City Corporation',
  'EPZ',
  'Others',
];

export const TAXABLE_INCOME_HEADS: readonly string[] = [
  'Income from Rent',
  'Income from Agriculture',
  'Income from Business',
  'Capital Gains',
  'Income from Financial Assets',
  'Income from Other Sources',
];

export const INCOME_SOURCE_FLAGS: readonly string[] = [
  'Income Earned outside Bangladesh',
  'Any income from JV',
  'Any income from subsidiary or associated income',
];

export interface BusinessTypeChoice {
  readonly value: BusinessCategory;
  readonly label: string;
  readonly description: string;
}

export const BUSINESS_TYPE_CHOICES: readonly BusinessTypeChoice[] = [
  {
    value: 'Trading',
    label: 'Trading',
    description: 'Uses Sales Revenue and Cost of Goods Sold labels.',
  },
  {
    value: 'Service',
    label: 'Service',
    description: 'Uses Service income and Cost of services labels.',
  },
  {
    value: 'Bank And Finance',
    label: 'Bank and Finance',
    description: 'Uses Interest Income and Interest Expenses labels.',
  },
  {
    value: 'Insurance',
    label: 'Insurance',
    description: 'Uses Gross Premium Income and Claims and Benefits Incurred labels.',
  },
  {
    value: 'Manufacturing And Trading',
    label: 'Manufacturing and Trading',
    description: 'Uses Revenue and Cost of Goods Sold/ Cost of Service labels.',
  },
];

export interface AssessmentFormSnapshot {
  readonly periodPreset: 'july-june' | 'jan-dec' | 'custom' | '';
  readonly incomeFromDate: string;
  readonly incomeToDate: string;
  readonly assesseeStatus: string;
  readonly isPublicCompany: boolean;
  readonly companyTypeSelected?: boolean;
  readonly businessLocation: 'City Corporation' | 'EPZ' | 'Others' | '';
  readonly businessType: BusinessCategory | '';
  readonly hasTaxableIncome: 'yes' | 'no' | '';
  readonly incomeHeads: readonly string[];
  readonly incomeSourceFlags: readonly string[];
  readonly incomeSources: string;
  readonly isFullyTaxExempt: 'yes' | 'no' | '';
  readonly taxExemptDescription: string;
  readonly hasCsrDonation: 'yes' | 'no' | '';
  readonly csrDonationDescription: string;
}

export function getAssessmentStepMeta(step: 1 | 2 | 3): {
  readonly stepLabel: string;
  readonly title: string;
  readonly progressPercent: number;
} {
  switch (step) {
    case 1:
      return {
        stepLabel: 'Tax assessment · Step 1 of 3',
        title: 'Assessment information',
        progressPercent: 33,
      };
    case 2:
      return {
        stepLabel: 'Tax assessment · Step 2 of 3',
        title: 'Status of assessee',
        progressPercent: 67,
      };
    default:
      return {
        stepLabel: 'Tax assessment · Step 3 of 3',
        title: 'Heads of income',
        progressPercent: 100,
      };
  }
}

export function validateAssessmentStep(
  step: 1 | 2 | 3,
  values: AssessmentFormSnapshot,
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (step === 1) {
    if (!values.periodPreset) {
      errors['periodPreset'] = 'Select a financial year option.';
    }
    const from = values.incomeFromDate.trim();
    const to = values.incomeToDate.trim();
    if (!from) {
      errors['incomeFromDate'] = 'Start date is required.';
    } else if (!isValidIsoDate(from)) {
      errors['incomeFromDate'] = 'Enter a valid start date (YYYY-MM-DD).';
    }
    if (!to) {
      errors['incomeToDate'] = 'End date is required.';
    } else if (!isValidIsoDate(to)) {
      errors['incomeToDate'] = 'Enter a valid end date (YYYY-MM-DD).';
    }
    if (isValidIsoDate(from) && isValidIsoDate(to) && from > to) {
      errors['incomeToDate'] = 'End date must be on or after start date.';
    }
  } else if (step === 2) {
    if (!values.assesseeStatus.trim()) {
      errors['assesseeStatus'] = 'Select status of assessee.';
    } else if (values.assesseeStatus === 'Company' && values.companyTypeSelected === false) {
      errors['companyType'] = 'Select company type.';
    }
    if (!values.businessLocation) {
      errors['businessLocation'] = 'Select a location.';
    }
    if (!BUSINESS_CATEGORIES.includes(values.businessType as BusinessCategory)) {
      errors['businessType'] = 'Select a business type.';
    }
  } else {
    if (!values.hasTaxableIncome) {
      errors['hasTaxableIncome'] = 'Select Yes or No.';
    } else if (
      values.hasTaxableIncome === 'yes' &&
      values.incomeHeads.length === 0 &&
      values.incomeSourceFlags.length === 0
    ) {
      errors['incomeHeads'] = 'Select at least one head of income or source declaration.';
    }
    if (!values.isFullyTaxExempt) {
      errors['isFullyTaxExempt'] = 'Select Yes or No.';
    }
    if (!values.hasCsrDonation) {
      errors['hasCsrDonation'] = 'Select Yes or No.';
    }
  }

  return errors;
}

export function isCorporateAssessmentStepComplete(
  step: 1 | 2 | 3,
  values: AssessmentFormSnapshot,
): boolean {
  return Object.keys(validateAssessmentStep(step, values)).length === 0;
}

export function getCompletedCorporateAssessmentSteps(
  values: AssessmentFormSnapshot,
): readonly number[] {
  const done: number[] = [];
  if (isCorporateAssessmentStepComplete(1, values)) done.push(1);
  if (isCorporateAssessmentStepComplete(2, values)) done.push(2);
  if (isCorporateAssessmentStepComplete(3, values)) done.push(3);
  return done;
}

export function getMaxReachableCorporateAssessmentStep(
  values: AssessmentFormSnapshot,
): 1 | 2 | 3 | 4 {
  if (!isCorporateAssessmentStepComplete(1, values)) return 1;
  if (!isCorporateAssessmentStepComplete(2, values)) return 2;
  if (!isCorporateAssessmentStepComplete(3, values)) return 3;
  return 4;
}

export function isCorporateStatusSectionReady(values: AssessmentFormSnapshot): boolean {
  if (!values.assesseeStatus.trim()) {
    return false;
  }
  if (values.assesseeStatus === 'Company' && values.companyTypeSelected === false) {
    return false;
  }
  return true;
}

export function isCorporateTaxableStageReady(values: AssessmentFormSnapshot): boolean {
  if (values.hasTaxableIncome === 'no') {
    return true;
  }
  if (values.hasTaxableIncome === 'yes') {
    return values.incomeHeads.length > 0 || values.incomeSourceFlags.length > 0;
  }
  return false;
}

export function validateAllAssessmentSteps(values: AssessmentFormSnapshot): {
  readonly valid: boolean;
  readonly firstInvalidStep: (1 | 2 | 3) | null;
  readonly errors: Record<string, string>;
} {
  for (const step of [1, 2, 3] as const) {
    const errors = validateAssessmentStep(step, values);
    if (Object.keys(errors).length > 0) {
      return { valid: false, firstInvalidStep: step, errors };
    }
  }
  return { valid: true, firstInvalidStep: null, errors: {} };
}

export function assessmentSnapshotFromDraft(draft: AssessmentDraft): AssessmentFormSnapshot {
  return {
    periodPreset: draft.periodPreset,
    incomeFromDate: draft.incomeFromDate,
    incomeToDate: draft.incomeToDate,
    assesseeStatus: draft.assesseeStatus,
    isPublicCompany: draft.isPublicCompany,
    businessLocation: draft.businessLocation,
    businessType: draft.businessType ?? '',
    hasTaxableIncome: draft.hasTaxableIncome,
    incomeHeads: draft.incomeHeads ?? [],
    incomeSourceFlags: draft.incomeSourceFlags ?? [],
    incomeSources: draft.incomeSources ?? '',
    isFullyTaxExempt: draft.isFullyTaxExempt,
    taxExemptDescription: draft.taxExemptDescription ?? '',
    hasCsrDonation: draft.hasCsrDonation,
    csrDonationDescription: draft.csrDonationDescription ?? '',
  };
}

export function isAssessmentReady(draft: AssessmentDraft | null): boolean {
  return !!draft?.completed && !!draft.businessType && draft.appliedBusinessType === draft.businessType
    && validateAllAssessmentSteps(assessmentSnapshotFromDraft(draft)).valid;
}

function sameStringList(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  const sortedA = [...a].sort();
  const sortedB = [...b].sort();
  return sortedA.every((item, idx) => item === sortedB[idx]);
}

export function isAssessmentDraftDirty(
  baseline: AssessmentFormSnapshot,
  current: AssessmentFormSnapshot,
): boolean {
  return (
    baseline.periodPreset !== current.periodPreset ||
    baseline.incomeFromDate !== current.incomeFromDate ||
    baseline.incomeToDate !== current.incomeToDate ||
    baseline.assesseeStatus !== current.assesseeStatus ||
    baseline.isPublicCompany !== current.isPublicCompany ||
    baseline.businessLocation !== current.businessLocation ||
    baseline.businessType !== current.businessType ||
    baseline.hasTaxableIncome !== current.hasTaxableIncome ||
    !sameStringList(baseline.incomeHeads, current.incomeHeads) ||
    !sameStringList(baseline.incomeSourceFlags, current.incomeSourceFlags) ||
    baseline.incomeSources !== current.incomeSources ||
    baseline.isFullyTaxExempt !== current.isFullyTaxExempt ||
    baseline.taxExemptDescription !== current.taxExemptDescription ||
    baseline.hasCsrDonation !== current.hasCsrDonation ||
    baseline.csrDonationDescription !== current.csrDonationDescription
  );
}

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export function formatReadableDate(iso: string | null | undefined): string {
  const trimmed = (iso || '').trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) {
    return trimmed;
  }
  const month = SHORT_MONTHS[Number(match[2]) - 1];
  return month ? `${match[3]} ${month} ${match[1]}` : trimmed;
}

export function getPeriodPresetLabel(preset: 'july-june' | 'jan-dec' | 'custom' | ''): string {
  switch (preset) {
    case 'july-june':
      return 'July–June';
    case 'jan-dec':
      return 'January–December';
    case 'custom':
      return 'Custom';
    default:
      return 'Not set';
  }
}

export function getTerminologyForBusinessType(
  businessType: BusinessCategory,
): IncomeStatementTerminology {
  switch (businessType) {
    case 'Trading':
      return {
        revenueLabel: 'Sales Revenue',
        costOfSalesLabel: 'Cost of Goods Sold',
      };
    case 'Service':
      return {
        revenueLabel: 'Service income',
        costOfSalesLabel: 'Cost of services',
      };
    case 'Bank And Finance':
      return {
        revenueLabel: 'Interest Income',
        costOfSalesLabel: 'Interest Expenses',
      };
    case 'Insurance':
      return {
        revenueLabel: 'Gross Premium Income',
        costOfSalesLabel: 'Claims and Benefits Incurred',
      };
    case 'Manufacturing And Trading':
    default:
      return {
        revenueLabel: 'Revenue',
        costOfSalesLabel: 'Cost of Goods Sold/ Cost of Service',
      };
  }
}

export interface AuditedAccountsDestination {
  readonly path: '/regular-return' | '/audited-accounts' | '/income-computation';
  readonly queryParams: Readonly<Record<string, string>>;
}

export function resolveAuditedAccountsDestination(
  assessmentReady: boolean,
  journeyPosition: string,
): AuditedAccountsDestination {
  if (!assessmentReady) {
    return {
      path: '/regular-return',
      queryParams: { start: 'assessment' },
    };
  }
  if (journeyPosition === 'computation' || journeyPosition === 'appendix-10') {
    return {
      path: '/income-computation',
      queryParams: { tab: journeyPosition, journey: '1' },
    };
  }
  return {
    path: '/audited-accounts',
    queryParams: {
      tab: journeyPosition === 'assessment' ? 'auditor-report' : journeyPosition,
    },
  };
}

