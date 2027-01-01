/**
 * Pure, deterministic assessment-year tax calculation, SRO tax rollup, tax-basis
 * staleness detection, and unsubmitted settlement reconciliation rules for Individual eReturn.
 *
 * Strict non-fabrication guarantee:
 * - Enacted Finance Act 2026 (Gazette 30 June 2026, pp. 142-150) slabs, thresholds
 *   (400k / 450k / 525k / 550k + 50k per disabled dependent), Sec 78 3-way rebate (3% / 10% / 750k),
 *   minimum tax (5,000 / 1,000), wealth surcharge tiers, and CC environmental surcharge apply to
 *   AY 2026-27 & 2027-28.
 * - Prior AYs (2024-25 / 2025-26), regular salary statutory exemption ceilings, electric vehicle
 *   KW-to-CC surcharge conversion, and general loss set-off ordering/caps remain UNVERIFIED.
 * - Unknown / unestablished / stale liability is ALWAYS preserved as `null` (unknown), never
 *   falsely coerced to `0`.
 */

export type StatutoryRuleEvidenceStatus = 'EVIDENCED' | 'UNVERIFIED';

export interface StatutoryRuleAuditItem {
  readonly id: string;
  readonly label: string;
  readonly status: StatutoryRuleEvidenceStatus;
  readonly detail: string;
}

export const INDIVIDUAL_TAX_STATUTORY_AUDIT: readonly StatutoryRuleAuditItem[] = [
  {
    id: 'taxable-income-slabs',
    label: 'FA 2026 progressive slabs & category thresholds (AY 2026-27 / 2027-28)',
    status: 'EVIDENCED',
    detail:
      'Enacted Finance Act 2026 Gazette pp. 142-150 thresholds (400k / 450k / 525k / 550k + 50k guardian) & slabs (0/10/15/20/25/30%, 30% NR foreigner) apply to AY 2026-27 & 2027-28. Prior AYs (2024-25 / 2025-26) remain UNVERIFIED.',
  },
  {
    id: 'regular-salary-exemptions',
    label: 'Regular salary statutory exemption ceilings',
    status: 'UNVERIFIED',
    detail:
      'Statutory allowance exemption caps for regular salary remain unverified against official AY Paripatra.',
  },
  {
    id: 'vehicle-noncash-valuation',
    label: 'Employer-provided motor vehicle benefit valuation & EV KW surcharge',
    status: 'UNVERIFIED',
    detail:
      'Engine-CC monthly perquisite valuation and electric-vehicle KW-to-CC surcharge conversion remain unverified; affected assessments stay marked UNVERIFIED.',
  },
  {
    id: 'investment-rebate-caps',
    label: 'Section 78 investment rebate (min of 3% eligible income, 10% investment, 750,000)',
    status: 'EVIDENCED',
    detail:
      'Consolidated ITA 2023 s.78 (FA 2026) excludes exempt, SRO, Firm, AoP, and final-tax income from eligible base; capped at lowest of 3% eligible income, 10% qualifying investment, 750,000 BDT, and regular tax.',
  },
  {
    id: 'minimum-tax-location',
    label: 'FA 2026 minimum tax above exemption threshold (5,000 / 1,000 new taxpayer)',
    status: 'EVIDENCED',
    detail:
      'Gazette p. 20425 establishes 5,000 BDT (1,000 BDT for new taxpayers) minimum tax above applicable exemption threshold.',
  },
  {
    id: 'wealth-environmental-surcharge',
    label: 'Wealth surcharge tiers, CC environmental surcharge & 2.5% tobacco surcharge',
    status: 'EVIDENCED',
    detail:
      'Schedule 2 Part II wealth surcharge (10/20/30/35%), Part III multi-car CC tiers (25k..350k), and 2.5% tobacco manufacturing surcharge are enforced; EV KW ratings remain UNVERIFIED.',
  },
  {
    id: 'sro-applicable-tax-rollup',
    label: 'Reduced-rate / SRO applicable tax aggregation',
    status: 'EVIDENCED',
    detail:
      'Active reduced-rate / SRO declarations carry explicit Applicable Tax fields that aggregate deterministically into Tax on SRO Income.',
  },
  {
    id: 'tax-aggregation-order',
    label: 'Gross tax, rebate, minimum/turnover max, surcharges & credits order',
    status: 'EVIDENCED',
    detail:
      'Effective gross = Regular + u/s 163 + SRO (non-duplicated); After Rebate = Gross − Rebates; Tax Payable = max(After Rebate, Minimum Tax, Turnover Tax); Total Payable = Tax Payable + Surcharges + Delay/Penalty + u/s 41(6) + u/s 56; Net Payable = max(0, Total After Incentive − Total Credits).',
  },
  {
    id: 'agri-u41-u56-liability',
    label: 'Failure of deduction/collection liabilities u/s 41(6) & u/s 56',
    status: 'EVIDENCED',
    detail:
      'Agriculture u/s 41(6) and Business u/s 56 add base + 50% of TDS applicable amount to tax payable and are never credited as source tax.',
  },
  {
    id: 'non-taxable-zero-due',
    label: 'Explicit non-taxable return (taxable = No)',
    status: 'EVIDENCED',
    detail:
      'When Assessment marks Taxable Income = No with no active taxable heads, surcharges, penalties, or u/s 41(6)/u/s 56 liabilities, net payable is explicitly 0 BDT.',
  },
];

