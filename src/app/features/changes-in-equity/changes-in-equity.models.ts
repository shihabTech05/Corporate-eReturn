export interface EquityColumn {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly locked?: boolean;
}

export interface EquityMovementRow {
  readonly id: string;
  readonly label: string;
  readonly locked?: boolean;
  /** Signed amounts keyed by EquityColumn.id */
  readonly values: Readonly<Record<string, number>>;
}

export interface ChangesInEquityWorkspaceData {
  readonly businessId: string;
  readonly currentPeriodLabel: string;
  readonly priorPeriodLabel: string;
  readonly columns: readonly EquityColumn[];
  readonly rows: readonly EquityMovementRow[];
  /** Prior-year closing summary values keyed by EquityColumn.id */
  readonly priorYearValues: Readonly<Record<string, number>>;
  readonly isDraft: boolean;
  readonly lastSavedAt: string | null;
}

export interface EquityTotalsSummary {
  readonly rowTotals: Readonly<Record<string, number>>;
  readonly columnTotals: Readonly<Record<string, number>>;
  readonly currentGrandTotal: number;
  readonly priorGrandTotal: number;
}

export interface ManageColumnOption {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly checked: boolean;
  readonly locked: boolean;
  readonly hasValues: boolean;
  readonly isExistingColumn: boolean;
}
