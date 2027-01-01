import type { SimulatedSettlementRecord } from '../../core/state/simulated-payment.rules';

export type SimulatedDocumentKind =
  | 'return'
  | 'acknowledgement'
  | 'certificate'
  | 'challan';

export interface SimulatedDocumentDescriptor {
  readonly kind: SimulatedDocumentKind;
  readonly labelEn: string;
  readonly labelBn: string;
  readonly filename: string;
  readonly html: string;
}

export interface SimulatedDocumentSource {
  readonly assessmentYear: string;
  readonly taxpayerName: string;
  readonly taxpayerTin: string;
  readonly referenceNo: string;
  readonly submittedDateIso: string;
  readonly totalIncome: number;
  readonly taxableIncome: number;
  readonly exemptIncome: number;
  readonly totalPayable: number;
  readonly totalCredits: number;
  readonly settledAmount: number;
  readonly paymentMethod?: string;
  readonly transactionId?: string;
  readonly challanRef?: string;
  readonly isRevision?: boolean;
  readonly originalRef?: string;
  readonly revisionReason?: string;
  readonly circle?: string;
  readonly zone?: string;
}

function escapeHtml(raw: unknown): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtBdt(value: number): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  return `৳ ${safe.toLocaleString('en-IN')}`;
}

function slugPart(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'local';
}

function safeNum(raw: unknown): number {
  const n = typeof raw === 'number' ? raw : Number(String(raw ?? '').replace(/,/g, '').trim());
  return Number.isFinite(n) ? n : 0;
}

