import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateIncomeTaxEstimate,
  calculateTdsDeduction,
  normalizeTin,
  validateSupportTicket,
  validateTinRegistration,
  verifyPsrRecord,
} from './taxPortalLogic';

test('normalizeTin strips spaces and hyphens', () => {
  assert.equal(normalizeTin('4829-1038 4756'), '482910384756');
});

test('verifyPsrRecord rejects malformed TINs and returns matched demo record', () => {
  const invalid = verifyPsrRecord('12345', '2025-2026');
  assert.equal(invalid.valid, false);
  assert.match(invalid.error ?? '', /12 numeric digits/);

  const valid = verifyPsrRecord('4829-1038-4756', '2025-2026');
  assert.equal(valid.valid, true);
  assert.equal(valid.record?.taxpayerName, 'Tariqul Islam Chowdhury');

  const notFound = verifyPsrRecord('999999999999', '2025-2026');
  assert.equal(notFound.valid, false);
  assert.match(notFound.error ?? '', /No PSR record found/);
});

test('calculateIncomeTaxEstimate applies progressive slabs and minimum tax floor', () => {
  const exempt = calculateIncomeTaxEstimate(340000, 'general');
  assert.equal(exempt.totalTax, 0);
  assert.equal(exempt.minimumTaxApplied, false);

  const minTaxCase = calculateIncomeTaxEstimate(400000, 'general');
  // 50,000 taxable @ 5% = 2,500 -> minimum tax floor 5,000
  assert.equal(minTaxCase.totalTax, 5000);
  assert.equal(minTaxCase.minimumTaxApplied, true);

  const higherIncome = calculateIncomeTaxEstimate(950000, 'general');
  // 350k @ 0% = 0, 100k @ 5% = 5,000, 400k @ 10% = 40,000, 100k @ 15% = 15,000 => 60,000
  assert.equal(higherIncome.totalTax, 60000);
  assert.equal(higherIncome.minimumTaxApplied, false);

  const seniorWoman = calculateIncomeTaxEstimate(500000, 'woman_senior');
  // 400k @ 0%, 100k @ 5% = 5,000
  assert.equal(seniorWoman.exemptionThreshold, 400000);
  assert.equal(seniorWoman.totalTax, 5000);
});

test('calculateTdsDeduction applies 1.5x rate when TIN is absent', () => {
  const withTin = calculateTdsDeduction(100000, 10, true);
  assert.equal(withTin.ratePercent, 10);
  assert.equal(withTin.tdsAmount, 10000);
  assert.equal(withTin.netPayable, 90000);

  const withoutTin = calculateTdsDeduction(100000, 10, false);
  assert.equal(withoutTin.ratePercent, 15);
  assert.equal(withoutTin.tdsAmount, 15000);
  assert.equal(withoutTin.netPayable, 85000);
});

test('validateTinRegistration and validateSupportTicket enforce required formats', () => {
  const badTinReg = validateTinRegistration({
    fullName: 'Ab',
    nidNumber: '1234',
    mobileNumber: '02111111111',
    dateOfBirth: '',
  });
  assert.equal(badTinReg.valid, false);
  assert.ok(badTinReg.errors.fullName);
  assert.ok(badTinReg.errors.nidNumber);
  assert.ok(badTinReg.errors.mobileNumber);
  assert.ok(badTinReg.errors.dateOfBirth);

  const goodTinReg = validateTinRegistration({
    fullName: 'Rafiqul Islam',
    nidNumber: '1990261234567',
    mobileNumber: '01711223344',
    dateOfBirth: '1990-05-14',
  });
  assert.equal(goodTinReg.valid, true);

  const badTicket = validateSupportTicket({
    tin: '999',
    email: 'not-an-email',
    category: '',
    message: 'too short',
  });
  assert.equal(badTicket.valid, false);
  assert.ok(badTicket.errors.tin);
  assert.ok(badTicket.errors.email);
  assert.ok(badTicket.errors.category);
  assert.ok(badTicket.errors.message);
});
