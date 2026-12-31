export const SIMULATED_PAYMENT_STORAGE_KEY = 'ereturn-simulated-payment-v1';
export const SIMULATED_PAYMENT_BACKUP_PREFIX = 'ereturn-simulated-payment-corrupt-backup-';

export type SimulatedPaymentContext =
  | 'individual-regular'
  | 'individual-revised'
  | 'corporate-audited';

export type SimulatedPaymentMethod = 'Internet Banking' | 'Card' | 'Mobile Banking';

export const SIMULATED_PAYMENT_METHODS: readonly SimulatedPaymentMethod[] = [
  'Internet Banking',
  'Card',
  'Mobile Banking',
];

export type SimulatedPaymentOutcome =
  | 'none'
  | 'success'
  | 'failed'
  | 'cancelled'
  | 'no-payment-due';

export type SimulatedSubmissionStatus = 'draft' | 'paid-not-submitted' | 'submitted';

export interface SimulatedPaymentAttempt {
  readonly transactionId: string | null;
  readonly amount: number;
  readonly currency: 'BDT';
  readonly method: SimulatedPaymentMethod;
  readonly outcome: Exclude<SimulatedPaymentOutcome, 'none'>;
  readonly atIso: string;
  readonly note: string;
}

export interface SimulatedSettlementRecord {
  readonly key: string;
  readonly context: SimulatedPaymentContext;
  readonly entityId: string;
  readonly entityName: string;
  readonly assessmentYear: string;
  readonly returnId: string;
  readonly currency: 'BDT';
  readonly amountDue: number;
  readonly settledAmount: number;
  readonly method: SimulatedPaymentMethod;
  readonly transactionId: string | null;
  readonly paymentOutcome: SimulatedPaymentOutcome;
  readonly paymentAtIso: string | null;
  readonly settledAmountFingerprint: string | null;
  readonly submissionStatus: SimulatedSubmissionStatus;
  readonly submissionRef: string | null;
  readonly submittedAtIso: string | null;
  readonly immutableOriginalSnapshot?: Readonly<Record<string, unknown>> | null;
  readonly attempts: readonly SimulatedPaymentAttempt[];
  readonly updatedAtIso: string;
}

export interface SimulatedPaymentStore {
  readonly version: 1;
  readonly records: Readonly<Record<string, SimulatedSettlementRecord>>;
}

export type SimulatedPaymentStoreReadResult =
  | { readonly ok: true; readonly store: SimulatedPaymentStore }
  | { readonly ok: false; readonly corrupt: true; readonly raw: string; readonly error: string };

export interface SimulatedSettlementInput {
  readonly context: SimulatedPaymentContext;
  readonly entityId: string;
  readonly entityName: string;
  readonly assessmentYear: string;
  readonly returnId: string;
  readonly amountDue: number;
  readonly method: SimulatedPaymentMethod;
}

export type SettlementWriteResult =
  | { readonly ok: true; readonly record: SimulatedSettlementRecord; readonly duplicateIgnored?: boolean }
  | { readonly ok: false; readonly corrupt?: boolean; readonly error: string };

function normalizePart(value: string, fallback: string): string {
  const cleaned = String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || fallback;
}

export function normalizeTinDigits(value: string): string {
  return String(value ?? '').replace(/\D/g, '');
}

export function makeSimulatedPaymentKey(
  context: SimulatedPaymentContext,
  entityId: string,
  assessmentYear: string,
  returnId: string,
): string {
  return [
    context,
    normalizePart(entityId, 'unassigned'),
    normalizePart(assessmentYear, 'unknown-ay'),
    normalizePart(returnId, 'default'),
  ].join('::');
}

export function computeAmountFingerprint(amountDue: number): string {
  const safe = Number.isFinite(amountDue) && amountDue > 0 ? Math.round(amountDue * 100) / 100 : 0;
  return `BDT:${safe.toFixed(2)}`;
}

