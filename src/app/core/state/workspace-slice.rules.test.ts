import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  getLastAuditedTabScoped,
  setLastAuditedTabScoped,
} from './workspace-slice.rules';

const VALID_TABS: Readonly<Record<string, string>> = {
  'auditor-report': "Auditor's report",
  'balance-sheet': 'Balance sheet',
  'income-statement': 'Income statement',
  cashflow: 'Cash flow statement',
  'changes-in-equity': 'Changes in equity',
  notes: 'Notes',
  'auditor-report-view': "Auditor's report view",
};

describe('workspace-slice.rules (year-scoped audited tab memory)', () => {
  it('isolates last audited tab per business and assessment year', () => {
    let map: Readonly<Record<string, string>> = {};
    map = setLastAuditedTabScoped(map, 'biz-padma', '2026-2027', 'income-statement', VALID_TABS);
    map = setLastAuditedTabScoped(map, 'biz-padma', '2025-2026', 'cashflow', VALID_TABS);
    map = setLastAuditedTabScoped(map, 'biz-shapla', '2026-2027', 'notes', VALID_TABS);

    assert.equal(getLastAuditedTabScoped(map, 'biz-padma', '2026-2027', VALID_TABS), 'income-statement');
    assert.equal(getLastAuditedTabScoped(map, 'biz-padma', '2025-2026', VALID_TABS), 'cashflow');
    assert.equal(getLastAuditedTabScoped(map, 'biz-shapla', '2026-2027', VALID_TABS), 'notes');
    assert.equal(getLastAuditedTabScoped(map, 'biz-padma', '2024-2025', VALID_TABS), 'auditor-report');
  });

  it('falls back to legacy businessId-only key when no year-scoped entry exists', () => {
    const legacyMap = { 'biz-padma': 'changes-in-equity' };
    assert.equal(getLastAuditedTabScoped(legacyMap, 'biz-padma', '2026-2027', VALID_TABS), 'changes-in-equity');

    const migrated = setLastAuditedTabScoped(
      legacyMap,
      'biz-padma',
      '2026-2027',
      'auditor-report',
      VALID_TABS,
    );
    assert.equal(getLastAuditedTabScoped(migrated, 'biz-padma', '2026-2027', VALID_TABS), 'auditor-report');
    assert.equal(getLastAuditedTabScoped(migrated, 'biz-padma', '2025-2026', VALID_TABS), 'changes-in-equity');
  });

  it('ignores unknown/non-audited tab ids', () => {
    const initial = { 'biz-padma::2026-2027': 'income-statement' };
    const afterInvalid = setLastAuditedTabScoped(
      initial,
      'biz-padma',
      '2026-2027',
      'income-computation',
      VALID_TABS,
    );
    assert.deepEqual(afterInvalid, initial);
  });
});
