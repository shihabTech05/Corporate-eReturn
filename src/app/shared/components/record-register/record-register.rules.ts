export interface RegisterTabOption {
  readonly id: string;
  readonly label: string;
  readonly count?: number;
}

export type RegisterColumnKind = 'primary' | 'meta' | 'text' | 'status' | 'amount' | 'action';

export type RegisterStatusTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export interface RegisterColumnDef {
  readonly key: string;
  readonly label: string;
  readonly kind?: RegisterColumnKind;
  readonly align?: 'start' | 'end' | 'center';
  /** CSS grid track size used on desktop (>= 900px), e.g. 'minmax(220px, 1.8fr)' or '140px'. */
  readonly width?: string;
  readonly tabular?: boolean;
  /** Hide this column on compact tablet widths (< 1120px) while keeping it visible on mobile stack. */
  readonly hideBelowLg?: boolean;
}

export interface RegisterCellValue {
  readonly title?: string;
  readonly subtitle?: string;
  readonly meta?: string;
  readonly truncateMeta?: boolean;
  /** Optional inline interactive disclosure link (e.g. "+2 more") matching the unified table pattern. */
  readonly moreLabel?: string;
  readonly moreAriaLabel?: string;
  readonly tone?: RegisterStatusTone;
  readonly qualifier?: string;
  readonly actionLabel?: string;
  readonly actionIcon?: string;
  readonly actionActive?: boolean;
  readonly actionTestId?: string;
}

export interface RegisterRowItem {
  readonly id: string;
  readonly filterKey?: string;
  readonly secondaryFilterKeys?: readonly string[];
  readonly searchText?: string;
  readonly highlighted?: boolean;
  readonly active?: boolean;
  readonly testId?: string;
  readonly cells: Readonly<Record<string, RegisterCellValue>>;
}

export interface RegisterFilterOption {
  readonly value: string;
  readonly label: string;
}

export type RegisterFilterFieldType = 'select' | 'text';

export interface RegisterFilterField {
  readonly id: string;
  readonly label: string;
  readonly type?: RegisterFilterFieldType;
  readonly options?: readonly RegisterFilterOption[];
  readonly placeholder?: string;
  readonly defaultValue?: string;
  readonly testId?: string;
}

export type RegisterFilterValues = Readonly<Record<string, string>>;

export function getFilterDefaultValue(field: RegisterFilterField): string {
  if (field.defaultValue !== undefined) {
    return field.defaultValue;
  }
  return field.type === 'text' ? '' : 'all';
}

export function createDefaultFilterValues(
  fields: readonly RegisterFilterField[],
): Record<string, string> {
  const values: Record<string, string> = {};
  for (const field of fields) {
    values[field.id] = getFilterDefaultValue(field);
  }
  return values;
}

export function normalizeFilterValues(
  fields: readonly RegisterFilterField[],
  values: RegisterFilterValues | null | undefined,
): Record<string, string> {
  const normalized = createDefaultFilterValues(fields);
  if (!values) {
    return normalized;
  }
  for (const field of fields) {
    const raw = values[field.id];
    if (typeof raw !== 'string') {
      continue;
    }
    if (field.type === 'text') {
      normalized[field.id] = raw;
      continue;
    }
    const allowed = field.options?.some((opt) => opt.value === raw) ?? true;
    normalized[field.id] = allowed ? raw : getFilterDefaultValue(field);
  }
  return normalized;
}

export function countActiveFilters(
  fields: readonly RegisterFilterField[],
  values: RegisterFilterValues | null | undefined,
): number {
  if (!values || fields.length === 0) {
    return 0;
  }
  let count = 0;
  for (const field of fields) {
    const fallback = getFilterDefaultValue(field);
    const current = values[field.id] ?? fallback;
    const trimmedCurrent = field.type === 'text' ? current.trim() : current;
    const trimmedDefault = field.type === 'text' ? fallback.trim() : fallback;
    if (trimmedCurrent !== trimmedDefault && trimmedCurrent !== '') {
      count += 1;
    }
  }
  return count;
}

export function hasFilterChanges(
  fields: readonly RegisterFilterField[],
  draft: RegisterFilterValues | null | undefined,
  applied: RegisterFilterValues | null | undefined,
): boolean {
  for (const field of fields) {
    const fallback = getFilterDefaultValue(field);
    const draftVal = draft?.[field.id] ?? fallback;
    const appliedVal = applied?.[field.id] ?? fallback;
    const left = field.type === 'text' ? draftVal.trim() : draftVal;
    const right = field.type === 'text' ? appliedVal.trim() : appliedVal;
    if (left !== right) {
      return true;
    }
  }
  return false;
}

