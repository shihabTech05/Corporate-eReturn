import { BalanceSheetReconciliation } from '../../core/utils/financial-rules';

export type BalanceSheetSectionKind = 'assets' | 'equity-liabilities';

export type BalanceSheetGroupId =
  | 'non-current-asset'
  | 'current-asset'
  | 'equity'
  | 'non-current-liabilities'
  | 'current-liabilities';

export type BalanceSheetViewMode = 'summary' | 'extended';

export type BreakdownKind = 'general' | 'ppe' | 'bank' | 'loan' | 'shares';

export type AmountSign = '+' | '-';

export interface GeneralBreakdownRow {
  readonly id: string;
  readonly particulars: string;
  readonly currentSign: AmountSign;
  readonly currentMagnitude: number;
  readonly priorSign: AmountSign;
  readonly priorMagnitude: number;
}

export interface BankLoanBreakdownRow {
  readonly id: string;
  readonly bankName: string;
  readonly customBankName: string;
  readonly branchName: string;
  readonly accountNumber: string;
  readonly currentSign: AmountSign;
  readonly currentMagnitude: number;
  readonly priorSign: AmountSign;
  readonly priorMagnitude: number;
}

export interface ShareCapitalAuthorizedInfo {
  readonly currentShares: number;
  readonly currentValue: number;
  readonly priorShares: number;
  readonly priorValue: number;
}

export interface ShareholderBreakdownRow {
  readonly id: string;
  readonly havingTin: boolean;
  readonly tin: string;
  readonly name: string;
  readonly currentShares: number;
  readonly currentValue: number;
  readonly priorShares: number;
  readonly priorValue: number;
}

export interface PpeBreakdownRow {
  readonly id: string;
  readonly propertyType: string;
  readonly customPropertyType: string;
  readonly description: string;
  readonly value: number;
  readonly openingWdv: number;
  readonly addition: number;
  readonly accumulatedDepreciation: number;
  readonly disposal: number;
  readonly depreciationRate: number;
}

export interface PpeComputedRow {
  readonly id: string;
  readonly total: number;
  readonly depreciationCharged: number;
  readonly closingWdv: number;
  readonly exceedsOpeningWdv: boolean;
}

export interface PpeScheduleTotals {
  readonly value: number;
  readonly openingWdv: number;
  readonly addition: number;
  readonly accumulatedDepreciation: number;
  readonly disposal: number;
  readonly total: number;
  readonly depreciationCharged: number;
  readonly closingWdv: number;
  readonly hasAccumulatedAboveWdv: boolean;
}

export interface BalanceSheetAccountRow {
  readonly id: string;
  readonly label: string;
  readonly noteNumber: string;
  readonly noteName: string;
  readonly noteDescription: string;
  readonly currentAmount: number;
  readonly priorAmount: number;
  readonly breakdownKind: BreakdownKind;
  /**
   * When true and breakdown rows exist (and not partial source),
   * parent values are computed automatically from child rows and remain read-only.
   */
  readonly calculationEnabled: boolean;
  /**
   * True when supplied screenshot rows are a truncated subset (e.g. Note 90),
   * so reported totals are preserved until the user explicitly switches to full auto-calculation.
   */
  readonly isPartialSourceBreakdown?: boolean;
  readonly locked?: boolean;
  readonly generalRows: readonly GeneralBreakdownRow[];
  readonly ppeRows: readonly PpeBreakdownRow[];
  readonly bankLoanRows?: readonly BankLoanBreakdownRow[];
  readonly shareCapitalAuthorized?: ShareCapitalAuthorizedInfo;
  readonly shareholderRows?: readonly ShareholderBreakdownRow[];
}

export interface BalanceSheetGroup {
  readonly id: BalanceSheetGroupId;
  readonly section: BalanceSheetSectionKind;
  readonly title: string;
  readonly totalLabel: string;
  /**
   * When a group has no itemized rows (e.g., collapsed screenshot sections whose detail
   * lines were not exposed), these aggregate totals hold the reported section figures.
   */
  readonly aggregateCurrent: number;
  readonly aggregatePrior: number;
  readonly usesAggregateSummary: boolean;
  readonly rows: readonly BalanceSheetAccountRow[];
}

export interface BalanceSheetWorkspaceData {
  readonly businessId: string;
  readonly currentPeriodLabel: string;
  readonly priorPeriodLabel: string;
  readonly groups: readonly BalanceSheetGroup[];
  readonly isDraft: boolean;
  readonly lastSavedAt: string | null;
}

export interface BalanceSheetTotalsSummary {
  readonly groupTotals: Readonly<Record<BalanceSheetGroupId, { current: number; prior: number }>>;
  readonly totalAssetsCurrent: number;
  readonly totalAssetsPrior: number;
  readonly totalEquityCurrent: number;
  readonly totalEquityPrior: number;
  readonly totalLiabilitiesCurrent: number;
  readonly totalLiabilitiesPrior: number;
  readonly totalEquityAndLiabilitiesCurrent: number;
  readonly totalEquityAndLiabilitiesPrior: number;
  readonly currentReconciliation: BalanceSheetReconciliation;
  readonly priorReconciliation: BalanceSheetReconciliation;
}

export interface ManageFieldOption {
  readonly id: string;
  readonly label: string;
  readonly checked: boolean;
  readonly locked: boolean;
  readonly noteNumber: string;
  readonly hasValues: boolean;
  readonly isExistingRow: boolean;
  readonly breakdownKind: BreakdownKind;
}

export interface NotesBreakdownSavePayload {
  readonly groupId: BalanceSheetGroupId;
  readonly rowId: string;
  readonly noteNumber: string;
  readonly noteName: string;
  readonly noteDescription: string;
  readonly calculationEnabled: boolean;
  readonly isPartialSourceBreakdown: boolean;
  readonly generalRows: readonly GeneralBreakdownRow[];
  readonly ppeRows: readonly PpeBreakdownRow[];
  readonly bankLoanRows?: readonly BankLoanBreakdownRow[];
  readonly shareCapitalAuthorized?: ShareCapitalAuthorizedInfo;
  readonly shareholderRows?: readonly ShareholderBreakdownRow[];
  readonly computedCurrentAmount: number | null;
  readonly computedPriorAmount: number | null;
  readonly stayOpen: boolean;
}
