import { CommonModule } from '@angular/common';
import { Component, computed, EventEmitter, inject, Output, signal } from '@angular/core';
import { ToastService } from '../../../core/state/toast.service';
import { formatBdCurrency, parseCurrencyInput } from '../../../core/utils/financial-rules';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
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
import { ChangesInEquityStateService } from '../changes-in-equity-state.service';
import { EQUITY_ROW_CATALOG } from '../changes-in-equity.mock-data';
import { EquityMovementRow, ManageColumnOption } from '../changes-in-equity.models';
import { buildEquityManageRowOptions } from '../changes-in-equity.rules';
import { ManageColumnsModalComponent } from '../manage-columns-modal/manage-columns-modal.component';

@Component({
  selector: 'er-changes-in-equity-view',
  standalone: true,
  imports: [
    CommonModule,
    AppButtonComponent,
    BdCurrencyPipe,
    EmptyStateComponent,
    ManageColumnsModalComponent,
    StatementFooterComponent,
    StatementManageFieldsModalComponent,
    StatementToolbarComponent,
    StatusBadgeComponent,
    ValidationMessageComponent,
  ],
  templateUrl: './changes-in-equity-view.component.html',
  styleUrl: './changes-in-equity-view.component.scss',
})
export class ChangesInEquityViewComponent {
  protected readonly businessState = inject(BusinessStateService);
  protected readonly eqState = inject(ChangesInEquityStateService);
  private readonly toast = inject(ToastService);

  @Output() manageBusinessRequested = new EventEmitter<void>();
  @Output() continueRequested = new EventEmitter<void>();

  /** Default matches "7. Changes in Equity.png": Current year expanded, Previous year collapsed */
  protected readonly currentYearExpanded = signal<boolean>(true);
  protected readonly priorYearExpanded = signal<boolean>(false);

  protected readonly viewMode = computed<StatementViewMode>(() =>
    !this.currentYearExpanded() && !this.priorYearExpanded() ? 'summary' : 'extended',
  );

  protected readonly allPeriodsExpanded = computed<boolean>(
    () => this.currentYearExpanded() && this.priorYearExpanded(),
  );

  protected readonly manageColumnsOpen = signal<boolean>(false);
  protected readonly manageFieldsOpen = signal<boolean>(false);

  setSummaryView(): void {
    this.currentYearExpanded.set(false);
    this.priorYearExpanded.set(false);
  }

  setExtendedView(): void {
    this.currentYearExpanded.set(true);
    this.priorYearExpanded.set(false);
  }

  expandAllPeriods(): void {
    this.currentYearExpanded.set(true);
    this.priorYearExpanded.set(true);
  }

  collapseAllPeriods(): void {
    this.currentYearExpanded.set(false);
    this.priorYearExpanded.set(false);
  }

  protected readonly manageRowOptions = computed<readonly StatementManageFieldOption[]>(() => {
    const data = this.eqState.activeData();
    if (!data) {
      return [];
    }
    return buildEquityManageRowOptions(data.rows, EQUITY_ROW_CATALOG);
  });

  getCellValue(row: EquityMovementRow, colId: string): number {
    return row.values[colId] ?? 0;
  }

  getRowTotal(rowId: string): number {
    return this.eqState.totals()?.rowTotals[rowId] ?? 0;
  }

  getColumnTotal(colId: string): number {
    return this.eqState.totals()?.columnTotals[colId] ?? 0;
  }

  getPriorYearColValue(colId: string): number {
    return this.eqState.activeData()?.priorYearValues[colId] ?? 0;
  }

  onCellAmountChange(row: EquityMovementRow, colId: string, inputEl: HTMLInputElement): void {
    const rawValue = inputEl.value;
    const existing = row.values[colId] ?? 0;
    const parsed = parseCurrencyInput(rawValue);
    if (parsed === null) {
      inputEl.value = formatBdCurrency(existing);
      this.toast.show(
        'Invalid numeric amount',
        'warning',
        'Enter a valid number (commas and parentheses are supported).',
      );
      return;
    }
    const trimmed = rawValue.trim();
    const hasExplicitSign =
      trimmed.startsWith('-') ||
      trimmed.startsWith('+') ||
      (trimmed.startsWith('(') && trimmed.endsWith(')'));

    const signed = hasExplicitSign
      ? parsed
      : existing < 0
        ? -Math.abs(parsed)
        : Math.abs(parsed);

    this.eqState.updateCellValue(row.id, colId, signed);
  }

  onToggleCellSign(rowId: string, colId: string): void {
    this.eqState.toggleCellSign(rowId, colId);
  }

  onPriorYearAmountChange(colId: string, inputEl: HTMLInputElement): void {
    const rawValue = inputEl.value;
    const existing = this.getPriorYearColValue(colId);
    const parsed = parseCurrencyInput(rawValue);
    if (parsed === null) {
      inputEl.value = formatBdCurrency(existing);
      this.toast.show(
        'Invalid numeric amount',
        'warning',
        'Enter a valid number (commas and parentheses are supported).',
      );
      return;
    }
    const trimmed = rawValue.trim();
    const hasExplicitSign =
      trimmed.startsWith('-') ||
      trimmed.startsWith('+') ||
      (trimmed.startsWith('(') && trimmed.endsWith(')'));

    const signed = hasExplicitSign
      ? parsed
      : existing < 0
        ? -Math.abs(parsed)
        : Math.abs(parsed);

    this.eqState.updatePriorYearValue(colId, signed);
  }

  onTogglePriorYearSign(colId: string): void {
    this.eqState.togglePriorYearSign(colId);
  }

  onReorderRow(rowId: string, direction: -1 | 1): void {
    this.eqState.reorderRow(rowId, direction);
  }

  onReorderColumn(colId: string, direction: -1 | 1): void {
    this.eqState.reorderColumn(colId, direction);
  }

  onManageColumnsSaved(options: readonly ManageColumnOption[]): void {
    const writeResult = this.eqState.applyManageColumns(options);
    if (writeResult.ok) {
      this.manageColumnsOpen.set(false);
    }
  }

  onManageFieldsSaved(event: {
    groupId: string;
    options: readonly StatementManageFieldOption[];
  }): void {
    const writeResult = this.eqState.applyManageRows(event.options);
    if (writeResult.ok) {
      this.manageFieldsOpen.set(false);
    }
  }

  saveDraft(): void {
    this.eqState.saveDraft();
  }

  saveAndContinue(): void {
    const writeResult = this.eqState.saveDraft();
    if (writeResult.ok) {
      this.continueRequested.emit();
    }
  }
}