export const TAX_LIABILITY_PAYMENT_KEYS = [
  'taxRegular',
  'tax163',
  'taxSro',
  'grossTaxBeforeRebate',
  'investmentRebate',
  'firmAopRebate',
  'foreignRebate',
  'otherRebate',
  'minimumTax',
  'turnoverTax',
  'delayPenaltyOther',
  'surcharge',
  'tobaccoSurcharge',
  'environmentalSurcharge',
  'incentive',
] as const;

export interface ActiveSroRollup {
  readonly sroEntryCount: number;
  readonly sroEntriesWithTaxCount: number;
  readonly hasDerivedSroTax: boolean;
  readonly derivedSroTax: number;
  readonly sroTaxableIncome: number;
  readonly sroExemptIncome: number;
}

export interface TaxBasisStalenessCheck {
  readonly currentBasisFingerprint: string;
  readonly currentTaxValuesFingerprint: string;
  readonly storedBasisFingerprint: string | null;
  readonly storedTaxValuesFingerprint: string | null;
  readonly isStale: boolean;
  readonly staleReason: string | null;
  readonly sroRollup: ActiveSroRollup;
  readonly hasSroTaxMismatch: boolean;
  readonly sroTaxMismatchMessage: string | null;
}

export interface WorkingDraftSettlementReconciliation {
  readonly status: 'reassessment-required' | 'fresh-due' | 'unchanged-reusable' | 'additional-due' | 'overpaid-no-fake-refund';
  readonly priorSettledAmount: number;
  readonly establishedNetPayable: number | null;
  readonly additionalDue: number | null;
  readonly canReusePriorPayment: boolean;
  readonly notice: string | null;
}

function safeNumber(v: unknown): number {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v.replace(/,/g, '').trim());
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

