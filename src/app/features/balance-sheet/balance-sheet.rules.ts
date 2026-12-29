import {
  calculateParentNetFromChildren,
  DuplicateNoteCheckResult,
  NoteAssignment,
  reconcileBalanceSheet,
  SignedChildEntry,
  validateDepreciationRate,
  validateUniqueNoteMapping,
} from '../../core/utils/financial-rules';
import type { NotePeriodTotalsMap } from '../notes/notes.rules';
import {
  BalanceSheetAccountRow,
  BalanceSheetGroup,
  BalanceSheetGroupId,
  BalanceSheetTotalsSummary,
  BankLoanBreakdownRow,
  BreakdownKind,
  GeneralBreakdownRow,
  ManageFieldOption,
  PpeBreakdownRow,
  PpeComputedRow,
  PpeScheduleTotals,
  ShareholderBreakdownRow,
} from './balance-sheet.models';

/**
 * Determines whether a Balance Sheet parent account head is driven automatically
 * by child-level breakdown inputs and therefore must remain read-only.
 */
export function inferBreakdownKindFromLabel(label: string): BreakdownKind {
  const key = label.trim().toLowerCase();
  if (key === 'property, plant and equipment') {
    return 'ppe';
  }
  if (key === 'cash at bank') {
    return 'bank';
  }
  if (key === 'long-term loan' || key === 'long term loan') {
    return 'loan';
  }
  if (
    key === 'issued and paid-up share capital' ||
    key === 'issued & paid-up share capital'
  ) {
    return 'shares';
  }
  return 'general';
}

export function isRowComputedFromChildren(row: BalanceSheetAccountRow): boolean {
  if (!row.calculationEnabled) {
    return false;
  }
  if (row.isPartialSourceBreakdown) {
    return false;
  }
  if (row.breakdownKind === 'ppe') {
    return row.ppeRows.length > 0;
  }
  if (row.breakdownKind === 'bank' || row.breakdownKind === 'loan') {
    return (row.bankLoanRows?.length ?? 0) > 0;
  }
  if (row.breakdownKind === 'shares') {
    return (row.shareholderRows?.length ?? 0) > 0;
  }
  return row.generalRows.length > 0;
}

/**
 * Calculates net signed totals for a general breakdown table using positive and negative children.
 * Retains negative sign automatically without any parent-level sign selector.
 */
export function calculateGeneralBreakdownTotals(
  rows: readonly GeneralBreakdownRow[],
): { current: number; prior: number } {
  const currentChildren: SignedChildEntry[] = rows.map((row) => ({
    id: row.id,
    label: row.particulars,
    sign: row.currentSign,
    magnitude: row.currentMagnitude,
  }));
  const priorChildren: SignedChildEntry[] = rows.map((row) => ({
    id: row.id,
    label: row.particulars,
    sign: row.priorSign,
    magnitude: row.priorMagnitude,
  }));

  return {
    current: calculateParentNetFromChildren(currentChildren).netValue,
    prior: calculateParentNetFromChildren(priorChildren).netValue,
  };
}

/**
 * Computes derived PPE row columns:
 * - Preserved V13 executable formula:
 *   `Total = Opening WDV + Addition During This Year - Accumulated Depreciation - Disposal`
 * - Note: Edge Cases PDF pp. 3–4 (Table 1) omits `- Accumulated Depreciation` from `Total`;
 *   this formula difference remains UNVERIFIED pending live NBR staging / business confirmation,
 *   so the V13 executable formula is preserved here and Accumulated Depreciation > Opening WDV
 *   is surfaced non-blockingly via `exceedsOpeningWdv`.
 * - `Depreciation Charged = round2(Total * (clampedRate / 100))`
 * - `WDV as on Closing Date = round2(Total - Depreciation Charged)`
 */
export function computePpeRow(row: PpeBreakdownRow): PpeComputedRow {
  const safeOpening = Number.isFinite(row.openingWdv) ? row.openingWdv : 0;
  const safeAddition = Number.isFinite(row.addition) ? row.addition : 0;
  const safeDisposal = Number.isFinite(row.disposal) ? row.disposal : 0;
  const safeAccum = Number.isFinite(row.accumulatedDepreciation) ? row.accumulatedDepreciation : 0;
  const safeRate = Number.isFinite(row.depreciationRate) ? row.depreciationRate : 0;

  // V13 illustrative formula:
  // base = opening + additions - accumulatedDepreciation - disposal
  // charge = round2(base * rate / 100)
  // closing = base - charge
  const total = safeOpening + safeAddition - safeAccum - safeDisposal;
  const clampedRate = Math.min(100, Math.max(0, safeRate));
  const depreciationCharged = Math.round(total * (clampedRate / 100) * 100) / 100;
  const closingWdv = Math.round((total - depreciationCharged) * 100) / 100;

  return {
    id: row.id,
    total,
    depreciationCharged,
    closingWdv,
    exceedsOpeningWdv: safeAccum > safeOpening,
  };
}

