import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ACI_SUPPLIED_AUDITOR_REPORT,
  DEFAULT_REPORT_FORMATTING,
  EMPTY_REPORT_SECTIONS,
  INITIAL_AUDITOR_REPORTS,
  SIMULATED_SIGNATORY_DIRECTORY,
} from './auditor-report.mock-data';
import {
  formatSignatoryDesignationLabel,
  SIGNATORY_DESIGNATIONS,
} from './auditor-report.models';
import {
  applyBlockStyleToSelection,
  applyToolbarCommandToText,
  formatAuditReportDate,
  hasUnsavedReportChanges,
  parseFormattedBlocks,
  resolveSimulatedSignatory,
  resolveSuppliedAuditorReport,
  validateReportDetails,
  validateSignatories,
} from './auditor-report.rules';

test('formatAuditReportDate formats overview and full view dates matching screenshots', () => {
  assert.equal(formatAuditReportDate('2026-06-30', 'overview'), '30 Jun, 2026');
  assert.equal(formatAuditReportDate('2026-06-30', 'fullView'), '30 Jun 2026');
  assert.equal(formatAuditReportDate('2025-12-31', 'overview'), '31 Dec, 2025');
});

test('validateReportDetails requires Opinion introduction, conclusion, and Basis for Opinion', () => {
  const emptyResult = validateReportDetails(EMPTY_REPORT_SECTIONS);
  assert.equal(emptyResult.valid, false);
  assert.ok(emptyResult.errors.opinionIntro);
  assert.ok(emptyResult.errors.opinionConclusion);
  assert.ok(emptyResult.errors.basisForOpinion);

  const validResult = validateReportDetails(ACI_SUPPLIED_AUDITOR_REPORT.sections);
  assert.equal(validResult.valid, true);
  assert.deepEqual(validResult.errors, {});
});

test('validateSignatories enforces at least one complete signatory row and accepts Registered Chartered Accountant', () => {
  const emptyList = validateSignatories([]);
  assert.equal(emptyList.valid, false);
  assert.ok(emptyList.listError);

  const incomplete = validateSignatories([
    { id: '1', designation: 'Chartered Accountant', tin: '12', name: '' },
  ]);
  assert.equal(incomplete.valid, false);
  assert.equal(incomplete.rowErrors[0].designation, undefined);
  assert.ok(incomplete.rowErrors[0].tin);
  assert.ok(incomplete.rowErrors[0].name);

  const aliasValid = validateSignatories([
    { id: '2', designation: 'Registered Chartered Accountant', tin: 'DVC-1001', name: 'Sadia Karim' },
  ]);
  assert.equal(aliasValid.valid, true);
  assert.equal(formatSignatoryDesignationLabel('Chartered Accountant'), 'Registered Chartered Accountant');
  assert.ok(SIGNATORY_DESIGNATIONS.includes('Chartered Accountant'));

  const valid = validateSignatories(ACI_SUPPLIED_AUDITOR_REPORT.signatories);
  assert.equal(valid.valid, true);
});

test('applyToolbarCommandToText and applyBlockStyleToSelection update selected ranges cleanly', () => {
  const bolded = applyToolbarCommandToText('Audit opinion text', 6, 13, 'bold');
  assert.equal(bolded.text, 'Audit **opinion** text');

  const bulleted = applyToolbarCommandToText('First item\nSecond item', 0, 22, 'bullet-list');
  assert.equal(bulleted.text, '- First item\n- Second item');

  const headed = applyBlockStyleToSelection('Legal requirements', 0, 5, 'h3');
  assert.equal(headed.text, '### Legal requirements');

  const tableAdded = applyToolbarCommandToText('Summary', 7, 7, 'table');
  assert.ok(tableAdded.text.includes('| Particulars | Reference |'));
});

test('parseFormattedBlocks safely parses headings, inline formatting, lists, and tables', () => {
  const sample = `### Report on Other Legal Requirements

We verified **all books** and *records* with Note^1^.

- Point one
- Point two

| Column A | Column B |
| Val 1 | Val 2 |`;

  const blocks = parseFormattedBlocks(sample);
  assert.equal(blocks.length, 4);
  assert.equal(blocks[0].type, 'heading');
  assert.equal(blocks[1].type, 'paragraph');
  if (blocks[1].type === 'paragraph') {
    assert.ok(blocks[1].segments.some((s) => s.bold && s.text === 'all books'));
    assert.ok(blocks[1].segments.some((s) => s.italic && s.text === 'records'));
    assert.ok(blocks[1].segments.some((s) => s.superscript && s.text === '1'));
  }
  assert.equal(blocks[2].type, 'bullet-list');
  assert.equal(blocks[3].type, 'table');
});

