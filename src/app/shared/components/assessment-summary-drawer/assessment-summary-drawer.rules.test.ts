import test from 'node:test';
import assert from 'node:assert/strict';
import { buildAssessmentSummarySections } from './assessment-summary-drawer.rules';

test('buildAssessmentSummarySections formats individual resident assessment in read-only groups', () => {
  const sections = buildAssessmentSummarySections({
    context: 'individual',
    assessmentYear: '2026-2027',
    returnScheme: 'Self',
    incomeYearLabel: 'July-June',
    periodFrom: '2025-07-01',
    periodTo: '2026-06-30',
    residentStatus: 'Resident',
    location: 'Dhaka North City Corporation',
    taxpayerName: 'Nasim Rahman',
    tin: '482910374652',
    hasTaxableIncome: 'Yes',
    incomeHeads: ['Income from Employment', 'Income from Financial Assets'],
    extraFlags: ['Income from outside Bangladesh'],
    exemptIncome: 'No',
    rebateClaim: 'Yes',
    donationFlag: 'No',
  });

  assert.equal(sections.length, 3);
  assert.equal(sections[0].fields[3].value, '2025-07-01 to 2026-06-30');
  assert.equal(sections[1].fields[0].value, 'Nasim Rahman');
  assert.equal(sections[1].fields[3].label, 'Location');
  assert.equal(sections[1].fields[3].value, 'Dhaka North City Corporation');
  assert.equal(sections[2].fields[1].value, 'Income from Employment, Income from Financial Assets');
});

test('buildAssessmentSummarySections switches Location to Country of residence for Non Resident', () => {
  const sections = buildAssessmentSummarySections({
    context: 'individual',
    residentStatus: 'Non Resident',
    countryOfResidence: 'Canada',
    hasTaxableIncome: 'No',
    incomeHeads: [],
  });

  assert.equal(sections[1].fields[3].label, 'Country of residence');
  assert.equal(sections[1].fields[3].value, 'Canada');
  assert.equal(sections[2].fields[1].value, 'No taxable income declared');
});

test('buildAssessmentSummarySections handles corporate context with company classification', () => {
  const sections = buildAssessmentSummarySections({
    context: 'corporate',
    assessmentYear: '2026-2027',
    returnScheme: 'Corporate Tax',
    taxpayerName: 'Padma Textiles Ltd.',
    assesseeStatus: 'Company',
    companyType: 'Private Company',
    businessType: 'Manufacturing And Trading',
    location: 'City Corporation',
    hasTaxableIncome: 'Yes',
    incomeHeads: ['Income from Business'],
    exemptIncome: 'No',
    donationFlag: 'No',
  });

  assert.equal(sections[1].title, 'Entity & Classification');
  assert.equal(sections[1].fields.some((f) => f.label === 'Company type' && f.value === 'Private Company'), true);
});
