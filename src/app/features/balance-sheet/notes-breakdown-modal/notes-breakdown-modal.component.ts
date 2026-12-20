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
import { parseCurrencyInput } from '../../../core/utils/financial-rules';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DetailDrawerComponent } from '../../../shared/components/detail-drawer/detail-drawer.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ValidationMessageComponent } from '../../../shared/components/validation-message/validation-message.component';
import { BdCurrencyPipe } from '../../../shared/pipes/bd-currency.pipe';
import { PPE_PROPERTY_TYPES } from '../balance-sheet.mock-data';
import {
  AmountSign,
  BalanceSheetAccountRow,
  BalanceSheetGroup,
  BalanceSheetGroupId,
  GeneralBreakdownRow,
  NotesBreakdownSavePayload,
  PpeBreakdownRow,
  PpeComputedRow,
} from '../balance-sheet.models';
import {
  calculateGeneralBreakdownTotals,
  calculatePpeScheduleTotals,
  checkDuplicateBalanceSheetNote,
  computePpeRow,
  PpeRowValidationErrors,
  validatePpeRows,
} from '../balance-sheet.rules';

@Component({
  selector: 'er-notes-breakdown-modal',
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
  templateUrl: './notes-breakdown-modal.component.html',
  styleUrl: './notes-breakdown-modal.component.scss',
})
export class NotesBreakdownModalComponent implements OnChanges {
  private readonly fb = inject(FormBuilder);

  @Input() open = false;
  @Input() groupId: BalanceSheetGroupId | null = null;
  @Input() row: BalanceSheetAccountRow | null = null;
  @Input() allGroups: readonly BalanceSheetGroup[] = [];
  @Input() currentPeriodLabel = '30 JUN 2026';
  @Input() priorPeriodLabel = '01 JUL 2025';

  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<NotesBreakdownSavePayload>();
  @Output() unlinked = new EventEmitter<{ groupId: BalanceSheetGroupId; rowId: string }>();

  protected readonly propertyTypes = PPE_PROPERTY_TYPES;

  protected readonly metaForm = this.fb.nonNullable.group({
    noteNumber: [''],
    noteName: [''],
    noteDescription: [''],
  });

  protected readonly descriptionExpanded = signal<boolean>(false);
  protected readonly calculationEnabled = signal<boolean>(false);
  protected readonly isPartialSourceBreakdown = signal<boolean>(false);
  protected readonly generalRows = signal<GeneralBreakdownRow[]>([]);
  protected readonly ppeRows = signal<PpeBreakdownRow[]>([]);

  protected readonly isDirty = signal<boolean>(false);
  protected readonly submitAttempted = signal<boolean>(false);
  protected readonly noteNumberError = signal<string | null>(null);
  protected readonly noteNameError = signal<string | null>(null);
  protected readonly generalRowError = signal<string | null>(null);
  protected readonly ppeErrors = signal<Readonly<Record<string, PpeRowValidationErrors>>>({});

  protected readonly discardDialogOpen = signal<boolean>(false);
  protected readonly unlinkDialogOpen = signal<boolean>(false);

  protected readonly generalTotals = computed(() =>
    calculateGeneralBreakdownTotals(this.generalRows()),
  );

  protected readonly ppeComputedMap = computed<Readonly<Record<string, PpeComputedRow>>>(() => {
    const map: Record<string, PpeComputedRow> = {};
    for (const item of this.ppeRows()) {
      map[item.id] = computePpeRow(item);
    }
    return map;
  });

