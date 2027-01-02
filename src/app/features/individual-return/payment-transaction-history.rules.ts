import { projectIndividualLedgerRows } from './individual-ledger-projection.js';
import {
  INDIVIDUAL_REGULAR_STORAGE_KEY,
  StorageLike,
  parseIndividualRegularContextKey,
} from '../../core/state/recent-drafts.rules';
import { SimulatedSettlementRecord } from '../../core/state/simulated-payment.rules';
import {
  HistoricalReturnSnapshot,
  cleanHistoricalDisplayLabel,
  getDesignatedIndividualDemoAccount,
} from './individual-historical-fixture.rules';
import { REGULAR_RETURN_PROTOTYPE_FILE } from '../entry/service-selection/regular-return-prototype-url.rules';
import { buildIndividualRegularLandingUrl } from './individual-assessment-modal/individual-assessment-modal.rules';

export type UnifiedLedgerBucket =
  | 'source'
  | 'ait'
  | 'return'
  | 'refund'
  | 'carry'
  | 'liability'
  | 'unverified';

export type UnifiedLedgerOrigin = 'historical' | 'submitted' | 'draft';

export interface UnifiedLedgerRow {
  readonly id: string;
  readonly origin: UnifiedLedgerOrigin;
  readonly assessmentYear: string;
  readonly draftId: string | null;
  readonly draftLabel: string;
  readonly date: string;
  readonly bucket: UnifiedLedgerBucket;
  readonly category: string;
  readonly item: string;
  readonly authority: string;
  readonly documentType: string;
  readonly reference: string;
  readonly declaredAmount: number | null;
  readonly availableAmount: number | null;
  readonly documentAmount: number | null;
  readonly includedAmount: number | null;
  readonly status: string;
  readonly statusTone: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  readonly readOnly: boolean;
  readonly isDuplicateExcluded: boolean;
  readonly isSuperseded?: boolean;
  readonly isSample: boolean;
  readonly editStep: 'income' | 'payment' | null;
  readonly sourceHead?: string;
  readonly sourceIndex?: number;
  readonly details: Readonly<Record<string, string>>;
}

export interface UnifiedLedgerGroupSummary {
  readonly sourceTaxCredits: number;
  readonly advanceTaxCredits: number;
  readonly taxPaidWithReturn: number;
  readonly refundAndAdjustments: number;
  readonly liabilities: number;
  readonly excludedDuplicateCount: number;
  readonly totalRecognizedCredits: number;
}

export interface DraftLedgerOption {
  readonly key: string;
  readonly draftId: string | null;
  readonly assessmentYear: string;
  readonly label: string;
}

const HEAD_LABELS: Readonly<Record<string, string>> = {
  employment: 'Income from Employment',
  rent: 'Income from Rent',
  agriculture: 'Income from Agriculture',
  business: 'Income from Business',
  capitalGains: 'Capital Gains',
  financialAssets: 'Income from Financial Assets',
  otherSources: 'Income from Other Sources',
  firm: 'Share of Income from Firm',
  aop: 'Share of Income from AoP',
  foreign: 'Foreign Income',
  spouseMinor: 'Spouse / Minor Income',
};

const EXT_KIND_META: Readonly<Record<string, { label: string; bucket: UnifiedLedgerBucket }>> = {
  importSource: { label: 'Import source tax', bucket: 'source' },
  vehicleSource: { label: 'Commercial vehicle source tax', bucket: 'source' },
  otherSource: { label: 'Other source tax', bucket: 'source' },
  aitCar: { label: 'AIT on car', bucket: 'ait' },
  ait154: { label: 'AIT under section 154', bucket: 'ait' },
  aitImport: { label: 'AIT on import', bucket: 'ait' },
  returnPayment: { label: 'Tax paid with return [Section 173]', bucket: 'return' },
  refund: { label: 'Refund adjustment', bucket: 'refund' },
  carry: { label: 'Carry-forward adjustment', bucket: 'carry' },
  environment: { label: 'Environmental surcharge payment', bucket: 'unverified' },
};

function hasValue(value: unknown): boolean {
  return value !== undefined && value !== null && String(value).trim() !== '';
}

