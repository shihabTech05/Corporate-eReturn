import {
  BankLoanBreakdownRow,
  BreakdownKind,
  GeneralBreakdownRow,
  PpeBreakdownRow,
  ShareCapitalAuthorizedInfo,
  ShareholderBreakdownRow,
} from '../balance-sheet/balance-sheet.models';

export type NoteSourceKind =
  | 'standalone'
  | 'balance-sheet'
  | 'income-statement'
  | 'cash-flow';

export interface StandaloneNoteItem {
  readonly id: string;
  readonly noteNumber: string;
  readonly title: string;
  readonly parentId: string | null;
  readonly description: string;
  readonly currentAmount: number;
  readonly priorAmount: number;
  readonly generalRows: readonly GeneralBreakdownRow[];
}

export interface NotesWorkspaceData {
  readonly businessId: string;
  readonly currentPeriodLabel: string;
  readonly priorPeriodLabel: string;
  readonly notes: readonly StandaloneNoteItem[];
  readonly lastSavedAt: string | null;
}

export interface UnifiedNoteNode {
  readonly id: string;
  readonly noteNumber: string;
  readonly title: string;
  readonly parentId: string | null;
  readonly source: NoteSourceKind;
  readonly sourceLabel: string;
  readonly sourceGroupId: string | null;
  readonly sourceGroupTitle: string | null;
  readonly description: string;
  readonly currentAmount: number;
  readonly priorAmount: number;
  readonly breakdownKind: BreakdownKind;
  readonly generalRows: readonly GeneralBreakdownRow[];
  readonly ppeRows: readonly PpeBreakdownRow[];
  readonly bankLoanRows?: readonly BankLoanBreakdownRow[];
  readonly shareCapitalAuthorized?: ShareCapitalAuthorizedInfo;
  readonly shareholderRows?: readonly ShareholderBreakdownRow[];
  readonly children: readonly UnifiedNoteNode[];
}

export interface NoteEditorPayload {
  readonly mode: 'create' | 'edit';
  readonly id: string | null;
  readonly source: NoteSourceKind;
  readonly noteNumber: string;
  readonly title: string;
  readonly parentId: string | null;
  readonly description: string;
  readonly currentAmount: number;
  readonly priorAmount: number;
  readonly generalRows: readonly GeneralBreakdownRow[];
}
