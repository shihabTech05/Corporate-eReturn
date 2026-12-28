import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getMaskedRegisteredPhone,
  isValidBdLocalMobile,
  normalizeBdLocalMobile,
  validateMobileChange,
  validateOtpCode,
  validateSignIn,
  validateSignUp,
  validateTinOnly,
} from './authValidation';

test('normalizeBdLocalMobile strips +880 or leading zero cleanly', () => {
  assert.equal(normalizeBdLocalMobile('+880 1712-345678'), '1712345678');
  assert.equal(normalizeBdLocalMobile('01812345678'), '1812345678');
  assert.equal(normalizeBdLocalMobile('1912345678'), '1912345678');
  assert.equal(isValidBdLocalMobile('01712345678'), true);
  assert.equal(isValidBdLocalMobile('1212345678'), false);
});

test('validateSignIn enforces 12-digit TIN and password length', () => {
  const bad = validateSignIn('1234', 'abc');
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.tin);
  assert.ok(bad.errors.password);

  const ok = validateSignIn('4829-1038-4756', 'secret123');
  assert.equal(ok.valid, true);
});

test('validateSignUp handles individual and company account types', () => {
  const indBad = validateSignUp({
    accountType: 'individual',
    tin: '99',
    companyTin: '',
    directorTin: '',
    mobile: '1100',
  });
  assert.equal(indBad.valid, false);
  assert.ok(indBad.errors.tin);
  assert.ok(indBad.errors.mobile);

  const compOk = validateSignUp({
    accountType: 'company',
    tin: '',
    companyTin: '123456789012',
    directorTin: '987654321098',
    mobile: '1711223344',
  });
  assert.equal(compOk.valid, true);
});

test('recovery, mobile change, masked phone, and OTP validators work', () => {
  assert.equal(validateTinOnly('482910384756').valid, true);
  assert.equal(validateTinOnly('123').valid, false);
  assert.equal(validateMobileChange('482910384756', '1812345678').valid, true);
  assert.equal(validateMobileChange('bad', 'bad').valid, false);
  assert.match(getMaskedRegisteredPhone('482910384756'), /^01\d\*{5}\d{3}$/);
  assert.equal(validateOtpCode('123456').valid, true);
  assert.equal(validateOtpCode('12a45').valid, false);
});