function toNum(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function toOptionalNum(value: unknown): number | null {
  if (!hasValue(value)) {
    return null;
  }
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function cleanTin(value: unknown): string {
  return String(value ?? '').replace(/\D/g, '');
}

function normalizeDocFamily(dt: unknown): string {
  const s = String(dt ?? '').trim().toLowerCase();
  if (!s) return '';
  if (s === 'certificate' || s === 'tds certificate') return 'certificate';
  if (s === 'challan' || s === 'tds challan') return 'challan';
  if (s === 'ibas++') return 'ibas++';
  return '';
}

export interface Sec86ProofParts {
  readonly ay: string;
  readonly dt: string;
  readonly au: string;
  readonly rf: string;
  readonly da: string;
}

export function extractSec86ProofParts(obj: Record<string, unknown> | null | undefined): Sec86ProofParts | null {
  if (!obj) return null;
  const ay = String(obj['assessmentYear'] ?? obj['ay'] ?? '').trim().toLowerCase();
  const dt = String(obj['documentType'] ?? obj['purpose'] ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
  const au = String(obj['authority'] ?? obj['depositingAuthority'] ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
  const rf = String(obj['reference'] ?? obj['challanNo'] ?? obj['certificateNo'] ?? '').trim().toLowerCase().replace(/\s+/g, '');
  const da = String(obj['date'] ?? obj['paymentDate'] ?? '').trim().toLowerCase();
  if (!rf && !au && !da) return null;
  return { ay, dt, au, rf, da };
}

/**
 * Exact Section 86 proof identity matcher aligned with Rev10 `rSec86ProofsMatch`.
 */
export function sec86ProofsMatch(
  a: Record<string, unknown> | null | undefined,
  b: Record<string, unknown> | null | undefined,
): boolean {
  const pa = extractSec86ProofParts(a);
  const pb = extractSec86ProofParts(b);
  if (!pa || !pb) return false;
  if (pa.ay && pb.ay && pa.ay !== pb.ay) return false;
  const fa = normalizeDocFamily(pa.dt);
  const fb = normalizeDocFamily(pb.dt);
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
}

function capClaimAmount(
  amount: number,
  obj: Record<string, unknown> | null | undefined,
  entry: Record<string, unknown> | null | undefined,
): number {
  const caps = [toNum(amount)];
  if (obj && hasValue(obj['documentAmount'])) {
    caps.push(Math.max(0, toNum(obj['documentAmount'])));
  }
  if (entry && hasValue(entry['ledgerAvailable'])) {
    caps.push(Math.max(0, toNum(entry['ledgerAvailable'])));
  } else if (obj && hasValue(obj['ledgerAvailable'])) {
    caps.push(Math.max(0, toNum(obj['ledgerAvailable'])));
  }
  return Math.max(0, Math.min(...caps));
}

function sourceTypeOf(entry: Record<string, unknown>): string {
  return String(entry['type'] ?? entry['businessCategory'] ?? entry['propertyType'] ?? '');
}

function isAgriU41(entry: Record<string, unknown>): boolean {
  return String(entry['subType'] ?? entry['type'] ?? '').toLowerCase().includes('41(6)');
}

function isBizU56(entry: Record<string, unknown>): boolean {
  return Boolean(entry['section56']) || String(entry['subType'] ?? entry['type'] ?? '').toLowerCase().includes('56');
}

function statusToneFor(status: string): UnifiedLedgerRow['statusTone'] {
  const low = status.toLowerCase();
  if (/duplicate|review|earlier type|unverified|not included/.test(low)) return 'warning';
  if (/liability/.test(low)) return 'danger';
  if (/adjusted|refund/.test(low)) return 'info';
  if (/saved|included|settled|submitted/.test(low)) return 'success';
  return 'neutral';
}

function mapHistoricalBucket(group: string): UnifiedLedgerBucket {
  const low = group.toLowerCase();
  if (low.includes('advance') || low.includes('ait')) return 'ait';
  if (low.includes('paid with return') || low.includes('payment')) return 'return';
  if (low.includes('refund')) return 'refund';
  if (low.includes('adjustment')) return 'carry';
  if (low.includes('surcharge') || low.includes('liability')) return 'liability';
  return 'source';
}

function compactHistoricalStatus(status: string): string {
  const low = status.toLowerCase();
  if (low.includes('simulated successful')) return 'Settled';
  if (low.includes('applied as adjustment')) return 'Adjusted next AY';
  if (low.includes('included in submitted')) return 'Included in return';
  return cleanHistoricalDisplayLabel(status) || status;
}

const DETAIL_ACRONYMS: Readonly<Record<string, string>> = {
  tds: 'TDS',
  ait: 'AIT',
  tin: 'TIN',
  ay: 'AY',
  sro: 'SRO',
  fi: 'FI',
  id: 'ID',
  nbr: 'NBR',
};

const NON_CURRENCY_DETAIL_TOKEN = /\b(percent|pct|rate|share|count|index|year|ay|id|ref|reference|no|number|code|tin|phone|mobile|date|month|day|qty|units|area|acres|sqft|duration|days|months)\b/i;
const CURRENCY_DETAIL_TOKEN = /\b(tds|ait|amount|salary|available|income|gross|turnover|cost|expense|profit|loss|deduction|tax|rebate|payment|interest|dividend|rent|value|balance|fee|surcharge|penalty|refund|adjustment|claimed|included|recognized|paid|payable|due|bonus|allowance|benefit|commission|receipt|revenue|asset|liability|equity|capital|investment|donation)\b/i;

function splitDetailKey(key: string): string {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim();
}

function formatDetailLabel(key: string): string {
  const spaced = splitDetailKey(key);
  const formatted = spaced
    .split(/\s+/)
    .map((word, idx) => {
      const low = word.toLowerCase();
      if (DETAIL_ACRONYMS[low]) {
        return DETAIL_ACRONYMS[low];
      }
      return idx === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word;
    })
    .join(' ');
  return cleanHistoricalDisplayLabel(formatted);
}

function isCurrencyDetailKey(key: string): boolean {
  const spaced = splitDetailKey(key);
  return CURRENCY_DETAIL_TOKEN.test(spaced) && !NON_CURRENCY_DETAIL_TOKEN.test(spaced);
}

function extractStringDetails(source: Record<string, unknown> | null | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!source) return out;
  for (const [key, val] of Object.entries(source)) {
    if (val === null || val === undefined || val === '' || typeof val === 'object') {
      continue;
    }
    if (key === 'externalVerification') {
      continue;
    }
    const label = formatDetailLabel(key);
    if (typeof val === 'boolean') {
      out[label] = val ? 'Yes' : 'No';
      continue;
    }
    if (typeof val === 'number' && Number.isFinite(val) && isCurrencyDetailKey(key)) {
      out[label] = `৳ ${Math.round(val).toLocaleString('en-IN')}`;
      continue;
    }
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (/^-?\d+(?:\.\d+)?$/.test(trimmed) && isCurrencyDetailKey(key)) {
        const parsed = Number(trimmed);
        if (Number.isFinite(parsed)) {
          out[label] = `৳ ${Math.round(parsed).toLocaleString('en-IN')}`;
          continue;
        }
      }
      out[label] = cleanHistoricalDisplayLabel(val);
      continue;
    }
    out[label] = String(val);
  }
  return out;
}

function readIndividualContexts(storage: StorageLike | null | undefined): Record<string, unknown> | null {
  try {
    const raw = storage?.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.version === 2 && parsed.contexts && typeof parsed.contexts === 'object' && !Array.isArray(parsed.contexts)
      ? parsed.contexts as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

/**
 * Pure read-only extraction of scoped draft contexts from `corporate-ereturn-regular-v2`.
 * Never writes or alters localStorage.
 */
export function listScopedIndividualDraftOptions(
  storage: StorageLike | null | undefined,
  activeTin: string | null | undefined,
): readonly DraftLedgerOption[] {
  const tin = cleanTin(activeTin);
  if (!storage || !tin) {
    return [];
  }
  const parsed = readIndividualContexts(storage);
  if (!parsed) return [];
  const options: DraftLedgerOption[] = [];
  for (const [contextKey, val] of Object.entries(parsed)) {
    if (!contextKey.startsWith('individual|')) continue;
    if (!val || typeof val !== 'object') continue;
    const state = val as Record<string, unknown>;
    const assessment = (state['assessment'] as Record<string, unknown> | undefined) ?? {};
    const draftTin = cleanTin(assessment['tin']);
    if (!draftTin || draftTin !== tin) continue;
    const parsedKey = parseIndividualRegularContextKey(contextKey);
    if (!parsedKey || (assessment['year'] && assessment['year'] !== parsedKey.assessmentYear)) continue;
    const label = parsedKey.draftId
      ? `Draft ${parsedKey.draftId} (AY ${parsedKey.assessmentYear})`
      : `Active draft (AY ${parsedKey.assessmentYear})`;
    options.push({
      key: contextKey,
      draftId: parsedKey.draftId,
      assessmentYear: parsedKey.assessmentYear,
      label,
    });
  }
  return options.sort((a, b) => b.assessmentYear.localeCompare(a.assessmentYear) || a.label.localeCompare(b.label));
}

/**
 * Pure viewer adapter. Recognition is owned by projectIndividualLedgerRows,
 * the same projection used by the Individual return and Tax & Payment.
 */
export function normalizeDraftLedgerRows(
  state: Record<string, unknown>,
  contextKey: string,
  assessmentYear: string,
  draftId: string | null,
  draftLabel: string,
): readonly UnifiedLedgerRow[] {
  const entries = (state['entries'] as Record<string, unknown> | undefined) ?? {};
  return projectIndividualLedgerRows(state, assessmentYear).map((row, index) => {
    const arr = entries[row.cat];
    const entry = Array.isArray(arr) && row.index !== undefined
      ? arr[row.index] as Record<string, unknown> | undefined : undefined;
    const baseProof = entry?.['claim'];
    const proof = row.claimRef ?? row.payRef ??
      (row.kind === 'base' && baseProof && typeof baseProof === 'object'
        ? baseProof as Record<string, unknown> : null);
    const bucket: UnifiedLedgerBucket = row.bucket ?? (row.kind === 'liability' ? 'liability' : 'source');
    return {
      id: `draft:${contextKey}:${row.cat}:${row.index ?? 0}:${row.kind}:${index}`,
      origin: 'draft',
      assessmentYear,
      draftId,
      draftLabel,
      date: row.date === '—' ? '' : row.date,
      bucket,
      category: row.category,
      item: row.item,
      authority: String(proof?.['authority'] ?? proof?.['depositingAuthority'] ?? proof?.['bank'] ??
        entry?.['employerName'] ?? entry?.['bankName'] ?? entry?.['organization'] ?? 'Not recorded'),
      documentType: String(proof?.['documentType'] ?? (row.kind === 'manual-payment' ? 'Manual total' :
        row.kind === 'liability' ? 'Assessment' : 'Declaration')),
      reference: row.reference,
      declaredAmount: toOptionalNum(row.declared),
      availableAmount: toOptionalNum(entry?.['ledgerAvailable'] ?? proof?.['ledgerAvailable']),
      documentAmount: toOptionalNum(proof?.['documentAmount']),
      includedAmount: row.included,
      status: row.status,
      statusTone: statusToneFor(row.status),
      readOnly: false,
      isDuplicateExcluded: /duplicate document/i.test(row.status),
      isSample: false,
      editStep: row.cat === 'payment' ? 'payment' : 'income',
      sourceHead: row.cat !== 'payment' ? row.cat : undefined,
      sourceIndex: row.index,
      details: extractStringDetails({ ...entry, ...proof }),
    } satisfies UnifiedLedgerRow;
  });
}

export function buildUnifiedIndividualLedgerRows(params: {
  readonly storage: StorageLike | null | undefined;
  readonly activeTin: string | null | undefined;
  readonly historicalSnapshots: readonly HistoricalReturnSnapshot[];
  readonly submittedRecords: readonly SimulatedSettlementRecord[];
  readonly selectedDraftKey?: string | null;
  readonly selectedAssessmentYear?: string | null;
}): {
  readonly rows: readonly UnifiedLedgerRow[];
  readonly draftOptions: readonly DraftLedgerOption[];
} {
  const tin = cleanTin(params.activeTin);
  const rows: UnifiedLedgerRow[] = [];

  // 1. Live draft rows (strictly scoped to activeTin & selected draft or single draft if none chosen)
  const submitted = params.submittedRecords.filter(rec =>
    (rec.context === 'individual-regular' || rec.context === 'individual-revised') &&
    cleanTin(rec.entityId) === tin && rec.submissionStatus === 'submitted');
  const draftOptions = listScopedIndividualDraftOptions(params.storage, tin).filter(d =>
    !submitted.some(rec => rec.assessmentYear === d.assessmentYear &&
      (rec.context === 'individual-regular' && rec.returnId === (d.draftId ?? 'default') ||
       rec.context === 'individual-revised' && rec.immutableOriginalSnapshot?.['_ledgerContextKey'] === d.key)));
  if (params.storage && tin && draftOptions.length > 0) {
    const targetDraft = params.selectedDraftKey && params.selectedDraftKey !== 'all'
      ? draftOptions.find((d) => d.key === params.selectedDraftKey)
      : params.selectedAssessmentYear
        ? draftOptions.find(d => d.assessmentYear === params.selectedAssessmentYear)
        : draftOptions[0];
    if (targetDraft) {
      try {
        const contexts = readIndividualContexts(params.storage);
        if (contexts) {
          const draftState = contexts[targetDraft.key];
          if (draftState && typeof draftState === 'object') {
            rows.push(
              ...normalizeDraftLedgerRows(
                draftState as Record<string, unknown>,
                targetDraft.key,
                targetDraft.assessmentYear,
                targetDraft.draftId,
                targetDraft.label,
              ),
            );
          }
        }
      } catch {
        // Read-only failure never mutates storage
      }
    }
  }

  // 2. Local simulated submitted settlement records for this active TIN
  if (tin) {
    for (const rec of params.submittedRecords) {
      if (rec.context !== 'individual-regular' && rec.context !== 'individual-revised') continue;
      if (cleanTin(rec.entityId) !== tin) continue;
      if (rec.submissionStatus !== 'submitted') continue;
      const isRevised = rec.context === 'individual-revised';
      const superseded = !isRevised && submitted.some(rev => rev.context === 'individual-revised' &&
        rev.assessmentYear === rec.assessmentYear && rev.immutableOriginalSnapshot?.['_ledgerOriginalKey'] === rec.key);
      const snapshot = rec.immutableOriginalSnapshot;
      const assessment = snapshot?.['assessment'] as Record<string, unknown> | undefined;
      if (snapshot && assessment && cleanTin(assessment['tin']) === tin &&
        (!assessment['year'] || assessment['year'] === rec.assessmentYear)) {
        for (const row of normalizeDraftLedgerRows(snapshot as Record<string, unknown>,
          rec.key, rec.assessmentYear, rec.returnId,
          isRevised ? 'Revised submission' : 'Submitted return')) {
          rows.push({ ...row, id: `submitted:${row.id}`, origin: 'submitted',
            readOnly: true, editStep: null, isSample: true, isSuperseded: superseded,
            status: superseded ? 'Superseded by revised return' : row.status,
            statusTone: superseded ? 'neutral' : row.statusTone });
        }
      }
      rows.push({
        id: `submitted:${rec.key}`,
        origin: 'submitted',
        assessmentYear: rec.assessmentYear,
        draftId: rec.returnId,
        draftLabel: isRevised ? `Revised submission (AY ${rec.assessmentYear})` : `Submitted return (AY ${rec.assessmentYear})`,
        date: rec.submittedAtIso?.slice(0, 10) ?? rec.paymentAtIso?.slice(0, 10) ?? '',
        bucket: 'return',
        category: isRevised ? 'Revised return settlement' : 'Return settlement',
        item: rec.paymentOutcome === 'no-payment-due' ? 'Zero-due submission' : 'Payment with return',
        authority: rec.method || 'Online settlement',
        documentType: 'Tax submission',
        reference: rec.submissionRef || rec.transactionId || rec.returnId,
        declaredAmount: rec.amountDue,
        availableAmount: null,
        documentAmount: null,
        includedAmount: rec.settledAmount,
        status: rec.paymentOutcome === 'no-payment-due' ? 'Zero-due submitted' : 'Settled',
        statusTone: 'success',
        readOnly: true,
        isDuplicateExcluded: false,
        isSample: true,
        editStep: null,
        details: {
          'Return ID': rec.returnId,
          'Submission ref': rec.submissionRef || '—',
          'Transaction ID': rec.transactionId || 'None',
          Outcome: rec.paymentOutcome,
        },
      });
    }
  }

  // 3. Three-year historical fixture snapshots (all 28 linked transactions for designated demo account)
  for (const snap of (tin === getDesignatedIndividualDemoAccount().tin ? params.historicalSnapshots : [])) {
    for (const txn of snap.ledgerTransactions) {
      const bucket = mapHistoricalBucket(txn.group);
      const status = compactHistoricalStatus(txn.status);
      rows.push({
        id: `hist:${txn.transactionId}`,
        origin: 'historical',
        assessmentYear: txn.assessmentYear,
        draftId: snap.returnId,
        draftLabel: `Historical ${snap.returnId} (AY ${txn.assessmentYear})`,
        date: txn.transactionDate,
        bucket,
        category: cleanHistoricalDisplayLabel(txn.group),
        item: cleanHistoricalDisplayLabel(txn.category),
        authority: cleanHistoricalDisplayLabel(txn.authority) || 'Not recorded',
        documentType: cleanHistoricalDisplayLabel(txn.documentType) || 'Record',
        reference: txn.reference,
        declaredAmount: txn.claimedAmount,
        availableAmount: txn.availableAmount,
        documentAmount: txn.documentAmount,
        includedAmount: txn.includedAmount,
        status,
        statusTone: statusToneFor(status),
        readOnly: true,
        isDuplicateExcluded: false,
        isSample: true,
        editStep: null,
        details: extractStringDetails(txn.details),
      });
    }
  }

  rows.sort((a, b) => {
    const ayCmp = b.assessmentYear.localeCompare(a.assessmentYear);
    if (ayCmp !== 0) return ayCmp;
    return (b.date || '').localeCompare(a.date || '');
  });

  return { rows, draftOptions };
}

export function summarizeUnifiedLedger(rows: readonly UnifiedLedgerRow[]): UnifiedLedgerGroupSummary {
  let sourceTaxCredits = 0;
  let advanceTaxCredits = 0;
  let taxPaidWithReturn = 0;
  let refundAndAdjustments = 0;
  let liabilities = 0;
  let excludedDuplicateCount = 0;

  for (const row of rows) {
    if (row.isSuperseded) continue;
    if (row.isDuplicateExcluded) {
      excludedDuplicateCount += 1;
      continue;
    }
    if (row.bucket === 'liability') {
      liabilities += toNum(row.declaredAmount);
      continue;
    }
    if (row.includedAmount === null || !Number.isFinite(row.includedAmount)) {
      continue;
    }
    switch (row.bucket) {
      case 'source':
        sourceTaxCredits += row.includedAmount;
        break;
      case 'ait':
        advanceTaxCredits += row.includedAmount;
        break;
      case 'return':
        taxPaidWithReturn += row.includedAmount;
        break;
      case 'refund':
      case 'carry':
        refundAndAdjustments += row.includedAmount;
        break;
      default:
        break;
    }
  }

  return {
    sourceTaxCredits,
    advanceTaxCredits,
    taxPaidWithReturn,
    refundAndAdjustments,
    liabilities,
    excludedDuplicateCount,
    totalRecognizedCredits:
      sourceTaxCredits + advanceTaxCredits + taxPaidWithReturn + refundAndAdjustments,
  };
}

export function buildSourceEditUrl(
  baseUri: string,
  row: UnifiedLedgerRow,
  activeTin: string | null,
): string | null {
  if (row.readOnly || !row.editStep) {
    return null;
  }
  const url = new URL(
    buildIndividualRegularLandingUrl(
      baseUri,
      REGULAR_RETURN_PROTOTYPE_FILE,
      row.assessmentYear,
      activeTin,
      row.editStep === 'payment' ? 'return' : 'income',
    ),
  );
  if (row.editStep === 'payment') {
    url.searchParams.set('step', 'payment');
  }
  if (row.draftId) {
    url.searchParams.set('draft', row.draftId);
  }
  if (row.editStep === 'income' && row.sourceHead && Number.isInteger(row.sourceIndex)) {
    url.searchParams.set('source-head', row.sourceHead);
    url.searchParams.set('source-index', String(row.sourceIndex));
  }
  return url.toString();
}