export function isValidAmountDue(amount: unknown): amount is number {
  return typeof amount === 'number' && Number.isFinite(amount) && amount >= 0;
}

export function isSettlementComplete(record: SimulatedSettlementRecord | null | undefined): boolean {
  if (!record) return false;
  return record.paymentOutcome === 'success' || record.paymentOutcome === 'no-payment-due';
}

export function isSettlementStale(
  record: SimulatedSettlementRecord | null | undefined,
  currentAmountDue: number,
): boolean {
  if (!record || !isSettlementComplete(record)) {
    return false;
  }
  if (!record.settledAmountFingerprint) {
    return true;
  }
  return record.settledAmountFingerprint !== computeAmountFingerprint(currentAmountDue);
}

export function canSubmitSimulatedReturn(
  record: SimulatedSettlementRecord | null | undefined,
  currentAmountDue: number,
): boolean {
  if (!record) {
    return isValidAmountDue(currentAmountDue) && currentAmountDue === 0;
  }
  if (isSettlementStale(record, currentAmountDue)) {
    return false;
  }
  if (record.submissionStatus === 'submitted') {
    return false;
  }
  return isSettlementComplete(record);
}

function generateLocalId(prefix: string, now: Date): string {
  const stamp = now.toISOString().replace(/[-:TZ.]/g, '').slice(0, 14);
  const rand =
    typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID().slice(0, 8).toUpperCase()
      : Math.random().toString(36).slice(2, 10).toUpperCase();
  return `${prefix}-${stamp}-${rand}`;
}

function deepCloneSnapshot(
  snapshot: Readonly<Record<string, unknown>> | null | undefined,
): Readonly<Record<string, unknown>> | null {
  if (!snapshot || typeof snapshot !== 'object') {
    return null;
  }
  try {
    return JSON.parse(JSON.stringify(snapshot)) as Readonly<Record<string, unknown>>;
  } catch {
    return null;
  }
}

/**
 * Discriminated reader for `ereturn-simulated-payment-v1`.
 * Never silently discards corrupt or unrecognized JSON — callers MUST refuse to overwrite
 * when `ok === false` so existing browser bytes are preserved untouched.
 */
export function readSimulatedPaymentStore(
  storage: Pick<Storage, 'getItem'>,
): SimulatedPaymentStoreReadResult {
  let raw: string | null = null;
  try {
    raw = storage.getItem(SIMULATED_PAYMENT_STORAGE_KEY);
  } catch {
    return {
      ok: false,
      corrupt: true,
      raw: '',
      error: 'Simulated payment storage could not be read. Existing browser data was preserved.',
    };
  }
  if (!raw) {
    return { ok: true, store: { version: 1, records: {} } };
  }
  try {
    const parsed = JSON.parse(raw) as Partial<SimulatedPaymentStore> | null;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      Array.isArray(parsed) ||
      parsed.version !== 1 ||
      !parsed.records ||
      typeof parsed.records !== 'object' ||
      Array.isArray(parsed.records)
    ) {
      return {
        ok: false,
        corrupt: true,
        raw,
        error:
          'Simulated payment storage format is unrecognized and was preserved untouched. Use explicit recovery to archive and reset it.',
      };
    }
    const safe: Record<string, SimulatedSettlementRecord> = {};
    for (const [key, value] of Object.entries(parsed.records)) {
      if (!value || typeof value !== 'object') continue;
      const rec = value as Partial<SimulatedSettlementRecord>;
      if (
        rec.key === key &&
        (rec.context === 'individual-regular' ||
          rec.context === 'individual-revised' ||
          rec.context === 'corporate-audited') &&
        typeof rec.assessmentYear === 'string' &&
        typeof rec.entityId === 'string' &&
        typeof rec.returnId === 'string' &&
        isValidAmountDue(rec.amountDue) &&
        isValidAmountDue(rec.settledAmount)
      ) {
        safe[key] = rec as SimulatedSettlementRecord;
      }
    }
    return { ok: true, store: { version: 1, records: safe } };
  } catch {
    return {
      ok: false,
      corrupt: true,
      raw,
      error:
        'Simulated payment storage appears corrupted (invalid JSON) and was preserved untouched. Use explicit recovery to archive and reset it.',
    };
  }
}

