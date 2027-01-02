import {
  INDIVIDUAL_REGULAR_STORAGE_KEY,
  StorageLike,
  parseIndividualRegularContextKey,
} from '../../core/state/recent-drafts.rules';
import { SimulatedSettlementRecord } from '../../core/state/simulated-payment.rules';
import { computeIndividualAssessmentYearTax } from '../individual-return/individual-tax-computation.rules';
import { IncomeComputationWorkspaceData } from './income-computation.models';

export interface IndividualBusinessSourceEntry {
  readonly index: number;
  readonly name: string;
  readonly category: string;
  readonly turnover: number;
  readonly netProfit: number;
  readonly taxableBusinessIncome: number;
}

export interface IndividualBusinessLinkageSummary {
  readonly origin: 'none' | 'draft' | 'submitted';
  readonly originLabel: string;
  readonly draftId: string | null;
  readonly assessmentYear: string;
  readonly businessHeadActive: boolean;
  readonly entries: readonly IndividualBusinessSourceEntry[];
  readonly totalTurnover: number;
  readonly totalNetProfit: number;
  readonly totalTaxableBusinessIncome: number;
  readonly sourceFingerprint: string;
  readonly returnPeriodFrom: string | null;
  readonly returnPeriodTo: string | null;
  readonly taxpayerName: string | null;
  readonly totalReturnIncome: number | null;
  readonly nonBusinessReturnIncome: number | null;
}

export type IndividualComputationLinkStatusKind =
  | 'none'
  | 'current'
  | 'changed'
  | 'removed'
  | 'manual-retained';

export interface IndividualComputationLinkStatus {
  readonly status: IndividualComputationLinkStatusKind;
  readonly message: string | null;
}

