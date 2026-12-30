import {
  AuditorReportAttachmentMeta,
  AuditorReportFormatting,
  AuditorReportRecord,
  AuditorReportSections,
  AuditorSignatory,
  ReportBlockStyle,
  ReportDetailsValidationResult,
  ReportFormattedBlock,
  ReportInlineSegment,
  ReportSectionValidationErrors,
  ReportToolbarCommand,
  SIGNATORY_DESIGNATIONS,
  SignatoriesValidationResult,
  SignatoryDesignation,
  SignatoryLookupEntry,
  SignatoryLookupResult,
  SignatoryRowValidationErrors,
} from './auditor-report.models';

const MONTH_ABBR = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

/**
 * Formats an ISO date ("2026-06-30") into the screenshot header formats:
 * - overview: "30 Jun, 2026" (matching "2. Auditor's Report.png")
 * - fullView: "30 Jun 2026" (matching "10. Auditors Report Full View.png")
 */
export function formatAuditReportDate(
  isoDate: string | null | undefined,
  style: 'overview' | 'fullView' = 'overview',
): string {
  if (!isoDate) {
    return style === 'overview' ? '30 Jun, 2026' : '30 Jun 2026';
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    return isoDate;
  }
  const year = match[1];
  const monthIndex = Number(match[2]) - 1;
  const day = match[3];
  const monthLabel = MONTH_ABBR[monthIndex];
  if (!monthLabel) {
    return isoDate;
  }
  return style === 'overview' ? `${day} ${monthLabel}, ${year}` : `${day} ${monthLabel} ${year}`;
}

export function validateReportDetails(
  sections: AuditorReportSections,
): ReportDetailsValidationResult {
  const errors: {
    opinionIntro?: string;
    opinionConclusion?: string;
    basisForOpinion?: string;
  } = {};

  if (!sections.opinionIntro.trim()) {
    errors.opinionIntro = 'Opinion introduction is required.';
  }
  if (!sections.opinionConclusion.trim()) {
    errors.opinionConclusion = 'Audit opinion statement is required.';
  }
  if (!sections.basisForOpinion.trim()) {
    errors.basisForOpinion = 'Basis for Opinion is required.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors: errors as ReportSectionValidationErrors,
  };
}

export function validateSignatories(
  signatories: readonly AuditorSignatory[],
): SignatoriesValidationResult {
  if (!signatories.length) {
    return {
      valid: false,
      listError: 'Add at least one signatory before proceeding to Final Preview.',
      rowErrors: [],
    };
  }

  const rowErrors: SignatoryRowValidationErrors[] = signatories.map((sig) => {
    const rowErr: { designation?: string; tin?: string; name?: string } = {};

    const isKnownDesignation =
      sig.designation === 'Registered Chartered Accountant' ||
      SIGNATORY_DESIGNATIONS.includes(sig.designation as SignatoryDesignation);
    if (!sig.designation || !isKnownDesignation) {
      rowErr.designation = 'Select a designation.';
    }

    const trimmedTin = sig.tin.trim();
    if (!trimmedTin) {
      rowErr.tin = 'Enter TIN / identifier.';
    } else if (trimmedTin.length < 4) {
      rowErr.tin = 'Enter at least 4 characters.';
    }

    if (!sig.name.trim()) {
      rowErr.name = 'Signatory name is required.';
    }

    return rowErr;
  });

  const hasRowError = rowErrors.some((err) => Object.keys(err).length > 0);
  return {
    valid: !hasRowError,
    rowErrors,
  };
}