function hasVal(v: unknown): boolean {
  return v !== undefined && v !== null && String(v).trim() !== '';
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

const NON_TAX_ENTRY_FIELDS = new Set([
  'tds',
  'sourceTax',
  'taxDeducted',
  'claim',
  'claimDraft',
  'ledgerClaims',
  // Independently guarded whenever true by unknown vehicle valuation checks
  'nonCashVehicle',
  'employerName',
  'officeName',
  'designation',
  'address',
  'particulars',
  'referenceNo',
  'accountNo',
  'branchName',
  'companyName',
  'bankName',
  'registrationNo',
  'schemeName',
  'issueDate',
  'maturityDate',
  'date',
  'buyerName',
  'buyerTin',
  'deedNo',
  'agreementNumber',
  'clientName',
  'licenseDetails',
  'paymentAuthority',
  'sroNo',
  'sroReference',
  'sroYear',
  'sroParticular',
  'particular',
  'note',
  'comment',
  'description',
  'propertyDescription',
  'otherOwners',
  'bankNameExcess',
  'branchNameExcess',
  'accountNoExcess',
  'chequeNo',
  'bankRef',
  'ventureName',
  'ventureTin',
  'foreignEmployer',
  'employer',
  'employeeId',
  'organization',
  'prizeName',
  'pensionId',
  'businessName',
  'businessAddress',
  'securityName',
  'issueNo',
  'issuingOffice',
  'winningType',
  'branchCompany',
  'instrumentReference',
  'accountType',
  'licenseType',
  '_autoNet',
  '_autoInstitute',
]);

const TAX_AFFECTING_ASSESSMENT_FIELDS = new Set([
  'year',
  'taxable',
  'exempt',
  'resident',
  'nonResidentNationality',
  'location',
  'country',
  'womanOrSenior65',
  'freedomFighter',
  'disabilityOrThirdGender',
  'guardianOfDisabled',
  'guardianDisabledDependents',
  'guardianDependentCount',
  'isNewTaxpayer',
  'investmentRebateClaim',
  'donation6',
  'csr',
  'heads',
  'firm',
  'aop',
  'spouseMinor',
  'foreign',
  'voluntary',
  'it10bGrossWealth',
  'it10bMotorCar',
  'it10bOffshoreProperty',
  'it10bShareholderDirector',
  'it10bHouseProperty',
  'it10bAnswers',
]);

export function isTaxLiabilityPaymentPath(path: string): boolean {
  if (!path.startsWith('payment.')) return false;
  const key = path.slice('payment.'.length);
  return (TAX_LIABILITY_PAYMENT_KEYS as readonly string[]).includes(key);
}

/**
 * Identifies whether a Rev10 `data-rbind` mutation path affects the tax-liability basis
 * (as opposed to descriptive metadata, expenditure comments, or pure TDS/AIT credit fields).
 */
export function isTaxAffectingRegularPath(path: string): boolean {
  if (!path) return false;
  if (path.startsWith('assessment.')) {
    const field = path.slice('assessment.'.length).split('.')[0];
    return TAX_AFFECTING_ASSESSMENT_FIELDS.has(field);
  }
  if (path.startsWith('entries.')) {
    const parts = path.split('.');
    // entries.<cat>.<index>.<field>...
    const field = parts[3] ?? '';
    if (!field) return true;
    return !NON_TAX_ENTRY_FIELDS.has(field);
  }
  if (path.startsWith('rebates.') || path.startsWith('donations.') || path.startsWith('lossSetOff.')) {
    return true;
  }
  if (path.startsWith('assets.') || path === 'previousNetWealth') {
    const leaf = path.split('.').pop() ?? '';
    if (['particulars', 'reference', 'description', 'comment', 'address', 'institution', 'accountNo', 'brandModel', 'legacyEngineCapacity'].includes(leaf)) {
      return false;
    }
    return true;
  }
  return false;
}

function getActiveHeadKeysForTax(rawCtx: Record<string, unknown>): string[] {
  const assessment =
    rawCtx['assessment'] && typeof rawCtx['assessment'] === 'object'
      ? (rawCtx['assessment'] as Record<string, unknown>)
      : {};
  const taxable = assessment['taxable'] !== 'No';
  const heads = Array.isArray(assessment['heads'])
    ? (assessment['heads'] as unknown[]).filter((h): h is string => typeof h === 'string')
    : ['employment', 'rent', 'agriculture', 'business', 'capitalGain', 'financialAssets', 'otherSources'];

  const keys: string[] = [];
  if (taxable) {
    keys.push(...heads);
    if (assessment['firm']) keys.push('firm');
    if (assessment['aop']) keys.push('aop');
    if (assessment['spouseMinor']) keys.push('spouseMinor');
    if (assessment['foreign'] && assessment['resident'] !== 'Non Resident') keys.push('foreign');
    if (assessment['voluntary']) keys.push('voluntary');
  }
  if (assessment['exempt'] === 'Yes') {
    keys.push('exempt');
  }
  return Array.from(new Set(keys));
}

function isReducedRateEntry(cat: string, entry: Record<string, unknown>): boolean {
  const type = String(entry['type'] ?? '');
  if (cat === 'employment') return type === 'Salary Subject to Reduced Tax Rate';
  if (cat === 'business') return String(entry['businessCategory'] ?? '') === 'Income Subject to Reduced Tax Rate';
  if (cat === 'capitalGain') return type === 'Gain subject to reduced tax rate';
  if (cat === 'financialAssets') {
    return type === 'Securities Subject to Reduced Tax Rate' || type === 'Income Subject to Reduced Tax Rate';
  }
  if (cat === 'otherSources') return type === 'Income Subject to Reduced Tax Rate';
  return false;
}

export function computeActiveSroTaxRollup(rawCtx: Record<string, unknown>): ActiveSroRollup {
  const activeHeads = getActiveHeadKeysForTax(rawCtx);
  const entriesObj =
    rawCtx['entries'] && typeof rawCtx['entries'] === 'object'
      ? (rawCtx['entries'] as Record<string, unknown>)
      : {};

  let sroEntryCount = 0;
  let sroEntriesWithTaxCount = 0;
  let derivedSroTax = 0;
  let sroTaxableIncome = 0;
  let sroExemptIncome = 0;

  for (const cat of activeHeads) {
    const list = Array.isArray(entriesObj[cat]) ? (entriesObj[cat] as unknown[]) : [];
    for (const raw of list) {
      if (!raw || typeof raw !== 'object') continue;
      const entry = raw as Record<string, unknown>;
      if (!isReducedRateEntry(cat, entry)) continue;
      sroEntryCount += 1;
      const ex = Math.max(0, safeNumber(entry['exemptIncome']));
      sroExemptIncome += ex;
      if (cat === 'employment') {
        const base =
          safeNumber(entry['basicSalary']) +
          safeNumber(entry['houseRentAllowance']) +
          safeNumber(entry['medicalAllowance']) +
          safeNumber(entry['conveyanceAllowance']) +
          safeNumber(entry['festivalBonus']) +
          safeNumber(entry['banglaNewYearAllowance']) +
          safeNumber(entry['salaryParticularsAmount']);
        const gross = base > 0 ? base : safeNumber(entry['taxableIncome']) + ex;
        sroTaxableIncome += gross >= ex ? gross - ex : 0;
      } else {
        sroTaxableIncome += Math.max(0, safeNumber(entry['taxableIncome']));
      }
      if (hasVal(entry['applicableTax'])) {
        const appTax = Math.max(0, safeNumber(entry['applicableTax']));
        sroEntriesWithTaxCount += 1;
        derivedSroTax += appTax;
      }
    }
  }

  return {
    sroEntryCount,
    sroEntriesWithTaxCount,
    hasDerivedSroTax: sroEntriesWithTaxCount > 0,
    derivedSroTax: round2(derivedSroTax),
    sroTaxableIncome: round2(sroTaxableIncome),
    sroExemptIncome: round2(sroExemptIncome),
  };
}

function sanitizeEntryForBasis(entry: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(entry).sort()) {
    if (NON_TAX_ENTRY_FIELDS.has(key)) continue;
    const val = entry[key];
    if (val === undefined || val === null || val === '') continue;
    if (typeof val === 'number') {
      out[key] = round2(val);
    } else if (typeof val === 'boolean') {
      if (val) out[key] = true;
    } else if (typeof val === 'string') {
      const trimmed = val.trim();
      if (trimmed !== '') {
        const asNum = Number(trimmed);
        out[key] = Number.isFinite(asNum) && /^-?\d+(\.\d+)?$/.test(trimmed) ? round2(asNum) : trimmed;
      }
    } else if (Array.isArray(val)) {
      const cleaned = val
        .map((item) =>
          item && typeof item === 'object' ? sanitizeEntryForBasis(item as Record<string, unknown>) : item,
        )
        .filter((item) => item !== undefined && item !== null && item !== '');
      if (cleaned.length > 0) out[key] = cleaned;
    }
  }
  return out;
}

