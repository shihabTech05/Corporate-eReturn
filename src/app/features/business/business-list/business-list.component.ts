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
import { PageFrameComponent } from '../../../shared/components/page-frame/page-frame.component';
import { RecordRegisterComponent } from '../../../shared/components/record-register/record-register.component';
import {
  RegisterColumnDef,
  RegisterFilterField,
  RegisterFilterValues,
  RegisterTabOption,
  formatRegisterCsv,
  triggerCsvDownload,
} from '../../../shared/components/record-register/record-register.rules';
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
    PageFrameComponent,
    RecordRegisterComponent,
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
  protected readonly basisFilter = signal<'all' | 'consolidated' | 'separate'>('all');
  protected readonly statusFilter = signal<'all' | 'ready' | 'pending'>('all');
  protected readonly auditSelectionFlow = signal<boolean>(false);

  protected readonly formOpen = signal<boolean>(false);
  protected readonly editingTarget = signal<BusinessRecord | null>(null);
  protected readonly deleteTarget = signal<BusinessRecord | null>(null);

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      this.auditSelectionFlow.set(params.get('flow') === 'audited-accounts');
    });
  }

  protected readonly categoryTabs = computed<readonly RegisterTabOption[]>(() => {
    const all = this.businessState.businesses();
    const tabs: RegisterTabOption[] = [{ id: 'all', label: 'All', count: all.length }];
    for (const cat of this.categories) {
      const count = all.reduce((sum, b) => sum + (b.categories.includes(cat) ? 1 : 0), 0);
      if (count > 0 || this.categoryFilter() === cat) {
        tabs.push({ id: cat, label: cat, count });
      }
    }
    return tabs;
  });

  protected readonly businessFilterFields = computed<readonly RegisterFilterField[]>(() => [
    {
      id: 'category',
      label: 'Category',
      testId: 'business-category-filter',
      options: [
        { value: 'all', label: 'All categories' },
        ...this.categories.map((cat) => ({ value: cat, label: cat })),
      ],
    },
    {
      id: 'basis',
      label: 'Statement basis',
      testId: 'business-basis-filter',
      options: [
        { value: 'all', label: 'All bases' },
        { value: 'consolidated', label: 'Consolidated' },
        { value: 'separate', label: 'Separate' },
      ],
    },
    {
      id: 'status',
      label: 'Assessment status',
      testId: 'business-status-filter',
      options: [
        { value: 'all', label: 'All statuses' },
        { value: 'ready', label: 'Assessment ready' },
        { value: 'pending', label: 'Assessment pending' },
      ],
    },
  ]);

  protected readonly businessFilterValues = computed<RegisterFilterValues>(() => ({
    category: this.categoryFilter(),
    basis: this.basisFilter(),
    status: this.statusFilter(),
  }));

  protected readonly filteredBusinesses = computed(() => {
    const basis = this.basisFilter();
    const status = this.statusFilter();
    return filterBusinesses(
      this.businessState.businesses(),
      this.searchQuery(),
      this.categoryFilter(),
    ).filter((b) => {
      if (basis !== 'all' && b.statementBasis !== basis) return false;
      if (status === 'ready' && !this.isBusinessAssessmentReady(b.id)) return false;
      if (status === 'pending' && this.isBusinessAssessmentReady(b.id)) return false;
      return true;
    });
  });

  protected readonly hasActiveFilters = computed(
    () =>
      this.searchQuery().trim().length > 0 ||
      this.categoryFilter() !== 'all' ||
      this.basisFilter() !== 'all' ||
      this.statusFilter() !== 'all',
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
      : `Remove "${target.name}" from your Manage Business list?`;
  }

  onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.searchQuery.set(target?.value ?? '');
  }

  onCategoryTabChange(tabId: string): void {
    this.categoryFilter.set(tabId as BusinessCategory | 'all');
  }

  onCategoryChange(event: Event): void {
    const target = event.target as HTMLSelectElement | null;
    const value = (target?.value ?? 'all') as BusinessCategory | 'all';
    this.categoryFilter.set(value);
  }

  exportBusinessesCsv(): void {
    const cols: readonly RegisterColumnDef[] = [
      { key: 'name', label: 'Business name' },
      { key: 'categories', label: 'Categories' },
      { key: 'fyEnd', label: 'FY End' },
      { key: 'basis', label: 'Statement basis' },
      { key: 'status', label: 'Assessment status' },
    ];
    const rows = this.filteredBusinesses().map((b) => ({
      id: b.id,
      cells: {
        name: { title: b.name },
        categories: { title: b.categories.join(', ') },
        fyEnd: { title: b.financialYearEnd },
        basis: { title: b.statementBasis === 'consolidated' ? 'Consolidated' : 'Separate' },
        status: { title: this.isBusinessAssessmentReady(b.id) ? 'Assessment ready' : 'Assessment pending' },
      },
    }));
    triggerCsvDownload('businesses.csv', formatRegisterCsv(cols, rows));
    this.toast.show('Exported businesses CSV', 'success');
  }

  onFiltersApply(values: Record<string, string>): void {
    this.categoryFilter.set((values['category'] || 'all') as BusinessCategory | 'all');
    this.basisFilter.set((values['basis'] || 'all') as 'all' | 'consolidated' | 'separate');
    this.statusFilter.set((values['status'] || 'all') as 'all' | 'ready' | 'pending');
  }

  clearFilters(): void {
    this.searchQuery.set('');
    this.categoryFilter.set('all');
    this.basisFilter.set('all');
    this.statusFilter.set('all');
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
        result.writeResult.error ?? 'Business updated for this session; could not save permanently.'
      );
      return;
    }

    this.closeForm();
    this.toast.show(
      editing ? 'Business updated' : 'Business added',
      'success',
      result.record ? `"${result.record.name}" saved.` : undefined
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
        writeResult.error ?? `Switched to ${selected.name} for this session.`
      );
    } else {
      this.toast.show(
        'Business selected',
        'info',
        selected.hasSuppliedFinancialDataset
          ? `Opened Audited Accounts for ${selected.name}.`
          : `Switched workspace to ${selected.name}.`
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
        writeResult.error ?? `"${removed.name}" was removed for this session.`
      );
      return;
    }
    this.toast.show(
      'Business removed',
      'warning',
      `"${removed.name}" was removed.`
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
        writeResult.error ?? `Switched to ${selected.name} for this session.`,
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
        writeResult.error ?? 'Default businesses restored for this session.'
      );
      return;
    }
    this.toast.show('Default businesses restored', 'success');
  }
}
