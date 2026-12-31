import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BusinessRecord } from './business.models.ts';
import {
  filterBusinesses,
  resolveActiveBusinessAfterDelete,
  resolveBusinessAuditStartDestination,
  validateBusinessForm,
} from './business.rules.ts';

const SAMPLE_LIST: readonly BusinessRecord[] = [
  {
    id: 'aci-plc',
    name: 'ACI PLC (consolidated)',
    categories: ['Manufacturing And Trading'],
    financialYearEnd: '2026-06-30',
    statementBasis: 'consolidated',
    hasSuppliedFinancialDataset: true,
    updatedAtLabel: 'Active draft',
  },
  {
    id: 'crown-cement',
    name: 'Crown Cement Annual Report',
    categories: ['Trading', 'Service', 'Bank And Finance', 'Manufacturing And Trading', 'Insurance'],
    financialYearEnd: '2026-06-30',
    statementBasis: 'consolidated',
    hasSuppliedFinancialDataset: false,
    updatedAtLabel: 'Local record',
  },
  {
    id: 'grameenphone',
    name: 'Grameenphone Ltd.',
    categories: ['Service'],
    financialYearEnd: '2026-06-30',
    statementBasis: 'separate',
    hasSuppliedFinancialDataset: false,
    updatedAtLabel: 'Local record',
  },
];

describe('business.rules: validateBusinessForm', () => {
  it('accepts a valid unique business with at least one category', () => {
    const result = validateBusinessForm(
      {
        name: 'Apex Footwear Ltd.',
        categories: ['Manufacturing And Trading'],
        financialYearEnd: '2026-06-30',
        statementBasis: 'separate',
      },
      SAMPLE_LIST
    );
    assert.equal(result.isValid, true);
    assert.equal(result.errors.name, null);
    assert.equal(result.errors.categories, null);
  });

  it('rejects duplicate names case-insensitively on create, but allows self on edit', () => {
    const createResult = validateBusinessForm(
      {
        name: '  aci plc (consolidated) ',
        categories: ['Trading'],
        financialYearEnd: '2026-06-30',
        statementBasis: 'consolidated',
      },
      SAMPLE_LIST,
      null
    );
    assert.equal(createResult.isValid, false);
    assert.match(createResult.errors.name ?? '', /already exists/i);

    const editSelf = validateBusinessForm(
      {
        name: 'ACI PLC (consolidated)',
        categories: ['Manufacturing And Trading', 'Trading'],
        financialYearEnd: '2026-06-30',
        statementBasis: 'consolidated',
      },
      SAMPLE_LIST,
      'aci-plc'
    );
    assert.equal(editSelf.isValid, true);
  });

  it('rejects empty name, missing categories, and invalid date', () => {
    const result = validateBusinessForm(
      {
        name: ' ',
        categories: [],
        financialYearEnd: 'invalid-date',
        statementBasis: 'separate',
      },
      SAMPLE_LIST
    );
    assert.equal(result.isValid, false);
    assert.ok(result.errors.name);
    assert.ok(result.errors.categories);
    assert.ok(result.errors.financialYearEnd);
  });
});

describe('business.rules: filterBusinesses & active deletion fallback', () => {
  it('filters by query across name and category tags', () => {
    assert.equal(filterBusinesses(SAMPLE_LIST, 'crown').length, 1);
    assert.equal(filterBusinesses(SAMPLE_LIST, 'insurance').length, 1);
    assert.equal(filterBusinesses(SAMPLE_LIST, '', 'Service').length, 2);
    assert.equal(filterBusinesses(SAMPLE_LIST, 'nonexistent').length, 0);
  });

  it('resolves next active business safely after deleting active or non-active record', () => {
    const withoutActive = SAMPLE_LIST.filter((b) => b.id !== 'aci-plc');
    assert.equal(
      resolveActiveBusinessAfterDelete(withoutActive, 'aci-plc', 'aci-plc'),
      'crown-cement'
    );

    const withoutOther = SAMPLE_LIST.filter((b) => b.id !== 'grameenphone');
    assert.equal(
      resolveActiveBusinessAfterDelete(withoutOther, 'grameenphone', 'aci-plc'),
      'aci-plc'
    );

    assert.equal(resolveActiveBusinessAfterDelete([], 'aci-plc', 'aci-plc'), null);
  });

  it('routes Audited Accounts start through assessment when incomplete or during guided selection flow', () => {
    assert.deepEqual(resolveBusinessAuditStartDestination(false, false), {
      path: '/regular-return',
      queryParams: { start: 'assessment' },
    });
    assert.deepEqual(resolveBusinessAuditStartDestination(false, true), {
      path: '/regular-return',
      queryParams: { start: 'assessment' },
    });
    assert.deepEqual(resolveBusinessAuditStartDestination(true, true), {
      path: '/regular-return',
      queryParams: {},
    });
    assert.deepEqual(resolveBusinessAuditStartDestination(true, false), {
      path: '/audited-accounts',
      queryParams: {},
    });
  });
});