export function loadSimulatedPaymentStore(
  storage: Pick<Storage, 'getItem'>,
): SimulatedPaymentStore {
  const res = readSimulatedPaymentStore(storage);
  return res.ok ? res.store : { version: 1, records: {} };
}

/**
 * Explicit user-initiated recovery for corrupted simulated payment storage:
 * copies the raw bytes to a timestamped backup key first, then clears the primary key.
 */
export function archiveAndResetCorruptPaymentStore(
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>,
  now = new Date(),
): { readonly ok: true; readonly backupKey: string | null } | { readonly ok: false; readonly error: string } {
  let raw: string | null = null;
  try {
    raw = storage.getItem(SIMULATED_PAYMENT_STORAGE_KEY);
  } catch {
    return { ok: false, error: 'Could not read simulated payment storage for recovery.' };
  }
  let backupKey: string | null = null;
  try {
    if (raw) {
      backupKey = `${SIMULATED_PAYMENT_BACKUP_PREFIX}${now.toISOString().replace(/[-:TZ.]/g, '').slice(0, 14)}`;
      storage.setItem(backupKey, raw);
    }
    storage.removeItem(SIMULATED_PAYMENT_STORAGE_KEY);
    return { ok: true, backupKey };
  } catch {
    return {
      ok: false,
      error: 'Could not archive corrupted simulated payment storage. Existing bytes were preserved.',
    };
  }
}

function persistStore(
  storage: Pick<Storage, 'setItem'>,
  store: SimulatedPaymentStore,
): { ok: true } | { ok: false; error: string } {
  try {
    storage.setItem(SIMULATED_PAYMENT_STORAGE_KEY, JSON.stringify(store));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Browser storage could not save simulated payment state. Existing data was preserved.',
    };
  }
}

export function getSimulatedSettlement(
  storage: Pick<Storage, 'getItem'>,
  context: SimulatedPaymentContext,
  entityId: string,
  assessmentYear: string,
  returnId: string,
): SimulatedSettlementRecord | null {
  const res = readSimulatedPaymentStore(storage);
  if (!res.ok) {
    return null;
  }
  const key = makeSimulatedPaymentKey(context, entityId, assessmentYear, returnId);
  return res.store.records[key] ?? null;
}

