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
import { ToastService } from '../../../core/state/toast.service';
import {
  formatBdCurrency,
  NoteAssignment,
  parseCurrencyInput,
  validateUniqueNoteMapping,
} from '../../../core/utils/financial-rules';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DetailDrawerComponent } from '../../../shared/components/detail-drawer/detail-drawer.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ValidationMessageComponent } from '../../../shared/components/validation-message/validation-message.component';
import { BdCurrencyPipe } from '../../../shared/pipes/bd-currency.pipe';
import { BS_BANK_CATALOG, PPE_PROPERTY_TYPES } from '../balance-sheet.mock-data';
import {
  AmountSign,
  BalanceSheetAccountRow,
  BalanceSheetGroup,
  BalanceSheetGroupId,
  BankLoanBreakdownRow,
  GeneralBreakdownRow,
  NotesBreakdownSavePayload,
  PpeBreakdownRow,
  PpeComputedRow,
  ShareCapitalAuthorizedInfo,
  ShareholderBreakdownRow,
} from '../balance-sheet.models';
import {
  calculateBankLoanTotals,
  calculateGeneralBreakdownTotals,
  calculatePpeScheduleTotals,
  calculateShareCapitalTotals,
  checkDuplicateBalanceSheetNote,
  computePpeRow,
  PpeRowValidationErrors,
  ShareholderRowValidationErrors,
  validateBankLoanRows,
  validateCalculationRows,
  validatePpeRows,
  validateShareholderRows,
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
  private readonly toast = inject(ToastService);

  @Input() open = false;
  @Input() groupId: BalanceSheetGroupId | null = null;
  @Input() row: BalanceSheetAccountRow | null = null;
  @Input() allGroups: readonly BalanceSheetGroup[] = [];
  @Input() externalNoteAssignments: readonly NoteAssignment[] = [];
  @Input() currentPeriodLabel = '30 JUN 2026';
  @Input() priorPeriodLabel = '01 JUL 2025';

  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<NotesBreakdownSavePayload>();
  @Output() unlinked = new EventEmitter<{ groupId: BalanceSheetGroupId; rowId: string }>();

  protected readonly propertyTypes = PPE_PROPERTY_TYPES;
  protected readonly bankCatalog = BS_BANK_CATALOG;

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
  protected readonly bankLoanRows = signal<BankLoanBreakdownRow[]>([]);
  protected readonly shareCapitalAuthorized = signal<ShareCapitalAuthorizedInfo>({
    currentShares: 0,
    currentValue: 0,
    priorShares: 0,
    priorValue: 0,
  });
  protected readonly shareholderRows = signal<ShareholderBreakdownRow[]>([]);

  protected readonly isDirty = signal<boolean>(false);
  protected readonly submitAttempted = signal<boolean>(false);
  protected readonly noteNumberError = signal<string | null>(null);
  protected readonly noteNameError = signal<string | null>(null);
  protected readonly generalRowError = signal<string | null>(null);
  protected readonly ppeErrors = signal<Readonly<Record<string, PpeRowValidationErrors>>>({});
  protected readonly bankLoanError = signal<string | null>(null);
  protected readonly shareholderErrors = signal<
    Readonly<Record<string, ShareholderRowValidationErrors>>
  >({});

  protected readonly discardDialogOpen = signal<boolean>(false);
  protected readonly unlinkDialogOpen = signal<boolean>(false);

  protected readonly generalTotals = computed(() =>
    calculateGeneralBreakdownTotals(this.generalRows()),
  );

  protected readonly bankLoanTotals = computed(() =>
    calculateBankLoanTotals(this.bankLoanRows()),
  );

  protected readonly shareCapitalTotals = computed(() =>
    calculateShareCapitalTotals(this.shareholderRows()),
  );

  protected readonly ppeComputedMap = computed<Readonly<Record<string, PpeComputedRow>>>(() => {
    const map: Record<string, PpeComputedRow> = {};
    for (const item of this.ppeRows()) {
      map[item.id] = computePpeRow(item);
    }
    return map;
  });

  protected readonly ppeTotals = computed(() => calculatePpeScheduleTotals(this.ppeRows()));

  protected effectiveCurrentTotal(): number {
    if (this.isPpeMode) {
      return this.ppeTotals().closingWdv;
    }
    if (this.isBankOrLoanMode) {
      return this.bankLoanRows().length > 0
        ? this.bankLoanTotals().current
        : (this.row?.currentAmount ?? 0);
    }
    if (this.isSharesMode) {
      return this.shareholderRows().length > 0
        ? this.shareCapitalTotals().currentValue
        : (this.row?.currentAmount ?? 0);
    }
    return this.calculationEnabled()
      ? this.generalTotals().current
      : (this.row?.currentAmount ?? 0);
  }

  protected effectivePriorTotal(): number {
    if (this.isPpeMode) {
      return this.ppeTotals().openingWdv;
    }
    if (this.isBankOrLoanMode) {
      return this.bankLoanRows().length > 0
        ? this.bankLoanTotals().prior
        : (this.row?.priorAmount ?? 0);
    }
    if (this.isSharesMode) {
      return this.shareholderRows().length > 0
        ? this.shareCapitalTotals().priorValue
        : (this.row?.priorAmount ?? 0);
    }
    return this.calculationEnabled()
      ? this.generalTotals().prior
      : (this.row?.priorAmount ?? 0);
  }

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
      this.bankLoanRows.set((this.row.bankLoanRows ?? []).map((b) => ({ ...b })));
      this.shareCapitalAuthorized.set(
        this.row.shareCapitalAuthorized
          ? { ...this.row.shareCapitalAuthorized }
          : { currentShares: 0, currentValue: 0, priorShares: 0, priorValue: 0 },
      );
      this.shareholderRows.set((this.row.shareholderRows ?? []).map((s) => ({ ...s })));

      this.isDirty.set(false);
      this.submitAttempted.set(false);
      this.noteNumberError.set(null);
      this.noteNameError.set(null);
      this.generalRowError.set(null);
      this.ppeErrors.set({});
      this.bankLoanError.set(null);
      this.shareholderErrors.set({});
      this.discardDialogOpen.set(false);
      this.unlinkDialogOpen.set(false);
    }
  }

  get isPpeMode(): boolean {
    return this.row?.breakdownKind === 'ppe';
  }

  get isBankOrLoanMode(): boolean {
    return this.row?.breakdownKind === 'bank' || this.row?.breakdownKind === 'loan';
  }

  get isSharesMode(): boolean {
    return this.row?.breakdownKind === 'shares';
  }

  get modalSize(): 'md' | 'lg' | 'xl' | 'xxl' {
    return this.isPpeMode || this.isSharesMode ? 'xxl' : this.isBankOrLoanMode ? 'xl' : 'lg';
  }

  get drawerContentWidthHint(): number {
    if (this.isPpeMode) {
      return 1280;
    }
    if (this.isSharesMode) {
      return 1004;
    }
    if (this.isBankOrLoanMode) {
      return 864;
    }
    return 680;
  }

  get drawerResizeKey(): string {
    return `bs-breakdown-${this.row?.breakdownKind ?? 'general'}`;
  }

  get modalTitle(): string {
    if (this.isPpeMode) {
      return 'Property, Plant & Equipment';
    }
    return 'Add Notes and breakdowns';
  }

  get modalSubtitle(): string {
    if (!this.row) {
      return '';
    }
    const groupTitle = this.allGroups.find((g) => g.id === this.groupId)?.title;
    return groupTitle ? `${groupTitle} > ${this.row.label}` : this.row.label;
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
    const check =
      this.externalNoteAssignments.length > 0
        ? validateUniqueNoteMapping(raw, this.row.id, this.externalNoteAssignments)
        : checkDuplicateBalanceSheetNote(raw, this.row.id, this.allGroups);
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
    if (
      enabled &&
      !this.isPpeMode &&
      !this.isBankOrLoanMode &&
      !this.isSharesMode &&
      this.generalRows().length === 0
    ) {
      this.addGeneralRow();
    }
    this.generalRowError.set(null);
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
    inputOrRaw: HTMLInputElement | string,
  ): void {
    const inputEl = typeof inputOrRaw === 'string' ? null : inputOrRaw;
    const rawValue = typeof inputOrRaw === 'string' ? inputOrRaw : inputOrRaw.value;
    const trimmed = rawValue.trim();
    if (field === 'depreciationRate') {
      const numeric = trimmed === '' ? Number.NaN : Number(trimmed);
      this.updatePpeField(rowId, 'depreciationRate', numeric);
      return;
    }
    const existingRow = this.ppeRows().find((r) => r.id === rowId);
    const prevValue = existingRow ? existingRow[field] : 0;
    const parsed = parseCurrencyInput(rawValue);
    if (parsed === null || parsed < 0) {
      if (inputEl) {
        inputEl.value = formatBdCurrency(prevValue);
      }
      this.toast.show(
        'Invalid numeric amount',
        'warning',
        'Enter a non-negative numeric amount (0 or greater).',
      );
      return;
    }
    this.updatePpeField(rowId, field, parsed);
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

  // --- Bank & Long-Term Loan Row Handlers ---

  addBankLoanRow(): void {
    const newRow: BankLoanBreakdownRow = {
      id: `bl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      bankName: '',
      customBankName: '',
      branchName: '',
      accountNumber: '',
      currentSign: '+',
      currentMagnitude: 0,
      priorSign: '+',
      priorMagnitude: 0,
    };
    this.bankLoanRows.update((list) => [...list, newRow]);
    this.bankLoanError.set(null);
    this.isDirty.set(true);
  }

  removeBankLoanRow(rowId: string): void {
    this.bankLoanRows.update((list) => list.filter((r) => r.id !== rowId));
    this.bankLoanError.set(null);
    this.isDirty.set(true);
  }

  updateBankLoanField<K extends keyof BankLoanBreakdownRow>(
    rowId: string,
    field: K,
    value: BankLoanBreakdownRow[K],
  ): void {
    this.bankLoanRows.update((list) =>
      list.map((r) => {
        if (r.id !== rowId) {
          return r;
        }
        const next = { ...r, [field]: value };
        if (field === 'bankName' && value !== 'Other') {
          next.customBankName = '';
        }
        return next;
      }),
    );
    this.bankLoanError.set(null);
    this.isDirty.set(true);
  }

  toggleBankLoanSign(rowId: string, period: 'current' | 'prior'): void {
    this.bankLoanRows.update((list) =>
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

  updateBankLoanAmount(
    rowId: string,
    period: 'current' | 'prior',
    inputOrRaw: HTMLInputElement | string,
  ): void {
    const inputEl = typeof inputOrRaw === 'string' ? null : inputOrRaw;
    const rawValue = typeof inputOrRaw === 'string' ? inputOrRaw : inputOrRaw.value;
    const existingRow = this.bankLoanRows().find((r) => r.id === rowId);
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

    this.bankLoanRows.update((list) =>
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

  // --- Share Capital Handlers ---

  updateAuthorizedCapital(
    field: keyof ShareCapitalAuthorizedInfo,
    inputOrRaw: HTMLInputElement | string,
  ): void {
    const inputEl = typeof inputOrRaw === 'string' ? null : inputOrRaw;
    const rawValue = typeof inputOrRaw === 'string' ? inputOrRaw : inputOrRaw.value;
    const prevVal = this.shareCapitalAuthorized()[field];
    const parsed = parseCurrencyInput(rawValue);
    if (parsed === null || parsed < 0) {
      if (inputEl) {
        inputEl.value = formatBdCurrency(prevVal);
      }
      this.toast.show(
        'Invalid numeric amount',
        'warning',
        'Enter a non-negative numeric amount (0 or greater).',
      );
      return;
    }
    this.shareCapitalAuthorized.update((info) => ({
      ...info,
      [field]: parsed,
    }));
    this.isDirty.set(true);
  }

  addShareholderRow(): void {
    const newRow: ShareholderBreakdownRow = {
      id: `sh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      havingTin: false,
      tin: '',
      name: '',
      currentShares: 0,
      currentValue: 0,
      priorShares: 0,
      priorValue: 0,
    };
    this.shareholderRows.update((list) => [...list, newRow]);
    this.isDirty.set(true);
  }

  removeShareholderRow(rowId: string): void {
    this.shareholderRows.update((list) => list.filter((r) => r.id !== rowId));
    this.shareholderErrors.set(validateShareholderRows(this.shareholderRows()));
    this.isDirty.set(true);
  }

  updateShareholderHavingTin(rowId: string, havingTin: boolean): void {
    this.shareholderRows.update((list) =>
      list.map((r) =>
        r.id === rowId
          ? {
              ...r,
              havingTin,
              tin: havingTin ? r.tin : '',
            }
          : r,
      ),
    );
    this.isDirty.set(true);
    if (this.submitAttempted()) {
      this.shareholderErrors.set(validateShareholderRows(this.shareholderRows()));
    }
  }

  updateShareholderTextField(rowId: string, field: 'tin' | 'name', value: string): void {
    this.shareholderRows.update((list) =>
      list.map((r) => (r.id === rowId ? { ...r, [field]: value } : r)),
    );
    this.isDirty.set(true);
    if (this.submitAttempted() || field === 'tin') {
      this.shareholderErrors.set(validateShareholderRows(this.shareholderRows()));
    }
  }

  updateShareholderNumericField(
    rowId: string,
    field: 'currentShares' | 'currentValue' | 'priorShares' | 'priorValue',
    inputOrRaw: HTMLInputElement | string,
  ): void {
    const inputEl = typeof inputOrRaw === 'string' ? null : inputOrRaw;
    const rawValue = typeof inputOrRaw === 'string' ? inputOrRaw : inputOrRaw.value;
    const existingRow = this.shareholderRows().find((r) => r.id === rowId);
    const prevVal = existingRow ? existingRow[field] : 0;
    const parsed = parseCurrencyInput(rawValue);
    if (parsed === null || parsed < 0) {
      if (inputEl) {
        inputEl.value = formatBdCurrency(prevVal);
      }
      this.toast.show(
        'Invalid numeric amount',
        'warning',
        'Enter a non-negative numeric amount (0 or greater).',
      );
      return;
    }
    this.shareholderRows.update((list) =>
      list.map((r) => (r.id === rowId ? { ...r, [field]: parsed } : r)),
    );
    this.isDirty.set(true);
  }

  getShareholderRowError(rowId: string): ShareholderRowValidationErrors {
    return this.shareholderErrors()[rowId] ?? {};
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
    } else if (this.isBankOrLoanMode) {
      const blErr = validateBankLoanRows(this.bankLoanRows());
      this.bankLoanError.set(blErr);
      if (blErr) {
        rowsOk = false;
      }
    } else if (this.isSharesMode) {
      const shErrs = validateShareholderRows(this.shareholderRows());
      this.shareholderErrors.set(shErrs);
      if (Object.keys(shErrs).length > 0) {
        rowsOk = false;
      }
    } else if (this.calculationEnabled()) {
      const calcErr = validateCalculationRows(true, this.generalRows());
      this.generalRowError.set(calcErr);
      if (calcErr) {
        rowsOk = false;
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
      : this.isBankOrLoanMode
        ? this.bankLoanTotals()
        : this.isSharesMode
          ? {
              current: this.shareCapitalTotals().currentValue,
              prior: this.shareCapitalTotals().priorValue,
            }
          : this.generalTotals();

    const effectiveCalcEnabled = this.isPpeMode
      ? true
      : this.isBankOrLoanMode
        ? this.bankLoanRows().length > 0
        : this.isSharesMode
          ? this.shareholderRows().length > 0
          : this.calculationEnabled();

    this.isDirty.set(false);
    this.saved.emit({
      groupId: this.groupId,
      rowId: this.row.id,
      noteNumber: this.metaForm.controls.noteNumber.value.trim(),
      noteName: this.metaForm.controls.noteName.value.trim(),
      noteDescription: this.metaForm.controls.noteDescription.value,
      calculationEnabled: effectiveCalcEnabled,
      isPartialSourceBreakdown: this.isPartialSourceBreakdown(),
      generalRows: this.generalRows(),
      ppeRows: this.ppeRows(),
      bankLoanRows: this.bankLoanRows(),
      shareCapitalAuthorized: this.shareCapitalAuthorized(),
      shareholderRows: this.shareholderRows(),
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
