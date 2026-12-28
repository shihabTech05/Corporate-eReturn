export type ProgressModalSize = 'md' | 'lg' | 'xl';
export type ProgressModalBackdropMode = 'scrim' | 'neutral';

export interface ProgressResolutionInput {
  readonly progressPercent: number | null;
  readonly currentStep?: number | null;
  readonly totalSteps?: number | null;
}

export function clampProgressPercent(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function resolveProgressPercent(input: ProgressResolutionInput): number {
  if (typeof input.progressPercent === 'number' && Number.isFinite(input.progressPercent)) {
    return clampProgressPercent(input.progressPercent);
  }
  const current = input.currentStep ?? 0;
  const total = input.totalSteps ?? 0;
  if (!Number.isFinite(current) || !Number.isFinite(total) || total <= 0) {
    return 0;
  }
  return clampProgressPercent((current / total) * 100);
}

export function resolveModalSizeClass(size: ProgressModalSize): string {
  switch (size) {
    case 'md':
      return 'er-pm-dialog--md';
    case 'xl':
      return 'er-pm-dialog--xl';
    default:
      return 'er-pm-dialog--lg';
  }
}

export function resolveBackdropClass(mode: ProgressModalBackdropMode): string {
  return mode === 'neutral' ? 'er-pm-backdrop--neutral' : '';
}