export function recordSimulatedPaymentAttempt(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  input: SimulatedSettlementInput,
  outcome: Exclude<SimulatedPaymentOutcome, 'none'>,
  now = new Date(),
): SettlementWriteResult {
  if (!isValidAmountDue(input.amountDue)) {
    return { ok: false, error: 'Payment amount must be a valid non-negative number.' };
  }
  if (!input.assessmentYear.trim() || !input.entityId.trim() || !input.returnId.trim()) {
    return { ok: false, error: 'Missing taxpayer/business identity, assessment year, or return ID.' };
  }
  if (outcome === 'no-payment-due' && input.amountDue !== 0) {
    return { ok: false, error: 'Zero-due completion is only allowed when amount due is 0 BDT.' };
  }
  if (outcome === 'success' && input.amountDue === 0) {
    return { ok: false, error: 'Use the zero-due path when amount due is 0 BDT; do not create a payment transaction.' };
  }

  const read = readSimulatedPaymentStore(storage);
  if (!read.ok) {
    return { ok: false, corrupt: true, error: read.error };
  }
  const store = read.store;
  const key = makeSimulatedPaymentKey(input.context, input.entityId, input.assessmentYear, input.returnId);
  const existing = store.records[key] ?? null;
  const fingerprint = computeAmountFingerprint(input.amountDue);

  // Gap D: Submitted returns are permanently immutable and can never be overwritten or downgraded.
  if (existing && existing.submissionStatus === 'submitted') {
    return {
      ok: false,
      error: 'This return has already been submitted locally and is permanently preserved.',
    };
  }

  // Guard duplicate clicks when already settled for the exact same amount due.
  if (
    existing &&
    isSettlementComplete(existing) &&
    existing.settledAmountFingerprint === fingerprint &&
    (outcome === 'success' || outcome === 'no-payment-due')
  ) {
    return { ok: true, record: existing, duplicateIgnored: true };
  }

  const atIso = now.toISOString();
  const isSettled = outcome === 'success' || outcome === 'no-payment-due';
  const txId = outcome === 'success' ? generateLocalId('SIM-PAY', now) : null;
  const attemptNote =
    outcome === 'success'
      ? 'Local simulated payment succeeded (not an NBR payment).'
      : outcome === 'no-payment-due'
        ? 'No payment due recorded locally (no transaction created).'
        : outcome === 'failed'
          ? 'Local simulated payment failed. Draft remains intact for retry.'
          : 'Local simulated payment cancelled by user. Draft remains intact.';

  const attempt: SimulatedPaymentAttempt = {
    transactionId: txId,
    amount: outcome === 'success' ? input.amountDue : 0,
    currency: 'BDT',
    method: input.method,
    outcome,
    atIso,
    note: attemptNote,
  };

  const nextAttempts = [...(existing?.attempts ?? []).slice(-19), attempt];

  const record: SimulatedSettlementRecord = {
    key,
    context: input.context,
    entityId: input.entityId.trim(),
    entityName: input.entityName.trim() || input.entityId.trim(),
    assessmentYear: input.assessmentYear.trim(),
    returnId: input.returnId.trim(),
    currency: 'BDT',
    amountDue: input.amountDue,
    settledAmount: isSettled ? input.amountDue : existing?.settledAmount ?? 0,
    method: input.method,
    transactionId: txId ?? (isSettled ? null : existing?.transactionId ?? null),
    paymentOutcome: outcome,
    paymentAtIso: isSettled ? atIso : existing?.paymentAtIso ?? null,
    settledAmountFingerprint: isSettled ? fingerprint : existing?.settledAmountFingerprint ?? null,
    submissionStatus: isSettled
      ? 'paid-not-submitted'
      : existing?.submissionStatus === 'paid-not-submitted'
        ? 'paid-not-submitted'
        : 'draft',
    submissionRef: isSettled ? null : existing?.submissionRef ?? null,
    submittedAtIso: isSettled ? null : existing?.submittedAtIso ?? null,
    immutableOriginalSnapshot: existing?.immutableOriginalSnapshot ?? null,
    attempts: nextAttempts,
    updatedAtIso: atIso,
  };

  const write = persistStore(storage, {
    version: 1,
    records: {
      ...store.records,
      [key]: record,
    },
  });
  if (!write.ok) {
    return write;
  }
  return { ok: true, record };
}

