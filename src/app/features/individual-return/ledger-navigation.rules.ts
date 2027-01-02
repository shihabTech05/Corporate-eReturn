import type { SidebarNavItem } from '../../core/models/ui.models';
import type { DraftLedgerOption, UnifiedLedgerRow } from './payment-transaction-history.rules';

export const LEDGER_SECTIONS = [
  { id: 'status', label: 'Tax Payment Status', bn: 'কর পরিশোধের অবস্থা', icon: 'bi-check2-circle' },
  { id: 'source-tax', label: 'Claim Source Tax', bn: 'উৎসে কর দাবি', icon: 'bi-file-earmark-text' },
  { id: 'advance-tax', label: 'Claim AIT', bn: 'অগ্রিম কর দাবি', icon: 'bi-cash-coin' },
  { id: 'return-payment', label: 'Tax Paid With Return', bn: 'রিটার্নের সঙ্গে পরিশোধিত কর', icon: 'bi-receipt' },
  { id: 'environmental-surcharge', label: 'Environmental Surcharge', bn: 'পরিবেশ সারচার্জ', icon: 'bi-tree' },
  { id: 'refund-adjustment', label: 'Adjustment of Tax Refund', bn: 'কর ফেরত সমন্বয়', icon: 'bi-arrow-counterclockwise' },
  { id: 'carry-forward', label: 'Carry-forward Tax u/s 163', bn: 'ধারা ১৬৩-এর বহনকৃত কর', icon: 'bi-arrow-right-circle' },
] as const;
export type LedgerSection = typeof LEDGER_SECTIONS[number]['id'] | 'history';

export const SOURCE_TAX_CATEGORIES = [
  { id: 'salary-ibas', label: 'Salary (iBAS++)', bn: 'বেতন (iBAS++)' },
  { id: 'salary-other', label: 'Salary (Others) — Section 86', bn: 'বেতন (অন্যান্য) — ধারা ৮৬' },
  { id: 'bank', label: 'Bank/FI Interest/Profit', bn: 'ব্যাংক/আর্থিক প্রতিষ্ঠানের সুদ/মুনাফা' },
  { id: 'dividend', label: 'Dividend — Section 117', bn: 'লভ্যাংশ — ধারা ১১৭' },
  { id: 'service', label: 'Service Payment — Section 90', bn: 'সেবা বাবদ পরিশোধ — ধারা ৯০' },
  { id: 'savings', label: 'Sanchayapatra', bn: 'সঞ্চয়পত্র' },
  { id: 'import', label: 'Import — Section 120', bn: 'আমদানি — ধারা ১২০' },
  { id: 'vehicle', label: 'Commercial Vehicle', bn: 'বাণিজ্যিক যানবাহন' },
  { id: 'other', label: 'Other TDS', bn: 'অন্যান্য উৎসে কর' },
] as const;
export const ADVANCE_TAX_CATEGORIES = [
  { id: 'car', label: 'AIT on Car', bn: 'গাড়ির অগ্রিম কর' },
  { id: 'section154', label: 'AIT under Section 154', bn: 'ধারা ১৫৪-এর অগ্রিম কর' },
  { id: 'import-ait', label: 'AIT Import (120)', bn: 'আমদানির অগ্রিম কর (১২০)' },
  { id: 'unallocated', label: 'Advance income tax (total)', bn: 'অগ্রিম আয়কর (মোট)' },
] as const;

