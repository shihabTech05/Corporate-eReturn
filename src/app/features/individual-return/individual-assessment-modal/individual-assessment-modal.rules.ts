import {
  INDIVIDUAL_INCOME_HEAD_DEFS,
  INDIVIDUAL_REGULAR_STORAGE_KEY,
  IndividualIncomeHeadKey,
} from '../individual-revised-return.rules';

export type IndividualReturnScheme = 'Self' | 'Normal';
export type IndividualIncomePeriodType = 'July-June' | 'January-December' | 'Custom';
export type IndividualResidentStatus = 'Resident' | 'Non Resident';
export type IndividualNonResidentNationality = '' | 'Bangladeshi' | 'Foreign';
export type YesNoChoice = 'Yes' | 'No';
export type MaybeYesNoChoice = '' | YesNoChoice;

export const INDIVIDUAL_LOCATION_OPTIONS: readonly string[] = [
  'Dhaka North City Corporation',
  'Dhaka South City Corporation',
  'Chattogram City Corporation',
  'Other City Corporation',
  'Any Other Area',
];

export const INDIVIDUAL_COUNTRY_OPTIONS: readonly string[] = [
  'United States of America',
  'United Kingdom',
  'Canada',
  'Australia',
  'United Arab Emirates',
  'Saudi Arabia',
  'Qatar',
  'Kuwait',
  'Oman',
  'Malaysia',
  'Singapore',
  'Japan',
  'Germany',
  'France',
  'Italy',
  'India',
  'Other',
];

export const INDIVIDUAL_IT10B_QUESTIONS: ReadonlyArray<{
  readonly key:
    | 'it10bGrossWealth'
    | 'it10bMotorCar'
    | 'it10bOffshoreProperty'
    | 'it10bShareholderDirector'
    | 'it10bHouseProperty';
  readonly label: string;
}> = [
  { key: 'it10bGrossWealth', label: 'Gross wealth over BDT 50,00,000' },
  { key: 'it10bMotorCar', label: 'Own a motor car' },
  { key: 'it10bOffshoreProperty', label: 'Own offshore property' },
  { key: 'it10bShareholderDirector', label: 'Shareholder / Director of a company' },
  { key: 'it10bHouseProperty', label: 'Own any house property' },
];

export interface IndividualAssessmentFormState {
  scheme: '' | IndividualReturnScheme;
  year: string;
  period: '' | IndividualIncomePeriodType;
  from: string;
  to: string;
  taxpayerName: string;
  tin: string;
  resident: '' | IndividualResidentStatus;
  location: string;
  country: string;
  nonResidentNationality: IndividualNonResidentNationality;
  womanOrSenior65: boolean;
  freedomFighter: boolean;
  disabilityOrThirdGender: boolean;
  guardianOfDisabled: boolean;
  guardianDisabledDependents: number;
  isNewTaxpayer: boolean;
  taxable: MaybeYesNoChoice;
  heads: IndividualIncomeHeadKey[];
  firm: boolean;
  aop: boolean;
  spouseMinor: boolean;
  foreign: boolean;
  voluntary: boolean;
  exempt: MaybeYesNoChoice;
  investmentRebateClaim: MaybeYesNoChoice;
  donation6: MaybeYesNoChoice;
  it10bGrossWealth: MaybeYesNoChoice;
  it10bMotorCar: MaybeYesNoChoice;
  it10bOffshoreProperty: MaybeYesNoChoice;
  it10bShareholderDirector: MaybeYesNoChoice;
  it10bHouseProperty: MaybeYesNoChoice;
}

export interface IndividualAssessmentValidationResult {
  readonly valid: boolean;
  readonly errors: Readonly<Record<string, string>>;
}

export type IndividualRegularLandingStep = 'assessment' | 'income' | 'rebate' | 'return';

export interface CommitIndividualAssessmentResult {
  readonly ok: boolean;
  readonly contextKey?: string;
  readonly landingStep?: IndividualRegularLandingStep;
  readonly error?: string;
}

