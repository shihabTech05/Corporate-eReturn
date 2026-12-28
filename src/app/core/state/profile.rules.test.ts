import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { defaultTaxpayerProfile, getInitials, validateProfile } from './profile.rules';

describe('profile.rules', () => {
  it('validates the default taxpayer profile as valid', () => {
    const def = defaultTaxpayerProfile();
    const res = validateProfile(def);
    assert.equal(res.isValid, true);
    assert.deepEqual(res.errors, {});
  });

  it('rejects malformed email, mobile, eTIN, and blank fields', () => {
    const res = validateProfile({
      displayName: 'A',
      designation: '',
      email: 'not-an-email',
      mobile: '0191234',
      eTin: '12345abc',
    });
    assert.equal(res.isValid, false);
    assert.ok(res.errors.displayName);
    assert.ok(res.errors.designation);
    assert.ok(res.errors.email);
    assert.ok(res.errors.mobile);
    assert.ok(res.errors.eTin);
  });

  it('computes initials accurately', () => {
    assert.equal(getInitials('Nasim Rahman'), 'NR');
    assert.equal(getInitials('Padma'), 'PA');
    assert.equal(getInitials(''), 'ER');
  });
});
