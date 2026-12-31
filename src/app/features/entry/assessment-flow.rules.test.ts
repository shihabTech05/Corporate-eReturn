import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  AssessmentFormSnapshot,
  formatReadableDate,
  getAssessmentStepMeta,
  getCompletedCorporateAssessmentSteps,
  getMaxReachableCorporateAssessmentStep,
  getTerminologyForBusinessType,
  isAssessmentDraftDirty,
  isAssessmentReady,
  isCorporateStatusSectionReady,
  isCorporateTaxableStageReady,
  resolveAuditedAccountsDestination,
  validateAllAssessmentSteps,
  validateAssessmentStep,
} from './assessment-flow.rules';
import type { AssessmentDraft } from '../../core/state/shell-state.service';

const VALID_BASE: AssessmentFormSnapshot = {
  periodPreset: 'july-june',
  incomeFromDate: '2025-07-01',
  incomeToDate: '2026-06-30',
  assesseeStatus: 'Company',
  isPublicCompany: true,
  businessLocation: 'City Corporation',
  businessType: 'Manufacturing And Trading',
  hasTaxableIncome: 'yes',
  incomeHeads: ['Income from Business'],
  incomeSourceFlags: [],
  incomeSources: '',
  isFullyTaxExempt: 'no',
  taxExemptDescription: '',
  hasCsrDonation: 'no',
  csrDonationDescription: '',
};