const VALID_HEAD_SET = new Set<string>(INDIVIDUAL_INCOME_HEAD_DEFS.map((d) => d.key));

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function formatIndividualDisplayDate(iso: string): string {
  if (!isValidIsoDate(iso)) {
    return iso || 'Not set';
  }
  const [y, m, d] = iso.split('-');
  return `${d}-${m}-${y}`;
}

export function computeIndividualPeriodDates(
  assessmentYear: string,
  period: '' | IndividualIncomePeriodType,
  currentFrom?: string,
  currentTo?: string,
): { readonly from: string; readonly to: string } {
  if (!period) {
    return { from: '', to: '' };
  }
  const startYear = Number(String(assessmentYear || '2026-2027').slice(0, 4));
  const safeYear = Number.isFinite(startYear) && startYear >= 2000 ? startYear : 2026;
  if (period === 'July-June') {
    return { from: `${safeYear - 1}-07-01`, to: `${safeYear}-06-30` };
  }
  if (period === 'January-December') {
    return { from: `${safeYear - 1}-01-01`, to: `${safeYear - 1}-12-31` };
  }
  return {
    from: currentFrom && isValidIsoDate(currentFrom) ? currentFrom : '',
    to: currentTo && isValidIsoDate(currentTo) ? currentTo : '',
  };
}

/**
 * Starts a clean Individual Assessment draft for progressive disclosure:
 * only fixed/pre-known fields (scheme, year, active TIN/name) are populated;
 * dependent sections stay hidden until the user explicitly chooses their option.
 */
export function createDefaultIndividualAssessmentForm(
  assessmentYear: string,
  options?: { taxpayerName?: string | null; tin?: string | null },
): IndividualAssessmentFormState {
  const cleanTin = String(options?.tin ?? '').replace(/\D/g, '').slice(0, 12);
  return {
    scheme: 'Self',
    year: assessmentYear,
    period: '',
    from: '',
    to: '',
    taxpayerName: String(options?.taxpayerName ?? '').trim(),
    tin: cleanTin,
    resident: '',
    location: '',
    country: '',
    nonResidentNationality: '',
    womanOrSenior65: false,
    freedomFighter: false,
    disabilityOrThirdGender: false,
    guardianOfDisabled: false,
    guardianDisabledDependents: 1,
    isNewTaxpayer: false,
    taxable: '',
    heads: [],
    firm: false,
    aop: false,
    spouseMinor: false,
    foreign: false,
    voluntary: false,
    exempt: '',
    investmentRebateClaim: '',
    donation6: '',
    it10bGrossWealth: '',
    it10bMotorCar: '',
    it10bOffshoreProperty: '',
    it10bShareholderDirector: '',
    it10bHouseProperty: '',
  };
}

function readYesNoFromAssessment(
  assessment: Record<string, unknown>,
  key: string,
  fallback: MaybeYesNoChoice = '',
): MaybeYesNoChoice {
  const it10bMap =
    assessment['it10bAnswers'] && typeof assessment['it10bAnswers'] === 'object'
      ? (assessment['it10bAnswers'] as Record<string, unknown>)
      : null;
  const nested = it10bMap ? it10bMap[key] : undefined;
  if (nested === 'Yes' || nested === 'No' || nested === '') {
    return nested;
  }
  const direct = assessment[key];
  if (direct === 'Yes' || direct === true) return 'Yes';
  if (direct === 'No' || direct === false) return 'No';
  return fallback;
}

/** Keep the original default context for the same taxpayer, but never reuse
 * another taxpayer's saved income/claims when starting this assessment. */
