import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SIGN_IN_DEMO_ACCOUNTS,
  findDemoAccountByTin,
  resolveSignInAccountPayload,
} from './portal-demo-accounts.rules';

describe('portal-demo-accounts.rules', () => {
  it('provides exactly 2 distinct demo accounts (Individual and Company) with valid 12-digit TINs', () => {
    assert.equal(SIGN_IN_DEMO_ACCOUNTS.length, 2);
    const individual = SIGN_IN_DEMO_ACCOUNTS.find((a) => a.accountType === 'individual');
    const company = SIGN_IN_DEMO_ACCOUNTS.find((a) => a.accountType === 'company');
    assert.ok(individual, 'Individual demo account exists');
    assert.ok(company, 'Company demo account exists');
    assert.match(individual.tin, /^\d{12}$/);
    assert.match(company.tin, /^\d{12}$/);
    assert.match(company.directorTin ?? '', /^\d{12}$/);
    assert.notEqual(individual.tin, company.tin);
  });

  it('finds demo account by raw or formatted TIN', () => {
    const individual = SIGN_IN_DEMO_ACCOUNTS[0];
    const company = SIGN_IN_DEMO_ACCOUNTS[1];
    assert.equal(findDemoAccountByTin(individual.tin)?.id, 'individual');
    assert.equal(findDemoAccountByTin(individual.formattedTin)?.id, 'individual');
    assert.equal(findDemoAccountByTin(company.tin)?.id, 'company');
    assert.equal(findDemoAccountByTin('222233334444'), null);
    assert.equal(findDemoAccountByTin(''), null);
  });

  it('resolves Individual demo TIN to full Individual session payload', () => {
    const payload = resolveSignInAccountPayload('482910374652', 'individual');
    assert.deepEqual(payload, {
      accountType: 'individual',
      taxpayerTin: '482910374652',
      taxpayerName: 'Nasim Rahman',
    });
  });

  it('resolves Company demo TIN to full Company session payload including directorTin and companyId', () => {
    const payload = resolveSignInAccountPayload('819203746512', 'company');
    assert.deepEqual(payload, {
      accountType: 'company',
      taxpayerName: 'Padma Textiles Ltd.',
      companyTin: '819203746512',
      directorTin: '482910374652',
      companyId: 'biz-padma',
    });
  });

  it('resolves arbitrary custom 12-digit TIN to Individual account cleanly', () => {
    const payload = resolveSignInAccountPayload('222233334444', null);
    assert.deepEqual(payload, {
      accountType: 'individual',
      taxpayerTin: '222233334444',
    });
  });

  it('handles empty TIN submission without error', () => {
    const payload = resolveSignInAccountPayload('', null);
    assert.deepEqual(payload, {
      accountType: 'individual',
      taxpayerTin: undefined,
    });
  });
});
