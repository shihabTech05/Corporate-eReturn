import { formatBdCurrency } from '../../core/utils/financial-rules';
import { StatementManageFieldOption } from '../audited-accounts/shared/statement-line.models';
import {
  ComputationGroup,
  ComputationGroupId,
  ComputationTotalsSummary,
  IncomeComputationWorkspaceData,
  ProfessionalValidationResult,
} from './income-computation.models';

const GROUP_SEQUENCE: readonly ComputationGroupId[] = [
  'separate-income',
  'separate-expenses',
  'inadmissible-expenses',
  'admissible-expenses',
];

function normalizeZero(value: number): number {
  return Object.is(value, -0) ? 0 : value;
}

export function isLockedNegativeComputationLine(line: {
  readonly id?: string;
  readonly label?: string;
  readonly signLocked?: boolean;
}): boolean {
  if (line.signLocked) {
    return true;
  }
  if (line.id === 'ic-dep-assets') {
    return true;
  }
  return (line.label ?? '').trim().toLowerCase() === 'depreciation of assets';
}

/**
 * Pure computation rule matching V13 prototype `calcIncome()` and supplied screenshot:
 * 1. Start with Net Profit Before Tax
 * 2. Subtract sum(Income For Separate Consideration) -> Calculated Income
 * 3. Add sum(Expenses For Separate Consideration) -> Calculated Income
 * 4. Add sum(In-Admissible Expenses) -> Calculated Income
 * 5. Subtract sum(Admissible Expenses) -> Income From Business Before Entertainment
 * 6. Subtract Allowable Entertainment Expenses -> Income From Business
 */
export function calculateIncomeComputationTotals(
  data: Pick<
    IncomeComputationWorkspaceData,
    'netProfitBeforeTax' | 'groups' | 'allowableEntertainment'
  >,
): ComputationTotalsSummary {
  const byId = new Map(data.groups.map((g) => [g.id, g]));
  const groupSubtotals: Record<ComputationGroupId, number> = {
    'separate-income': 0,
    'separate-expenses': 0,
    'inadmissible-expenses': 0,
    'admissible-expenses': 0,
  };
  const groupCumulatives: Record<ComputationGroupId, number> = {
    'separate-income': 0,
    'separate-expenses': 0,
    'inadmissible-expenses': 0,
    'admissible-expenses': 0,
  };

  let running = normalizeZero(data.netProfitBeforeTax);

  for (const id of GROUP_SEQUENCE) {
    const group = byId.get(id);
    const subtotal = normalizeZero(
      (group?.rows ?? []).reduce((sum, row) => sum + (Number.isFinite(row.amount) ? row.amount : 0), 0),
    );
    groupSubtotals[id] = subtotal;
    running = normalizeZero(group?.operation === 'subtract' ? running - subtotal : running + subtotal);
    groupCumulatives[id] = running;
  }

  const incomeBeforeEntertainment = groupCumulatives['admissible-expenses'];
  const entertainment = Number.isFinite(data.allowableEntertainment) ? data.allowableEntertainment : 0;
  const incomeFromBusiness = normalizeZero(incomeBeforeEntertainment - entertainment);

  return {
    groupSubtotals,
    groupCumulatives,
    incomeBeforeEntertainment,
    incomeFromBusiness,
  };
}

export function validateProfessionalInfo(
  info: IncomeComputationWorkspaceData['professional'],
): ProfessionalValidationResult {
  const nameError =
    info.name.trim().length === 0
      ? 'Name of Registered CA / CMA / Income Tax Lawyer is required.'
      : null;
  const designationError = !info.designation ? 'Designation is required.' : null;
  const memberNumberError =
    info.memberNumber.trim().length === 0 ? 'Member / Registration No. is required.' : null;

  return {
    isValid: !nameError && !designationError && !memberNumberError,
    nameError,
    designationError,
    memberNumberError,
  };
}

export interface EntertainmentValidationResult {
  readonly isValid: boolean;
  readonly error: string | null;
  readonly warning: string | null;
  readonly fourPercentCap: number;
}

export function getReportedEntertainmentExpense(
  data: Pick<IncomeComputationWorkspaceData, 'groups'> | null | undefined,
): number {
  if (!data) {
    return 0;
  }
  const sepExpGroup = data.groups.find((g) => g.id === 'separate-expenses');
  const entRow = sepExpGroup?.rows.find(
    (r) =>
      r.id === 'ic-ent-exp' ||
      r.label.trim().toLowerCase() === 'entertainment expenses',
  );
  if (!entRow || !Number.isFinite(entRow.amount)) {
    return 0;
  }
  return Math.max(0, entRow.amount);
}

/**
 * Validates Allowable Entertainment Expenses against negative inputs (blocking)
 * and the observed staging guideline cap (non-blocking warning pending AY 2026–27 confirmation):
 * - Cannot be negative.
 * - Observed guideline ceiling: min(4% of positive Income Before Entertainment, reported Entertainment Expenses).
 */
