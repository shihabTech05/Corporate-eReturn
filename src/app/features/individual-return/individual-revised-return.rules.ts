export const INDIVIDUAL_REVISED_RETURN_STORAGE_KEY = 'ereturn-individual-revised-return-v1';
export const INDIVIDUAL_REGULAR_STORAGE_KEY = 'corporate-ereturn-regular-v2';
export const INDIVIDUAL_REGULAR_CONTEXT_PREFIX = 'individual|';

export type IndividualIncomeHeadKey =
  | 'employment'
  | 'rent'
  | 'agriculture'
  | 'business'
  | 'capitalGain'
  | 'financialAssets'
  | 'otherSources';

export interface IndividualIncomeHeadDef {
  readonly key: IndividualIncomeHeadKey;
  readonly labelEn: string;
  readonly labelBn: string;
}

export const INDIVIDUAL_INCOME_HEAD_DEFS: readonly IndividualIncomeHeadDef[] = [
  { key: 'employment', labelEn: 'Income from Employment', labelBn: 'চাকরি হতে আয়' },
  { key: 'rent', labelEn: 'Income from Rent', labelBn: 'ভাড়া হতে আয়' },
  { key: 'agriculture', labelEn: 'Income from Agriculture', labelBn: 'কৃষি হতে আয়' },
  { key: 'business', labelEn: 'Income from Business or Profession', labelBn: 'ব্যবসা বা পেশা হতে আয়' },
  { key: 'capitalGain', labelEn: 'Capital Gains', labelBn: 'মূলধনী আয়' },
  { key: 'financialAssets', labelEn: 'Income from Financial Assets', labelBn: 'আর্থিক পরিসম্পদ হতে আয়' },
  { key: 'otherSources', labelEn: 'Income from Other Sources', labelBn: 'অন্যান্য উৎস হতে আয়' },
];

export type IndividualHeadAmounts = Readonly<Record<IndividualIncomeHeadKey, number>>;

export interface OriginalIndividualReturnRecord {
  readonly id: string;
  readonly assessmentYear: string;
  readonly taxpayerName: string;
  readonly taxpayerTin: string;
  readonly originalReturnRef: string;
  readonly filedDate: string;
  readonly source: 'user-entered' | 'individual-local-draft';
  readonly heads: IndividualHeadAmounts;
  readonly sourceTaxTds: number;
  readonly investmentRebateBase: number;
  readonly expenditureTotal: number;
  readonly netAssetsTotal: number;
}

export interface IndividualRevisionDraft {
  readonly key: string;
  readonly assessmentYear: string;
  readonly original: OriginalIndividualReturnRecord;
  readonly reason: string;
  readonly amendedHeads: IndividualHeadAmounts;
  readonly amendedSourceTaxTds: number;
  readonly amendedInvestmentRebateBase: number;
  readonly amendedExpenditureTotal: number;
  readonly amendedNetAssetsTotal: number;
  readonly status: 'draft' | 'review-confirmed';
  readonly savedAtIso: string;
  readonly updatedAtLabel: string;
}

export interface RevisionFieldDiff {
  readonly id: string;
  readonly labelEn: string;
  readonly labelBn: string;
  readonly before: number;
  readonly after: number;
  readonly delta: number;
  readonly changed: boolean;
}

export interface RevisionDiffSummary {
  readonly rows: readonly RevisionFieldDiff[];
  readonly totalIncomeBefore: number;
  readonly totalIncomeAfter: number;
  readonly totalIncomeDelta: number;
  readonly changedCount: number;
}

export interface RevisionValidationResult {
  readonly valid: boolean;
  readonly errors: Readonly<Record<string, string>>;
}

export function createZeroIndividualHeads(): IndividualHeadAmounts {
  return {
    employment: 0,
    rent: 0,
    agriculture: 0,
    business: 0,
    capitalGain: 0,
    financialAssets: 0,
    otherSources: 0,
  };
}

export function makeIndividualRevisionKey(taxpayerTin: string, assessmentYear: string): string {
  const cleanTin = taxpayerTin.replace(/\D/g, '') || 'unassigned';
  return `individual::${cleanTin}::${assessmentYear.trim()}`;
}

/**
 * Distinguishes individual revision keys from legacy corporate keys (`businessId::AY`).
 */
export function isIndividualRevisionKey(key: string): boolean {
  return key.startsWith('individual::');
}

