import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  defaultProfileForAccount,
  defaultTaxpayerProfile,
  getInitials,
  makeProfileStorageSlot,
  validateProfile,
} from './profile.rules';

describe('profile.rules', () => {
  it('validates the default taxpayer profile as valid', () => {
    const def = defaultTaxpayerProfile();
    const res = validateProfile(def);
    assert.equal(res.isValid, true);
    assert.deepEqual(res.errors, {});
  });

  it('rejects malformed email, mobile, eTIN, and blank fields for company accounts', () => {
    const res = validateProfile(
      {
        displayName: 'A',
        designation: '',
        email: 'not-an-email',
        mobile: '0191234',
        eTin: '12345abc',
      },
      'company',
    );
    assert.equal(res.isValid, false);
    assert.ok(res.errors.displayName);
    assert.ok(res.errors.designation);
    assert.ok(res.errors.email);
    assert.ok(res.errors.mobile);
    assert.ok(res.errors.eTin);
  });

  it('isolates Individual profile defaults with zero corporate Nasim Rahman or CFO leakage', () => {
    const ind = defaultProfileForAccount('individual', {
      taxpayerName: 'Tahmina Akter',
      taxpayerTin: '482910374652',
    });
    assert.equal(ind.displayName, 'Tahmina Akter');
    assert.equal(ind.eTin, '482910374652');
    assert.equal(ind.designation, '');
    assert.equal(ind.email, '');
    assert.equal(ind.mobile, '');
    assert.doesNotMatch(JSON.stringify(ind), /Nasim Rahman|Chief Financial Officer|padmatextiles/i);

    const validation = validateProfile(ind, 'individual');
    assert.equal(validation.isValid, true, 'Individual default profile validates without corporate designation or email/mobile');
    assert.deepEqual(validation.errors, {});
  });

  it('validates optional email and mobile for Individual only when populated and requires 12-digit eTIN', () => {
    const badInd = validateProfile(
      {
        displayName: 'Tahmina Akter',
        designation: '',
        email: 'bad-email',
        mobile: '1234',
        eTin: '123',
      },
      'individual',
    );
    assert.equal(badInd.isValid, false);
    assert.equal(badInd.errors.designation, undefined);
    assert.ok(badInd.errors.email);
    assert.ok(badInd.errors.mobile);
    assert.ok(badInd.errors.eTin);

    const goodInd = validateProfile(
      {
        displayName: 'Tahmina Akter',
        designation: '',
        email: 'tahmina@example.com',
        mobile: '01711223344',
        eTin: '482910374652',
      },
      'individual',
    );
    assert.equal(goodInd.isValid, true);
  });

  it('scopes profile storage slots separately by account type and Individual TIN', () => {
    const compSlot = makeProfileStorageSlot('company', null);
    const indSlotA = makeProfileStorageSlot('individual', '482910374652');
    const indSlotB = makeProfileStorageSlot('individual', '222233334444');
    assert.equal(compSlot, 'profile::company::default');
    assert.equal(indSlotA, 'profile::individual::482910374652');
    assert.equal(indSlotB, 'profile::individual::222233334444');
    assert.notEqual(compSlot, indSlotA);
    assert.notEqual(indSlotA, indSlotB);
  });

  it('computes initials accurately', () => {
    assert.equal(getInitials('Nasim Rahman'), 'NR');
    assert.equal(getInitials('Padma'), 'PA');
    assert.equal(getInitials(''), 'ER');
  });
});
