import { Injectable, OnDestroy, computed, signal } from '@angular/core';
import {
  ACCOUNT_SESSION_STORAGE_KEY,
  AccountSession,
  AccountSessionInput,
  AccountSessionWriteResult,
  PortalAccountType,
  archiveAndResetCorruptAccountSession,
  clearAccountSession,
  createUnknownAccountSession,
  isValidTwelveDigitTin,
  readAccountSession,
  saveAccountSession,
} from './account-session.rules';

@Injectable({ providedIn: 'root' })
export class AccountSessionService implements OnDestroy {
  private readonly sessionState = signal<AccountSession>(createUnknownAccountSession());
  private readonly corruptErrorState = signal<string | null>(null);

  readonly session = this.sessionState.asReadonly();
  readonly corruptError = this.corruptErrorState.asReadonly();

  readonly accountType = computed<PortalAccountType>(() => this.sessionState().accountType);
  readonly isIndividual = computed<boolean>(() => this.sessionState().accountType === 'individual');
  readonly isCompany = computed<boolean>(() => this.sessionState().accountType === 'company');
  readonly isUnknown = computed<boolean>(() => this.sessionState().accountType === 'unknown');

  readonly activeIndividualTin = computed<string>(() => {
    const s = this.sessionState();
    return s.accountType === 'individual' && isValidTwelveDigitTin(s.taxpayerTin) ? s.taxpayerTin : '';
  });

  readonly activeCompanyTin = computed<string>(() => {
    const s = this.sessionState();
    const tin = s.companyTin || s.taxpayerTin;
    return s.accountType === 'company' && isValidTwelveDigitTin(tin) ? tin : '';
  });

  readonly activeDirectorTin = computed<string>(() => {
    const s = this.sessionState();
    const tin = s.directorTin || '';
    return s.accountType === 'company' && isValidTwelveDigitTin(tin) ? tin : '';
  });

  private readonly storageListener = (event: StorageEvent): void => {
    if (event.key === null || event.key === ACCOUNT_SESSION_STORAGE_KEY) {
      this.syncFromStorage();
    }
  };

  constructor() {
    this.syncFromStorage();
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', this.storageListener);
    }
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', this.storageListener);
    }
  }

  private getStorage(): Storage | null {
    try {
      return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
    } catch {
      return null;
    }
  }

  syncFromStorage(): void {
    const res = readAccountSession(this.getStorage());
    if (!res.ok) {
      this.corruptErrorState.set(res.error);
      this.sessionState.set(createUnknownAccountSession());
      return;
    }
    this.corruptErrorState.set(null);
    this.sessionState.set(res.session ?? createUnknownAccountSession());
  }

  setSession(input: AccountSessionInput): AccountSessionWriteResult {
    const res = saveAccountSession(this.getStorage(), input);
    if (!res.ok) {
      if (res.corrupt) {
        this.corruptErrorState.set(res.error);
      }
      return res;
    }
    this.corruptErrorState.set(null);
    this.sessionState.set(res.session);
    return res;
  }

  clear(): { readonly ok: boolean; readonly corrupt?: boolean; readonly error?: string } {
    const res = clearAccountSession(this.getStorage());
    if (!res.ok) {
      if (res.corrupt) {
        this.corruptErrorState.set(res.error ?? 'Corrupted account session data preserved.');
      }
      return res;
    }
    this.corruptErrorState.set(null);
    this.sessionState.set(createUnknownAccountSession());
    return res;
  }

  recoverCorruptSession(): { readonly ok: boolean; readonly backupKey?: string | null; readonly error?: string } {
    const res = archiveAndResetCorruptAccountSession(this.getStorage());
    if (!res.ok) {
      return res;
    }
    this.corruptErrorState.set(null);
    this.sessionState.set(createUnknownAccountSession());
    return res;
  }
}