/**
 * Computes aggregate totals across all PPE breakdown rows.
 */
export function calculatePpeScheduleTotals(rows: readonly PpeBreakdownRow[]): PpeScheduleTotals {
  let value = 0;
  let openingWdv = 0;
  let addition = 0;
  let accumulatedDepreciation = 0;
  let disposal = 0;
  let total = 0;
  let depreciationCharged = 0;
  let closingWdv = 0;
  let hasAccumulatedAboveWdv = false;

  for (const row of rows) {
    const computed = computePpeRow(row);
    value += Number.isFinite(row.value) ? row.value : 0;
    openingWdv += Number.isFinite(row.openingWdv) ? row.openingWdv : 0;
    addition += Number.isFinite(row.addition) ? row.addition : 0;
    accumulatedDepreciation += Number.isFinite(row.accumulatedDepreciation)
      ? row.accumulatedDepreciation
      : 0;
    disposal += Number.isFinite(row.disposal) ? row.disposal : 0;
    total += computed.total;
    depreciationCharged += computed.depreciationCharged;
    closingWdv += computed.closingWdv;
    if (computed.exceedsOpeningWdv) {
      hasAccumulatedAboveWdv = true;
    }
  }

  return {
    value,
    openingWdv,
    addition,
    accumulatedDepreciation,
    disposal,
    total,
    depreciationCharged,
    closingWdv,
    hasAccumulatedAboveWdv,
  };
}

/**
 * Validates PPE breakdown rows:
 * - Depreciation rate must be 0% through 100% inclusive.
 * - When Property Type is "Other", manual property details are required.
 * - Does NOT reject accumulated depreciation > opening WDV (unresolved business policy).
 */
export interface PpeRowValidationErrors {
  readonly customPropertyType?: string;
  readonly depreciationRate?: string;
}

export function validatePpeRows(
  rows: readonly PpeBreakdownRow[],
): Readonly<Record<string, PpeRowValidationErrors>> {
  const errors: Record<string, PpeRowValidationErrors> = {};

  for (const row of rows) {
    const rowErr: { customPropertyType?: string; depreciationRate?: string } = {};

    if (row.propertyType === 'Other' && row.customPropertyType.trim().length === 0) {
      rowErr.customPropertyType = 'Specify custom property details when "Other" is selected.';
    }

    const rateCheck = validateDepreciationRate(row.depreciationRate);
    if (!rateCheck.isValid && rateCheck.message) {
      rowErr.depreciationRate = rateCheck.message;
    }

    if (rowErr.customPropertyType || rowErr.depreciationRate) {
      errors[row.id] = rowErr;
    }
  }

  return errors;
}

/**
 * Validates general breakdown rows when auto-calculation is enabled:
 * - At least one breakdown row must exist when Calculation is enabled.
 * - Every breakdown row must have a non-empty Particulars label.
 */
export function validateCalculationRows(
  calculationEnabled: boolean,
  rows: readonly GeneralBreakdownRow[],
): string | null {
  if (!calculationEnabled) {
    return null;
  }
  if (rows.length === 0) {
    return 'Add at least one breakdown row when calculation is enabled (or switch Calculation off).';
  }
  const emptyRow = rows.find((r) => r.particulars.trim().length === 0);
  if (emptyRow) {
    return 'Enter a Particulars label for every breakdown row (or remove empty rows).';
  }
  return null;
}

/**
 * Returns the effective current and prior amounts for a single account row.
 * Nested standalone child notes take precedence over row scalars or breakdown rows (no double counting).
 * Otherwise, child-driven parent rows automatically compute their net values.
 */
export function getEffectiveRowAmounts(
  row: BalanceSheetAccountRow,
  nestedChildTotals?: NotePeriodTotalsMap,
): { current: number; prior: number } {
  const nested = nestedChildTotals?.get(row.id);
  if (nested) {
    return { current: nested.current, prior: nested.prior };
  }
  if (!isRowComputedFromChildren(row)) {
    return {
      current: row.currentAmount,
      prior: row.priorAmount,
    };
  }
  if (row.breakdownKind === 'ppe') {
    const ppeTotals = calculatePpeScheduleTotals(row.ppeRows);
    return {
      current: ppeTotals.closingWdv,
      prior: ppeTotals.openingWdv,
    };
  }
  if (row.breakdownKind === 'bank' || row.breakdownKind === 'loan') {
    return calculateBankLoanTotals(row.bankLoanRows ?? []);
  }
  if (row.breakdownKind === 'shares') {
    const totals = calculateShareCapitalTotals(row.shareholderRows ?? []);
    return {
      current: totals.currentValue,
      prior: totals.priorValue,
    };
  }
  return calculateGeneralBreakdownTotals(row.generalRows);
}

