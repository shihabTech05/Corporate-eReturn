import { deriveStatementPeriodLabels } from '../utils/financial-rules';

export interface SliceWriteCheck {
  readonly slice: string;
  readonly ok: boolean;
  readonly error?: string;
}

export interface AggregatedSaveResult {
  readonly ok: boolean;
  readonly failedSlices: readonly string[];
  readonly error?: string;
}

export interface AssessmentDateRange {
  readonly from: string;
  readonly to: string;
  readonly label: string;
}

export interface AssessmentYearPresets {
  readonly assessmentYear: string;
  readonly julyJune: AssessmentDateRange;
  readonly janDec: AssessmentDateRange;
}

export interface EffectiveIncomePeriod {
  readonly fromDate: string;
  readonly toDate: string;
  readonly currentPeriodLabel: string;
  readonly priorPeriodLabel: string;
}

export interface PeriodDraftLike {
  readonly incomeFromDate?: string | null;
  readonly incomeToDate?: string | null;
}

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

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
 * Composite identity key for all business- and assessment-year-scoped state slices.
 * Ensures edits in one assessment year never leak into another assessment year or business.
 */
export function makeWorkspaceSliceKey(
  businessId: string,
  assessmentYear: string,
): string {
  const safeBiz = (businessId || 'default').trim();
  const safeAy = (assessmentYear || '2026-2027').trim();
  return `${safeBiz}::${safeAy}`;
}

/**
 * Resolves the last visited audited-accounts tab for a (businessId, assessmentYear) pair,
 * falling back to legacy businessId-only keys for backward compatibility.
 */
export function getLastAuditedTabScoped(
  map: Readonly<Record<string, string>>,
  businessId: string | null | undefined,
  assessmentYear: string,
  validTabs: Readonly<Record<string, string>>,
  fallbackTab = 'auditor-report',
): string {
  if (!businessId) {
    return fallbackTab;
  }
  const compositeKey = makeWorkspaceSliceKey(businessId, assessmentYear);
  const scoped = map[compositeKey];
  if (scoped && scoped in validTabs) {
    return scoped;
  }
  const legacy = map[businessId];
  if (legacy && legacy in validTabs) {
    return legacy;
  }
  return fallbackTab;
}

/**
 * Updates the lastAuditedTab map using a year-scoped composite key (businessId::AY).
 * Ignores unknown tab IDs so non-audited tabs cannot overwrite the audited resume target.
 */
export function setLastAuditedTabScoped(
  map: Readonly<Record<string, string>>,
  businessId: string,
  assessmentYear: string,
  tabId: string,
  validTabs: Readonly<Record<string, string>>,
): Readonly<Record<string, string>> {
  if (!businessId || !(tabId in validTabs)) {
    return map;
  }
  const compositeKey = makeWorkspaceSliceKey(businessId, assessmentYear);
  return {
    ...map,
    [compositeKey]: tabId,
  };
}

/**
 * Resolves a scoped workspace slice with strict precedence:
 * 1. In-memory edits for the exact (businessId, assessmentYear) slice.
 * 2. Persisted browser storage snapshot for that exact slice, validated for shape.
 * 3. Fresh default / seed factory (never pre-seeded into memory so storage always wins on reload).
 */
export function resolveWorkspaceSlice<T>(params: {
  readonly sliceKey: string;
  readonly storageKey: string;
  readonly memoryStore: Readonly<Record<string, T>>;
  readonly readStorage: (key: string) => T | null;
  readonly isValidShape: (candidate: unknown) => candidate is T;
  readonly createDefault: () => T;
}): T {
  const inMemory = params.memoryStore[params.sliceKey];
  if (inMemory !== undefined) {
    return inMemory;
  }

  const persisted = params.readStorage(params.storageKey);
  if (persisted !== null && params.isValidShape(persisted)) {
    return persisted;
  }

  return params.createDefault();
}

/**
 * Combines individual slice storage write checks into a single truthful confirmation result.
 * Only reports `ok: true` when EVERY checked slice write succeeded.
 */
export function aggregateSaveResults(
  checks: readonly SliceWriteCheck[],
): AggregatedSaveResult {
  const failures = checks.filter((c) => !c.ok);
  if (failures.length === 0) {
    return { ok: true, failedSlices: [] };
  }
  const failedSlices = failures.map((f) => f.slice);
  const firstError = failures.find((f) => !!f.error)?.error;
  const sliceList = failedSlices.join(', ');
  return {
    ok: false,
    failedSlices,
    error:
      firstError
        ? `Could not persist ${sliceList} (${firstError}). Changes remain in memory for this session.`
        : `Could not persist ${sliceList} to browser storage. Changes remain in memory for this session.`,
  };
}

/**
 * Checks whether an ISO YYYY-MM-DD string represents a real calendar date.
 */
export function isValidIsoDate(raw: string | null | undefined): boolean {
  const trimmed = (raw || '').trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function formatReadableShortDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) {
    return iso;
  }
  const monthIdx = Number(match[2]) - 1;
  const mon = SHORT_MONTHS[monthIdx] ?? match[2];
  return `${match[3]} ${mon} ${match[1]}`;
}

function formatUpperStatementDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) {
    return iso;
  }
  const monthIdx = Number(match[2]) - 1;
  const mon = UPPER_MONTHS[monthIdx] ?? match[2];
  return `${match[3]} ${mon} ${match[1]}`;
}

/**
 * Derives Bangladesh corporate income year presets from an Assessment Year string (e.g. "2026-2027").
 * - July–June: (Y1 - 1)-07-01 to Y1-06-30  (e.g. AY 2026-2027 -> 2025-07-01 to 2026-06-30)
 * - Jan–Dec:   Y1-01-01 to Y1-12-31        (e.g. AY 2026-2027 -> 2026-01-01 to 2026-12-31)
 */
export function deriveAssessmentYearPresets(
  assessmentYear: string | null | undefined,
): AssessmentYearPresets {
  const trimmed = (assessmentYear || '2026-2027').trim();
  const match = /^(\d{4})-(\d{4})$/.exec(trimmed);
  const startYear = match ? Number(match[1]) : 2026;
  const prevYear = startYear - 1;

  const jjFrom = `${prevYear}-07-01`;
  const jjTo = `${startYear}-06-30`;
  const jdFrom = `${startYear}-01-01`;
  const jdTo = `${startYear}-12-31`;

  return {
    assessmentYear: match ? trimmed : '2026-2027',
    julyJune: {
      from: jjFrom,
      to: jjTo,
      label: `${formatReadableShortDate(jjFrom)} – ${formatReadableShortDate(jjTo)}`,
    },
    janDec: {
      from: jdFrom,
      to: jdTo,
      label: `${formatReadableShortDate(jdFrom)} – ${formatReadableShortDate(jdTo)}`,
    },
  };
}

/**
 * Computes statement column labels from an explicit from/to ISO date range,
 * falling back to deriveStatementPeriodLabels(fallbackFyEnd).
 */
export function deriveStatementPeriodLabelsFromRange(
  fromDate: string | null | undefined,
  toDate: string | null | undefined,
  fallbackFyEnd?: string | null,
): { readonly currentPeriodLabel: string; readonly priorPeriodLabel: string } {
  if (isValidIsoDate(fromDate) && isValidIsoDate(toDate) && fromDate! <= toDate!) {
    return {
      currentPeriodLabel: formatUpperStatementDate(toDate!.trim()),
      priorPeriodLabel: formatUpperStatementDate(fromDate!.trim()),
    };
  }
  return deriveStatementPeriodLabels(fallbackFyEnd);
}

/**
 * Resolves the effective income period (ISO from/to + statement labels) for the active business & AY.
 * Precedence:
 * 1. Saved/confirmed assessment draft dates for this exact (business, AY).
 * 2. Business financialYearEnd adapted to the selected AY when it is still on the default 2026-06-30 seed.
 * 3. Direct business financialYearEnd or AY July–June preset.
 */
export function resolveEffectiveIncomePeriod(
  assessmentYear: string | null | undefined,
  businessFinancialYearEnd: string | null | undefined,
  assessmentDraft: PeriodDraftLike | null | undefined,
): EffectiveIncomePeriod {
  const presets = deriveAssessmentYearPresets(assessmentYear);

  if (
    assessmentDraft &&
    isValidIsoDate(assessmentDraft.incomeFromDate) &&
    isValidIsoDate(assessmentDraft.incomeToDate) &&
    assessmentDraft.incomeFromDate!.trim() <= assessmentDraft.incomeToDate!.trim()
  ) {
    const fromDate = assessmentDraft.incomeFromDate!.trim();
    const toDate = assessmentDraft.incomeToDate!.trim();
    return {
      fromDate,
      toDate,
      ...deriveStatementPeriodLabelsFromRange(fromDate, toDate),
    };
  }

  const rawFy = (businessFinancialYearEnd || '').trim();
  if (isValidIsoDate(rawFy)) {
    const ayMatch = /^(\d{4})-(\d{4})$/.exec(presets.assessmentYear);
    const ayStartYear = ayMatch ? Number(ayMatch[1]) : 2026;

    // If entity still has the default seed FY end (2026-06-30) and user switched AY, derive AY-matched July-June dates
    if (rawFy === '2026-06-30' && ayStartYear !== 2026) {
      return {
        fromDate: presets.julyJune.from,
        toDate: presets.julyJune.to,
        ...deriveStatementPeriodLabelsFromRange(presets.julyJune.from, presets.julyJune.to),
      };
    }

    const [yStr, mStr, dStr] = rawFy.split('-');
    const endDate = new Date(Date.UTC(Number(yStr), Number(mStr) - 1, Number(dStr)));
    const startDate = new Date(Date.UTC(endDate.getUTCFullYear() - 1, endDate.getUTCMonth(), endDate.getUTCDate() + 1));
    const fromDate = `${startDate.getUTCFullYear()}-${String(startDate.getUTCMonth() + 1).padStart(2, '0')}-${String(startDate.getUTCDate()).padStart(2, '0')}`;
    return {
      fromDate,
      toDate: rawFy,
      ...deriveStatementPeriodLabelsFromRange(fromDate, rawFy),
    };
  }

  return {
    fromDate: presets.julyJune.from,
    toDate: presets.julyJune.to,
    ...deriveStatementPeriodLabelsFromRange(presets.julyJune.from, presets.julyJune.to),
  };
}
