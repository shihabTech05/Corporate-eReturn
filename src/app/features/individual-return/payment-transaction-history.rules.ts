import {
  INDIVIDUAL_REGULAR_STORAGE_KEY,
  StorageLike,
  parseIndividualRegularContextKey,
} from '../../core/state/recent-drafts.rules';
import { SimulatedSettlementRecord } from '../../core/state/simulated-payment.rules';
import {
  HistoricalReturnSnapshot,
  cleanHistoricalDisplayLabel,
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
  readonly isSample: boolean;
  readonly editStep: 'income' | 'payment' | null;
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

function extractStringDetails(source: Record<string, unknown> | null | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!source) return out;
  for (const [key, val] of Object.entries(source)) {
    if (val === null || val === undefined || val === '' || typeof val === 'object') {
      continue;
    }
    const label = cleanHistoricalDisplayLabel(
      key
        .replace(/([A-Z])/g, ' $1')
        .replace(/[_-]+/g, ' ')
        .replace(/^\w/, (c) => c.toUpperCase()),
    );
    out[label] = typeof val === 'string' ? cleanHistoricalDisplayLabel(val) : String(val);
  }
  return out;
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
  let raw: string | null = null;
  try {
    raw = storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY);
  } catch {
    return [];
  }
  if (!raw) return [];
  let parsed: Record<string, unknown> | null = null;
  try {
    const data = JSON.parse(raw);
    if (data && typeof data === 'object') {
      parsed = data as Record<string, unknown>;
    }
  } catch {
    return [];
  }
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
    if (!parsedKey) continue;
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
 * Pure read-only normalizer mirroring Rev10 `rLedgerRows()` for one scoped Individual draft object.
 */
