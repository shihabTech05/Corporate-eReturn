import { Injectable, computed, inject, signal } from '@angular/core';
import {
  ProfileValidationResult,
  TaxpayerProfile,
  defaultTaxpayerProfile,
  getInitials,
  validateProfile,
} from './profile.rules';
import { ShellStateService } from './shell-state.service';
import { StorageService, StorageWriteResult } from './storage.service';

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly storage = inject(StorageService);
  private readonly shell = inject(ShellStateService);
  private readonly storageKey = this.storage.makeKey('profile');

  private readonly profileSignal = signal<TaxpayerProfile>(defaultTaxpayerProfile());

  readonly profile = this.profileSignal.asReadonly();
  readonly initials = computed(() => getInitials(this.profileSignal().displayName));

  constructor() {
    this.hydrate();
  }

  private hydrate(): void {
    const saved = this.storage.read<TaxpayerProfile>(this.storageKey);
    if (saved && typeof saved.displayName === 'string' && saved.displayName.trim()) {
      this.profileSignal.set(saved);
      this.shell.taxpayerDisplayName.set(saved.displayName.toUpperCase());
    }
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
    const validation = validateProfile(draft);
    if (!validation.isValid) {
      return { validation };
    }

    const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const next: TaxpayerProfile = {
      displayName: draft.displayName.trim(),
      designation: draft.designation.trim(),
      email: draft.email.trim(),
      mobile: draft.mobile.replace(/\s+/g, ''),
      eTin: draft.eTin.replace(/\s+/g, ''),
      circle: draft.circle.trim(),
      zone: draft.zone.trim(),
      updatedAtLabel: `Saved locally at ${timeLabel}`,
    };

    this.profileSignal.set(next);
    this.shell.taxpayerDisplayName.set(next.displayName.toUpperCase());
    const writeResult = this.storage.write(this.storageKey, next);
    return { validation, writeResult };
  }
}