/**
 * Deterministic canonical fingerprint of all tax-affecting inputs in a Regular eReturn state.
 * Changing any active income, exemption, category, assessment year/status, rebate, donation,
 * loss set-off, or wealth amount changes this fingerprint; changing pure TDS/AIT credits,
 * descriptive references, or expenditure comments leaves it unchanged.
 */
export function computeTaxBasisFingerprint(rawCtx: Record<string, unknown>): string {
  const assessment =
    rawCtx['assessment'] && typeof rawCtx['assessment'] === 'object'
      ? (rawCtx['assessment'] as Record<string, unknown>)
      : {};
  const activeHeads = getActiveHeadKeysForTax(rawCtx).sort();
  const entriesObj =
    rawCtx['entries'] && typeof rawCtx['entries'] === 'object'
      ? (rawCtx['entries'] as Record<string, unknown>)
      : {};

  const activeEntries: Record<string, unknown[]> = {};
  for (const cat of activeHeads) {
    const list = Array.isArray(entriesObj[cat]) ? (entriesObj[cat] as unknown[]) : [];
    const cleaned = list
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => sanitizeEntryForBasis(item));
    if (cleaned.length > 0) {
      activeEntries[cat] = cleaned;
    }
  }

  const rebateClaimed = assessment['investmentRebateClaim'] !== 'No';
  const rebateEnabled = Array.isArray(rawCtx['rebateEnabled'])
    ? (rawCtx['rebateEnabled'] as unknown[]).filter((x): x is string => typeof x === 'string').sort()
    : [];
  const rebatesObj =
    rawCtx['rebates'] && typeof rawCtx['rebates'] === 'object'
      ? (rawCtx['rebates'] as Record<string, unknown>)
      : {};
  const rebateTotals: Record<string, number> = {};
  if (rebateClaimed && rebateEnabled.length > 0) {
    for (const key of Object.keys(rebatesObj).sort()) {
      const rows = Array.isArray(rebatesObj[key]) ? (rebatesObj[key] as unknown[]) : [];
      let sum = 0;
      for (const r of rows) {
        if (!r || typeof r !== 'object') continue;
        const row = r as Record<string, unknown>;
        sum +=
          safeNumber(row['allowableAmount']) ||
          safeNumber(row['investmentAmount']) ||
          safeNumber(row['depositAmount']) ||
          safeNumber(row['premiumPaid']) ||
          safeNumber(row['contribution']) ||
          safeNumber(row['contributionAmount']) ||
          safeNumber(row['amount']);
      }
      if (sum > 0) rebateTotals[key] = round2(sum);
    }
  }

  const donationTotal =
    assessment['donation6'] === 'Yes' && Array.isArray(rawCtx['donations'])
      ? round2(
          (rawCtx['donations'] as unknown[]).reduce<number>((sum, d) => {
            if (!d || typeof d !== 'object') return sum;
            return sum + Math.max(0, safeNumber((d as Record<string, unknown>)['amount']));
          }, 0),
        )
      : 0;

  const lossObj =
    rawCtx['lossSetOff'] && typeof rawCtx['lossSetOff'] === 'object'
      ? (rawCtx['lossSetOff'] as Record<string, unknown>)
      : {};
  const activeLosses: Record<string, { bf: number; setOff: number }> = {};
  for (const k of ['rent', 'agriculture', 'business', 'capitalGain']) {
    if (!activeHeads.includes(k)) continue;
    const row = lossObj[k] && typeof lossObj[k] === 'object' ? (lossObj[k] as Record<string, unknown>) : null;
    if (!row) continue;
    const bf = round2(safeNumber(row['broughtForward']));
    const setOff = round2(safeNumber(row['setOffCurrentYear']));
    if (bf !== 0 || setOff !== 0) activeLosses[k] = { bf, setOff };
  }

  // Asset/liability numeric summary (relevant to wealth surcharge & IT-10B)
  const assetsObj =
    rawCtx['assets'] && typeof rawCtx['assets'] === 'object'
      ? (rawCtx['assets'] as Record<string, unknown>)
      : {};
  const assetSums: Record<string, number> = {};
  for (const secKey of Object.keys(assetsObj).sort()) {
    const rows = Array.isArray(assetsObj[secKey]) ? (assetsObj[secKey] as unknown[]) : [];
    let sum = 0;
    for (const r of rows) {
      if (!r || typeof r !== 'object') continue;
      const row = r as Record<string, unknown>;
      sum +=
        safeNumber(row['assetValue']) +
        safeNumber(row['endingCost']) +
        safeNumber(row['beginningCost']) +
        safeNumber(row['businessCapital']) +
        safeNumber(row['totalBusinessAssets']) -
        safeNumber(row['businessLiabilities']) +
        safeNumber(row['shareValue']) +
        safeNumber(row['capital']) +
        safeNumber(row['value']) +
        safeNumber(row['cashInHand']) +
        safeNumber(row['cashAtBank']) +
        safeNumber(row['liabilityAmount']);
    }
    if (sum !== 0) assetSums[secKey] = round2(sum);
  }

  const depRaw = assessment['guardianDependentCount'] ?? assessment['guardianDisabledDependents'];
  const canonical = {
    ay: String(assessment['year'] ?? ''),
    taxable: String(assessment['taxable'] ?? 'Yes'),
    exempt: String(assessment['exempt'] ?? 'No'),
    resident: String(assessment['resident'] ?? 'Resident'),
    nrNat: String(assessment['nonResidentNationality'] ?? ''),
    location: String(assessment['location'] ?? ''),
    woman65: Boolean(assessment['womanOrSenior65']),
    ff: Boolean(assessment['freedomFighter']),
    dis: Boolean(assessment['disabilityOrThirdGender']),
    guard: Boolean(assessment['guardianOfDisabled']),
    guardDep: assessment['guardianOfDisabled'] ? Math.max(1, Math.floor(safeNumber(depRaw) || 1)) : 0,
    newTp: Boolean(assessment['isNewTaxpayer']),
    rebClaim: rebateClaimed,
    rebCats: rebateEnabled,
    rebTotals: rebateTotals,
    don6: assessment['donation6'] === 'Yes',
    donTot: donationTotal,
    heads: activeHeads,
    entries: activeEntries,
    losses: activeLosses,
    assets: assetSums,
    prevWealth: hasVal(rawCtx['previousNetWealth']) ? round2(safeNumber(rawCtx['previousNetWealth'])) : null,
  };

  return 'TB1:' + JSON.stringify(canonical);
}

