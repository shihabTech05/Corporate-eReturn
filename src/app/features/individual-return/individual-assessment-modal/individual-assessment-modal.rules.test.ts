import test from 'node:test';
import assert from 'node:assert/strict';
import {
  areCoreStep3DeclarationsAnswered,
  areIndividualStep2ResidencyComplete,
  buildIndividualRegularLandingUrl,
  commitIndividualAssessmentToStorage,
  computeIndividualPeriodDates,
  createDefaultIndividualAssessmentForm,
  getCompletedIndividualAssessmentSteps,
  getMaxReachableIndividualAssessmentStep,
  hydrateIndividualAssessmentFromStorage,
  isIndividualStep3TaxableComplete,
  validateIndividualAssessmentStep,
} from './individual-assessment-modal.rules';
import { INDIVIDUAL_REGULAR_STORAGE_KEY } from '../individual-revised-return.rules';

function makeMemoryStorage(initial: Record<string, string> = {}) {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, String(v));
    },
  };
}

test('computeIndividualPeriodDates computes July-June, January-December, and empty unselected state', () => {
  assert.deepEqual(computeIndividualPeriodDates('2026-2027', ''), { from: '', to: '' });
  assert.deepEqual(computeIndividualPeriodDates('2026-2027', 'July-June'), {
    from: '2025-07-01',
    to: '2026-06-30',
  });
  assert.deepEqual(computeIndividualPeriodDates('2026-2027', 'January-December'), {
    from: '2025-01-01',
    to: '2025-12-31',
  });
  assert.deepEqual(
    computeIndividualPeriodDates('2026-2027', 'Custom', '2025-04-01', '2026-03-31'),
    { from: '2025-04-01', to: '2026-03-31' },
  );
});

test('fresh assessment form starts progressively unselected and gates steps strictly', () => {
  const form = createDefaultIndividualAssessmentForm('2026-2027', {
    taxpayerName: 'Rahim Uddin',
    tin: '482910374651',
  });

  // Step 1 blocked until income year period is picked
  assert.equal(validateIndividualAssessmentStep(1, form).valid, false);
  assert.equal(getMaxReachableIndividualAssessmentStep(form), 1);
  assert.deepEqual(getCompletedIndividualAssessmentSteps(form), []);

  // Complete Step 1 -> unlocks Step 2 (NOT Step 3)
  form.period = 'July-June';
  form.from = '2025-07-01';
  form.to = '2026-06-30';
  assert.equal(validateIndividualAssessmentStep(1, form).valid, true);
  assert.equal(getMaxReachableIndividualAssessmentStep(form), 2);
  assert.equal(validateIndividualAssessmentStep(2, form).valid, false);

  // Non-resident without country stays blocked
  assert.equal(areIndividualStep2ResidencyComplete(form), false);
  form.resident = 'Non Resident';
  assert.equal(areIndividualStep2ResidencyComplete(form), false);
  assert.equal(validateIndividualAssessmentStep(2, form).valid, false);
  form.country = 'United Kingdom';
  assert.equal(areIndividualStep2ResidencyComplete(form), true);
  assert.equal(validateIndividualAssessmentStep(2, form).valid, true);
  assert.equal(getMaxReachableIndividualAssessmentStep(form), 3);

  // Resident without location stays blocked
  form.resident = 'Resident';
  form.location = '';
  assert.equal(areIndividualStep2ResidencyComplete(form), false);
  assert.equal(validateIndividualAssessmentStep(2, form).valid, false);
  form.location = 'Dhaka North City Corporation';
  assert.equal(areIndividualStep2ResidencyComplete(form), true);
  assert.equal(validateIndividualAssessmentStep(2, form).valid, true);

  // Invalid TIN blocks Step 2
  form.tin = '12345';
  assert.equal(validateIndividualAssessmentStep(2, form).valid, false);
  form.tin = '482910374651';
  assert.equal(validateIndividualAssessmentStep(2, form).valid, true);

  // Step 3 blocked until all core Yes/No declarations are answered AND if taxable=Yes at least 1 head selected
  assert.equal(isIndividualStep3TaxableComplete(form), false);
  assert.equal(areCoreStep3DeclarationsAnswered(form), false);
  assert.equal(validateIndividualAssessmentStep(3, form).valid, false);
  form.taxable = 'Yes';
  assert.equal(isIndividualStep3TaxableComplete(form), false);
  form.exempt = 'No';
  form.investmentRebateClaim = 'No';
  form.donation6 = 'No';
  assert.equal(areCoreStep3DeclarationsAnswered(form), false);
  assert.equal(validateIndividualAssessmentStep(3, form).valid, false); // zero heads!

  form.heads = ['employment'];
  assert.equal(isIndividualStep3TaxableComplete(form), true);
  assert.equal(areCoreStep3DeclarationsAnswered(form), true);
  assert.equal(validateIndividualAssessmentStep(3, form).valid, true);
  assert.equal(getMaxReachableIndividualAssessmentStep(form), 4);
  assert.deepEqual(getCompletedIndividualAssessmentSteps(form), [1, 2, 3]);
});

