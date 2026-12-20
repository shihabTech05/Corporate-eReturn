/**
 * Pure financial formatting and audited-accounts validation utilities.
 * Rules derived from the Edge Cases — Audited Accounts specification:
 * 1. Bangladesh / Indian lakh-crore comma grouping with parentheses for negative values.
 * 2. Parent account heads driven by child inputs calculate net value automatically and retain sign.
 * 3. Balance sheet equation: Total Assets === Total Equity + Total Liabilities.
 * 4. No duplicate note mapping across account heads/locations.
 * 5. Depreciation rate must be between 0% and 100% inclusive.
 */

export interface SignedChildEntry {
  readonly id: string;
  readonly label: string;
  readonly sign: '+' | '-';
  readonly magnitude: number;
}

export interface ParentNetResult {
  readonly netValue: number;
  readonly sign: '+' | '-';
  readonly absoluteMagnitude: number;
  readonly isNegative: boolean;
}

export interface BalanceSheetReconciliation {
  readonly totalAssets: number;
  readonly totalEquity: number;
  readonly totalLiabilities: number;
  readonly totalEquityAndLiabilities: number;
  readonly difference: number;
  readonly isBalanced: boolean;
  readonly message: string;
}

export interface NoteAssignment {
  readonly locationId: string;
  readonly locationLabel: string;
  readonly noteNumber: string;
}

export interface DuplicateNoteCheckResult {
  readonly isDuplicate: boolean;
  readonly normalizedNote: string;
  readonly conflictingLocationLabel: string | null;
  readonly message: string | null;
}

export interface DepreciationRateValidationResult {
  readonly isValid: boolean;
  readonly message: string | null;
}

const BD_INTEGER_FORMATTER = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

const BD_DECIMAL_FORMATTER = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formats a numeric amount using Bangladesh / Indian grouping (e.g. 37,76,10,72,494).
 * Negative amounts are displayed in accounting parentheses: (2,91,45,78,773).
 */
export function formatBdCurrency(
  amount: number | null | undefined,
  options?: { decimals?: boolean; showZeroAsDash?: boolean }
): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return '0';
  }
  const normalized = Object.is(amount, -0) ? 0 : amount;
  if (normalized === 0 && options?.showZeroAsDash) {
    return '—';
  }
  const absVal = Math.abs(normalized);
  const formatted = options?.decimals
    ? BD_DECIMAL_FORMATTER.format(absVal)
    : BD_INTEGER_FORMATTER.format(Math.round(absVal));

  return normalized < 0 ? `(${formatted})` : formatted;
}

/**
 * Parses a user-entered currency string (supporting commas, parentheses, and leading minus)
 * into a finite number, or null if invalid.
 */
export function parseCurrencyInput(raw: string | number | null | undefined): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null;
  }
  if (raw === null || raw === undefined) {
    return null;
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }

  const isParenthesized = trimmed.startsWith('(') && trimmed.endsWith(')');
  const unwrapped = isParenthesized ? trimmed.slice(1, -1).trim() : trimmed;
  const cleaned = unwrapped.replace(/,/g, '').replace(/\s+/g, '');

  if (!/^[+-]?\d+(\.\d+)?$/.test(cleaned)) {
    return null;
  }

  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) {
    return null;
  }
  return isParenthesized ? -Math.abs(parsed) : parsed;
}

/**
 * Computes the net value of a parent account head from signed child entries.
 * Preserves the resulting sign automatically without manual parent sign selection.
 */
export function calculateParentNetFromChildren(
  children: readonly SignedChildEntry[]
): ParentNetResult {
  const netValue = children.reduce((sum, child) => {
    const safeMagnitude = Number.isFinite(child.magnitude) ? Math.abs(child.magnitude) : 0;
    const signed = child.sign === '-' ? -safeMagnitude : safeMagnitude;
    return sum + signed;
  }, 0);

  const normalized = Object.is(netValue, -0) ? 0 : netValue;
  return {
    netValue: normalized,
    sign: normalized < 0 ? '-' : '+',
    absoluteMagnitude: Math.abs(normalized),
    isNegative: normalized < 0,
  };
}

/**
 * Validates the core Balance Sheet accounting equation:
 * Total Assets === Total Equity + Total Liabilities.
 */