/**
 * Canonical fingerprint of the entered tax-liability figures in `payment`.
 */
export function computeTaxValuesFingerprint(rawCtx: Record<string, unknown>): string {
  const payment =
    rawCtx['payment'] && typeof rawCtx['payment'] === 'object'
      ? (rawCtx['payment'] as Record<string, unknown>)
      : {};
  const parts: string[] = [];
  for (const key of TAX_LIABILITY_PAYMENT_KEYS) {
    const val = payment[key];
    parts.push(`${key}=${hasVal(val) ? round2(safeNumber(val)).toFixed(2) : ''}`);
  }
  return 'TV1:' + parts.join('|');
}

export function evaluateTaxBasisStaleness(rawCtx: Record<string, unknown>): TaxBasisStalenessCheck {
  const payment =
    rawCtx['payment'] && typeof rawCtx['payment'] === 'object'
      ? (rawCtx['payment'] as Record<string, unknown>)
      : {};
  const currentBasisFingerprint = computeTaxBasisFingerprint(rawCtx);
  const currentTaxValuesFingerprint = computeTaxValuesFingerprint(rawCtx);
  const storedBasisFingerprint =
    typeof payment['taxBasisFingerprint'] === 'string' && payment['taxBasisFingerprint'].trim()
      ? payment['taxBasisFingerprint'].trim()
      : null;
  const storedTaxValuesFingerprint =
    typeof payment['taxValuesFingerprint'] === 'string' && payment['taxValuesFingerprint'].trim()
      ? payment['taxValuesFingerprint'].trim()
      : null;

  const sroRollup = computeActiveSroTaxRollup(rawCtx);
  const hasManualTaxSro = hasVal(payment['taxSro']);
  const manualTaxSro = hasManualTaxSro ? round2(safeNumber(payment['taxSro'])) : null;
  const hasSroTaxMismatch = Boolean(
    sroRollup.hasDerivedSroTax &&
      manualTaxSro !== null &&
      Math.abs(manualTaxSro - sroRollup.derivedSroTax) >= 0.01,
  );
  const sroTaxMismatchMessage = hasSroTaxMismatch
    ? `Active reduced-rate / SRO declarations report ৳${sroRollup.derivedSroTax.toLocaleString('en-US')} applicable tax, while Tax on SRO income is set to ৳${manualTaxSro!.toLocaleString('en-US')}. Sync or verify before settling.`
    : null;

  // Stale when tax-affecting inputs diverged from the stamped basis AND the tax-liability figures have not been updated since.
  const basisChanged = storedBasisFingerprint !== null && storedBasisFingerprint !== currentBasisFingerprint;
  const taxValuesUnchanged =
    storedTaxValuesFingerprint === null || storedTaxValuesFingerprint === currentTaxValuesFingerprint;
  const isStale = basisChanged && taxValuesUnchanged;

  const staleReason = isStale
    ? 'Tax-affecting income, exemption, deduction, or assessment details changed after tax figures were entered. Because official AY progressive rates, exemptions, rebate caps, minimum tax, and surcharges remain UNVERIFIED in this prototype, re-check and confirm your tax liability in Tax & Payment before settling or submitting.'
    : null;

  return {
    currentBasisFingerprint,
    currentTaxValuesFingerprint,
    storedBasisFingerprint,
    storedTaxValuesFingerprint,
    isStale,
    staleReason,
    sroRollup,
    hasSroTaxMismatch,
    sroTaxMismatchMessage,
  };
}