export function applyBlockStyleToSelection(
  value: string,
  selectionStart: number,
  selectionEnd: number,
  style: ReportBlockStyle,
): { readonly text: string; readonly caret: number } {
  const start = Math.max(0, Math.min(selectionStart, value.length));
  const end = Math.max(start, Math.min(selectionEnd, value.length));

  const lineStart = value.lastIndexOf('\n', start - 1) + 1;
  const nextNewline = value.indexOf('\n', end);
  const lineEnd = nextNewline === -1 ? value.length : nextNewline;

  const targetLine = value.slice(lineStart, lineEnd);
  const stripped = targetLine.replace(/^#{2,3}\s+/, '');
  const prefix = style === 'h2' ? '## ' : style === 'h3' ? '### ' : '';
  const replacement = `${prefix}${stripped}`;
  const updated = value.slice(0, lineStart) + replacement + value.slice(lineEnd);
  return {
    text: updated,
    caret: lineStart + replacement.length,
  };
}

export function applyToolbarCommandToText(
  value: string,
  selectionStart: number,
  selectionEnd: number,
  command: ReportToolbarCommand,
): { readonly text: string; readonly caret: number } {
  const start = Math.max(0, Math.min(selectionStart, value.length));
  const end = Math.max(start, Math.min(selectionEnd, value.length));
  const selected = value.slice(start, end);

  const wrap = (open: string, close: string, placeholder: string) => {
    const inner = selected || placeholder;
    const inserted = `${open}${inner}${close}`;
    return {
      text: value.slice(0, start) + inserted + value.slice(end),
      caret: start + inserted.length,
    };
  };

  switch (command) {
    case 'bold':
      return wrap('**', '**', 'bold text');
    case 'italic':
      return wrap('*', '*', 'italic text');
    case 'underline':
      return wrap('__', '__', 'underlined text');
    case 'strikethrough':
      return wrap('~~', '~~', 'strikethrough text');
    case 'subscript':
      return wrap('~', '~', '2');
    case 'superscript':
      return wrap('^', '^', '2');
    case 'bullet-list': {
      const target = selected || 'List item';
      const lines = target
        .split('\n')
        .map((line) => (line.trim().startsWith('- ') ? line : `- ${line.trim() || 'List item'}`))
        .join('\n');
      const needsLeadBreak = start > 0 && value[start - 1] !== '\n' ? '\n' : '';
      const inserted = `${needsLeadBreak}${lines}`;
      return {
        text: value.slice(0, start) + inserted + value.slice(end),
        caret: start + inserted.length,
      };
    }
    case 'numbered-list': {
      const target = selected || 'Numbered item';
      const lines = target
        .split('\n')
        .map((line, idx) => `${idx + 1}. ${line.replace(/^\d+\.\s+/, '').trim() || 'Item'}`)
        .join('\n');
      const needsLeadBreak = start > 0 && value[start - 1] !== '\n' ? '\n' : '';
      const inserted = `${needsLeadBreak}${lines}`;
      return {
        text: value.slice(0, start) + inserted + value.slice(end),
        caret: start + inserted.length,
      };
    }
    case 'table': {
      const tableBlock =
        '| Particulars | Reference |\n| Item description | Note reference |';
      const lead = start > 0 && value[start - 1] !== '\n' ? '\n\n' : '';
      const trail = end < value.length && value[end] !== '\n' ? '\n\n' : '';
      const inserted = `${lead}${tableBlock}${trail}`;
      return {
        text: value.slice(0, start) + inserted + value.slice(end),
        caret: start + inserted.length,
      };
    }
  }
}

/**
 * Safely parses inline formatting markers (**, *, __, ~~, ^, ~) into typed segments
 * for safe Angular template rendering (zero raw HTML injection).
 */
export function parseInlineSegments(text: string): readonly ReportInlineSegment[] {
  if (!text) {
    return [];
  }

  const pattern =
    /(\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~|\*[^*\n]+\*|\^[^\s^]+\^|~[^\s~]+~)/g;
  const segments: ReportInlineSegment[] = [];
  let cursor = 0;

  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > cursor) {
      segments.push({ text: text.slice(cursor, index) });
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      segments.push({ text: token.slice(2, -2), bold: true });
    } else if (token.startsWith('__') && token.endsWith('__')) {
      segments.push({ text: token.slice(2, -2), underline: true });
    } else if (token.startsWith('~~') && token.endsWith('~~')) {
      segments.push({ text: token.slice(2, -2), strikethrough: true });
    } else if (token.startsWith('*') && token.endsWith('*')) {
      segments.push({ text: token.slice(1, -1), italic: true });
    } else if (token.startsWith('^') && token.endsWith('^')) {
      segments.push({ text: token.slice(1, -1), superscript: true });
    } else if (token.startsWith('~') && token.endsWith('~')) {
      segments.push({ text: token.slice(1, -1), subscript: true });
    } else {
      segments.push({ text: token });
    }
    cursor = index + token.length;
  }

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor) });
  }

  return segments;
}