export function normalizeDraftLedgerRows(
  state: Record<string, unknown>,
  contextKey: string,
  assessmentYear: string,
  draftId: string | null,
  draftLabel: string,
): readonly UnifiedLedgerRow[] {
  const rows: UnifiedLedgerRow[] = [];
  const seenSourceProofs: Record<string, unknown>[] = [];
  const entriesByCat = (state['entries'] as Record<string, unknown> | undefined) ?? {};

  for (const [cat, listRaw] of Object.entries(entriesByCat)) {
    if (!Array.isArray(listRaw)) continue;
    const catLabel = HEAD_LABELS[cat] ?? cat;
    listRaw.forEach((rawEntry, index) => {
      if (!rawEntry || typeof rawEntry !== 'object') return;
      const e = rawEntry as Record<string, unknown>;
      if ((cat === 'agriculture' && isAgriU41(e)) || (cat === 'business' && isBizU56(e))) {
        return;
      }
      const st = sourceTypeOf(e);
      const claimRaw = e['claim'] && typeof e['claim'] === 'object' ? (e['claim'] as Record<string, unknown>) : null;
      const claimWithAy: Record<string, unknown> | null = claimRaw
        ? { ...claimRaw, assessmentYear: String(claimRaw['assessmentYear'] ?? assessmentYear) }
        : null;
      const extraAll = Array.isArray(e['ledgerClaims']) ? e['ledgerClaims'] : [];
      const extraSaved = extraAll.filter((c): c is { saved: Record<string, unknown> } => {
        if (!c || typeof c !== 'object') return false;
        const saved = (c as Record<string, unknown>)['saved'];
        if (!saved || typeof saved !== 'object') return false;
        const amt = (saved as Record<string, unknown>)['amount'];
        if (!hasValue(amt) || !Number.isFinite(Number(amt)) || Number(amt) < 0) return false;
        if (Object.prototype.hasOwnProperty.call(saved, 'sourceType') && String((saved as Record<string, unknown>)['sourceType']) !== st) {
          return false;
        }
        return true;
      });
      const declaredRaw = [e['tds'], e['sourceTax'], e['taxDeducted']].find(hasValue);
      const hasBase = declaredRaw !== undefined;
      const pAvail = hasValue(e['ledgerAvailable']) ? Math.max(0, toNum(e['ledgerAvailable'])) : null;
      let pUsed = 0;

      if (claimWithAy || hasBase) {
        const matchingType = !claimWithAy || !claimWithAy['incomeType'] || String(claimWithAy['incomeType']) === String(e['type'] ?? '');
        let included: number | null = extraSaved.length > 0 && !claimWithAy ? 0 : toNum(claimWithAy ? claimWithAy['claimedAmount'] : declaredRaw);
        let status = claimWithAy
          ? matchingType
            ? 'Saved claim'
            : 'Claim belongs to earlier type'
          : extraSaved.length > 0
            ? 'Replaced by detailed claims'
            : 'Declared in draft';
        let isDup = false;
        if (claimWithAy && matchingType) {
          if (seenSourceProofs.some((s) => sec86ProofsMatch(s, claimWithAy))) {
            included = 0;
            status = 'Duplicate document · not included';
            isDup = true;
          } else {
            seenSourceProofs.push(claimWithAy);
            included = capClaimAmount(toNum(included), claimWithAy, e);
            if (pAvail !== null) {
              included = Math.min(included, Math.max(0, pAvail - pUsed));
              pUsed += included;
            }
          }
        }
        const ref = String(claimWithAy?.['reference'] ?? e['ledgerReference'] ?? '—');
        const date = String(claimWithAy?.['date'] ?? e['ledgerDate'] ?? '');
        rows.push({
          id: `draft:${contextKey}:${cat}:${index}:base`,
          origin: 'draft',
          assessmentYear,
          draftId,
          draftLabel,
          date,
          bucket: 'source',
          category: catLabel,
          item: st || 'Income declaration',
          authority: String(claimWithAy?.['authority'] ?? e['employerName'] ?? e['bankName'] ?? e['organization'] ?? 'Not recorded'),
          documentType: String(claimWithAy?.['documentType'] ?? 'Declaration'),
          reference: ref,
          declaredAmount: toOptionalNum(declaredRaw ?? claimWithAy?.['claimedAmount']),
          availableAmount: pAvail,
          documentAmount: toOptionalNum(claimWithAy?.['documentAmount']),
          includedAmount: included,
          status,
          statusTone: statusToneFor(status),
          readOnly: false,
          isDuplicateExcluded: isDup,
          isSample: false,
          editStep: 'income',
          details: extractStringDetails(claimWithAy ?? e),
        });
      }

      extraSaved.forEach((rec, extraIdx) => {
        const saved: Record<string, unknown> = {
          ...rec.saved,
          assessmentYear: String(rec.saved['assessmentYear'] ?? assessmentYear),
        };
        const isDup = seenSourceProofs.some((s) => sec86ProofsMatch(s, saved));
        let inc = 0;
        if (!isDup) {
          seenSourceProofs.push(saved);
          inc = capClaimAmount(toNum(saved['amount']), saved, e);
          if (pAvail !== null) {
            inc = Math.min(inc, Math.max(0, pAvail - pUsed));
            pUsed += inc;
          }
        }
        const status = isDup ? 'Duplicate document · not included' : 'Saved';
        rows.push({
          id: `draft:${contextKey}:${cat}:${index}:extra:${extraIdx}`,
          origin: 'draft',
          assessmentYear,
          draftId,
          draftLabel,
          date: String(saved['date'] ?? ''),
          bucket: 'source',
          category: catLabel,
          item: `${st || 'Income'} · source-tax document`,
          authority: String(saved['authority'] ?? saved['depositingAuthority'] ?? 'Not recorded'),
          documentType: String(saved['documentType'] ?? 'Document'),
          reference: String(saved['reference'] ?? '—'),
          declaredAmount: toOptionalNum(saved['amount']),
          availableAmount: pAvail,
          documentAmount: toOptionalNum(saved['documentAmount']),
          includedAmount: isDup ? 0 : inc,
          status,
          statusTone: statusToneFor(status),
          readOnly: false,
          isDuplicateExcluded: isDup,
          isSample: false,
          editStep: 'income',
          details: extractStringDetails(saved),
        });
      });
    });
  }

  const payment = (state['payment'] as Record<string, unknown> | undefined) ?? {};
  const ledgerItemsRaw = Array.isArray(payment['ledgerItems']) ? payment['ledgerItems'] : [];
  const savedPay = ledgerItemsRaw.filter((x): x is { kind: string; saved: Record<string, unknown> } => {
    if (!x || typeof x !== 'object') return false;
    const rec = x as Record<string, unknown>;
    return typeof rec['kind'] === 'string' && rec['kind'] in EXT_KIND_META && !!rec['saved'] && typeof rec['saved'] === 'object';
  });

  const manualMap: readonly [string, string, UnifiedLedgerBucket][] = [
    ['advanceTax', 'Advance income tax', 'ait'],
    ['taxPaidWithReturn', 'Tax paid with return', 'return'],
    ['refundAdjustment', 'Refund adjustment', 'refund'],
    ['carryForward', 'Carry-forward adjustment', 'carry'],
  ];
  for (const [key, label, bucket] of manualMap) {
    if (!hasValue(payment[key])) continue;
    const replaced = savedPay.some((x) => EXT_KIND_META[x.kind]?.bucket === bucket);
    const status = replaced ? 'Replaced by detailed records' : 'Entered in draft';
    rows.push({
      id: `draft:${contextKey}:pay-manual:${key}`,
      origin: 'draft',
      assessmentYear,
      draftId,
      draftLabel,
      date: '',
      bucket,
      category: 'Tax & payment',
      item: label,
      authority: 'Taxpayer entry',
      documentType: 'Manual total',
      reference: '—',
      declaredAmount: toOptionalNum(payment[key]),
      availableAmount: null,
      documentAmount: null,
      includedAmount: replaced ? 0 : toNum(payment[key]),
      status,
      statusTone: statusToneFor(status),
      readOnly: false,
      isDuplicateExcluded: false,
      isSample: false,
      editStep: 'payment',
      details: { Source: 'Tax & payment summary field', Status: status },
    });
  }

  if (hasValue(payment['environmentalSurcharge'])) {
    rows.push({
      id: `draft:${contextKey}:pay-liability:env`,
      origin: 'draft',
      assessmentYear,
      draftId,
      draftLabel,
      date: '',
      bucket: 'liability',
      category: 'Tax & payment',
      item: 'Environmental surcharge assessed',
      authority: 'Statutory liability',
      documentType: 'Assessment',
      reference: '—',
      declaredAmount: toOptionalNum(payment['environmentalSurcharge']),
      availableAmount: null,
      documentAmount: null,
      includedAmount: null,
      status: 'Liability · not a payment',
      statusTone: 'danger',
      readOnly: false,
      isDuplicateExcluded: false,
      isSample: false,
      editStep: 'payment',
      details: { Note: 'Recorded as liability, never counted as a tax credit.' },
    });
  }

  const seenPayProofs: Array<{ kind: string; proof: Record<string, unknown> }> = [];
  savedPay.forEach((x, idx) => {
    const meta = EXT_KIND_META[x.kind];
    const ref = x.kind === 'refund'
      ? String(x.saved['returnRef'] ?? x.saved['reference'] ?? '—')
      : String(x.saved['reference'] ?? '—');
    const dt = x.kind === 'refund'
      ? String(x.saved['filingDate'] ?? x.saved['date'] ?? '')
      : String(x.saved['date'] ?? '');
    const proof = {
      ...x.saved,
      reference: ref,
      date: dt,
      assessmentYear: String(x.saved['assessmentYear'] ?? assessmentYear),
    };
    let inc: number | null = meta.bucket === 'unverified' ? null : toNum(x.saved['amount']);
    let status = meta.bucket === 'unverified' ? 'Treatment unverified' : 'Saved';
    let isDup = false;

    if (meta.bucket === 'source') {
      if (seenSourceProofs.some((s) => sec86ProofsMatch(s, proof))) {
        inc = 0;
        status = 'Duplicate document · not included';
        isDup = true;
      } else {
        seenSourceProofs.push(proof);
        inc = capClaimAmount(toNum(x.saved['amount']), proof, null);
      }
    } else if (meta.bucket !== 'unverified') {
      if (seenPayProofs.some((s) => s.kind === x.kind && sec86ProofsMatch(s.proof, proof))) {
        inc = 0;
        status = 'Duplicate document · not included';
        isDup = true;
      } else {
        seenPayProofs.push({ kind: x.kind, proof });
      }
    }

    rows.push({
      id: `draft:${contextKey}:pay-item:${idx}`,
      origin: 'draft',
      assessmentYear,
      draftId,
      draftLabel,
      date: dt,
      bucket: meta.bucket,
      category: 'Tax & payment',
      item: meta.label,
      authority: String(x.saved['authority'] ?? x.saved['bank'] ?? 'Not recorded'),
      documentType: String(x.saved['documentType'] ?? (x.kind === 'refund' ? 'Refund record' : 'Challan / document')),
      reference: ref,
      declaredAmount: toOptionalNum(x.saved['amount']),
      availableAmount: null,
      documentAmount: toOptionalNum(x.saved['documentAmount']),
      includedAmount: inc,
      status,
      statusTone: statusToneFor(status),
      readOnly: false,
      isDuplicateExcluded: isDup,
      isSample: false,
      editStep: 'payment',
      details: extractStringDetails(x.saved),
    });
  });

  return rows;
}

export function buildUnifiedIndividualLedgerRows(params: {
  readonly storage: StorageLike | null | undefined;
  readonly activeTin: string | null | undefined;
  readonly historicalSnapshots: readonly HistoricalReturnSnapshot[];
  readonly submittedRecords: readonly SimulatedSettlementRecord[];
  readonly selectedDraftKey?: string | null;
}): {
  readonly rows: readonly UnifiedLedgerRow[];
  readonly draftOptions: readonly DraftLedgerOption[];
} {
  const tin = cleanTin(params.activeTin);
  const rows: UnifiedLedgerRow[] = [];

  // 1. Live draft rows (strictly scoped to activeTin & selected draft or single draft if none chosen)
  const draftOptions = listScopedIndividualDraftOptions(params.storage, tin);
  if (params.storage && tin && draftOptions.length > 0) {
    const targetDraft = params.selectedDraftKey && params.selectedDraftKey !== 'all'
      ? draftOptions.find((d) => d.key === params.selectedDraftKey)
      : draftOptions[0];
    if (targetDraft) {
      try {
        const raw = params.storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Record<string, unknown>;
          const draftState = parsed[targetDraft.key];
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
  for (const snap of params.historicalSnapshots) {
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
  return url.toString();
}
