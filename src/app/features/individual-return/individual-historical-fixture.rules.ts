import {
  INDIVIDUAL_REGULAR_STORAGE_KEY,
  StorageLike,
} from '../../core/state/recent-drafts.rules';
import { SIGN_IN_DEMO_ACCOUNTS } from '../entry/portal-entry/portal-demo-accounts.rules';
import { RAW_INDIVIDUAL_HISTORICAL_FIXTURE } from './individual-historical-fixture.data';

export const INDIVIDUAL_HISTORICAL_STORAGE_KEY = 'ereturn-individual-historical-v1';
export const INDIVIDUAL_HISTORICAL_IDEMPOTENCY_KEY =
  RAW_INDIVIDUAL_HISTORICAL_FIXTURE.seedPolicy.idempotencyKey;

export interface HistoricalSessionLike {
  readonly accountType: 'individual' | 'company' | 'unknown';
  readonly taxpayerTin?: string;
  readonly taxpayerName?: string;
}

export interface HistoricalIncomeSource {
  readonly sourceId: string;
  readonly head: string;
  readonly label: string;
  readonly grossIncome: number;
  readonly exemptIncome: number;
  readonly taxableIncome: number;
  readonly nonCashBenefit: number;
  readonly sourceTaxTransactionIds: readonly string[];
  readonly sourceTaxDeducted: number;
  readonly details: Readonly<Record<string, unknown>>;
}

export interface HistoricalLedgerTransaction {
  readonly transactionId: string;
  readonly assessmentYear: string;
  readonly group: string;
  readonly category: string;
  readonly incomeSourceId: string | null;
  readonly authority: string;
  readonly documentType: string;
  readonly reference: string;
  readonly transactionDate: string;
  readonly availableAmount: number;
  readonly documentAmount: number;
  readonly claimedAmount: number;
  readonly includedAmount: number;
  readonly status: string;
  readonly source: string;
  readonly details: Readonly<Record<string, unknown>>;
}

export interface HistoricalDocumentRef {
  readonly type: string;
  readonly reference: string;
  readonly simulated: boolean;
  readonly readOnly: boolean;
}

export interface HistoricalReturnSnapshot {
  readonly assessmentYear: string;
  readonly incomePeriod: { readonly from: string; readonly to: string };
  readonly returnId: string;
  readonly filingType: string;
  readonly submissionDate: string;
  readonly recordStatus: string;
  readonly readOnly: boolean;
  readonly syntheticProvenance: true;
  readonly assessment: {
    readonly taxpayerType: string;
    readonly residency: string;
    readonly incomeHeads: readonly string[];
    readonly source: string;
  };
  readonly incomeSources: readonly HistoricalIncomeSource[];
  readonly incomeSummary: {
    readonly grossIncome: number;
    readonly exemptIncome: number;
    readonly taxableIncome: number;
    readonly cashSourceOfFund: number;
    readonly netNonCashBenefits: number;
  };
  readonly taxSummary: {
    readonly grossAssessedTax: number;
    readonly investmentRebate: number;
    readonly otherLiabilities: number;
    readonly surcharges: number;
    readonly netTaxLiability: number;
    readonly sourceTaxCredit: number;
    readonly advanceTaxCredit: number;
    readonly priorRefundAdjustment: number;
    readonly creditsBeforeSettlement: number;
    readonly netBeforeSettlement: number;
    readonly taxPaidWithReturn: number;
    readonly totalRecognizedCredits: number;
    readonly refundAtSubmission: number;
    readonly refundDisbursed: number;
    readonly outstandingAfterSettlement: number;
    readonly calculationEvidence: string;
  };
  readonly wealthSnapshot: {
    readonly previousNetWealth: number;
    readonly assets: Readonly<Record<string, number>>;
    readonly grossAssets: number;
    readonly liabilities: Readonly<Record<string, number>>;
    readonly totalLiabilities: number;
    readonly netWealth: number;
    readonly netWealthIncrease: number;
    readonly cashSourceOfFund: number;
    readonly expenditure: {
      readonly livingAndOtherExpenses: number;
      readonly taxPaidAndWithheld: number;
      readonly total: number;
    };
    readonly reconciliationDifference: number;
  };
  readonly ledgerTransactions: readonly HistoricalLedgerTransaction[];
  readonly documents: readonly HistoricalDocumentRef[];
}

export interface HistoricalAutofillConfirmation {
  readonly assessmentYear: '2026-2027';
  readonly previousNetWealth: number;
  readonly sourceReturnId: string;
  readonly confirmedAtIso: string;
  readonly creditsCarried: 0;
  readonly targetDraftKey: string;
}

