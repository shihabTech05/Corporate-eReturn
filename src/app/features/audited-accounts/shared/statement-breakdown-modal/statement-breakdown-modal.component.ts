import { CommonModule } from '@angular/common';
import {
  Component,
  computed,
  EventEmitter,
  inject,
  Input,
  OnChanges,
  Output,
  signal,
  SimpleChanges,
} from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ToastService } from '../../../../core/state/toast.service';
import {
  formatBdCurrency,
  NoteAssignment,
  parseCurrencyInput,
  validateUniqueNoteMapping,
} from '../../../../core/utils/financial-rules';
import { AppButtonComponent } from '../../../../shared/components/app-button/app-button.component';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DetailDrawerComponent } from '../../../../shared/components/detail-drawer/detail-drawer.component';
import { FormFieldComponent } from '../../../../shared/components/form-field/form-field.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { ValidationMessageComponent } from '../../../../shared/components/validation-message/validation-message.component';
import { BdCurrencyPipe } from '../../../../shared/pipes/bd-currency.pipe';
import { AmountSign, GeneralBreakdownRow } from '../../../balance-sheet/balance-sheet.models';
import {
  calculateGeneralBreakdownTotals,
  validateCalculationRows,
} from '../../../balance-sheet/balance-sheet.rules';
import { StatementAccountRow, StatementBreakdownSavePayload } from '../statement-line.models';

@Component({
  selector: 'er-statement-breakdown-modal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    AppButtonComponent,
    BdCurrencyPipe,
    ConfirmDialogComponent,
    DetailDrawerComponent,
    FormFieldComponent,
    StatusBadgeComponent,
    ValidationMessageComponent,
  ],
  templateUrl: './statement-breakdown-modal.component.html',
  styleUrl: './statement-breakdown-modal.component.scss',
})
export class StatementBreakdownModalComponent implements OnChanges {
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  @Input() open = false;
  @Input() groupId: string | null = null;
  @Input() row: StatementAccountRow | null = null;
  @Input() allNoteAssignments: readonly NoteAssignment[] = [];
  @Input() currentPeriodLabel = '30 JUN 2026';
  @Input() priorPeriodLabel = '01 JUL 2025';

  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<StatementBreakdownSavePayload>();
  @Output() unlinked = new EventEmitter<{ groupId: string; rowId: string }>();

  protected readonly metaForm = this.fb.nonNullable.group({
    noteNumber: [''],
    noteName: [''],
    noteDescription: [''],
  });

  protected readonly descriptionExpanded = signal<boolean>(false);
  protected readonly calculationEnabled = signal<boolean>(false);
  protected readonly generalRows = signal<GeneralBreakdownRow[]>([]);

  protected readonly isDirty = signal<boolean>(false);
  protected readonly submitAttempted = signal<boolean>(false);
  protected readonly noteNumberError = signal<string | null>(null);
  protected readonly noteNameError = signal<string | null>(null);
  protected readonly generalRowError = signal<string | null>(null);

  protected readonly discardDialogOpen = signal<boolean>(false);
  protected readonly unlinkDialogOpen = signal<boolean>(false);