export function buildLedgerNavChildren(): readonly SidebarNavItem[] {
  return [
    ...LEDGER_SECTIONS.map(s => ({ id: 'ledger-' + s.id, label: s.label, icon: s.icon, route: '/ledger/' + s.id })),
    { id: 'payment-transaction-history', label: 'Payment & Transaction History', icon: 'bi-receipt', route: '/payment-transaction-history' },
  ];
}
export function resolveLedgerSection(value: string | null): LedgerSection {
  return LEDGER_SECTIONS.find(s => s.id === value)?.id ?? 'status';
}
export function ledgerSectionLabel(section: LedgerSection, bangla: boolean): string {
  if (section === 'history') return bangla ? 'পেমেন্ট ও লেনদেন ইতিহাস' : 'Payment & Transaction History';
  const s = LEDGER_SECTIONS.find(x => x.id === section)!;
  return bangla ? s.bn : s.label;
}
export function ledgerSourceCategory(row: UnifiedLedgerRow): string {
  const item = row.item.toLowerCase();
  const label = [item, row.details['Original source type'], row.details['Type'], row.details['Sub Type'], row.details['Business Category'], row.details['Purpose'], row.details['Section']].join(' ').toLowerCase();
  // A category is presentation only. Never recalculate or include credit based on a label.
  if (row.sourceHead === 'employment' || /employment|salary/.test(item)) return /ibas/.test(label) && !/not through|without/.test(label) ? 'salary-ibas' : 'salary-other';
  if (/bank\/fi|bank interest|interest\/profit \(bank\/fi\)/.test(label)) return 'bank';
  if (/sanchayapatra|savings? certificate|saving certificate/.test(label)) return 'savings';
  if (/dividend/.test(label)) return 'dividend';
  if (/service payment|source tax — service|fees for technical services|meeting fee|honorarium|profession \/ consultancy|section[- ]?90\b|u\/s[ .-]*90\b/.test(label)) return 'service';
  if (/import source tax|\bimport u\/s 120\b|^import\b/.test(label)) return 'import';
  if (/commercial (motor )?vehicle/.test(label)) return 'vehicle';
  return 'other';
}
export function ledgerAdvanceCategory(row: UnifiedLedgerRow): string {
  const label = row.item.toLowerCase();
  if (/ait on car|ait.*vehicle/.test(label)) return 'car';
  if (/section 154|\b154\b/.test(label)) return 'section154';
  if (/import/.test(label)) return 'import-ait';
  return 'unallocated';
}
export function matchesLedgerSection(row: UnifiedLedgerRow, section: LedgerSection, category = 'all'): boolean {
  switch (section) {
    case 'source-tax': return row.bucket === 'source' && (category === 'all' || ledgerSourceCategory(row) === category);
    case 'advance-tax': return row.bucket === 'ait' && (category === 'all' || ledgerAdvanceCategory(row) === category);
    case 'return-payment': return row.bucket === 'return';
    case 'environmental-surcharge': return (row.bucket === 'liability' || row.bucket === 'unverified') && /environmental surcharge/i.test(row.item);
    case 'refund-adjustment': return row.bucket === 'refund';
    case 'carry-forward': return row.bucket === 'carry';
    default: return true;
  }
}

/** A status/claim view shows one return context, not a sum of alternative drafts and filed returns. */
export function scopeLedgerSectionRows(
  rows: readonly UnifiedLedgerRow[], options: readonly DraftLedgerOption[], ay: string, draftKey: string,
): readonly UnifiedLedgerRow[] {
  const inYear = rows.filter(r => r.assessmentYear === ay);
  const selected = draftKey !== 'all' ? options.find(o => o.key === draftKey && o.assessmentYear === ay) : options.find(o => o.assessmentYear === ay);
  if (selected) return inYear.filter(r => r.origin === 'draft' && r.draftId === selected.draftId);
  if (draftKey !== 'all' && options.some(o => o.assessmentYear === ay)) return [];
  const filed = inYear.filter(r => r.origin === 'submitted' && !r.isSuperseded);
  if (filed.length) return filed;
  return inYear.filter(r => r.origin === 'historical');
}
export function ledgerCategoryOptions(section: LedgerSection) {
  return section === 'source-tax' ? SOURCE_TAX_CATEGORIES : section === 'advance-tax' ? ADVANCE_TAX_CATEGORIES : [];
}
