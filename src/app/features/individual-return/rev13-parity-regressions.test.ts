import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import vm from 'node:vm';

import { validateProfile } from '../../core/state/profile.rules';
import {
  getHistoricalSnapshotsOrdered,
  seedIndividualHistoricalFixtureForDemo,
} from './individual-historical-fixture.rules';
import {
  computeIndividualAssessmentYearTax,
  computeIndividualRentStatutoryDeductions,
} from './individual-tax-computation.rules';
import { validateLinkedRevisionCopyReadiness } from './individual-revised-return.rules';
import { buildUnifiedIndividualLedgerRows } from './payment-transaction-history.rules';

const REV10_PATH = 'public/corporate-ereturn-interactive-prototype-rev10.html';

function loadRev10Sandbox(initialState: Record<string, unknown>) {
  const html = readFileSync(REV10_PATH, 'utf8');
  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>\s*<\/body>/);
  assert.ok(scriptMatch, 'Rev10 inline script must exist');
  const scriptSrc = scriptMatch[1].replace(/applyRoute\(location\.hash,\s*true\);\s*$/, '');

  const memory = new Map<string, string>();
  const noopEl = () => ({
    innerHTML: '',
    textContent: '',
    value: '',
    style: {},
    dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    setAttribute() {},
    getAttribute: () => null,
    removeAttribute() {},
    addEventListener() {},
    querySelector: () => null,
    querySelectorAll: () => [],
    focus() {},
    scrollIntoView() {},
    closest: () => null,
  });

  const ctx: Record<string, unknown> = {
    console,
    Math,
    Date,
    JSON,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Set,
    Map,
    RegExp,
    Error,
    URL,
    URLSearchParams,
    encodeURIComponent,
    decodeURIComponent,
    setTimeout: () => 0,
    clearTimeout: () => {},
    localStorage: {
      getItem: (k: string) => memory.get(k) ?? null,
      setItem: (k: string, v: string) => memory.set(k, String(v)),
      removeItem: (k: string) => memory.delete(k),
      get length() {
        return memory.size;
      },
      key: (i: number) => Array.from(memory.keys())[i] ?? null,
    },
    sessionStorage: {
      getItem: () => null,
      setItem() {},
      removeItem() {},
    },
    location: {
      href: 'http://localhost:3000/corporate-ereturn-interactive-prototype-rev10.html?context=individual&year=2026-2027#/regular',
      search: '?context=individual&year=2026-2027',
      hash: '#/regular',
      pathname: '/corporate-ereturn-interactive-prototype-rev10.html',
      origin: 'http://localhost:3000',
    },
    history: { replaceState() {}, pushState() {} },
    navigator: { userAgent: 'node-test' },
    document: {
      getElementById: () => noopEl(),
      querySelector: () => noopEl(),
      querySelectorAll: () => [],
      createElement: () => noopEl(),
      addEventListener() {},
      documentElement: { lang: 'en', setAttribute() {} },
      body: noopEl(),
      title: '',
    },
    addEventListener() {},
    removeEventListener() {},
    window: {} as Record<string, unknown>,
  };
  ctx['window'] = ctx;
  ctx['globalThis'] = ctx;

  vm.createContext(ctx);
  vm.runInContext(scriptSrc, ctx);
  vm.runInContext(
    `regularState = Object.assign(freshRegular(), ${JSON.stringify(initialState)});`,
    ctx,
  );
  return {
    eval: (expr: string) => vm.runInContext(expr, ctx),
  };
}

function baseAssessment(overrides: Record<string, unknown> = {}) {
  return {
    scheme: 'Self',
    year: '2026-2027',
    period: 'July-June',
    from: '2025-07-01',
    to: '2026-06-30',
    resident: 'Resident',
    location: 'Dhaka North City Corporation',
    taxable: 'Yes',
    heads: ['employment'],
    exempt: 'No',
    investmentRebateClaim: 'No',
    donation6: 'No',
    ...overrides,
  };
}