export interface HistoricalFixtureEnvelope {
  readonly version: 1;
  readonly idempotencyKey: string;
  readonly targetTin: string;
  readonly syntheticData: true;
  readonly readOnlyHistoricalYears: true;
  readonly noPriorYearRecalculation: true;
  readonly noCrossYearCreditCarry: true;
  readonly snapshotsByYear: Readonly<Record<string, HistoricalReturnSnapshot>>;
  readonly newAssessmentYearAutofill: HistoricalAutofillConfirmation | null;
  readonly seededAtIso: string;
  readonly updatedAtIso: string;
}

export interface HistoricalSeedResult {
  readonly ok: boolean;
  readonly seeded: boolean;
  readonly skippedNonDemo?: boolean;
  readonly corrupt?: boolean;
  readonly error?: string;
  readonly envelope: HistoricalFixtureEnvelope | null;
}

export interface HistoricalAutofillResult {
  readonly ok: boolean;
  readonly corrupt?: boolean;
  readonly error?: string;
  readonly confirmation?: HistoricalAutofillConfirmation;
  readonly envelope?: HistoricalFixtureEnvelope;
}

export interface HistoricalLedgerGroupSummary {
  readonly group: string;
  readonly count: number;
  readonly includedCount: number;
  readonly availableTotal: number;
  readonly includedTotal: number;
}

export interface HistoricalRefundLink {
  readonly originAssessmentYear: string;
  readonly originTransactionId: string;
  readonly originAmount: number;
  readonly originDisbursedAmount: number;
  readonly targetAssessmentYear: string;
  readonly targetTransactionId: string;
  readonly targetIncludedAmount: number;
}

export interface HistoricalDocumentHtml {
  readonly type: string;
  readonly reference: string;
  readonly filename: string;
  readonly simulated: true;
  readonly readOnly: true;
  readonly html: string;
}

export interface HistoricalValidationReport {
  readonly ok: boolean;
  readonly years: number;
  readonly transactionRows: number;
  readonly includedTransactionRows: number;
  readonly incomeSourceRows: number;
  readonly uniqueTransactionIdsAndReferences: boolean;
  readonly incomeTotalsReconciled: boolean;
  readonly taxAndLedgerTotalsReconciled: boolean;
  readonly wealthContinuityReconciled: boolean;
  readonly priorRefundAdjustmentLinkedExactlyOnce: boolean;
  readonly currentYearEmpty: boolean;
  readonly errors: readonly string[];
}

const HISTORICAL_LABEL_MAP: Readonly<Record<string, string>> = {
  'Sample refund adjustment record': 'Refund adjustment record',
  'Sample return refund balance': 'Return refund balance',
  'Sample Services Ltd': 'Dhaka Services Ltd',
  'Sample Consulting Ltd': 'Delta Consulting Ltd',
  'Sample Bank A': 'Sonali Bank PLC',
  'Sample Tenant': 'Commercial Tenant',
  'Sample Company B': 'Square Pharmaceuticals PLC',
  'Sample Savings Office': 'National Savings Directorate',
  'Sample Training Centre': 'Bangladesh Institute of Management',
  'Sample tax circle': 'Taxes Circle-04, Dhaka',
  'Sample motor vehicle office': 'BRTA Dhaka Metro',
  'Sample Customs Office': 'Chattogram Custom House',
  'Sample Agreement Counterparty': 'Property Lessee',
  'Sample Public Office': 'Office of the Chief Accounts Officer',
  'Sample payment service': 'e-Challan / Sonali Bank',
  'Sample branch': 'Motijheel Branch',
  'Sample certificate': 'Tax Certificate',
  'Sample property agreement': 'Lease Agreement',
  'Sample Trade': 'Rahman Enterprise',
  'Sample transport business': 'Transport Business',
  'Simulated payment with return': 'Payment with return',
  'Simulated challan': 'A-Challan',
  'Simulated successful settlement': 'Settled',
  'Internet Banking (simulated)': 'Internet Banking',
  'Included in submitted sample': 'Included in return',
  'Applied as adjustment in next sample assessment year': 'Adjusted in next AY',
  'Submitted (simulated historical snapshot)': 'Submitted',
  'Signing money (sample declared taxable amount)': 'Signing money',
  'Section 173 (no sample claim)': 'Section 173',
  sampleLoanBalance: 'Loan balance',
  'Sample loan balance': 'Loan balance',
};