test('hasUnsavedReportChanges detects section, signatory, and formatting edits accurately', () => {
  const base = ACI_SUPPLIED_AUDITOR_REPORT;
  assert.equal(
    hasUnsavedReportChanges(base, {
      sections: { ...base.sections },
      signatories: base.signatories.map((s) => ({ ...s })),
      formatting: { ...DEFAULT_REPORT_FORMATTING },
    }),
    false,
  );

  assert.equal(
    hasUnsavedReportChanges(base, {
      sections: { ...base.sections, basisForOpinion: 'Updated basis' },
      signatories: base.signatories.map((s) => ({ ...s })),
      formatting: { ...DEFAULT_REPORT_FORMATTING },
    }),
    true,
  );

  assert.equal(
    hasUnsavedReportChanges(base, {
      sections: { ...base.sections },
      signatories: [
        ...base.signatories,
        { id: 'sig-2', designation: 'Managing Director', tin: '987654321000', name: 'A. Rahman' },
      ],
      formatting: { ...DEFAULT_REPORT_FORMATTING },
    }),
    true,
  );

  assert.equal(
    hasUnsavedReportChanges(base, {
      sections: { ...base.sections },
      signatories: base.signatories.map((s) => ({ ...s })),
      formatting: { ...DEFAULT_REPORT_FORMATTING },
      attachment: { fileName: 'signed.pdf', fileType: 'pdf', sizeBytes: 2048 },
    }),
    true,
  );

  assert.equal(
    hasUnsavedReportChanges(
      {
        ...base,
        attachment: { fileName: 'signed.pdf', fileType: 'pdf', sizeBytes: 2048 },
      },
      {
        sections: { ...base.sections },
        signatories: base.signatories.map((s) => ({ ...s })),
        formatting: { ...DEFAULT_REPORT_FORMATTING },
        attachment: { fileName: 'signed.pdf', fileType: 'pdf', sizeBytes: 2048 },
      },
    ),
    false,
  );

  assert.equal(
    hasUnsavedReportChanges(
      {
        ...base,
        attachment: { fileName: 'signed.pdf', fileType: 'pdf', sizeBytes: 2048 },
      },
      {
        sections: { ...base.sections },
        signatories: base.signatories.map((s) => ({ ...s })),
        formatting: { ...DEFAULT_REPORT_FORMATTING },
        attachment: null,
      },
    ),
    true,
  );
});

test('resolveSimulatedSignatory resolves MD, Signing Director, provisional CA (DVC/TIN), no-match, and duplicate checks', () => {
  const md = resolveSimulatedSignatory('Managing Director', '100000000001', SIMULATED_SIGNATORY_DIRECTORY, [], 0);
  assert.equal(md.found, true);
  assert.equal(md.name, 'Nasim Rahman');
  assert.equal(md.isProvisional, false);

  const sd = resolveSimulatedSignatory('Signing Director', '100000000002', SIMULATED_SIGNATORY_DIRECTORY, [], 0);
  assert.equal(sd.found, true);
  assert.equal(sd.name, 'Tania Alam');

  const caDvc = resolveSimulatedSignatory('Chartered Accountant', 'dvc-1001', SIMULATED_SIGNATORY_DIRECTORY, [], 0);
  assert.equal(caDvc.found, true);
  assert.equal(caDvc.name, 'Sadia Karim');
  assert.equal(caDvc.isProvisional, true);

  const caTin = resolveSimulatedSignatory('Chartered Accountant', '100000000003', SIMULATED_SIGNATORY_DIRECTORY, [], 0);
  assert.equal(caTin.found, true);
  assert.equal(caTin.name, 'Sadia Karim');
  assert.equal(caTin.isProvisional, true);

  const noMatch = resolveSimulatedSignatory('Managing Director', '999999999999', SIMULATED_SIGNATORY_DIRECTORY, [], 0);
  assert.equal(noMatch.found, false);

  const dup = resolveSimulatedSignatory(
    'Managing Director',
    '100000000001',
    SIMULATED_SIGNATORY_DIRECTORY,
    [
      { id: 's1', designation: 'Managing Director', tin: '100000000001', name: 'Nasim Rahman' },
      { id: 's2', designation: 'Managing Director', tin: '100000000001', name: '' },
    ],
    1,
  );
  assert.equal(dup.found, false);
  assert.match(dup.message, /already added/i);
});

test('resolveSuppliedAuditorReport returns cloned source report only when available and null for blank businesses', () => {
  const padma = resolveSuppliedAuditorReport('biz-padma', INITIAL_AUDITOR_REPORTS);
  assert.ok(padma);
  assert.equal(padma.hasReport, true);
  assert.notEqual(padma, INITIAL_AUDITOR_REPORTS['biz-padma']);
  assert.notEqual(padma.sections, INITIAL_AUDITOR_REPORTS['biz-padma'].sections);

  assert.equal(resolveSuppliedAuditorReport('biz-shapla', INITIAL_AUDITOR_REPORTS), null);
  assert.equal(resolveSuppliedAuditorReport('biz-meghna', INITIAL_AUDITOR_REPORTS), null);
  assert.equal(resolveSuppliedAuditorReport('biz-custom-new', INITIAL_AUDITOR_REPORTS), null);
  assert.equal(resolveSuppliedAuditorReport(null, INITIAL_AUDITOR_REPORTS), null);
});

