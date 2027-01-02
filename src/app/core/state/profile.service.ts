import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { AccountSessionService } from './account-session.service';
import { PortalAccountType, isValidTwelveDigitTin } from './account-session.rules';
import {
  ProfileValidationResult,
  TaxpayerProfile,
  defaultProfileForAccount,
  getInitials,
  makeProfileStorageSlot,
  validateProfile,
} from './profile.rules';
import { ShellStateService } from './shell-state.service';
import { StorageService, StorageWriteResult } from './storage.service';

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly storage = inject(StorageService);
  private readonly shell = inject(ShellStateService);
  private readonly accountSession = inject(AccountSessionService);
  private readonly legacyCompanyStorageKey = this.storage.makeKey('profile');

  private readonly activeScope = computed<{
    readonly accountType: PortalAccountType;
    readonly tin: string;
    readonly taxpayerName: string;
    readonly storageKey: string;
  }>(() => {
    const s = this.accountSession.session();
    const accountType: PortalAccountType = s.accountType === 'individual' ? 'individual' : 'company';
    const tin =
      accountType === 'individual'
        ? this.accountSession.activeIndividualTin()
        : this.accountSession.activeCompanyTin();
    return {
      accountType,
      tin,
      taxpayerName: s.taxpayerName ?? '',
      storageKey: this.storage.makeKey(makeProfileStorageSlot(accountType, tin)),
    };
  });

  private readonly profileSignal = signal<TaxpayerProfile>(defaultProfileForAccount('company'));

  readonly profile = this.profileSignal.asReadonly();
  readonly initials = computed(() => getInitials(this.profileSignal().displayName));

  constructor() {
    effect(() => {
      const scope = this.activeScope();
      this.hydrateForScope(scope);
    });
  }

  private hydrateForScope(scope: {
    readonly accountType: PortalAccountType;
    readonly tin: string;
    readonly taxpayerName: string;
    readonly storageKey: string;
  }): void {
    const saved = this.storage.read<TaxpayerProfile>(scope.storageKey);
    if (saved && typeof saved.displayName === 'string' && saved.displayName.trim()) {
      const sessionTin = isValidTwelveDigitTin(scope.tin) ? scope.tin.replace(/\D/g, '') : saved.eTin;
      const needsNormalization =
        scope.accountType === 'individual' &&
        (saved.eTin !== sessionTin || saved.designation !== '');
      const normalized: TaxpayerProfile =
        scope.accountType === 'individual'
          ? {
              ...saved,
              designation: '',
              eTin: sessionTin,
            }
          : saved;
      if (needsNormalization) {
        this.storage.write(scope.storageKey, normalized);
      }
      this.profileSignal.set(normalized);
      this.shell.taxpayerDisplayName.set(normalized.displayName.toUpperCase());
      return;
    }

    if (scope.accountType === 'company') {
      const legacy = this.storage.read<TaxpayerProfile>(this.legacyCompanyStorageKey);
      if (legacy && typeof legacy.displayName === 'string' && legacy.displayName.trim()) {
        this.profileSignal.set(legacy);
        this.shell.taxpayerDisplayName.set(legacy.displayName.toUpperCase());
        return;
      }
    }

    const fallback = defaultProfileForAccount(scope.accountType, {
      taxpayerName: scope.taxpayerName,
      taxpayerTin: scope.tin,
    });
    this.profileSignal.set(fallback);
    this.shell.taxpayerDisplayName.set(fallback.displayName.toUpperCase());
  }

  saveProfile(draft: {
    readonly displayName: string;
    readonly designation: string;
    readonly email: string;
    readonly mobile: string;
    readonly eTin: string;
    readonly circle: string;
    readonly zone: string;
  }): {
    readonly validation: ProfileValidationResult;
    readonly writeResult?: StorageWriteResult;
  } {
    const scope = this.activeScope();
    const lockedSessionTin =
      scope.accountType === 'individual' && isValidTwelveDigitTin(scope.tin)
        ? scope.tin.replace(/\D/g, '')
        : undefined;
    const effectiveDraft = lockedSessionTin
      ? { ...draft, eTin: lockedSessionTin }
      : draft;
    const validation = validateProfile(effectiveDraft, scope.accountType, lockedSessionTin);
    if (!validation.isValid) {
      return { validation };
    }

    const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const next: TaxpayerProfile = {
      displayName: effectiveDraft.displayName.trim(),
      designation: scope.accountType === 'individual' ? '' : effectiveDraft.designation.trim(),
      email: effectiveDraft.email.trim(),
      mobile: effectiveDraft.mobile.replace(/\s+/g, ''),
      eTin: effectiveDraft.eTin.replace(/\s+/g, ''),
      circle: effectiveDraft.circle.trim(),
      zone: effectiveDraft.zone.trim(),
      updatedAtLabel: `Saved at ${timeLabel}`,
    };

    this.profileSignal.set(next);
    this.shell.taxpayerDisplayName.set(next.displayName.toUpperCase());
    const writeResult = this.storage.write(scope.storageKey, next);
    return { validation, writeResult };
  }
}
