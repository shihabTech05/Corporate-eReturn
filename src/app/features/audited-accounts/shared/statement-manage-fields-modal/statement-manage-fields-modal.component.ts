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
import { AppButtonComponent } from '../../../../shared/components/app-button/app-button.component';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DetailDrawerComponent } from '../../../../shared/components/detail-drawer/detail-drawer.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { ValidationMessageComponent } from '../../../../shared/components/validation-message/validation-message.component';
import { AmountSign } from '../../../balance-sheet/balance-sheet.models';
import { StatementManageFieldOption } from '../statement-line.models';

@Component({
  selector: 'er-statement-manage-fields-modal',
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
  templateUrl: './statement-manage-fields-modal.component.html',
  styleUrl: './statement-manage-fields-modal.component.scss',
})
export class StatementManageFieldsModalComponent implements OnChanges {
  @Input() open = false;
  @Input() groupId: string | null = null;
  @Input() title = 'Manage Fields';
  @Input() subtitle = 'Select existing line items or create a custom field';
  @Input() initialOptions: readonly StatementManageFieldOption[] = [];
  @Input() defaultNewSign: AmountSign = '+';

  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<{
    groupId: string;
    options: readonly StatementManageFieldOption[];
  }>();

  protected readonly searchQuery = signal<string>('');
  protected readonly createExpanded = signal<boolean>(true);
  protected readonly customFieldName = signal<string>('');
  protected readonly customFieldSign = signal<AmountSign>('+');
  protected readonly customFieldError = signal<string | null>(null);
  protected readonly options = signal<StatementManageFieldOption[]>([]);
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
    if ((changes['open'] || changes['initialOptions']) && this.open) {
      this.options.set(this.initialOptions.map((o) => ({ ...o })));
      this.searchQuery.set('');
      this.createExpanded.set(true);
      this.customFieldName.set('');
      this.customFieldSign.set(this.defaultNewSign);
      this.customFieldError.set(null);
      this.isDirty.set(false);
      this.discardDialogOpen.set(false);
      this.removeConfirmOpen.set(false);
    }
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
      this.customFieldError.set('Enter a field name before creating.');
      return;
    }
    const duplicate = this.options().some(
      (opt) => opt.label.trim().toLowerCase() === trimmed.toLowerCase(),
    );
    if (duplicate) {
      this.customFieldError.set(`"${trimmed}" is already in this field list.`);
      return;
    }

    const newOption: StatementManageFieldOption = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: trimmed,
      checked: true,
      locked: false,
      noteNumber: '',
      hasValues: false,
      isExistingRow: false,
      defaultSign: this.customFieldSign(),
    };

    this.options.update((list) => [newOption, ...list]);
    this.customFieldName.set('');
    this.customFieldError.set(null);
    this.searchQuery.set('');
    this.isDirty.set(true);
  }

  requestSave(): void {
    if (!this.groupId) {
      return;
    }
    const removedPopulated = this.options().filter(
      (opt) => opt.isExistingRow && !opt.checked && opt.hasValues,
    );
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
    if (!this.groupId) {
      return;
    }
    this.isDirty.set(false);
    this.saved.emit({
      groupId: this.groupId,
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