function toFiniteNumber(value: unknown): number {
  if (value === undefined || value === null) return 0;
  if (typeof value === 'string' && value.trim() === '') return 0;
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function hasInput(value: unknown): boolean {
  return value !== undefined && value !== null && String(value).trim() !== '';
}

function normalizeTinDigits(raw: unknown): string {
  return String(raw ?? '').replace(/\D/g, '');
}

function cleanText(value: unknown): string | null {
  const s = String(value ?? '').trim();
  return s.length > 0 ? s : null;
}

function isU56BusinessEntry(entry: Record<string, unknown>): boolean {
  const sp = String(entry['specialBusinessType'] ?? entry['specialType'] ?? '');
  return (
    entry['businessCategory'] === 'Special Business Income' &&
    (sp === 'Failure of deduction, collection or Payment of Source Tax [U/S 56]' ||
      sp === 'Source-Tax Failure u/s 56')
  );
}

function hasDetailedBusinessInputs(entry: Record<string, unknown>): boolean {
  return [
    'turnover',
    'costOfGoodsSold',
    'administrativeExpenses',
    'sellingExpenses',
    'otherExpenses',
    'financialExpenses',
    'depreciation',
    'amortization',
  ].some((key) => hasInput(entry[key]));
}

function computeRev10BusinessNetProfit(entry: Record<string, unknown>): number {
  const grossProfit = toFiniteNumber(entry['turnover']) - toFiniteNumber(entry['costOfGoodsSold']);
  const expenses =
    toFiniteNumber(entry['administrativeExpenses']) +
    toFiniteNumber(entry['sellingExpenses']) +
    toFiniteNumber(entry['otherExpenses']) +
    toFiniteNumber(entry['financialExpenses']) +
    toFiniteNumber(entry['depreciation']) +
    toFiniteNumber(entry['amortization']);
  return grossProfit - expenses;
}

function buildBusinessSourceFingerprint(params: {
  origin: 'none' | 'draft' | 'submitted';
  originLabel: string;
  draftId: string | null;
  businessHeadActive: boolean;
  totalTurnover: number;
  totalNetProfit: number;
  totalTaxableBusinessIncome: number;
  entries: readonly IndividualBusinessSourceEntry[];
}): string {
  if (params.origin === 'none') {
    return 'none';
  }
  const entrySig = params.entries
    .map((e) => `${e.index}:${e.name}:${e.category}:${e.turnover}:${e.netProfit}:${e.taxableBusinessIncome}`)
    .join(';');
  return [
    params.origin,
    params.draftId ?? 'no-draft',
    params.originLabel,
    params.businessHeadActive ? 'B1' : 'B0',
    params.totalTurnover,
    params.totalNetProfit,
    params.totalTaxableBusinessIncome,
    entrySig,
  ].join('|');
}

export function extractBusinessSourcesFromIndividualState(
  state: unknown,
  origin: 'draft' | 'submitted',
  originLabel: string,
  assessmentYear: string,
  draftId: string | null,
): IndividualBusinessLinkageSummary {
  const root = state && typeof state === 'object' ? (state as Record<string, unknown>) : {};
  const assessment =
    root['assessment'] && typeof root['assessment'] === 'object'
      ? (root['assessment'] as Record<string, unknown>)
      : {};
  const heads = Array.isArray(assessment['heads']) ? (assessment['heads'] as unknown[]) : [];
  const businessHeadActive =
    assessment['taxable'] !== 'No' && heads.includes('business');

  const returnPeriodFrom = cleanText(assessment['from'] ?? assessment['incomeFromDate']);
  const returnPeriodTo = cleanText(assessment['to'] ?? assessment['incomeToDate']);
  const taxpayerName = cleanText(assessment['taxpayerName']);

  const taxComp = computeIndividualAssessmentYearTax(root);
  const totalReturnIncomeRaw =
    assessment['taxable'] === 'No'
      ? 0
      : taxComp.regularTaxableIncome + taxComp.sroTaxableIncome;

  if (!businessHeadActive) {
    const sourceFingerprint = buildBusinessSourceFingerprint({
      origin,
      originLabel,
      draftId,
      businessHeadActive: false,
      totalTurnover: 0,
      totalNetProfit: 0,
      totalTaxableBusinessIncome: 0,
      entries: [],
    });
    return {
      origin,
      originLabel,
      draftId,
      assessmentYear,
      businessHeadActive: false,
      entries: [],
      totalTurnover: 0,
      totalNetProfit: 0,
      totalTaxableBusinessIncome: 0,
      sourceFingerprint,
      returnPeriodFrom,
      returnPeriodTo,
      taxpayerName,
      totalReturnIncome: totalReturnIncomeRaw,
      nonBusinessReturnIncome: totalReturnIncomeRaw,
    };
  }

  const entriesContainer =
    root['entries'] && typeof root['entries'] === 'object'
      ? (root['entries'] as Record<string, unknown>)
      : {};
  const rawList = Array.isArray(entriesContainer['business'])
    ? (entriesContainer['business'] as unknown[])
    : [];

  const entries: IndividualBusinessSourceEntry[] = [];
  rawList.forEach((raw, index) => {
    if (!raw || typeof raw !== 'object') return;
    const rec = raw as Record<string, unknown>;
    if (isU56BusinessEntry(rec)) return;

    const category = String(rec['businessCategory'] ?? rec['type'] ?? 'Business / Profession').trim() || 'Business / Profession';
    const name = String(rec['businessName'] ?? rec['name'] ?? category).trim() || category;
    const turnover = toFiniteNumber(
      hasInput(rec['turnover']) ? rec['turnover'] : rec['grossAmount'],
    );
    const baseNet = hasDetailedBusinessInputs(rec)
      ? computeRev10BusinessNetProfit(rec)
      : toFiniteNumber(rec['netIncome'] || rec['businessIncome']);
    const taxableBusinessIncome =
      category === 'Income Subject to Reduced Tax Rate'
        ? baseNet - toFiniteNumber(rec['exemptIncome'])
        : baseNet;

    entries.push({
      index,
      name,
      category,
      turnover,
      netProfit: baseNet,
      taxableBusinessIncome,
    });
  });

  const totalTurnover = entries.reduce((sum, e) => sum + e.turnover, 0);
  const totalNetProfit = entries.reduce((sum, e) => sum + e.netProfit, 0);
  const totalTaxableBusinessIncome = entries.reduce((sum, e) => sum + e.taxableBusinessIncome, 0);
  const nonBusinessReturnIncome = totalReturnIncomeRaw - totalTaxableBusinessIncome;

  const sourceFingerprint = buildBusinessSourceFingerprint({
    origin,
    originLabel,
    draftId,
    businessHeadActive: true,
    totalTurnover,
    totalNetProfit,
    totalTaxableBusinessIncome,
    entries,
  });

  return {
    origin,
    originLabel,
    draftId,
    assessmentYear,
    businessHeadActive: true,
    entries,
    totalTurnover,
    totalNetProfit,
    totalTaxableBusinessIncome,
    sourceFingerprint,
    returnPeriodFrom,
    returnPeriodTo,
    taxpayerName,
    totalReturnIncome: totalReturnIncomeRaw,
    nonBusinessReturnIncome,
  };
}

export function evaluateIndividualComputationLinkStatus(
  workspace: Pick<IncomeComputationWorkspaceData, 'individualSourceLink'> | null | undefined,
  liveLink: IndividualBusinessLinkageSummary | null | undefined,
): IndividualComputationLinkStatus {
  const link = workspace?.individualSourceLink ?? null;
  if (!link) {
    return { status: 'none', message: null };
  }
  if (link.mode === 'manual-retained') {
    return {
      status: 'manual-retained',
      message: 'Manual entry retained (decoupled from eReturn sync).',
    };
  }
  if (
    !liveLink ||
    liveLink.origin === 'none' ||
    !liveLink.businessHeadActive ||
    liveLink.entries.length === 0
  ) {
    return {
      status: 'removed',
      message: `Synced from ${link.originLabel}, but that eReturn business source was removed or unchecked. Keep these amounts as manual entry or clear synced amounts.`,
    };
  }
  if (
    liveLink.sourceFingerprint !== link.sourceFingerprint ||
    liveLink.origin !== link.origin
  ) {
    return {
      status: 'changed',
      message: `Linked eReturn business figures in ${liveLink.originLabel} changed after sync. Re-sync from eReturn, keep as manual entry, or clear synced amounts.`,
    };
  }
  return {
    status: 'current',
    message: `Synced from ${link.originLabel}.`,
  };
}

export function resolveIndividualBusinessLinkage(options: {
  readonly storage: StorageLike | null | undefined;
  readonly activeTin: string;
  readonly assessmentYear: string;
  readonly submittedOriginal?: SimulatedSettlementRecord | null;
  readonly submittedRecords?: readonly SimulatedSettlementRecord[];
}): IndividualBusinessLinkageSummary {
  const { storage, activeTin, assessmentYear, submittedOriginal } = options;
  const cleanTin = normalizeTinDigits(activeTin);
  const belongsToAccount = (rec: SimulatedSettlementRecord) =>
    cleanTin.length === 12 && rec.submissionStatus === 'submitted' &&
    rec.assessmentYear === assessmentYear &&
    normalizeTinDigits(rec.entityId) === cleanTin && Boolean(rec.immutableOriginalSnapshot);

  // A filed return is authoritative; subsequent working-draft edits cannot overwrite
  // its figures. A filed amendment supersedes its own original, not another TIN/year.
  if (submittedOriginal && belongsToAccount(submittedOriginal)) {
    const revision = (options.submittedRecords ?? [])
      .filter(rec => rec.context === 'individual-revised' && belongsToAccount(rec) &&
        rec.immutableOriginalSnapshot?.['_ledgerOriginalKey'] === submittedOriginal.key)
      .sort((a, b) => (b.submittedAtIso ?? b.updatedAtIso).localeCompare(a.submittedAtIso ?? a.updatedAtIso))[0];
    const effective = revision ?? submittedOriginal;
    return extractBusinessSourcesFromIndividualState(
      effective.immutableOriginalSnapshot, 'submitted',
      `${revision ? 'Revised return' : 'Submitted return'} (${effective.submissionRef || effective.returnId})`,
      assessmentYear, null,
    );
  }

  if (storage && cleanTin.length === 12) {
    try {
      const raw = storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed?.version === 2 && parsed.contexts && typeof parsed.contexts === 'object' && !Array.isArray(parsed.contexts)) {
        const candidates: Array<{ key: string; draftId: string | null; state: Record<string, unknown>; updatedAt: string }> = [];
        for (const [key, value] of Object.entries(parsed.contexts)) {
          const context = parseIndividualRegularContextKey(key);
          if (!context || context.assessmentYear !== assessmentYear || !value || typeof value !== 'object') continue;
          const state = value as Record<string, unknown>;
          const assessment = state['assessment'] as Record<string, unknown> | undefined;
          if (normalizeTinDigits(assessment?.['tin']) !== cleanTin ||
            (assessment?.['year'] && assessment['year'] !== assessmentYear)) continue;
          candidates.push({ key, draftId: context.draftId, state, updatedAt: String(state['updatedAt'] ?? '') });
        }
        candidates.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.key.localeCompare(b.key));
        const current = candidates[0];
        // Do NOT search for an older populated draft if business was removed in the latest.
        if (current) return extractBusinessSourcesFromIndividualState(
          current.state, 'draft', current.draftId ? `Regular e-Return draft (${current.draftId})` : 'Regular e-Return draft',
          assessmentYear, current.draftId,
        );
      }
    } catch {
      // Read-only lookup: corrupt storage must not break sheet rendering.
    }
  }

  return {
    origin: 'none',
    originLabel: '',
    draftId: null,
    assessmentYear,
    businessHeadActive: false,
    entries: [],
    totalTurnover: 0,
    totalNetProfit: 0,
    totalTaxableBusinessIncome: 0,
    sourceFingerprint: 'none',
    returnPeriodFrom: null,
    returnPeriodTo: null,
    taxpayerName: null,
    totalReturnIncome: null,
    nonBusinessReturnIncome: null,
  };
}