function resolveAssessmentContextKey(
  contexts: Record<string, Record<string, unknown>>,
  year: string,
  tin: string,
): string {
  const base = `individual|${year}`;
  const cleanTin = String(tin ?? '').replace(/\D/g, '');
  const tinOf = (key: string) => String(
    (contexts[key]?.['assessment'] as Record<string, unknown> | undefined)?.['tin'] ?? '',
  ).replace(/\D/g, '');
  if (cleanTin.length !== 12) return base;
  const scoped = `${base}|account-${cleanTin}`;
  if (contexts[scoped] && tinOf(scoped) === cleanTin) return scoped;
  const savedTin = tinOf(base);
  if (!savedTin || savedTin === cleanTin) return base;
  // The account-specific key is deterministic and resumes the same assessment.
  let key = scoped;
  let suffix = 2;
  while (contexts[key] && tinOf(key) !== cleanTin) key = `${scoped}-${suffix++}`;
  return key;
}

export function hydrateIndividualAssessmentFromStorage(
  storage: Pick<Storage, 'getItem'>,
  assessmentYear: string,
  options?: { taxpayerName?: string | null; tin?: string | null },
): {
  readonly form: IndividualAssessmentFormState;
  readonly hasExistingDraft: boolean;
} {
  const defaults = createDefaultIndividualAssessmentForm(assessmentYear, options);
  try {
    const raw = storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY);
    if (!raw) {
      return { form: defaults, hasExistingDraft: false };
    }
    const parsed = JSON.parse(raw) as {
      version?: number;
      contexts?: Record<string, Record<string, unknown>>;
    };
    if (parsed?.version !== 2 || !parsed.contexts || typeof parsed.contexts !== 'object') {
      return { form: defaults, hasExistingDraft: false };
    }
    const contextKey = resolveAssessmentContextKey(parsed.contexts, assessmentYear, options?.tin ?? '');
    const ctx = parsed.contexts[contextKey];
    if (!ctx || typeof ctx !== 'object') {
      return { form: defaults, hasExistingDraft: false };
    }
    const a =
      ctx['assessment'] && typeof ctx['assessment'] === 'object'
        ? (ctx['assessment'] as Record<string, unknown>)
        : {};
    const activeTin = String(options?.tin ?? '').replace(/\D/g, '').slice(0, 12);
    const savedTin = String(a['tin'] ?? '').replace(/\D/g, '').slice(0, 12);
    // Keep cross-TIN isolation: if saved draft explicitly belongs to a different 12-digit TIN, do not hydrate it into this user's form
    if (activeTin.length === 12 && savedTin.length === 12 && activeTin !== savedTin) {
      return { form: defaults, hasExistingDraft: false };
    }

    const periodRaw = String(a['period'] ?? '');
    const period: '' | IndividualIncomePeriodType =
      periodRaw === 'July-June' || periodRaw === 'January-December' || periodRaw === 'Custom'
        ? periodRaw
        : '';
    const computedDates = computeIndividualPeriodDates(
      assessmentYear,
      period,
      String(a['from'] ?? ''),
      String(a['to'] ?? ''),
    );
    const residentRaw = String(a['resident'] ?? '');
    const resident: '' | IndividualResidentStatus =
      residentRaw === 'Resident' || residentRaw === 'Non Resident' ? residentRaw : '';
    const headsRaw = Array.isArray(a['heads']) ? (a['heads'] as unknown[]) : null;
    const heads = headsRaw
      ? headsRaw.filter((k): k is IndividualIncomeHeadKey => typeof k === 'string' && VALID_HEAD_SET.has(k))
      : [];

    const depCount = Number(a['guardianDependentCount'] ?? a['guardianDisabledDependents']);
    const form: IndividualAssessmentFormState = {
      scheme: a['scheme'] === 'Normal' ? 'Normal' : a['scheme'] === 'Self' ? 'Self' : 'Self',
      year: assessmentYear,
      period,
      from: computedDates.from,
      to: computedDates.to,
      taxpayerName: String(a['taxpayerName'] ?? '').trim() || defaults.taxpayerName,
      tin: savedTin || defaults.tin,
      resident,
      location:
        resident === 'Resident' && typeof a['location'] === 'string'
          ? a['location'].trim()
          : '',
      country: resident === 'Non Resident' ? String(a['country'] ?? '').trim() : '',
      nonResidentNationality:
        resident === 'Non Resident' &&
        (a['nonResidentNationality'] === 'Bangladeshi' || a['nonResidentNationality'] === 'Foreign')
          ? a['nonResidentNationality']
          : '',
      womanOrSenior65: Boolean(a['womanOrSenior65']),
      freedomFighter: Boolean(a['freedomFighter']),
      disabilityOrThirdGender: Boolean(a['disabilityOrThirdGender']),
      guardianOfDisabled: Boolean(a['guardianOfDisabled']),
      guardianDisabledDependents: Number.isFinite(depCount) && depCount >= 1 ? Math.floor(depCount) : 1,
      isNewTaxpayer: Boolean(a['isNewTaxpayer']),
      taxable: a['taxable'] === 'No' ? 'No' : a['taxable'] === 'Yes' ? 'Yes' : '',
      heads,
      firm: Boolean(a['firm']),
      aop: Boolean(a['aop']),
      spouseMinor: Boolean(a['spouseMinor']),
      foreign: resident === 'Non Resident' ? false : Boolean(a['foreign']),
      voluntary: Boolean(a['voluntary']),
      exempt: a['exempt'] === 'Yes' ? 'Yes' : a['exempt'] === 'No' ? 'No' : '',
      investmentRebateClaim:
        a['investmentRebateClaim'] === 'Yes'
          ? 'Yes'
          : a['investmentRebateClaim'] === 'No'
            ? 'No'
            : '',
      donation6: a['donation6'] === 'Yes' ? 'Yes' : a['donation6'] === 'No' ? 'No' : '',
      it10bGrossWealth: readYesNoFromAssessment(a, 'it10bGrossWealth', ''),
      it10bMotorCar: readYesNoFromAssessment(a, 'it10bMotorCar', ''),
      it10bOffshoreProperty: readYesNoFromAssessment(a, 'it10bOffshoreProperty', ''),
      it10bShareholderDirector: readYesNoFromAssessment(a, 'it10bShareholderDirector', ''),
      it10bHouseProperty: readYesNoFromAssessment(a, 'it10bHouseProperty', ''),
    };
    return { form, hasExistingDraft: true };
  } catch {
    return { form: defaults, hasExistingDraft: false };
  }
}

