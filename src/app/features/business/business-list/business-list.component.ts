import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { ShellStateService } from '../../../core/state/shell-state.service';
import { ToastService } from '../../../core/state/toast.service';
import { isAssessmentReady } from '../../entry/assessment-flow.rules';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ValidationMessageComponent } from '../../../shared/components/validation-message/validation-message.component';
import { BusinessFormComponent } from '../business-form/business-form.component';
import { BusinessStateService } from '../business-state.service';
import {
  BUSINESS_CATEGORIES,
  BusinessCategory,
  BusinessFormInput,
  BusinessRecord,
} from '../business.models';
import {
  filterBusinesses,
  resolveBusinessAuditStartDestination,
} from '../business.rules';

@Component({
  selector: 'er-business-list',
  standalone: true,
  imports: [
    CommonModule,
    AppButtonComponent,
    BusinessFormComponent,
    ConfirmDialogComponent,
    EmptyStateComponent,
    PageHeaderComponent,
    StatusBadgeComponent,
    ValidationMessageComponent,
  ],
  templateUrl: './business-list.component.html',
  styleUrl: './business-list.component.scss',
})
export class BusinessListComponent {
  protected readonly businessState = inject(BusinessStateService);
  protected readonly shell = inject(ShellStateService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  @Input() embedded = false;
  @Output() businessOpened = new EventEmitter<BusinessRecord>();
  @Output() subOverlayOpenChange = new EventEmitter<boolean>();

  protected readonly categories = BUSINESS_CATEGORIES;
  protected readonly searchQuery = signal<string>('');
  protected readonly categoryFilter = signal<BusinessCategory | 'all'>('all');
  protected readonly auditSelectionFlow = signal<boolean>(false);

  protected readonly formOpen = signal<boolean>(false);
  protected readonly editingTarget = signal<BusinessRecord | null>(null);
  protected readonly deleteTarget = signal<BusinessRecord | null>(null);

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      this.auditSelectionFlow.set(params.get('flow') === 'audited-accounts');
    });
  }

  protected readonly filteredBusinesses = computed(() =>
    filterBusinesses(
      this.businessState.businesses(),
      this.searchQuery(),
      this.categoryFilter()
    )
  );

  protected readonly hasActiveFilters = computed(
    () => this.searchQuery().trim().length > 0 || this.categoryFilter() !== 'all'
  );

  protected isBusinessAssessmentReady(businessId: string): boolean {
    return isAssessmentReady(
      this.shell.getAssessmentDraft(businessId, this.shell.selectedAssessmentYear()),
    );
  }

  get deleteDialogMessage(): string {
    const target = this.deleteTarget();
    if (!target) {
      return '';
    }
    const isActive = this.businessState.selectedBusinessId() === target.id;
    return isActive
      ? `"${target.name}" is currently selected for Audited Accounts. Removing it will switch the active workspace to the next available business.`
      : `Remove "${target.name}" from your local Manage Business list?`;
  }

  onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.searchQuery.set(target?.value ?? '');
  }

  onCategoryChange(event: Event): void {
    const target = event.target as HTMLSelectElement | null;
    const value = (target?.value ?? 'all') as BusinessCategory | 'all';
    this.categoryFilter.set(value);
  }

  clearFilters(): void {
    this.searchQuery.set('');
    this.categoryFilter.set('all');
  }

  openAddForm(): void {
    this.editingTarget.set(null);
    this.formOpen.set(true);
    this.subOverlayOpenChange.emit(true);
  }

  openEditForm(business: BusinessRecord): void {
    this.editingTarget.set(business);
    this.formOpen.set(true);
    this.subOverlayOpenChange.emit(true);
  }

  closeForm(): void {
    this.formOpen.set(false);
    this.editingTarget.set(null);
    this.subOverlayOpenChange.emit(!!this.deleteTarget());
  }

  onFormSubmitted(input: BusinessFormInput): void {
    const editing = this.editingTarget();
    const result = editing
      ? this.businessState.updateBusiness(editing.id, input)
      : this.businessState.addBusiness(input);

    if (!result.ok) {
      this.toast.show(
        'Unable to save business',
        'danger',
        result.errorMessage ?? 'Please review highlighted fields.'
      );
      return;
    }

    if (result.writeResult && !result.writeResult.ok) {
      this.toast.show(
        'Storage warning',
        'warning',
        result.writeResult.error ?? 'Business updated in memory only; browser storage write failed.'
      );
      return;
    }

    this.closeForm();
    this.toast.show(
      editing ? 'Business updated' : 'Business added',
      'success',
      result.record ? `"${result.record.name}" saved in browser storage.` : undefined
    );
  }

  onViewBusiness(business: BusinessRecord): void {
    const { record: selected, writeResult } = this.businessState.selectBusiness(business.id);
    if (!selected) {
      return;
    }
    if (!writeResult.ok) {
      this.toast.show(
        'Storage warning',
        'warning',
        writeResult.error ?? `Switched to ${selected.name} in memory only; browser storage write failed.`
      );
    } else {
      this.toast.show(
        'Business selected',
        'info',
        selected.hasSuppliedFinancialDataset
          ? `Opened Audited Accounts for ${selected.name}.`
          : `Switched workspace to ${selected.name}. Pre-populated illustrative figures remain specific to Padma Textiles Ltd.`
      );
    }
    this.businessOpened.emit(selected);
    if (!this.embedded) {
      void this.router.navigate(['/audited-accounts']);
    }
  }

  requestDelete(business: BusinessRecord): void {
    this.deleteTarget.set(business);
    this.subOverlayOpenChange.emit(true);
  }

  cancelDelete(): void {
    this.deleteTarget.set(null);
    this.subOverlayOpenChange.emit(this.formOpen());
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) {
      return;
    }
    this.deleteTarget.set(null);
    this.subOverlayOpenChange.emit(this.formOpen());
    const { record: removed, writeResult } = this.businessState.deleteBusiness(target.id);
    if (!removed) {
      return;
    }
    if (!writeResult.ok) {
      this.toast.show(
        'Storage warning',
        'warning',
        writeResult.error ?? `"${removed.name}" was removed in memory only; browser storage write failed.`
      );
      return;
    }
    this.toast.show(
      'Business removed',
      'warning',
      `"${removed.name}" was removed from browser storage.`
    );
  }

  startAuditedAccountsForBusiness(business: BusinessRecord): void {
    const { record: selected, writeResult } = this.businessState.selectBusiness(business.id);
    if (!selected) {
      return;
    }
    if (!writeResult.ok) {
      this.toast.show(
        'Storage warning',
        'warning',
        writeResult.error ?? `Switched to ${selected.name} in memory only; browser storage write failed.`,
      );
    }
    this.businessOpened.emit(selected);
    if (this.embedded) {
      return;
    }
    const destination = resolveBusinessAuditStartDestination(
      this.isBusinessAssessmentReady(selected.id),
      this.auditSelectionFlow(),
    );
    void this.router.navigate([destination.path], {
      queryParams: destination.queryParams,
    });
  }

  returnToDashboard(): void {
    void this.router.navigate(['/home']);
  }

  openAuditedWorkspace(): void {
    const active = this.businessState.selectedBusiness();
    if (active) {
      this.startAuditedAccountsForBusiness(active);
      return;
    }
    void this.router.navigate(['/audited-accounts']);
  }

  restoreDefaults(): void {
    const writeResult = this.businessState.restoreSampleBusinesses();
    this.clearFilters();
    if (!writeResult.ok) {
      this.toast.show(
        'Storage warning',
        'warning',
        writeResult.error ?? 'Sample businesses restored in memory only; browser storage write failed.'
      );
      return;
    }
    this.toast.show('Sample businesses restored', 'success');
  }
}
