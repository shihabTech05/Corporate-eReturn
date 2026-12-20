import { StatementManageFieldOption } from '../audited-accounts/shared/statement-line.models';
import {
  EquityColumn,
  EquityMovementRow,
  EquityTotalsSummary,
  ManageColumnOption,
} from './changes-in-equity.models';

/**
 * Calculates row totals, column totals, current grand total, and prior year grand total
 * across all active equity columns.
 */
export function calculateEquityTotals(
  columns: readonly EquityColumn[],
  rows: readonly EquityMovementRow[],
  priorYearValues: Readonly<Record<string, number>>,
): EquityTotalsSummary {
  const rowTotals: Record<string, number> = {};
  const columnTotals: Record<string, number> = {};

  for (const col of columns) {
    columnTotals[col.id] = 0;
  }

  let currentGrandTotal = 0;

  for (const row of rows) {
    let rowSum = 0;
    for (const col of columns) {
      const val = Number.isFinite(row.values[col.id]) ? row.values[col.id] : 0;
      rowSum += val;
      columnTotals[col.id] += val;
    }
    rowSum = Object.is(rowSum, -0) ? 0 : rowSum;
    rowTotals[row.id] = rowSum;
    currentGrandTotal += rowSum;
  }

  let priorGrandTotal = 0;
  for (const col of columns) {
    columnTotals[col.id] = Object.is(columnTotals[col.id], -0) ? 0 : columnTotals[col.id];
    const priorVal = Number.isFinite(priorYearValues[col.id]) ? priorYearValues[col.id] : 0;
    priorGrandTotal += priorVal;
  }

  return {
    rowTotals,
    columnTotals,
    currentGrandTotal: Object.is(currentGrandTotal, -0) ? 0 : currentGrandTotal,
    priorGrandTotal: Object.is(priorGrandTotal, -0) ? 0 : priorGrandTotal,
  };
}

/**
 * Checks whether a column has any non-zero value in current rows or prior year summary.
 */
export function columnHasNonZeroValues(
  colId: string,
  rows: readonly EquityMovementRow[],
  priorYearValues: Readonly<Record<string, number>>,
): boolean {
  if ((priorYearValues[colId] ?? 0) !== 0) {
    return true;
  }
  return rows.some((row) => (row.values[colId] ?? 0) !== 0);
}

/**
 * Builds the checklist for the Manage Columns modal combining catalog entries and active columns.
 */
export function buildManageColumnOptions(
  activeColumns: readonly EquityColumn[],
  catalog: readonly EquityColumn[],
  rows: readonly EquityMovementRow[],
  priorYearValues: Readonly<Record<string, number>>,
): ManageColumnOption[] {
  const activeById = new Map(activeColumns.map((c) => [c.id, c]));
  const seenIds = new Set<string>();
  const options: ManageColumnOption[] = [];

  // Preserve screenshot catalog order first so Manage Columns matches "7. Changes in Equity - Manage Column.png"
  for (const cat of catalog) {
    const existing = activeById.get(cat.id);
    seenIds.add(cat.id);
    options.push({
      id: cat.id,
      label: existing?.label ?? cat.label,
      description: existing?.description ?? cat.description,
      checked: !!existing,
      locked: !!existing?.locked,
      hasValues: existing ? columnHasNonZeroValues(cat.id, rows, priorYearValues) : false,
      isExistingColumn: !!existing,
    });
  }

  // Append active columns not in the catalog (e.g. locked Share Capital / Share Premium / custom columns)
  for (const active of activeColumns) {
    if (seenIds.has(active.id)) {
      continue;
    }
    seenIds.add(active.id);
    options.push({
      id: active.id,
      label: active.label,
      description: active.description,
      checked: true,
      locked: !!active.locked,
      hasValues: columnHasNonZeroValues(active.id, rows, priorYearValues),
      isExistingColumn: true,
    });
  }

  return options;
}

export function findPopulatedRemovedColumns(
  options: readonly ManageColumnOption[],
): readonly ManageColumnOption[] {
  return options.filter((opt) => opt.isExistingColumn && !opt.checked && opt.hasValues);
}

export function buildEquityManageRowOptions(
  rows: readonly EquityMovementRow[],
  catalog: readonly string[],
): StatementManageFieldOption[] {
  const options: StatementManageFieldOption[] = [];
  const seenLower = new Set<string>();

  for (const row of rows) {
    const key = row.label.trim().toLowerCase();
    seenLower.add(key);
    const hasValues = Object.values(row.values).some((v) => v !== 0);
    options.push({
      id: row.id,
      label: row.label,
      checked: true,
      locked: !!row.locked,
      noteNumber: '',
      hasValues,
      isExistingRow: true,
      defaultSign: '+',
    });
  }

  for (const label of catalog) {
    const key = label.trim().toLowerCase();
    if (seenLower.has(key)) {
      continue;
    }
    seenLower.add(key);
    options.push({
      id: `cat-eq-${key.replace(/[^a-z0-9]+/g, '-')}`,
      label,
      checked: false,
      locked: false,
      noteNumber: '',
      hasValues: false,
      isExistingRow: false,
      defaultSign: '+',
    });
  }

  return options;
}