describe('Rev13 R13-01: Unified Regular vs Linked Revised readiness contract', () => {
  it('(a) matches IT-10B trigger keys across all 5 Rev10 prompts including offshore property and shareholder/director', () => {
    const triggerKeys = [
      'it10bGrossWealth',
      'it10bMotorCar',
      'it10bOffshoreProperty',
      'it10bShareholderDirector',
      'it10bHouseProperty',
    ];
    for (const key of triggerKeys) {
      const state = {
        assessment: baseAssessment({ it10bAnswers: { [key]: 'Yes' } }),
        entries: { employment: [{ type: 'Private Service', employerName: 'Acme Ltd', basicSalary: 600000 }] },
        assets: {},
        previousNetWealth: '',
      };
      const sb = loadRev10Sandbox(state);
      const regAssets = sb.eval('rValidateAssets()') as { valid: boolean; issues: string[] };
      const revReady = validateLinkedRevisionCopyReadiness(state);
      assert.equal(regAssets.valid, false, `Regular must fail when ${key}=Yes with empty assets/prev wealth`);
      assert.equal(revReady.valid, false, `Revised must fail when ${key}=Yes with empty assets/prev wealth`);
      assert.ok(revReady.issues.some((m) => /IT-10B/i.test(m)));

      // Explicit valid asset + previousNetWealth: 0 satisfies both engines
      const validState = {
        ...state,
        assets: { cash: [{ cashInHand: 0 }] },
        previousNetWealth: 0,
      };
      const sbValid = loadRev10Sandbox(validState);
      assert.equal((sbValid.eval('rValidateAssets()') as { valid: boolean }).valid, true);
      assert.equal(validateLinkedRevisionCopyReadiness(validState).valid, true);
    }

    // Explicit No on new key must override legacy key absence; legacy key alone still triggers when new key absent
    const legacyState = {
      assessment: baseAssessment({ it10bAbroadAsset: 'Yes' }),
      entries: { employment: [{ type: 'Private Service', employerName: 'Acme Ltd', basicSalary: 600000 }] },
      assets: {},
      previousNetWealth: '',
    };
    assert.equal(validateLinkedRevisionCopyReadiness(legacyState).valid, false);

    const overriddenLegacy = {
      assessment: baseAssessment({ it10bAbroadAsset: 'Yes', it10bAnswers: { it10bOffshoreProperty: 'No' } }),
      entries: { employment: [{ type: 'Private Service', employerName: 'Acme Ltd', basicSalary: 600000 }] },
      assets: {},
      previousNetWealth: '',
    };
    assert.equal(validateLinkedRevisionCopyReadiness(overriddenLegacy).valid, true);
  });

  it('(b) rejects malformed donations identically in Regular and Revised', () => {
    const missingCatInst = {
      assessment: baseAssessment({ donation6: 'Yes' }),
      entries: { employment: [{ type: 'Private Service', employerName: 'Acme Ltd', basicSalary: 600000 }] },
      donations: [{ amount: 1000 }],
    };
    assert.equal((loadRev10Sandbox(missingCatInst).eval('rValidateRebate()') as { valid: boolean }).valid, false);
    assert.equal(validateLinkedRevisionCopyReadiness(missingCatInst).valid, false);

    const badAccount = {
      assessment: baseAssessment({ donation6: 'Yes' }),
      entries: { employment: [{ type: 'Private Service', employerName: 'Acme Ltd', basicSalary: 600000 }] },
      donations: [{ category: 'Zakat Fund', institute: 'Help Org', amount: 1000, receiverAccount: '12345' }],
    };
    assert.equal((loadRev10Sandbox(badAccount).eval('rValidateRebate()') as { valid: boolean }).valid, false);
    assert.equal(validateLinkedRevisionCopyReadiness(badAccount).valid, false);

    const validDonation = {
      assessment: baseAssessment({ donation6: 'Yes' }),
      entries: { employment: [{ type: 'Private Service', employerName: 'Acme Ltd', basicSalary: 600000 }] },
      donations: [{ category: 'Zakat Fund', institute: 'Help Org', amount: 1000, receiverAccount: '123456789012' }],
    };
    assert.equal((loadRev10Sandbox(validDonation).eval('rValidateRebate()') as { valid: boolean }).valid, true);
    assert.equal(validateLinkedRevisionCopyReadiness(validDonation).valid, true);
  });

  it('(c) rejects rebate=Yes with disabled categories and stale disabled rebate rows in both engines', () => {
    const staleDisabledRebate = {
      assessment: baseAssessment({ investmentRebateClaim: 'Yes' }),
      entries: { employment: [{ type: 'Private Service', employerName: 'Acme Ltd', basicSalary: 600000 }] },
      rebateEnabled: [],
      rebates: { '0': [{ allowableAmount: 5000 }] },
    };
    assert.equal((loadRev10Sandbox(staleDisabledRebate).eval('rValidateRebate()') as { valid: boolean }).valid, false);
    assert.equal(validateLinkedRevisionCopyReadiness(staleDisabledRebate).valid, false);

    const enabledPopulatedRebate = {
      ...staleDisabledRebate,
      rebateEnabled: ['Life Insurance Premium'],
    };
    assert.equal((loadRev10Sandbox(enabledPopulatedRebate).eval('rValidateRebate()') as { valid: boolean }).valid, true);
    assert.equal(validateLinkedRevisionCopyReadiness(enabledPopulatedRebate).valid, true);
  });

  it('(d) excludes retained inactive SRO employment rows when taxable=No in both engines', () => {
    const inactiveSro = {
      assessment: baseAssessment({ taxable: 'No', heads: [] }),
      entries: {
        employment: [
          {
            type: 'Salary Subject to Reduced Tax Rate',
            employerName: 'Old Co',
            basicSalary: 500000,
            applicableTax: '',
            _applicableTaxStale: true,
          },
        ],
      },
      payment: {},
    };
    const sb = loadRev10Sandbox(inactiveSro);
    assert.equal((sb.eval('rValidateIncome()') as { valid: boolean }).valid, true);
    assert.equal((sb.eval('rValidatePayment()') as { valid: boolean }).valid, true);
    assert.equal(validateLinkedRevisionCopyReadiness(inactiveSro).valid, true);
  });
});

