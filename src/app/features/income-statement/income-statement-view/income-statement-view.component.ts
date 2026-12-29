import { CommonModule } from '@angular/common';
import { Component, computed, EventEmitter, inject, Input, Output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../../core/state/toast.service';
import { formatBdCurrency, NoteAssignment, parseCurrencyInput } from '../../../core/utils/financial-rules';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DetailDrawerComponent } from '../../../shared/components/detail-drawer/detail-drawer.component';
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
import { StatementBreakdownModalComponent } from '../../audited-accounts/shared/statement-breakdown-modal/statement-breakdown-modal.component';
import {
  StatementAccountRow,
  StatementBreakdownSavePayload,
  StatementManageFieldOption,
} from '../../audited-accounts/shared/statement-line.models';
import { StatementManageFieldsModalComponent } from '../../audited-accounts/shared/statement-manage-fields-modal/statement-manage-fields-modal.component';
import { BusinessStateService } from '../../business/business-state.service';
import { IncomeStatementStateService } from '../income-statement-state.service';
import {
  COGS_TERMINOLOGY_PRESETS,
  INCOME_STATEMENT_FIELD_CATALOG,
  REVENUE_TERMINOLOGY_PRESETS,
} from '../income-statement.mock-data';
import { IncomeStatementBlock, IncomeStatementBlockId } from '../income-statement.models';
import {
  buildIncomeManageFieldOptions,
  getEffectiveIncomeRowAmounts,
  isIncomeRowComputedFromChildren,
  resolveIncomeRowDisplayLabel,
  validateTerminology,
} from '../income-statement.rules';

@Component({
  selector: 'er-income-statement-view',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppButtonComponent,
    BdCurrencyPipe,
    ConfirmDialogComponent,
    DetailDrawerComponent,
    EmptyStateComponent,
    FormFieldComponent,
    StatementBreakdownModalComponent,
    StatementFooterComponent,
    StatementManageFieldsModalComponent,
    StatementToolbarComponent,
    StatusBadgeComponent,
    ValidationMessageComponent,
  ],
  templateUrl: './income-statement-view.component.html',
  styleUrl: './income-statement-view.component.scss',
})
export class IncomeStatementViewComponent {
  protected readonly businessState = inject(BusinessStateService);
  protected readonly isState = inject(IncomeStatementStateService);
  private readonly toast = inject(ToastService);

  @Input() allNoteAssignments: readonly NoteAssignment[] = [];

  @Output() manageBusinessRequested = new EventEmitter<void>();
  @Output() continueRequested = new EventEmitter<void>();

  protected readonly revenuePresets = REVENUE_TERMINOLOGY_PRESETS;
  protected readonly cogsPresets = COGS_TERMINOLOGY_PRESETS;

  protected readonly expandedBlocks = signal<ReadonlySet<IncomeStatementBlockId>>(
    new Set<IncomeStatementBlockId>([
      'revenue-cogs',
      'operating',
      'financial',
      'wppf',
      'tax',
    ]),
  );

  protected readonly viewMode = computed<StatementViewMode>(() =>
    this.expandedBlocks().size === 0 ? 'summary' : 'extended',
  );

  protected readonly allBlocksExpanded = computed<boolean>(() => {
    const data = this.isState.activeData();
    return !!data && data.blocks.length > 0 && this.expandedBlocks().size >= data.blocks.length;
  });

  protected readonly manageFieldsBlockId = signal<IncomeStatementBlockId | null>(null);
  protected readonly notesTarget = signal<{
    blockId: IncomeStatementBlockId;
    rowId: string;
  } | null>(null);
  protected readonly unlinkTarget = signal<{
    blockId: IncomeStatementBlockId;
    rowId: string;
    label: string;
  } | null>(null);

  protected readonly terminologyDrawerOpen = signal<boolean>(false);
  protected readonly draftRevenueLabel = signal<string>('');
  protected readonly draftCogsLabel = signal<string>('');
  protected readonly terminologyErrors = signal<{
    revenueError: string | null;
    costOfSalesError: string | null;
  }>({ revenueError: null, costOfSalesError: null });

  protected readonly manageFieldsBlock = computed<IncomeStatementBlock | null>(() => {
    const id = this.manageFieldsBlockId();
    return id ? this.isState.getBlockById(id) : null;
  });

  protected readonly manageFieldsOptions = computed<readonly StatementManageFieldOption[]>(() => {
    const block = this.manageFieldsBlock();
    const data = this.isState.activeData();
    if (!block || !data) {
      return [];
    }
    return buildIncomeManageFieldOptions(
      block,
      INCOME_STATEMENT_FIELD_CATALOG[block.id] ?? [],
      data.terminology,
    );
  });

  protected readonly activeNotesRow = computed<StatementAccountRow | null>(() => {
    const target = this.notesTarget();
    if (!target) {
      return null;
    }
    return this.isState.getRowById(target.blockId, target.rowId)?.row ?? null;
  });

  isBlockExpanded(blockId: IncomeStatementBlockId): boolean {
    return this.expandedBlocks().has(blockId);
  }

  toggleBlock(blockId: IncomeStatementBlockId): void {
    this.expandedBlocks.update((current) => {
      const next = new Set(current);
      if (next.has(blockId)) {
        next.delete(blockId);
      } else {
        next.add(blockId);
      }
      return next;
    });
  }