/**
 * Reconciles a previously succeeded local payment on an UNSUBMITTED working draft against
 * the newly established net payable after reassessment:
 * - Never charges twice when the reassessed amount matches the prior valid local payment.
 * - Charges only the legitimate incremental difference when the reassessed amount is higher.
 * - Never fabricates a refund when the reassessed amount is lower than already paid.
 */
export function reconcileWorkingDraftSettlement(
  priorSettledAmount: number,
  establishedNetPayable: number | null,
): WorkingDraftSettlementReconciliation {
  const prior = Number.isFinite(priorSettledAmount) && priorSettledAmount > 0 ? round2(priorSettledAmount) : 0;
  if (establishedNetPayable === null || !Number.isFinite(establishedNetPayable)) {
    return {
      status: 'reassessment-required',
      priorSettledAmount: prior,
      establishedNetPayable: null,
      additionalDue: null,
      canReusePriorPayment: false,
      notice:
        prior > 0
          ? `Prior local payment (৳${prior.toLocaleString('en-US')}) is held pending reassessment of the updated return.`
          : null,
    };
  }
  const target = establishedNetPayable > 0 ? round2(establishedNetPayable) : 0;
  if (prior <= 0) {
    return {
      status: 'fresh-due',
      priorSettledAmount: 0,
      establishedNetPayable: target,
      additionalDue: target,
      canReusePriorPayment: false,
      notice: null,
    };
  }
  const delta = round2(target - prior);
  if (Math.abs(delta) < 0.01) {
    return {
      status: 'unchanged-reusable',
      priorSettledAmount: prior,
      establishedNetPayable: target,
      additionalDue: 0,
      canReusePriorPayment: true,
      notice: `Existing local payment (৳${prior.toLocaleString('en-US')}) matches the reassessed net payable (৳${target.toLocaleString('en-US')}). No duplicate payment required.`,
    };
  }
  if (delta > 0) {
    return {
      status: 'additional-due',
      priorSettledAmount: prior,
      establishedNetPayable: target,
      additionalDue: delta,
      canReusePriorPayment: false,
      notice: `Prior local payment (৳${prior.toLocaleString('en-US')}) applied; only the incremental difference of ৳${delta.toLocaleString('en-US')} is required to reach ৳${target.toLocaleString('en-US')}.`,
    };
  }
  return {
    status: 'overpaid-no-fake-refund',
    priorSettledAmount: prior,
    establishedNetPayable: target,
    additionalDue: 0,
    canReusePriorPayment: true,
    notice: `Prior local payment (৳${prior.toLocaleString('en-US')}) already covers the reassessed net payable (৳${target.toLocaleString('en-US')}). No refund is fabricated in this local simulation.`,
  };
}
