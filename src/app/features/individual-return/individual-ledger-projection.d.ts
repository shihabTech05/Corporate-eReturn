export interface IndividualLedgerProjectionRow {
  category: string; item: string; reference: string; date: string;
  declared: unknown; included: number | null; status: string; cat: string;
  index?: number; kind: 'base'|'extra'|'stale'|'manual-payment'|'payment-item'|'liability';
  bucket?: 'source'|'ait'|'return'|'refund'|'carry'|'liability'|'unverified';
  claimRef?: Record<string, unknown>; payRef?: Record<string, unknown>;
}
export function projectIndividualLedgerRows(state: Readonly<Record<string, unknown>>, assessmentYear: string): IndividualLedgerProjectionRow[];