/**
 * Safely parses a report section body into typed heading, paragraph, list, and table blocks.
 */
export function parseFormattedBlocks(raw: string): readonly ReportFormattedBlock[] {
  if (!raw || !raw.trim()) {
    return [];
  }

  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReportFormattedBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (trimmed.startsWith('### ')) {
      blocks.push({ type: 'heading', level: 3, text: trimmed.slice(4).trim() });
      i++;
      continue;
    }

    if (trimmed.startsWith('## ')) {
      blocks.push({ type: 'heading', level: 2, text: trimmed.slice(3).trim() });
      i++;
      continue;
    }

    if (trimmed.startsWith('|') && trimmed.endsWith('|') && trimmed.length > 2) {
      const tableRows: string[][] = [];
      while (i < lines.length) {
        const rowTrimmed = lines[i].trim();
        if (!rowTrimmed.startsWith('|') || !rowTrimmed.endsWith('|')) {
          break;
        }
        const cells = rowTrimmed
          .slice(1, -1)
          .split('|')
          .map((c) => c.trim());
        tableRows.push(cells);
        i++;
      }
      if (tableRows.length) {
        blocks.push({ type: 'table', rows: tableRows });
      }
      continue;
    }

    if (trimmed.startsWith('- ')) {
      const items: (readonly ReportInlineSegment[])[] = [];
      while (i < lines.length && lines[i].trim().startsWith('- ')) {
        items.push(parseInlineSegments(lines[i].trim().slice(2).trim()));
        i++;
      }
      blocks.push({ type: 'bullet-list', items });
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const nextLine = lines[i + 1]?.trim() ?? '';
      // Distinguish a numbered list block from a standalone numbered heading paragraph (like "1. Carrying value...")
      if (/^\d+\.\s+/.test(nextLine)) {
        const items: (readonly ReportInlineSegment[])[] = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          items.push(parseInlineSegments(lines[i].trim().replace(/^\d+\.\s+/, '')));
          i++;
        }
        blocks.push({ type: 'numbered-list', items });
        continue;
      }
    }

    // Group contiguous plain lines into one paragraph block preserving line breaks cleanly
    const paraLines: string[] = [line];
    i++;
    while (i < lines.length) {
      const peek = lines[i].trim();
      if (
        !peek ||
        peek.startsWith('## ') ||
        peek.startsWith('### ') ||
        peek.startsWith('- ') ||
        (peek.startsWith('|') && peek.endsWith('|'))
      ) {
        break;
      }
      paraLines.push(lines[i]);
      i++;
    }
    blocks.push({
      type: 'paragraph',
      segments: parseInlineSegments(paraLines.join('\n')),
    });
  }

  return blocks;
}

export function hasUnsavedReportChanges(
  baseline: Pick<AuditorReportRecord, 'sections' | 'signatories' | 'formatting' | 'attachment'>,
  draft: {
    readonly sections: AuditorReportSections;
    readonly signatories: readonly AuditorSignatory[];
    readonly formatting: AuditorReportFormatting;
    readonly attachment?: AuditorReportAttachmentMeta | null;
  },
): boolean {
  const secKeys: (keyof AuditorReportSections)[] = [
    'opinionIntro',
    'opinionConclusion',
    'basisForOpinion',
    'keyAuditMatters',
    'otherLegalAndRegulatory',
  ];

  for (const key of secKeys) {
    if (baseline.sections[key] !== draft.sections[key]) {
      return true;
    }
  }

  if (
    baseline.formatting.fontSize !== draft.formatting.fontSize ||
    baseline.formatting.textAlign !== draft.formatting.textAlign ||
    baseline.formatting.textColor !== draft.formatting.textColor ||
    baseline.formatting.highlightColor !== draft.formatting.highlightColor
  ) {
    return true;
  }

  const baseAttachment = baseline.attachment ?? null;
  const draftAttachment = draft.attachment ?? null;
  if ((baseAttachment === null) !== (draftAttachment === null)) {
    return true;
  }
  if (
    baseAttachment &&
    draftAttachment &&
    (baseAttachment.fileName !== draftAttachment.fileName ||
      baseAttachment.fileType !== draftAttachment.fileType ||
      baseAttachment.sizeBytes !== draftAttachment.sizeBytes)
  ) {
    return true;
  }

  if (baseline.signatories.length !== draft.signatories.length) {
    return true;
  }

  for (let idx = 0; idx < baseline.signatories.length; idx++) {
    const a = baseline.signatories[idx];
    const b = draft.signatories[idx];
    if (a.designation !== b.designation || a.tin !== b.tin || a.name !== b.name) {
      return true;
    }
  }

  return false;
}

