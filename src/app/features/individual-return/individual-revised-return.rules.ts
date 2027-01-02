import { projectIndividualLedgerRows } from './individual-ledger-projection.js';
import type { SimulatedSettlementRecord } from '../../core/state/simulated-payment.rules';
import {
  computeTaxBasisFingerprint,
  computeTaxValuesFingerprint,
  evaluateTaxBasisStaleness,
} from './individual-tax-calculation.rules';
import {
  computeIndividualAssessmentYearTax,
  computeIndividualLossSetOffRows,
  IndividualTaxComputationResult,
} from './individual-tax-computation.rules';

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

export type IndividualSupplementaryHeadKey =
  | 'firm'
  | 'aop'
  | 'spouseMinor'
  | 'foreign'
  | 'voluntary';

export interface IndividualSupplementaryHeadDef {
  readonly key: IndividualSupplementaryHeadKey;
  readonly labelEn: string;
  readonly labelBn: string;
}

export const INDIVIDUAL_SUPPLEMENTARY_HEAD_DEFS: readonly IndividualSupplementaryHeadDef[] = [
  { key: 'firm', labelEn: 'Partner of a Firm', labelBn: 'ফার্মের অংশীদার হতে আয়' },
  { key: 'aop', labelEn: 'Member of an AoP', labelBn: 'সংঘের (AoP) সদস্য হতে আয়' },
  { key: 'spouseMinor', labelEn: 'Spouse / Minor Children Income', labelBn: 'স্বামী/স্ত্রী ও অপ্রাপ্তবয়স্ক সন্তানের আয়' },
  { key: 'foreign', labelEn: 'Foreign Income', labelBn: 'বিদেশি আয়' },
  { key: 'voluntary', labelEn: 'Voluntary Disclosure', labelBn: 'স্বেচ্ছায় ঘোষণা' },
];

export type IndividualSupplementaryAmounts = Readonly<Record<IndividualSupplementaryHeadKey, number>>;

export interface OriginalIndividualReturnRecord {
  readonly id: string;
  readonly assessmentYear: string;
  readonly taxpayerName: string;
  readonly taxpayerTin: string;
  readonly originalReturnRef: string;
  readonly filedDate: string;
  readonly source: 'user-entered' | 'individual-local-draft';
  readonly sourceContextKey?: string;
  readonly sourceSnapshot?: Readonly<Record<string, unknown>>;
  readonly heads: IndividualHeadAmounts;
  readonly supplementaryHeads?: IndividualSupplementaryAmounts;
  readonly exemptIncome?: number;
  readonly foreignTaxPaid?: number;
  readonly sourceTaxTds: number;
  readonly investmentRebateBase: number;
  readonly expenditureTotal: number;
  readonly netAssetsTotal: number;
}

export interface IndividualRevisionDraft {
  readonly key: string;
  readonly assessmentYear: string;
  readonly original: OriginalIndividualReturnRecord;
  readonly originalSettlementKey?: string;
  readonly originalReturnId?: string;
  readonly originalSubmissionRef?: string;
  readonly reason: string;
  readonly amendedHeads: IndividualHeadAmounts;
  readonly amendedSupplementaryHeads?: IndividualSupplementaryAmounts;
  readonly amendedExemptIncome?: number;
  readonly amendedForeignTaxPaid?: number;
  readonly amendedSourceTaxTds: number;
  readonly amendedInvestmentRebateBase: number;
  readonly amendedExpenditureTotal: number;
  readonly amendedNetAssetsTotal: number;
  readonly revisionContextKey?: string;
  readonly revisionDraftId?: string;
  readonly supportingDocsAttached?: boolean;
  readonly isAuditSelected?: boolean;
  readonly status: 'draft' | 'review-confirmed';
  readonly savedAtIso: string;
  readonly updatedAtLabel: string;
}

