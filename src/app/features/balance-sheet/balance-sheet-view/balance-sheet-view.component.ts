import { CommonModule } from '@angular/common';
import { Component, computed, EventEmitter, inject, Input, Output, signal } from '@angular/core';
import { ToastService } from '../../../core/state/toast.service';
import { formatBdCurrency, NoteAssignment, parseCurrencyInput } from '../../../core/utils/financial-rules';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DetailDrawerComponent } from '../../../shared/components/detail-drawer/detail-drawer.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { StatementFooterComponent } from '../../../shared/components/statement-footer/statement-footer.component';
import { StatementToolbarComponent } from '../../../shared/components/statement-toolbar/statement-toolbar.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ValidationMessageComponent } from '../../../shared/components/validation-message/validation-message.component';
import { BdCurrencyPipe } from '../../../shared/pipes/bd-currency.pipe';
import { BusinessStateService } from '../../business/business-state.service';
import { BalanceSheetStateService } from '../balance-sheet-state.service';
import {
  BalanceSheetAccountRow,
  BalanceSheetGroup,
  BalanceSheetGroupId,
  BalanceSheetViewMode,
  ManageFieldOption,
  NotesBreakdownSavePayload,
} from '../balance-sheet.models';
import {
  getEffectiveRowAmounts,
  isRowComputedFromChildren,
} from '../balance-sheet.rules';
import { ManageFieldsModalComponent } from '../manage-fields-modal/manage-fields-modal.component';
import { NotesBreakdownModalComponent } from '../notes-breakdown-modal/notes-breakdown-modal.component';

@Component({
  selector: 'er-balance-sheet-view',
  standalone: true,
  imports: [
    CommonModule,
    AppButtonComponent,
    BdCurrencyPipe,
    ConfirmDialogComponent,
    DetailDrawerComponent,
    EmptyStateComponent,
    ManageFieldsModalComponent,
    NotesBreakdownModalComponent,
    StatementFooterComponent,
    StatementToolbarComponent,
    StatusBadgeComponent,
    ValidationMessageComponent,
  ],
  templateUrl: './balance-sheet-view.component.html',
  styleUrl: './balance-sheet-view.component.scss',
})
export class BalanceSheetViewComponent {
  protected readonly businessState = inject(BusinessStateService);
  protected readonly bsState = inject(BalanceSheetStateService);
  private readonly toast = inject(ToastService);

  @Input() allNoteAssignments: readonly NoteAssignment[] = [];

  @Output() manageBusinessRequested = new EventEmitter<void>();
  @Output() continueRequested = new EventEmitter<void>();

  /**
   * Default matches "4. Balance Sheet-Extended View.png":
   * Non Current Asset expanded, other 4 groups collapsed.
   */
  protected readonly expandedGroups = signal<ReadonlySet<BalanceSheetGroupId>>(
    new Set<BalanceSheetGroupId>(['non-current-asset']),
  );

  protected readonly viewMode = computed<BalanceSheetViewMode>(() =>
    this.expandedGroups().size === 0 ? 'summary' : 'extended',
  );

  protected readonly allGroupsExpanded = computed<boolean>(() => {
    const data = this.bsState.activeData();
    return !!data && data.groups.length > 0 && this.expandedGroups().size >= data.groups.length;
  });

  protected readonly manageFieldsGroupId = signal<BalanceSheetGroupId | null>(null);
  protected readonly notesTarget = signal<{
    groupId: BalanceSheetGroupId;
    rowId: string;
  } | null>(null);
  protected readonly unlinkTarget = signal<{
    groupId: BalanceSheetGroupId;
    rowId: string;
    label: string;
  } | null>(null);
  protected readonly reconcileDrawerOpen = signal<boolean>(false);

  protected readonly assetsGroups = computed<readonly BalanceSheetGroup[]>(() => {
    const data = this.bsState.activeData();
    return data ? data.groups.filter((g) => g.section === 'assets') : [];
  });

  protected readonly equityLiabilityGroups = computed<readonly BalanceSheetGroup[]>(() => {
    const data = this.bsState.activeData();
    return data ? data.groups.filter((g) => g.section === 'equity-liabilities') : [];
  });

  protected readonly manageFieldsGroup = computed<BalanceSheetGroup | null>(() => {
    const id = this.manageFieldsGroupId();
    return id ? this.bsState.getGroupById(id) : null;
  });

  protected readonly activeNotesRow = computed<BalanceSheetAccountRow | null>(() => {
    const target = this.notesTarget();
    if (!target) {
      return null;
    }
    return this.bsState.getRowById(target.groupId, target.rowId)?.row ?? null;
  });

  isGroupExpanded(groupId: BalanceSheetGroupId): boolean {
    return this.expandedGroups().has(groupId);
  }