export function validateAllowableEntertainment(
  amount: number,
  incomeBeforeEntertainment: number,
  entertainmentExpenseAmount?: number,
): EntertainmentValidationResult {
  if (!Number.isFinite(amount) || amount < 0) {
    return {
      isValid: false,
      error: 'Allowable entertainment expense must be 0 or greater.',
      warning: null,
      fourPercentCap: 0,
    };
  }

  const positiveBase = incomeBeforeEntertainment > 0 ? incomeBeforeEntertainment : 0;
  const fourPercentCap = Math.round(positiveBase * 0.04 * 100) / 100;

  if (amount === 0) {
    return {
      isValid: true,
      error: null,
      warning: null,
      fourPercentCap,
    };
  }

  if (entertainmentExpenseAmount !== undefined && entertainmentExpenseAmount <= 0) {
    return {
      isValid: true,
      error: null,
      warning:
        'Observed staging guideline: Reported Entertainment Expenses is 0 BDT, while Allowable Entertainment Expenses is greater than 0. Non-blocking pending AY 2026–27 statutory confirmation.',
      fourPercentCap,
    };
  }

  const effectiveCap =
    entertainmentExpenseAmount !== undefined
      ? Math.min(fourPercentCap, entertainmentExpenseAmount)
      : fourPercentCap;

  if (amount > effectiveCap) {
    const capText = formatBdCurrency(effectiveCap);
    const baseCapText = formatBdCurrency(fourPercentCap);
    return {
      isValid: true,
      error: null,
      warning: `Observed staging guideline: Allowable Entertainment (${formatBdCurrency(amount)} BDT) exceeds the indicative ceiling of ${capText} BDT (4% of Income Before Entertainment = ${baseCapText} BDT). Non-blocking pending AY 2026–27 confirmation.`,
      fourPercentCap,
    };
  }

  return {
    isValid: true,
    error: null,
    warning: null,
    fourPercentCap,
  };
}

/**
 * Non-blocking observed staging consistency warning when Total Admissible Expenses
 * exceeds Total Expenses for Separate Consideration (Priority F).
 * Boundary conditions and whether staging blocks saving remain UNVERIFIED.
 */
export function validateAdmissibleVsSeparateExpenses(
  groupSubtotals: Readonly<Record<ComputationGroupId, number>>,
): string | null {
  const admissible = groupSubtotals['admissible-expenses'] ?? 0;
  const separate = groupSubtotals['separate-expenses'] ?? 0;
  if (admissible > separate) {
    return `Observed staging consistency warning: Total Admissible Expenses (${formatBdCurrency(admissible)} BDT) exceeds Total Expenses For Separate Consideration (${formatBdCurrency(separate)} BDT). Non-blocking pending AY 2026–27 confirmation.`;
  }
  return null;
}

export function buildComputationManageFieldOptions(
  group: ComputationGroup,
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
      noteNumber: '',
      hasValues: row.amount !== 0,
      isExistingRow: true,
      defaultSign: row.defaultSign,
    });
  }

  for (const label of catalog) {
    const key = label.trim().toLowerCase();
    if (seenLower.has(key)) {
      continue;
    }
    seenLower.add(key);
    options.push({
      id: `cat-${group.id}-${key.replace(/[^a-z0-9]+/g, '-')}`,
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

/**
 * Derives readable certificate period dates from financialYearEnd (YYYY-MM-DD),
 * assessmentYear (YYYY-YYYY), and optional explicit incomeFromDate (YYYY-MM-DD).
 * Matches "12. Appen 10 Certificate.png" formatting while supporting Jan–Dec and custom ranges.
 */
export function deriveCertificatePeriods(
  financialYearEnd: string | undefined,
  assessmentYear: string | undefined,
  incomeFromDate?: string | undefined,
): {
  endOfIncomeYear: string;
  incomeFinancialYear: string;
  assessmentYearLabel: string;
} {
  const ay = (assessmentYear || '2026-2027').trim();
  const rawDate = (financialYearEnd || '2026-06-30').trim();
  const parsed = new Date(`${rawDate}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) {
    return {
      endOfIncomeYear: '30 June 2026',
      incomeFinancialYear: '2025-2026',
      assessmentYearLabel: ay,
    };
  }

  const endOfIncomeYear = parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const endYear = parsed.getFullYear();

  const rawFrom = (incomeFromDate || '').trim();
  const parsedFrom = rawFrom ? new Date(`${rawFrom}T00:00:00`) : null;
  let incomeFinancialYear: string;
  if (parsedFrom && !Number.isNaN(parsedFrom.getTime())) {
    const startYear = parsedFrom.getFullYear();
    incomeFinancialYear = startYear === endYear ? `${endYear}` : `${startYear}-${endYear}`;
  } else {
    incomeFinancialYear = `${endYear - 1}-${endYear}`;
  }

  return {
    endOfIncomeYear,
    incomeFinancialYear,
    assessmentYearLabel: ay,
  };
}
