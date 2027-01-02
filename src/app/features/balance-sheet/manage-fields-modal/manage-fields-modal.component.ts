import { CommonModule } from '@angular/common';
import {
  Component,
  computed,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  signal,
  SimpleChanges,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DetailDrawerComponent } from '../../../shared/components/detail-drawer/detail-drawer.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ValidationMessageComponent } from '../../../shared/components/validation-message/validation-message.component';
import { BALANCE_SHEET_FIELD_CATALOG } from '../balance-sheet.mock-data';
import {
  BalanceSheetGroup,
  BalanceSheetGroupId,
  ManageFieldOption,
} from '../balance-sheet.models';
import {
  buildManageFieldOptions,
  findPopulatedRemovedFields,
} from '../balance-sheet.rules';

@Component({
  selector: 'er-manage-fields-modal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppButtonComponent,
    ConfirmDialogComponent,
    DetailDrawerComponent,
    StatusBadgeComponent,
    ValidationMessageComponent,
  ],
  templateUrl: './manage-fields-modal.component.html',
  styleUrl: './manage-fields-modal.component.scss',
})
export class ManageFieldsModalComponent implements OnChanges {
  @Input() open = false;
  @Input() group: BalanceSheetGroup | null = null;

  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<{
    groupId: BalanceSheetGroupId;
    options: readonly ManageFieldOption[];
  }>();

  protected readonly searchQuery = signal<string>('');
  protected readonly createExpanded = signal<boolean>(true);
  protected readonly customFieldName = signal<string>('');
  protected readonly customFieldError = signal<string | null>(null);
  protected readonly options = signal<ManageFieldOption[]>([]);
  protected readonly isDirty = signal<boolean>(false);

  protected readonly discardDialogOpen = signal<boolean>(false);
  protected readonly removeConfirmOpen = signal<boolean>(false);
  protected readonly populatedRemovedNames = signal<string>('');

  protected readonly filteredOptions = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const list = this.options();
    if (!q) {
      return list;
    }
    return list.filter((opt) => opt.label.toLowerCase().includes(q));
  });

  protected readonly selectedCount = computed(
    () => this.options().filter((opt) => opt.checked).length,
  );

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['open'] || changes['group']) && this.open && this.group) {
      const catalog = BALANCE_SHEET_FIELD_CATALOG[this.group.id] ?? [];
      this.options.set(buildManageFieldOptions(this.group, catalog));
      this.searchQuery.set('');
      this.createExpanded.set(true);
      this.customFieldName.set('');
      this.customFieldError.set(null);
      this.isDirty.set(false);
      this.discardDialogOpen.set(false);
      this.removeConfirmOpen.set(false);
    }
  }

  get modalTitle(): string {
    return this.group ? `All ${this.group.title}` : 'Manage Fields';
  }

  get hasNestedDialog(): boolean {
    return this.discardDialogOpen() || this.removeConfirmOpen();
  }

  toggleOption(optionId: string): void {
    this.options.update((list) =>
      list.map((opt) =>
        opt.id === optionId && !opt.locked ? { ...opt, checked: !opt.checked } : opt,
      ),
    );
    this.isDirty.set(true);
  }

  createCustomField(): void {
    const trimmed = this.customFieldName().trim();
    if (!trimmed) {
      this.customFieldError.set('Enter an account head name before creating.');
      return;
    }
    const duplicate = this.options().some(
      (opt) => opt.label.trim().toLowerCase() === trimmed.toLowerCase(),
    );
    if (duplicate) {
      this.customFieldError.set(`"${trimmed}" is already in this field list.`);
      return;
    }

    const newOption: ManageFieldOption = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: trimmed,
      checked: true,
      locked: false,
      noteNumber: '',
      hasValues: false,
      isExistingRow: false,
      breakdownKind: 'general',
    };

    this.options.update((list) => [newOption, ...list]);
    this.customFieldName.set('');
    this.customFieldError.set(null);
    this.searchQuery.set('');
    this.isDirty.set(true);
  }

  requestSave(): void {
    if (!this.group) {
      return;
    }
    const removedPopulated = findPopulatedRemovedFields(this.options());
    if (removedPopulated.length > 0) {
      this.populatedRemovedNames.set(removedPopulated.map((o) => o.label).join(', '));
      this.removeConfirmOpen.set(true);
      return;
    }
    this.commitSave();
  }

  confirmRemovePopulated(): void {
    this.removeConfirmOpen.set(false);
    this.commitSave();
  }

  private commitSave(): void {
    if (!this.group) {
      return;
    }
    this.isDirty.set(false);
    this.saved.emit({
      groupId: this.group.id,
      options: this.options(),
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
}
