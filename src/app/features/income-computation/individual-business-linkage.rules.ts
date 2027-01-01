import {
  INDIVIDUAL_REGULAR_STORAGE_KEY,
  StorageLike,
  parseIndividualRegularContextKey,
} from '../../core/state/recent-drafts.rules';
import { SimulatedSettlementRecord } from '../../core/state/simulated-payment.rules';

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

function isU56BusinessEntry(entry: Record<string, unknown>): boolean {
  return (
    entry['businessCategory'] === 'Special Business Income' &&
    (entry['specialBusinessType'] ===
      'Failure of deduction, collection or Payment of Source Tax [U/S 56]' ||
      entry['specialBusinessType'] === 'Source-Tax Failure u/s 56')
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

  if (!businessHeadActive) {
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
    origin: 'none', originLabel: '', draftId: null, assessmentYear,
    businessHeadActive: false, entries: [], totalTurnover: 0, totalNetProfit: 0, totalTaxableBusinessIncome: 0,
  };
}
