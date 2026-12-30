export type SignatoryDesignation =
  | 'Chartered Accountant'
  | 'Registered Chartered Accountant'
  | 'Managing Director'
  | 'Signing Director';

export const SIGNATORY_DESIGNATIONS: readonly SignatoryDesignation[] = [
  'Chartered Accountant',
  'Managing Director',
  'Signing Director',
];

export function formatSignatoryDesignationLabel(
  designation: SignatoryDesignation | '' | string | null | undefined,
): string {
  if (designation === 'Chartered Accountant') {
    return 'Registered Chartered Accountant';
  }
  return designation || '';
}

export type ReportTextAlignment = 'left' | 'center' | 'right' | 'justify';
export type ReportFontSize = '12px' | '14px' | '16px' | '18px' | '24px';
export type ReportBlockStyle = 'normal' | 'h2' | 'h3';

export type ReportToolbarCommand =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strikethrough'
  | 'bullet-list'
  | 'numbered-list'
  | 'subscript'
  | 'superscript'
  | 'table';

export interface AuditorReportFormatting {
  readonly fontSize: ReportFontSize;
  readonly textAlign: ReportTextAlignment;
  readonly textColor: string;
  readonly highlightColor: string;
}

export interface AuditorReportSections {
  readonly opinionIntro: string;
  readonly opinionConclusion: string;
  readonly basisForOpinion: string;
  readonly keyAuditMatters: string;
  readonly otherLegalAndRegulatory: string;
}

export interface AuditorSignatory {
  readonly id: string;
  readonly designation: SignatoryDesignation | '';
  /**
   * Preserves the exact "TIN" field label from the supplied Step 2 screenshot.
   * Note: Whether Chartered Accountant information is retrieved via TIN or DVC Number
   * remains an unresolved business decision per Edge Cases PDF (no lookup integration).
   */
  readonly tin: string;
  readonly name: string;
}

export interface AuditorReportAttachmentMeta {
  readonly fileName: string;
  readonly fileType: 'pdf' | 'txt';
  readonly sizeBytes: number;
}

export interface AuditorReportRecord {
  readonly businessId: string;
  readonly hasReport: boolean;
  readonly sections: AuditorReportSections;
  readonly signatories: readonly AuditorSignatory[];
  readonly formatting: AuditorReportFormatting;
  readonly isDraft: boolean;
  readonly updatedAtLabel: string;
  readonly attachment?: AuditorReportAttachmentMeta | null;
}

export interface SignatoryLookupEntry {
  readonly designation: SignatoryDesignation;
  readonly identifier: string;
  readonly altIdentifier?: string;
  readonly name: string;
  readonly isProvisional?: boolean;
}

export interface SignatoryLookupResult {
  readonly found: boolean;
  readonly name?: string;
  readonly isProvisional?: boolean;
  readonly message: string;
}

export interface ReportSectionValidationErrors {
  readonly opinionIntro?: string;
  readonly opinionConclusion?: string;
  readonly basisForOpinion?: string;
}

export interface SignatoryRowValidationErrors {
  readonly designation?: string;
  readonly tin?: string;
  readonly name?: string;
}

export interface ReportDetailsValidationResult {
  readonly valid: boolean;
  readonly errors: ReportSectionValidationErrors;
}

export interface SignatoriesValidationResult {
  readonly valid: boolean;
  readonly listError?: string;
  readonly rowErrors: readonly SignatoryRowValidationErrors[];
}

export interface ReportInlineSegment {
  readonly text: string;
  readonly bold?: boolean;
  readonly italic?: boolean;
  readonly underline?: boolean;
  readonly strikethrough?: boolean;
  readonly subscript?: boolean;
  readonly superscript?: boolean;
}

export type ReportFormattedBlock =
  | { readonly type: 'heading'; readonly level: 2 | 3; readonly text: string }
  | { readonly type: 'paragraph'; readonly segments: readonly ReportInlineSegment[] }
  | { readonly type: 'bullet-list'; readonly items: readonly (readonly ReportInlineSegment[])[] }
  | { readonly type: 'numbered-list'; readonly items: readonly (readonly ReportInlineSegment[])[] }
  | { readonly type: 'table'; readonly rows: readonly (readonly string[])[] };

export interface FullReportIndexItem {
  readonly id: string;
  readonly label: string;
  readonly noteNumber?: string;
  readonly indentLevel?: 0 | 1 | 2 | 3;
  readonly availableInBatch: 'implemented' | 'batch-2' | 'upcoming';
  readonly batchLabel?: string;
}
