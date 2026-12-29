import { NoteAssignment } from '../../core/utils/financial-rules';
import {
  StatementAccountRow,
  StatementManageFieldOption,
} from '../audited-accounts/shared/statement-line.models';
import { calculateGeneralBreakdownTotals } from '../balance-sheet/balance-sheet.rules';
import type { NotePeriodTotalsMap } from '../notes/notes.rules';
import {
  IncomeStatementBlock,
  IncomeStatementBlockId,
  IncomeStatementTerminology,
  IncomeStatementTotalsSummary,
} from './income-statement.models';

const BLOCK_ORDER: readonly IncomeStatementBlockId[] = [
  'revenue-cogs',
  'operating',
  'financial',
  'wppf',
  'tax',
];

export function isIncomeRowComputedFromChildren(row: StatementAccountRow): boolean {
  return row.calculationEnabled && row.generalRows.length > 0;
}

export function getEffectiveIncomeRowAmounts(
  row: StatementAccountRow,
  nestedChildTotals?: NotePeriodTotalsMap,
): { current: number; prior: number } {
  const nested = nestedChildTotals?.get(row.id);
  if (nested) {
    return { current: nested.current, prior: nested.prior };
  }
  if (!isIncomeRowComputedFromChildren(row)) {
    return {
      current: row.currentAmount,
      prior: row.priorAmount,
    };
  }
  return calculateGeneralBreakdownTotals(row.generalRows);
}

/**
 * Locates the Revenue row across Income Statement blocks by stable ID
 * (`is-revenue` or `is-rev-*`), avoiding brittle positional lookups.
 */
export function findRevenueRow(
  blocks: readonly IncomeStatementBlock[],
): StatementAccountRow | null {
  for (const block of blocks) {
    for (const row of block.rows) {
      if (row.id === 'is-revenue' || row.id.startsWith('is-rev-')) {
        return row;
      }
    }
  }
  const revBlock = blocks.find((b) => b.id === 'revenue-cogs');
  return revBlock?.rows[0] ?? null;
}

/**
 * Computes the effective current-period turnover from Income Statement blocks,
 * honoring calculated breakdown children when enabled on the Revenue row.
 */
export function resolveLiveTurnover(
  blocks: readonly IncomeStatementBlock[],
  nestedChildTotals?: NotePeriodTotalsMap,
): number {
  const revRow = findRevenueRow(blocks);
  if (!revRow) {
    return 0;
  }
  return getEffectiveIncomeRowAmounts(revRow, nestedChildTotals).current;
}

/**
 * Computes block deltas and cumulative Income Statement subtotals:
 * 1. Gross Profit = sum(revenue-cogs)
 * 2. Operating Profit = Gross Profit + sum(operating)
 * 3. Profit Before Contribution To Wppf = Operating Profit + sum(financial)
 * 4. Profit Before Tax = Profit Before WPPF + sum(wppf)
 * 5. Profit After Tax = Profit Before Tax + sum(tax)
 */
export function calculateIncomeStatementTotals(
  blocks: readonly IncomeStatementBlock[],
  nestedChildTotals?: NotePeriodTotalsMap,
): IncomeStatementTotalsSummary {
  const byId = new Map(blocks.map((b) => [b.id, b]));
  const blockDeltas: Record<IncomeStatementBlockId, { current: number; prior: number }> = {
    'revenue-cogs': { current: 0, prior: 0 },
    operating: { current: 0, prior: 0 },
    financial: { current: 0, prior: 0 },
    wppf: { current: 0, prior: 0 },
    tax: { current: 0, prior: 0 },
  };
  const cumulativeTotals: Record<IncomeStatementBlockId, { current: number; prior: number }> = {
    'revenue-cogs': { current: 0, prior: 0 },
    operating: { current: 0, prior: 0 },
    financial: { current: 0, prior: 0 },
    wppf: { current: 0, prior: 0 },
    tax: { current: 0, prior: 0 },
  };

  let runningCurrent = 0;
  let runningPrior = 0;

  for (const id of BLOCK_ORDER) {
    const block = byId.get(id);
    let deltaCur = 0;
    let deltaPri = 0;

    if (block) {
      for (const row of block.rows) {
        const amounts = getEffectiveIncomeRowAmounts(row, nestedChildTotals);
        deltaCur += amounts.current;
        deltaPri += amounts.prior;
      }
    }

    deltaCur = Object.is(deltaCur, -0) ? 0 : deltaCur;
    deltaPri = Object.is(deltaPri, -0) ? 0 : deltaPri;

    runningCurrent += deltaCur;
    runningPrior += deltaPri;

    runningCurrent = Object.is(runningCurrent, -0) ? 0 : runningCurrent;
    runningPrior = Object.is(runningPrior, -0) ? 0 : runningPrior;

    blockDeltas[id] = { current: deltaCur, prior: deltaPri };
    cumulativeTotals[id] = { current: runningCurrent, prior: runningPrior };
  }

  return {
    blockDeltas,
    cumulativeTotals,
    grossProfit: cumulativeTotals['revenue-cogs'],
    operatingProfit: cumulativeTotals['operating'],
    profitBeforeWppf: cumulativeTotals['financial'],
    profitBeforeTax: cumulativeTotals['wppf'],
    profitAfterTax: cumulativeTotals['tax'],
  };
}

