export interface DigitUpdateResult {
  readonly digits: string[];
  readonly value: string;
  readonly nextFocusIndex: number;
}

export function extractDigits(raw: string, length: number): string {
  return raw.replace(/\D/g, '').slice(0, length);
}

export function toDigitArray(value: string, length: number): string[] {
  const digits = extractDigits(value ?? '', length);
  return Array.from({ length }, (_, index) => digits[index] ?? '');
}

export function applyDigitInputAt(
  currentDigits: readonly string[],
  index: number,
  rawInput: string,
  length: number,
): DigitUpdateResult {
  const next = currentDigits.slice(0, length);
  while (next.length < length) next.push('');

  const enteredAll = rawInput.replace(/\D/g, '');
  if (!enteredAll) {
    next[index] = '';
    return { digits: next, value: next.join(''), nextFocusIndex: index };
  }

  const startIndex = enteredAll.length >= length ? 0 : index;
  const maxWrite = Math.min(enteredAll.length, length - startIndex);
  for (let offset = 0; offset < maxWrite; offset++) {
    next[startIndex + offset] = enteredAll[offset];
  }

  const nextFocusIndex = Math.min(length - 1, startIndex + maxWrite);
  return { digits: next, value: next.join(''), nextFocusIndex };
}

export function applyDigitBackspace(
  currentDigits: readonly string[],
  index: number,
  length: number,
): DigitUpdateResult {
  const next = currentDigits.slice(0, length);
  while (next.length < length) next.push('');

  if (next[index]) {
    next[index] = '';
    return { digits: next, value: next.join(''), nextFocusIndex: index };
  }

  if (index > 0) {
    next[index - 1] = '';
    return { digits: next, value: next.join(''), nextFocusIndex: index - 1 };
  }

  return { digits: next, value: next.join(''), nextFocusIndex: 0 };
}
