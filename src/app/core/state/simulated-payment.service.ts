import { Injectable, signal } from '@angular/core';
import {
  SettlementWriteResult,
  SimulatedPaymentContext,
  SimulatedPaymentOutcome,
  SimulatedSettlementInput,
  SimulatedSettlementRecord,
  completeSimulatedSubmission,
  findSubmittedIndividualOriginal,
  getSimulatedSettlement,
  invalidateStaleSettlement,
  isIndividualRevisionUnlocked,
  recordSimulatedPaymentAttempt,
} from './simulated-payment.rules';

@Injectable({ providedIn: 'root' })
export class SimulatedPaymentService {
  private readonly version = signal<number>(0);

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
  ): SimulatedSettlementRecord | null {
    this.version();
    if (typeof window === 'undefined') {
      return null;
    }
    return findSubmittedIndividualOriginal(window.localStorage, assessmentYear, taxpayerTin);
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
    newAmountDue: number,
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
