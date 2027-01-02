import { CommonModule } from '@angular/common';
import {
  Component,
  ContentChild,
  EventEmitter,
  Input,
  Output,
  TemplateRef,
} from '@angular/core';
import {
  RegisterCellValue,
  RegisterColumnDef,
  RegisterRowItem,
  RegisterTabOption,
  buildRegisterGridTemplate,
  formatRegisterCsv,
  triggerCsvDownload,
} from './record-register.rules';

@Component({
  selector: 'er-record-register',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './record-register.component.html',
  styleUrl: './record-register.component.scss',
})
export class RecordRegisterComponent {
  @Input() title = '';
  @Input() countLabel = '';
  @Input() tabs: readonly RegisterTabOption[] = [];
  @Input() tabsAriaLabel = 'Filter records';
  @Input() activeTabId = 'all';
  @Input() columns: readonly RegisterColumnDef[] = [];
  @Input() rows: readonly RegisterRowItem[] = [];
  @Input() searchable = false;
  @Input() searchPlaceholder = 'Search records';
  @Input() searchQuery = '';
  @Input() searchAriaLabel = 'Search records';
  @Input() exportable = false;
  @Input() exportFilename = 'register-export.csv';
  @Input() exportAriaLabel = 'Export CSV';
  @Input() showFilterButton = false;
  @Input() filterButtonActive = false;
  @Input() filterButtonAriaLabel = 'Toggle filters';
  @Input() emptyTitle = 'No matching records';
  @Input() emptyDescription = '';
  @Input() emptyIcon = 'bi-inbox';
  @Input() loading = false;
  @Input() expandedRowId: string | null = null;
  /** When true, projects [register-body] directly instead of rendering structured rows. */
  @Input() customBody = false;

  @Output() tabChange = new EventEmitter<string>();
  @Output() searchChange = new EventEmitter<string>();
  @Output() filterClick = new EventEmitter<void>();
  @Output() exportClick = new EventEmitter<void>();
  @Output() rowAction = new EventEmitter<RegisterRowItem>();
  @Output() rowClick = new EventEmitter<RegisterRowItem>();

  @ContentChild('rowDetailTemplate') rowDetailTemplate?: TemplateRef<{ $implicit: RegisterRowItem }>;

  protected readonly skeletonItems = [1, 2, 3, 4];

  get gridTemplate(): string {
    return buildRegisterGridTemplate(this.columns);
  }

  get primaryColumn(): RegisterColumnDef | undefined {
    return this.columns.find((c) => c.kind === 'primary') ?? this.columns[0];
  }

  get amountColumn(): RegisterColumnDef | undefined {
    return this.columns.find((c) => c.kind === 'amount');
  }

  get actionColumn(): RegisterColumnDef | undefined {
    return this.columns.find((c) => c.kind === 'action');
  }

  get mobileDetailColumns(): readonly RegisterColumnDef[] {
    const primaryKey = this.primaryColumn?.key;
    const amountKey = this.amountColumn?.key;
    const actionKey = this.actionColumn?.key;
    return this.columns.filter(
      (c) => c.key !== primaryKey && c.key !== amountKey && c.key !== actionKey,
    );
  }

  cellFor(row: RegisterRowItem, key: string): RegisterCellValue | undefined {
    return row.cells[key];
  }

  onSelectTab(tabId: string): void {
    if (tabId !== this.activeTabId) {
      this.tabChange.emit(tabId);
    }
  }

  onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.searchChange.emit(target?.value ?? '');
  }

  clearSearch(): void {
    this.searchChange.emit('');
  }

  onExport(): void {
    if (this.exportClick.observed) {
      this.exportClick.emit();
      return;
    }
    const csv = formatRegisterCsv(this.columns, this.rows);
    triggerCsvDownload(this.exportFilename, csv);
  }

  onRowAction(row: RegisterRowItem, event: Event): void {
    event.stopPropagation();
    this.rowAction.emit(row);
  }

  onRowExpandToggle(row: RegisterRowItem, event: Event): void {
    event.stopPropagation();
    this.rowClick.emit(row);
  }

  onRowClick(row: RegisterRowItem): void {
    if (this.rowClick.observed) {
      this.rowClick.emit(row);
    } else if (this.actionColumn) {
      this.rowAction.emit(row);
    } else if (this.rowDetailTemplate) {
      this.rowClick.emit(row);
    }
  }

  statusClass(tone: RegisterCellValue['tone']): string {
    switch (tone) {
      case 'success':
        return 'is-success';
      case 'info':
        return 'is-info';
      case 'warning':
        return 'is-warning';
      case 'danger':
        return 'is-danger';
      default:
        return 'is-neutral';
    }
  }
}
