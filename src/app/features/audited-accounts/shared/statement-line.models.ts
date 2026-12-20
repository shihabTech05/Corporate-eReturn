import { AmountSign, GeneralBreakdownRow } from '../../balance-sheet/balance-sheet.models';

export interface StatementAccountRow {
  readonly id: string;
  readonly label: string;
  readonly noteNumber: string;
  readonly noteName: string;
  readonly noteDescription: string;
  /** Default display sign when amount is 0 (e.g. '-' for expense lines like Selling & Distribution) */
  readonly defaultSign: AmountSign;
  readonly currentAmount: number;
  readonly priorAmount: number;
  readonly calculationEnabled: boolean;
  readonly locked?: boolean;
  readonly generalRows: readonly GeneralBreakdownRow[];
}

export interface StatementManageFieldOption {
  readonly id: string;
  readonly label: string;
  readonly checked: boolean;
  readonly locked: boolean;
  readonly noteNumber: string;
  readonly hasValues: boolean;
  readonly isExistingRow: boolean;
  readonly defaultSign: AmountSign;
}

export interface StatementBreakdownSavePayload {
  readonly groupId: string;
  readonly rowId: string;
  readonly noteNumber: string;
  readonly noteName: string;
  readonly noteDescription: string;
  readonly calculationEnabled: boolean;
  readonly generalRows: readonly GeneralBreakdownRow[];
  readonly computedCurrentAmount: number | null;
  readonly computedPriorAmount: number | null;
  readonly stayOpen: boolean;
}