export function areFilterValuesDefault(
  fields: readonly RegisterFilterField[],
  values: RegisterFilterValues | null | undefined,
): boolean {
  return countActiveFilters(fields, values) === 0;
}

export function formatActiveFilterLabel(count: number, isBangla = false): string {
  const safe = Math.max(0, Math.floor(count));
  if (safe === 0) {
    return '';
  }
  if (isBangla) {
    return `${safe} টি ফিল্টার সক্রিয়`;
  }
  return `${safe} ${safe === 1 ? 'filter' : 'filters'} active`;
}

export function formatMoreLabel(count: number): string {
  const safe = Math.floor(count);
  return safe > 0 ? `+${safe} more` : '';
}

export function truncateReferenceId(value: string | null | undefined, maxLength = 26): string {
  const str = String(value ?? '').trim();
  if (!str || maxLength <= 3 || str.length <= maxLength) {
    return str;
  }
  return `${str.slice(0, maxLength - 3)}...`;
}

export function normalizeRegisterQuery(raw: string | null | undefined): string {
  return String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function rowMatchesRegisterTab(row: RegisterRowItem, tabId: string): boolean {
  const normalized = (tabId ?? '').trim();
  if (!normalized || normalized === 'all') {
    return true;
  }
  if (row.filterKey === normalized) {
    return true;
  }
  return Boolean(row.secondaryFilterKeys?.includes(normalized));
}

export function rowMatchesRegisterSearch(row: RegisterRowItem, query: string): boolean {
  const needle = normalizeRegisterQuery(query);
  if (!needle) {
    return true;
  }
  if (row.searchText && normalizeRegisterQuery(row.searchText).includes(needle)) {
    return true;
  }
  for (const cell of Object.values(row.cells)) {
    const combined = [cell.title, cell.subtitle, cell.meta, cell.qualifier]
      .filter(Boolean)
      .join(' ');
    if (normalizeRegisterQuery(combined).includes(needle)) {
      return true;
    }
  }
  return false;
}

export function filterRegisterRows(
  rows: readonly RegisterRowItem[],
  activeTab: string,
  searchQuery: string,
): readonly RegisterRowItem[] {
  return rows.filter(
    (row) => rowMatchesRegisterTab(row, activeTab) && rowMatchesRegisterSearch(row, searchQuery),
  );
}

export function countRegisterRowsByTab(
  rows: readonly RegisterRowItem[],
  tabIds: readonly string[],
): Readonly<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const id of tabIds) {
    if (id === 'all') {
      counts[id] = rows.length;
    } else {
      counts[id] = rows.reduce((sum, row) => sum + (rowMatchesRegisterTab(row, id) ? 1 : 0), 0);
    }
  }
  return counts;
}

export function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function formatRegisterCsv(
  columns: readonly RegisterColumnDef[],
  rows: readonly RegisterRowItem[],
): string {
  const exportCols = columns.filter((col) => col.kind !== 'action');
  const headerLine = exportCols.map((col) => escapeCsvCell(col.label)).join(',');
  const dataLines = rows.map((row) =>
    exportCols
      .map((col) => {
        const cell = row.cells[col.key];
        if (!cell) return '';
        const parts = [cell.title, cell.subtitle, cell.meta, cell.qualifier].filter(Boolean);
        return escapeCsvCell(parts.join(' · '));
      })
      .join(','),
  );
  return [headerLine, ...dataLines].join('\n');
}

export function triggerCsvDownload(filename: string, csvContent: string): void {
  if (typeof document === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
    return;
  }
  const safeName = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = safeName;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildRegisterGridTemplate(columns: readonly RegisterColumnDef[]): string {
  return columns
    .map((col) => {
      if (col.width) return col.width;
      switch (col.kind) {
        case 'primary':
          return 'minmax(220px, 1.8fr)';
        case 'meta':
          return 'minmax(130px, 1fr)';
        case 'amount':
          return 'minmax(130px, 0.95fr)';
        case 'status':
          return 'minmax(135px, 0.95fr)';
        case 'action':
          return 'auto';
        default:
          return 'minmax(110px, 0.9fr)';
      }
    })
    .join(' ');
}
