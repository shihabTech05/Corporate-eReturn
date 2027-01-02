export interface KeyValueItem {
  readonly id?: string;
  readonly label: string;
  readonly value: string;
  readonly maskedValue?: string;
  readonly copyable?: boolean;
  readonly tabular?: boolean;
}

export function resolveKeyValueDisplay(
  item: KeyValueItem,
  revealed: boolean,
): string {
  if (item.maskedValue && !revealed) {
    return item.maskedValue;
  }
  return item.value;
}

export function resolveKeyValueGridClass(columns: 1 | 2 | 3): string {
  switch (columns) {
    case 1:
      return 'er-kv-grid--1';
    case 3:
      return 'er-kv-grid--3';
    default:
      return 'er-kv-grid--2';
  }
}