/**
 * Computes net signed totals for Cash at bank and Long-term loan breakdown tables.
 */
export function calculateBankLoanTotals(
  rows: readonly BankLoanBreakdownRow[],
): { current: number; prior: number } {
  const currentChildren: SignedChildEntry[] = rows.map((row) => ({
    id: row.id,
    label: row.bankName === 'Other' ? row.customBankName : row.bankName,
    sign: row.currentSign,
    magnitude: row.currentMagnitude,
  }));
  const priorChildren: SignedChildEntry[] = rows.map((row) => ({
    id: row.id,
    label: row.bankName === 'Other' ? row.customBankName : row.bankName,
    sign: row.priorSign,
    magnitude: row.priorMagnitude,
  }));
  return {
    current: calculateParentNetFromChildren(currentChildren).netValue,
    prior: calculateParentNetFromChildren(priorChildren).netValue,
  };
}

export function validateBankLoanRows(rows: readonly BankLoanBreakdownRow[]): string | null {
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!row.bankName.trim()) {
      return `Row ${i + 1}: Select a Bank Name.`;
    }
    if (row.bankName === 'Other' && !row.customBankName.trim()) {
      return `Row ${i + 1}: Enter Bank Name when "Other" is selected.`;
    }
  }
  return null;
}

/**
 * Computes share count and paid-up value totals across shareholder rows.
 */
export function calculateShareCapitalTotals(rows: readonly ShareholderBreakdownRow[]): {
  readonly currentShares: number;
  readonly currentValue: number;
  readonly priorShares: number;
  readonly priorValue: number;
} {
  let currentShares = 0;
  let currentValue = 0;
  let priorShares = 0;
  let priorValue = 0;

  for (const r of rows) {
    currentShares += Number.isFinite(r.currentShares) ? r.currentShares : 0;
    currentValue += Number.isFinite(r.currentValue) ? r.currentValue : 0;
    priorShares += Number.isFinite(r.priorShares) ? r.priorShares : 0;
    priorValue += Number.isFinite(r.priorValue) ? r.priorValue : 0;
  }

  return { currentShares, currentValue, priorShares, priorValue };
}

export interface ShareholderRowValidationErrors {
  readonly name?: string;
  readonly tin?: string;
}

export function validateShareholderRows(
  rows: readonly ShareholderBreakdownRow[],
): Readonly<Record<string, ShareholderRowValidationErrors>> {
  const errors: Record<string, ShareholderRowValidationErrors> = {};
  for (const row of rows) {
    const err: { name?: string; tin?: string } = {};
    if (!row.name.trim()) {
      err.name = 'Shareholder name is required.';
    }
    if (row.havingTin) {
      const trimmedTin = row.tin.trim();
      if (!/^\d{12}$/.test(trimmedTin)) {
        err.tin = 'Enter a valid 12-digit TIN.';
      }
    }
    if (err.name || err.tin) {
      errors[row.id] = err;
    }
  }
  return errors;
}

/**
 * Computes totals for a single Balance Sheet group (either from its itemized rows
 * or from its aggregate summary figures if no rows are configured).
 */
export function calculateGroupTotals(
  group: BalanceSheetGroup,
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
    const amounts = getEffectiveRowAmounts(row, nestedChildTotals);
    current += amounts.current;
    prior += amounts.prior;
  }

  return {
    current: Object.is(current, -0) ? 0 : current,
    prior: Object.is(prior, -0) ? 0 : prior,
  };
}

/**
 * Computes all group totals, Total Assets, Total Equity & Liabilities, and reconciliation
 * for both reporting dates.
 */