export function cleanHistoricalDisplayLabel(raw: string | null | undefined): string {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return '';
  if (Object.prototype.hasOwnProperty.call(HISTORICAL_LABEL_MAP, trimmed)) {
    return HISTORICAL_LABEL_MAP[trimmed];
  }
  let cleaned = trimmed;
  for (const [pattern, replacement] of Object.entries(HISTORICAL_LABEL_MAP)) {
    if (cleaned.includes(pattern)) {
      cleaned = cleaned.split(pattern).join(replacement);
    }
  }
  cleaned = cleaned
    .replace(/\s*\((?:simulated|sample|synthetic|demo)[^)]*\)/gi, '')
    .replace(/^(?:sample|simulated|synthetic)\s+/i, '')
    .replace(/\b(?:simulated|synthetic)\s+/gi, '')
    .replace(/\bsample\s+/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (!cleaned) return '';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function normalizeDigits(raw: string | null | undefined): string {
  return String(raw ?? '').replace(/\D/g, '');
}

export function getDesignatedIndividualDemoAccount(): {
  readonly tin: string;
  readonly displayName: string;
} {
  const demo = SIGN_IN_DEMO_ACCOUNTS.find((a) => a.accountType === 'individual');
  return {
    tin: demo?.tin ?? '482910374652',
    displayName: demo?.displayName ?? 'Nasim Rahman',
  };
}

/**
 * Strictly matches ONLY the existing explicitly designated individual demo account.
 * Never returns true for real, newly registered, unknown, or company sessions.
 */
export function isDesignatedIndividualDemoAccount(
  session: HistoricalSessionLike | null | undefined,
): boolean {
  if (!session || session.accountType !== 'individual') {
    return false;
  }
  const demo = getDesignatedIndividualDemoAccount();
  return normalizeDigits(session.taxpayerTin) === demo.tin;
}

function buildFrozenSnapshotsFromFixture(): Readonly<Record<string, HistoricalReturnSnapshot>> {
  const map: Record<string, HistoricalReturnSnapshot> = {};
  for (const item of RAW_INDIVIDUAL_HISTORICAL_FIXTURE.historicalReturns) {
    const cloned = JSON.parse(JSON.stringify(item)) as Omit<
      HistoricalReturnSnapshot,
      'syntheticProvenance'
    >;
    map[item.assessmentYear] = {
      ...cloned,
      readOnly: true,
      syntheticProvenance: true,
    };
  }
  return map;
}

export function getEmptyCategoryStates(): readonly string[] {
  return [...RAW_INDIVIDUAL_HISTORICAL_FIXTURE.emptyCategoryStates];
}

export function getNewAssessmentYearFixtureConfig() {
  return {
    ...RAW_INDIVIDUAL_HISTORICAL_FIXTURE.newAssessmentYear,
    incomeSources: [] as const,
    ledgerTransactions: [] as const,
  };
}

export function readHistoricalFixtureEnvelope(
  storage: StorageLike | null,
):
  | { readonly ok: true; readonly envelope: HistoricalFixtureEnvelope | null }
  | { readonly ok: false; readonly corrupt: true; readonly error: string } {
  if (!storage) {
    return { ok: true, envelope: null };
  }
  let raw: string | null = null;
  try {
    raw = storage.getItem(INDIVIDUAL_HISTORICAL_STORAGE_KEY);
  } catch (err) {
    return {
      ok: false,
      corrupt: true,
      error: err instanceof Error ? err.message : 'Unable to read historical snapshot storage.',
    };
  }
  if (raw === null || raw === '') {
    return { ok: true, envelope: null };
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      (parsed as Record<string, unknown>)['version'] !== 1 ||
      typeof (parsed as Record<string, unknown>)['snapshotsByYear'] !== 'object' ||
      (parsed as Record<string, unknown>)['snapshotsByYear'] === null
    ) {
      return {
        ok: false,
        corrupt: true,
        error: 'Stored historical snapshot data is invalid and was preserved untouched.',
      };
    }
    return { ok: true, envelope: parsed as HistoricalFixtureEnvelope };
  } catch {
    return {
      ok: false,
      corrupt: true,
      error: 'Stored historical snapshot JSON is corrupted and was preserved untouched.',
    };
  }
}

/**
 * Idempotently merges missing immutable synthetic historical snapshots for the
 * designated individual demo account ONLY. Never overwrites existing user data
 * or corrupt storage bytes.
 */