test('commitIndividualAssessmentToStorage preserves existing income entries and writes normalized assessment + landing step', () => {
  const storage = makeMemoryStorage({
    [INDIVIDUAL_REGULAR_STORAGE_KEY]: JSON.stringify({
      version: 2,
      contexts: {
        'individual|2026-2027': {
          lastStep: 'assessment',
          entries: {
            employment: [{ id: 'emp-1', type: 'Private Sector', basicSalary: 600000 }],
          },
          payment: { taxRegular: 25000 },
        },
      },
    }),
  });

  const form = createDefaultIndividualAssessmentForm('2026-2027', {
    taxpayerName: 'Rahim Uddin',
    tin: '482910374651',
  });
  form.period = 'July-June';
  form.from = '2025-07-01';
  form.to = '2026-06-30';
  form.resident = 'Resident';
  form.location = 'Dhaka North City Corporation';
  form.taxable = 'Yes';
  form.heads = ['employment', 'rent'];
  form.exempt = 'No';
  form.investmentRebateClaim = 'Yes';
  form.donation6 = 'No';
  form.it10bMotorCar = 'Yes';

  const res = commitIndividualAssessmentToStorage(storage, form, {
    now: new Date('2026-12-31T10:00:00.000Z'),
  });
  assert.equal(res.ok, true);
  assert.equal(res.contextKey, 'individual|2026-2027');
  assert.equal(res.landingStep, 'income');

  const stored = JSON.parse(storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY)!) as {
    contexts: Record<string, Record<string, unknown>>;
  };
  const ctx = stored.contexts['individual|2026-2027'];
  assert.equal(ctx['lastStep'], 'income');
  assert.equal(((ctx['entries'] as Record<string, unknown[]>)['employment'] ?? []).length, 1);
  assert.equal((ctx['assessment'] as Record<string, unknown>)['investmentRebateClaim'], 'Yes');
  assert.equal((ctx['assessment'] as Record<string, unknown>)['it10bMotorCar'], true);

  // Re-hydrating recovers all saved values cleanly
  const hydrated = hydrateIndividualAssessmentFromStorage(storage, '2026-2027', {
    tin: '482910374651',
  });
  assert.equal(hydrated.hasExistingDraft, true);
  assert.equal(hydrated.form.period, 'July-June');
  assert.equal(hydrated.form.resident, 'Resident');
  assert.deepEqual(hydrated.form.heads, ['employment', 'rent']);
  assert.equal(hydrated.form.investmentRebateClaim, 'Yes');
  assert.equal(hydrated.form.it10bMotorCar, 'Yes');

  // Another taxpayer's TIN must NOT hydrate this draft
  const otherTin = hydrateIndividualAssessmentFromStorage(storage, '2026-2027', {
    tin: '999988887777',
  });
  assert.equal(otherTin.hasExistingDraft, false);
  assert.equal(otherTin.form.tin, '999988887777');
});

test('buildIndividualRegularLandingUrl encodes context, year, tin, and landing step cleanly', () => {
  const url = buildIndividualRegularLandingUrl(
    'http://localhost:3000/home',
    'corporate-ereturn-interactive-prototype-rev10.html',
    '2026-2027',
    '482910374651',
    'income',
  );
  const parsed = new URL(url);
  assert.equal(parsed.searchParams.get('context'), 'individual');
  assert.equal(parsed.searchParams.get('year'), '2026-2027');
  assert.equal(parsed.searchParams.get('tin'), '482910374651');
  assert.equal(parsed.searchParams.get('step'), 'income');
  assert.equal(parsed.hash, '#/regular');
});

test('Assessment start preserves a different TIN and hands the exact new context to the full return', () => {
  const old = { assessment: { tin: '111122223333' }, entries: { employment: [{ basicSalary: 1000000 }] }, payment: { advanceTax: 123 } };
  const storage = makeMemoryStorage({
    [INDIVIDUAL_REGULAR_STORAGE_KEY]: JSON.stringify({ version: 2, contexts: { 'individual|2026-2027': old } }),
  });
  const form = createDefaultIndividualAssessmentForm('2026-2027', { taxpayerName: 'Other taxpayer', tin: '999988887777' });
  form.taxable = 'Yes';
  form.heads = ['employment'];
  const result = commitIndividualAssessmentToStorage(storage, form);
  assert.equal(result.ok, true);
  assert.equal(result.contextKey, 'individual|2026-2027|account-999988887777');
  const stored = JSON.parse(storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY)!);
  assert.deepEqual(stored.contexts['individual|2026-2027'], old);
  assert.deepEqual(stored.contexts[result.contextKey!].entries.employment, []);
  assert.equal(stored.contexts[result.contextKey!].payment, undefined);
  const url = new URL(buildIndividualRegularLandingUrl('http://localhost/', 'return.html', form.year, form.tin, result.landingStep!, result.contextKey));
  assert.equal(url.searchParams.get('draft'), 'account-999988887777');
  assert.equal(url.searchParams.get('tin'), form.tin);
  assert.equal(hydrateIndividualAssessmentFromStorage(storage, form.year, { tin: form.tin }).hasExistingDraft, true);
});
