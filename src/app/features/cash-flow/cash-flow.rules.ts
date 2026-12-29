import { NoteAssignment } from '../../core/utils/financial-rules';
import {
  StatementAccountRow,
  StatementManageFieldOption,
} from '../audited-accounts/shared/statement-line.models';
import { calculateGeneralBreakdownTotals } from '../balance-sheet/balance-sheet.rules';
import type { NotePeriodTotalsMap } from '../notes/notes.rules';
import { CashFlowGroup, CashFlowGroupId, CashFlowTotalsSummary } from './cash-flow.models';

export function isCashFlowRowComputed(row: StatementAccountRow): boolean {
  return row.calculationEnabled && row.generalRows.length > 0;
}

export function getEffectiveCashFlowRowAmounts(
  row: StatementAccountRow,
  nestedChildTotals?: NotePeriodTotalsMap,
): { current: number; prior: number } {
  const nested = nestedChildTotals?.get(row.id);
  if (nested) {
    return { current: nested.current, prior: nested.prior };
  }
  if (!isCashFlowRowComputed(row)) {
    return {
      current: row.currentAmount,
      prior: row.priorAmount,
    };
  }
  return calculateGeneralBreakdownTotals(row.generalRows);
}

export function calculateCashFlowGroupTotal(
  group: CashFlowGroup,
  nestedChildTotals?: NotePeriodTotalsMap,
): { current: number; prior: number } {
  if (group.usesAggregateSummary && group.rows.length === 0) {
    return {
      current: group.aggregateCurrent,
      prior: group.aggregatePrior,
    };
  }

  let current = 0;
  let prior = 0;
  for (const row of group.rows) {
    const amounts = getEffectiveCashFlowRowAmounts(row, nestedChildTotals);
    current += amounts.current;
    prior += amounts.prior;
  }

  return {
    current: Object.is(current, -0) ? 0 : current,
    prior: Object.is(prior, -0) ? 0 : prior,
  };
}

/**
 * Computes Cash Flow totals:
 * - A (Operating), B (Investing), C (Financing)
 * - D = A + B + C (Net increase/(decrease) in cash)
 * - E (Opening cash), F (Exchange rate effect)
 * - G = D + E + F (Closing cash and cash equivalents)
 */
export function calculateCashFlowTotals(
  groups: readonly CashFlowGroup[],
  nestedChildTotals?: NotePeriodTotalsMap,
): CashFlowTotalsSummary {
  const groupTotals: Record<CashFlowGroupId, { current: number; prior: number }> = {
    operating: { current: 0, prior: 0 },
    investing: { current: 0, prior: 0 },
    financing: { current: 0, prior: 0 },
    'opening-cash': { current: 0, prior: 0 },
    'exchange-effect': { current: 0, prior: 0 },
  };

  for (const group of groups) {
    groupTotals[group.id] = calculateCashFlowGroupTotal(group, nestedChildTotals);
  }

  const dCur =
    groupTotals.operating.current + groupTotals.investing.current + groupTotals.financing.current;
  const dPri =
    groupTotals.operating.prior + groupTotals.investing.prior + groupTotals.financing.prior;

  const gCur =
    dCur + groupTotals['opening-cash'].current + groupTotals['exchange-effect'].current;
  const gPri =
    dPri + groupTotals['opening-cash'].prior + groupTotals['exchange-effect'].prior;

  return {
    groupTotals,
    netIncreaseD: {
      current: Object.is(dCur, -0) ? 0 : dCur,
      prior: Object.is(dPri, -0) ? 0 : dPri,
    },
    closingCashG: {
      current: Object.is(gCur, -0) ? 0 : gCur,
      prior: Object.is(gPri, -0) ? 0 : gPri,
    },
  };
}

export function collectCashFlowNoteAssignments(
  groups: readonly CashFlowGroup[],
): readonly NoteAssignment[] {
  const assignments: NoteAssignment[] = [];
  for (const group of groups) {
    for (const row of group.rows) {
      const trimmed = row.noteNumber.trim();
      if (trimmed) {
        assignments.push({
          locationId: row.id,
          locationLabel: `${row.label} (Cash Flow · ${group.title})`,
          noteNumber: trimmed,
        });
      }
    }
  }
  return assignments;
}

export function buildCashFlowManageFieldOptions(
  group: CashFlowGroup,
  catalog: readonly string[],
): StatementManageFieldOption[] {
  const options: StatementManageFieldOption[] = [];
  const seenLower = new Set<string>();

  for (const row of group.rows) {
    const key = row.label.trim().toLowerCase();
    seenLower.add(key);
    options.push({
      id: row.id,
      label: row.label,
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
    const isOutflow =
      key.includes('paid') ||
      key.includes('payment') ||
      key.includes('repayment') ||
      key.includes('acquisition');

    options.push({
      id: `cat-${group.id}-${key.replace(/[^a-z0-9]+/g, '-')}`,
      label: catalogLabel,
      checked: false,
      locked: false,
      noteNumber: '',
      hasValues: false,
      isExistingRow: false,
      defaultSign: isOutflow ? '-' : '+',
    });
  }

  return options;
}