export function seedIndividualHistoricalFixtureForDemo(
  storage: StorageLike | null,
  session: HistoricalSessionLike | null | undefined,
  nowIso: string = new Date().toISOString(),
): HistoricalSeedResult {
  if (!isDesignatedIndividualDemoAccount(session)) {
    return { ok: true, seeded: false, skippedNonDemo: true, envelope: null };
  }
  const readRes = readHistoricalFixtureEnvelope(storage);
  if (!readRes.ok) {
    return {
      ok: false,
      seeded: false,
      corrupt: true,
      error: readRes.error,
      envelope: null,
    };
  }

  const demo = getDesignatedIndividualDemoAccount();
  const fixtureMap = buildFrozenSnapshotsFromFixture();
  const existing = readRes.envelope;

  const mergedSnapshots: Record<string, HistoricalReturnSnapshot> = existing
    ? { ...existing.snapshotsByYear }
    : {};
  let addedMissing = false;
  for (const [year, snapshot] of Object.entries(fixtureMap)) {
    if (!Object.prototype.hasOwnProperty.call(mergedSnapshots, year)) {
      mergedSnapshots[year] = snapshot;
      addedMissing = true;
    }
  }

  const nextEnvelope: HistoricalFixtureEnvelope = existing
    ? {
        ...existing,
        snapshotsByYear: mergedSnapshots,
        updatedAtIso: addedMissing ? nowIso : existing.updatedAtIso,
      }
    : {
        version: 1,
        idempotencyKey: INDIVIDUAL_HISTORICAL_IDEMPOTENCY_KEY,
        targetTin: demo.tin,
        syntheticData: true,
        readOnlyHistoricalYears: true,
        noPriorYearRecalculation: true,
        noCrossYearCreditCarry: true,
        snapshotsByYear: mergedSnapshots,
        newAssessmentYearAutofill: null,
        seededAtIso: nowIso,
        updatedAtIso: nowIso,
      };

  const needsWrite = !existing || addedMissing;
  if (needsWrite && storage) {
    try {
      storage.setItem(INDIVIDUAL_HISTORICAL_STORAGE_KEY, JSON.stringify(nextEnvelope));
    } catch (err) {
      return {
        ok: false,
        seeded: false,
        error: err instanceof Error ? err.message : 'Unable to save historical return records.',
        envelope: null,
      };
    }
  }

  return {
    ok: true,
    seeded: needsWrite,
    envelope: nextEnvelope,
  };
}

export function getHistoricalSnapshotsOrdered(
  envelope: HistoricalFixtureEnvelope | null,
): readonly HistoricalReturnSnapshot[] {
  if (!envelope) {
    return [];
  }
  return Object.values(envelope.snapshotsByYear).sort((a, b) =>
    a.assessmentYear.localeCompare(b.assessmentYear),
  );
}

export function getHistoricalLedgerGroupSummary(
  snapshot: HistoricalReturnSnapshot,
): readonly HistoricalLedgerGroupSummary[] {
  const byGroup = new Map<
    string,
    { count: number; includedCount: number; availableTotal: number; includedTotal: number }
  >();
  for (const txn of snapshot.ledgerTransactions) {
    const cur = byGroup.get(txn.group) ?? {
      count: 0,
      includedCount: 0,
      availableTotal: 0,
      includedTotal: 0,
    };
    cur.count += 1;
    if (txn.includedAmount > 0) {
      cur.includedCount += 1;
    }
    cur.availableTotal += txn.availableAmount;
    cur.includedTotal += txn.includedAmount;
    byGroup.set(txn.group, cur);
  }
  return Array.from(byGroup.entries()).map(([group, stats]) => ({
    group,
    ...stats,
  }));
}

export function getHistoricalRefundLinkage(
  snapshots: readonly HistoricalReturnSnapshot[],
): readonly HistoricalRefundLink[] {
  const links: HistoricalRefundLink[] = [];
  const allTxns = snapshots.flatMap((s) => s.ledgerTransactions);
  const byId = new Map(allTxns.map((t) => [t.transactionId, t]));

  for (const txn of allTxns) {
    const originId = txn.details['originRefundTransactionId'];
    if (typeof originId !== 'string' || !originId) {
      continue;
    }
    const origin = byId.get(originId);
    if (!origin) {
      continue;
    }
    links.push({
      originAssessmentYear: origin.assessmentYear,
      originTransactionId: origin.transactionId,
      originAmount: origin.availableAmount,
      originDisbursedAmount: Number(origin.details['disbursedAmount'] ?? 0),
      targetAssessmentYear: txn.assessmentYear,
      targetTransactionId: txn.transactionId,
      targetIncludedAmount: txn.includedAmount,
    });
  }
  return links;
}

/**
 * Applies explicit user-confirmed previousNetWealth autofill for AY 2026-2027
 * from SIM-2025-RETURN (BDT 3,600,000).
 * Enforces:
 * - Explicit user confirmation flag must be true.
 * - Designated individual demo account only.
 * - ZERO prior-year credits carried into 2026-2027.
 * - Never overwrites corrupt regular draft storage bytes.
 */