export function reconcileBalanceSheet(
  totalAssets: number,
  totalEquity: number,
  totalLiabilities: number
): BalanceSheetReconciliation {
  const totalEquityAndLiabilities = totalEquity + totalLiabilities;
  const difference = totalAssets - totalEquityAndLiabilities;
  const isBalanced = Math.abs(difference) < 0.005;

  const message = isBalanced
    ? 'Balance sheet is reconciled: Total Assets equals Total Equity and Liabilities.'
    : `Balance sheet mismatch of ${formatBdCurrency(Math.abs(difference))} BDT: Total Assets (${formatBdCurrency(
        totalAssets
      )}) does not equal Total Equity and Liabilities (${formatBdCurrency(totalEquityAndLiabilities)}).`;

  return {
    totalAssets,
    totalEquity,
    totalLiabilities,
    totalEquityAndLiabilities,
    difference,
    isBalanced,
    message,
  };
}

/**
 * Checks whether a note number is already mapped to another account head or location.
 */
export function validateUniqueNoteMapping(
  candidateNote: string,
  currentLocationId: string,
  existingAssignments: readonly NoteAssignment[]
): DuplicateNoteCheckResult {
  const normalizedNote = candidateNote.trim().toLowerCase();
  if (!normalizedNote) {
    return {
      isDuplicate: false,
      normalizedNote: '',
      conflictingLocationLabel: null,
      message: null,
    };
  }

  const conflict = existingAssignments.find(
    (entry) =>
      entry.locationId !== currentLocationId &&
      entry.noteNumber.trim().toLowerCase() === normalizedNote
  );

  if (conflict) {
    return {
      isDuplicate: true,
      normalizedNote,
      conflictingLocationLabel: conflict.locationLabel,
      message: `Note ${candidateNote.trim()} is already mapped to "${conflict.locationLabel}". Each note can only be assigned once.`,
    };
  }

  return {
    isDuplicate: false,
    normalizedNote,
    conflictingLocationLabel: null,
    message: null,
  };
}

/**
 * Validates depreciation rate is within 0% to 100% inclusive.
 */
export function validateDepreciationRate(
  rate: number | string | null | undefined
): DepreciationRateValidationResult {
  if (rate === null || rate === undefined || String(rate).trim() === '') {
    return {
      isValid: false,
      message: 'Depreciation rate is required and must be between 0% and 100%.',
    };
  }
  const numeric = typeof rate === 'number' ? rate : Number(String(rate).trim());
  if (!Number.isFinite(numeric)) {
    return {
      isValid: false,
      message: 'Enter a valid numeric depreciation rate between 0% and 100%.',
    };
  }
  if (numeric < 0 || numeric > 100) {
    return {
      isValid: false,
      message: 'Depreciation rate must be between 0% and 100%.',
    };
  }
  return {
    isValid: true,
    message: null,
  };
}

const UPPER_MONTHS = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
] as const;

/**
 * Derives upper-case period column labels ("30 JUN 2026" and "01 JUL 2025")
 * from an ISO financialYearEnd date ("2026-06-30").
 */
export function deriveStatementPeriodLabels(
  financialYearEnd: string | null | undefined,
): { readonly currentPeriodLabel: string; readonly priorPeriodLabel: string } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((financialYearEnd || '').trim());
  if (!match) {
    return { currentPeriodLabel: '30 JUN 2026', priorPeriodLabel: '01 JUL 2025' };
  }
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const endDate = new Date(Date.UTC(year, monthIndex, day));
  if (Number.isNaN(endDate.getTime()) || monthIndex < 0 || monthIndex > 11) {
    return { currentPeriodLabel: '30 JUN 2026', priorPeriodLabel: '01 JUL 2025' };
  }

  const formatUpper = (d: Date): string => {
    const dd = String(d.getUTCDate()).padStart(2, '0');
    const mmm = UPPER_MONTHS[d.getUTCMonth()];
    const yyyy = d.getUTCFullYear();
    return `${dd} ${mmm} ${yyyy}`;
  };

  // Opening comparative date = (FY End - 1 year) + 1 day (e.g. 2026-06-30 -> 2025-07-01)
  const startDate = new Date(Date.UTC(year - 1, monthIndex, day + 1));

  return {
    currentPeriodLabel: formatUpper(endDate),
    priorPeriodLabel: formatUpper(startDate),
  };
}

