import { CommonModule } from '@angular/common';
import { Component, computed, EventEmitter, inject, Input, Output, signal } from '@angular/core';
import { ToastService } from '../../../core/state/toast.service';
import { formatBdCurrency, NoteAssignment, parseCurrencyInput } from '../../../core/utils/financial-rules';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { StatementFooterComponent } from '../../../shared/components/statement-footer/statement-footer.component';
import {
  StatementToolbarComponent,
  StatementViewMode,
} from '../../../shared/components/statement-toolbar/statement-toolbar.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ValidationMessageComponent } from '../../../shared/components/validation-message/validation-message.component';
import { BdCurrencyPipe } from '../../../shared/pipes/bd-currency.pipe';
import { StatementBreakdownModalComponent } from '../../audited-accounts/shared/statement-breakdown-modal/statement-breakdown-modal.component';
import {
  StatementAccountRow,
  StatementBreakdownSavePayload,
  StatementManageFieldOption,
} from '../../audited-accounts/shared/statement-line.models';
import { StatementManageFieldsModalComponent } from '../../audited-accounts/shared/statement-manage-fields-modal/statement-manage-fields-modal.component';
import { BalanceSheetStateService } from '../../balance-sheet/balance-sheet-state.service';
import { getBalanceSheetCashTotal } from '../../balance-sheet/balance-sheet.rules';
import { BusinessStateService } from '../../business/business-state.service';
import { CashFlowStateService } from '../cash-flow-state.service';
import { CASH_FLOW_FIELD_CATALOG } from '../cash-flow.mock-data';
import { CashFlowGroup, CashFlowGroupId } from '../cash-flow.models';
import {
  buildCashFlowManageFieldOptions,
  getEffectiveCashFlowRowAmounts,
  isCashFlowRowComputed,
} from '../cash-flow.rules';

@Component({
  selector: 'er-cash-flow-view',
  standalone: true,
  imports: [
    CommonModule,
    AppButtonComponent,
    BdCurrencyPipe,
    ConfirmDialogComponent,
    EmptyStateComponent,
    StatementBreakdownModalComponent,
    StatementFooterComponent,
    StatementManageFieldsModalComponent,
    StatementToolbarComponent,
    StatusBadgeComponent,
    ValidationMessageComponent,
  ],
  templateUrl: './cash-flow-view.component.html',
  styleUrl: './cash-flow-view.component.scss',
})
export class CashFlowViewComponent {
  protected readonly businessState = inject(BusinessStateService);
  protected readonly bsState = inject(BalanceSheetStateService);
  protected readonly cfState = inject(CashFlowStateService);
  private readonly toast = inject(ToastService);

  @Input() allNoteAssignments: readonly NoteAssignment[] = [];

  @Output() manageBusinessRequested = new EventEmitter<void>();
  @Output() continueRequested = new EventEmitter<void>();

  /** Default: Group A expanded; B, C, E, F collapsed */
  protected readonly expandedGroups = signal<ReadonlySet<CashFlowGroupId>>(
    new Set<CashFlowGroupId>(['operating']),
  );

  protected readonly viewMode = computed<StatementViewMode>(() =>
    this.expandedGroups().size === 0 ? 'summary' : 'extended',
  );

  protected readonly allGroupsExpanded = computed<boolean>(() => {
    const data = this.cfState.activeData();
    return !!data && data.groups.length > 0 && this.expandedGroups().size >= data.groups.length;
  });

  protected readonly manageFieldsGroupId = signal<CashFlowGroupId | null>(null);
  protected readonly notesTarget = signal<{
    groupId: CashFlowGroupId;
    rowId: string;
  } | null>(null);
  protected readonly unlinkTarget = signal<{
    groupId: CashFlowGroupId;
    rowId: string;
    label: string;
  } | null>(null);