function wrapPrintableDocument(title: string, badge: string, bodyHtml: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escapeHtml(title)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 24px; line-height: 1.45; }
  .doc { max-width: 780px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 10px; padding: 24px 28px; background: #fff; }
  .head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 18px; }
  .kicker { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #475569; margin-bottom: 4px; }
  h1 { font-size: 20px; margin: 0; color: #0f172a; }
  .sim-badge { font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 999px; background: #fef3c7; color: #92400e; border: 1px solid #fcd34d; white-space: nowrap; }
  table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 13px; }
  th, td { border: 1px solid #e2e8f0; padding: 8px 10px; text-align: left; }
  th { background: #f8fafc; font-weight: 600; color: #334155; }
  td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; }
  .note { margin-top: 18px; padding: 10px 12px; border-radius: 6px; background: #f1f5f9; color: #334155; font-size: 12px; }
  @media print { body { margin: 0; } .doc { border: none; padding: 0; } }
</style>
</head>
<body>
  <div class="doc">
    <div class="head">
      <div>
        <div class="kicker">Local Prototype Preview · Not Official NBR Filing</div>
        <h1>${escapeHtml(title)}</h1>
      </div>
      <div class="sim-badge">${escapeHtml(badge)}</div>
    </div>
    ${bodyHtml}
    <div class="note">
      This document was generated locally from an immutable browser simulation snapshot. It is not an official NBR acknowledgement, certificate, or Treasury challan.
    </div>
  </div>
</body>
</html>`;
}

export function buildSimulatedDocumentSourceFromSettlement(
  record: SimulatedSettlementRecord,
  options?: {
    readonly totalIncome?: number;
    readonly taxableIncome?: number;
    readonly exemptIncome?: number;
    readonly totalPayable?: number;
    readonly totalCredits?: number;
    readonly isRevision?: boolean;
    readonly originalRef?: string;
    readonly revisionReason?: string;
  },
): SimulatedDocumentSource {
  const snap =
    record.immutableOriginalSnapshot && typeof record.immutableOriginalSnapshot === 'object'
      ? (record.immutableOriginalSnapshot as Record<string, unknown>)
      : null;
  const assessment =
    snap?.['assessment'] && typeof snap['assessment'] === 'object'
      ? (snap['assessment'] as Record<string, unknown>)
      : {};
  const payment =
    snap?.['payment'] && typeof snap['payment'] === 'object'
      ? (snap['payment'] as Record<string, unknown>)
      : {};

  const taxpayerName =
    String(assessment['taxpayerName'] ?? '').trim() ||
    record.entityName ||
    'Individual Taxpayer';
  const taxpayerTin = String(assessment['tin'] ?? record.entityId ?? '').replace(/\D/g, '') || record.entityId;
  const referenceNo = record.submissionRef || `LOCAL-SUB-${record.returnId}`;
  const submittedDateIso = (record.submittedAtIso || record.updatedAtIso || new Date().toISOString()).slice(0, 10);
  const grossTax = safeNum(payment['grossTaxBeforeRebate'] ?? payment['taxRegular'] ?? record.amountDue);
  const totalPayable = options?.totalPayable ?? (grossTax > 0 ? grossTax : Math.max(0, record.amountDue));
  const totalCredits = options?.totalCredits ?? Math.max(0, record.settledAmount);

  return {
    assessmentYear: record.assessmentYear,
    taxpayerName,
    taxpayerTin,
    referenceNo,
    submittedDateIso,
    totalIncome: options?.totalIncome ?? 0,
    taxableIncome: options?.taxableIncome ?? 0,
    exemptIncome: options?.exemptIncome ?? 0,
    totalPayable,
    totalCredits,
    settledAmount: Math.max(0, record.settledAmount),
    paymentMethod: record.method || 'simulated',
    transactionId: record.transactionId || '',
    challanRef: record.transactionId ? `SIM-CH-${record.transactionId}` : `SIM-CH-${record.returnId}`,
    isRevision: options?.isRevision ?? record.context === 'individual-revised',
    originalRef: options?.originalRef,
    revisionReason: options?.revisionReason,
    zone: String(assessment['zone'] ?? 'Taxes Zone (Local)'),
    circle: String(assessment['circle'] ?? 'Circle (Local)'),
  };
}

export function buildAllIndividualSimulatedDocuments(
  source: SimulatedDocumentSource,
): readonly SimulatedDocumentDescriptor[] {
  const aySlug = slugPart(source.assessmentYear);
  const tinSlug = slugPart(source.taxpayerTin);
  const prefix = source.isRevision ? 'revised' : 'individual';
  const badge = source.isRevision ? 'SIMULATED REVISED' : 'SIMULATED LOCAL';
  const returnHeading = source.isRevision
    ? `Individual Revised Income Tax Return — AY ${source.assessmentYear}`
    : `Individual Income Tax Return — AY ${source.assessmentYear}`;

  const revisionMetaRow = source.isRevision
    ? `<tr><th>Original Reference</th><td>${escapeHtml(source.originalRef || 'N/A')}</td></tr>
       <tr><th>Revision Reason (u/s 180(2))</th><td>${escapeHtml(source.revisionReason || 'N/A')}</td></tr>`
    : '';

  const returnDoc: SimulatedDocumentDescriptor = {
    kind: 'return',
    labelEn: 'Return',
    labelBn: 'রিটার্ন',
    filename: `${prefix}-return-${aySlug}-${tinSlug}.html`,
    html: wrapPrintableDocument(
      returnHeading,
      badge,
      `<table>
        <tr><th>Taxpayer Name</th><td>${escapeHtml(source.taxpayerName)}</td></tr>
        <tr><th>TIN (12-digit)</th><td>${escapeHtml(source.taxpayerTin)}</td></tr>
        <tr><th>Assessment Year</th><td>${escapeHtml(source.assessmentYear)}</td></tr>
        <tr><th>Local Reference No.</th><td>${escapeHtml(source.referenceNo)}</td></tr>
        <tr><th>Submission Date</th><td>${escapeHtml(source.submittedDateIso)}</td></tr>
        ${revisionMetaRow}
      </table>
      <table>
        <thead><tr><th>Summary Head</th><th class="num">Amount (BDT)</th></tr></thead>
        <tbody>
          <tr><td>Total Declared Income</td><td class="num">${fmtBdt(source.totalIncome)}</td></tr>
          <tr><td>Taxable Income</td><td class="num">${fmtBdt(source.taxableIncome)}</td></tr>
          <tr><td>Tax-Exempt Income (Separate)</td><td class="num">${fmtBdt(source.exemptIncome)}</td></tr>
          <tr><td>Total Tax Payable</td><td class="num">${fmtBdt(source.totalPayable)}</td></tr>
          <tr><td>Total Tax Credits / Payments</td><td class="num">${fmtBdt(source.totalCredits)}</td></tr>
          <tr><th>Settled With This Filing</th><th class="num">${fmtBdt(source.settledAmount)}</th></tr>
        </tbody>
      </table>`,
    ),
  };

  const ackDoc: SimulatedDocumentDescriptor = {
    kind: 'acknowledgement',
    labelEn: 'Acknowledgement Receipt',
    labelBn: 'প্রাপ্তিস্বীকার রসিদ',
    filename: `${prefix}-acknowledgement-${aySlug}-${tinSlug}.html`,
    html: wrapPrintableDocument(
      `Acknowledgement Receipt — AY ${source.assessmentYear}`,
      badge,
      `<p>This certifies that a <strong>simulated local</strong> ${source.isRevision ? 'revised ' : ''}return has been recorded in browser storage with the following details:</p>
      <table>
        <tr><th>Acknowledgement / Ref No.</th><td>${escapeHtml(source.referenceNo)}</td></tr>
        <tr><th>Name of Taxpayer</th><td>${escapeHtml(source.taxpayerName)}</td></tr>
        <tr><th>TIN</th><td>${escapeHtml(source.taxpayerTin)}</td></tr>
        <tr><th>Assessment Year</th><td>${escapeHtml(source.assessmentYear)}</td></tr>
        <tr><th>Date of Local Submission</th><td>${escapeHtml(source.submittedDateIso)}</td></tr>
        <tr><th>Zone / Circle</th><td>${escapeHtml(source.zone || '—')} / ${escapeHtml(source.circle || '—')}</td></tr>
        <tr><th>Total Income Shown</th><td>${fmtBdt(source.totalIncome)}</td></tr>
        <tr><th>Tax Paid / Settled (Simulated)</th><td>${fmtBdt(source.settledAmount)}</td></tr>
        ${revisionMetaRow}
      </table>`,
    ),
  };

  const certDoc: SimulatedDocumentDescriptor = {
    kind: 'certificate',
    labelEn: 'Income Tax Certificate',
    labelBn: 'আয়কর সনদপত্র',
    filename: `${prefix}-tax-certificate-${aySlug}-${tinSlug}.html`,
    html: wrapPrintableDocument(
      `Income Tax Certificate (Simulated) — AY ${source.assessmentYear}`,
      badge,
      `<p>This simulated certificate confirms that <strong>${escapeHtml(source.taxpayerName)}</strong> (TIN: <strong>${escapeHtml(source.taxpayerTin)}</strong>) has recorded a local ${source.isRevision ? 'revised ' : ''}income tax return snapshot for Assessment Year <strong>${escapeHtml(source.assessmentYear)}</strong> under Reference <strong>${escapeHtml(source.referenceNo)}</strong> dated <strong>${escapeHtml(source.submittedDateIso)}</strong>.</p>
      <table>
        <tr><th>Assessment Year</th><td>${escapeHtml(source.assessmentYear)}</td></tr>
        <tr><th>Declared Total Income</th><td class="num">${fmtBdt(source.totalIncome)}</td></tr>
        <tr><th>Total Tax Payable</th><td class="num">${fmtBdt(source.totalPayable)}</td></tr>
        <tr><th>Tax Settled (Simulated)</th><td class="num">${fmtBdt(source.settledAmount)}</td></tr>
      </table>`,
    ),
  };

  const challanDoc: SimulatedDocumentDescriptor = {
    kind: 'challan',
    labelEn: 'Payment Challan',
    labelBn: 'পেমেন্ট চালান',
    filename: `${prefix}-payment-challan-${aySlug}-${tinSlug}.html`,
    html: wrapPrintableDocument(
      `Treasury Challan (Simulated Preview) — AY ${source.assessmentYear}`,
      badge,
      `<table>
        <tr><th>Simulated Challan Ref</th><td>${escapeHtml(source.challanRef || source.referenceNo)}</td></tr>
        <tr><th>Transaction ID</th><td>${escapeHtml(source.transactionId || 'NO-PAYMENT-DUE')}</td></tr>
        <tr><th>Depositor / Taxpayer</th><td>${escapeHtml(source.taxpayerName)}</td></tr>
        <tr><th>TIN</th><td>${escapeHtml(source.taxpayerTin)}</td></tr>
        <tr><th>Assessment Year</th><td>${escapeHtml(source.assessmentYear)}</td></tr>
        <tr><th>Payment Method</th><td>${escapeHtml(source.paymentMethod || 'simulated')}</td></tr>
        <tr><th>Payment Date</th><td>${escapeHtml(source.submittedDateIso)}</td></tr>
        <tr><th>Amount Paid (BDT)</th><td class="num">${fmtBdt(source.settledAmount)}</td></tr>
      </table>`,
    ),
  };

  return [returnDoc, ackDoc, certDoc, challanDoc];
}

export function triggerSimulatedDocumentDownload(doc: SimulatedDocumentDescriptor): void {
  if (typeof document === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
    return;
  }
  const blob = new Blob([doc.html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = doc.filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