/**
 * Resolves displayed label for Revenue / Cost of Sales rows based on company-specific terminology
 * (Edge Case 3 — manual user configuration).
 */
export function resolveIncomeRowDisplayLabel(
  row: StatementAccountRow,
  terminology: IncomeStatementTerminology,
): string {
  if (row.id === 'is-revenue' || row.id.startsWith('is-rev-')) {
    return terminology.revenueLabel.trim() || row.label;
  }
  if (row.id === 'is-cogs' || row.id.startsWith('is-cogs-')) {
    return terminology.costOfSalesLabel.trim() || row.label;
  }
  return row.label;
}

export function validateTerminology(
  terminology: IncomeStatementTerminology,
): { isValid: boolean; revenueError: string | null; costOfSalesError: string | null } {
  const revenueError =
    terminology.revenueLabel.trim().length === 0 ? 'Revenue terminology label is required.' : null;
  const costOfSalesError =
    terminology.costOfSalesLabel.trim().length === 0
      ? 'Cost of Goods Sold terminology label is required.'
      : null;

  return {
    isValid: !revenueError && !costOfSalesError,
    revenueError,
    costOfSalesError,
  };
}

export function collectIncomeStatementNoteAssignments(
  blocks: readonly IncomeStatementBlock[],
  terminology: IncomeStatementTerminology,
): readonly NoteAssignment[] {
  const assignments: NoteAssignment[] = [];
  for (const block of blocks) {
    for (const row of block.rows) {
      const trimmed = row.noteNumber.trim();
      if (trimmed) {
        const displayLabel = resolveIncomeRowDisplayLabel(row, terminology);
        assignments.push({
          locationId: row.id,
          locationLabel: `${displayLabel} (Income Statement · ${block.title})`,
          noteNumber: trimmed,
        });
      }
    }
  }
  return assignments;
}

export function buildIncomeManageFieldOptions(
  block: IncomeStatementBlock,
  catalog: readonly string[],
  terminology: IncomeStatementTerminology,
): StatementManageFieldOption[] {
  const options: StatementManageFieldOption[] = [];
  const seenLower = new Set<string>();

  for (const row of block.rows) {
    const label = resolveIncomeRowDisplayLabel(row, terminology);
    const key = label.trim().toLowerCase();
    seenLower.add(key);
    seenLower.add(row.label.trim().toLowerCase());
    options.push({
      id: row.id,
      label,
      checked: true,
      locked: !!row.locked,
      noteNumber: row.noteNumber,
      hasValues: row.currentAmount !== 0 || row.priorAmount !== 0 || row.noteNumber.trim() !== '',
      isExistingRow: true,
      defaultSign: row.defaultSign,
    });
  }

  for (const catalogLabel of catalog) {
    const key = catalogLabel.trim().toLowerCase();
    if (seenLower.has(key)) {
      continue;
    }
    seenLower.add(key);
    const isExpense =
      key.includes('cost') ||
      key.includes('expense') ||
      key.includes('tax') ||
      key.includes('wppf') ||
      key.includes('overhead') ||
      key.includes('impairment') ||
      key.includes('depreciation');

    options.push({
      id: `cat-${block.id}-${key.replace(/[^a-z0-9]+/g, '-')}`,
      label: catalogLabel,
      checked: false,
      locked: false,
      noteNumber: '',
      hasValues: false,
      isExistingRow: false,
      defaultSign: isExpense ? '-' : '+',
    });
  }

  return options;
}
