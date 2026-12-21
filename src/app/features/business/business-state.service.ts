import { Injectable, computed, inject, signal } from '@angular/core';
import { ShellStateService } from '../../core/state/shell-state.service';
import { StorageService, StorageWriteResult } from '../../core/state/storage.service';
import { INITIAL_BUSINESS_RECORDS } from './business.mock-data';
import { BusinessFormInput, BusinessRecord } from './business.models';
import { resolveActiveBusinessAfterDelete, validateBusinessForm } from './business.rules';

export interface BusinessMutationResult {
  readonly ok: boolean;
  readonly record?: BusinessRecord;
  readonly errorMessage?: string;
  readonly writeResult?: StorageWriteResult;
}

interface PersistedBusinessState {
  readonly businesses: BusinessRecord[];
  readonly selectedBusinessId: string | null;
}

@Injectable({ providedIn: 'root' })
export class BusinessStateService {
  private readonly shell = inject(ShellStateService);
  private readonly storage = inject(StorageService);
  private readonly storageKey = this.storage.makeKey('businesses');

  private readonly businessesSignal = signal<readonly BusinessRecord[]>([
    ...INITIAL_BUSINESS_RECORDS,
  ]);
  private readonly selectedIdSignal = signal<string | null>(
    INITIAL_BUSINESS_RECORDS[0]?.id ?? null
  );
  private readonly errorStateSignal = signal<string | null>(null);
  private readonly lastSavedNoticeSignal = signal<string | null>(null);

  readonly businesses = this.businessesSignal.asReadonly();
  readonly selectedBusinessId = this.selectedIdSignal.asReadonly();
  readonly errorMessage = this.errorStateSignal.asReadonly();
  readonly lastSavedNotice = this.lastSavedNoticeSignal.asReadonly();

  readonly selectedBusiness = computed<BusinessRecord | null>(() => {
    const id = this.selectedIdSignal();
    if (!id) {
      return null;
    }
    return this.businessesSignal().find((item) => item.id === id) ?? null;
  });

  constructor() {
    this.hydrate();
  }

  private hydrate(): void {
    const saved = this.storage.read<PersistedBusinessState>(this.storageKey);
    if (!saved || !Array.isArray(saved.businesses)) {
      const first = this.businessesSignal()[0];
      if (first) {
        this.shell.activeBusinessName.set(first.name);
        this.shell.activeBusinessId.set(first.id);
      }
      return;
    }
    this.businessesSignal.set(saved.businesses);
    const validSelected =
      saved.selectedBusinessId && saved.businesses.some((b) => b.id === saved.selectedBusinessId)
        ? saved.selectedBusinessId
        : (saved.businesses[0]?.id ?? null);
    this.selectedIdSignal.set(validSelected);
    const active = saved.businesses.find((b) => b.id === validSelected) ?? null;
    this.shell.activeBusinessName.set(active ? active.name : 'No Business Selected');
    this.shell.activeBusinessId.set(active ? active.id : '');
  }

  private persist(): StorageWriteResult {
    return this.storage.write<PersistedBusinessState>(this.storageKey, {
      businesses: [...this.businessesSignal()],
      selectedBusinessId: this.selectedIdSignal(),
    });
  }

