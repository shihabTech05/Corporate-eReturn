export type BusinessCategory =
  | 'Trading'
  | 'Service'
  | 'Bank And Finance'
  | 'Manufacturing And Trading'
  | 'Insurance';

export const BUSINESS_CATEGORIES: readonly BusinessCategory[] = [
  'Trading',
  'Service',
  'Bank And Finance',
  'Manufacturing And Trading',
  'Insurance',
];

export type StatementBasis = 'consolidated' | 'separate';

export interface BusinessRecord {
  readonly id: string;
  readonly name: string;
  readonly categories: readonly BusinessCategory[];
  readonly financialYearEnd: string;
  readonly statementBasis: StatementBasis;
  readonly hasSuppliedFinancialDataset: boolean;
  readonly updatedAtLabel: string;
}

export interface BusinessFormInput {
  readonly name: string;
  readonly categories: readonly BusinessCategory[];
  readonly financialYearEnd: string;
  readonly statementBasis: StatementBasis;
}

export interface BusinessValidationErrors {
  readonly name: string | null;
  readonly categories: string | null;
  readonly financialYearEnd: string | null;
}

export interface BusinessValidationResult {
  readonly isValid: boolean;
  readonly errors: BusinessValidationErrors;
}
