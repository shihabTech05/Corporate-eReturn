import { StatementAccountRow } from '../audited-accounts/shared/statement-line.models';

export type CashFlowGroupId =
  | 'operating'
  | 'investing'
  | 'financing'
  | 'opening-cash'
  | 'exchange-effect';

export interface CashFlowGroup {
  readonly id: CashFlowGroupId;
  readonly code: 'A' | 'B' | 'C' | 'E' | 'F';
  readonly title: string;
  readonly totalLabel: string;
  readonly aggregateCurrent: number;
  readonly aggregatePrior: number;
  readonly usesAggregateSummary: boolean;
  readonly rows: readonly StatementAccountRow[];
}

export interface CashFlowWorkspaceData {
  readonly businessId: string;
  readonly currentPeriodLabel: string;
  readonly priorPeriodLabel: string;
  readonly groups: readonly CashFlowGroup[];
  readonly isDraft: boolean;
  readonly lastSavedAt: string | null;
}

export interface CashFlowTotalsSummary {
  readonly groupTotals: Readonly<Record<CashFlowGroupId, { current: number; prior: number }>>;
  readonly netIncreaseD: { current: number; prior: number };
  readonly closingCashG: { current: number; prior: number };
}
