import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  RegisterColumnDef,
  RegisterFilterField,
  RegisterRowItem,
  areFilterValuesDefault,
  buildRegisterGridTemplate,
  countActiveFilters,
  countRegisterRowsByTab,
  createDefaultFilterValues,
  escapeCsvCell,
  filterRegisterRows,
  formatActiveFilterLabel,
  formatMoreLabel,
  formatRegisterCsv,
  hasFilterChanges,
  normalizeFilterValues,
  truncateReferenceId,
} from './record-register.rules';

const SAMPLE_COLUMNS: readonly RegisterColumnDef[] = [
  { key: 'event', label: 'Tax head / Event', kind: 'primary' },
  { key: 'date', label: 'AY & date', kind: 'meta' },
  { key: 'status', label: 'Status', kind: 'status' },
  { key: 'amount', label: 'Amount (৳)', kind: 'amount' },
  { key: 'action', label: 'Action', kind: 'action' },
];

const SAMPLE_ROWS: readonly RegisterRowItem[] = [
  {
    id: 'txn-1',
    filterKey: 'tds',
    secondaryFilterKeys: ['2025-2026'],
    cells: {
      event: { title: 'TDS / withholding', subtitle: 'Salary withholding', meta: 'DEMO-ETDS-SAL-01' },
      date: { title: 'AY 2025-2026', subtitle: '30 Sept 2025' },
      status: { title: 'Included in return', tone: 'success' },
      amount: { title: '৳ 27,000', qualifier: 'Credit' },
      action: { actionLabel: 'Details' },
    },
  },
  {
    id: 'txn-2',
    filterKey: 'ait',
    secondaryFilterKeys: ['2025-2026'],
    cells: {
      event: { title: 'Advance income tax', subtitle: 'AIT on car', meta: 'DEMO-AIT-01' },
      date: { title: 'AY 2025-2026', subtitle: '14 Dec 2025' },
      status: { title: 'Included in return', tone: 'success' },
      amount: { title: '৳ 20,000', qualifier: 'Credit' },
    },
  },
  {
    id: 'txn-3',
    filterKey: 'refunds',
    secondaryFilterKeys: ['2024-2025'],
    cells: {
      event: { title: 'Refund balance', subtitle: 'Refund "issued, verified"', meta: 'DEMO-REF-01' },
      date: { title: 'AY 2024-2025', subtitle: '20 Nov 2024' },
      status: { title: 'Adjusted next AY', tone: 'info' },
      amount: { title: '৳ 3,000', qualifier: 'Refund' },
    },
  },
];

