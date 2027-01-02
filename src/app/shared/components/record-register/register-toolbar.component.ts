import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';
import {
  RegisterFilterField,
  RegisterFilterValues,
  areFilterValuesDefault,
  countActiveFilters,
  createDefaultFilterValues,
  formatActiveFilterLabel,
  hasFilterChanges,
  normalizeFilterValues,
} from './record-register.rules';

let nextToolbarId = 1;

@Component({
  selector: 'er-register-toolbar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './register-toolbar.component.html',
  styleUrl: './register-toolbar.component.scss',
})
export class RegisterToolbarComponent implements OnChanges {
  @Input() title = '';
  @Input() countLabel = '';
  @Input() searchable = false;
  @Input() searchPlaceholder = 'Search records';
  @Input() searchQuery = '';
  @Input() searchAriaLabel = 'Search records';
  @Input() exportable = false;
  @Input() exportAriaLabel = 'Export CSV';

  /** Declarative filter fields rendered inside the unified expandable panel. */
  @Input() filters: readonly RegisterFilterField[] = [];
  /** Currently applied filter values keyed by field.id. */
  @Input() filterValues: RegisterFilterValues = {};
  /** Optional override to show filter toggle even when projecting custom [filter-body] content. */
  @Input() showFilterButton = false;
  /** Optional controlled active highlight when using custom projected filter content. */
  @Input() filterButtonActive = false;
  /** Optional active count override when using custom projected filter content. */
  @Input() activeFilterCountOverride: number | null = null;
  @Input() filterButtonAriaLabel = 'Toggle filters';
  @Input() filterPanelOpen: boolean | null = null;
  @Input() applyFilterLabel = 'Apply filters';
  @Input() resetFilterLabel = 'Reset';
  @Input() clearSearchAriaLabel = 'Clear search';
  @Input() isBangla = false;
  @Input() filterPanelTestId = '';

  @Output() searchChange = new EventEmitter<string>();
  @Output() filterClick = new EventEmitter<void>();
  @Output() filterPanelOpenChange = new EventEmitter<boolean>();
  @Output() filtersApply = new EventEmitter<Record<string, string>>();
  @Output() filtersReset = new EventEmitter<void>();
  @Output() exportClick = new EventEmitter<void>();

  readonly panelId = `er-reg-filter-panel-${nextToolbarId++}`;
  readonly idPrefix = `er-rtf-${nextToolbarId}`;

  private internalOpen = false;
  draftValues: Record<string, string> = {};

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['filters'] || changes['filterValues']) {
      const normalized = normalizeFilterValues(this.filters, this.filterValues);
      // Only overwrite draft values when the panel is closed or when the applied values/fields change externally
      if (!this.isPanelOpen || changes['filterValues'] || changes['filters']) {
        this.draftValues = { ...normalized };
      }
    }
  }

  get hasFilterTrigger(): boolean {
    return this.showFilterButton || this.filters.length > 0;
  }

  get hasDeclarativeFilters(): boolean {
    return this.filters.length > 0;
  }

  get isPanelOpen(): boolean {
    if (this.filterPanelOpen !== null) {
      return this.filterPanelOpen;
    }
    return this.internalOpen;
  }

  get activeFilterCount(): number {
    if (this.activeFilterCountOverride !== null) {
      return Math.max(0, Math.floor(this.activeFilterCountOverride));
    }
    return countActiveFilters(this.filters, this.filterValues);
  }

  get isFilterButtonActive(): boolean {
    return this.isPanelOpen || this.filterButtonActive || this.activeFilterCount > 0;
  }

  get hasPendingChanges(): boolean {
    if (!this.hasDeclarativeFilters) {
      return false;
    }
    return hasFilterChanges(this.filters, this.draftValues, this.filterValues);
  }

  get canReset(): boolean {
    if (!this.hasDeclarativeFilters) {
      return this.activeFilterCount > 0 || this.searchQuery.trim().length > 0;
    }
    return (
      !areFilterValuesDefault(this.filters, this.draftValues) ||
      !areFilterValuesDefault(this.filters, this.filterValues)
    );
  }

  get panelSummaryText(): string {
    if (this.hasPendingChanges) {
      return this.isBangla ? 'প্রয়োগ করতে ফিল্টার প্রয়োগ করুন ক্লিক করুন' : 'Unapplied filter changes';
    }
    return formatActiveFilterLabel(this.activeFilterCount, this.isBangla);
  }

  fieldInputId(fieldId: string): string {
    return `${this.idPrefix}-${fieldId}`;
  }

  draftValueFor(field: RegisterFilterField): string {
    return this.draftValues[field.id] ?? (field.defaultValue ?? (field.type === 'text' ? '' : 'all'));
  }

  onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.searchChange.emit(target?.value ?? '');
  }

  clearSearch(): void {
    this.searchChange.emit('');
  }

  toggleFilterPanel(): void {
    const nextOpen = !this.isPanelOpen;
    if (this.hasDeclarativeFilters) {
      if (nextOpen) {
        this.draftValues = normalizeFilterValues(this.filters, this.filterValues);
      } else {
        // Discard uncommitted edits when collapsing without applying
        this.draftValues = normalizeFilterValues(this.filters, this.filterValues);
      }
    }
    if (this.filterPanelOpen === null) {
      this.internalOpen = nextOpen;
    }
    this.filterPanelOpenChange.emit(nextOpen);
    this.filterClick.emit();
  }

  onDraftFieldChange(fieldId: string, event: Event): void {
    const target = event.target as HTMLInputElement | HTMLSelectElement | null;
    this.draftValues = {
      ...this.draftValues,
      [fieldId]: target?.value ?? '',
    };
  }

  onPanelKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.isPanelOpen) {
      event.stopPropagation();
      this.closePanelWithoutApply();
    }
  }

  closePanelWithoutApply(): void {
    if (this.hasDeclarativeFilters) {
      this.draftValues = normalizeFilterValues(this.filters, this.filterValues);
    }
    if (this.filterPanelOpen === null) {
      this.internalOpen = false;
    }
    this.filterPanelOpenChange.emit(false);
  }

  onApplyFilters(event?: Event): void {
    event?.preventDefault();
    const committed = normalizeFilterValues(this.filters, this.draftValues);
    this.filtersApply.emit(committed);
    if (this.filterPanelOpen === null) {
      this.internalOpen = false;
    }
    this.filterPanelOpenChange.emit(false);
  }

  onResetFilters(): void {
    if (this.hasDeclarativeFilters) {
      const defaults = createDefaultFilterValues(this.filters);
      this.draftValues = { ...defaults };
      this.filtersReset.emit();
      this.filtersApply.emit(defaults);
    } else {
      this.filtersReset.emit();
    }
    if (this.filterPanelOpen === null) {
      this.internalOpen = false;
    }
    this.filterPanelOpenChange.emit(false);
  }
}