export function isIndividualRegularContextKey(key: string): boolean {
  return key.startsWith(INDIVIDUAL_REGULAR_CONTEXT_PREFIX);
}

export function sumIndividualHeads(heads: IndividualHeadAmounts): number {
  let total = 0;
  for (const def of INDIVIDUAL_INCOME_HEAD_DEFS) {
    const val = heads[def.key];
    if (Number.isFinite(val)) {
      total += val;
    }
  }
  return Object.is(total, -0) ? 0 : total;
}

export function sanitizeAmount(raw: unknown): number {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : 0;
  }
  if (typeof raw === 'string') {
    const cleaned = raw.replace(/,/g, '').trim();
    if (!cleaned) {
      return 0;
    }
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : NaN;
  }
  return 0;
}

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function isValidAssessmentYear(value: string): boolean {
  if (!/^\d{4}-\d{4}$/.test(value)) {
    return false;
  }
  return Number(value.slice(5)) === Number(value.slice(0, 4)) + 1;
}

export function validateIndividualOriginalRecord(
  record: OriginalIndividualReturnRecord,
): RevisionValidationResult {
  const errors: Record<string, string> = {};
  if (!record.taxpayerName.trim()) {
    errors['taxpayerName'] = 'Enter the individual taxpayer name.';
  }
  if (!/^\d{12}$/.test(record.taxpayerTin.replace(/\D/g, ''))) {
    errors['taxpayerTin'] = 'Enter a valid 12-digit individual TIN.';
  }
  if (!isValidAssessmentYear(record.assessmentYear)) {
    errors['assessmentYear'] = 'Select a valid assessment year (e.g. 2026-2027).';
  }
  if (!record.originalReturnRef.trim()) {
    errors['originalReturnRef'] = 'Enter the previously submitted return reference number.';
  }
  if (!record.filedDate || !isValidIsoDate(record.filedDate)) {
    errors['filedDate'] = 'Enter a valid original filing date.';
  }
  for (const def of INDIVIDUAL_INCOME_HEAD_DEFS) {
    const val = record.heads[def.key];
    if (!Number.isFinite(val) || val < 0) {
      errors[`orig_${def.key}`] = `${def.labelEn} must be a non-negative number.`;
    }
  }
  if (!Number.isFinite(record.sourceTaxTds) || record.sourceTaxTds < 0) {
    errors['orig_sourceTaxTds'] = 'Source tax (TDS) must be a non-negative number.';
  }
  if (!Number.isFinite(record.investmentRebateBase) || record.investmentRebateBase < 0) {
    errors['orig_investmentRebateBase'] = 'Investment rebate base must be a non-negative number.';
  }
  if (!Number.isFinite(record.expenditureTotal) || record.expenditureTotal < 0) {
    errors['orig_expenditureTotal'] = 'Expenditure total must be a non-negative number.';
  }
  if (!Number.isFinite(record.netAssetsTotal)) {
    errors['orig_netAssetsTotal'] = 'Net assets total must be a valid number.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function createRevisionDraftFromOriginal(
  original: OriginalIndividualReturnRecord,
  now = new Date(),
): IndividualRevisionDraft {
  const cleanTin = original.taxpayerTin.replace(/\D/g, '');
  const clonedOriginal: OriginalIndividualReturnRecord = {
    ...original,
    taxpayerName: original.taxpayerName.trim(),
    taxpayerTin: cleanTin,
    originalReturnRef: original.originalReturnRef.trim(),
    heads: { ...original.heads },
  };
  return {
    key: makeIndividualRevisionKey(cleanTin, clonedOriginal.assessmentYear),
    assessmentYear: clonedOriginal.assessmentYear,
    original: clonedOriginal,
    reason: '',
    amendedHeads: { ...clonedOriginal.heads },
    amendedSourceTaxTds: clonedOriginal.sourceTaxTds,
    amendedInvestmentRebateBase: clonedOriginal.investmentRebateBase,
    amendedExpenditureTotal: clonedOriginal.expenditureTotal,
    amendedNetAssetsTotal: clonedOriginal.netAssetsTotal,
    status: 'draft',
    savedAtIso: now.toISOString(),
    updatedAtLabel: `Saved at ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
  };
}

export function validateIndividualRevisionDraft(
  draft: IndividualRevisionDraft,
): RevisionValidationResult {
  const errors: Record<string, string> = {};
  if (!draft.original.originalReturnRef.trim()) {
    errors['originalReturnRef'] = 'Original return reference is required.';
  }
  if (!draft.reason.trim()) {
    errors['reason'] = 'State the reason for revising this individual return.';
  }
  for (const def of INDIVIDUAL_INCOME_HEAD_DEFS) {
    const val = draft.amendedHeads[def.key];
    if (!Number.isFinite(val) || val < 0) {
      errors[`amended_${def.key}`] = `${def.labelEn} must be a non-negative number.`;
    }
  }
  if (!Number.isFinite(draft.amendedSourceTaxTds) || draft.amendedSourceTaxTds < 0) {
    errors['amended_sourceTaxTds'] = 'Source tax (TDS) must be a non-negative number.';
  }
  if (!Number.isFinite(draft.amendedInvestmentRebateBase) || draft.amendedInvestmentRebateBase < 0) {
    errors['amended_investmentRebateBase'] = 'Investment rebate base must be a non-negative number.';
  }
  if (!Number.isFinite(draft.amendedExpenditureTotal) || draft.amendedExpenditureTotal < 0) {
    errors['amended_expenditureTotal'] = 'Expenditure total must be a non-negative number.';
  }
  if (!Number.isFinite(draft.amendedNetAssetsTotal)) {
    errors['amended_netAssetsTotal'] = 'Net assets total must be a valid number.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function computeRevisionDiff(draft: IndividualRevisionDraft): RevisionDiffSummary {
  const rows: RevisionFieldDiff[] = [];

  for (const def of INDIVIDUAL_INCOME_HEAD_DEFS) {
    const before = Number.isFinite(draft.original.heads[def.key]) ? draft.original.heads[def.key] : 0;
    const after = Number.isFinite(draft.amendedHeads[def.key]) ? draft.amendedHeads[def.key] : 0;
    const delta = after - before;
    rows.push({
      id: def.key,
      labelEn: def.labelEn,
      labelBn: def.labelBn,
      before,
      after,
      delta,
      changed: delta !== 0,
    });
  }

  const extras: readonly { id: string; labelEn: string; labelBn: string; before: number; after: number }[] = [
    {
      id: 'sourceTaxTds',
      labelEn: 'Source tax / TDS claimed (reference)',
      labelBn: 'উৎস কর / টিডিএস দাবি (রেফারেন্স)',
      before: draft.original.sourceTaxTds,
      after: draft.amendedSourceTaxTds,
    },
    {
      id: 'investmentRebateBase',
      labelEn: 'Rebate / investment base',
      labelBn: 'কর রেয়াত / বিনিয়োগ ভিত্তি',
      before: draft.original.investmentRebateBase,
      after: draft.amendedInvestmentRebateBase,
    },
    {
      id: 'expenditureTotal',
      labelEn: 'Declared expenditure total',
      labelBn: 'ঘোষিত মোট ব্যয়',
      before: draft.original.expenditureTotal,
      after: draft.amendedExpenditureTotal,
    },
    {
      id: 'netAssetsTotal',
      labelEn: 'Net assets / wealth',
      labelBn: 'নিট পরিসম্পদ',
      before: draft.original.netAssetsTotal,
      after: draft.amendedNetAssetsTotal,
    },
  ];

  for (const item of extras) {
    const before = Number.isFinite(item.before) ? item.before : 0;
    const after = Number.isFinite(item.after) ? item.after : 0;
    const delta = after - before;
    rows.push({
      ...item,
      before,
      after,
      delta,
      changed: delta !== 0,
    });
  }

  const totalIncomeBefore = sumIndividualHeads(draft.original.heads);
  const totalIncomeAfter = sumIndividualHeads(draft.amendedHeads);
  const changedCount = rows.filter((row) => row.changed).length;

  return {
    rows,
    totalIncomeBefore,
    totalIncomeAfter,
    totalIncomeDelta: totalIncomeAfter - totalIncomeBefore,
    changedCount,
  };
}

interface PersistedIndividualRevisionStore {
  readonly version: 1;
  readonly drafts: Readonly<Record<string, IndividualRevisionDraft>>;
}

function isIndividualDraftShape(value: unknown): value is IndividualRevisionDraft {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const obj = value as Partial<IndividualRevisionDraft>;
  return (
    typeof obj.key === 'string' &&
    isIndividualRevisionKey(obj.key) &&
    typeof obj.assessmentYear === 'string' &&
    typeof obj.reason === 'string' &&
    !!obj.original &&
    typeof obj.original === 'object' &&
    typeof obj.original.originalReturnRef === 'string' &&
    !!obj.amendedHeads &&
    typeof obj.amendedHeads === 'object'
  );
}

export function loadIndividualRevisionDrafts(
  storage: Pick<Storage, 'getItem'>,
): Readonly<Record<string, IndividualRevisionDraft>> {
  try {
    const raw = storage.getItem(INDIVIDUAL_REVISED_RETURN_STORAGE_KEY);
    if (!raw) {
      return {};
    }
    const parsed = JSON.parse(raw) as Partial<PersistedIndividualRevisionStore>;
    if (parsed?.version !== 1 || !parsed.drafts || typeof parsed.drafts !== 'object') {
      return {};
    }
    const safe: Record<string, IndividualRevisionDraft> = {};
    for (const [key, value] of Object.entries(parsed.drafts)) {
      if (isIndividualRevisionKey(key) && isIndividualDraftShape(value)) {
        safe[key] = value;
      }
    }
    return safe;
  } catch {
    return {};
  }
}

export function saveIndividualRevisionDraft(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  draft: IndividualRevisionDraft,
): { ok: boolean; error?: string } {
  if (!isIndividualRevisionKey(draft.key)) {
    return { ok: false, error: 'Invalid individual revision storage key.' };
  }
  try {
    const existing = loadIndividualRevisionDrafts(storage);
    const next: PersistedIndividualRevisionStore = {
      version: 1,
      drafts: {
        ...existing,
        [draft.key]: draft,
      },
    };
    storage.setItem(INDIVIDUAL_REVISED_RETURN_STORAGE_KEY, JSON.stringify(next));
    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not save revision draft to browser storage.' };
  }
}

export function deleteIndividualRevisionDraft(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  key: string,
): { ok: boolean; error?: string } {
  if (!isIndividualRevisionKey(key)) {
    return { ok: false, error: 'Only individual revision drafts can be removed here.' };
  }
  try {
    const existing = loadIndividualRevisionDrafts(storage);
    const nextDrafts = { ...existing };
    delete nextDrafts[key];
    const next: PersistedIndividualRevisionStore = {
      version: 1,
      drafts: nextDrafts,
    };
    storage.setItem(INDIVIDUAL_REVISED_RETURN_STORAGE_KEY, JSON.stringify(next));
    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not delete revision draft from browser storage.' };
  }
}

/**
 * Reads only individual-context drafts saved inside the standalone regular-return store (`individual|<AY>`).
 * Corporate company keys (`padma|2026-2027`, etc.) are strictly ignored.
 */
export function loadLocalIndividualRegularRecords(
  storage: Pick<Storage, 'getItem'>,
): readonly { readonly contextKey: string; readonly assessmentYear: string; readonly heads: IndividualHeadAmounts; readonly tds: number }[] {
  try {
    const raw = storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as {
      version?: number;
      contexts?: Record<string, {
        assessment?: { year?: string; heads?: string[] };
        entries?: Record<string, Array<Record<string, unknown>>>;
      }>;
    };
    if (parsed?.version !== 2 || !parsed.contexts || typeof parsed.contexts !== 'object') {
      return [];
    }
    const records: { contextKey: string; assessmentYear: string; heads: IndividualHeadAmounts; tds: number }[] = [];
    for (const [contextKey, ctx] of Object.entries(parsed.contexts)) {
      if (!isIndividualRegularContextKey(contextKey) || !ctx || typeof ctx !== 'object') {
        continue;
      }
      const ay = typeof ctx.assessment?.year === 'string' && isValidAssessmentYear(ctx.assessment.year)
        ? ctx.assessment.year
        : contextKey.slice(INDIVIDUAL_REGULAR_CONTEXT_PREFIX.length);
      const heads: Record<IndividualIncomeHeadKey, number> = { ...createZeroIndividualHeads() };
      let tds = 0;
      const entries = ctx.entries ?? {};
      for (const def of INDIVIDUAL_INCOME_HEAD_DEFS) {
        const list = Array.isArray(entries[def.key]) ? entries[def.key] : [];
        let headTotal = 0;
        for (const item of list) {
          if (!item || typeof item !== 'object') {
            continue;
          }
          let entryTotal = 0;
          if (def.key === 'employment') {
            const num = (v: unknown) => {
              const parsed = sanitizeAmount(v);
              return Number.isFinite(parsed) ? parsed : 0;
            };
            const allowanceRows = Array.isArray(item['addMoreAllowances']) ? item['addMoreAllowances'] : [];
            const allowanceTotal = allowanceRows.reduce(
              (sum: number, row: unknown) => sum + num((row as Record<string, unknown> | null)?.['amount']),
              0,
            );
            const nonCashTotal =
              (item['nonCashRentFree'] ? num(item['rentFreeValue']) : 0) +
              (item['nonCashConcessional']
                ? Math.max(0, num(item['concessionalValue']) - num(item['concessionalRentPaid']))
                : 0) +
              (item['nonCashOther'] ? num(item['otherNonCashValue']) : 0);
            const empTotal =
              num(item['basicSalary']) +
              num(item['houseRentAllowance']) +
              num(item['medicalAllowance']) +
              num(item['conveyanceAllowance']) +
              num(item['festivalBonus']) +
              num(item['salaryParticularsAmount']) +
              allowanceTotal +
              nonCashTotal;
            entryTotal = empTotal > 0 ? empTotal : Math.max(0, num(item['netIncome'] ?? item['taxableIncome'] ?? item['amount']));
          } else if (def.key === 'rent') {
            const first = item['netTotalRent'] ?? item['netIncome'] ?? item['annualRent'] ?? item['amount'];
            const parsed = sanitizeAmount(first);
            entryTotal = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
          } else if (def.key === 'agriculture') {
            const first = item['netIncome'] || item['agriculturalIncome'] || item['salesProceed'] || item['amount'];
            const parsed = sanitizeAmount(first);
            entryTotal = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
          } else if (def.key === 'business') {
            const first = item['netIncome'] || item['businessIncome'] || item['grossAmount'] || item['amount'];
            const parsed = sanitizeAmount(first);
            entryTotal = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
          } else if (def.key === 'capitalGain') {
            const first = item['taxableIncome'] || item['gain'] || item['grossAmount'] || item['amount'];
            const parsed = sanitizeAmount(first);
            entryTotal = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
          } else {
            // financialAssets / otherSources
            const netRaw = item['netIncome'];
            if (typeof netRaw === 'number' || (typeof netRaw === 'string' && netRaw.trim() !== '')) {
              const parsed = sanitizeAmount(netRaw);
              entryTotal = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
            } else {
              const grossRaw =
                item['grossInterest'] ??
                item['grossDividendAmount'] ??
                item['grossAmountReceived'] ??
                item['grossAmount'] ??
                item['amount'];
              const expRaw =
                item['relatedFeesCharges'] ??
                item['relatedExpenses'] ??
                item['relatedExpense'];
              const gross = sanitizeAmount(grossRaw);
              const exp = sanitizeAmount(expRaw);
              const net = (Number.isFinite(gross) ? gross : 0) - (Number.isFinite(exp) ? exp : 0);
              entryTotal = net > 0 ? net : 0;
            }
          }
          if (entryTotal > 0) {
            headTotal += entryTotal;
          }
          const claim = item?.['claim'] as { claimedAmount?: unknown } | undefined;
          const tdsVal = sanitizeAmount(
            claim?.claimedAmount ?? item?.['tds'] ?? item?.['sourceTax'] ?? item?.['taxDeducted'],
          );
          if (Number.isFinite(tdsVal) && tdsVal > 0) {
            tds += tdsVal;
          }
        }
        heads[def.key] = headTotal;
      }
      records.push({ contextKey, assessmentYear: ay, heads, tds });
    }
    return records;
  } catch {
    return [];
  }
}

/**
 * Counts legacy corporate revision drafts preserved inside `er_v13_shell` without mutating or exposing them.
 */
export function countIsolatedLegacyCorporateRevisionDrafts(
  storage: Pick<Storage, 'getItem'>,
): number {
  try {
    const raw = storage.getItem('er_v13_shell');
    if (!raw) {
      return 0;
    }
    const parsed = JSON.parse(raw) as { data?: { revisionDrafts?: Record<string, unknown> } };
    const map = parsed?.data?.revisionDrafts;
    if (!map || typeof map !== 'object') {
      return 0;
    }
    return Object.keys(map).filter((key) => !isIndividualRevisionKey(key)).length;
  } catch {
    return 0;
  }
}
