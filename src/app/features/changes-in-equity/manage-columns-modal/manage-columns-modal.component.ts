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
import { ValidationMessageComponent } from '../../../shared/components/validation-message/validation-message.component';
import { EQUITY_COLUMN_CATALOG } from '../changes-in-equity.mock-data';
import { EquityColumn, EquityMovementRow, ManageColumnOption } from '../changes-in-equity.models';
import {
  buildManageColumnOptions,
  findPopulatedRemovedColumns,
} from '../changes-in-equity.rules';

@Component({
  selector: 'er-manage-columns-modal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppButtonComponent,
    ConfirmDialogComponent,
    DetailDrawerComponent,
    ValidationMessageComponent,
  ],
  templateUrl: './manage-columns-modal.component.html',
  styleUrl: './manage-columns-modal.component.scss',
})
export class ManageColumnsModalComponent implements OnChanges {
  @Input() open = false;
  @Input() activeColumns: readonly EquityColumn[] = [];
  @Input() rows: readonly EquityMovementRow[] = [];
  @Input() priorYearValues: Readonly<Record<string, number>> = {};

  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<readonly ManageColumnOption[]>();

  protected readonly searchQuery = signal<string>('');
  protected readonly customExpanded = signal<boolean>(false);
  protected readonly customName = signal<string>('');
  protected readonly customError = signal<string | null>(null);
  protected readonly expandedInfoId = signal<string | null>(null);

  protected readonly options = signal<ManageColumnOption[]>([]);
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
    if ((changes['open'] || changes['activeColumns']) && this.open) {
      this.options.set(
        buildManageColumnOptions(
          this.activeColumns,
          EQUITY_COLUMN_CATALOG,
          this.rows,
          this.priorYearValues,
        ),
      );
      this.searchQuery.set('');
      this.customExpanded.set(false);
      this.customName.set('');
      this.customError.set(null);
      this.expandedInfoId.set(null);
      this.isDirty.set(false);
      this.discardDialogOpen.set(false);
      this.removeConfirmOpen.set(false);
    }
  }

  get hasNestedDialog(): boolean {
    return this.discardDialogOpen() || this.removeConfirmOpen();
  }

  toggleOption(colId: string): void {
    this.options.update((list) =>
      list.map((opt) =>
        opt.id === colId && !opt.locked ? { ...opt, checked: !opt.checked } : opt,
      ),
    );
    this.isDirty.set(true);
  }

  toggleInfo(colId: string, event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.expandedInfoId.update((curr) => (curr === colId ? null : colId));
  }

  createCustomColumn(): void {
    const trimmed = this.customName().trim();
    if (!trimmed) {
      this.customError.set('Enter a column heading before adding.');
      return;
    }
    const duplicate = this.options().some(
      (opt) => opt.label.trim().toLowerCase() === trimmed.toLowerCase(),
    );
    if (duplicate) {
      this.customError.set(`"${trimmed}" is already in the column list.`);
      return;
    }

    const newCol: ManageColumnOption = {
      id: `col-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: trimmed,
      description: 'Custom equity reserve column added in local UI state.',
      checked: true,
      locked: false,
      hasValues: false,
      isExistingColumn: false,
    };

    this.options.update((list) => [newCol, ...list]);
    this.customName.set('');
    this.customError.set(null);
    this.searchQuery.set('');
    this.isDirty.set(true);
  }

  requestSave(): void {
    const removedPopulated = findPopulatedRemovedColumns(this.options());
    if (removedPopulated.length > 0) {
      this.populatedRemovedNames.set(removedPopulated.map((c) => c.label).join(', '));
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
    this.isDirty.set(false);
    this.saved.emit(this.options());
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
