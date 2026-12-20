import { StatementAccountRow } from '../audited-accounts/shared/statement-line.models';

export type IncomeStatementBlockId =
  | 'revenue-cogs'
  | 'operating'
  | 'financial'
  | 'wppf'
  | 'tax';

export interface IncomeStatementTerminology {
  readonly revenueLabel: string;
  readonly costOfSalesLabel: string;
}

export interface IncomeStatementBlock {
  readonly id: IncomeStatementBlockId;
  readonly title: string;
  readonly subtotalLabel: string;
  readonly rows: readonly StatementAccountRow[];
}

export interface IncomeStatementWorkspaceData {
  readonly businessId: string;
  readonly currentPeriodLabel: string;
  readonly priorPeriodLabel: string;
  readonly terminology: IncomeStatementTerminology;
  readonly blocks: readonly IncomeStatementBlock[];
  readonly isDraft: boolean;
  readonly lastSavedAt: string | null;
}

export interface IncomeStatementTotalsSummary {
  readonly blockDeltas: Readonly<Record<IncomeStatementBlockId, { current: number; prior: number }>>;
  readonly cumulativeTotals: Readonly<Record<IncomeStatementBlockId, { current: number; prior: number }>>;
  readonly grossProfit: { current: number; prior: number };
  readonly operatingProfit: { current: number; prior: number };
  readonly profitBeforeWppf: { current: number; prior: number };
  readonly profitBeforeTax: { current: number; prior: number };
  readonly profitAfterTax: { current: number; prior: number };
}
