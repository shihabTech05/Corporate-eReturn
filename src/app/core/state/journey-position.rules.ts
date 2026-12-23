export const JOURNEY_STEPS = [
  'assessment',
  'auditor-report',
  'balance-sheet',
  'income-statement',
  'cashflow',
  'changes-in-equity',
  'notes',
  'auditor-report-view',
  'computation',
  'appendix-10',
] as const;

export type JourneyPosition = typeof JOURNEY_STEPS[number];

export const JOURNEY_LABELS: Readonly<Record<JourneyPosition, string>> = {
  assessment: 'Tax assessment',
  'auditor-report': "Auditor's report",
  'balance-sheet': 'Balance sheet',
  'income-statement': 'Income statement',
  cashflow: 'Cash flow statement',
  'changes-in-equity': 'Changes in equity',
  notes: 'Notes',
  'auditor-report-view': "Auditor's report view",
  computation: 'Income computation sheet',
  'appendix-10': 'Appendix 10 certificate',
};

export function isJourneyPosition(value: unknown): value is JourneyPosition {
  return typeof value === 'string' && (JOURNEY_STEPS as readonly string[]).includes(value);
}

export function journeyStep(position: JourneyPosition): number {
  return JOURNEY_STEPS.indexOf(position) + 1;
}

export function getJourneyPosition(
  positions: Readonly<Record<string, string>>,
  workspaceKey: string,
  fallback: string,
): JourneyPosition {
  const saved = positions[workspaceKey];
  return isJourneyPosition(saved) ? saved : isJourneyPosition(fallback) ? fallback : 'auditor-report';
}