describe('record-register.rules', () => {
  it('filters rows by primary and secondary tab keys', () => {
    assert.equal(filterRegisterRows(SAMPLE_ROWS, 'all', '').length, 3);
    assert.deepEqual(
      filterRegisterRows(SAMPLE_ROWS, 'tds', '').map((r) => r.id),
      ['txn-1'],
    );
    assert.deepEqual(
      filterRegisterRows(SAMPLE_ROWS, '2025-2026', '').map((r) => r.id),
      ['txn-1', 'txn-2'],
    );
    assert.equal(filterRegisterRows(SAMPLE_ROWS, 'penalties', '').length, 0);
  });

  it('searches case-insensitively across nested cell titles, subtitles, and references', () => {
    assert.deepEqual(
      filterRegisterRows(SAMPLE_ROWS, 'all', 'demo-ait-01').map((r) => r.id),
      ['txn-2'],
    );
    assert.deepEqual(
      filterRegisterRows(SAMPLE_ROWS, 'all', 'salary   withholding').map((r) => r.id),
      ['txn-1'],
    );
    assert.deepEqual(
      filterRegisterRows(SAMPLE_ROWS, 'refunds', 'verified').map((r) => r.id),
      ['txn-3'],
    );
    assert.equal(filterRegisterRows(SAMPLE_ROWS, 'tds', 'car').length, 0);
  });

  it('counts rows per tab accurately', () => {
    const counts = countRegisterRowsByTab(SAMPLE_ROWS, ['all', 'tds', 'ait', 'refunds', 'payments']);
    assert.deepEqual(counts, {
      all: 3,
      tds: 1,
      ait: 1,
      refunds: 1,
      payments: 0,
    });
  });

  it('escapes CSV values with quotes, commas, and newlines', () => {
    assert.equal(escapeCsvCell('plain'), 'plain');
    assert.equal(escapeCsvCell('a, b'), '"a, b"');
    assert.equal(escapeCsvCell('say "hi"'), '"say ""hi"""');
    assert.equal(escapeCsvCell('line1\nline2'), '"line1\nline2"');
  });

  it('formats CSV omitting action columns and joining cell parts', () => {
    const csv = formatRegisterCsv(SAMPLE_COLUMNS, SAMPLE_ROWS);
    const lines = csv.split('\n');
    assert.equal(lines.length, 4);
    assert.equal(lines[0], 'Tax head / Event,AY & date,Status,Amount (৳)');
    assert.match(lines[1], /TDS \/ withholding · Salary withholding · DEMO-ETDS-SAL-01/);
    assert.match(lines[3], /"Refund balance · Refund ""issued, verified"" · DEMO-REF-01"/);
  });

  it('builds responsive CSS grid template tracks from column definitions', () => {
    const tpl = buildRegisterGridTemplate(SAMPLE_COLUMNS);
    assert.match(tpl, /minmax\(220px, 1\.8fr\)/);
    assert.match(tpl, /auto$/);
  });

  it('formats inline disclosure counts and truncates long reference IDs safely', () => {
    assert.equal(formatMoreLabel(2), '+2 more');
    assert.equal(formatMoreLabel(0), '');
    assert.equal(formatMoreLabel(-3), '');
    assert.equal(truncateReferenceId('short-id', 26), 'short-id');
    assert.equal(
      truncateReferenceId('61d8cb2d-fc73-4f99-b5b7-8eced1234567', 26),
      '61d8cb2d-fc73-4f99-b5b7...',
    );
  });

  it('creates, normalizes, counts, and compares reusable filter values', () => {
    const fields: readonly RegisterFilterField[] = [
      {
        id: 'year',
        label: 'Assessment year',
        options: [
          { value: 'all', label: 'All years' },
          { value: '2026-2027', label: 'AY 2026-2027' },
          { value: '2025-2026', label: 'AY 2025-2026' },
        ],
      },
      {
        id: 'status',
        label: 'Status',
        options: [
          { value: 'all', label: 'All' },
          { value: 'draft', label: 'Draft' },
        ],
      },
      {
        id: 'issuer',
        label: 'Issuer',
        type: 'text',
      },
    ];

    const defaults = createDefaultFilterValues(fields);
    assert.deepEqual(defaults, { year: 'all', status: 'all', issuer: '' });
    assert.equal(countActiveFilters(fields, defaults), 0);
    assert.equal(areFilterValuesDefault(fields, defaults), true);

    const normalized = normalizeFilterValues(fields, {
      year: 'invalid-year',
      status: 'draft',
      issuer: '  Sonali Bank  ',
    });
    assert.deepEqual(normalized, { year: 'all', status: 'draft', issuer: '  Sonali Bank  ' });
    assert.equal(countActiveFilters(fields, normalized), 2);
    assert.equal(areFilterValuesDefault(fields, normalized), false);
    assert.equal(hasFilterChanges(fields, normalized, defaults), true);
    assert.equal(hasFilterChanges(fields, { ...defaults, issuer: '   ' }, defaults), false);
    assert.equal(formatActiveFilterLabel(1), '1 filter active');
    assert.equal(formatActiveFilterLabel(3), '3 filters active');
    assert.equal(formatActiveFilterLabel(0), '');
    assert.equal(formatActiveFilterLabel(2, true), '2 টি ফিল্টার সক্রিয়');
  });
});