describe('assessment-flow.rules', () => {
  it('requires a confirmed, valid assessment and preserves legacy drafts for review', () => {
    const draft: AssessmentDraft = {
      ...VALID_BASE, businessId: 'padma', assessmentYear: '2026-2027',
      completed: true, appliedBusinessType: 'Manufacturing And Trading', updatedAtLabel: 'Saved',
    };
    assert.equal(isAssessmentReady(draft), true);
    assert.equal(isAssessmentReady({ ...draft, completed: false }), false);
    assert.equal(isAssessmentReady({ ...draft, businessType: undefined }), false);
    assert.equal(isAssessmentReady({ ...draft, businessType: 'Service' }), false);
    assert.equal(isAssessmentReady({ ...draft, incomeToDate: '2024-01-01' }), false);
    assert.equal(isAssessmentReady(null), false);
  });
  it('validates dates and From <= To on Step 1', () => {
    assert.deepEqual(validateAssessmentStep(1, VALID_BASE), {});

    const reversed = validateAssessmentStep(1, {
      ...VALID_BASE,
      periodPreset: 'custom',
      incomeFromDate: '2026-08-01',
      incomeToDate: '2026-06-30',
    });
    assert.ok(reversed['incomeToDate']);

    const badDate = validateAssessmentStep(1, {
      ...VALID_BASE,
      periodPreset: 'custom',
      incomeFromDate: '2026-02-30',
    });
    assert.ok(badDate['incomeFromDate']);
  });

  it('validates assessee status and location on Step 2', () => {
    assert.deepEqual(validateAssessmentStep(2, VALID_BASE), {});

    const missing = validateAssessmentStep(2, {
      ...VALID_BASE,
      assesseeStatus: '',
      businessLocation: '',
    });
    assert.ok(missing['assesseeStatus']);
    assert.ok(missing['businessLocation']);
    assert.ok(validateAssessmentStep(2, { ...VALID_BASE, businessType: '' })['businessType']);
  });

  it('requires at least one head or source flag when taxable income is Yes', () => {
    const emptyYes = validateAssessmentStep(3, {
      ...VALID_BASE,
      hasTaxableIncome: 'yes',
      incomeHeads: [],
      incomeSourceFlags: [],
    });
    assert.ok(emptyYes['incomeHeads']);

    const sourceOnly = validateAssessmentStep(3, {
      ...VALID_BASE,
      hasTaxableIncome: 'yes',
      incomeHeads: [],
      incomeSourceFlags: ['Any income from JV'],
    });
    assert.deepEqual(sourceOnly, {});

    const validNo = validateAssessmentStep(3, {
      ...VALID_BASE,
      hasTaxableIncome: 'no',
      incomeHeads: [],
      incomeSourceFlags: [],
    });
    assert.deepEqual(validNo, {});
  });

  it('reports the first invalid step when validating all steps', () => {
    const ok = validateAllAssessmentSteps(VALID_BASE);
    assert.equal(ok.valid, true);
    assert.equal(ok.firstInvalidStep, null);

    const invalidStep2 = validateAllAssessmentSteps({
      ...VALID_BASE,
      businessLocation: '',
      hasTaxableIncome: '',
    });
    assert.equal(invalidStep2.valid, false);
    assert.equal(invalidStep2.firstInvalidStep, 2);
  });

  it('detects dirty changes accurately regardless of array ordering', () => {
    const sameReordered: AssessmentFormSnapshot = {
      ...VALID_BASE,
      incomeHeads: ['Income from Rent', 'Income from Business'],
    };
    const baselineMulti: AssessmentFormSnapshot = {
      ...VALID_BASE,
      incomeHeads: ['Income from Business', 'Income from Rent'],
    };
    assert.equal(isAssessmentDraftDirty(baselineMulti, sameReordered), false);
    assert.equal(
      isAssessmentDraftDirty(VALID_BASE, { ...VALID_BASE, isPublicCompany: false }),
      true,
    );
    assert.equal(isAssessmentDraftDirty(VALID_BASE, { ...VALID_BASE, businessType: 'Service' }), true);
  });

  it('returns expected step labels, titles, progress percentages, and readable dates', () => {
    assert.deepEqual(getAssessmentStepMeta(1), {
      stepLabel: 'Tax assessment · Step 1 of 3',
      title: 'Assessment information',
      progressPercent: 33,
    });
    assert.deepEqual(getAssessmentStepMeta(2), {
      stepLabel: 'Tax assessment · Step 2 of 3',
      title: 'Status of assessee',
      progressPercent: 67,
    });
    assert.deepEqual(getAssessmentStepMeta(3), {
      stepLabel: 'Tax assessment · Step 3 of 3',
      title: 'Heads of income',
      progressPercent: 100,
    });
    assert.equal(formatReadableDate('2025-07-01'), '01 Jul 2025');
  });

  it('maps all five business types to income statement terminology', () => {
    assert.equal(getTerminologyForBusinessType('Service').revenueLabel, 'Service income');
    assert.equal(getTerminologyForBusinessType('Service').costOfSalesLabel, 'Cost of services');
    assert.equal(getTerminologyForBusinessType('Trading').revenueLabel, 'Sales Revenue');
    assert.equal(getTerminologyForBusinessType('Bank And Finance').revenueLabel, 'Interest Income');
    assert.equal(getTerminologyForBusinessType('Insurance').revenueLabel, 'Gross Premium Income');
    assert.equal(getTerminologyForBusinessType('Manufacturing And Trading').revenueLabel, 'Revenue');
  });

  it('routes incomplete Audited Accounts launches to /regular-return?start=assessment and completed ones to saved journey', () => {
    assert.deepEqual(resolveAuditedAccountsDestination(false, 'auditor-report'), {
      path: '/regular-return',
      queryParams: { start: 'assessment' },
    });
    assert.deepEqual(resolveAuditedAccountsDestination(true, 'assessment'), {
      path: '/audited-accounts',
      queryParams: { tab: 'auditor-report' },
    });
    assert.deepEqual(resolveAuditedAccountsDestination(true, 'changes-in-equity'), {
      path: '/audited-accounts',
      queryParams: { tab: 'changes-in-equity' },
    });
    assert.deepEqual(resolveAuditedAccountsDestination(true, 'appendix-10'), {
      path: '/income-computation',
      queryParams: { tab: 'appendix-10', journey: '1' },
    });
  });

  it('tracks corporate progressive gating across steps 1-4', () => {
    const empty: AssessmentFormSnapshot = {
      periodPreset: '',
      incomeFromDate: '',
      incomeToDate: '',
      assesseeStatus: '',
      isPublicCompany: false,
      companyTypeSelected: false,
      businessLocation: '',
      businessType: '',
      hasTaxableIncome: '',
      incomeHeads: [],
      incomeSourceFlags: [],
      incomeSources: '',
      isFullyTaxExempt: '',
      taxExemptDescription: '',
      hasCsrDonation: '',
      csrDonationDescription: '',
    };
    assert.deepEqual(getCompletedCorporateAssessmentSteps(empty), []);
    assert.equal(getMaxReachableCorporateAssessmentStep(empty), 1);
    assert.equal(isCorporateStatusSectionReady(empty), false);
    assert.equal(isCorporateTaxableStageReady(empty), false);

    assert.equal(
      isCorporateStatusSectionReady({ ...empty, assesseeStatus: 'Company', companyTypeSelected: false }),
      false,
    );
    assert.equal(
      isCorporateStatusSectionReady({ ...empty, assesseeStatus: 'Company', companyTypeSelected: true }),
      true,
    );
    assert.equal(
      isCorporateStatusSectionReady({ ...empty, assesseeStatus: 'Firm', companyTypeSelected: false }),
      true,
    );

    assert.deepEqual(getCompletedCorporateAssessmentSteps(VALID_BASE), [1, 2, 3]);
    assert.equal(getMaxReachableCorporateAssessmentStep(VALID_BASE), 4);
  });
});
