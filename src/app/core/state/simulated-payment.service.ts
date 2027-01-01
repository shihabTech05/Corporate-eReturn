import { Injectable, computed, signal } from '@angular/core';
import {
  SettlementWriteResult,
  SimulatedPaymentContext,
  SimulatedPaymentOutcome,
  SimulatedSettlementInput,
  SimulatedSettlementRecord,
  archiveAndResetCorruptPaymentStore,
  completeSimulatedSubmission,
  findSubmittedIndividualOriginal,
  findSubmittedIndividualOriginalByKey,
  getSimulatedSettlement,
  invalidateStaleSettlement,
  isIndividualRevisionUnlocked,
  listSubmittedIndividualOriginals,
  readSimulatedPaymentStore,
  recordSimulatedPaymentAttempt,
} from './simulated-payment.rules';

@Injectable({ providedIn: 'root' })
export class SimulatedPaymentService {
  private readonly version = signal<number>(0);

  readonly corruptStorageError = computed<string | null>(() => {
    this.version();
    if (typeof window === 'undefined') {
      return null;
    }
    const res = readSimulatedPaymentStore(window.localStorage);
    return res.ok ? null : res.error;
  });

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', () => {
        this.version.update((v) => v + 1);
      });
    }
  }

  refresh(): void {
    this.version.update((v) => v + 1);
  }

  getRecord(
    context: SimulatedPaymentContext,
    entityId: string,
    assessmentYear: string,
    returnId: string,
  ): SimulatedSettlementRecord | null {
    this.version();
    if (typeof window === 'undefined') {
      return null;
    }
    return getSimulatedSettlement(window.localStorage, context, entityId, assessmentYear, returnId);
  }

  isRevisionUnlocked(assessmentYear: string, taxpayerTin?: string | null): boolean {
    this.version();
    if (typeof window === 'undefined') {
      return false;
    }
    return isIndividualRevisionUnlocked(window.localStorage, assessmentYear, taxpayerTin);
  }

  getSubmittedOriginal(
    assessmentYear: string,
    taxpayerTin?: string | null,
    originalReturnId?: string | null,
    submissionRef?: string | null,
  ): SimulatedSettlementRecord | null {
    this.version();
    if (typeof window === 'undefined') {
      return null;
    }
    return findSubmittedIndividualOriginal(
      window.localStorage,
      assessmentYear,
      taxpayerTin,
      originalReturnId,
      submissionRef,
    );
  }

  getSubmittedOriginalByKey(settlementKey: string | null | undefined): SimulatedSettlementRecord | null {
    this.version();
    if (typeof window === 'undefined') {
      return null;
    }
    return findSubmittedIndividualOriginalByKey(window.localStorage, settlementKey);
  }

  listSubmittedOriginals(
    assessmentYear: string,
    taxpayerTin?: string | null,
  ): readonly SimulatedSettlementRecord[] {
    this.version();
    if (typeof window === 'undefined') {
      return [];
    }
    return listSubmittedIndividualOriginals(window.localStorage, assessmentYear, taxpayerTin);
  }

  listAllRecords(): readonly SimulatedSettlementRecord[] {
    this.version();
    if (typeof window === 'undefined') {
      return [];
    }
    const res = readSimulatedPaymentStore(window.localStorage);
    return res.ok ? Object.values(res.store.records) : [];
  }

  recoverCorruptStore(): { readonly ok: true; readonly backupKey: string | null } | { readonly ok: false; readonly error: string } {
    if (typeof window === 'undefined') {
      return { ok: false, error: 'Browser storage is unavailable.' };
    }
    const res = archiveAndResetCorruptPaymentStore(window.localStorage);
    if (res.ok) {
      this.version.update((v) => v + 1);
    }
    return res;
  }

  recordAttempt(
    input: SimulatedSettlementInput,
    outcome: Exclude<SimulatedPaymentOutcome, 'none'>,
  ): SettlementWriteResult {
    if (typeof window === 'undefined') {
      return { ok: false, error: 'Browser storage is unavailable.' };
    }
    const res = recordSimulatedPaymentAttempt(window.localStorage, input, outcome);
    if (res.ok) {
      this.version.update((v) => v + 1);
    }
    return res;
  }

  invalidateStale(
    context: SimulatedPaymentContext,
    entityId: string,
    assessmentYear: string,
    returnId: string,
    newAmountDue: number | null,
  ): SettlementWriteResult {
    if (typeof window === 'undefined') {
      return { ok: false, error: 'Browser storage is unavailable.' };
    }
    const res = invalidateStaleSettlement(
      window.localStorage,
      context,
      entityId,
      assessmentYear,
      returnId,
      newAmountDue,
    );
    if (res.ok) {
      this.version.update((v) => v + 1);
    }
    return res;
  }

  submitLocally(
    context: SimulatedPaymentContext,
    entityId: string,
    assessmentYear: string,
    returnId: string,
    currentAmountDue: number,
    immutableSnapshot?: Readonly<Record<string, unknown>> | null,
  ): SettlementWriteResult {
    if (typeof window === 'undefined') {
      return { ok: false, error: 'Browser storage is unavailable.' };
    }
    const res = completeSimulatedSubmission(
      window.localStorage,
      context,
      entityId,
      assessmentYear,
      returnId,
      currentAmountDue,
      immutableSnapshot,
    );
    if (res.ok) {
      this.version.update((v) => v + 1);
    }
    return res;
  }
}
