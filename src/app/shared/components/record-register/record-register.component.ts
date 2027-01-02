import { CommonModule } from '@angular/common';
import {
  Component,
  ContentChild,
  EventEmitter,
  Input,
  Output,
  TemplateRef,
} from '@angular/core';
import { TabNavComponent } from '../tab-nav/tab-nav.component';
import { toWorkspaceTabItems } from '../page-frame/page-frame.rules';
import { RegisterToolbarComponent } from './register-toolbar.component';
import {
  RegisterCellValue,
  RegisterColumnDef,
  RegisterFilterField,
  RegisterFilterValues,
  RegisterRowItem,
  RegisterTabOption,
  buildRegisterGridTemplate,
  formatRegisterCsv,
  triggerCsvDownload,
  truncateReferenceId,
} from './record-register.rules';

@Component({
  selector: 'er-record-register',
  standalone: true,
  imports: [CommonModule, TabNavComponent, RegisterToolbarComponent],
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
  /** Declarative filter fields rendered seamlessly inside the toolbar card. */
  @Input() filters: readonly RegisterFilterField[] = [];
  /** Applied filter values keyed by field.id. */
  @Input() filterValues: RegisterFilterValues = {};
  @Input() showFilterButton = false;
  @Input() filterButtonActive = false;
  @Input() activeFilterCountOverride: number | null = null;
  @Input() filterButtonAriaLabel = 'Toggle filters';
  @Input() filterPanelOpen: boolean | null = null;
  @Input() applyFilterLabel = 'Apply filters';
  @Input() resetFilterLabel = 'Reset';
  @Input() clearSearchAriaLabel = 'Clear search';
  @Input() isBangla = false;
  @Input() filterPanelTestId = '';
  @Input() emptyTitle = 'No matching records';
  @Input() emptyDescription = '';
  @Input() emptyIcon = 'fi-rr-inbox';
  @Input() loading = false;
  @Input() expandedRowId: string | null = null;
  /** When true, projects [register-body] directly instead of rendering structured rows. */
  @Input() customBody = false;

  @Output() tabChange = new EventEmitter<string>();
  @Output() searchChange = new EventEmitter<string>();
  @Output() filterClick = new EventEmitter<void>();
  @Output() filterPanelOpenChange = new EventEmitter<boolean>();
  @Output() filtersApply = new EventEmitter<Record<string, string>>();
  @Output() filtersReset = new EventEmitter<void>();
  @Output() exportClick = new EventEmitter<void>();
  @Output() rowAction = new EventEmitter<RegisterRowItem>();
  @Output() rowClick = new EventEmitter<RegisterRowItem>();
  @Output() cellMoreClick = new EventEmitter<{ row: RegisterRowItem; columnKey: string }>();

  @ContentChild('rowDetailTemplate') rowDetailTemplate?: TemplateRef<{ $implicit: RegisterRowItem }>;

  protected readonly skeletonItems = [1, 2, 3, 4];

  get workspaceTabs() {
    return toWorkspaceTabItems(this.tabs);
  }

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

  get hasToolbar(): boolean {
    return Boolean(
      this.title ||
        this.countLabel ||
        this.searchable ||
        this.exportable ||
        this.showFilterButton ||
        this.filters.length > 0,
    );
  }

  cellFor(row: RegisterRowItem, key: string): RegisterCellValue | undefined {
    return row.cells[key];
  }

  formatMeta(cell: RegisterCellValue | undefined): string {
    if (!cell?.meta) {
      return '';
    }
    return cell.truncateMeta ? truncateReferenceId(cell.meta) : cell.meta;
  }

  onSelectTab(tabId: string): void {
    if (tabId !== this.activeTabId) {
      this.tabChange.emit(tabId);
    }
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

  onCellMoreClick(row: RegisterRowItem, columnKey: string, event: Event): void {
    event.stopPropagation();
    if (this.cellMoreClick.observed) {
      this.cellMoreClick.emit({ row, columnKey });
    } else if (this.rowDetailTemplate || this.rowClick.observed) {
      this.rowClick.emit(row);
    }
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