export function isLinkedFullRevisionDraft(draft: IndividualRevisionDraft | null | undefined): boolean {
  return Boolean(
    draft &&
    typeof draft.revisionContextKey === 'string' &&
    draft.revisionContextKey.startsWith(INDIVIDUAL_REGULAR_CONTEXT_PREFIX) &&
    typeof draft.revisionDraftId === 'string' &&
    draft.revisionDraftId.startsWith('rvr-'),
  );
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
  readonly primaryIncomeBefore: number;
  readonly primaryIncomeAfter: number;
  readonly primaryIncomeDelta: number;
  readonly supplementaryIncomeBefore: number;
  readonly supplementaryIncomeAfter: number;
  readonly supplementaryIncomeDelta: number;
  readonly totalIncomeBefore: number;
  readonly totalIncomeAfter: number;
  readonly totalIncomeDelta: number;
  readonly exemptIncomeBefore: number;
  readonly exemptIncomeAfter: number;
  readonly exemptIncomeDelta: number;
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

export function createZeroIndividualSupplementaryHeads(): IndividualSupplementaryAmounts {
  return {
    firm: 0,
    aop: 0,
    spouseMinor: 0,
    foreign: 0,
    voluntary: 0,
  };
}

export function normalizeSupplementaryHeads(
  raw?: Partial<Record<IndividualSupplementaryHeadKey, unknown>> | null,
): IndividualSupplementaryAmounts {
  const base: Record<IndividualSupplementaryHeadKey, number> = {
    ...createZeroIndividualSupplementaryHeads(),
  };
  if (!raw || typeof raw !== 'object') {
    return base;
  }
  for (const def of INDIVIDUAL_SUPPLEMENTARY_HEAD_DEFS) {
    const val = sanitizeAmount(raw[def.key]);
    base[def.key] = Number.isFinite(val) ? val : 0;
  }
  return base;
}

export function sumSupplementaryHeads(
  heads?: Partial<Record<IndividualSupplementaryHeadKey, unknown>> | null,
): number {
  if (!heads || typeof heads !== 'object') {
    return 0;
  }
  let total = 0;
  for (const def of INDIVIDUAL_SUPPLEMENTARY_HEAD_DEFS) {
    const val = sanitizeAmount(heads[def.key]);
    if (Number.isFinite(val)) {
      total += val;
    }
  }
  return Object.is(total, -0) ? 0 : total;
}

export function makeIndividualRevisionKey(taxpayerTin: string, assessmentYear: string): string {
  const cleanTin = taxpayerTin.replace(/\D/g, '') || 'unassigned';
  return `individual::${cleanTin}::${assessmentYear.trim()}`;
}

// New drafts need their own identity even when they share a taxpayer and year.
// The existing key format remains valid for drafts saved by earlier versions.
let revisionDraftSequence = 0;
const revisionDraftSession = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

function makeNewRevisionDraftKey(taxpayerTin: string, assessmentYear: string): string {
  const id = globalThis.crypto?.randomUUID?.() ?? `${revisionDraftSession}-${++revisionDraftSequence}`;
  return `${makeIndividualRevisionKey(taxpayerTin, assessmentYear)}::draft::${id}`;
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

const LOSS_CAPABLE_HEADS = new Set<IndividualIncomeHeadKey>(['agriculture', 'business', 'capitalGain']);

export function isLossCapableHead(key: IndividualIncomeHeadKey): boolean {
  return LOSS_CAPABLE_HEADS.has(key);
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
    if (!Number.isFinite(val) || (!LOSS_CAPABLE_HEADS.has(def.key) && val < 0)) {
      errors[`orig_${def.key}`] = LOSS_CAPABLE_HEADS.has(def.key)
        ? `${def.labelEn} must be a valid number (negative values represent a loss).`
        : `${def.labelEn} must be a non-negative number.`;
    }
  }
  for (const def of INDIVIDUAL_SUPPLEMENTARY_HEAD_DEFS) {
    const val = record.supplementaryHeads ? record.supplementaryHeads[def.key] : 0;
    if (!Number.isFinite(val) || val < 0) {
      errors[`orig_${def.key}`] = `${def.labelEn} must be a non-negative number.`;
    }
  }
  if (record.exemptIncome !== undefined && (!Number.isFinite(record.exemptIncome) || record.exemptIncome < 0)) {
    errors['orig_exemptIncome'] = 'Tax-exempt income must be a non-negative number.';
  }
  if (record.foreignTaxPaid !== undefined && (!Number.isFinite(record.foreignTaxPaid) || record.foreignTaxPaid < 0)) {
    errors['orig_foreignTaxPaid'] = 'Foreign tax paid must be a non-negative number.';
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
  const supplementaryHeads = normalizeSupplementaryHeads(original.supplementaryHeads);
  const exemptIncome = Number.isFinite(original.exemptIncome) ? Math.max(0, original.exemptIncome!) : 0;
  const foreignTaxPaid = Number.isFinite(original.foreignTaxPaid) ? Math.max(0, original.foreignTaxPaid!) : 0;
  const clonedOriginal: OriginalIndividualReturnRecord = {
    ...original,
    taxpayerName: original.taxpayerName.trim(),
    taxpayerTin: cleanTin,
    originalReturnRef: original.originalReturnRef.trim(),
    heads: { ...original.heads },
    supplementaryHeads,
    exemptIncome,
    foreignTaxPaid,
  };
  return {
    key: makeNewRevisionDraftKey(cleanTin, clonedOriginal.assessmentYear),
    assessmentYear: clonedOriginal.assessmentYear,
    original: clonedOriginal,
    reason: '',
    amendedHeads: { ...clonedOriginal.heads },
    amendedSupplementaryHeads: { ...supplementaryHeads },
    amendedExemptIncome: exemptIncome,
    amendedForeignTaxPaid: foreignTaxPaid,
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
    if (!Number.isFinite(val) || (!LOSS_CAPABLE_HEADS.has(def.key) && val < 0)) {
      errors[`amended_${def.key}`] = LOSS_CAPABLE_HEADS.has(def.key)
        ? `${def.labelEn} must be a valid number (negative values represent a loss).`
        : `${def.labelEn} must be a non-negative number.`;
    }
  }
  for (const def of INDIVIDUAL_SUPPLEMENTARY_HEAD_DEFS) {
    const val = draft.amendedSupplementaryHeads ? draft.amendedSupplementaryHeads[def.key] : 0;
    if (!Number.isFinite(val) || val < 0) {
      errors[`amended_${def.key}`] = `${def.labelEn} must be a non-negative number.`;
    }
  }
  if (
    draft.amendedExemptIncome !== undefined &&
    (!Number.isFinite(draft.amendedExemptIncome) || draft.amendedExemptIncome < 0)
  ) {
    errors['amended_exemptIncome'] = 'Tax-exempt income must be a non-negative number.';
  }
  if (
    draft.amendedForeignTaxPaid !== undefined &&
    (!Number.isFinite(draft.amendedForeignTaxPaid) || draft.amendedForeignTaxPaid < 0)
  ) {
    errors['amended_foreignTaxPaid'] = 'Foreign tax paid must be a non-negative number.';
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

  const origSup = normalizeSupplementaryHeads(draft.original.supplementaryHeads);
  const amendedSup = normalizeSupplementaryHeads(draft.amendedSupplementaryHeads);
  for (const def of INDIVIDUAL_SUPPLEMENTARY_HEAD_DEFS) {
    const before = origSup[def.key];
    const after = amendedSup[def.key];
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

  const exemptIncomeBefore = Number.isFinite(draft.original.exemptIncome) ? Math.max(0, draft.original.exemptIncome!) : 0;
  const exemptIncomeAfter = Number.isFinite(draft.amendedExemptIncome) ? Math.max(0, draft.amendedExemptIncome!) : 0;
  const foreignTaxBefore = Number.isFinite(draft.original.foreignTaxPaid) ? Math.max(0, draft.original.foreignTaxPaid!) : 0;
  const foreignTaxAfter = Number.isFinite(draft.amendedForeignTaxPaid) ? Math.max(0, draft.amendedForeignTaxPaid!) : 0;

  const extras: readonly { id: string; labelEn: string; labelBn: string; before: number; after: number }[] = [
    {
      id: 'exemptIncome',
      labelEn: 'Tax-exempt income (separate from taxable total)',
      labelBn: 'কর অব্যাহতিপ্রাপ্ত আয় (করযোগ্য মোট থেকে পৃথক)',
      before: exemptIncomeBefore,
      after: exemptIncomeAfter,
    },
    {
      id: 'foreignTaxPaid',
      labelEn: 'Foreign tax paid (separate from domestic TDS)',
      labelBn: 'বিদেশে পরিশোধিত কর (দেশীয় টিডিএস থেকে পৃথক)',
      before: foreignTaxBefore,
      after: foreignTaxAfter,
    },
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

  const primaryIncomeBefore = sumIndividualHeads(draft.original.heads);
  const primaryIncomeAfter = sumIndividualHeads(draft.amendedHeads);
  const supplementaryIncomeBefore = sumSupplementaryHeads(origSup);
  const supplementaryIncomeAfter = sumSupplementaryHeads(amendedSup);
  const totalIncomeBefore = primaryIncomeBefore + supplementaryIncomeBefore;
  const totalIncomeAfter = primaryIncomeAfter + supplementaryIncomeAfter;
  const changedCount = rows.filter((row) => row.changed).length;

  return {
    rows,
    primaryIncomeBefore,
    primaryIncomeAfter,
    primaryIncomeDelta: primaryIncomeAfter - primaryIncomeBefore,
    supplementaryIncomeBefore,
    supplementaryIncomeAfter,
    supplementaryIncomeDelta: supplementaryIncomeAfter - supplementaryIncomeBefore,
    totalIncomeBefore,
    totalIncomeAfter,
    totalIncomeDelta: totalIncomeAfter - totalIncomeBefore,
    exemptIncomeBefore,
    exemptIncomeAfter,
    exemptIncomeDelta: exemptIncomeAfter - exemptIncomeBefore,
    changedCount,
  };
}

interface PersistedIndividualRevisionStore {
  readonly version: 1;
  readonly drafts: Readonly<Record<string, IndividualRevisionDraft>>;
}

type RevisionStoreForMutation = {
  version: 1;
  drafts: Record<string, unknown>;
  [key: string]: unknown;
};

function readRevisionStoreForMutation(storage: Pick<Storage, 'getItem'>): RevisionStoreForMutation {
  const raw = storage.getItem(INDIVIDUAL_REVISED_RETURN_STORAGE_KEY);
  if (raw === null) {
    return { version: 1, drafts: {} };
  }
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Unrecognized revision storage');
  }
  const store = parsed as Record<string, unknown>;
  if (store['version'] !== 1 || !store['drafts'] || typeof store['drafts'] !== 'object' || Array.isArray(store['drafts'])) {
    throw new Error('Unrecognized revision storage');
  }
  return store as RevisionStoreForMutation;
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

function hasUnrecognizedRevisionAtKey(drafts: Record<string, unknown>, key: string): boolean {
  if (!Object.hasOwn(drafts, key)) {
    return false;
  }
  const existing = drafts[key];
  return !isIndividualDraftShape(existing) || existing.key !== key;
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
    const existing = readRevisionStoreForMutation(storage);
    if (hasUnrecognizedRevisionAtKey(existing.drafts, draft.key)) {
      return { ok: false, error: 'The existing revision draft is unrecognized and was preserved.' };
    }
    const prior = existing.drafts[draft.key];
    if (isIndividualDraftShape(prior) && (
      prior.assessmentYear !== draft.assessmentYear ||
      prior.original.originalReturnRef !== draft.original.originalReturnRef ||
      prior.original.taxpayerTin !== draft.original.taxpayerTin
    )) {
      return { ok: false, error: 'A different revision draft already uses this key and was preserved.' };
    }
    const next: RevisionStoreForMutation = {
      ...existing,
      drafts: {
        ...existing.drafts,
        [draft.key]: draft,
      },
    };
    storage.setItem(INDIVIDUAL_REVISED_RETURN_STORAGE_KEY, JSON.stringify(next));
    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not save revision draft. Existing saved data was preserved.' };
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
    const existing = readRevisionStoreForMutation(storage);
    if (hasUnrecognizedRevisionAtKey(existing.drafts, key)) {
      return { ok: false, error: 'The existing revision draft is unrecognized and was preserved.' };
    }
    const nextDrafts = { ...existing.drafts };
    delete nextDrafts[key];
    const next: RevisionStoreForMutation = {
      ...existing,
      drafts: nextDrafts,
    };
    storage.setItem(INDIVIDUAL_REVISED_RETURN_STORAGE_KEY, JSON.stringify(next));
    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not delete revision draft. Existing saved data was preserved.' };
  }
}

function hasNonEmptyInput(value: unknown): boolean {
  return (typeof value === 'number' && Number.isFinite(value)) || (typeof value === 'string' && value.trim() !== '');
}

function safeNum(value: unknown): number {
  const parsed = sanitizeAmount(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Mirrors Rev10's declared draft amount across all 13 Capital Gain categories.
 * Note: reflects user-entered local prototype values only — does NOT certify statutory tax treatment.
 */
function computeRev10CapitalGainDraftAmount(item: Record<string, unknown>): number {
  const type = String(item['type'] ?? '');
  if (type === 'Signing Money/Other benefits from the Developer' && hasNonEmptyInput(item['grossAmount'])) {
    return safeNum(item['grossAmount']);
  }
  if (
    type === 'Value of Flat/Apartment/Floor Space/Any other non-cash benefits etc.' &&
    hasNonEmptyInput(item['propertyReceivedValue'])
  ) {
    return safeNum(item['propertyReceivedValue']) - safeNum(item['acquisitionCost']);
  }
  if (type === 'Gain subject to reduced tax rate' && hasNonEmptyInput(item['saleProceeds'])) {
    return (
      safeNum(item['saleProceeds']) -
      safeNum(item['acquisitionCost']) -
      safeNum(item['relatedExpenses']) -
      safeNum(item['exemptIncome'])
    );
  }
  if (
    (type === 'Transfer of share of listed Company (Director/Sponsor/Placement Shareholder)' ||
      type === 'Transfer of share of not-listed Company/Private Limited Company' ||
      type === 'Transfer of business or undertaking' ||
      type === 'Transfer of personal effects (Gold, Silver, Gems, Diamond, Coin, Metal, Ornament)' ||
      type === 'Transfer of valuable assets (Painting, Antiques, Club Membership)' ||
      type === 'Other capital gain') &&
    hasNonEmptyInput(item['saleProceeds'])
  ) {
    return safeNum(item['saleProceeds']) - safeNum(item['acquisitionCost']) - safeNum(item['relatedExpenses']);
  }
  if (type === 'Transfer of share of listed Company (Individual)' && hasNonEmptyInput(item['grossRealized'])) {
    return safeNum(item['grossRealized']) - safeNum(item['relatedExpenses']);
  }
  if (
    type === 'Compensation against property acquisition' &&
    (hasNonEmptyInput(item['saleProceeds']) || hasNonEmptyInput(item['acquisitionCost']))
  ) {
    return safeNum(item['saleProceeds']) - safeNum(item['acquisitionCost']);
  }
  if (
    (type === 'Transfer of property (Land Only)' || type === 'Transfer of property (House/Apartment)') &&
    (hasNonEmptyInput(item['saleProceeds']) || hasNonEmptyInput(item['acquisitionCost']) || hasNonEmptyInput(item['excessAmount']))
  ) {
    return safeNum(item['saleProceeds']) - safeNum(item['acquisitionCost']) + safeNum(item['excessAmount']);
  }
  const fallback = item['taxableIncome'] || item['gain'] || item['grossAmount'] || item['amount'];
  return safeNum(fallback);
}

const AGRI_U41_TYPE = 'Failure of deduction, collection or Payment of Source Tax [U/S 41(6)]';
const BIZ_U56_TYPE = 'Failure of deduction, collection or Payment of Source Tax [U/S 56]';

export function isRev10AgricultureU41Liability(item: Record<string, unknown>): boolean {
  return item['type'] === 'Special Agricultural Income' && item['specialType'] === AGRI_U41_TYPE;
}

export function isRev10BusinessU56Liability(item: Record<string, unknown>): boolean {
  return (
    item['businessCategory'] === 'Special Business Income' &&
    (item['specialBusinessType'] === BIZ_U56_TYPE || item['specialType'] === BIZ_U56_TYPE)
  );
}

/**
 * Mirrors Rev10 Agriculture displayed draft calculations (evidenced in eReturn audit v119):
 * - Special Agricultural Income U/S 41(6) is a source-tax failure liability (not income -> 0).
 * - Special Sale of Capital Asset / Insurance: max(0, min(proceeds, cost) - WDV) when inputs exist.
 * - Production of Tea or Rubber: 60% of net income (Math.round(net * 0.6)) when sales/cost exist.
 * - Cultivation / Farming / Other: sales - cost - (maintainBooks === 'Yes' ? otherAllowableDeduction : 0).
 */
export function computeRev10AgricultureDraftAmount(item: Record<string, unknown>): number {
  if (isRev10AgricultureU41Liability(item)) {
    return 0;
  }
  const type = typeof item['type'] === 'string' ? item['type'] : '';
  const specialType = typeof item['specialType'] === 'string' ? item['specialType'] : '';
  if (
    type === 'Special Agricultural Income' &&
    (specialType === 'Sale of Capital Asset' || specialType === 'Insurance/Salvage/Compensation Receipt')
  ) {
    if (
      hasNonEmptyInput(item['salesProceed']) ||
      hasNonEmptyInput(item['costOfAcquisition']) ||
      hasNonEmptyInput(item['writtenDownValue'])
    ) {
      const disposalNet =
        Math.min(safeNum(item['salesProceed']), safeNum(item['costOfAcquisition'])) -
        safeNum(item['writtenDownValue']);
      return Object.is(disposalNet, -0) ? 0 : disposalNet;
    }
    return safeNum(item['agriculturalIncome']);
  }
  const hasInputs = hasNonEmptyInput(item['salesProceed']) || hasNonEmptyInput(item['costOfProduction']);
  if (hasInputs) {
    const net =
      safeNum(item['salesProceed']) -
      safeNum(item['costOfProduction']) -
      (item['maintainBooks'] === 'Yes' ? safeNum(item['otherAllowableDeduction']) : 0);
    if (type === 'Production of Tea or Rubber') {
      return Math.round(net * 0.6);
    }
    return net;
  }
  if (type === 'Production of Tea or Rubber') {
    return safeNum(item['agriculturalIncome'] || item['netIncome'] || item['amount']);
  }
  return safeNum(item['netIncome'] || item['agriculturalIncome'] || item['salesProceed'] || item['amount']);
}

/**
 * Mirrors Rev10 Business live calculation (evidenced in eReturn audit v119):
 * turnover - costOfGoodsSold - (admin + selling + other + financial + depreciation + amortization).
 */
export function computeRev10BusinessDraftAmount(item: Record<string, unknown>): number {
  if (isRev10BusinessU56Liability(item)) {
    return 0;
  }
  const inputKeys = [
    'turnover',
    'costOfGoodsSold',
    'administrativeExpenses',
    'sellingExpenses',
    'otherExpenses',
    'financialExpenses',
    'depreciation',
    'amortization',
  ];
  let base: number;
  if (inputKeys.some((k) => hasNonEmptyInput(item[k]))) {
    const gross = safeNum(item['turnover']) - safeNum(item['costOfGoodsSold']);
    const expenses =
      safeNum(item['administrativeExpenses']) +
      safeNum(item['sellingExpenses']) +
      safeNum(item['otherExpenses']) +
      safeNum(item['financialExpenses']) +
      safeNum(item['depreciation']) +
      safeNum(item['amortization']);
    base = gross - expenses;
  } else {
    base = safeNum(item['netIncome'] || item['businessIncome'] || item['grossAmount'] || item['amount']);
  }
  return item['businessCategory'] === 'Income Subject to Reduced Tax Rate'
    ? base - safeNum(item['exemptIncome'])
    : base;
}

/** Reconcile the two house-property uses while honoring entered deductions, ownership share, and legacy totals. */
export function computeRev10RentDraftAmount(item: Record<string, unknown>): number {
  const isOtherProperty = String(item['propertyType'] ?? 'House Property') === 'Other Property';
  if (!isOtherProperty && item['rentLegacyRetainTotal'] !== true) {
    const fields = ['AnnualRent', 'RentReceived', 'ChargePaidByTenant', 'VacancyAllowance'];
    const keys = ['residential', 'commercial'].flatMap((side) => fields.map((field) => side + field));
    if (keys.some((key) => hasNonEmptyInput(item[key]))) {
      const total = (side: string) =>
        Math.max(safeNum(item[side + 'AnnualRent']), safeNum(item[side + 'RentReceived'])) +
        safeNum(item[side + 'ChargePaidByTenant']) - safeNum(item[side + 'VacancyAllowance']);
      const gross = total('residential') + total('commercial');
      const deductions = hasNonEmptyInput(item['allowableDeduction'])
        ? safeNum(item['allowableDeduction'])
        : safeNum(item['insurancePremium']) +
          safeNum(item['loanInterest']) +
          safeNum(item['municipalTax']) +
          safeNum(item['repairCollections']) +
          safeNum(item['preRentalInterest']) +
          safeNum(item['otherDeduction']);
      let net = gross - deductions;
      if (item['soleOwner'] === 'No' && hasNonEmptyInput(item['ownershipShare'])) {
        const share = Math.max(0, Math.min(100, safeNum(item['ownershipShare'])));
        net = Math.round(net * (share / 100) * 100) / 100;
      }
      return Object.is(net, -0) ? 0 : net;
    }
  }
  const first = item['netTotalRent'] ?? item['netIncome'] ?? item['annualRent'] ?? item['amount'];
  return safeNum(first);
}


const REV10_EXEMPT_NET_CALC_TYPES = new Set<string>([
  'Income from Old Home',
  'Universal Pension Scheme',
  'Other Exemption under 6th Schedule Part 1',
  'Exemption by SRO',
]);

/**
 * Mirrors Rev10 `rEntryGross('exempt', e)` 1:1.
 */
export function computeRev10ExemptDraftAmount(item: Record<string, unknown>): number {
  const type = typeof item['type'] === 'string' && item['type'].trim() ? item['type'] : 'Foreign Remittance';
  if (REV10_EXEMPT_NET_CALC_TYPES.has(type)) {
    const grossKey = type === 'Universal Pension Scheme' ? 'grossInterest' : 'grossIncome';
    if (hasNonEmptyInput(item[grossKey]) || hasNonEmptyInput(item['relatedExpenses'])) {
      const net = safeNum(item[grossKey]) - safeNum(item['relatedExpenses']);
      return Object.is(net, -0) ? 0 : net;
    }
  }
  return safeNum(item['amount']);
}

export interface LocalIndividualRegularSummary {
  readonly contextKey: string;
  readonly assessmentYear: string;
  readonly taxpayerName: string;
  readonly taxpayerTin: string;
  readonly heads: IndividualHeadAmounts;
  /** Exact signed net head totals preserving legitimate negative losses across all heads. */
  readonly signedHeads: IndividualHeadAmounts;
  /** Positive loss magnitudes recorded per head (0 when no loss entry exists). */
  readonly headLosses: IndividualHeadAmounts;
  /** Active supplementary taxable heads (`firm`, `aop`, `spouseMinor`, Resident `foreign`, `voluntary`). */
  readonly supplementaryHeads: IndividualSupplementaryAmounts;
  /** Active tax-exempt income (`exempt === 'Yes'`), strictly separate from taxable heads. */
  readonly exemptIncome: number;
  /** Foreign tax paid reported under active Resident foreign income, kept separate from domestic TDS. */
  readonly foreignTaxPaid: number;
  readonly tds: number;
  readonly investmentRebateBase: number;
  readonly expenditureTotal: number;
  readonly netAssetsTotal: number;
}

const REV10_ASSET_SECTIONS = new Set<string>([
  'businessCapital',
  'directorShares',
  'otherBusinessCapital',
  'partnershipCapital',
  'nonAgriculturalProperty',
  'agriculturalProperty',
  'sharesDebentures',
  'sanchayapatra',
  'fdr',
  'dps',
  'loansGiven',
  'providentFunds',
  'motorVehicle',
  'preciousItems',
  'householdGoods',
  'cash',
  'otherFinancialAssets',
]);

const REV10_LIABILITY_SECTIONS = new Set<string>([
  'outsideBusinessLiabilities',
  'nonInstitutionalLiabilities',
  'otherLiabilities',
]);

function computeRev10AssetRowAmount(sectionKey: string, row: Record<string, unknown>): number {
  if (sectionKey === 'businessCapital' || sectionKey === 'otherBusinessCapital') {
    return hasNonEmptyInput(row['businessCapital'])
      ? safeNum(row['businessCapital'])
      : safeNum(row['totalBusinessAssets']) - safeNum(row['businessLiabilities']);
  }
  if (sectionKey === 'directorShares') return safeNum(row['shareValue']);
  if (sectionKey === 'partnershipCapital') return safeNum(row['capital']);
  if (sectionKey === 'nonAgriculturalProperty' || sectionKey === 'agriculturalProperty') {
    return hasNonEmptyInput(row['endingCost'])
      ? safeNum(row['endingCost'])
      : safeNum(row['beginningCost']);
  }
  if (sectionKey === 'sharesDebentures') return safeNum(row['value']);
  if (sectionKey === 'cash') return safeNum(row['cashInHand']) + safeNum(row['cashAtBank']);
  if (REV10_LIABILITY_SECTIONS.has(sectionKey)) return safeNum(row['liabilityAmount']);
  return safeNum(row['assetValue']);
}

export function computeRev10NetAssetsTotal(assets: unknown): number {
  if (!assets || typeof assets !== 'object') {
    return 0;
  }
  let grossWealth = 0;
  let totalLiabilities = 0;
  for (const [sectionKey, rawRows] of Object.entries(assets as Record<string, unknown>)) {
    if (!Array.isArray(rawRows)) continue;
    for (const row of rawRows) {
      if (!row || typeof row !== 'object') continue;
      const amt = computeRev10AssetRowAmount(sectionKey, row as Record<string, unknown>);
      if (REV10_ASSET_SECTIONS.has(sectionKey)) {
        grossWealth += amt;
      } else if (REV10_LIABILITY_SECTIONS.has(sectionKey)) {
        totalLiabilities += amt;
      }
    }
  }
  const net = grossWealth - totalLiabilities;
  return Object.is(net, -0) ? 0 : net;
}

const REV10_REBATE_NAMES: readonly string[] = [
  'Life Insurance Premium',
  'Deposit Pension Scheme (DPS)',
  'Approved Sanchayapatra and Other Government Securities',
  'Unit Certificate / Mutual Fund / ETF / Joint Investment Scheme',
  'Listed Stocks or Shares',
  'General Provident Fund (GPF)',
  'Recognized Provident Fund (RPF)',
  'Approved Superannuation Fund',
  'Approved Benevolent Fund & Group Insurance Premium',
  'Zakat Fund',
  'Universal Pension Scheme',
  'Other investment under Sixth Schedule Part 3',
  'Investment under SRO',
];

const REV10_INLINE_CLAIM_CATEGORIES = new Set<string>([
  'capitalGain',
  'financialAssets',
  'otherSources',
]);

function rev10SourceType(item: Record<string, unknown>): string {
  return String(item['type'] ?? item['businessCategory'] ?? item['propertyType'] ?? '');
}

function rev10InlineClaimPurpose(cat: string, item: Record<string, unknown>): string {
  const type = String(item['type'] ?? '');
  if (cat === 'capitalGain' && type === 'Signing Money/Other benefits from the Developer') {
    return 'Signing Money [ Section-115]';
  }
  if (cat === 'financialAssets' && type === 'Dividend (Any kind)') {
    return 'Dividend [ Section-117]';
  }
  if (cat === 'financialAssets' && type === 'Interest/Profit (Bank/FI)') {
    return 'Bank/FI Interest/Profit';
  }
  if (cat === 'otherSources' && type === 'Royalty') {
    return 'Royalties [ Section-91]';
  }
  if (cat === 'otherSources' && type === 'Fees for Technical Services') {
    return 'Service Payment';
  }
  return '';
}

function rev10SavedLedgerClaims(item: Record<string, unknown>): Array<Record<string, unknown>> {
  const rawList = item['ledgerClaims'];
  if (!Array.isArray(rawList)) {
    return [];
  }
  const curType = rev10SourceType(item);
  const out: Array<Record<string, unknown>> = [];
  for (const row of rawList) {
    if (!row || typeof row !== 'object') continue;
    const saved = (row as Record<string, unknown>)['saved'];
    if (!saved || typeof saved !== 'object') continue;
    const savedObj = saved as Record<string, unknown>;
    if (!hasNonEmptyInput(savedObj['amount'])) continue;
    const amt = sanitizeAmount(savedObj['amount']);
    if (!Number.isFinite(amt) || amt < 0) continue;
    if (Object.hasOwn(savedObj, 'sourceType') && String(savedObj['sourceType'] ?? '') !== curType) {
      continue;
    }
    out.push(savedObj);
  }
  return out;
}

/**
 * Mirrors Rev10's exact creditable source-tax calculation:
 * - Agriculture u/s 41(6) liability is never credited (0).
 * - Saved inline claim snapshots stay intact when declared TDS changes.
 * - Bank/FI interest propagates declared TDS when no saved claim/extra documents exist.
 * - Additional saved ledgerClaims replace manual TDS without double-counting exact duplicates of inline claims.
 * - Source-type changes exclude saved claims belonging to an earlier type.
 */
export function computeRev10EntryCreditableTds(cat: string, item: Record<string, unknown>): number {
  if (cat === 'agriculture' && isRev10AgricultureU41Liability(item)) {
    return 0;
  }
  if (cat === 'business' && isRev10BusinessU56Liability(item)) {
    return 0;
  }
  const purpose = REV10_INLINE_CLAIM_CATEGORIES.has(cat) ? rev10InlineClaimPurpose(cat, item) : '';
  const claimRaw = item['claim'];
  const claim = claimRaw && typeof claimRaw === 'object' ? (claimRaw as Record<string, unknown>) : null;
  const claimMatches = Boolean(
    claim &&
    (!claim['purpose'] || String(claim['purpose']) === purpose) &&
    (!claim['incomeType'] || String(claim['incomeType']) === String(item['type'] ?? '')),
  );
  const extraSaved = rev10SavedLedgerClaims(item);

  const baseCredit = (() => {
    if (purpose) {
      if (claim) {
        return claimMatches ? Math.max(0, safeNum(claim['claimedAmount'])) : 0;
      }
      if (
        cat === 'financialAssets' &&
        String(item['type'] ?? '') === 'Interest/Profit (Bank/FI)' &&
        extraSaved.length === 0 &&
        hasNonEmptyInput(item['tds'])
      ) {
        return Math.max(0, safeNum(item['tds']));
      }
      return 0;
    }
    const chosen = [item['tds'], item['sourceTax'], item['taxDeducted']].find(hasNonEmptyInput);
    return chosen !== undefined ? Math.max(0, safeNum(chosen)) : 0;
  })();

  if (extraSaved.length === 0) {
    return baseCredit;
  }

  const legacy = claim && purpose ? baseCredit : 0;
  let extraTotal = 0;
  let dupTotal = 0;
  const claimRef = claimMatches ? String(claim?.['reference'] ?? '').trim().toLowerCase() : '';
  const claimDocType = claimMatches ? String(claim?.['documentType'] ?? '') : '';

  for (const saved of extraSaved) {
    const amt = Math.max(0, safeNum(saved['amount']));
    extraTotal += amt;
    if (
      claimRef &&
      claimDocType &&
      String(saved['documentType'] ?? '') === claimDocType &&
      String(saved['reference'] ?? '').trim().toLowerCase() === claimRef
    ) {
      dupTotal += amt;
    }
  }
  return Math.max(0, legacy + extraTotal - dupTotal);
}

function sec86DocFamily(dt: string): string {
  const s = dt.trim().toLowerCase();
  if (!s) return '';
  if (s === 'certificate' || s === 'tds certificate') return 'certificate';
  if (s === 'challan' || s === 'tds challan') return 'challan';
  if (s === 'ibas++') return 'ibas++';
  return '';
}

function normalizeSec86ProofIdentity(raw: Record<string, unknown>): string {
  const ay = String(raw['assessmentYear'] ?? raw['ay'] ?? '').trim().toLowerCase();
  const docTypeRaw = String(raw['documentType'] ?? raw['docType'] ?? raw['purpose'] ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  const docKey = sec86DocFamily(docTypeRaw) || docTypeRaw;
  const authority = String(raw['authority'] ?? raw['depositingAuthority'] ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  const date = String(raw['date'] ?? raw['paymentDate'] ?? '').trim().toLowerCase();
  const ref = String(raw['reference'] ?? raw['ref'] ?? raw['challanNo'] ?? raw['certificateNo'] ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '');
  if (ref) {
    return `${ay}::${docKey}::${authority}::${ref}::${date}`;
  }
  if (authority || date) {
    return `${ay}::${docKey}::${authority}::::${date}`;
  }
  return '';
}

function sec86ProofMatchesSeen(seenList: readonly Record<string, unknown>[], candidate: Record<string, unknown>): boolean {
  const parts = (raw: Record<string, unknown>) => ({
    ay: String(raw['assessmentYear'] ?? raw['ay'] ?? '').trim().toLowerCase(),
    dt: String(raw['documentType'] ?? raw['docType'] ?? raw['purpose'] ?? '').trim().toLowerCase().replace(/\s+/g, ' '),
    au: String(raw['authority'] ?? raw['depositingAuthority'] ?? '').trim().toLowerCase().replace(/\s+/g, ' '),
    rf: String(raw['reference'] ?? raw['ref'] ?? raw['challanNo'] ?? raw['certificateNo'] ?? '').trim().toLowerCase().replace(/\s+/g, ''),
    da: String(raw['date'] ?? raw['paymentDate'] ?? '').trim().toLowerCase(),
  });
  const pb = parts(candidate);
  if (!pb.rf && !pb.au && !pb.da) return false;
  return seenList.some((existing) => {
    const pa = parts(existing);
    if (!pa.rf && !pa.au && !pa.da) return false;
    if (pa.ay && pb.ay && pa.ay !== pb.ay) return false;
    const fa = sec86DocFamily(pa.dt);
    const fb = sec86DocFamily(pb.dt);
    if (fa && fb && fa !== fb) return false;
    if (!fa && !fb && pa.dt && pb.dt && pa.dt !== pb.dt) return false;
    if (pa.rf && pb.rf) {
      if (pa.rf !== pb.rf) return false;
      if (pa.au && pb.au && pa.au !== pb.au) return false;
      if (pa.da && pb.da && pa.da !== pb.da) return false;
      return true;
    }
    if (!pa.rf && !pb.rf) {
      return Boolean((pa.au || pa.da) && pa.au === pb.au && pa.da === pb.da);
    }
    return false;
  });
}

function computeDedupedRev10EntryCreditableTds(
  cat: string,
  item: Record<string, unknown>,
  seenProofs: Record<string, unknown>[],
  assessmentYear: string,
): number {
  if (cat === 'agriculture' && isRev10AgricultureU41Liability(item)) {
    return 0;
  }
  if (cat === 'business' && isRev10BusinessU56Liability(item)) {
    return 0;
  }
  const claimRaw = item['claim'];
  const claim = claimRaw && typeof claimRaw === 'object' ? (claimRaw as Record<string, unknown>) : null;
  const purpose = REV10_INLINE_CLAIM_CATEGORIES.has(cat) ? rev10InlineClaimPurpose(cat, item) : '';
  const claimMatches = Boolean(
    claim &&
    (!claim['purpose'] || String(claim['purpose']) === purpose) &&
    (!claim['incomeType'] || String(claim['incomeType']) === String(item['type'] ?? '')),
  );
  const extraSaved = rev10SavedLedgerClaims(item);
  const hasInlineProof = Boolean(claim && claimMatches);
  if (!hasInlineProof && extraSaved.length === 0) {
    return computeRev10EntryCreditableTds(cat, item);
  }

  let total = 0;
  if (hasInlineProof && claim) {
    const capCandidates = [claim['documentAmount'], claim['ledgerAvailable']]
      .filter(hasNonEmptyInput)
      .map((v) => Math.max(0, safeNum(v)));
    const rawAmt = Math.max(0, safeNum(claim['claimedAmount']));
    const amt = capCandidates.length > 0 ? Math.min(rawAmt, ...capCandidates) : rawAmt;
    const proof = { ...claim, assessmentYear: claim['assessmentYear'] ?? assessmentYear };
    const key = normalizeSec86ProofIdentity(proof);
    if (!key || !sec86ProofMatchesSeen(seenProofs, proof)) {
      if (key) seenProofs.push(proof);
      total += amt;
    }
  }
  for (const saved of extraSaved) {
    const capCandidates = [saved['documentAmount'], saved['ledgerAvailable']]
      .filter(hasNonEmptyInput)
      .map((v) => Math.max(0, safeNum(v)));
    const rawAmt = Math.max(0, safeNum(saved['amount']));
    const amt = capCandidates.length > 0 ? Math.min(rawAmt, ...capCandidates) : rawAmt;
    const proof = { ...saved, assessmentYear: saved['assessmentYear'] ?? assessmentYear };
    const key = normalizeSec86ProofIdentity(proof);
    if (!key || !sec86ProofMatchesSeen(seenProofs, proof)) {
      if (key) seenProofs.push(proof);
      total += amt;
    }
  }
  return total;
}

const REV10_SOURCE_PAYMENT_KINDS = new Set<string>(['importSource', 'vehicleSource', 'otherSource']);

function computeRev10PaymentSourceTax(
  payment: unknown,
  seenProofs: Record<string, unknown>[],
  assessmentYear: string,
): number {
  if (!payment || typeof payment !== 'object') {
    return 0;
  }
  const items = (payment as Record<string, unknown>)['ledgerItems'];
  if (!Array.isArray(items)) {
    return 0;
  }
  let total = 0;
  for (const raw of items) {
    if (!raw || typeof raw !== 'object') continue;
    const rec = raw as Record<string, unknown>;
    if (!REV10_SOURCE_PAYMENT_KINDS.has(String(rec['kind'] ?? ''))) continue;
    const saved = rec['saved'];
    if (!saved || typeof saved !== 'object') continue;
    const savedObj = saved as Record<string, unknown>;
    const proof = { ...savedObj, assessmentYear: savedObj['assessmentYear'] ?? assessmentYear };
    const key = normalizeSec86ProofIdentity(proof);
    if (key && sec86ProofMatchesSeen(seenProofs, proof)) continue;
    if (key) seenProofs.push(proof);
    const capCandidates = [savedObj['documentAmount'], savedObj['ledgerAvailable']]
      .filter(hasNonEmptyInput)
      .map((v) => Math.max(0, safeNum(v)));
    const rawAmt = sanitizeAmount(savedObj['amount']);
    const amt = Number.isFinite(rawAmt) && rawAmt > 0
      ? (capCandidates.length > 0 ? Math.min(rawAmt, ...capCandidates) : rawAmt)
      : 0;
    if (amt > 0) {
      total += amt;
    }
  }
  return total;
}

function deepCloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/**
 * Extracts summary figures from a single Rev10 individual context using exact Rev10/Ledger rules.
 */
export function extractIndividualSummaryFromRegularContext(
  contextKey: string,
  rawCtx: Record<string, unknown>,
): LocalIndividualRegularSummary {
  const ctx = rawCtx as {
    assessment?: {
      year?: string;
      taxable?: string;
      investmentRebateClaim?: string;
      heads?: string[];
      taxpayerName?: string;
      tin?: string;
    };
    entries?: Record<string, Array<Record<string, unknown>>>;
    rebateEnabled?: string[];
    rebates?: Record<string, Array<Record<string, unknown>>>;
    expenditure?: Record<string, Record<string, { amount?: unknown }>>;
    assets?: Record<string, Array<Record<string, unknown>>>;
    payment?: Record<string, unknown>;
  };
  const keyParts = contextKey.split('|');
  const fallbackAy = keyParts[1] ?? '';
  const ay =
    typeof ctx.assessment?.year === 'string' && isValidAssessmentYear(ctx.assessment.year)
      ? ctx.assessment.year
      : fallbackAy;
  const taxpayerName = typeof ctx.assessment?.taxpayerName === 'string' ? ctx.assessment.taxpayerName.trim() : '';
  const taxpayerTin = typeof ctx.assessment?.tin === 'string' ? ctx.assessment.tin.replace(/\D/g, '') : '';
  const heads: Record<IndividualIncomeHeadKey, number> = { ...createZeroIndividualHeads() };
  const signedHeads: Record<IndividualIncomeHeadKey, number> = { ...createZeroIndividualHeads() };
  const headLosses: Record<IndividualIncomeHeadKey, number> = { ...createZeroIndividualHeads() };
  let tds = 0;
  const seenSec86Proofs: Record<string, unknown>[] = [];
  let reducedRateExemptIncome = 0;
  const entries = ctx.entries ?? {};
  const isNonTaxable = ctx.assessment?.taxable === 'No';
  const activeHeadSet = Array.isArray(ctx.assessment?.heads) ? new Set(ctx.assessment.heads) : null;
  for (const def of INDIVIDUAL_INCOME_HEAD_DEFS) {
    if (isNonTaxable || (activeHeadSet && !activeHeadSet.has(def.key))) {
      continue;
    }
    const list = Array.isArray(entries[def.key]) ? entries[def.key] : [];
    let headTotal = 0;
    let signedTotal = 0;
    let lossTotal = 0;
    for (const item of list) {
      if (!item || typeof item !== 'object') {
        continue;
      }
      let rawEntryTotal = 0;
      if (def.key === 'employment') {
        const allowanceRows = Array.isArray(item['addMoreAllowances']) ? item['addMoreAllowances'] : [];
        const allowanceTotal = allowanceRows.reduce(
          (sum: number, row: unknown) => sum + safeNum((row as Record<string, unknown> | null)?.['amount']),
          0,
        );
        const nonCashTotal =
          (item['nonCashRentFree'] ? safeNum(item['rentFreeValue']) : 0) +
          (item['nonCashConcessional']
            ? Math.max(0, safeNum(item['concessionalValue']) - safeNum(item['concessionalRentPaid']))
            : 0) +
          (item['nonCashOther'] ? safeNum(item['otherNonCashValue']) : 0);
        const empTotal =
          safeNum(item['basicSalary']) +
          safeNum(item['houseRentAllowance']) +
          safeNum(item['medicalAllowance']) +
          safeNum(item['conveyanceAllowance']) +
          safeNum(item['festivalBonus']) +
          safeNum(item['banglaNewYearAllowance']) +
          safeNum(item['salaryParticularsAmount']) +
          allowanceTotal +
          nonCashTotal;
        if (item['type'] === 'Salary Subject to Reduced Tax Rate') {
          const grossTotal =
            empTotal > 0
              ? empTotal
              : Math.max(0, safeNum(item['taxableIncome']) + safeNum(item['exemptIncome']));
          const ex = Math.max(0, safeNum(item['exemptIncome']));
          const tx = grossTotal >= ex ? grossTotal - ex : 0;
          rawEntryTotal = tx;
          reducedRateExemptIncome += ex;
        } else {
          rawEntryTotal =
            empTotal > 0
              ? empTotal
              : Math.max(0, safeNum(item['netIncome'] ?? item['taxableIncome'] ?? item['amount']));
        }
      } else if (def.key === 'rent') {
        rawEntryTotal = computeRev10RentDraftAmount(item);
      } else if (def.key === 'agriculture') {
        rawEntryTotal = computeRev10AgricultureDraftAmount(item);
      } else if (def.key === 'business') {
        rawEntryTotal = computeRev10BusinessDraftAmount(item);
        if (item['businessCategory'] === 'Income Subject to Reduced Tax Rate') {
          reducedRateExemptIncome += Math.max(0, safeNum(item['exemptIncome']));
        }
      } else if (def.key === 'capitalGain') {
        rawEntryTotal = computeRev10CapitalGainDraftAmount(item);
        if (String(item['type'] ?? '') === 'Gain subject to reduced tax rate') {
          reducedRateExemptIncome += Math.max(0, safeNum(item['exemptIncome']));
        }
      } else if (def.key === 'financialAssets') {
        const type = String(item['type'] ?? '');
        if (type === 'Securities Subject to Reduced Tax Rate' || type === 'Income Subject to Reduced Tax Rate') {
          const grossKey = type === 'Securities Subject to Reduced Tax Rate' ? 'grossInterest' : 'grossAmountReceived';
          if ([grossKey, 'relatedExpenses', 'exemptIncome'].some((k) => hasNonEmptyInput(item[k]))) {
            rawEntryTotal =
              safeNum(item[grossKey]) - safeNum(item['relatedExpenses']) - safeNum(item['exemptIncome']);
          } else {
            rawEntryTotal = safeNum(item['taxableIncome'] || item['interestIncome'] || item['netIncome']);
          }
          reducedRateExemptIncome += Math.max(0, safeNum(item['exemptIncome']));
        } else {
          const netRaw = item['netIncome'];
          if (hasNonEmptyInput(netRaw)) {
            rawEntryTotal = safeNum(netRaw);
          } else {
            const grossRaw =
              item['grossInterest'] ??
              item['grossDividendAmount'] ??
              item['grossAmountReceived'] ??
              item['grossAmount'] ??
              item['amount'];
            const expRaw = item['relatedFeesCharges'] ?? item['relatedExpenses'] ?? item['relatedExpense'];
            rawEntryTotal = safeNum(grossRaw) - safeNum(expRaw);
          }
        }
      } else {
        const type = String(item['type'] ?? '');
        if (type === 'Joint Venture/Profit Share') {
          rawEntryTotal = safeNum(item['shareOfProfit']);
        } else if (
          type === 'Payment from WPPF' ||
          type === 'Lottery, Puzzle, Card Game/Online Game, or Similar'
        ) {
          rawEntryTotal = safeNum(item['grossAmountReceived']);
        } else {
          const netRaw = item['netIncome'];
          const netVal = hasNonEmptyInput(netRaw)
            ? safeNum(netRaw)
            : safeNum(item['grossAmountReceived'] ?? item['grossAmount'] ?? item['amount']) -
              safeNum(item['relatedExpenses'] ?? item['relatedExpense']);
          rawEntryTotal =
            type === 'Income Subject to Reduced Tax Rate' ? netVal - safeNum(item['exemptIncome']) : netVal;
          if (type === 'Income Subject to Reduced Tax Rate') {
            reducedRateExemptIncome += Math.max(0, safeNum(item['exemptIncome']));
          }
        }
      }
      if (Number.isFinite(rawEntryTotal)) {
        signedTotal += rawEntryTotal;
        if (rawEntryTotal < 0) {
          lossTotal += Math.abs(rawEntryTotal);
          if (def.key === 'business' || def.key === 'agriculture') {
            headTotal += rawEntryTotal;
          }
        } else if (rawEntryTotal > 0) {
          headTotal += rawEntryTotal;
        }
      }
      const entryTds = computeDedupedRev10EntryCreditableTds(def.key, item, seenSec86Proofs, ay);
      if (Number.isFinite(entryTds) && entryTds > 0) {
        tds += entryTds;
      }
    }
    heads[def.key] = Object.is(headTotal, -0) ? 0 : headTotal;
    signedHeads[def.key] = Object.is(signedTotal, -0) ? 0 : signedTotal;
    headLosses[def.key] = Object.is(lossTotal, -0) ? 0 : lossTotal;
  }

  // Active supplementary taxable heads (firm, aop, spouseMinor, foreign when Resident, voluntary)
  // exclude their amounts and TDS when taxable === 'No' or when their toggle is unchecked.
  const supplementaryHeads: Record<IndividualSupplementaryHeadKey, number> = {
    ...createZeroIndividualSupplementaryHeads(),
  };
  let foreignTaxPaid = 0;
  let exemptIncome = reducedRateExemptIncome;
  const assessmentObj = ctx.assessment as Record<string, unknown> | undefined;
  const isNonResident = assessmentObj?.['resident'] === 'Non Resident';

  if (!isNonTaxable) {
    const activeSupplementaryHeads: Array<[IndividualSupplementaryHeadKey, boolean]> = [
      ['firm', Boolean(assessmentObj?.['firm'])],
      ['aop', Boolean(assessmentObj?.['aop'])],
      ['spouseMinor', Boolean(assessmentObj?.['spouseMinor'])],
      ['foreign', Boolean(assessmentObj?.['foreign']) && !isNonResident],
      ['voluntary', Boolean(assessmentObj?.['voluntary'])],
    ];
    for (const [supKey, isEnabled] of activeSupplementaryHeads) {
      if (!isEnabled) continue;
      const list = Array.isArray(entries[supKey]) ? entries[supKey] : [];
      let supTotal = 0;
      for (const item of list) {
        if (!item || typeof item !== 'object') continue;
        let entryGross = 0;
        if (supKey === 'firm' || supKey === 'aop') {
          entryGross = safeNum(item['shareOfIncome']);
        } else if (supKey === 'spouseMinor') {
          entryGross = safeNum(item['amount']);
        } else if (supKey === 'foreign') {
          entryGross = safeNum(item['grossForeignIncome']);
          const fxTax = safeNum(item['foreignTaxPaid']);
          if (Number.isFinite(fxTax) && fxTax > 0) {
            foreignTaxPaid += fxTax;
          }
        } else if (supKey === 'voluntary') {
          entryGross = safeNum(item['amountDisclosed']);
        }
        if (Number.isFinite(entryGross)) {
          supTotal += entryGross;
        }
        const entryTds = computeDedupedRev10EntryCreditableTds(supKey, item, seenSec86Proofs, ay);
        if (Number.isFinite(entryTds) && entryTds > 0) {
          tds += entryTds;
        }
      }
      supplementaryHeads[supKey] = Object.is(supTotal, -0) ? 0 : supTotal;
    }
  }

  // Tax-exempt income (`exempt`) is gated strictly by assessment.exempt === 'Yes'
  // (independent of assessment.taxable === 'No') and kept strictly separate from taxable totals.
  if (assessmentObj?.['exempt'] === 'Yes') {
    const exemptList = Array.isArray(entries['exempt']) ? entries['exempt'] : [];
    for (const item of exemptList) {
      if (!item || typeof item !== 'object') continue;
      const exAmt = computeRev10ExemptDraftAmount(item);
      if (Number.isFinite(exAmt)) {
        exemptIncome += exAmt;
      }
      const entryTds = computeDedupedRev10EntryCreditableTds('exempt', item, seenSec86Proofs, ay);
      if (Number.isFinite(entryTds) && entryTds > 0) {
        tds += entryTds;
      }
    }
  }

  tds += computeRev10PaymentSourceTax(ctx.payment, seenSec86Proofs, ay);
  // Genuine Rev10 v2 contexts declare their active heads. Preserve legacy summary-only
  // recovery for context shapes without that manifest, but use the canonical projection
  // for every full Individual return/revision.
  if (Array.isArray(ctx.assessment?.heads)) {
    tds = projectIndividualLedgerRows(rawCtx, ay)
      .filter(row => row.cat !== 'payment' || row.bucket === 'source')
      .reduce((sum, row) => sum + (row.included ?? 0), 0);
  }


  let investmentRebateBase = 0;
  const rebateNotClaimed = ctx.assessment?.investmentRebateClaim === 'No';
  const activeRebateSet = Array.isArray(ctx.rebateEnabled) ? new Set(ctx.rebateEnabled) : null;
  if (!rebateNotClaimed && ctx.rebates && typeof ctx.rebates === 'object') {
    for (const [idxKey, rows] of Object.entries(ctx.rebates)) {
      if (activeRebateSet) {
        const catName = REV10_REBATE_NAMES[Number(idxKey)];
        if (!catName || !activeRebateSet.has(catName)) continue;
      }
      if (!Array.isArray(rows)) continue;
      for (const row of rows) {
        if (!row || typeof row !== 'object') continue;
        const rawAmt =
          row['allowableAmount'] ??
          row['investmentAmount'] ??
          row['depositAmount'] ??
          row['premiumPaid'] ??
          row['contribution'] ??
          row['contributionAmount'] ??
          row['amount'];
        const amt = safeNum(rawAmt);
        if (amt > 0) investmentRebateBase += amt;
      }
    }
  }

  let expenditureTotal = 0;
  if (ctx.expenditure && typeof ctx.expenditure === 'object') {
    for (const group of Object.values(ctx.expenditure)) {
      if (!group || typeof group !== 'object') continue;
      for (const row of Object.values(group)) {
        const amt = safeNum(row?.amount);
        if (amt > 0) expenditureTotal += amt;
      }
    }
  }

  const netAssetsTotal = computeRev10NetAssetsTotal(ctx.assets);

  return {
    contextKey,
    assessmentYear: ay,
    taxpayerName,
    taxpayerTin,
    heads,
    signedHeads,
    headLosses,
    supplementaryHeads,
    exemptIncome: Object.is(exemptIncome, -0) ? 0 : exemptIncome,
    foreignTaxPaid: Object.is(foreignTaxPaid, -0) ? 0 : foreignTaxPaid,
    tds: Object.is(tds, -0) ? 0 : tds,
    investmentRebateBase,
    expenditureTotal,
    netAssetsTotal,
  };
}

function summaryToRevisionHeads(summary: LocalIndividualRegularSummary): IndividualHeadAmounts {
  return {
    employment: summary.heads.employment,
    rent: summary.heads.rent,
    agriculture: summary.signedHeads.agriculture,
    business: summary.signedHeads.business,
    capitalGain: summary.signedHeads.capitalGain,
    financialAssets: summary.heads.financialAssets,
    otherSources: summary.heads.otherSources,
  };
}

function summaryToRevisionSupplementaryHeads(
  summary: LocalIndividualRegularSummary,
): IndividualSupplementaryAmounts {
  return normalizeSupplementaryHeads(summary.supplementaryHeads);
}

export function hasLinkedRevisionCopySummaryChanged(
  draft: IndividualRevisionDraft,
  liveSummary: LocalIndividualRegularSummary,
): boolean {
  for (const def of INDIVIDUAL_INCOME_HEAD_DEFS) {
    const liveVal = isLossCapableHead(def.key)
      ? liveSummary.signedHeads[def.key]
      : liveSummary.heads[def.key];
    const draftVal = Number.isFinite(draft.amendedHeads[def.key]) ? draft.amendedHeads[def.key] : 0;
    if (liveVal !== draftVal) {
      return true;
    }
  }
  const draftSup = normalizeSupplementaryHeads(draft.amendedSupplementaryHeads);
  const liveSup = normalizeSupplementaryHeads(liveSummary.supplementaryHeads);
  for (const def of INDIVIDUAL_SUPPLEMENTARY_HEAD_DEFS) {
    if (liveSup[def.key] !== draftSup[def.key]) {
      return true;
    }
  }
  const draftExempt = Number.isFinite(draft.amendedExemptIncome) ? draft.amendedExemptIncome! : 0;
  if (liveSummary.exemptIncome !== draftExempt) {
    return true;
  }
  const draftForeignTax = Number.isFinite(draft.amendedForeignTaxPaid) ? draft.amendedForeignTaxPaid! : 0;
  if (liveSummary.foreignTaxPaid !== draftForeignTax) {
    return true;
  }
  if (
    liveSummary.tds !== draft.amendedSourceTaxTds ||
    liveSummary.investmentRebateBase !== draft.amendedInvestmentRebateBase ||
    liveSummary.expenditureTotal !== draft.amendedExpenditureTotal ||
    liveSummary.netAssetsTotal !== draft.amendedNetAssetsTotal
  ) {
    return true;
  }
  return false;
}

/**
 * Reads only non-revision individual-context drafts saved inside the standalone regular-return store (`individual|<AY>`).
 * Corporate company keys (`padma|2026-2027`, etc.) and linked revision copies (`rvr-*`) are strictly excluded.
 */
export function loadLocalIndividualRegularRecords(
  storage: Pick<Storage, 'getItem'>,
): readonly LocalIndividualRegularSummary[] {
  try {
    const raw = storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as {
      version?: number;
      contexts?: Record<string, Record<string, unknown>>;
    };
    if (parsed?.version !== 2 || !parsed.contexts || typeof parsed.contexts !== 'object') {
      return [];
    }
    const records: LocalIndividualRegularSummary[] = [];
    for (const [contextKey, ctx] of Object.entries(parsed.contexts)) {
      if (!isIndividualRegularContextKey(contextKey) || !ctx || typeof ctx !== 'object') {
        continue;
      }
      const draftId = contextKey.split('|')[2] ?? '';
      if (draftId.startsWith('rvr-')) {
        continue;
      }
      records.push(extractIndividualSummaryFromRegularContext(contextKey, ctx));
    }
    return records;
  } catch {
    return [];
  }
}

export function createLinkedRevisionDraftFromLocal(
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>,
  sourceContextKey: string,
  original: OriginalIndividualReturnRecord,
  now = new Date(),
): { ok: true; draft: IndividualRevisionDraft; reused?: boolean } | { ok: false; error: string } {
  if (!isIndividualRegularContextKey(sourceContextKey)) {
    return { ok: false, error: 'Only individual drafts can be linked for revision.' };
  }
  const sourceDraftId = sourceContextKey.split('|')[2] ?? '';
  if (sourceDraftId.startsWith('rvr-')) {
    return { ok: false, error: 'Cannot create a revision copy from another revision copy.' };
  }
  const validation = validateIndividualOriginalRecord(original);
  if (!validation.valid) {
    return { ok: false, error: Object.values(validation.errors)[0] ?? 'Complete the original return details first.' };
  }
  try {
    const originalRaw = storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY);
    if (!originalRaw) {
      return { ok: false, error: 'The selected original draft is no longer available.' };
    }
    const parsed = JSON.parse(originalRaw) as {
      version?: number;
      contexts?: Record<string, Record<string, unknown>>;
    };
    if (parsed?.version !== 2 || !parsed.contexts || typeof parsed.contexts !== 'object' || Array.isArray(parsed.contexts)) {
      return { ok: false, error: 'Regular return storage is unrecognized and was left unchanged.' };
    }
    const sourceCtx = parsed.contexts[sourceContextKey];
    if (!sourceCtx || typeof sourceCtx !== 'object') {
      return { ok: false, error: 'The selected original draft could not be found.' };
    }
    const sourceAy = sourceContextKey.split('|')[1] ?? '';
    if (sourceAy && sourceAy !== original.assessmentYear) {
      return { ok: false, error: 'The assessment year does not match the selected original draft.' };
    }
    const liveSummary = extractIndividualSummaryFromRegularContext(sourceContextKey, sourceCtx);
    const liveHeads = summaryToRevisionHeads(liveSummary);
    const cleanTin = original.taxpayerTin.replace(/\D/g, '');
    if (liveSummary.taxpayerTin && liveSummary.taxpayerTin !== cleanTin) {
      return { ok: false, error: 'The 12-digit TIN does not match the selected original draft.' };
    }
    const headsMismatch = INDIVIDUAL_INCOME_HEAD_DEFS.some(
      (def) => liveHeads[def.key] !== original.heads[def.key],
    );
    const origSup = normalizeSupplementaryHeads(original.supplementaryHeads);
    const liveSup = summaryToRevisionSupplementaryHeads(liveSummary);
    const supplementaryMismatch = INDIVIDUAL_SUPPLEMENTARY_HEAD_DEFS.some(
      (def) => liveSup[def.key] !== origSup[def.key],
    );
    const origExempt = Number.isFinite(original.exemptIncome) ? original.exemptIncome! : 0;
    const origForeignTax = Number.isFinite(original.foreignTaxPaid) ? original.foreignTaxPaid! : 0;
    if (
      headsMismatch ||
      supplementaryMismatch ||
      liveSummary.exemptIncome !== origExempt ||
      liveSummary.foreignTaxPaid !== origForeignTax ||
      liveSummary.tds !== original.sourceTaxTds ||
      liveSummary.investmentRebateBase !== original.investmentRebateBase ||
      liveSummary.expenditureTotal !== original.expenditureTotal ||
      liveSummary.netAssetsTotal !== original.netAssetsTotal
    ) {
      return { ok: false, error: 'The selected original draft changed. Reload its figures before starting the revision.' };
    }

    // Idempotency / duplicate-click guard: reuse the active linked revision copy for the same taxpayer, AY, source, and original ref.
    const contexts = parsed.contexts;
    const existingDraft = Object.values(loadIndividualRevisionDrafts(storage)).find(
      (d) =>
        isLinkedFullRevisionDraft(d) &&
        d.assessmentYear === original.assessmentYear &&
        d.original.taxpayerTin.replace(/\D/g, '') === cleanTin &&
        d.original.sourceContextKey === sourceContextKey &&
        d.original.originalReturnRef.trim() === original.originalReturnRef.trim() &&
        Boolean(d.revisionContextKey && Object.hasOwn(contexts, d.revisionContextKey)),
    );
    if (existingDraft) {
      return { ok: true, draft: existingDraft, reused: true };
    }

    const revSuffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const revisionDraftId = `rvr-${revSuffix}`;
    const revisionContextKey = `individual|${original.assessmentYear}|${revisionDraftId}`;
    if (Object.hasOwn(parsed.contexts, revisionContextKey)) {
      return { ok: false, error: 'Revision identifier collision. Please try again.' };
    }

    const snapshot = deepCloneJson(sourceCtx);
    const copy = deepCloneJson(sourceCtx);
    copy['localConfirmed'] = false;
    copy['localConfirmedAt'] = '';
    copy['lastStep'] = 'assessment';
    const copyAssessment = (copy['assessment'] && typeof copy['assessment'] === 'object')
      ? (copy['assessment'] as Record<string, unknown>)
      : {};
    copyAssessment['year'] = original.assessmentYear;
    copyAssessment['taxpayerName'] = original.taxpayerName.trim();
    copyAssessment['tin'] = cleanTin;
    copy['assessment'] = copyAssessment;

    const draft: IndividualRevisionDraft = {
      ...createRevisionDraftFromOriginal(
        {
          ...original,
          source: 'individual-local-draft',
          sourceContextKey,
          sourceSnapshot: snapshot,
        },
        now,
      ),
      revisionContextKey,
      revisionDraftId,
    };

    const nextRegular = {
      ...parsed,
      contexts: {
        ...parsed.contexts,
        [revisionContextKey]: copy,
      },
    };
    storage.setItem(INDIVIDUAL_REGULAR_STORAGE_KEY, JSON.stringify(nextRegular));

    const revRes = saveIndividualRevisionDraft(storage, draft);
    if (!revRes.ok) {
      // Atomic rollback of regular-return store
      try {
        storage.setItem(INDIVIDUAL_REGULAR_STORAGE_KEY, originalRaw);
      } catch {
        return { ok: false, error: 'Could not save revision draft; the original draft was left untouched.' };
      }
      return { ok: false, error: revRes.error ?? 'Could not save linked revision draft.' };
    }
    return { ok: true, draft };
  } catch {
    return { ok: false, error: 'Could not create linked revision copy. Existing saved data was preserved.' };
  }
}

export function applyAuthoritativeSummaryToLinkedDraft(
  draft: IndividualRevisionDraft,
  summary: LocalIndividualRegularSummary,
): IndividualRevisionDraft {
  return {
    ...draft,
    amendedHeads: summaryToRevisionHeads(summary),
    amendedSupplementaryHeads: summaryToRevisionSupplementaryHeads(summary),
    amendedExemptIncome: summary.exemptIncome,
    amendedForeignTaxPaid: summary.foreignTaxPaid,
    amendedSourceTaxTds: summary.tds,
    amendedInvestmentRebateBase: summary.investmentRebateBase,
    amendedExpenditureTotal: summary.expenditureTotal,
    amendedNetAssetsTotal: summary.netAssetsTotal,
  };
}

export function refreshLinkedRevisionFromCopy(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  draft: IndividualRevisionDraft,
  now = new Date(),
): { ok: true; draft: IndividualRevisionDraft } | { ok: false; error: string } {
  if (!isLinkedFullRevisionDraft(draft) || !draft.revisionContextKey) {
    return { ok: false, error: 'This draft is summary-only and has no linked full revision copy.' };
  }
  try {
    const raw = storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY);
    if (!raw) {
      return { ok: false, error: 'The linked revision copy could not be found. Original snapshot remains unchanged.' };
    }
    const parsed = JSON.parse(raw) as {
      version?: number;
      contexts?: Record<string, Record<string, unknown>>;
    };
    if (parsed?.version !== 2 || !parsed.contexts || typeof parsed.contexts !== 'object') {
      return { ok: false, error: 'Regular return storage is unrecognized and was left unchanged.' };
    }
    const copyCtx = parsed.contexts[draft.revisionContextKey];
    if (!copyCtx || typeof copyCtx !== 'object') {
      return { ok: false, error: 'The linked revision copy is missing. Original snapshot remains unchanged.' };
    }
    const summary = extractIndividualSummaryFromRegularContext(draft.revisionContextKey, copyCtx);
    const updated: IndividualRevisionDraft = {
      ...applyAuthoritativeSummaryToLinkedDraft(draft, summary),
      status: 'draft',
      savedAtIso: now.toISOString(),
      updatedAtLabel: `Refreshed at ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
    };
    const saveRes = saveIndividualRevisionDraft(storage, updated);
    if (!saveRes.ok) {
      return { ok: false, error: saveRes.error ?? 'Could not save refreshed revision figures.' };
    }
    return { ok: true, draft: updated };
  } catch {
    return { ok: false, error: 'Could not refresh from the linked revision copy.' };
  }
}

export interface Rev10TaxPaymentSummary {
  readonly grossTaxBeforeRebate: number | null;
  readonly rebateClaimed: number;
  readonly netTaxAfterRebate: number | null;
  readonly minimumTax: number;
  readonly turnoverTax: number;
  readonly surcharge: number;
  readonly penaltyInterest: number;
  readonly u41Liability: number;
  readonly u56Liability: number;
  readonly totalPayable: number | null;
  readonly incentive: number;
  readonly totalAfterIncentive: number | null;
  readonly sourceTaxCredit: number;
  readonly advanceTaxPaid: number;
  readonly adjustmentTaxRefund: number;
  readonly paidWithReturn: number;
  readonly carryForward: number;
  readonly totalCredits: number;
  readonly refundable: number | null;
  readonly netPayable: number | null;
  readonly derivedSroTax: number;
  readonly hasDerivedSroTax: boolean;
  readonly hasSroTaxMismatch: boolean;
  readonly sroTaxMismatchMessage: string | null;
  readonly isTaxComputationStale: boolean;
  readonly staleReason: string | null;
  readonly isNonTaxableZero: boolean;
  readonly hasUnknownVehicleValuation: boolean;
  readonly hasUnknownTaxLiability: boolean;
  readonly unknownReason: string | null;
  readonly taxComputation: IndividualTaxComputationResult;
}

const REV10_PAYMENT_BUCKET_BY_KIND: Readonly<Record<string, 'source' | 'ait' | 'return' | 'refund' | 'carry' | 'unverified'>> = {
  importSource: 'source',
  vehicleSource: 'source',
  otherSource: 'source',
  aitCar: 'ait',
  ait154: 'ait',
  aitImport: 'ait',
  advanceTax: 'ait', // legacy alias
  returnPayment: 'return',
  refund: 'refund',
  carry: 'carry',
  environment: 'unverified',
};

/**
 * Mirrors Rev10's Tax & Payment calculation pipeline (`rPaymentTotals()` + `extKinds` ledger
 * bucket replacement + `rSummary().tds` + `rAgriU41LiabilityTotal()`) without fabricating
 * statutory slab rates or vehicle CC benefit schedules.
 * Marks `hasUnknownTaxLiability = true` whenever:
 * - no tax liability inputs exist (`totalAfterIncentive === null`), OR
 * - any active Employment entry selects `nonCashVehicle` (valuation rule unverified).
 */
export function extractRev10TaxPaymentSummary(
  contextKey: string,
  rawCtx: Record<string, unknown>,
): Rev10TaxPaymentSummary {
  const summary = extractIndividualSummaryFromRegularContext(contextKey, rawCtx);
  const assessment = (rawCtx['assessment'] && typeof rawCtx['assessment'] === 'object')
    ? (rawCtx['assessment'] as Record<string, unknown>)
    : {};
  const entries = (rawCtx['entries'] && typeof rawCtx['entries'] === 'object')
    ? (rawCtx['entries'] as Record<string, unknown>)
    : {};
  const isNonTaxable = assessment['taxable'] === 'No';
  const activeHeadSet = Array.isArray(assessment['heads'])
    ? new Set(assessment['heads'] as string[])
    : null;
  const employmentList =
    !isNonTaxable && (!activeHeadSet || activeHeadSet.has('employment')) && Array.isArray(entries['employment'])
      ? (entries['employment'] as Array<Record<string, unknown>>)
      : [];
  const hasUnknownVehicleValuation = employmentList.some(
    (item) => Boolean(item && typeof item === 'object' && item['nonCashVehicle']),
  );

  // Active Agriculture U/S 41(6) liability (never a credit)
  const agricultureList =
    !isNonTaxable && (!activeHeadSet || activeHeadSet.has('agriculture')) && Array.isArray(entries['agriculture'])
      ? (entries['agriculture'] as Array<Record<string, unknown>>)
      : [];
  let u41Liability = 0;
  for (const item of agricultureList) {
    if (!item || typeof item !== 'object' || !isRev10AgricultureU41Liability(item)) continue;
    const baseAmt = Math.max(0, safeNum(item['tdsApplicableAmount']));
    u41Liability += baseAmt + Math.round(baseAmt * 0.5);
  }

  // Active Business U/S 56 source-tax failure liability (never income, never a credit)
  const businessList =
    !isNonTaxable && (!activeHeadSet || activeHeadSet.has('business')) && Array.isArray(entries['business'])
      ? (entries['business'] as Array<Record<string, unknown>>)
      : [];
  let u56Liability = 0;
  for (const item of businessList) {
    if (!item || typeof item !== 'object' || !isRev10BusinessU56Liability(item)) continue;
    if (Array.isArray(item['u56Rows'])) {
      for (const row of item['u56Rows']) {
        if (!row || typeof row !== 'object') continue;
        const baseAmt = Math.max(0, safeNum((row as Record<string, unknown>)['tdsApplicableAmount']));
        u56Liability += baseAmt + Math.round(baseAmt * 0.5);
      }
    } else {
      const baseAmt = Math.max(0, safeNum(item['tdsApplicableAmount']));
      u56Liability += baseAmt + Math.round(baseAmt * 0.5);
    }
  }
  const sourceTaxFailureTotal = u41Liability + u56Liability;

  const payment = (rawCtx['payment'] && typeof rawCtx['payment'] === 'object')
    ? (rawCtx['payment'] as Record<string, unknown>)
    : {};
  const optNum = (key: string): number | null => {
    if (!hasNonEmptyInput(payment[key])) return null;
    const parsed = safeNum(payment[key]);
    return Number.isFinite(parsed) ? Math.max(0, parsed) : null;
  };

  const staleness = evaluateTaxBasisStaleness(rawCtx);
  const taxComputation = computeIndividualAssessmentYearTax(rawCtx);

  // Gross tax: Regular + u/s 163 + SRO takes precedence when any component is entered (prevents double counting).
  // When Tax on SRO income is blank and active reduced-rate/SRO declarations supply Applicable Tax,
  // auto-derive SRO tax deterministically without double-counting (also avoiding legacy taxRegular duplication
  // when there is zero regular taxable income and taxRegular equals derivedSroTax).
  const taxRegular = optNum('taxRegular');
  const tax163 = optNum('tax163');
  const manualTaxSro = optNum('taxSro');
  const taxRegularMirrorsSroOnly =
    manualTaxSro === null &&
    staleness.sroRollup.hasDerivedSroTax &&
    taxComputation.regularTaxableIncome === 0 &&
    taxRegular !== null &&
    Math.abs(taxRegular - staleness.sroRollup.derivedSroTax) < 0.01;
  const effectiveTaxSro =
    manualTaxSro !== null
      ? manualTaxSro
      : staleness.sroRollup.hasDerivedSroTax && !taxRegularMirrorsSroOnly
        ? staleness.sroRollup.derivedSroTax
        : null;
  const hasComp = taxRegular !== null || tax163 !== null || effectiveTaxSro !== null;
  const grossTaxBeforeRebate = hasComp
    ? (taxRegular ?? 0) + (tax163 ?? 0) + (effectiveTaxSro ?? 0)
    : optNum('grossTaxBeforeRebate');

  // Rebates: mirror all 4 Rev10 rebate fields (+ legacy `rebateClaimed` fallback if none of the 4 are set)
  const rev10RebateKeys = ['investmentRebate', 'firmAopRebate', 'foreignRebate', 'otherRebate'] as const;
  const hasRev10Rebate = rev10RebateKeys.some((k) => optNum(k) !== null);
  const rebateClaimed = hasRev10Rebate
    ? rev10RebateKeys.reduce((sum, k) => sum + (optNum(k) ?? 0), 0)
    : (optNum('rebateClaimed') ?? 0);

  const netTaxAfterRebate =
    grossTaxBeforeRebate !== null ? grossTaxBeforeRebate - rebateClaimed : null;

  const minimumTaxOpt = optNum('minimumTax');
  const turnoverTaxOpt = optNum('turnoverTax');
  const minimumTax = minimumTaxOpt ?? 0;
  const turnoverTax = turnoverTaxOpt ?? 0;
  const taxCandidates = [netTaxAfterRebate, minimumTaxOpt, turnoverTaxOpt].filter(
    (v): v is number => v !== null,
  );
  const taxPayable = taxCandidates.length > 0 ? Math.max(...taxCandidates) : null;

  const surcharge =
    (optNum('surcharge') ?? 0) +
    (optNum('tobaccoSurcharge') ?? 0) +
    (optNum('environmentalSurcharge') ?? 0);
  const penaltyInterest =
    (optNum('delayPenaltyOther') ?? 0) + (optNum('penaltyInterest') ?? 0);

  const hasLiability =
    taxPayable !== null || surcharge > 0 || penaltyInterest > 0 || sourceTaxFailureTotal > 0;
  const isNonTaxableZero = isNonTaxable && !hasLiability;
  const totalPayable = hasLiability
    ? (taxPayable ?? 0) + surcharge + penaltyInterest + sourceTaxFailureTotal
    : isNonTaxableZero
      ? 0
      : null;
  const incentive = optNum('incentive') ?? 0;
  const totalAfterIncentive =
    totalPayable === null ? null : Math.max(0, totalPayable - incentive);

  // Detailed payment ledger items (exact Rev10 bucket replacement: detailed saved items replace manual field for that bucket; `environment` is unverified & excluded)
  const bucketTotals: Record<'ait' | 'return' | 'refund' | 'carry', number> = {
    ait: 0,
    return: 0,
    refund: 0,
    carry: 0,
  };
  const bucketHasSaved: Record<'ait' | 'return' | 'refund' | 'carry', boolean> = {
    ait: false,
    return: false,
    refund: false,
    carry: false,
  };

  const ledgerItems = Array.isArray(payment['ledgerItems']) ? payment['ledgerItems'] : [];
  for (const rawItem of ledgerItems) {
    if (!rawItem || typeof rawItem !== 'object') continue;
    const item = rawItem as Record<string, unknown>;
    const bucket = REV10_PAYMENT_BUCKET_BY_KIND[String(item['kind'] ?? '')];
    if (!bucket || bucket === 'source' || bucket === 'unverified') continue;
    const saved = item['saved'];
    if (!saved || typeof saved !== 'object') continue;
    bucketHasSaved[bucket] = true;
    const amt = sanitizeAmount((saved as Record<string, unknown>)['amount']);
    if (Number.isFinite(amt) && amt > 0) {
      bucketTotals[bucket] += amt;
    }
  }

  let advanceTaxPaid = bucketHasSaved.ait ? bucketTotals.ait : (optNum('advanceTax') ?? 0);
  let paidWithReturn = bucketHasSaved.return
    ? bucketTotals.return
    : (optNum('taxPaidWithReturn') ?? optNum('paidWithReturn') ?? 0);
  let adjustmentTaxRefund = bucketHasSaved.refund
    ? bucketTotals.refund
    : (optNum('refundAdjustment') ?? optNum('adjustmentTaxRefund') ?? 0);
  let carryForward = bucketHasSaved.carry ? bucketTotals.carry : (optNum('carryForward') ?? 0);

  // Source tax credit already includes income-level TDS + `importSource`/`vehicleSource`/`otherSource` saved items
  let sourceTaxCredit = Math.max(0, summary.tds);

  if (Array.isArray(assessment['heads'])) {
    const rows = projectIndividualLedgerRows(rawCtx, summary.assessmentYear);
    const sumBucket = (bucket: string) => rows.filter(row => row.bucket === bucket)
      .reduce((sum, row) => sum + (row.included ?? 0), 0);
    sourceTaxCredit = rows.filter(row => row.cat !== 'payment' || row.bucket === 'source')
      .reduce((sum, row) => sum + (row.included ?? 0), 0);
    advanceTaxPaid = sumBucket('ait');
    paidWithReturn = sumBucket('return');
    adjustmentTaxRefund = sumBucket('refund');
    carryForward = sumBucket('carry');
  }
  const totalCredits =
    sourceTaxCredit + advanceTaxPaid + paidWithReturn + adjustmentTaxRefund + carryForward;

  const isStaleAny =
    !isNonTaxableZero &&
    (staleness.isStale || taxComputation.hasStaleSroTax || taxComputation.hasStaleManualTax);

  let unknownReason: string | null = null;
  if (hasUnknownVehicleValuation) {
    unknownReason =
      'Motor vehicle non-cash benefit is selected in Employment, and the statutory valuation rule is unverified. Revised tax liability cannot be certified as zero or final.';
  } else if (taxComputation.hasStaleSroTax && !isNonTaxableZero) {
    unknownReason =
      'SRO taxable or exempt income changed after applicable SRO tax was entered. Re-enter applicable SRO tax on the reduced-rate declaration before settling or submitting.';
  } else if (taxComputation.derivedEnvironmentalSurcharge === null && !isNonTaxableZero) {
    unknownReason =
      'Environmental surcharge for >1 motor vehicle with electric (KW) rating or unspecified engine capacity is UNVERIFIED. Revised tax liability cannot be certified as final.';
  } else if (isStaleAny) {
    unknownReason =
      staleness.staleReason ??
      taxComputation.staleReasons[0] ??
      'Tax-affecting return figures changed after tax liability was entered. Review and update tax figures before settling.';
  } else if (totalAfterIncentive === null) {
    unknownReason =
      'Tax liability is unknown because no tax computation figures (Tax on regular / u/s 163 / SRO income, Gross Tax Before Rebate, or Minimum/Turnover Tax) are entered in the amended full return copy. Open the full revision copy and enter evidenced tax figures under Tax & Payment, then refresh.';
  }

  const netPayable =
    unknownReason === null && totalAfterIncentive !== null
      ? Math.max(0, totalAfterIncentive - totalCredits)
      : null;
  const refundable =
    unknownReason === null && totalAfterIncentive !== null
      ? Math.max(0, totalCredits - totalAfterIncentive)
      : null;

  return {
    grossTaxBeforeRebate,
    rebateClaimed,
    netTaxAfterRebate,
    minimumTax,
    turnoverTax,
    surcharge,
    penaltyInterest,
    u41Liability,
    u56Liability,
    totalPayable,
    incentive,
    totalAfterIncentive,
    sourceTaxCredit,
    advanceTaxPaid,
    adjustmentTaxRefund,
    paidWithReturn,
    carryForward,
    totalCredits,
    refundable,
    netPayable,
    derivedSroTax: staleness.sroRollup.derivedSroTax,
    hasDerivedSroTax: staleness.sroRollup.hasDerivedSroTax,
    hasSroTaxMismatch: staleness.hasSroTaxMismatch,
    sroTaxMismatchMessage: staleness.sroTaxMismatchMessage,
    isTaxComputationStale: isStaleAny,
    staleReason: isStaleAny ? unknownReason : null,
    isNonTaxableZero,
    hasUnknownVehicleValuation,
    hasUnknownTaxLiability: netPayable === null,
    unknownReason,
    taxComputation,
  };
}

export function readLinkedRevisionCopyContext(
  storage: Pick<Storage, 'getItem'>,
  revisionContextKey: string,
): Record<string, unknown> | null {
  if (!isIndividualRegularContextKey(revisionContextKey)) {
    return null;
  }
  try {
    const raw = storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as {
      version?: number;
      contexts?: Record<string, Record<string, unknown>>;
    };
    if (parsed?.version !== 2 || !parsed.contexts || typeof parsed.contexts !== 'object') {
      return null;
    }
    const ctx = parsed.contexts[revisionContextKey];
    return ctx && typeof ctx === 'object' ? ctx : null;
  } catch {
    return null;
  }
}

/**
 * Finding 3: Builds BOTH the immutable `sourceSnapshot` AND the separate editable `rvr-*`
 * full revision copy DIRECTLY from `submittedRecord.immutableOriginalSnapshot` — NEVER from
 * the mutable original draft in `corporate-ereturn-regular-v2`.
 * Survives later edits to or deletion of the mutable original draft!
 */
export function createLinkedRevisionDraftFromSubmittedOriginal(
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>,
  submittedRecord: SimulatedSettlementRecord,
  overrides?: Partial<Pick<OriginalIndividualReturnRecord, 'taxpayerName' | 'originalReturnRef' | 'filedDate'>>,
  now = new Date(),
): { ok: true; draft: IndividualRevisionDraft; reused?: boolean } | { ok: false; error: string } {
  if (submittedRecord.context !== 'individual-regular' || submittedRecord.submissionStatus !== 'submitted') {
    return { ok: false, error: 'Only a submitted Individual Regular return can seed a revision copy.' };
  }
  const snapRaw = submittedRecord.immutableOriginalSnapshot;
  if (!snapRaw || typeof snapRaw !== 'object' || Array.isArray(snapRaw)) {
    return { ok: false, error: 'The submitted original record does not contain an immutable original snapshot.' };
  }
  const cleanTin = submittedRecord.entityId.replace(/\D/g, '');
  if (!/^\d{12}$/.test(cleanTin)) {
    return { ok: false, error: 'Submitted original record is missing a valid 12-digit TIN.' };
  }

  try {
    const originalRaw = storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY);
    let parsed: { version: 2; contexts: Record<string, Record<string, unknown>> };
    if (originalRaw === null) {
      parsed = { version: 2, contexts: {} };
    } else {
      const candidate = JSON.parse(originalRaw) as {
        version?: number;
        contexts?: Record<string, Record<string, unknown>>;
      };
      if (
        candidate?.version !== 2 ||
        !candidate.contexts ||
        typeof candidate.contexts !== 'object' ||
        Array.isArray(candidate.contexts)
      ) {
        return {
          ok: false,
          error: 'Regular return storage is unreadable and was preserved untouched.',
        };
      }
      parsed = { version: 2, contexts: { ...candidate.contexts } };
    }

    // Idempotency: reuse active linked revision copy bound to this exact submitted original key
    const existingDraft = Object.values(loadIndividualRevisionDrafts(storage)).find(
      (d) =>
        isLinkedFullRevisionDraft(d) &&
        d.originalSettlementKey === submittedRecord.key &&
        Boolean(d.revisionContextKey && Object.hasOwn(parsed.contexts, d.revisionContextKey)),
    );
    if (existingDraft) {
      return { ok: true, draft: existingDraft, reused: true };
    }

    const snapshot = deepCloneJson(snapRaw as Record<string, unknown>);
    const snapshotSourceKey = `individual|${submittedRecord.assessmentYear}|${submittedRecord.returnId}`;
    const snapSummary = extractIndividualSummaryFromRegularContext(snapshotSourceKey, snapshot);
    const taxpayerName =
      (overrides?.taxpayerName ?? snapSummary.taxpayerName ?? submittedRecord.entityName ?? '').trim() ||
      'Individual Taxpayer';
    const originalReturnRef =
      (overrides?.originalReturnRef ?? submittedRecord.submissionRef ?? '').trim() ||
      `LOCAL-SUB-${submittedRecord.returnId}`;
    const filedDate =
      (overrides?.filedDate ?? (submittedRecord.submittedAtIso ? submittedRecord.submittedAtIso.slice(0, 10) : '')).trim() ||
      now.toISOString().slice(0, 10);

    const originalRecord: OriginalIndividualReturnRecord = {
      id: `orig-${submittedRecord.returnId}`,
      assessmentYear: submittedRecord.assessmentYear,
      taxpayerName,
      taxpayerTin: cleanTin,
      originalReturnRef,
      filedDate,
      source: 'individual-local-draft',
      sourceContextKey: snapshotSourceKey,
      sourceSnapshot: snapshot,
      heads: summaryToRevisionHeads(snapSummary),
      supplementaryHeads: summaryToRevisionSupplementaryHeads(snapSummary),
      exemptIncome: snapSummary.exemptIncome,
      foreignTaxPaid: snapSummary.foreignTaxPaid,
      sourceTaxTds: snapSummary.tds,
      investmentRebateBase: snapSummary.investmentRebateBase,
      expenditureTotal: snapSummary.expenditureTotal,
      netAssetsTotal: snapSummary.netAssetsTotal,
    };

    const validation = validateIndividualOriginalRecord(originalRecord);
    if (!validation.valid) {
      return {
        ok: false,
        error: Object.values(validation.errors)[0] ?? 'Submitted snapshot is missing required identification fields.',
      };
    }

    const revSuffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const revisionDraftId = `rvr-${revSuffix}`;
    const revisionContextKey = `individual|${submittedRecord.assessmentYear}|${revisionDraftId}`;
    if (Object.hasOwn(parsed.contexts, revisionContextKey)) {
      return { ok: false, error: 'Revision identifier collision. Please try again.' };
    }

    const copy = deepCloneJson(snapshot);
    copy['localConfirmed'] = false;
    copy['localConfirmedAt'] = '';
    copy['lastStep'] = 'assessment';
    const copyAssessment = (copy['assessment'] && typeof copy['assessment'] === 'object')
      ? (copy['assessment'] as Record<string, unknown>)
      : {};
    copyAssessment['year'] = submittedRecord.assessmentYear;
    copyAssessment['taxpayerName'] = taxpayerName;
    copyAssessment['tin'] = cleanTin;
    copy['assessment'] = copyAssessment;
    const copyPayment =
      copy['payment'] && typeof copy['payment'] === 'object'
        ? (copy['payment'] as Record<string, unknown>)
        : {};
    if (!copyPayment['taxBasisFingerprint']) {
      copyPayment['taxBasisFingerprint'] = computeTaxBasisFingerprint(copy);
    }
    if (!copyPayment['taxValuesFingerprint']) {
      copyPayment['taxValuesFingerprint'] = computeTaxValuesFingerprint(copy);
    }
    copy['payment'] = copyPayment;

    const draft: IndividualRevisionDraft = {
      ...createRevisionDraftFromOriginal(originalRecord, now),
      originalSettlementKey: submittedRecord.key,
      originalReturnId: submittedRecord.returnId,
      originalSubmissionRef: submittedRecord.submissionRef ?? originalReturnRef,
      revisionContextKey,
      revisionDraftId,
    };

    const nextRegular = {
      ...parsed,
      contexts: {
        ...parsed.contexts,
        [revisionContextKey]: copy,
      },
    };
    storage.setItem(INDIVIDUAL_REGULAR_STORAGE_KEY, JSON.stringify(nextRegular));

    const revRes = saveIndividualRevisionDraft(storage, draft);
    if (!revRes.ok) {
      try {
        if (originalRaw === null) {
          storage.removeItem(INDIVIDUAL_REGULAR_STORAGE_KEY);
        } else {
          storage.setItem(INDIVIDUAL_REGULAR_STORAGE_KEY, originalRaw);
        }
      } catch {
        return { ok: false, error: 'Could not save revision draft; the original snapshot was left untouched.' };
      }
      return { ok: false, error: revRes.error ?? 'Could not save linked revision draft.' };
    }
    return { ok: true, draft };
  } catch {
    return { ok: false, error: 'Could not create linked revision copy from the original return. Existing storage was preserved.' };
  }
}

export interface IndividualRevisionEligibilityResult {
  readonly eligible: boolean;
  readonly reasons: readonly string[];
  readonly daysSinceOriginal: number | null;
  readonly alreadyRevisedCount: number;
  readonly auditBlocked: boolean;
  readonly liabilityFloorViolated: boolean;
}

/**
 * Evaluates statutory eligibility for Revised Return u/s 180(2) & FA 2026 s.175:
 * - 180-day window from original submission date
 * - Maximum 1 submitted revision per original submission
 * - Blocked if selected for audit u/s 182
 * - Revised total payable cannot fall below original total payable
 */
export function evaluateIndividualRevisionEligibility(
  originalRecord: Pick<SimulatedSettlementRecord, 'key' | 'returnId' | 'assessmentYear' | 'entityId' | 'submissionRef' | 'submittedAtIso' | 'updatedAtIso'> | null | undefined,
  settlementRecords: readonly SimulatedSettlementRecord[],
  options?: {
    readonly asOfDate?: string;
    readonly isAuditSelected?: boolean;
    readonly revisedTotalPayable?: number | null;
    readonly originalTotalPayable?: number | null;
  },
): IndividualRevisionEligibilityResult {
  if (!originalRecord) {
    return {
      eligible: false,
      reasons: ['Select a submitted original return before starting a revision.'],
      daysSinceOriginal: null,
      alreadyRevisedCount: 0,
      auditBlocked: false,
      liabilityFloorViolated: false,
    };
  }
  const reasons: string[] = [];
  const origDateStr = (originalRecord.submittedAtIso || originalRecord.updatedAtIso || '').slice(0, 10);
  const asOfStr = (options?.asOfDate || new Date().toISOString()).slice(0, 10);
  let daysSinceOriginal: number | null = null;
  if (isValidIsoDate(origDateStr) && isValidIsoDate(asOfStr)) {
    const origMs = new Date(`${origDateStr}T00:00:00Z`).getTime();
    const asOfMs = new Date(`${asOfStr}T00:00:00Z`).getTime();
    daysSinceOriginal = Math.floor((asOfMs - origMs) / (24 * 60 * 60 * 1000));
    if (daysSinceOriginal > 180) {
      reasons.push(
        `The 180-day statutory revision window u/s 180(2) has expired (${daysSinceOriginal} days elapsed since ${origDateStr}).`,
      );
    }
  }

  const origTin = originalRecord.entityId.replace(/\D/g, '');
  const submittedRevisions = settlementRecords.filter(
    (rec) =>
      rec.context === 'individual-revised' &&
      rec.submissionStatus === 'submitted' &&
      rec.assessmentYear === originalRecord.assessmentYear &&
      rec.entityId.replace(/\D/g, '') === origTin &&
      (!rec.returnId || !originalRecord.returnId || rec.returnId !== originalRecord.returnId),
  );
  if (submittedRevisions.length >= 1) {
    reasons.push('A revised return has already been submitted for this original return and assessment year (maximum 1 allowed u/s 180(2)).');
  }

  const auditBlocked = Boolean(options?.isAuditSelected);
  if (auditBlocked) {
    reasons.push('Revision is blocked because this return is flagged as selected for audit under Section 182.');
  }

  const revPay = options?.revisedTotalPayable;
  const origPay = options?.originalTotalPayable;
  const liabilityFloorViolated =
    typeof revPay === 'number' &&
    Number.isFinite(revPay) &&
    typeof origPay === 'number' &&
    Number.isFinite(origPay) &&
    revPay < origPay;
  if (liabilityFloorViolated) {
    reasons.push(
      `Revised total payable (৳ ${Math.round(revPay!).toLocaleString('en-IN')}) cannot be lower than original total payable (৳ ${Math.round(origPay!).toLocaleString('en-IN')}) under FA 2026 s.175.`,
    );
  }

  return {
    eligible: reasons.length === 0,
    reasons,
    daysSinceOriginal,
    alreadyRevisedCount: submittedRevisions.length,
    auditBlocked,
    liabilityFloorViolated,
  };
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

export interface LinkedRevisionReadinessResult {
  readonly valid: boolean;
  readonly issues: readonly string[];
}

const READINESS_NON_AMOUNT_KEYS = new Set([
  'id',
  'type',
  'businessCategory',
  'specialBusinessType',
  'specialType',
  'propertyUsage',
  'soleOwner',
  'ownershipShare',
  'sharePercent',
  'taxpayerSharePercent',
  'rentalMonths',
  'unrentedMonths',
  'totalArea',
  'rentedArea',
  'carEngineCapacity',
  'vehicleMonths',
  'claim',
  'claimDraft',
  'ledgerClaims',
  'ledgerAvailable',
  'particulars',
  'u56Rows',
  '_applicableTaxStale',
  'nonCashVehicle',
  'nonCashAccommodation',
  'nonCashOther',
  'nonCashShare',
]);

function hasExplicitNumericVal(val: unknown): boolean {
  if (val === '' || val === null || val === undefined || typeof val === 'boolean') {
    return false;
  }
  const n = Number(val);
  return Number.isFinite(n);
}

function entryHasDeclaredValue(entry: unknown): boolean {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    return false;
  }
  const rec = entry as Record<string, unknown>;
  for (const [k, v] of Object.entries(rec)) {
    if (READINESS_NON_AMOUNT_KEYS.has(k)) continue;
    if (hasExplicitNumericVal(v)) return true;
  }
  if (rec['particulars'] && typeof rec['particulars'] === 'object' && !Array.isArray(rec['particulars'])) {
    for (const v of Object.values(rec['particulars'] as Record<string, unknown>)) {
      if (hasExplicitNumericVal(v)) return true;
    }
  }
  if (Array.isArray(rec['u56Rows'])) {
    for (const row of rec['u56Rows']) {
      if (row && typeof row === 'object') {
        const r = row as Record<string, unknown>;
        if (hasExplicitNumericVal(r['amount']) || hasExplicitNumericVal(r['tdsApplicableAmount'])) {
          return true;
        }
      }
    }
  }
  return false;
}

const HEAD_LABELS_FOR_READINESS: Readonly<Record<string, string>> = {
  employment: 'Income from Employment',
  rent: 'Income from Rent',
  agriculture: 'Income from Agriculture',
  business: 'Income from Business or Profession',
  capitalGain: 'Capital Gains',
  financialAssets: 'Income from Financial Assets',
  otherSources: 'Income from Other Sources',
  firm: 'Partner of a Firm',
  aop: 'Member of an AoP',
  spouseMinor: 'Spouse / Minor Children Income',
  foreign: 'Foreign Income',
  voluntary: 'Voluntary Disclosure',
  exempt: 'Tax Exempted Income',
};

const READINESS_REBATE_NAMES: readonly string[] = [
  'Life Insurance Premium',
  'Deposit Pension Scheme (DPS)',
  'Approved Sanchayapatra and Other Government Securities',
  'Unit Certificate / Mutual Fund / ETF / Joint Investment Scheme',
  'Listed Stocks or Shares',
  'General Provident Fund (GPF)',
  'Recognized Provident Fund (RPF)',
  'Approved Superannuation Fund',
  'Approved Benevolent Fund & Group Insurance Premium',
  'Zakat Fund',
  'Universal Pension Scheme',
  'Other investment under Sixth Schedule Part 3',
  'Investment under SRO',
];

const READINESS_IT10B_KEYS: readonly string[] = [
  'it10bGrossWealth',
  'it10bMotorCar',
  'it10bOffshoreProperty',
  'it10bShareholderDirector',
  'it10bHouseProperty',
];

const READINESS_IT10B_LEGACY_FALLBACKS: Readonly<Record<string, string>> = {
  it10bOffshoreProperty: 'it10bAbroadAsset',
  it10bShareholderDirector: 'it10bCompanyDirector',
};

function readinessAnswer(
  assessment: Record<string, unknown>,
  it10bAnswers: Record<string, unknown>,
  key: string,
): 'Yes' | 'No' | '' {
  const direct = it10bAnswers[key];
  if (direct === 'Yes' || direct === 'No') return direct;
  if (assessment[key] === true || assessment[key] === 'Yes') return 'Yes';
  if (assessment[key] === false || assessment[key] === 'No') return 'No';
  const legacyKey = READINESS_IT10B_LEGACY_FALLBACKS[key];
  if (legacyKey) {
    const legAns = it10bAnswers[legacyKey];
    if (legAns === 'Yes' || legAns === 'No') return legAns;
    if (assessment[legacyKey] === true || assessment[legacyKey] === 'Yes') return 'Yes';
    if (assessment[legacyKey] === false || assessment[legacyKey] === 'No') return 'No';
  }
  return '';
}

function hasAnyPopulatedAssetField(row: unknown): boolean {
  if (!row || typeof row !== 'object' || Array.isArray(row)) return false;
  return Object.values(row as Record<string, unknown>).some(
    (v) => v !== '' && v !== null && v !== undefined && typeof v !== 'boolean',
  );
}

function isReducedRateReadinessRow(head: string, row: Record<string, unknown>): boolean {
  const t = String(row['type'] ?? '');
  const bc = String(row['businessCategory'] ?? '');
  if (head === 'employment') return t === 'Salary Subject to Reduced Tax Rate' || t === 'Reduced Tax Rate';
  if (head === 'business') return bc === 'Income Subject to Reduced Tax Rate';
  if (head === 'capitalGain') return /reduced tax rate/i.test(t);
  if (head === 'financialAssets') return /reduced tax rate/i.test(t);
  if (head === 'otherSources') return t === 'Income Subject to Reduced Tax Rate';
  return false;
}

function entryHasDeclaredValueForHead(head: string, entry: unknown): boolean {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    return false;
  }
  const rec = entry as Record<string, unknown>;
  if (head === 'employment') {
    const empKeys = [
      'basicSalary',
      'houseRentAllowance',
      'medicalAllowance',
      'conveyanceAllowance',
      'festivalBonus',
      'banglaNewYearAllowance',
      'salaryParticularsAmount',
      'taxableIncome',
      'exemptIncome',
    ];
    if (empKeys.some((k) => hasExplicitNumericVal(rec[k]))) return true;
    if (
      Boolean(
        rec['nonCashVehicle'] ||
          rec['nonCashRentFree'] ||
          rec['nonCashConcessional'] ||
          rec['nonCashOther'],
      )
    ) {
      return true;
    }
    if (
      Array.isArray(rec['addMoreAllowances']) &&
      rec['addMoreAllowances'].some(
        (al) => al && typeof al === 'object' && hasExplicitNumericVal((al as Record<string, unknown>)['amount']),
      )
    ) {
      return true;
    }
    return false;
  }
  return entryHasDeclaredValue(entry);
}

function employmentRowGrossAmount(row: Record<string, unknown>): number {
  const n = (v: unknown) => (v === '' || v === null || v === undefined ? 0 : Number(v) || 0);
  const allowances = Array.isArray(row['addMoreAllowances'])
    ? row['addMoreAllowances'].reduce<number>(
        (s, al) => s + (al && typeof al === 'object' ? n((al as Record<string, unknown>)['amount']) : 0),
        0,
      )
    : 0;
  const nonCash =
    (row['nonCashRentFree'] ? n(row['rentFreeValue']) : 0) +
    (row['nonCashConcessional']
      ? Math.max(0, n(row['concessionalValue']) - n(row['concessionalRentPaid']))
      : 0) +
    (row['nonCashOther'] ? n(row['otherNonCashValue']) : 0);
  const base =
    n(row['basicSalary']) +
    n(row['houseRentAllowance']) +
    n(row['medicalAllowance']) +
    n(row['conveyanceAllowance']) +
    n(row['festivalBonus']) +
    n(row['banglaNewYearAllowance']) +
    n(row['salaryParticularsAmount']) +
    allowances +
    nonCash;
  if (
    String(row['type'] ?? '') === 'Salary Subject to Reduced Tax Rate' &&
    base === 0
  ) {
    return n(row['taxableIncome']) + n(row['exemptIncome']);
  }
  return base;
}

function isNegativeNumericVal(val: unknown): boolean {
  if (val === '' || val === null || val === undefined || typeof val === 'boolean') return false;
  const n = Number(val);
  return Number.isFinite(n) && n < 0;
}

function computeAssetsNetWealthForReadiness(assetsObj: Record<string, unknown>): number {
  const n = (v: unknown) => (v === '' || v === null || v === undefined ? 0 : Number(v) || 0);
  let totalAssets = 0;
  let totalLiabilities = 0;
  for (const [key, val] of Object.entries(assetsObj)) {
    if (!Array.isArray(val)) continue;
    for (const row of val) {
      if (!row || typeof row !== 'object') continue;
      const r = row as Record<string, unknown>;
      if (key === 'outsideBusinessLiabilities') {
        totalLiabilities += n(r['liabilityAmount']);
      } else {
        totalAssets +=
          n(r['assetValue']) +
          n(r['endingCost']) +
          n(r['beginningCost']) +
          n(r['businessCapital']) +
          n(r['totalBusinessAssets']) -
          n(r['businessLiabilities']) +
          n(r['shareValue']) +
          n(r['capital']) +
          n(r['value']) +
          n(r['cashInHand']) +
          n(r['cashAtBank']);
      }
    }
  }
  return totalAssets - totalLiabilities;
}

/**
 * Mirrors Rev10 Review Readiness checks for linked full Individual Revised Return copies
 * so incomplete active heads, blank/unidentified multi-record rows, rebate/donation declarations,
 * IT-10B wealth triggers (aligned with Rev10 keys), and active-head-only missing/stale SRO tax
 * block revision confirmation, settlement, and local submission consistently.
 */
export function validateLinkedRevisionCopyReadiness(
  copyCtx: Readonly<Record<string, unknown>> | null | undefined,
): LinkedRevisionReadinessResult {
  if (!copyCtx || typeof copyCtx !== 'object') {
    return { valid: true, issues: [] };
  }
  const issues: string[] = [];
  const assessment = (copyCtx['assessment'] as Record<string, unknown> | undefined) ?? {};
  const entries = (copyCtx['entries'] as Record<string, unknown> | undefined) ?? {};
  const taxable = String(assessment['taxable'] ?? 'Yes');

  const activeHeads: string[] = [];
  if (taxable !== 'No') {
    const selectedHeads = Array.isArray(assessment['heads']) ? (assessment['heads'] as unknown[]) : [];
    for (const h of selectedHeads) {
      if (typeof h === 'string' && h.trim()) activeHeads.push(h);
    }
    if (assessment['firm'] === true) activeHeads.push('firm');
    if (assessment['aop'] === true) activeHeads.push('aop');
    if (assessment['spouseMinor'] === true) activeHeads.push('spouseMinor');
    if (assessment['foreign'] === true && String(assessment['resident'] ?? 'Resident') !== 'Non Resident') {
      activeHeads.push('foreign');
    }
    if (assessment['voluntary'] === true) activeHeads.push('voluntary');
  }
  if (assessment['exempt'] === 'Yes') {
    activeHeads.push('exempt');
  }

  for (const head of activeHeads) {
    const rawList = Array.isArray(entries[head]) ? (entries[head] as unknown[]) : [];
    const list = rawList.filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'));
    const label = HEAD_LABELS_FOR_READINESS[head] ?? head;
    if (!list.length) {
      issues.push(`${label}: add at least one declaration (or uncheck this source in Assessment).`);
      continue;
    }
    const anyEntered = list.some((row) => entryHasDeclaredValueForHead(head, row));
    if (!anyEntered) {
      issues.push(`${label}: enter amounts or declaration details (enter 0 explicitly if nil).`);
      continue;
    }
    list.forEach((row, ri) => {
      if (!entryHasDeclaredValueForHead(head, row)) {
        issues.push(`${label} #${ri + 1}: complete this declaration or remove the blank row.`);
        return;
      }
      if (head === 'employment') {
        const gross = employmentRowGrossAmount(row);
        const exemptAmt = Number(row['exemptIncome'] ?? 0) || 0;
        const hasNonZero = gross > 0 || exemptAmt > 0;
        const hasIdentity =
          String(row['employerName'] ?? '').trim() !== '' ||
          String(row['officeName'] ?? '').trim() !== '';
        if (hasNonZero && !hasIdentity) {
          issues.push(`${label} #${ri + 1}: enter the employer or office name.`);
        }
      }
      if (head === 'voluntary' && !row['lawfulDeclaration']) {
        issues.push(`${label} #${ri + 1}: confirm the lawful-source declaration.`);
      }
      for (const k of ['tds', 'sourceTax', 'taxDeducted', 'ledgerAvailable']) {
        if (isNegativeNumericVal(row[k])) {
          issues.push(`${label} #${ri + 1}: ${k} cannot be negative.`);
        }
      }
      for (const slotKey of ['claim', 'claimDraft']) {
        const cl = row[slotKey];
        if (cl && typeof cl === 'object' && !Array.isArray(cl)) {
          const rec = cl as Record<string, unknown>;
          if (isNegativeNumericVal(rec['documentAmount']) || isNegativeNumericVal(rec['claimedAmount'])) {
            issues.push(`${label} #${ri + 1}: source-tax claim amounts cannot be negative.`);
          } else if (
            hasExplicitNumericVal(rec['documentAmount']) &&
            hasExplicitNumericVal(rec['claimedAmount']) &&
            Number(rec['claimedAmount']) > Number(rec['documentAmount'])
          ) {
            issues.push(`${label} #${ri + 1}: claimed source tax exceeds document amount.`);
          }
        }
      }
      if (Array.isArray(row['ledgerClaims'])) {
        row['ledgerClaims'].forEach((lc, lci) => {
          if (!lc || typeof lc !== 'object') return;
          const lcRec = lc as Record<string, unknown>;
          for (const slot of ['draft', 'saved']) {
            const o = lcRec[slot];
            if (!o || typeof o !== 'object') continue;
            const oRec = o as Record<string, unknown>;
            if (isNegativeNumericVal(oRec['amount']) || isNegativeNumericVal(oRec['documentAmount'])) {
              issues.push(`${label} #${ri + 1} document #${lci + 1}: amounts cannot be negative.`);
            } else if (
              hasExplicitNumericVal(oRec['documentAmount']) &&
              hasExplicitNumericVal(oRec['amount']) &&
              Number(oRec['amount']) > Number(oRec['documentAmount'])
            ) {
              issues.push(`${label} #${ri + 1} document #${lci + 1}: claimed amount exceeds document amount.`);
            }
          }
        });
      }
      if (head === 'rent') {
        for (const k of [
          'personalArea', 'totalArea', 'areaRentedOut', 'annualRent', 'rentReceived',
          'chargePaidByTenant', 'vacancyAllowance', 'residentialAreaRentedOut',
          'residentialAnnualRent', 'residentialRentReceived', 'residentialChargePaidByTenant',
          'residentialVacancyAllowance', 'commercialAreaRentedOut', 'commercialAnnualRent',
          'commercialRentReceived', 'commercialChargePaidByTenant', 'commercialVacancyAllowance',
          'serviceChargeAmount', 'insurancePremium', 'loanInterest', 'municipalTax',
          'repairCollections', 'preRentalInterest', 'otherDeduction', 'allowableDeduction',
          'nonRefundableAdvance', 'refundableDeposit', 'unspentRepair',
        ]) {
          if (isNegativeNumericVal(row[k])) issues.push(`Rent #${ri + 1}: ${k} cannot be negative.`);
        }
        if (row['soleOwner'] === 'No' && hasExplicitNumericVal(row['ownershipShare'])) {
          const share = Number(row['ownershipShare']);
          if (!Number.isFinite(share) || share < 0 || share > 100) {
            issues.push(`Rent #${ri + 1}: ownership share (%) must be between 0 and 100.`);
          }
        }
        for (const mk of ['rentalMonths', 'residentialRentalMonths', 'commercialRentalMonths']) {
          if (hasExplicitNumericVal(row[mk])) {
            const m = Number(row[mk]);
            if (!Number.isFinite(m) || m < 0 || m > 12) {
              issues.push(`Rent #${ri + 1}: ${mk} must be between 0 and 12.`);
            }
          }
        }
      } else if (head === 'agriculture') {
        for (const k of ['area', 'salesProceed', 'costOfProduction', 'otherAllowableDeduction', 'costOfAcquisition', 'writtenDownValue', 'expenseAmount', 'tdsApplicableAmount']) {
          if (isNegativeNumericVal(row[k])) issues.push(`Agriculture #${ri + 1}: ${k} cannot be negative.`);
        }
      } else if (head === 'business') {
        for (const k of ['turnover', 'businessConsideredAmount', 'costOfGoodsSold', 'administrativeExpenses', 'sellingExpenses', 'otherExpenses', 'financialExpenses', 'depreciation', 'amortization', 'wppf', 'withdrawals', 'assets', 'liabilities', 'grossAmount', 'relatedExpenses', 'exemptIncome', 'applicableTax']) {
          if (isNegativeNumericVal(row[k])) issues.push(`Business #${ri + 1}: ${k} cannot be negative.`);
        }
        if (Array.isArray(row['u56Rows'])) {
          row['u56Rows'].forEach((ur, uri) => {
            if (!ur || typeof ur !== 'object') return;
            const uRec = ur as Record<string, unknown>;
            if (isNegativeNumericVal(uRec['amount'])) issues.push(`Business #${ri + 1} u/s 56 row #${uri + 1}: amount cannot be negative.`);
            if (isNegativeNumericVal(uRec['tdsApplicableAmount'])) issues.push(`Business #${ri + 1} u/s 56 row #${uri + 1}: TDS applicable amount cannot be negative.`);
          });
        }
      } else if (head === 'foreign') {
        for (const k of ['grossForeignIncome', 'foreignTaxPaid']) {
          if (isNegativeNumericVal(row[k])) issues.push(`Foreign Income #${ri + 1}: ${k} cannot be negative.`);
        }
      } else if (head === 'exempt') {
        for (const k of ['remittedAmount', 'turnover', 'expenses', 'value', 'grossIncome', 'grossInterest', 'relatedExpenses', 'amount', 'cashAndBank', 'inventories', 'fixedAssets', 'otherAssets', 'totalAssets', 'withdrawals', 'liabilities']) {
          if (isNegativeNumericVal(row[k])) issues.push(`Tax Exempted Income #${ri + 1}: ${k} cannot be negative.`);
        }
      } else if (head === 'voluntary') {
        if (isNegativeNumericVal(row['amountDisclosed'])) {
          issues.push(`Voluntary Disclosure #${ri + 1}: amountDisclosed cannot be negative.`);
        }
      } else if (head === 'employment') {
        for (const [k, v] of Object.entries(row)) {
          if (
            /allowance|pay|bonus|basic|rent|medical|conveyance|fee|amount|value|salary|pension|gratuity|gpf/i.test(k) &&
            k !== 'addMoreAllowances' &&
            isNegativeNumericVal(v)
          ) {
            issues.push(`Employment #${ri + 1}: ${k} cannot be negative.`);
          }
        }
        if (Array.isArray(row['addMoreAllowances'])) {
          row['addMoreAllowances'].forEach((al, ai) => {
            if (al && typeof al === 'object' && isNegativeNumericVal((al as Record<string, unknown>)['amount'])) {
              issues.push(`Employment #${ri + 1} allowance #${ai + 1}: cannot be negative.`);
            }
          });
        }
        if (row['nonCashVehicle'] && hasExplicitNumericVal(row['vehicleMonths'])) {
          const m = Number(row['vehicleMonths']);
          if (!Number.isFinite(m) || m < 0 || m > 12) {
            issues.push(`Employment #${ri + 1}: vehicle facility months must be between 0 and 12.`);
          }
        }
      } else if (head === 'firm' || head === 'aop') {
        for (const k of ['totalEntityIncome', 'sharePercent', 'taxpayerSharePercent', 'shareOfIncome', 'entityTaxPaid']) {
          if (isNegativeNumericVal(row[k])) issues.push(`${label} #${ri + 1}: ${k} cannot be negative.`);
        }
        const sp = hasExplicitNumericVal(row['sharePercent']) ? Number(row['sharePercent']) : (hasExplicitNumericVal(row['taxpayerSharePercent']) ? Number(row['taxpayerSharePercent']) : null);
        if (sp !== null && sp > 100) {
          issues.push(`${label} #${ri + 1}: share percentage cannot exceed 100.`);
        }
      } else {
        for (const k of ['grossAmount', 'amount', 'grossAmountReceived', 'relatedExpenses', 'salesProceeds', 'saleProceeds', 'costOfAcquisition', 'acquisitionCost', 'grossRealized', 'excessAmount', 'exemptIncome', 'propertyReceivedValue', 'shareOfProfit', 'totalJvProfitAfterTax']) {
          if (isNegativeNumericVal(row[k])) issues.push(`${label} #${ri + 1}: ${k} cannot be negative.`);
        }
      }
    });
  }

  // Loss set-off negative/excess checks via canonical active-head / available-loss contract.
  const lossSetOffSummary = computeIndividualLossSetOffRows(copyCtx);
  if (lossSetOffSummary.validationIssues.length > 0) {
    issues.push(...lossSetOffSummary.validationIssues);
  }

  // Rebate completeness: require enabled category + populated row inside an enabled category (ignore stale disabled rows).
  if (assessment['investmentRebateClaim'] === 'Yes') {
    const rebateEnabled = Array.isArray(copyCtx['rebateEnabled'])
      ? (copyCtx['rebateEnabled'] as unknown[]).map((x) => String(x ?? '').trim()).filter(Boolean)
      : [];
    const rebatesObj = (copyCtx['rebates'] as Record<string, unknown> | undefined) ?? {};
    let hasPopulatedEnabledRow = false;
    READINESS_REBATE_NAMES.forEach((name, idx) => {
      if (!rebateEnabled.includes(name)) return;
      const rows = rebatesObj[String(idx)];
      if (!Array.isArray(rows)) return;
      for (const row of rows) {
        if (!row || typeof row !== 'object') continue;
        const rec = row as Record<string, unknown>;
        if (
          Object.keys(rec).some(
            (k) =>
              /amount|paid|contribution|deposit|premium|allowable|value/i.test(k) &&
              hasExplicitNumericVal(rec[k]),
          )
        ) {
          hasPopulatedEnabledRow = true;
        }
        for (const [k, v] of Object.entries(rec)) {
          if (
            /amount|paid|contribution|deposit|premium|allowable|value/i.test(k) &&
            isNegativeNumericVal(v)
          ) {
            issues.push(`Rebate (${name}): ${k} cannot be negative.`);
          }
        }
      }
    });
    if (!rebateEnabled.length || !hasPopulatedEnabledRow) {
      issues.push(
        'Rebate: Investment tax rebate is marked Yes — enable a category and add at least one investment record (or set Investment rebate to No in Assessment).',
      );
    }
  }

  // Donation completeness: match Rev10 rValidateRebate row-level rules exactly.
  if (assessment['donation6'] === 'Yes') {
    const donations = (Array.isArray(copyCtx['donations']) ? (copyCtx['donations'] as unknown[]) : []).filter(
      (d): d is Record<string, unknown> => Boolean(d && typeof d === 'object'),
    );
    if (!donations.length) {
      issues.push(
        'Rebate / Donation: Donation under Sixth Schedule Part 2 is marked Yes — add at least one donation record (or set Donation to No in Assessment).',
      );
    }
    donations.forEach((d, di) => {
      const cat = String(d['category'] ?? '').trim();
      const inst = String(d['institute'] ?? '').trim();
      if (!cat) {
        issues.push(`Donation #${di + 1}: select a donation category.`);
      } else if (!inst) {
        issues.push(`Donation #${di + 1}: enter the fund, foundation, or institute name.`);
      }
      for (const accKey of ['assesseeAccount', 'receiverAccount']) {
        const raw = String(d[accKey] ?? '').trim();
        if (raw && !/^\d{10,20}$/.test(raw.replace(/[\s-]/g, ''))) {
          issues.push(`Donation #${di + 1}: Invalid account number.`);
        }
      }
      if (isNegativeNumericVal(d['amount']) || !hasExplicitNumericVal(d['amount']) || Number(d['amount']) <= 0) {
        issues.push(`Donation #${di + 1}: enter a valid positive donation amount.`);
      }
    });
  }

  // Assets & Liabilities (IT-10B trigger completeness aligned with Rev10 rIT10BFields).
  const it10bAnswers = (assessment['it10bAnswers'] as Record<string, unknown> | undefined) ?? {};
  const assetsObj = (copyCtx['assets'] as Record<string, unknown> | undefined) ?? {};
  const it10bPromptYes =
    READINESS_IT10B_KEYS.some((k) => readinessAnswer(assessment, it10bAnswers, k) === 'Yes') ||
    assessment['it10bRequired'] === true ||
    assessment['it10bRequired'] === 'Yes' ||
    it10bAnswers['it10bRequired'] === 'Yes';
  const netWealthOver50L = computeAssetsNetWealthForReadiness(assetsObj) > 5000000;
  const motorVehicles = Array.isArray(assetsObj['motorVehicle'])
    ? (assetsObj['motorVehicle'] as unknown[])
    : [];
  const hasMeaningfulMotorCar = motorVehicles.some((r) => hasAnyPopulatedAssetField(r));
  const it10bTriggered = it10bPromptYes || netWealthOver50L || hasMeaningfulMotorCar;
  if (it10bTriggered) {
    let hasAssetRow = false;
    for (const val of Object.values(assetsObj)) {
      if (Array.isArray(val) && val.some((r) => hasAnyPopulatedAssetField(r))) {
        hasAssetRow = true;
        break;
      }
      if (hasExplicitNumericVal(val)) {
        hasAssetRow = true;
        break;
      }
    }
    if (!hasAssetRow) {
      issues.push('Assets & Liabilities: IT-10B is triggered, but no asset or liability entry has been recorded.');
    }
    if ((it10bPromptYes || netWealthOver50L) && !hasExplicitNumericVal(copyCtx['previousNetWealth'])) {
      issues.push('Assets & Liabilities: Previous year net wealth is required when IT-10B is triggered (enter 0 if none).');
    }
  }

  // Asset numeric sanity & motor vehicle capacity unit checks (mirroring Rev10 rValidateAssets).
  const prevNwRaw = copyCtx['previousNetWealth'];
  if (prevNwRaw !== '' && prevNwRaw !== null && prevNwRaw !== undefined && !Number.isFinite(Number(prevNwRaw))) {
    issues.push('Assets & Liabilities: Previous-year net wealth must be a valid number.');
  }
  const nonMotorcycleCars: Record<string, unknown>[] = [];
  for (const [secKey, secRows] of Object.entries(assetsObj)) {
    if (!Array.isArray(secRows)) continue;
    secRows.forEach((rawRow, rIdx) => {
      if (!rawRow || typeof rawRow !== 'object') return;
      const r = rawRow as Record<string, unknown>;
      for (const [fk, fv] of Object.entries(r)) {
        if (fk === 'businessCapital') {
          if (fv !== '' && fv !== null && fv !== undefined && typeof fv !== 'boolean' && !Number.isFinite(Number(fv))) {
            issues.push(`Assets (${secKey}) #${rIdx + 1}: businessCapital must be a valid number.`);
          }
        } else if (/amount|cost|value|cash|liability|balance|area|capital|deposit/i.test(fk) && isNegativeNumericVal(fv)) {
          issues.push(`Assets (${secKey}) #${rIdx + 1}: ${fk} cannot be negative.`);
        }
      }
      if (secKey === 'motorVehicle') {
        if (
          hasExplicitNumericVal(r['engineCapacityValue']) &&
          !['CC', 'KW'].includes(String(r['engineCapacityUnit'] ?? '').toUpperCase())
        ) {
          issues.push(`Motor Vehicle #${rIdx + 1}: select engine capacity unit (CC or KW).`);
        }
        if (hasAnyPopulatedAssetField(r) && String(r['vehicleType'] ?? '').trim() !== 'Motorcycle') {
          nonMotorcycleCars.push(r);
        }
      }
    });
  }

  // Multi-car KW / missing engine capacity environmental surcharge check (mirroring Rev10 rValidatePayment).
  const paymentObj = (copyCtx['payment'] as Record<string, unknown> | undefined) ?? {};
  const hasManualEnv = hasExplicitNumericVal(paymentObj['environmentalSurcharge']);
  if (taxable !== 'No' && nonMotorcycleCars.length > 1 && !hasManualEnv) {
    const hasKw = nonMotorcycleCars.some(
      (mv) => String(mv['engineCapacityUnit'] ?? 'CC').toUpperCase() === 'KW',
    );
    const hasMissing = nonMotorcycleCars.some((mv) => !hasExplicitNumericVal(mv['engineCapacityValue']));
    if (hasKw || hasMissing) {
      issues.push(
        'Environmental surcharge for >1 motor vehicle with electric (KW) rating or unspecified engine capacity is UNVERIFIED.',
      );
    }
  }

  // Active-head-only SRO reduced-rate tax completeness (inactive retained rows are excluded).
  let sroIssueAdded = false;
  for (const head of activeHeads) {
    if (sroIssueAdded) break;
    const rows = Array.isArray(entries[head]) ? (entries[head] as Record<string, unknown>[]) : [];
    for (const row of rows) {
      if (!row || typeof row !== 'object') continue;
      if (isReducedRateReadinessRow(head, row)) {
        if (!hasExplicitNumericVal(row['applicableTax']) || row['_applicableTaxStale'] === true) {
          issues.push(
            `Tax & Payment: Reduced-rate SRO declaration in ${HEAD_LABELS_FOR_READINESS[head] ?? head} requires an up-to-date Applicable Tax amount.`,
          );
          sroIssueAdded = true;
          break;
        }
      }
    }
  }

  return { valid: issues.length === 0, issues };
}