export function confirmAutofillPreviousNetWealthFor2026(
  storage: StorageLike | null,
  session: HistoricalSessionLike | null | undefined,
  confirmed: boolean,
  nowIso: string = new Date().toISOString(),
): HistoricalAutofillResult {
  if (!confirmed) {
    return {
      ok: false,
      error: 'Explicit user confirmation is required before autofilling previous net wealth.',
    };
  }
  if (!isDesignatedIndividualDemoAccount(session)) {
    return {
      ok: false,
      error: 'Previous net wealth autofill is not available for this account.',
    };
  }

  const seedRes = seedIndividualHistoricalFixtureForDemo(storage, session, nowIso);
  if (!seedRes.ok || !seedRes.envelope) {
    return {
      ok: false,
      corrupt: seedRes.corrupt,
      error: seedRes.error ?? 'Unable to load historical return record.',
    };
  }

  const cfg = RAW_INDIVIDUAL_HISTORICAL_FIXTURE.newAssessmentYear;
  const demo = getDesignatedIndividualDemoAccount();
  let targetDraftKey = `individual|${cfg.assessmentYear}|demo-${cfg.assessmentYear}`;

  // Safely merge ONLY previousNetWealth into corporate-ereturn-regular-v2 without overwriting corrupt bytes or carrying credits.
  if (storage) {
    let regularRaw: string | null = null;
    try {
      regularRaw = storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY);
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to read regular draft storage.',
      };
    }

    let regularEnv: Record<string, unknown> = { version: 2, contexts: {} };
    if (regularRaw !== null && regularRaw !== '') {
      try {
        const parsed = JSON.parse(regularRaw) as unknown;
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return {
            ok: false,
            corrupt: true,
            error:
              'Individual regular draft storage is corrupted and was preserved untouched. Resolve it before autofilling.',
          };
        }
        regularEnv = { ...(parsed as Record<string, unknown>) };
      } catch {
        return {
          ok: false,
          corrupt: true,
          error:
            'Individual regular draft storage JSON is corrupted and was preserved untouched. Resolve it before autofilling.',
        };
      }
    }

    const contexts =
      regularEnv['contexts'] && typeof regularEnv['contexts'] === 'object' && !Array.isArray(regularEnv['contexts'])
        ? { ...(regularEnv['contexts'] as Record<string, unknown>) }
        : {};

    // Reuse an existing 2026-2027 draft for this exact demo TIN if present.
    const existingMatchKey = Object.keys(contexts).find((key) => {
      if (!key.startsWith(`individual|${cfg.assessmentYear}|`)) {
        return false;
      }
      const entry = contexts[key];
      if (!entry || typeof entry !== 'object') {
        return false;
      }
      const assessment = (entry as Record<string, unknown>)['assessment'];
      const tin =
        assessment && typeof assessment === 'object'
          ? normalizeDigits(String((assessment as Record<string, unknown>)['tin'] ?? ''))
          : '';
      return tin === demo.tin;
    });

    if (existingMatchKey) {
      targetDraftKey = existingMatchKey;
    }

    const existingDraft: Record<string, unknown> =
      contexts[targetDraftKey] && typeof contexts[targetDraftKey] === 'object'
        ? { ...(contexts[targetDraftKey] as Record<string, unknown>) }
        : {
            assessment: {
              year: cfg.assessmentYear,
              period: 'July-June',
              periodFrom: cfg.incomePeriod.from,
              periodTo: cfg.incomePeriod.to,
              resident: 'Resident',
              taxpayerName: demo.displayName,
              tin: demo.tin,
            },
            entries: {},
            income: {},
            claims: [],
            extClaims: [],
            priorRefundAdjustment: 0,
          };

    // Ensure entries object exists so rev10 normalizeRegularState preserves the draft losslessly.
    if (!existingDraft['entries'] || typeof existingDraft['entries'] !== 'object' || Array.isArray(existingDraft['entries'])) {
      existingDraft['entries'] = {};
    }
    // Explicitly set ONLY previousNetWealth; never copy prior-year income or credits.
    existingDraft['previousNetWealth'] = cfg.previousNetWealthAvailableForExplicitAutofill;
    existingDraft['previousNetWealthSource'] = cfg.previousNetWealthAutofillSource;
    existingDraft['updatedAt'] = nowIso;
    contexts[targetDraftKey] = existingDraft;
    regularEnv['contexts'] = contexts;

    try {
      storage.setItem(INDIVIDUAL_REGULAR_STORAGE_KEY, JSON.stringify(regularEnv));
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to save previous net wealth to draft storage.',
      };
    }
  }

  const confirmation: HistoricalAutofillConfirmation = {
    assessmentYear: '2026-2027',
    previousNetWealth: cfg.previousNetWealthAvailableForExplicitAutofill,
    sourceReturnId: cfg.previousNetWealthAutofillSource,
    confirmedAtIso: nowIso,
    creditsCarried: 0,
    targetDraftKey,
  };

  const nextEnvelope: HistoricalFixtureEnvelope = {
    ...seedRes.envelope,
    newAssessmentYearAutofill: confirmation,
    updatedAtIso: nowIso,
  };

  if (storage) {
    try {
      storage.setItem(INDIVIDUAL_HISTORICAL_STORAGE_KEY, JSON.stringify(nextEnvelope));
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to record autofill confirmation.',
      };
    }
  }

  return {
    ok: true,
    confirmation,
    envelope: nextEnvelope,
  };
}