  protected readonly bsCashReconciliation = computed(() => {
    const bs = this.bsState.activeData();
    const cfTotals = this.cfState.totals();
    if (!bs || !cfTotals) {
      return null;
    }
    const bsCash = getBalanceSheetCashTotal(bs.groups, this.bsState.nestedNoteTotals());
    if (!bsCash.hasCashLine) {
      return null;
    }
    const currentDiff = Math.round((cfTotals.closingCashG.current - bsCash.current) * 100) / 100;
    const priorDiff = Math.round((cfTotals.closingCashG.prior - bsCash.prior) * 100) / 100;
    return {
      bsCurrent: bsCash.current,
      bsPrior: bsCash.prior,
      currentDiff,
      priorDiff,
      isCurrentMatched: Math.abs(currentDiff) < 0.01,
      isPriorMatched: Math.abs(priorDiff) < 0.01,
    };
  });

  protected readonly topGroups = computed<readonly CashFlowGroup[]>(() => {
    const data = this.cfState.activeData();
    if (!data) {
      return [];
    }
    return data.groups.filter((g) => g.code === 'A' || g.code === 'B' || g.code === 'C');
  });

  protected readonly bottomGroups = computed<readonly CashFlowGroup[]>(() => {
    const data = this.cfState.activeData();
    if (!data) {
      return [];
    }
    return data.groups.filter((g) => g.code === 'E' || g.code === 'F');
  });

  protected readonly manageFieldsGroup = computed<CashFlowGroup | null>(() => {
    const id = this.manageFieldsGroupId();
    return id ? this.cfState.getGroupById(id) : null;
  });

  protected readonly manageFieldsOptions = computed<readonly StatementManageFieldOption[]>(() => {
    const group = this.manageFieldsGroup();
    if (!group) {
      return [];
    }
    return buildCashFlowManageFieldOptions(group, CASH_FLOW_FIELD_CATALOG[group.id] ?? []);
  });

  protected readonly activeNotesRow = computed<StatementAccountRow | null>(() => {
    const target = this.notesTarget();
    if (!target) {
      return null;
    }
    return this.cfState.getRowById(target.groupId, target.rowId)?.row ?? null;
  });

  isGroupExpanded(groupId: CashFlowGroupId): boolean {
    return this.expandedGroups().has(groupId);
  }

  toggleGroup(groupId: CashFlowGroupId): void {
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
    this.expandedGroups.set(new Set());
  }

  setExtendedView(): void {
    const data = this.cfState.activeData();
    if (!data) {
      return;
    }
    const itemizedIds = data.groups.filter((g) => g.rows.length > 0).map((g) => g.id);
    this.expandedGroups.set(
      new Set<CashFlowGroupId>(itemizedIds.length > 0 ? itemizedIds : ['operating']),
    );
  }

  expandAllGroups(): void {
    const data = this.cfState.activeData();
    if (!data) {
      return;
    }
    this.expandedGroups.set(new Set(data.groups.map((g) => g.id)));
  }

  collapseAllGroups(): void {
    this.expandedGroups.set(new Set());
  }

  getGroupTotal(groupId: CashFlowGroupId): { current: number; prior: number } {
    return this.cfState.totals()?.groupTotals[groupId] ?? { current: 0, prior: 0 };
  }

  isComputedRow(row: StatementAccountRow): boolean {
    return isCashFlowRowComputed(row) || this.cfState.nestedNoteTotals().has(row.id);
  }

  getRowAmounts(row: StatementAccountRow): { current: number; prior: number } {
    return getEffectiveCashFlowRowAmounts(row, this.cfState.nestedNoteTotals());
  }

  getDisplaySign(row: StatementAccountRow, period: 'current' | 'prior'): '+' | '-' {
    const value = period === 'current' ? row.currentAmount : row.priorAmount;
    if (value < 0) {
      return '-';
    }
    if (value > 0) {
      return '+';
    }
    return row.defaultSign;
  }