  setSummaryView(): void {
    this.expandedBlocks.set(new Set<IncomeStatementBlockId>());
  }

  setExtendedView(): void {
    const data = this.isState.activeData();
    if (!data) {
      return;
    }
    this.expandedBlocks.set(new Set<IncomeStatementBlockId>(data.blocks.map((b) => b.id)));
  }

  expandAllBlocks(): void {
    this.setExtendedView();
  }

  getRowLabel(row: StatementAccountRow): string {
    const terminology = this.isState.activeData()?.terminology;
    return terminology ? resolveIncomeRowDisplayLabel(row, terminology) : row.label;
  }

  isComputedRow(row: StatementAccountRow): boolean {
    return isIncomeRowComputedFromChildren(row) || this.isState.nestedNoteTotals().has(row.id);
  }

  getRowAmounts(row: StatementAccountRow): { current: number; prior: number } {
    return getEffectiveIncomeRowAmounts(row, this.isState.nestedNoteTotals());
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

  formatRowAmountDisplay(row: StatementAccountRow, period: 'current' | 'prior'): string {
    const value = period === 'current' ? row.currentAmount : row.priorAmount;
    if (value === 0 && row.defaultSign === '-') {
      return '(0)';
    }
    return '';
  }

  getCumulativeTotal(blockId: IncomeStatementBlockId): { current: number; prior: number } {
    return this.isState.totals()?.cumulativeTotals[blockId] ?? { current: 0, prior: 0 };
  }

  onDirectAmountChange(
    blockId: IncomeStatementBlockId,
    row: StatementAccountRow,
    period: 'current' | 'prior',
    inputEl: HTMLInputElement,
  ): void {
    const rawValue = inputEl.value;
    const parsed = parseCurrencyInput(rawValue);
    if (parsed === null) {
      const value = period === 'current' ? row.currentAmount : row.priorAmount;
      inputEl.value =
        value === 0 && row.defaultSign === '-' ? '(0)' : formatBdCurrency(value);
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

    this.isState.updateRowAmount(blockId, row.id, period, signed);
  }

  onToggleRowSign(
    blockId: IncomeStatementBlockId,
    rowId: string,
    period: 'current' | 'prior',
  ): void {
    this.isState.toggleRowSign(blockId, rowId, period);
  }

  onReorderRow(blockId: IncomeStatementBlockId, rowId: string, direction: -1 | 1): void {
    this.isState.reorderRow(blockId, rowId, direction);
  }

  openManageFields(blockId: IncomeStatementBlockId): void {
    this.manageFieldsBlockId.set(blockId);
  }

  onManageFieldsSaved(event: {
    groupId: string;
    options: readonly StatementManageFieldOption[];
  }): void {
    const writeResult = this.isState.applyManageFields(
      event.groupId as IncomeStatementBlockId,
      event.options,
    );
    if (writeResult.ok) {
      this.manageFieldsBlockId.set(null);
    }
  }

  openNotesModal(blockId: IncomeStatementBlockId, rowId: string): void {
    this.notesTarget.set({ blockId, rowId });
  }

  onNotesSaved(payload: StatementBreakdownSavePayload): void {
    const writeResult = this.isState.saveBreakdown(payload);
    if (writeResult.ok && !payload.stayOpen) {
      this.notesTarget.set(null);
    }
  }

  onNotesUnlinked(event: { groupId: string; rowId: string }): void {
    const writeResult = this.isState.unlinkNote(
      event.groupId as IncomeStatementBlockId,
      event.rowId,
    );
    if (writeResult.ok) {
      this.notesTarget.set(null);
    }
  }

  requestInlineUnlink(blockId: IncomeStatementBlockId, row: StatementAccountRow): void {
    this.unlinkTarget.set({
      blockId,
      rowId: row.id,
      label: this.getRowLabel(row),
    });
  }

  confirmInlineUnlink(): void {
    const target = this.unlinkTarget();
    if (!target) {
      return;
    }
    const writeResult = this.isState.unlinkNote(target.blockId, target.rowId);
    if (writeResult.ok) {
      this.unlinkTarget.set(null);
    }
  }

  openTerminologyDrawer(): void {
    const data = this.isState.activeData();
    if (!data) {
      return;
    }
    this.draftRevenueLabel.set(data.terminology.revenueLabel);
    this.draftCogsLabel.set(data.terminology.costOfSalesLabel);
    this.terminologyErrors.set({ revenueError: null, costOfSalesError: null });
    this.terminologyDrawerOpen.set(true);
  }

  saveTerminology(): void {
    const check = validateTerminology({
      revenueLabel: this.draftRevenueLabel(),
      costOfSalesLabel: this.draftCogsLabel(),
    });
    this.terminologyErrors.set({
      revenueError: check.revenueError,
      costOfSalesError: check.costOfSalesError,
    });
    if (!check.isValid) {
      return;
    }
    const writeResult = this.isState.updateTerminology({
      revenueLabel: this.draftRevenueLabel(),
      costOfSalesLabel: this.draftCogsLabel(),
    });
    if (writeResult.ok) {
      this.terminologyDrawerOpen.set(false);
    }
  }

  saveDraft(): void {
    this.isState.saveDraft();
  }

  saveAndContinue(): void {
    const writeResult = this.isState.saveDraft();
    if (writeResult.ok) {
      this.continueRequested.emit();
    }
  }
}