export function invalidateStaleSettlement(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  context: SimulatedPaymentContext,
  entityId: string,
  assessmentYear: string,
  returnId: string,
  newAmountDue: number | null,
  now = new Date(),
): SettlementWriteResult {
  const read = readSimulatedPaymentStore(storage);
  if (!read.ok) {
    return { ok: false, corrupt: true, error: read.error };
  }
  const store = read.store;
  const key = makeSimulatedPaymentKey(context, entityId, assessmentYear, returnId);
  const existing = store.records[key];
  if (!existing) {
    return { ok: false, error: 'No settlement record found for this return.' };
  }
  // Gap D: Never downgrade or clear a locally submitted original or submitted revision.
  if (existing.submissionStatus === 'submitted') {
    return { ok: true, record: existing };
  }
  const isUnknownDue = newAmountDue === null || !isValidAmountDue(newAmountDue);
  if (!isUnknownDue && !isSettlementStale(existing, newAmountDue)) {
    return { ok: true, record: existing };
  }
  if (!isSettlementComplete(existing) && existing.submissionStatus !== 'paid-not-submitted') {
    return { ok: true, record: existing };
  }
  const safeNewAmount = isUnknownDue ? 0 : newAmountDue;
  const updated: SimulatedSettlementRecord = {
    ...existing,
    amountDue: safeNewAmount,
    paymentOutcome: 'none',
    settledAmountFingerprint: null,
    submissionStatus: 'draft',
    submissionRef: null,
    submittedAtIso: null,
    updatedAtIso: now.toISOString(),
  };
  const write = persistStore(storage, {
    version: 1,
    records: {
      ...store.records,
      [key]: updated,
    },
  });
  if (!write.ok) {
    return write;
  }
  return { ok: true, record: updated };
}

export function completeSimulatedSubmission(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  context: SimulatedPaymentContext,
  entityId: string,
  assessmentYear: string,
  returnId: string,
  currentAmountDue: number,
  immutableSnapshot?: Readonly<Record<string, unknown>> | null,
  now = new Date(),
): SettlementWriteResult {
  const read = readSimulatedPaymentStore(storage);
  if (!read.ok) {
    return { ok: false, corrupt: true, error: read.error };
  }
  const store = read.store;
  const key = makeSimulatedPaymentKey(context, entityId, assessmentYear, returnId);
  const existing = store.records[key] ?? null;

  if (!existing) {
    return {
      ok: false,
      error: 'Complete simulated payment (or record zero due) before simulated local submission.',
    };
  }
  if (existing.submissionStatus === 'submitted') {
    return { ok: true, record: existing, duplicateIgnored: true };
  }
  if (!isSettlementComplete(existing)) {
    return {
      ok: false,
      error: 'Simulated payment has not succeeded yet. Retry payment before submitting locally.',
    };
  }
  if (isSettlementStale(existing, currentAmountDue)) {
    return {
      ok: false,
      error: 'Amount due changed after payment. Re-settle the updated amount before submitting locally.',
    };
  }

  const cloned =
    context === 'individual-regular'
      ? deepCloneSnapshot(immutableSnapshot ?? existing.immutableOriginalSnapshot)
      : null;

  if (context === 'individual-regular' && !cloned) {
    return {
      ok: false,
      error: 'An immutable snapshot of the original individual return is required before simulated local submission.',
    };
  }

  const atIso = now.toISOString();
  const updated: SimulatedSettlementRecord = {
    ...existing,
    submissionStatus: 'submitted',
    submissionRef: generateLocalId('SIM-SUB', now),
    submittedAtIso: atIso,
    immutableOriginalSnapshot: cloned ?? existing.immutableOriginalSnapshot ?? null,
    updatedAtIso: atIso,
  };

  const write = persistStore(storage, {
    version: 1,
    records: {
      ...store.records,
      [key]: updated,
    },
  });
  if (!write.ok) {
    return write;
  }
  return { ok: true, record: updated };
}

function isSubmittedIndividualOriginalRecord(
  rec: SimulatedSettlementRecord | null | undefined,
): rec is SimulatedSettlementRecord {
  return Boolean(
    rec &&
      rec.context === 'individual-regular' &&
      rec.submissionStatus === 'submitted' &&
      isSettlementComplete(rec) &&
      rec.immutableOriginalSnapshot &&
      typeof rec.immutableOriginalSnapshot === 'object',
  );
}

/**
 * Lists all submitted Individual Regular originals for an exact 12-digit taxpayer TIN and
 * assessment year, newest first. Returns `[]` whenever `taxpayerTin` is missing or not 12 digits.
 */
