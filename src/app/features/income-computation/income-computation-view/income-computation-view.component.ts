import { CommonModule } from '@angular/common';
import { Component, computed, EventEmitter, inject, Output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AccountSessionService } from '../../../core/state/account-session.service';
import { ToastService } from '../../../core/state/toast.service';
import { formatBdCurrency, parseCurrencyInput } from '../../../core/utils/financial-rules';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { StatementFooterComponent } from '../../../shared/components/statement-footer/statement-footer.component';
import {
  StatementToolbarComponent,
  StatementViewMode,
} from '../../../shared/components/statement-toolbar/statement-toolbar.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ValidationMessageComponent } from '../../../shared/components/validation-message/validation-message.component';
import { BdCurrencyPipe } from '../../../shared/pipes/bd-currency.pipe';
import { StatementManageFieldOption } from '../../audited-accounts/shared/statement-line.models';
import { StatementManageFieldsModalComponent } from '../../audited-accounts/shared/statement-manage-fields-modal/statement-manage-fields-modal.component';
import { BusinessStateService } from '../../business/business-state.service';
import { IncomeComputationStateService } from '../income-computation-state.service';
import { COMPUTATION_FIELD_CATALOG } from '../income-computation.mock-data';
import {
  ComputationGroup,
  ComputationGroupId,
  ComputationLineItem,
  PROFESSIONAL_DESIGNATIONS,
  ProfessionalDesignation,
} from '../income-computation.models';
import {
  buildComputationManageFieldOptions,
  getReportedEntertainmentExpense,
  isLockedNegativeComputationLine,
  validateAdmissibleVsSeparateExpenses,
  validateAllowableEntertainment,
  validateProfessionalInfo,
} from '../income-computation.rules';

@Component({
  selector: 'er-income-computation-view',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppButtonComponent,
    BdCurrencyPipe,
    EmptyStateComponent,
    FormFieldComponent,
    StatementFooterComponent,
    StatementManageFieldsModalComponent,
    StatementToolbarComponent,
    StatusBadgeComponent,
    ValidationMessageComponent,
  ],
  templateUrl: './income-computation-view.component.html',
  styleUrl: './income-computation-view.component.scss',
})
export class IncomeComputationViewComponent {
  protected readonly accountSession = inject(AccountSessionService);
  protected readonly businessState = inject(BusinessStateService);
  protected readonly icState = inject(IncomeComputationStateService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  @Output() manageBusinessRequested = new EventEmitter<void>();
  @Output() openCertificateRequested = new EventEmitter<void>();

  protected readonly designations = PROFESSIONAL_DESIGNATIONS;

  protected readonly expandedGroups = signal<ReadonlySet<ComputationGroupId>>(
    new Set<ComputationGroupId>([
      'separate-income',
      'separate-expenses',
      'inadmissible-expenses',
      'admissible-expenses',
    ]),
  );

  protected readonly viewMode = computed<StatementViewMode>(() =>
    this.expandedGroups().size === 0 ? 'summary' : 'extended',
  );

  protected readonly allGroupsExpanded = computed<boolean>(() => {
    const data = this.icState.activeData();
    return !!data && data.groups.length > 0 && this.expandedGroups().size >= data.groups.length;
  });

  protected readonly manageFieldsGroupId = signal<ComputationGroupId | null>(null);
  protected readonly validationSubmitted = signal<boolean>(false);

  protected readonly effectiveTaxpayerName = computed<string>(() => {
    const data = this.icState.activeData();
    if (this.accountSession.isIndividual()) {
      const indLink = this.icState.individualBusinessLinkage();
      return indLink?.taxpayerName || data?.taxpayerName || 'Individual Taxpayer';
    }
    return data?.taxpayerName || '';
  });

  protected readonly professionalValidation = computed(() => {
    const prof = this.icState.activeData()?.professional;
    if (!prof || !this.validationSubmitted()) {
      return {
        isValid: true,
        nameError: null,
        designationError: null,
        memberNumberError: null,
      };
    }
    return validateProfessionalInfo(prof);
  });

  protected readonly entertainmentValidation = computed(() => {
    const data = this.icState.activeData();
    const totals = this.icState.totals();
    if (!data || !totals) {
      return validateAllowableEntertainment(0, 0, 0);
    }
    return validateAllowableEntertainment(
      data.allowableEntertainment,
      totals.incomeBeforeEntertainment,
      getReportedEntertainmentExpense(data),
    );
  });

  protected readonly admissibleVsSeparateWarning = computed<string | null>(() => {
    const totals = this.icState.totals();
    return totals ? validateAdmissibleVsSeparateExpenses(totals.groupSubtotals) : null;
  });

  protected readonly manageFieldsGroup = computed<ComputationGroup | null>(() => {
    const id = this.manageFieldsGroupId();
    return id ? this.icState.getGroupById(id) : null;
  });

  protected readonly manageFieldsOptions = computed<readonly StatementManageFieldOption[]>(() => {
    const group = this.manageFieldsGroup();
    if (!group) {
      return [];
    }
    return buildComputationManageFieldOptions(
      group,
      COMPUTATION_FIELD_CATALOG[group.id] ?? [],
    );
  });

  isGroupExpanded(groupId: ComputationGroupId): boolean {
    return this.expandedGroups().has(groupId);
  }

  toggleGroup(groupId: ComputationGroupId): void {
    this.expandedGroups.update((set) => {
      const next = new Set(set);
      if (next.has(groupId)) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }
      return next;
    });
  }

  setSummaryView(): void {
    this.expandedGroups.set(new Set<ComputationGroupId>());
  }

  setExtendedView(): void {
    const data = this.icState.activeData();
    if (!data) {
      return;
    }
    this.expandedGroups.set(new Set<ComputationGroupId>(data.groups.map((g) => g.id)));
  }