export function validateIndividualAssessmentStep(
  step: 1 | 2 | 3,
  form: IndividualAssessmentFormState,
): IndividualAssessmentValidationResult {
  const errors: Record<string, string> = {};

  if (step === 1) {
    if (!form.scheme) {
      errors['scheme'] = 'Select a return scheme.';
    }
    if (!form.period) {
      errors['period'] = 'Select an income year period to continue.';
    } else if (!isValidIsoDate(form.from) || !isValidIsoDate(form.to) || form.from > form.to) {
      errors['period'] = 'Enter a valid income period (From date must be on or before To date).';
    }
  }

  if (step === 2) {
    const cleanTin = form.tin.replace(/\D/g, '');
    if (form.tin.trim() && cleanTin.length !== 12) {
      errors['tin'] = 'TIN must be exactly 12 digits (or leave blank).';
    }
    if (!form.resident) {
      errors['resident'] = 'Select your resident status.';
    } else if (form.resident === 'Non Resident') {
      if (!form.country.trim()) {
        errors['country'] = 'Select a country of residence for Non Resident status.';
      }
    } else if (!form.location.trim()) {
      errors['location'] = 'Select an assessment location.';
    }
  }

  if (step === 3) {
    if (form.taxable !== 'Yes' && form.taxable !== 'No') {
      errors['taxable'] = 'Answer whether you have any taxable income in the income year.';
    } else if (form.taxable === 'Yes') {
      const hasAnySource =
        form.heads.length > 0 ||
        form.firm ||
        form.aop ||
        form.spouseMinor ||
        (form.resident !== 'Non Resident' && form.foreign) ||
        form.voluntary;
      if (!hasAnySource) {
        errors['heads'] = 'Select at least one head of income or supplementary source.';
      }
    }
    if (form.exempt !== 'Yes' && form.exempt !== 'No') {
      errors['exempt'] = 'Answer whether you have tax-exempt income.';
    }
    if (form.investmentRebateClaim !== 'Yes' && form.investmentRebateClaim !== 'No') {
      errors['investmentRebateClaim'] = 'Answer whether you claim investment tax rebate.';
    }
    if (form.donation6 !== 'Yes' && form.donation6 !== 'No') {
      errors['donation6'] = 'Answer the Sixth Schedule Part 2 donation question.';
    }
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function isIndividualAssessmentStepComplete(
  step: 1 | 2 | 3,
  form: IndividualAssessmentFormState,
): boolean {
  return validateIndividualAssessmentStep(step, form).valid;
}

export function getCompletedIndividualAssessmentSteps(
  form: IndividualAssessmentFormState,
): readonly number[] {
  const done: number[] = [];
  if (isIndividualAssessmentStepComplete(1, form)) done.push(1);
  if (isIndividualAssessmentStepComplete(2, form)) done.push(2);
  if (isIndividualAssessmentStepComplete(3, form)) done.push(3);
  return done;
}

export function getMaxReachableIndividualAssessmentStep(
  form: IndividualAssessmentFormState,
): 1 | 2 | 3 | 4 {
  if (!isIndividualAssessmentStepComplete(1, form)) return 1;
  if (!isIndividualAssessmentStepComplete(2, form)) return 2;
  if (!isIndividualAssessmentStepComplete(3, form)) return 3;
  return 4;
}

export function areIndividualStep2ResidencyComplete(
  form: IndividualAssessmentFormState,
): boolean {
  if (form.resident === 'Resident') {
    return form.location.trim().length > 0;
  }
  if (form.resident === 'Non Resident') {
    return form.country.trim().length > 0;
  }
  return false;
}

export function isIndividualStep3TaxableComplete(
  form: IndividualAssessmentFormState,
): boolean {
  if (form.taxable === 'No') {
    return true;
  }
  if (form.taxable === 'Yes') {
    return (
      form.heads.length > 0 ||
      form.firm ||
      form.aop ||
      form.spouseMinor ||
      (form.resident !== 'Non Resident' && form.foreign) ||
      form.voluntary
    );
  }
  return false;
}

export function areCoreStep3DeclarationsAnswered(
  form: IndividualAssessmentFormState,
): boolean {
  const taxableOk = isIndividualStep3TaxableComplete(form);
  const exemptOk = form.exempt === 'Yes' || form.exempt === 'No';
  const rebateOk = form.investmentRebateClaim === 'Yes' || form.investmentRebateClaim === 'No';
  const donationOk = form.donation6 === 'Yes' || form.donation6 === 'No';
  return taxableOk && exemptOk && rebateOk && donationOk;
}

export function resolveIndividualLandingStep(
  form: IndividualAssessmentFormState,
): IndividualRegularLandingStep {
  if (form.taxable === 'Yes') {
    return 'income';
  }
  if (form.exempt === 'Yes') {
    return 'income';
  }
  if (form.investmentRebateClaim === 'Yes' || form.donation6 === 'Yes') {
    return 'rebate';
  }
  return 'income';
}

export function resolveInitialActiveIncomeHead(form: IndividualAssessmentFormState): string {
  if (form.taxable === 'Yes') {
    if (form.heads.length > 0) return form.heads[0];
    if (form.firm) return 'firm';
    if (form.aop) return 'aop';
    if (form.spouseMinor) return 'spouseMinor';
    if (form.resident !== 'Non Resident' && form.foreign) return 'foreign';
    if (form.voluntary) return 'voluntary';
  }
  if (form.exempt === 'Yes') {
    return 'exempt';
  }
  return 'employment';
}

export function commitIndividualAssessmentToStorage(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  form: IndividualAssessmentFormState,
  options?: { saveAsDraftOnly?: boolean; now?: Date },
): CommitIndividualAssessmentResult {
  const now = options?.now ?? new Date();
  const dates = computeIndividualPeriodDates(form.year, form.period, form.from, form.to);
  const cleanTin = form.tin.replace(/\D/g, '').slice(0, 12);
  const normalizedHeads = form.taxable === 'Yes' ? form.heads.filter((k) => VALID_HEAD_SET.has(k)) : [];
  const landingStep = resolveIndividualLandingStep(form);
  const activeIncome = resolveInitialActiveIncomeHead(form);

  try {
    const raw = storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY);
    let parsed: { version: 2; contexts: Record<string, Record<string, unknown>> };
    if (!raw) {
      parsed = { version: 2, contexts: {} };
    } else {
      const candidate = JSON.parse(raw) as {
        version?: number;
        contexts?: Record<string, Record<string, unknown>>;
      };
      if (
        candidate?.version !== 2 ||
        !candidate.contexts ||
        typeof candidate.contexts !== 'object' ||
        Array.isArray(candidate.contexts)
      ) {
        return {
          ok: false,
          error: 'Existing regular-return draft data is unreadable and was preserved untouched.',
        };
      }
      parsed = { version: 2, contexts: { ...candidate.contexts } };
    }

    const contextKey = resolveAssessmentContextKey(parsed.contexts, form.year, cleanTin);
    const existing =
      parsed.contexts[contextKey] && typeof parsed.contexts[contextKey] === 'object'
        ? { ...parsed.contexts[contextKey] }
        : {};
    const existingAssessment =
      existing['assessment'] && typeof existing['assessment'] === 'object'
        ? { ...(existing['assessment'] as Record<string, unknown>) }
        : {};

    const it10b = (v: MaybeYesNoChoice): '' | 'Yes' | 'No' =>
      v === 'Yes' ? 'Yes' : v === 'No' ? 'No' : '';
    const updatedAssessment: Record<string, unknown> = {
      ...existingAssessment,
      scheme: form.scheme || 'Self',
      year: form.year,
      period: form.period || existingAssessment['period'] || '',
      from: dates.from,
      to: dates.to,
      taxpayerName: form.taxpayerName.trim(),
      tin: cleanTin,
      resident: form.resident || existingAssessment['resident'] || '',
      location:
        form.resident === 'Resident'
          ? form.location
          : form.resident === 'Non Resident'
            ? existingAssessment['location'] ?? INDIVIDUAL_LOCATION_OPTIONS[0]
            : '',
      country: form.resident === 'Non Resident' ? form.country.trim() : '',
      nonResidentNationality: form.resident === 'Non Resident' ? form.nonResidentNationality : '',
      womanOrSenior65: form.womanOrSenior65,
      freedomFighter: form.freedomFighter,
      disabilityOrThirdGender: form.disabilityOrThirdGender,
      guardianOfDisabled: form.guardianOfDisabled,
      guardianDisabledDependents: form.guardianOfDisabled
        ? Math.max(1, Math.floor(form.guardianDisabledDependents || 1))
        : 1,
      guardianDependentCount: form.guardianOfDisabled
        ? Math.max(1, Math.floor(form.guardianDisabledDependents || 1))
        : 1,
      isNewTaxpayer: form.isNewTaxpayer,
      taxable: form.taxable || 'No',
      heads: normalizedHeads,
      firm: form.taxable === 'Yes' ? form.firm : false,
      aop: form.taxable === 'Yes' ? form.aop : false,
      spouseMinor: form.taxable === 'Yes' ? form.spouseMinor : false,
      foreign: form.taxable === 'Yes' && form.resident !== 'Non Resident' ? form.foreign : false,
      voluntary: form.taxable === 'Yes' ? form.voluntary : false,
      exempt: form.exempt || 'No',
      investmentRebateClaim: form.investmentRebateClaim || 'No',
      donation6: form.donation6 || 'No',
      it10bGrossWealth: form.it10bGrossWealth === 'Yes',
      it10bMotorCar: form.it10bMotorCar === 'Yes',
      it10bOffshoreProperty: form.it10bOffshoreProperty === 'Yes',
      it10bShareholderDirector: form.it10bShareholderDirector === 'Yes',
      it10bHouseProperty: form.it10bHouseProperty === 'Yes',
      it10bAnswers: {
        it10bGrossWealth: it10b(form.it10bGrossWealth),
        it10bMotorCar: it10b(form.it10bMotorCar),
        it10bOffshoreProperty: it10b(form.it10bOffshoreProperty),
        it10bShareholderDirector: it10b(form.it10bShareholderDirector),
        it10bHouseProperty: it10b(form.it10bHouseProperty),
      },
      assessmentModalCompleted: !options?.saveAsDraftOnly,
    };

    const existingEntries =
      existing['entries'] && typeof existing['entries'] === 'object'
        ? (existing['entries'] as Record<string, unknown>)
        : {
            employment: [],
            rent: [],
            agriculture: [],
            business: [],
            capitalGain: [],
            financialAssets: [],
            otherSources: [],
            firm: [],
            aop: [],
            spouseMinor: [],
            foreign: [],
            exempt: [],
            voluntary: [],
          };

    const updatedContext: Record<string, unknown> = {
      ...existing,
      assessment: updatedAssessment,
      entries: existingEntries,
      activeIncome:
        existing['activeIncome'] &&
        typeof existing['activeIncome'] === 'string' &&
        (normalizedHeads.includes(existing['activeIncome'] as IndividualIncomeHeadKey) ||
          (existing['activeIncome'] === 'exempt' && form.exempt === 'Yes'))
          ? existing['activeIncome']
          : activeIncome,
      lastStep: options?.saveAsDraftOnly
        ? (typeof existing['lastStep'] === 'string' ? existing['lastStep'] : 'assessment')
        : landingStep,
      localConfirmed: false,
      localConfirmedAt: '',
      updatedAt: now.toISOString(),
      updatedAtLabel: `Saved ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
    };

    parsed.contexts[contextKey] = updatedContext;
    storage.setItem(INDIVIDUAL_REGULAR_STORAGE_KEY, JSON.stringify(parsed));

    return { ok: true, contextKey, landingStep };
  } catch {
    return { ok: false, error: 'Could not save assessment.' };
  }
}

export function evaluateIndividualIt10bSummary(form: IndividualAssessmentFormState): {
  readonly it10bRequired: boolean;
  readonly it10bbRequired: boolean;
  readonly reasons: readonly string[];
} {
  const reasons: string[] = [];
  if (form.it10bGrossWealth === 'Yes') reasons.push('Gross wealth over BDT 50,00,000');
  if (form.it10bMotorCar === 'Yes') reasons.push('Own a motor car');
  if (form.it10bOffshoreProperty === 'Yes') reasons.push('Own offshore property');
  if (form.it10bShareholderDirector === 'Yes') reasons.push('Shareholder / Director');
  if (form.it10bHouseProperty === 'Yes') reasons.push('Own house property');
  return {
    it10bRequired: reasons.length > 0,
    it10bbRequired: form.taxable === 'Yes' || form.exempt === 'Yes',
    reasons,
  };
}

export function buildIndividualRegularLandingUrl(
  baseUri: string,
  prototypeFile: string,
  year: string,
  tin: string | null,
  landingStep: IndividualRegularLandingStep,
  contextKey?: string,
): string {
  const url = new URL(prototypeFile, baseUri);
  url.searchParams.set('context', 'individual');
  url.searchParams.set('year', year);
  const cleanTin = String(tin ?? '').replace(/\D/g, '');
  if (cleanTin.length === 12) {
    url.searchParams.set('tin', cleanTin);
  }
  url.searchParams.set('step', landingStep);
  const draftId = contextKey?.split('|')[2];
  if (draftId && /^[a-zA-Z0-9_-]{1,64}$/.test(draftId)) url.searchParams.set('draft', draftId);
  url.hash = '/regular';
  return url.toString();
}