  protected readonly ppeTotals = computed(() => calculatePpeScheduleTotals(this.ppeRows()));

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['open'] || changes['row']) && this.open && this.row) {
      this.metaForm.reset({
        noteNumber: this.row.noteNumber,
        noteName: this.row.noteName || this.row.label,
        noteDescription: this.row.noteDescription,
      });
      this.descriptionExpanded.set(false);
      this.calculationEnabled.set(this.row.calculationEnabled);
      this.isPartialSourceBreakdown.set(!!this.row.isPartialSourceBreakdown);
      this.generalRows.set(this.row.generalRows.map((g) => ({ ...g })));
      this.ppeRows.set(this.row.ppeRows.map((p) => ({ ...p })));

      this.isDirty.set(false);
      this.submitAttempted.set(false);
      this.noteNumberError.set(null);
      this.noteNameError.set(null);
      this.generalRowError.set(null);
      this.ppeErrors.set({});
      this.discardDialogOpen.set(false);
      this.unlinkDialogOpen.set(false);
    }
  }

  get isPpeMode(): boolean {
    return this.row?.breakdownKind === 'ppe';
  }

  get modalTitle(): string {
    return this.isPpeMode ? 'Property, Plant & Equipment' : 'Add Notes and breakdowns';
  }

  get modalSubtitle(): string {
    return this.row ? this.row.label : '';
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
    const check = checkDuplicateBalanceSheetNote(raw, this.row.id, this.allGroups);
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
    if (enabled && !this.isPpeMode && this.generalRows().length === 0) {
      this.addGeneralRow();
    }
    this.isDirty.set(true);
  }

  enableFullCalculationFromRows(): void {
    this.isPartialSourceBreakdown.set(false);
    this.calculationEnabled.set(true);
    this.isDirty.set(true);
  }

  // --- General Breakdown Row Handlers ---

  addGeneralRow(): void {
    const newRow: GeneralBreakdownRow = {
      id: `gb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      particulars: '',
      currentSign: '+',
      currentMagnitude: 0,
      priorSign: '+',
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

  moveGeneralRow(index: number, direction: -1 | 1): void {
    const list = this.generalRows();
    const target = index + direction;
    if (target < 0 || target >= list.length) {
      return;
    }
    const next = [...list];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    this.generalRows.set(next);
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

  updateGeneralAmount(rowId: string, period: 'current' | 'prior', rawValue: string): void {
    const parsed = parseCurrencyInput(rawValue);
    const magnitude = parsed === null ? 0 : Math.abs(parsed);
    const explicitNeg = parsed !== null && parsed < 0;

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

  // --- PPE Breakdown Row Handlers ---

  addPpeRow(): void {
    const newRow: PpeBreakdownRow = {
      id: `ppe-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      propertyType: this.propertyTypes[0],
      customPropertyType: '',
      description: '',
      value: 0,
      openingWdv: 0,
      addition: 0,
      accumulatedDepreciation: 0,
      disposal: 0,
      depreciationRate: 0,
    };
    this.ppeRows.update((list) => [...list, newRow]);
    this.isDirty.set(true);
  }

  removePpeRow(rowId: string): void {
    this.ppeRows.update((list) => list.filter((r) => r.id !== rowId));
    this.ppeErrors.set(validatePpeRows(this.ppeRows()));
    this.isDirty.set(true);
  }

  updatePpeField<K extends keyof PpeBreakdownRow>(
    rowId: string,
    field: K,
    value: PpeBreakdownRow[K],
  ): void {
    this.ppeRows.update((list) =>
      list.map((r) => {
        if (r.id !== rowId) {
          return r;
        }
        const updated = { ...r, [field]: value };
        if (field === 'propertyType' && value !== 'Other') {
          updated.customPropertyType = '';
        }
        return updated;
      }),
    );
    this.isDirty.set(true);
    if (field === 'depreciationRate' || field === 'propertyType' || field === 'customPropertyType') {
      this.ppeErrors.set(validatePpeRows(this.ppeRows()));
    }
  }

  updatePpeNumericField(
    rowId: string,
    field:
      | 'value'
      | 'openingWdv'
      | 'addition'
      | 'accumulatedDepreciation'
      | 'disposal'
      | 'depreciationRate',
    rawValue: string,
  ): void {
    const trimmed = rawValue.trim();
    if (field === 'depreciationRate') {
      const numeric = trimmed === '' ? Number.NaN : Number(trimmed);
      this.updatePpeField(rowId, 'depreciationRate', numeric);
      return;
    }
    const parsed = parseCurrencyInput(rawValue);
    const safeNonNeg = parsed === null ? 0 : Math.max(0, parsed);
    this.updatePpeField(rowId, field, safeNonNeg);
  }

  getPpeRowError(rowId: string): PpeRowValidationErrors {
    return this.ppeErrors()[rowId] ?? {};
  }

  getPpeComputed(rowId: string): PpeComputedRow {
    return (
      this.ppeComputedMap()[rowId] ?? {
        id: rowId,
        total: 0,
        depreciationCharged: 0,
        closingWdv: 0,
        exceedsOpeningWdv: false,
      }
    );
  }

  // --- Save / Cancel / Unlink ---

  save(stayOpen: boolean): void {
    if (!this.groupId || !this.row) {
      return;
    }

    this.submitAttempted.set(true);
    const noteOk = this.validateNoteNumberLive();
    const nameOk = this.validateNoteName();
    let rowsOk = true;

    if (this.isPpeMode) {
      const ppeErrs = validatePpeRows(this.ppeRows());
      this.ppeErrors.set(ppeErrs);
      if (Object.keys(ppeErrs).length > 0) {
        rowsOk = false;
      }
    } else if (this.calculationEnabled()) {
      const emptyRow = this.generalRows().find((r) => r.particulars.trim().length === 0);
      if (emptyRow) {
        this.generalRowError.set(
          'Enter a Particulars label for every breakdown row (or remove empty rows).',
        );
        rowsOk = false;
      } else {
        this.generalRowError.set(null);
      }
    }

    if (!noteOk || !nameOk || !rowsOk) {
      return;
    }

    const computedTotals = this.isPpeMode
      ? {
          current: this.ppeTotals().closingWdv,
          prior: this.ppeTotals().openingWdv,
        }
      : this.generalTotals();

    this.isDirty.set(false);
    this.saved.emit({
      groupId: this.groupId,
      rowId: this.row.id,
      noteNumber: this.metaForm.controls.noteNumber.value.trim(),
      noteName: this.metaForm.controls.noteName.value.trim(),
      noteDescription: this.metaForm.controls.noteDescription.value,
      calculationEnabled: this.isPpeMode ? true : this.calculationEnabled(),
      isPartialSourceBreakdown: this.isPartialSourceBreakdown(),
      generalRows: this.generalRows(),
      ppeRows: this.ppeRows(),
      computedCurrentAmount: computedTotals.current,
      computedPriorAmount: computedTotals.prior,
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