export function calculateBalanceSheetTotals(
  groups: readonly BalanceSheetGroup[],
  nestedChildTotals?: NotePeriodTotalsMap,
): BalanceSheetTotalsSummary {
  const groupTotals: Record<BalanceSheetGroupId, { current: number; prior: number }> = {
    'non-current-asset': { current: 0, prior: 0 },
    'current-asset': { current: 0, prior: 0 },
    equity: { current: 0, prior: 0 },
    'non-current-liabilities': { current: 0, prior: 0 },
    'current-liabilities': { current: 0, prior: 0 },
  };

  for (const group of groups) {
    groupTotals[group.id] = calculateGroupTotals(group, nestedChildTotals);
  }

  const totalAssetsCurrent =
    groupTotals['non-current-asset'].current + groupTotals['current-asset'].current;
  const totalAssetsPrior =
    groupTotals['non-current-asset'].prior + groupTotals['current-asset'].prior;

  const totalEquityCurrent = groupTotals['equity'].current;
  const totalEquityPrior = groupTotals['equity'].prior;

  const totalLiabilitiesCurrent =
    groupTotals['non-current-liabilities'].current + groupTotals['current-liabilities'].current;
  const totalLiabilitiesPrior =
    groupTotals['non-current-liabilities'].prior + groupTotals['current-liabilities'].prior;

  const totalEquityAndLiabilitiesCurrent = totalEquityCurrent + totalLiabilitiesCurrent;
  const totalEquityAndLiabilitiesPrior = totalEquityPrior + totalLiabilitiesPrior;

  return {
    groupTotals,
    totalAssetsCurrent,
    totalAssetsPrior,
    totalEquityCurrent,
    totalEquityPrior,
    totalLiabilitiesCurrent,
    totalLiabilitiesPrior,
    totalEquityAndLiabilitiesCurrent,
    totalEquityAndLiabilitiesPrior,
    currentReconciliation: reconcileBalanceSheet(
      totalAssetsCurrent,
      totalEquityCurrent,
      totalLiabilitiesCurrent,
    ),
    priorReconciliation: reconcileBalanceSheet(
      totalAssetsPrior,
      totalEquityPrior,
      totalLiabilitiesPrior,
    ),
  };
}

/**
 * Collects all assigned note references across every Balance Sheet group and account head
 * for duplicate note validation.
 */
export function collectBalanceSheetNoteAssignments(
  groups: readonly BalanceSheetGroup[],
): readonly NoteAssignment[] {
  const assignments: NoteAssignment[] = [];
  for (const group of groups) {
    for (const row of group.rows) {
      const trimmed = row.noteNumber.trim();
      if (trimmed) {
        assignments.push({
          locationId: row.id,
          locationLabel: `${row.label} (${group.title})`,
          noteNumber: trimmed,
        });
      }
    }
  }
  return assignments;
}

/**
 * Validates that a candidate note number is not already assigned to a different Balance Sheet account head.
 * Editing the current row's own note does not falsely conflict with itself.
 */
export function checkDuplicateBalanceSheetNote(
  candidateNote: string,
  currentRowId: string,
  groups: readonly BalanceSheetGroup[],
): DuplicateNoteCheckResult {
  const existing = collectBalanceSheetNoteAssignments(groups);
  return validateUniqueNoteMapping(candidateNote, currentRowId, existing);
}

/**
 * Builds the checklist for the Manage Fields modal combining active group rows
 * and predefined catalog options while preserving locked/required fields.
 */
export function buildManageFieldOptions(
  group: BalanceSheetGroup,
  catalog: readonly string[],
): ManageFieldOption[] {
  const options: ManageFieldOption[] = [];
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
      breakdownKind: row.breakdownKind,
    });
  }

  for (const catalogLabel of catalog) {
    const key = catalogLabel.trim().toLowerCase();
    if (seenLower.has(key)) {
      continue;
    }
    seenLower.add(key);
    options.push({
      id: `cat-${group.id}-${key.replace(/[^a-z0-9]+/g, '-')}`,
      label: catalogLabel,
      checked: false,
      locked: false,
      noteNumber: '',
      hasValues: false,
      isExistingRow: false,
      breakdownKind: inferBreakdownKindFromLabel(catalogLabel),
    });
  }

  return options;
}

/**
 * Identifies populated existing rows that would be removed if Manage Fields selections are saved.
 */
export function findPopulatedRemovedFields(
  options: readonly ManageFieldOption[],
): readonly ManageFieldOption[] {
  return options.filter((opt) => opt.isExistingRow && !opt.checked && opt.hasValues);
}

/**
 * Computes total cash & bank balance on the Balance Sheet (Cash at bank + Cash in hand,
 * or Cash and cash equivalents) for cross-statement reconciliation against Cash Flow closing cash.
 */
export function getBalanceSheetCashTotal(
  groups: readonly BalanceSheetGroup[],
  nestedChildTotals?: NotePeriodTotalsMap,
): { current: number; prior: number; hasCashLine: boolean } {
  let current = 0;
  let prior = 0;
  let hasCashLine = false;
  for (const group of groups) {
    for (const row of group.rows) {
      const key = row.label.trim().toLowerCase();
      if (
        key === 'cash at bank' ||
        key === 'cash in hand' ||
        key === 'cash and cash equivalents'
      ) {
        const eff = getEffectiveRowAmounts(row, nestedChildTotals);
        current += eff.current;
        prior += eff.prior;
        hasCashLine = true;
      }
    }
  }
  return { current, prior, hasCashLine };
}