  toggleGroup(groupId: BalanceSheetGroupId): void {
    this.expandedGroups.update((current) => {
      const next = new Set(current);
      if (next.has(groupId)) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }
      return next;
    });
  }

  setSummaryView(): void {
    this.expandedGroups.set(new Set<BalanceSheetGroupId>());
  }

  setExtendedView(): void {
    const data = this.bsState.activeData();
    if (!data) {
      return;
    }
    const itemizedIds = data.groups.filter((g) => g.rows.length > 0).map((g) => g.id);
    this.expandedGroups.set(
      new Set<BalanceSheetGroupId>(
        itemizedIds.length > 0 ? itemizedIds : ['non-current-asset'],
      ),
    );
  }

  expandAllGroups(): void {
    const data = this.bsState.activeData();
    if (!data) {
      return;
    }
    this.expandedGroups.set(new Set<BalanceSheetGroupId>(data.groups.map((g) => g.id)));
  }

  getGroupTotal(groupId: BalanceSheetGroupId): { current: number; prior: number } {
    return this.bsState.totals()?.groupTotals[groupId] ?? { current: 0, prior: 0 };
  }

  isComputedRow(row: BalanceSheetAccountRow): boolean {
    return isRowComputedFromChildren(row) || this.bsState.nestedNoteTotals().has(row.id);
  }

  getRowAmounts(row: BalanceSheetAccountRow): { current: number; prior: number } {
    return getEffectiveRowAmounts(row, this.bsState.nestedNoteTotals());
  }

  onDirectAmountChange(
    groupId: BalanceSheetGroupId,
    row: BalanceSheetAccountRow,
    period: 'current' | 'prior',
    inputEl: HTMLInputElement,
  ): void {
    const rawValue = inputEl.value;
    const currentVal = period === 'current' ? row.currentAmount : row.priorAmount;
    const parsed = parseCurrencyInput(rawValue);
    if (parsed === null) {
      inputEl.value = formatBdCurrency(currentVal);
      this.toast.show(
        'Invalid numeric amount',
        'warning',
        'Enter a valid number (commas and parentheses are supported).',
      );
      return;
    }
    const isCurrentlyNeg = currentVal < 0;
    const hasExplicitSign =
      rawValue.trim().startsWith('-') ||
      (rawValue.trim().startsWith('(') && rawValue.trim().endsWith(')'));

    const signed = hasExplicitSign
      ? parsed
      : isCurrentlyNeg
        ? -Math.abs(parsed)
        : Math.abs(parsed);

    this.bsState.updateRowAmount(groupId, row.id, period, signed);
  }

  onToggleRowSign(
    groupId: BalanceSheetGroupId,
    rowId: string,
    period: 'current' | 'prior',
  ): void {
    this.bsState.toggleRowSign(groupId, rowId, period);
  }

  onAggregateAmountChange(
    groupId: BalanceSheetGroupId,
    period: 'current' | 'prior',
    inputEl: HTMLInputElement,
  ): void {
    const rawValue = inputEl.value;
    const group = this.bsState.getGroupById(groupId);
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
    this.bsState.updateAggregateTotal(groupId, period, parsed);
  }

  onReorderRow(groupId: BalanceSheetGroupId, rowId: string, direction: -1 | 1): void {
    this.bsState.reorderRow(groupId, rowId, direction);
  }

  openManageFields(groupId: BalanceSheetGroupId): void {
    this.manageFieldsGroupId.set(groupId);
  }

  onManageFieldsSaved(event: {
    groupId: BalanceSheetGroupId;
    options: readonly ManageFieldOption[];
  }): void {
    const writeResult = this.bsState.applyManageFields(event.groupId, event.options);
    this.expandedGroups.update((set) => {
      const next = new Set(set);
      next.add(event.groupId);
      return next;
    });
    if (writeResult.ok) {
      this.manageFieldsGroupId.set(null);
    }
  }

  openNotesModal(groupId: BalanceSheetGroupId, rowId: string): void {
    this.notesTarget.set({ groupId, rowId });
  }

  onNotesSaved(payload: NotesBreakdownSavePayload): void {
    const writeResult = this.bsState.saveNotesBreakdown(payload);
    if (writeResult.ok && !payload.stayOpen) {
      this.notesTarget.set(null);
    }
  }

  onNotesUnlinked(event: { groupId: BalanceSheetGroupId; rowId: string }): void {
    const writeResult = this.bsState.unlinkNote(event.groupId, event.rowId);
    if (writeResult.ok) {
      this.notesTarget.set(null);
    }
  }

  requestInlineUnlink(groupId: BalanceSheetGroupId, row: BalanceSheetAccountRow): void {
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
    const writeResult = this.bsState.unlinkNote(target.groupId, target.rowId);
    if (writeResult.ok) {
      this.unlinkTarget.set(null);
    }
  }

  saveDraft(): void {
    this.bsState.saveDraft();
  }

  saveAndContinue(): void {
    const writeResult = this.bsState.saveDraft();
    if (writeResult.ok) {
      this.continueRequested.emit();
    }
  }
}