function escapeHtml(raw: unknown): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtBdt(value: number): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  return `৳ ${safe.toLocaleString('en-IN')}`;
}

export function buildHistoricalSimulatedDocuments(
  snapshot: HistoricalReturnSnapshot,
  taxpayerName: string,
  taxpayerTin: string,
): readonly HistoricalDocumentHtml[] {
  return snapshot.documents.map((doc) => {
    const displayType = cleanHistoricalDisplayLabel(doc.type) || doc.type;
    const slugType = displayType.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const filename = `${snapshot.assessmentYear}-${slugType}-${doc.reference}.html`;
    const body = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escapeHtml(displayType)} — AY ${escapeHtml(snapshot.assessmentYear)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 24px; line-height: 1.45; }
  .doc { max-width: 780px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 10px; padding: 24px 28px; background: #fff; }
  .head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 18px; }
  .kicker { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #475569; margin-bottom: 4px; }
  h1 { font-size: 20px; margin: 0; }
  .doc-badge { font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 999px; background: #e8f1f8; color: #085587; border: 1px solid #bfdbfe; white-space: nowrap; }
  table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 13px; }
  th, td { border: 1px solid #e2e8f0; padding: 8px 10px; text-align: left; }
  th { background: #f8fafc; font-weight: 600; color: #334155; }
  td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; }
  .note { margin-top: 16px; padding: 10px 12px; border-radius: 6px; background: #f1f5f9; color: #334155; font-size: 12px; }
</style>
</head>
<body>
  <div class="doc">
    <div class="head">
      <div>
        <div class="kicker">Historical Return Record</div>
        <h1>${escapeHtml(displayType)} — AY ${escapeHtml(snapshot.assessmentYear)}</h1>
      </div>
      <div class="doc-badge">SUBMITTED</div>
    </div>
    <table>
      <tr><th>Reference</th><td>${escapeHtml(doc.reference)}</td></tr>
      <tr><th>Return ID</th><td>${escapeHtml(snapshot.returnId)}</td></tr>
      <tr><th>Taxpayer</th><td>${escapeHtml(taxpayerName)}</td></tr>
      <tr><th>TIN</th><td>${escapeHtml(taxpayerTin)}</td></tr>
      <tr><th>Income Period</th><td>${escapeHtml(snapshot.incomePeriod.from)} to ${escapeHtml(snapshot.incomePeriod.to)}</td></tr>
      <tr><th>Submission Date</th><td>${escapeHtml(snapshot.submissionDate)}</td></tr>
      <tr><th>Status</th><td>${escapeHtml(cleanHistoricalDisplayLabel(snapshot.recordStatus))}</td></tr>
    </table>
    <table>
      <thead><tr><th>Return Metric</th><th class="num">Amount (BDT)</th></tr></thead>
      <tbody>
        <tr><td>Gross Income</td><td class="num">${fmtBdt(snapshot.incomeSummary.grossIncome)}</td></tr>
        <tr><td>Tax-Exempt Income</td><td class="num">${fmtBdt(snapshot.incomeSummary.exemptIncome)}</td></tr>
        <tr><td>Taxable Income</td><td class="num">${fmtBdt(snapshot.incomeSummary.taxableIncome)}</td></tr>
        <tr><td>Net Tax Liability</td><td class="num">${fmtBdt(snapshot.taxSummary.netTaxLiability)}</td></tr>
        <tr><td>Source Tax Credit (TDS)</td><td class="num">${fmtBdt(snapshot.taxSummary.sourceTaxCredit)}</td></tr>
        <tr><td>Advance Tax Credit (AIT)</td><td class="num">${fmtBdt(snapshot.taxSummary.advanceTaxCredit)}</td></tr>
        <tr><td>Prior Refund Adjustment</td><td class="num">${fmtBdt(snapshot.taxSummary.priorRefundAdjustment)}</td></tr>
        <tr><td>Tax Paid With Return</td><td class="num">${fmtBdt(snapshot.taxSummary.taxPaidWithReturn)}</td></tr>
        <tr><td>Refund Balance at Submission</td><td class="num">${fmtBdt(snapshot.taxSummary.refundAtSubmission)}</td></tr>
        <tr><td>Closing Net Wealth</td><td class="num">${fmtBdt(snapshot.wealthSnapshot.netWealth)}</td></tr>
      </tbody>
    </table>
    <div class="note">
      ${escapeHtml(cleanHistoricalDisplayLabel(snapshot.taxSummary.calculationEvidence))}
    </div>
  </div>
</body>
</html>`;
    return {
      type: displayType,
      reference: doc.reference,
      filename,
      simulated: true,
      readOnly: true,
      html: body,
    };
  });
}

export function triggerHistoricalDocumentDownload(doc: HistoricalDocumentHtml): void {
  if (typeof document === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
    return;
  }
  const blob = new Blob([doc.html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = doc.filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function validateHistoricalFixture(
  snapshots: readonly HistoricalReturnSnapshot[] = Object.values(buildFrozenSnapshotsFromFixture()).sort(
    (a, b) => a.assessmentYear.localeCompare(b.assessmentYear),
  ),
): HistoricalValidationReport {
  const errors: string[] = [];
  const txnIds = new Set<string>();
  const refs = new Set<string>();
  let uniqueTransactionIdsAndReferences = true;
  let incomeTotalsReconciled = true;
  let taxAndLedgerTotalsReconciled = true;
  let wealthContinuityReconciled = true;
  let transactionRows = 0;
  let includedTransactionRows = 0;
  let incomeSourceRows = 0;

  let prevClosingWealth: number | null = null;

  for (const s of snapshots) {
    incomeSourceRows += s.incomeSources.length;
    transactionRows += s.ledgerTransactions.length;

    const grossSum = s.incomeSources.reduce((acc, row) => acc + row.grossIncome, 0);
    const exemptSum = s.incomeSources.reduce((acc, row) => acc + row.exemptIncome, 0);
    const taxableSum = s.incomeSources.reduce((acc, row) => acc + row.taxableIncome, 0);

    if (
      grossSum !== s.incomeSummary.grossIncome ||
      exemptSum !== s.incomeSummary.exemptIncome ||
      taxableSum !== s.incomeSummary.taxableIncome ||
      grossSum - exemptSum !== taxableSum
    ) {
      incomeTotalsReconciled = false;
      errors.push(`${s.assessmentYear}: income totals do not reconcile.`);
    }

    const txnById = new Map<string, HistoricalLedgerTransaction>();
    for (const t of s.ledgerTransactions) {
      if (txnIds.has(t.transactionId) || refs.has(t.reference)) {
        uniqueTransactionIdsAndReferences = false;
        errors.push(`${s.assessmentYear}: duplicate transactionId or reference (${t.transactionId}).`);
      }
      txnIds.add(t.transactionId);
      refs.add(t.reference);
      txnById.set(t.transactionId, t);
      if (t.includedAmount > 0) {
        includedTransactionRows += 1;
      }
    }

    const tdsSum = s.ledgerTransactions
      .filter((t) => t.group === 'Tax deducted at source')
      .reduce((acc, t) => acc + t.includedAmount, 0);
    const aitSum = s.ledgerTransactions
      .filter((t) => t.group === 'Advance income tax')
      .reduce((acc, t) => acc + t.includedAmount, 0);
    const paidSum = s.ledgerTransactions
      .filter((t) => t.group === 'Tax paid with return')
      .reduce((acc, t) => acc + t.includedAmount, 0);
    const adjSum = s.ledgerTransactions
      .filter((t) => t.group === 'Adjustment')
      .reduce((acc, t) => acc + t.includedAmount, 0);

    if (
      tdsSum !== s.taxSummary.sourceTaxCredit ||
      aitSum !== s.taxSummary.advanceTaxCredit ||
      paidSum !== s.taxSummary.taxPaidWithReturn ||
      adjSum !== s.taxSummary.priorRefundAdjustment
    ) {
      taxAndLedgerTotalsReconciled = false;
      errors.push(`${s.assessmentYear}: ledger group sums do not match tax summary.`);
    }

    const netLiability =
      s.taxSummary.grossAssessedTax -
      s.taxSummary.investmentRebate +
      s.taxSummary.otherLiabilities +
      s.taxSummary.surcharges;
    if (netLiability !== s.taxSummary.netTaxLiability) {
      taxAndLedgerTotalsReconciled = false;
      errors.push(`${s.assessmentYear}: net tax liability mismatch.`);
    }

    const creditsBeforeSettlement = tdsSum + aitSum + adjSum;
    const netBeforeSettlement = netLiability - creditsBeforeSettlement;
    if (
      creditsBeforeSettlement !== s.taxSummary.creditsBeforeSettlement ||
      netBeforeSettlement !== s.taxSummary.netBeforeSettlement
    ) {
      taxAndLedgerTotalsReconciled = false;
      errors.push(`${s.assessmentYear}: credits or netBeforeSettlement mismatch.`);
    }

    const assetSum = Object.values(s.wealthSnapshot.assets).reduce((acc, v) => acc + v, 0);
    const liabSum = Object.values(s.wealthSnapshot.liabilities).reduce((acc, v) => acc + v, 0);
    const netWealth = assetSum - liabSum;
    const wealthIncrease = netWealth - s.wealthSnapshot.previousNetWealth;
    const expTotal =
      s.wealthSnapshot.expenditure.livingAndOtherExpenses +
      s.wealthSnapshot.expenditure.taxPaidAndWithheld;
    const reconciliationDiff = s.wealthSnapshot.cashSourceOfFund - (wealthIncrease + expTotal);

    if (
      assetSum !== s.wealthSnapshot.grossAssets ||
      liabSum !== s.wealthSnapshot.totalLiabilities ||
      netWealth !== s.wealthSnapshot.netWealth ||
      wealthIncrease !== s.wealthSnapshot.netWealthIncrease ||
      expTotal !== s.wealthSnapshot.expenditure.total ||
      reconciliationDiff !== 0 ||
      s.wealthSnapshot.reconciliationDifference !== 0
    ) {
      wealthContinuityReconciled = false;
      errors.push(`${s.assessmentYear}: wealth snapshot does not reconcile.`);
    }

    if (prevClosingWealth !== null && s.wealthSnapshot.previousNetWealth !== prevClosingWealth) {
      wealthContinuityReconciled = false;
      errors.push(
        `${s.assessmentYear}: previousNetWealth (${s.wealthSnapshot.previousNetWealth}) != prior closing (${prevClosingWealth}).`,
      );
    }
    prevClosingWealth = s.wealthSnapshot.netWealth;

    // Verify source->TDS reference integrity
    for (const src of s.incomeSources) {
      const linkedTds = src.sourceTaxTransactionIds.reduce(
        (acc, id) => acc + (txnById.get(id)?.includedAmount ?? 0),
        0,
      );
      if (linkedTds !== src.sourceTaxDeducted) {
        taxAndLedgerTotalsReconciled = false;
        errors.push(`${s.assessmentYear}/${src.sourceId}: linked TDS does not match sourceTaxDeducted.`);
      }
    }
  }

  const refundLinks = getHistoricalRefundLinkage(snapshots);
  const priorRefundAdjustmentLinkedExactlyOnce =
    refundLinks.length === 1 &&
    refundLinks[0].originTransactionId === 'SIM-2024-REFUND' &&
    refundLinks[0].targetTransactionId === 'SIM-2025-REFUND-ADJ' &&
    refundLinks[0].originAmount === 3000 &&
    refundLinks[0].originDisbursedAmount === 0 &&
    refundLinks[0].targetIncludedAmount === 3000;

  if (!priorRefundAdjustmentLinkedExactlyOnce) {
    errors.push('SIM-2024-REFUND -> SIM-2025-REFUND-ADJ must link exactly once for 3,000 BDT.');
  }

  const newYear = RAW_INDIVIDUAL_HISTORICAL_FIXTURE.newAssessmentYear;
  const currentYearEmpty =
    newYear.incomeSources.length === 0 &&
    newYear.ledgerTransactions.length === 0 &&
    newYear.sourceTaxCredit === 0 &&
    newYear.advanceTaxCredit === 0 &&
    newYear.priorRefundAdjustment === 0 &&
    newYear.taxPaidWithReturn === 0 &&
    newYear.autofillRequiresUserConfirmation === true &&
    newYear.previousNetWealthAvailableForExplicitAutofill === prevClosingWealth;

  if (!currentYearEmpty) {
    errors.push('AY 2026-2027 must remain empty with zero carried credits and confirmed autofill gate.');
  }

  return {
    ok: errors.length === 0,
    years: snapshots.length,
    transactionRows,
    includedTransactionRows,
    incomeSourceRows,
    uniqueTransactionIdsAndReferences,
    incomeTotalsReconciled,
    taxAndLedgerTotalsReconciled,
    wealthContinuityReconciled,
    priorRefundAdjustmentLinkedExactlyOnce,
    currentYearEmpty,
    errors,
  };
}