describe('Rev13 R13-02: Atomic per-record readiness and identity checks', () => {
  it('rejects 1 complete employment row + 1 blank appended row in both Regular and Revised', () => {
    const state = {
      assessment: baseAssessment(),
      entries: {
        employment: [
          { type: 'Private Service', employerName: 'Acme Ltd', basicSalary: 600000 },
          {},
        ],
      },
    };
    const sb = loadRev10Sandbox(state);
    const reg = sb.eval('rValidateIncome()') as { valid: boolean; issues: string[]; firstInvalidHead: string | null };
    const rev = validateLinkedRevisionCopyReadiness(state);
    assert.equal(reg.valid, false);
    assert.equal(reg.firstInvalidHead, 'employment');
    assert.ok(reg.issues.some((m) => /#2/.test(m) && /blank/i.test(m)));
    assert.equal(rev.valid, false);
    assert.ok(rev.issues.some((m) => /#2/.test(m) && /blank/i.test(m)));
  });

  it('requires employer or office name on non-zero employment income while permitting explicit zero', () => {
    const noIdentity = {
      assessment: baseAssessment(),
      entries: {
        employment: [{ type: 'Private Service', basicSalary: 500000 }],
      },
    };
    assert.equal((loadRev10Sandbox(noIdentity).eval('rValidateIncome()') as { valid: boolean }).valid, false);
    assert.equal(validateLinkedRevisionCopyReadiness(noIdentity).valid, false);

    const withOffice = {
      assessment: baseAssessment(),
      entries: {
        employment: [{ type: 'Government Pay Scale (iBAS++)', officeName: 'Finance Division', basicSalary: 500000 }],
      },
    };
    assert.equal((loadRev10Sandbox(withOffice).eval('rValidateIncome()') as { valid: boolean }).valid, true);
    assert.equal(validateLinkedRevisionCopyReadiness(withOffice).valid, true);

    const explicitZero = {
      assessment: baseAssessment(),
      entries: {
        employment: [{ type: 'Private Service', basicSalary: 0 }],
      },
    };
    assert.equal((loadRev10Sandbox(explicitZero).eval('rValidateIncome()') as { valid: boolean }).valid, true);
    assert.equal(validateLinkedRevisionCopyReadiness(explicitZero).valid, true);
  });

  it('does not treat an empty motorVehicle {} row as satisfying IT-10B asset requirements', () => {
    const emptyCar = {
      assessment: baseAssessment({ it10bAnswers: { it10bMotorCar: 'Yes' } }),
      entries: { employment: [{ type: 'Private Service', employerName: 'Acme Ltd', basicSalary: 600000 }] },
      assets: { motorVehicle: [{}] },
      previousNetWealth: 0,
    };
    assert.equal((loadRev10Sandbox(emptyCar).eval('rValidateAssets()') as { valid: boolean }).valid, false);
    assert.equal(validateLinkedRevisionCopyReadiness(emptyCar).valid, false);
  });
});

describe('Rev13 R13-03: Rent computation consistency and honest UNVERIFIED status', () => {
  it('flags House Property rent without explicit allowableDeduction/repairCollections as PARTIAL_UNVERIFIED instead of VERIFIED', () => {
    const entry = {
      propertyType: 'House Property',
      residentialAnnualRent: 120000,
      residentialRentReceived: 120000,
    };
    const sb = loadRev10Sandbox({
      assessment: baseAssessment({ heads: ['rent'] }),
      entries: { rent: [entry] },
    });
    const rev10Gross = sb.eval(`rEntryGross('rent', regularState.entries.rent[0])`) as number;
    const taxRes = computeIndividualAssessmentYearTax({
      assessment: baseAssessment({ heads: ['rent'] }),
      entries: { rent: [entry] },
    });
    const helperRes = computeIndividualRentStatutoryDeductions(entry);

    assert.equal(rev10Gross, 120000);
    assert.equal(taxRes.regularTaxableIncome, rev10Gross, 'Rev10 and Angular tax engine must match');
    assert.equal(taxRes.verificationStatus, 'PARTIAL_UNVERIFIED', 'Unverified repair/proration rules must never claim VERIFIED');
    assert.ok(taxRes.unverifiedReasons.some((r) => /repair allowance/i.test(r) && /UNVERIFIED/.test(r)));
    assert.equal(helperRes.netRentIncome, 90000);
    assert.equal(helperRes.verificationStatus, 'UNVERIFIED', 'Candidate rent helper must explicitly state UNVERIFIED');
  });

  it('matches Rev10 exactly when an explicit allowableDeduction override is supplied', () => {
    const entry = {
      propertyType: 'House Property',
      residentialAnnualRent: 1200,
      residentialRentReceived: 1000,
      residentialChargePaidByTenant: 100,
      residentialVacancyAllowance: 200,
      commercialAnnualRent: 2400,
      commercialRentReceived: 2000,
      commercialChargePaidByTenant: 200,
      commercialVacancyAllowance: 400,
      allowableDeduction: 1149,
      soleOwner: 'No',
      ownershipShare: 50,
    };
    const sb = loadRev10Sandbox({
      assessment: baseAssessment({ heads: ['rent'] }),
      entries: { rent: [entry] },
    });
    const rev10Gross = sb.eval(`rEntryGross('rent', regularState.entries.rent[0])`) as number;
    const taxRes = computeIndividualAssessmentYearTax({
      assessment: baseAssessment({ heads: ['rent'] }),
      entries: { rent: [entry] },
    });
    assert.equal(rev10Gross, 1075.5);
    assert.equal(taxRes.regularTaxableIncome, 1075.5);
    assert.equal(taxRes.verificationStatus, 'VERIFIED');
  });
});

describe('Rev13 R13-04: Profile identity integrity bound to session TIN', () => {
  it('blocks mismatched Individual eTIN while preserving Company representative validation', () => {
    const mismatchedInd = validateProfile(
      {
        displayName: 'Test Individual',
        designation: '',
        email: 'user@example.com',
        mobile: '01711223344',
        eTin: '111122223333',
      },
      'individual',
      '482910374652',
    );
    assert.equal(mismatchedInd.isValid, false);
    assert.ok(mismatchedInd.errors.eTin);

    const matchedInd = validateProfile(
      {
        displayName: 'Test Individual',
        designation: '',
        email: 'user@example.com',
        mobile: '01711223344',
        eTin: '482910374652',
      },
      'individual',
      '482910374652',
    );
    assert.equal(matchedInd.isValid, true);

    const companyProfile = validateProfile(
      {
        displayName: 'Md. Rep',
        designation: 'Managing Director',
        email: 'rep@company.example',
        mobile: '01711223344',
        eTin: '999988887777',
      },
      'company',
      '482910374652',
    );
    assert.equal(companyProfile.isValid, true);
  });
});

describe('Rev13 R13-05: Executable Rev10 + Angular engine checks across all heads & CE edges', () => {
  it('evaluates Rev10 rComputeIndividualTax alongside Angular computeIndividualAssessmentYearTax', () => {
    const state = {
      assessment: baseAssessment({ heads: ['employment', 'business', 'otherSources'] }),
      entries: {
        employment: [{ type: 'Private Service', employerName: 'Acme Ltd', basicSalary: 600000 }],
        business: [{ businessCategory: 'Regular Business Income', turnover: 500000, costOfGoodsSold: 200000 }],
        otherSources: [{ type: 'Joint Venture/Profit Share', shareOfProfit: 100000 }],
      },
      payment: {},
    };
    const sb = loadRev10Sandbox(state);
    const rev10Tax = sb.eval('rComputeIndividualTax(regularState)') as {
      regularTaxableIncome: number;
      derivedTaxRegular: number;
      derivedMinimumTax: number;
    };
    const tsTax = computeIndividualAssessmentYearTax(state);

    assert.equal(rev10Tax.regularTaxableIncome, 1000000);
    assert.equal(tsTax.regularTaxableIncome, rev10Tax.regularTaxableIncome);
    assert.equal(tsTax.derivedTaxRegular, rev10Tax.derivedTaxRegular);
    assert.equal(tsTax.derivedMinimumTax, rev10Tax.derivedMinimumTax);
  });
});

describe('Rev13 R13-06: Lean UI polish (no raw External Verification boolean, single locked TIN)', () => {
  it('omits raw External Verification boolean from expanded historical ledger details', () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v); },
      removeItem: (k: string) => { store.delete(k); },
    };
    const tin = '482910374652';
    const seed = seedIndividualHistoricalFixtureForDemo(storage, {
      accountType: 'individual',
      taxpayerTin: tin,
    });
    assert.equal(seed.ok, true);
    assert.ok(seed.envelope);
    const snapshots = getHistoricalSnapshotsOrdered(seed.envelope);
    const { rows } = buildUnifiedIndividualLedgerRows({
      storage,
      activeTin: tin,
      historicalSnapshots: snapshots,
      submittedRecords: [],
    });
    assert.equal(rows.length, 28, 'All 28 historical transactions must remain present');
    for (const row of rows) {
      for (const [k, v] of Object.entries(row.details)) {
        assert.equal(/external\s*verification/i.test(k), false, `Found leaked developer key "${k}" in row ${row.id}`);
        assert.notEqual(v, 'false', `Found raw boolean "false" under "${k}" in row ${row.id}`);
        assert.notEqual(v, 'true', `Found raw boolean "true" under "${k}" in row ${row.id}`);
      }
    }
  });

  it('renders a single Individual TIN element and locks #profile-etin to readonly on Individual Profile', () => {
    const profileSrc = readFileSync('src/app/features/profile/profile-view.component.ts', 'utf8');
    const tinMatches = profileSrc.match(/data-er-profile-individual-tin/g) ?? [];
    assert.equal(tinMatches.length, 1, 'Individual Profile hero must show TIN once');
    assert.match(profileSrc, /\[readonly\]="accountSession\.isIndividual\(\)\s*&&\s*!!accountSession\.activeIndividualTin\(\)"/);
  });
});
