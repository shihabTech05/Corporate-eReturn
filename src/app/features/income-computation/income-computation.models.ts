import { StatementManageFieldOption } from '../audited-accounts/shared/statement-line.models';

export type ProfessionalDesignation =
  | ''
  | 'Chartered Accountant'
  | 'Registered Chartered Accountant'
  | 'Cost and Management Accountant'
  | 'Income Tax Lawyer';

export const PROFESSIONAL_DESIGNATIONS: readonly Exclude<
  ProfessionalDesignation,
  '' | 'Registered Chartered Accountant'
>[] = [
  'Chartered Accountant',
  'Cost and Management Accountant',
  'Income Tax Lawyer',
];

export interface ComputationProfessionalInfo {
  readonly name: string;
  readonly designation: ProfessionalDesignation;
  readonly memberNumber: string;
}

export interface ComputationLineItem {
  readonly id: string;
  readonly label: string;
  readonly amount: number;
  readonly defaultSign: '+' | '-';
  readonly hasSignToggle: boolean;
  readonly signLocked?: boolean;
  readonly locked?: boolean;
}

export type ComputationGroupId =
  | 'separate-income'
  | 'separate-expenses'
  | 'inadmissible-expenses'
  | 'admissible-expenses';

export interface ComputationGroup {
  readonly id: ComputationGroupId;
  readonly title: string;
  readonly subtotalLabel: string;
  readonly cumulativeLabel: string;
  readonly operation: 'add' | 'subtract';
  readonly rows: readonly ComputationLineItem[];
}

export interface IndividualComputationSourceLink {
  readonly tin: string;
  readonly assessmentYear: string;
  readonly origin: 'draft' | 'submitted';
  readonly originLabel: string;
  readonly draftId: string | null;
  readonly sourceFingerprint: string;
  readonly syncedTurnover: number;
  readonly syncedNetProfit: number;
  readonly syncedAtIso: string;
  readonly mode: 'synced' | 'manual-retained';
}

export interface IncomeComputationWorkspaceData {
  readonly businessId: string;
  readonly taxpayerName: string;
  readonly taxpayerTin: string;
  readonly professional: ComputationProfessionalInfo;
  readonly turnover: number;
  readonly netProfitBeforeTax: number;
  readonly netProfitSign: '+' | '-';
  readonly groups: readonly ComputationGroup[];
  readonly allowableEntertainment: number;
  readonly isDraft: boolean;
  readonly lastSavedAt: string | null;
  readonly individualSourceLink?: IndividualComputationSourceLink | null;
}

export interface ComputationTotalsSummary {
  readonly groupSubtotals: Readonly<Record<ComputationGroupId, number>>;
  readonly groupCumulatives: Readonly<Record<ComputationGroupId, number>>;
  readonly incomeBeforeEntertainment: number;
  readonly incomeFromBusiness: number;
}

export interface ProfessionalValidationResult {
  readonly isValid: boolean;
  readonly nameError: string | null;
  readonly designationError: string | null;
  readonly memberNumberError: string | null;
}

export interface ComputationManageFieldSavePayload {
  readonly groupId: ComputationGroupId;
  readonly options: readonly StatementManageFieldOption[];
}