  expandAllGroups(): void {
    this.setExtendedView();
  }

  collapseAllGroups(): void {
    this.setSummaryView();
  }

  onProfessionalNameChange(value: string): void {
    this.icState.updateProfessional({ name: value });
  }

  onDesignationChange(value: string): void {
    this.icState.updateProfessional({ designation: value as ProfessionalDesignation });
  }

  onMemberNumberChange(value: string): void {
    this.icState.updateProfessional({ memberNumber: value });
  }

  onTurnoverChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const parsed = parseCurrencyInput(input.value);
    if (parsed === null) {
      const fallback = this.icState.activeData()?.turnover ?? 0;
      input.value = formatBdCurrency(fallback);
      this.toast.show('Invalid amount', 'warning', 'Enter a valid numeric amount.');
      return;
    }
    this.icState.updateTurnover(parsed);
  }

  onNetProfitChange(event: Event): void {
    const data = this.icState.activeData();
    const input = event.target as HTMLInputElement;
    if (!data) {
      return;
    }
    const parsed = parseCurrencyInput(input.value);
    if (parsed === null) {
      input.value = this.formatSignedDisplay(data.netProfitBeforeTax, data.netProfitSign);
      this.toast.show('Invalid amount', 'warning', 'Enter a valid numeric amount.');
      return;
    }
    const trimmed = input.value.trim();
    const hasExplicitSign =
      trimmed.startsWith('-') ||
      trimmed.startsWith('+') ||
      (trimmed.startsWith('(') && trimmed.endsWith(')'));

    const signed = hasExplicitSign
      ? parsed
      : data.netProfitSign === '-'
        ? -Math.abs(parsed)
        : Math.abs(parsed);

    this.icState.updateNetProfitBeforeTax(signed);
  }

  onLineAmountChange(groupId: ComputationGroupId, row: ComputationLineItem, event: Event): void {
    const input = event.target as HTMLInputElement;
    const parsed = parseCurrencyInput(input.value);
    if (parsed === null) {
      input.value = this.formatSignedDisplay(row.amount, this.getRowDisplaySign(row));
      this.toast.show('Invalid amount', 'warning', 'Enter a valid numeric amount.');
      return;
    }
    const sign = this.getRowDisplaySign(row);
    const trimmed = input.value.trim();
    const hasExplicitSign =
      trimmed.startsWith('-') ||
      trimmed.startsWith('+') ||
      (trimmed.startsWith('(') && trimmed.endsWith(')'));

    const signed = isLockedNegativeComputationLine(row)
      ? (parsed === 0 ? 0 : -Math.abs(parsed))
      : hasExplicitSign
        ? parsed
        : sign === '-'
          ? -Math.abs(parsed)
          : Math.abs(parsed);

    this.icState.updateLineAmount(groupId, row.id, signed);
  }

  onEntertainmentChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const parsed = parseCurrencyInput(input.value);
    if (parsed === null || parsed < 0) {
      const fallback = this.icState.activeData()?.allowableEntertainment ?? 0;
      input.value = formatBdCurrency(fallback);
      this.toast.show(
        'Invalid entertainment amount',
        'warning',
        'Allowable entertainment expense must be 0 or greater.',
      );
      return;
    }
    this.icState.updateAllowableEntertainment(parsed);
  }

  isRowSignLocked(row: ComputationLineItem): boolean {
    return isLockedNegativeComputationLine(row);
  }

  getRowDisplaySign(row: ComputationLineItem): '+' | '-' {
    if (isLockedNegativeComputationLine(row)) {
      return '-';
    }
    if (row.amount < 0) {
      return '-';
    }
    if (row.amount > 0) {
      return '+';
    }
    return row.defaultSign;
  }

  formatSignedDisplay(amount: number, activeSign: '+' | '-'): string {
    if (amount === 0 && activeSign === '-') {
      return '(0)';
    }
    return formatBdCurrency(amount);
  }

  openManageFields(groupId: ComputationGroupId): void {
    this.manageFieldsGroupId.set(groupId);
  }

  onManageFieldsSaved(event: {
    groupId: string;
    options: readonly StatementManageFieldOption[];
  }): void {
    const groupId = event.groupId as ComputationGroupId;
    const writeResult = this.icState.applyManageFields(groupId, event.options);
    this.expandedGroups.update((set) => {
      const next = new Set(set);
      next.add(groupId);
      return next;
    });
    if (writeResult.ok) {
      this.manageFieldsGroupId.set(null);
    }
  }

  openIncomeStatement(): void {
    void this.router.navigate(['/audited-accounts'], {
      queryParams: { tab: 'income-statement' },
    });
  }

  saveDraft(): void {
    this.validationSubmitted.set(true);
    const prof = this.icState.activeData()?.professional;
    if (prof) {
      const check = validateProfessionalInfo(prof);
      if (!check.isValid) {
        this.toast.show(
          'Professional details incomplete',
          'warning',
          'Numeric draft saved; complete the required professional name, designation, and registration number before issuing the certificate.',
        );
      }
    }
    this.icState.saveDraft();
  }

  saveAndViewCertificate(): void {
    this.validationSubmitted.set(true);
    const prof = this.icState.activeData()?.professional;
    if (prof) {
      const check = validateProfessionalInfo(prof);
      if (!check.isValid) {
        this.toast.show(
          'Complete professional information',
          'warning',
          'Enter Name, Designation, and Member/Registration No. to populate the Appendix 10 Certificate.',
        );
        return;
      }
    }
    const writeResult = this.icState.saveDraft();
    if (writeResult.ok) {
      this.openCertificateRequested.emit();
    }
  }
}