  updateFinancialYearEnd(
    id: string,
    financialYearEnd: string,
  ): { readonly ok: boolean; readonly error?: string } {
    const trimmed = financialYearEnd.trim();
    if (!trimmed) {
      return { ok: false, error: 'Financial year end date is required.' };
    }
    const existing = this.businessesSignal().find((item) => item.id === id);
    if (!existing) {
      return { ok: false, error: 'Business record not found.' };
    }
    if (existing.financialYearEnd === trimmed) {
      return { ok: true };
    }
    const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    this.businessesSignal.update((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              financialYearEnd: trimmed,
              updatedAtLabel: `Updated locally at ${timeLabel}`,
            }
          : item,
      ),
    );
    return this.persist();
  }

  selectBusiness(id: string): {
    readonly record: BusinessRecord | null;
    readonly writeResult: StorageWriteResult;
  } {
    const match = this.businessesSignal().find((item) => item.id === id) ?? null;
    if (!match) {
      return { record: null, writeResult: { ok: true } };
    }
    this.selectedIdSignal.set(match.id);
    this.shell.activeBusinessName.set(match.name);
    this.shell.activeBusinessId.set(match.id);
    const writeResult = this.persist();
    this.lastSavedNoticeSignal.set(
      writeResult.ok
        ? `Active business switched to "${match.name}".`
        : null,
    );
    return { record: match, writeResult };
  }

  addBusiness(input: BusinessFormInput): BusinessMutationResult {
    const check = validateBusinessForm(input, this.businessesSignal(), null);
    if (!check.isValid) {
      return {
        ok: false,
        errorMessage:
          check.errors.name || check.errors.categories || check.errors.financialYearEnd || 'Invalid input.',
      };
    }

    const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const record: BusinessRecord = {
      id: `biz-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: input.name.trim(),
      categories: [...input.categories],
      financialYearEnd: input.financialYearEnd.trim(),
      statementBasis: input.statementBasis,
      hasSuppliedFinancialDataset: false,
      updatedAtLabel: `Saved locally at ${timeLabel}`,
    };

    this.businessesSignal.update((current) => [record, ...current]);
    if (!this.selectedIdSignal()) {
      this.selectedIdSignal.set(record.id);
      this.shell.activeBusinessName.set(record.name);
      this.shell.activeBusinessId.set(record.id);
    }
    this.errorStateSignal.set(null);
    const writeResult = this.persist();
    this.lastSavedNoticeSignal.set(
      writeResult.ok
        ? `Added "${record.name}" to your local business list.`
        : null,
    );
    return { ok: true, record, writeResult };
  }

  updateBusiness(id: string, input: BusinessFormInput): BusinessMutationResult {
    const existing = this.businessesSignal().find((item) => item.id === id);
    if (!existing) {
      return { ok: false, errorMessage: 'Business record not found.' };
    }

    const check = validateBusinessForm(input, this.businessesSignal(), id);
    if (!check.isValid) {
      return {
        ok: false,
        errorMessage:
          check.errors.name || check.errors.categories || check.errors.financialYearEnd || 'Invalid input.',
      };
    }

    const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const updated: BusinessRecord = {
      ...existing,
      name: input.name.trim(),
      categories: [...input.categories],
      financialYearEnd: input.financialYearEnd.trim(),
      statementBasis: input.statementBasis,
      updatedAtLabel: `Updated locally at ${timeLabel}`,
    };

    this.businessesSignal.update((current) =>
      current.map((item) => (item.id === id ? updated : item))
    );

    if (this.selectedIdSignal() === id) {
      this.shell.activeBusinessName.set(updated.name);
    }
    this.errorStateSignal.set(null);
    const writeResult = this.persist();
    this.lastSavedNoticeSignal.set(
      writeResult.ok
        ? `Saved changes for "${updated.name}".`
        : null,
    );
    return { ok: true, record: updated, writeResult };
  }

  deleteBusiness(id: string): {
    readonly record: BusinessRecord | null;
    readonly writeResult: StorageWriteResult;
  } {
    const target = this.businessesSignal().find((item) => item.id === id) ?? null;
    if (!target) {
      return { record: null, writeResult: { ok: true } };
    }

    const remaining = this.businessesSignal().filter((item) => item.id !== id);
    this.businessesSignal.set(remaining);

    const nextActiveId = resolveActiveBusinessAfterDelete(
      remaining,
      id,
      this.selectedIdSignal()
    );
    this.selectedIdSignal.set(nextActiveId);

    const nextActive = remaining.find((b) => b.id === nextActiveId) ?? null;
    this.shell.activeBusinessName.set(nextActive ? nextActive.name : 'No Business Selected');
    this.shell.activeBusinessId.set(nextActive ? nextActive.id : '');
    const writeResult = this.persist();
    this.lastSavedNoticeSignal.set(
      writeResult.ok
        ? `Removed "${target.name}" from the local business list.`
        : null,
    );
    return { record: target, writeResult };
  }

  restoreSampleBusinesses(): StorageWriteResult {
    this.businessesSignal.set([...INITIAL_BUSINESS_RECORDS]);
    const first = INITIAL_BUSINESS_RECORDS[0];
    this.selectedIdSignal.set(first?.id ?? null);
    this.shell.activeBusinessName.set(first?.name ?? 'No Business Selected');
    this.shell.activeBusinessId.set(first?.id ?? '');
    this.errorStateSignal.set(null);
    const writeResult = this.persist();
    this.lastSavedNoticeSignal.set(writeResult.ok ? 'Sample businesses restored.' : null);
    return writeResult;
  }

  simulateLoadError(): void {
    this.errorStateSignal.set(
      'Unable to refresh business records in this mock preview. Retry to restore the local business list.'
    );
  }

  clearError(): void {
    this.errorStateSignal.set(null);
  }

  clearNotice(): void {
    this.lastSavedNoticeSignal.set(null);
  }
}