  onDirectAmountChange(
    groupId: CashFlowGroupId,
    row: StatementAccountRow,
    period: 'current' | 'prior',
    inputEl: HTMLInputElement,
  ): void {
    const rawValue = inputEl.value;
    const parsed = parseCurrencyInput(rawValue);
    if (parsed === null) {
      const fallback = period === 'current' ? row.currentAmount : row.priorAmount;
      inputEl.value = formatBdCurrency(fallback);
      this.toast.show(
        'Invalid numeric amount',
        'warning',
        'Enter a valid number (commas and parentheses are supported).',
      );
      return;
    }
    const sign = this.getDisplaySign(row, period);
    const trimmed = rawValue.trim();
    const hasExplicitSign =
      trimmed.startsWith('-') ||
      trimmed.startsWith('+') ||
      (trimmed.startsWith('(') && trimmed.endsWith(')'));

    const signed = hasExplicitSign
      ? parsed
      : sign === '-'
        ? -Math.abs(parsed)
        : Math.abs(parsed);

    this.cfState.updateRowAmount(groupId, row.id, period, signed);
  }

  onToggleRowSign(groupId: CashFlowGroupId, rowId: string, period: 'current' | 'prior'): void {
    this.cfState.toggleRowSign(groupId, rowId, period);
  }

  onAggregateAmountChange(
    groupId: CashFlowGroupId,
    period: 'current' | 'prior',
    inputEl: HTMLInputElement,
  ): void {
    const rawValue = inputEl.value;
    const group = this.cfState.getGroupById(groupId);
    const existing =
      period === 'current' ? (group?.aggregateCurrent ?? 0) : (group?.aggregatePrior ?? 0);
    const parsed = parseCurrencyInput(rawValue);
    if (parsed === null) {
      inputEl.value = formatBdCurrency(existing);
      this.toast.show(
        'Invalid numeric amount',
        'warning',
        'Enter a valid section total (commas and parentheses are supported).',
      );
      return;
    }
    this.cfState.updateAggregateTotal(groupId, period, parsed);
  }

  onReorderRow(groupId: CashFlowGroupId, rowId: string, direction: -1 | 1): void {
    this.cfState.reorderRow(groupId, rowId, direction);
  }

  openManageFields(groupId: CashFlowGroupId): void {
    this.manageFieldsGroupId.set(groupId);
  }

  onManageFieldsSaved(event: {
    groupId: string;
    options: readonly StatementManageFieldOption[];
  }): void {
    const groupId = event.groupId as CashFlowGroupId;
    const writeResult = this.cfState.applyManageFields(groupId, event.options);
    this.expandedGroups.update((set) => {
      const next = new Set(set);
      next.add(groupId);
      return next;
    });
    if (writeResult.ok) {
      this.manageFieldsGroupId.set(null);
    }
  }

  openNotesModal(groupId: CashFlowGroupId, rowId: string): void {
    this.notesTarget.set({ groupId, rowId });
  }

  onNotesSaved(payload: StatementBreakdownSavePayload): void {
    const writeResult = this.cfState.saveBreakdown(payload);
    if (writeResult.ok && !payload.stayOpen) {
      this.notesTarget.set(null);
    }
  }

  onNotesUnlinked(event: { groupId: string; rowId: string }): void {
    const writeResult = this.cfState.unlinkNote(
      event.groupId as CashFlowGroupId,
      event.rowId,
    );
    if (writeResult.ok) {
      this.notesTarget.set(null);
    }
  }

  requestInlineUnlink(groupId: CashFlowGroupId, row: StatementAccountRow): void {
    this.unlinkTarget.set({
      groupId,
      rowId: row.id,
      label: row.label,
    });
  }

  confirmInlineUnlink(): void {
    const target = this.unlinkTarget();
    if (!target) {
      return;
    }
    const writeResult = this.cfState.unlinkNote(target.groupId, target.rowId);
    if (writeResult.ok) {
      this.unlinkTarget.set(null);
    }
  }

  saveDraft(): void {
    this.cfState.saveDraft();
  }

  saveAndContinue(): void {
    const writeResult = this.cfState.saveDraft();
    if (writeResult.ok) {
      this.continueRequested.emit();
    }
  }
}
