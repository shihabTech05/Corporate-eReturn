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
