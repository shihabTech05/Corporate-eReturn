import test from 'node:test';
import assert from 'node:assert/strict';
import {
  OTP_COUNTDOWN_SECONDS,
  formatOtpCountdown,
  getMaskedRegisteredPhone,
  isValidBdLocalMobile,
  normalizeBdLocalMobile,
  validateMobileChange,
  validateOtpCode,
  validateSignIn,
  validateSignUp,
  validateTinOnly,
} from './portal-auth.validation';

test('normalizeBdLocalMobile strips +880 or a leading zero cleanly', () => {
  assert.equal(normalizeBdLocalMobile('+880 1712-345678'), '1712345678');
  assert.equal(normalizeBdLocalMobile('01812345678'), '1812345678');
  assert.equal(normalizeBdLocalMobile('1912345678'), '1912345678');
  assert.equal(isValidBdLocalMobile('01712345678'), true);
  assert.equal(isValidBdLocalMobile('1212345678'), false);
});

test('validateSignIn allows empty or arbitrary inputs for frontend-only login', () => {
  const empty = validateSignIn('', '');
  assert.equal(empty.valid, true);
  assert.deepEqual(empty.errors, {});
  const arbitrary = validateSignIn('1234', 'abc');
  assert.equal(arbitrary.valid, true);
  assert.deepEqual(arbitrary.errors, {});
  assert.equal(validateSignIn('4829-1038-4756', 'secret123').valid, true);
});

test('validateSignUp handles individual and company account types', () => {
  const individual = validateSignUp({
    accountType: 'individual', tin: '99', companyTin: '', directorTin: '', mobile: '1100',
  });
  assert.equal(individual.valid, false);
  assert.ok(individual.errors.tin);
  assert.ok(individual.errors.mobile);
  assert.equal(validateSignUp({
    accountType: 'company', tin: '', companyTin: '123456789012',
    directorTin: '987654321098', mobile: '1711223344',
  }).valid, true);
});

test('recovery, mobile change, masked phone, and OTP validation remain supported', () => {
  assert.equal(validateTinOnly('482910384756').valid, true);
  assert.equal(validateTinOnly('123').valid, false);
  assert.equal(validateMobileChange('482910384756', '1812345678').valid, true);
  assert.equal(validateMobileChange('bad', 'bad').valid, false);
  assert.match(getMaskedRegisteredPhone('482910384756'), /^01\d\*{5}\d{3}$/);
  assert.equal(validateOtpCode('123456').valid, true);
  assert.equal(validateOtpCode('12a45').valid, false);
});

test('formatOtpCountdown formats mm:ss values and clamps negative inputs', () => {
  assert.equal(OTP_COUNTDOWN_SECONDS, 30);
  assert.equal(formatOtpCountdown(30), '00:30');
  assert.equal(formatOtpCountdown(9), '00:09');
  assert.equal(formatOtpCountdown(0), '00:00');
  assert.equal(formatOtpCountdown(-5), '00:00');
  assert.equal(formatOtpCountdown(75), '01:15');
});