  protected readonly generalTotals = computed(() =>
    calculateGeneralBreakdownTotals(this.generalRows()),
  );

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['open'] || changes['row']) && this.open && this.row) {
      this.metaForm.reset({
        noteNumber: this.row.noteNumber,
        noteName: this.row.noteName || this.row.label,
        noteDescription: this.row.noteDescription,
      });
      this.descriptionExpanded.set(this.row.noteDescription.trim().length > 0);
      this.calculationEnabled.set(this.row.calculationEnabled);
      this.generalRows.set(this.row.generalRows.map((g) => ({ ...g })));

      this.isDirty.set(false);
      this.submitAttempted.set(false);
      this.noteNumberError.set(null);
      this.noteNameError.set(null);
      this.generalRowError.set(null);
      this.discardDialogOpen.set(false);
      this.unlinkDialogOpen.set(false);
    }
  }

  get hasNestedDialog(): boolean {
    return this.discardDialogOpen() || this.unlinkDialogOpen();
  }

  get canUnlinkNote(): boolean {
    return !!this.row?.noteNumber.trim();
  }

  onMetaInput(): void {
    this.isDirty.set(true);
    this.validateNoteNumberLive();
    if (this.submitAttempted()) {
      this.validateNoteName();
    }
  }

  private validateNoteNumberLive(): boolean {
    const raw = this.metaForm.controls.noteNumber.value.trim();
    if (!raw) {
      this.noteNumberError.set(
        this.submitAttempted() ? 'Note number is required to save this note.' : null,
      );
      return false;
    }
    if (!this.row) {
      return true;
    }
    const check = validateUniqueNoteMapping(raw, this.row.id, this.allNoteAssignments);
    if (check.isDuplicate && check.message) {
      this.noteNumberError.set(check.message);
      return false;
    }
    this.noteNumberError.set(null);
    return true;
  }

  private validateNoteName(): boolean {
    const trimmed = this.metaForm.controls.noteName.value.trim();
    if (!trimmed) {
      this.noteNameError.set('Note name is required.');
      return false;
    }
    this.noteNameError.set(null);
    return true;
  }

  toggleCalculation(enabled: boolean): void {
    this.calculationEnabled.set(enabled);
    if (enabled && this.generalRows().length === 0) {
      this.addGeneralRow();
    }
    this.generalRowError.set(null);
    this.isDirty.set(true);
  }

  addGeneralRow(): void {
    const defaultSign: AmountSign = this.row?.defaultSign ?? '+';
    const newRow: GeneralBreakdownRow = {
      id: `sgb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      particulars: '',
      currentSign: defaultSign,
      currentMagnitude: 0,
      priorSign: defaultSign,
      priorMagnitude: 0,
    };
    this.generalRows.update((list) => [...list, newRow]);
    this.generalRowError.set(null);
    this.isDirty.set(true);
  }

  removeGeneralRow(rowId: string): void {
    this.generalRows.update((list) => list.filter((r) => r.id !== rowId));
    this.isDirty.set(true);
  }

  updateGeneralParticulars(rowId: string, value: string): void {
    this.generalRows.update((list) =>
      list.map((r) => (r.id === rowId ? { ...r, particulars: value } : r)),
    );
    this.generalRowError.set(null);
    this.isDirty.set(true);
  }

  toggleGeneralSign(rowId: string, period: 'current' | 'prior'): void {
    this.generalRows.update((list) =>
      list.map((r) => {
        if (r.id !== rowId) {
          return r;
        }
        if (period === 'current') {
          const nextSign: AmountSign = r.currentSign === '+' ? '-' : '+';
          return { ...r, currentSign: nextSign };
        }
        const nextSign: AmountSign = r.priorSign === '+' ? '-' : '+';
        return { ...r, priorSign: nextSign };
      }),
    );
    this.isDirty.set(true);
  }

  updateGeneralAmount(
    rowId: string,
    period: 'current' | 'prior',
    inputOrRaw: HTMLInputElement | string,
  ): void {
    const inputEl = typeof inputOrRaw === 'string' ? null : inputOrRaw;
    const rawValue = typeof inputOrRaw === 'string' ? inputOrRaw : inputOrRaw.value;
    const existingRow = this.generalRows().find((r) => r.id === rowId);
    const prevMagnitude = existingRow
      ? period === 'current'
        ? existingRow.currentMagnitude
        : existingRow.priorMagnitude
      : 0;
    const parsed = parseCurrencyInput(rawValue);
    if (parsed === null) {
      if (inputEl) {
        inputEl.value = formatBdCurrency(prevMagnitude);
      }
      this.toast.show(
        'Invalid numeric amount',
        'warning',
        'Enter a valid number (commas and parentheses are supported).',
      );
      return;
    }
    const magnitude = Math.abs(parsed);
    const explicitNeg = parsed < 0;

    this.generalRows.update((list) =>
      list.map((r) => {
        if (r.id !== rowId) {
          return r;
        }
        if (period === 'current') {
          return {
            ...r,
            currentMagnitude: magnitude,
            currentSign: explicitNeg ? '-' : r.currentSign,
          };
        }
        return {
          ...r,
          priorMagnitude: magnitude,
          priorSign: explicitNeg ? '-' : r.priorSign,
        };
      }),
    );
    this.isDirty.set(true);
  }

  save(stayOpen: boolean): void {
    if (!this.groupId || !this.row) {
      return;
    }

    this.submitAttempted.set(true);
    const noteOk = this.validateNoteNumberLive();
    const nameOk = this.validateNoteName();
    const calcErr = validateCalculationRows(this.calculationEnabled(), this.generalRows());
    this.generalRowError.set(calcErr);
    const rowsOk = !calcErr;

    if (!noteOk || !nameOk || !rowsOk) {
      return;
    }

    const totals = this.generalTotals();
    this.isDirty.set(false);
    this.saved.emit({
      groupId: this.groupId,
      rowId: this.row.id,
      noteNumber: this.metaForm.controls.noteNumber.value.trim(),
      noteName: this.metaForm.controls.noteName.value.trim(),
      noteDescription: this.metaForm.controls.noteDescription.value,
      calculationEnabled: this.calculationEnabled(),
      generalRows: this.generalRows(),
      computedCurrentAmount: this.calculationEnabled() && this.generalRows().length > 0 ? totals.current : null,
      computedPriorAmount: this.calculationEnabled() && this.generalRows().length > 0 ? totals.prior : null,
      stayOpen,
    });
  }

  requestClose(): void {
    if (this.isDirty()) {
      this.discardDialogOpen.set(true);
      return;
    }
    this.closed.emit();
  }

  confirmDiscard(): void {
    this.discardDialogOpen.set(false);
    this.isDirty.set(false);
    this.closed.emit();
  }

  confirmUnlink(): void {
    if (!this.groupId || !this.row) {
      return;
    }
    this.unlinkDialogOpen.set(false);
    this.isDirty.set(false);
    this.unlinked.emit({ groupId: this.groupId, rowId: this.row.id });
  }
}