export function listSubmittedIndividualOriginals(
  storage: Pick<Storage, 'getItem'>,
  assessmentYear: string,
  taxpayerTin?: string | null,
): readonly SimulatedSettlementRecord[] {
  const cleanTin = normalizeTinDigits(taxpayerTin ?? '');
  if (cleanTin.length !== 12 || !assessmentYear.trim()) {
    return [];
  }
  const read = readSimulatedPaymentStore(storage);
  if (!read.ok) {
    return [];
  }
  const matches = Object.values(read.store.records).filter((rec) => {
    if (!isSubmittedIndividualOriginalRecord(rec)) return false;
    if (rec.assessmentYear !== assessmentYear) return false;
    return normalizeTinDigits(rec.entityId) === cleanTin;
  });
  matches.sort((a, b) => (b.submittedAtIso ?? b.updatedAtIso).localeCompare(a.submittedAtIso ?? a.updatedAtIso));
  return matches;
}

/**
 * Finds the exact submitted Individual Regular original by its exact settlement key.
 */
export function findSubmittedIndividualOriginalByKey(
  storage: Pick<Storage, 'getItem'>,
  settlementKey: string | null | undefined,
): SimulatedSettlementRecord | null {
  if (!settlementKey || !settlementKey.trim()) {
    return null;
  }
  const read = readSimulatedPaymentStore(storage);
  if (!read.ok) {
    return null;
  }
  const rec = read.store.records[settlementKey.trim()] ?? null;
  return isSubmittedIndividualOriginalRecord(rec) ? rec : null;
}

/**
 * Finds a submitted Individual Regular settlement record for an EXACT 12-digit taxpayer TIN
 * and assessment year (optionally pinned to a specific `originalReturnId` or `submissionRef`).
 * NEVER falls back to another taxpayer when TIN is missing, blank, or invalid.
 */
export function findSubmittedIndividualOriginal(
  storage: Pick<Storage, 'getItem'>,
  assessmentYear: string,
  taxpayerTin?: string | null,
  originalReturnId?: string | null,
  submissionRef?: string | null,
): SimulatedSettlementRecord | null {
  const matches = listSubmittedIndividualOriginals(storage, assessmentYear, taxpayerTin);
  if (!matches.length) {
    return null;
  }
  const targetReturnId = (originalReturnId ?? '').trim();
  const targetRef = (submissionRef ?? '').trim();
  if (targetReturnId || targetRef) {
    return (
      matches.find(
        (rec) =>
          (!targetReturnId || rec.returnId === targetReturnId) &&
          (!targetRef || rec.submissionRef === targetRef),
      ) ?? null
    );
  }
  return matches[0];
}

export function isIndividualRevisionUnlocked(
  storage: Pick<Storage, 'getItem'>,
  assessmentYear: string,
  taxpayerTin?: string | null,
): boolean {
  return findSubmittedIndividualOriginal(storage, assessmentYear, taxpayerTin) !== null;
}

/**
 * Compares the settled amount on an original submitted return against a revised return's
 * liability. Never fabricates a refund or credit when revised <= settled.
 */
export function computeRevisionAdditionalPayable(
  originalSettledAmount: number,
  revisedLiabilityAmount: number,
): {
  readonly additionalDue: number;
  readonly hasAdditionalDue: boolean;
  readonly lowerOrEqualNote: string | null;
} {
  const settled = isValidAmountDue(originalSettledAmount) ? originalSettledAmount : 0;
  const revised = isValidAmountDue(revisedLiabilityAmount) ? revisedLiabilityAmount : 0;
  const diff = Math.round((revised - settled) * 100) / 100;
  if (diff > 0) {
    return { additionalDue: diff, hasAdditionalDue: true, lowerOrEqualNote: null };
  }
  return {
    additionalDue: 0,
    hasAdditionalDue: false,
    lowerOrEqualNote:
      diff < 0
        ? 'Revised amount is lower than original settled amount. No refund or credit is fabricated in this local simulation.'
        : 'Revised amount matches the original settled amount. No additional simulated payment is due.',
  };
}