/**
 * Simulated client-side lookup against the local prototype directory.
 * Does NOT make any network request or verify against real government/ICAB registries.
 */
export function resolveSimulatedSignatory(
  designation: SignatoryDesignation | '',
  rawIdentifier: string,
  directory: readonly SignatoryLookupEntry[],
  existingSignatories: readonly AuditorSignatory[],
  currentIndex: number,
): SignatoryLookupResult {
  const normalized = rawIdentifier.trim().toUpperCase();
  if (!designation) {
    return {
      found: false,
      message: 'Select a designation first, then retry lookup.',
    };
  }
  const canonicalDesignation =
    designation === 'Registered Chartered Accountant' ? 'Chartered Accountant' : designation;

  if (!normalized) {
    return {
      found: false,
      message:
        canonicalDesignation === 'Chartered Accountant'
          ? 'Enter a DVC or TIN (e.g. DVC-1001 or 100000000003) and retry lookup.'
          : 'Enter a 12-digit TIN and retry lookup.',
    };
  }

  const match = directory.find(
    (entry) =>
      entry.designation === canonicalDesignation &&
      (entry.identifier.toUpperCase() === normalized ||
        (entry.altIdentifier && entry.altIdentifier.toUpperCase() === normalized)),
  );

  if (!match) {
    return {
      found: false,
      message: `No simulated ${designation} match for "${rawIdentifier.trim()}". Check the identifier and retry, or enter the name manually.`,
    };
  }

  const duplicate = existingSignatories.some((sig, idx) => {
    if (idx === currentIndex) {
      return false;
    }
    const sigCanonical =
      sig.designation === 'Registered Chartered Accountant' ? 'Chartered Accountant' : sig.designation;
    const sigId = sig.tin.trim().toUpperCase();
    return (
      sigCanonical === canonicalDesignation &&
      (sigId === match.identifier.toUpperCase() ||
        (match.altIdentifier ? sigId === match.altIdentifier.toUpperCase() : false) ||
        sig.name.trim().toLowerCase() === match.name.toLowerCase())
    );
  });

  if (duplicate) {
    return {
      found: false,
      message: `${match.name} (${designation}) is already added in another signatory row.`,
    };
  }

  return {
    found: true,
    name: match.name,
    isProvisional: !!match.isProvisional,
    message: match.isProvisional
      ? `Found ${match.name} (provisional CA lookup — TIN vs DVC format pending confirmation).`
      : `Matched ${match.name} from simulated directory.`,
  };
}

/**
 * Creates a deep clone of an AuditorReportRecord so edits never mutate static seed data.
 */
export function cloneAuditorReportRecord(
  source: AuditorReportRecord,
): AuditorReportRecord {
  return {
    ...source,
    sections: { ...source.sections },
    formatting: { ...source.formatting },
    signatories: source.signatories.map((s) => ({ ...s })),
    attachment: source.attachment ? { ...source.attachment } : null,
  };
}

/**
 * Resolves an optional supplied illustrative Auditor's Report for a given business ID.
 * Returns null for blank businesses that have no supplied source report.
 */
export function resolveSuppliedAuditorReport(
  businessId: string | null | undefined,
  suppliedMap: Readonly<Record<string, AuditorReportRecord>>,
): AuditorReportRecord | null {
  if (!businessId) {
    return null;
  }
  const match = suppliedMap[businessId];
  return match ? cloneAuditorReportRecord(match) : null;
}

