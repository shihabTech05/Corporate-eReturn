export interface IndividualTaxSlabLine {
  readonly label: string;
  readonly sliceAmount: number;
  readonly ratePercent: number;
  readonly taxAmount: number;
}

export interface IndividualSroEntryBreakdown {
  readonly category: string;
  readonly entryIndex: number;
  readonly type: string;
  readonly grossAmount: number;
  readonly exemptAmount: number;
  readonly taxableAmount: number;
  readonly applicableTaxRaw: unknown;
  readonly applicableTaxValue: number | null;
  readonly baseFingerprint: string;
  readonly isStale: boolean;
  readonly isMissingTax: boolean;
}

export interface IndividualTaxComputationResult {
  readonly assessmentYear: string;
  readonly isYearVerified: boolean;
  readonly isTaxableIncomeYes: boolean;
  readonly residentStatus: string;
  readonly nonResidentNationality: string;
  readonly zeroRateThreshold: number;
  readonly categoryLabel: string;
  readonly regularTaxableIncome: number;
  readonly sroTaxableIncome: number;
  readonly exemptIncome: number;
  readonly totalTaxableIncome: number;
  readonly slabLines: readonly IndividualTaxSlabLine[];
  readonly derivedTaxRegular: number | null;
  readonly derivedTaxSro: number;
  readonly allowableInvestmentTotal: number;
  readonly rebateEligibleIncome: number;
  readonly rebateThreePercentCap: number;
  readonly rebateTenPercentCap: number;
  readonly rebateStatutoryCap: number;
  readonly derivedInvestmentRebate: number | null;
  readonly isNewTaxpayer: boolean;
  readonly derivedMinimumTax: number | null;
  readonly netWealth: number;
  readonly motorCarCount: number;
  readonly totalHouseFloorAreaSqFt: number;
  readonly wealthSurchargeRatePercent: number;
  readonly derivedWealthSurcharge: number | null;
  readonly derivedEnvironmentalSurcharge: number | null;
  readonly tobaccoSurcharge: number;
  readonly u41Liability: number;
  readonly u56Liability: number;
  readonly totalSourceTaxFailureLiability: number;
  readonly rebateExcludedFirmAopAndFinalIncome: number;
  readonly it10bRequired: boolean;
  readonly it10bbRequired: boolean;
  readonly sroEntries: readonly IndividualSroEntryBreakdown[];
  readonly hasStaleSroTax: boolean;
  readonly hasMissingSroTax: boolean;
  readonly hasStaleManualTax: boolean;
  readonly hasUnknownEmploymentValuation: boolean;
  readonly hasUnknownTaxLiability: boolean;
  readonly verificationStatus: 'VERIFIED' | 'PARTIAL_UNVERIFIED' | 'UNVERIFIED';
  readonly unverifiedReasons: readonly string[];
  readonly staleReasons: readonly string[];
  readonly taxContextFingerprint: string;
  readonly taxBaseFingerprint: string;
}

function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function hasVal(v: unknown): boolean {
  return v !== undefined && v !== null && String(v).trim() !== '';
}

function firstVal(obj: Record<string, unknown>, keys: readonly string[]): unknown {
  for (const k of keys) {
    if (hasVal(obj[k])) return obj[k];
  }
  return undefined;
}

function isInvalidNonNegLossInput(v: unknown): boolean {
  if (v === '' || v === undefined || v === null) return false;
  const n = Number(v);
  return !Number.isFinite(n) || n < 0;
}

function nonNegNumOrNull(v: unknown): number | null {
  if (!hasVal(v)) return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

function asRecord(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function asList(v: unknown): Record<string, unknown>[] {
  return Array.isArray(v) ? v.map(asRecord) : [];
}

function activeHeadKeys(assessment: Record<string, unknown>): string[] {
  const taxable = assessment['taxable'] !== 'No';
  const heads = Array.isArray(assessment['heads']) ? assessment['heads'].map((x) => String(x)) : [];
  const resident = String(assessment['resident'] || 'Resident');
  const keys = [
    ...(taxable ? heads : []),
    ...(taxable && assessment['firm'] ? ['firm'] : []),
    ...(taxable && assessment['aop'] ? ['aop'] : []),
    ...(taxable && assessment['spouseMinor'] ? ['spouseMinor'] : []),
    ...(taxable && assessment['foreign'] && resident !== 'Non Resident' ? ['foreign'] : []),
    ...(taxable && assessment['voluntary'] ? ['voluntary'] : []),
    ...(assessment['exempt'] === 'Yes' ? ['exempt'] : []),
  ];
  return Array.from(new Set(keys));
}

function isReducedRateEntry(cat: string, e: Record<string, unknown>): boolean {
  const t = String(e['type'] || '');
  if (cat === 'employment') return t === 'Salary Subject to Reduced Tax Rate';
  if (cat === 'business') return String(e['businessCategory'] || '') === 'Income Subject to Reduced Tax Rate';
  if (cat === 'capitalGain') return t === 'Gain subject to reduced tax rate';
  if (cat === 'financialAssets') {
    return t === 'Securities Subject to Reduced Tax Rate' || t === 'Income Subject to Reduced Tax Rate';
  }
  if (cat === 'otherSources') return t === 'Income Subject to Reduced Tax Rate';
  return false;
}

function isU56BusinessEntry(e: Record<string, unknown>): boolean {
  const sp = String(e['specialBusinessType'] ?? e['specialType'] ?? '');
  return (
    String(e['businessCategory'] || '') === 'Special Business Income' &&
    (sp === 'Failure of deduction, collection or Payment of Source Tax [U/S 56]' ||
      sp === 'Source-Tax Failure u/s 56')
  );
}

function sumU56TdsApplicable(e: Record<string, unknown>): number {
  const rows = Array.isArray(e['u56Rows']) ? (e['u56Rows'] as unknown[]) : [];
  if (rows.length > 0) {
    return rows.reduce<number>((sum, row) => sum + num(asRecord(row)['tdsApplicableAmount']), 0);
  }
  return num(e['tdsApplicableAmount']);
}

export interface IndividualRentStatutoryDeductionResult {
  readonly grossAnnualValue: number;
  readonly vacancyAllowance: number;
  readonly netRentalValue: number;
  readonly repairRatePercent: 25 | 30;
  readonly repairAllowance: number;
  readonly prorationFactor: number;
  readonly zeroAreaGuarded: boolean;
  readonly proratedNonRepairDeductions: number;
  readonly totalAllowableDeductions: number;
  readonly netRentIncome: number;
  readonly taxpayerShareNetRent: number;
  readonly verificationStatus: 'UNVERIFIED';
}

/**
 * Candidate rent deduction helper matching bounded staging observations (NOT universally verified law):
 * - Residential repair & collection allowance: 25% of net rental value; commercial: 30%.
 * - Non-repair deductions prorated by rentedArea / totalArea with explicit zero-area guard (never NaN/Infinity).
 * - Vacancy allowance capped at min(max(0, annualRent - rentReceived), annualRent * unrentedMonths / 12).
 * - Negative net rental income is preserved (never silently zeroed).
 *
 * NOTE: Rev10 and computeIndividualAssessmentYearTax use explicit user-entered itemized deductions /
 * allowableDeduction overrides rather than silently auto-applying these unverified statutory repair rules.
 */
export function computeIndividualRentStatutoryDeductions(
  entry: Record<string, unknown>,
): IndividualRentStatutoryDeductionResult {
  const usage = String(entry['propertyUsage'] ?? entry['usageType'] ?? 'Residential').toLowerCase();
  const isCommercial = usage.includes('commercial') || hasVal(entry['commercialAnnualRent']) && !hasVal(entry['residentialAnnualRent']);
  const repairRatePercent: 25 | 30 = isCommercial ? 30 : 25;

  const annualRent = num(
    entry['annualRent'] ??
      (isCommercial ? entry['commercialAnnualRent'] : entry['residentialAnnualRent']),
  );
  const rentReceived = num(
    entry['rentReceived'] ??
      (isCommercial ? entry['commercialRentReceived'] : entry['residentialRentReceived']),
  );
  const tenantCharge = num(
    entry['chargePaidByTenant'] ??
      (isCommercial ? entry['commercialChargePaidByTenant'] : entry['residentialChargePaidByTenant']),
  );
  const unrentedMonths = Math.max(0, Math.min(12, num(entry['unrentedMonths'])));
  const explicitVacancy = hasVal(entry['vacancyAllowance'])
    ? Math.max(0, num(entry['vacancyAllowance']))
    : null;

  const statutoryVacancyCap =
    unrentedMonths > 0
      ? Math.min(Math.max(0, annualRent - rentReceived), (annualRent * unrentedMonths) / 12)
      : Math.max(0, annualRent - rentReceived);
  const vacancyAllowance =
    explicitVacancy !== null
      ? Math.min(explicitVacancy, Math.max(0, statutoryVacancyCap))
      : unrentedMonths > 0
        ? Math.round(statutoryVacancyCap * 100) / 100
        : 0;

  const grossAnnualValue = Math.max(annualRent, rentReceived) + tenantCharge;
  const netRentalValue = grossAnnualValue - vacancyAllowance;
  const repairAllowance = Math.round(Math.max(0, netRentalValue) * (repairRatePercent / 100) * 100) / 100;

  const totalArea = num(entry['totalArea']);
  const rentedArea = hasVal(entry['rentedArea']) ? num(entry['rentedArea']) : totalArea;
  let prorationFactor = 1;
  let zeroAreaGuarded = false;
  if (hasVal(entry['totalArea']) || hasVal(entry['rentedArea'])) {
    if (totalArea <= 0) {
      prorationFactor = 0;
      zeroAreaGuarded = true;
    } else {
      prorationFactor = Math.max(0, Math.min(1, rentedArea / totalArea));
    }
  }

  const rawNonRepair =
    num(entry['insurancePremium']) +
    num(entry['loanInterest']) +
    num(entry['municipalTax']) +
    num(entry['preRentalInterest']) +
    num(entry['landRevenue']) +
    num(entry['otherDeduction']);
  const proratedNonRepairDeductions = Math.round(rawNonRepair * prorationFactor * 100) / 100;
  const totalAllowableDeductions = Math.round((repairAllowance + proratedNonRepairDeductions) * 100) / 100;
  const netRentIncomeRaw = Math.round((netRentalValue - totalAllowableDeductions) * 100) / 100;
  const netRentIncome = Object.is(netRentIncomeRaw, -0) ? 0 : netRentIncomeRaw;

  let taxpayerShareNetRent = netRentIncome;
  if (entry['soleOwner'] === 'No' && hasVal(entry['ownershipShare'])) {
    const sharePct = Math.max(0, Math.min(100, num(entry['ownershipShare'])));
    const scaled = Math.round(netRentIncome * sharePct) / 100;
    taxpayerShareNetRent = Object.is(scaled, -0) ? 0 : scaled;
  }

  return {
    grossAnnualValue,
    vacancyAllowance,
    netRentalValue,
    repairRatePercent,
    repairAllowance,
    prorationFactor,
    zeroAreaGuarded,
    proratedNonRepairDeductions,
    totalAllowableDeductions,
    netRentIncome,
    taxpayerShareNetRent,
    verificationStatus: 'UNVERIFIED',
  };
}

function entryGrossAmount(cat: string, e: Record<string, unknown>): number {
  const type = String(e['type'] || '');
  if (cat === 'employment') {
    const allowances = Array.isArray(e['addMoreAllowances'])
      ? e['addMoreAllowances'].reduce((s: number, r: unknown) => s + num(asRecord(r)['amount']), 0)
      : 0;
    const nonCash =
      (e['nonCashRentFree'] ? num(e['rentFreeValue']) : 0) +
      (e['nonCashConcessional']
        ? Math.max(0, num(e['concessionalValue']) - num(e['concessionalRentPaid']))
        : 0) +
      (e['nonCashOther'] ? num(e['otherNonCashValue']) : 0);
    const empBase =
      num(e['basicSalary']) +
      num(e['houseRentAllowance']) +
      num(e['medicalAllowance']) +
      num(e['conveyanceAllowance']) +
      num(e['festivalBonus']) +
      num(e['banglaNewYearAllowance']) +
      num(e['salaryParticularsAmount']) +
      allowances +
      nonCash;
    if (type === 'Salary Subject to Reduced Tax Rate' && empBase === 0) {
      return num(e['taxableIncome']) + num(e['exemptIncome']);
    }
    return empBase;
  }

  if (cat === 'rent') {
    const isHouse = (String(e['propertyType'] || '') || 'House Property') !== 'Other Property';
    const hasMixed = [
      'residentialAnnualRent',
      'residentialRentReceived',
      'residentialChargePaidByTenant',
      'residentialVacancyAllowance',
      'commercialAnnualRent',
      'commercialRentReceived',
      'commercialChargePaidByTenant',
      'commercialVacancyAllowance',
    ].some((k) => hasVal(e[k]));
    if (isHouse && hasMixed && !e['rentLegacyRetainTotal']) {
      const resSide =
        Math.max(num(e['residentialAnnualRent']), num(e['residentialRentReceived'])) +
        num(e['residentialChargePaidByTenant']) -
        num(e['residentialVacancyAllowance']);
      const comSide =
        Math.max(num(e['commercialAnnualRent']), num(e['commercialRentReceived'])) +
        num(e['commercialChargePaidByTenant']) -
        num(e['commercialVacancyAllowance']);
      const gross = resSide + comSide;
      const deductions = hasVal(e['allowableDeduction'])
        ? num(e['allowableDeduction'])
        : [
            'insurancePremium',
            'loanInterest',
            'municipalTax',
            'repairCollections',
            'preRentalInterest',
            'otherDeduction',
          ].reduce((s, k) => s + num(e[k]), 0);
      let net = gross - deductions;
      if (e['soleOwner'] === 'No' && hasVal(e['ownershipShare'])) {
        net = Math.round(net * Math.max(0, Math.min(100, num(e['ownershipShare'])))) / 100;
      }
      return Object.is(net, -0) ? 0 : net;
    }
    return num(e['netTotalRent']);
  }

  if (cat === 'agriculture') {
    const sp = String(e['specialType'] || '');
    if (
      type === 'Special Agricultural Income' &&
      sp === 'Failure of deduction, collection or Payment of Source Tax [U/S 41(6)]'
    ) {
      return 0;
    }
    if (
      type === 'Special Agricultural Income' &&
      (sp === 'Sale of Capital Asset' || sp === 'Insurance/Salvage/Compensation Receipt')
    ) {
      const hasSaleInputs = ['salesProceed', 'costOfAcquisition', 'writtenDownValue'].some((k) =>
        hasVal(e[k]),
      );
      if (hasSaleInputs) {
        const val =
          Math.min(num(e['salesProceed']), num(e['costOfAcquisition'])) - num(e['writtenDownValue']);
        return Object.is(val, -0) ? 0 : val;
      }
      return num(e['agriculturalIncome']);
    }
    const hasAgriInputs = ['salesProceed', 'costOfProduction'].some((k) => hasVal(e[k]));
    const net =
      num(e['salesProceed']) -
      num(e['costOfProduction']) -
      (e['maintainBooks'] === 'Yes' ? num(e['otherAllowableDeduction']) : 0);
    if (type === 'Production of Tea or Rubber') {
      return hasAgriInputs
        ? Math.round(net * 0.6)
        : num(firstVal(e, ['agriculturalIncome', 'netIncome']));
    }
    return hasAgriInputs ? net : num(firstVal(e, ['netIncome', 'agriculturalIncome']));
  }

  if (cat === 'business') {
    if (isU56BusinessEntry(e)) {
      return 0;
    }
    const hasBizInputs = [
      'turnover',
      'costOfGoodsSold',
      'administrativeExpenses',
      'sellingExpenses',
      'otherExpenses',
      'financialExpenses',
      'depreciation',
      'amortization',
    ].some((k) => hasVal(e[k]));
    const gp = num(e['turnover']) - num(e['costOfGoodsSold']);
    const exp =
      num(e['administrativeExpenses']) +
      num(e['sellingExpenses']) +
      num(e['otherExpenses']) +
      num(e['financialExpenses']) +
      num(e['depreciation']) +
      num(e['amortization']);
    const base = hasBizInputs
      ? gp - exp
      : num(firstVal(e, ['netIncome', 'businessIncome']));
    return String(e['businessCategory'] || '') === 'Income Subject to Reduced Tax Rate'
      ? base - num(e['exemptIncome'])
      : base;
  }

  if (cat === 'capitalGain') {
    if (type === 'Signing Money/Other benefits from the Developer' && hasVal(e['grossAmount'])) {
      return num(e['grossAmount']);
    }
    if (
      type === 'Value of Flat/Apartment/Floor Space/Any other non-cash benefits etc.' &&
      hasVal(e['propertyReceivedValue'])
    ) {
      return num(e['propertyReceivedValue']) - num(e['acquisitionCost']);
    }
    const shareNet = num(e['saleProceeds']) - num(e['acquisitionCost']) - num(e['relatedExpenses']);
    if (type === 'Gain subject to reduced tax rate' && hasVal(e['saleProceeds'])) {
      return shareNet - num(e['exemptIncome']);
    }
    if (
      [
        'Transfer of business or undertaking',
        'Transfer of personal effects (Gold, Silver, Gems, Diamond, Coin, Metal, Ornament)',
        'Transfer of valuable assets (Painting, Antiques, Club Membership)',
        'Other capital gain',
        'Transfer of share of listed Company (Director/Sponsor/Placement Shareholder)',
        'Transfer of share of not-listed Company/Private Limited Company',
      ].includes(type) &&
      hasVal(e['saleProceeds'])
    ) {
      return shareNet;
    }
    if (type === 'Transfer of share of listed Company (Individual)' && hasVal(e['grossRealized'])) {
      return num(e['grossRealized']) - num(e['relatedExpenses']);
    }
    if (
      type === 'Compensation against property acquisition' &&
      ['saleProceeds', 'acquisitionCost'].some((k) => hasVal(e[k]))
    ) {
      return num(e['saleProceeds']) - num(e['acquisitionCost']);
    }
    if (
      (type === 'Transfer of property (Land Only)' ||
        type === 'Transfer of property (House/Apartment)') &&
      ['saleProceeds', 'acquisitionCost', 'excessAmount'].some((k) => hasVal(e[k]))
    ) {
      return num(e['saleProceeds']) - num(e['acquisitionCost']) + num(e['excessAmount']);
    }
    return num(firstVal(e, ['taxableIncome', 'gain']));
  }

  if (cat === 'financialAssets') {
    if (
      type === 'Securities Subject to Reduced Tax Rate' ||
      type === 'Income Subject to Reduced Tax Rate'
    ) {
      const gk = type === 'Securities Subject to Reduced Tax Rate' ? 'grossInterest' : 'grossAmountReceived';
      if ([gk, 'relatedExpenses', 'exemptIncome'].some((k) => hasVal(e[k]))) {
        return num(e[gk]) - num(e['relatedExpenses']) - num(e['exemptIncome']);
      }
      return num(firstVal(e, ['taxableIncome', 'interestIncome', 'netIncome']));
    }
    if (hasVal(e['netIncome'])) return num(e['netIncome']);
    return (
      num(firstVal(e, ['grossInterest', 'grossDividendAmount', 'grossAmountReceived'])) -
      num(firstVal(e, ['relatedFeesCharges', 'relatedExpenses', 'relatedExpense']))
    );
  }

  if (cat === 'otherSources') {
    if (type === 'Joint Venture/Profit Share') return num(e['shareOfProfit']);
    if (
      type === 'Payment from WPPF' ||
      type === 'Lottery, Puzzle, Card Game/Online Game, or Similar'
    ) {
      return num(e['grossAmountReceived']);
    }
    if (
      type === 'Meeting Fee/Honorarium etc. (with TDS)' &&
      (hasVal(e['grossAmountReceived']) || hasVal(e['relatedExpenses']))
    ) {
      return num(e['grossAmountReceived']) - num(e['relatedExpenses']);
    }
    const netVal = hasVal(e['netIncome'])
      ? num(e['netIncome'])
      : num(e['grossAmountReceived']) - num(e['relatedExpenses']);
    return type === 'Income Subject to Reduced Tax Rate' ? netVal - num(e['exemptIncome']) : netVal;
  }

  if (cat === 'firm' || cat === 'aop') {
    const sharePctRaw = hasVal(e['sharePercent']) ? e['sharePercent'] : e['taxpayerSharePercent'];
    if (
      hasVal(e['totalEntityIncome']) &&
      ['totalEntityIncome', 'sharePercent', 'taxpayerSharePercent', 'ownRemuneration', 'otherRemuneration'].some((k) =>
        hasVal(e[k]),
      )
    ) {
      const total = num(e['totalEntityIncome']);
      const ownRem = num(e['ownRemuneration']);
      const otherRem = num(e['otherRemuneration']);
      const pct = Math.max(0, Math.min(100, num(sharePctRaw)));
      return Math.round((total - ownRem - otherRem) * (pct / 100) + ownRem);
    }
    return num(e['shareOfIncome']);
  }
  if (cat === 'spouseMinor') return num(e['amount']);
  if (cat === 'foreign') return num(e['grossForeignIncome']);
  if (cat === 'exempt') {
    const netTypes = [
      'Income from Old Home',
      'Universal Pension Scheme',
      'Other Exemption under 6th Schedule Part 1',
      'Exemption by SRO',
    ];
    const gKey = type === 'Universal Pension Scheme' ? 'grossInterest' : 'grossIncome';
    if (netTypes.includes(type) && [gKey, 'relatedExpenses'].some((k) => hasVal(e[k]))) {
      return num(e[gKey]) - num(e['relatedExpenses']);
    }
    return num(e['amount']);
  }
  if (cat === 'voluntary') return num(e['amountDisclosed']);
  return 0;
}

export function computeIndividualEntryGrossAmount(
  cat: string,
  entry: Record<string, unknown>,
): number {
  return entryGrossAmount(cat, entry);
}

export type IndividualLossHeadKey =
  | 'rent'
  | 'agriculture'
  | 'business'
  | 'capitalGain'
  | 'financialAssets'
  | 'otherSources';

export interface IndividualLossHeadDef {
  readonly key: IndividualLossHeadKey;
  readonly label: string;
}

export const INDIVIDUAL_LOSS_HEAD_DEFS: readonly IndividualLossHeadDef[] = [
  { key: 'rent', label: 'Income from Rent' },
  { key: 'agriculture', label: 'Income from Agriculture' },
  { key: 'business', label: 'Income from Business or Profession' },
  { key: 'capitalGain', label: 'Capital Gains' },
  { key: 'financialAssets', label: 'Income from Financial Assets' },
  { key: 'otherSources', label: 'Income from Other Sources' },
];

export interface IndividualLossSetOffRow {
  readonly key: IndividualLossHeadKey;
  readonly label: string;
  readonly active: boolean;
  readonly net: number;
  readonly currentLoss: number;
  readonly broughtForward: number;
  readonly setOff: number;
  readonly availableLoss: number;
  readonly excessSetOff: number;
  readonly carried: number;
  readonly invalidBroughtForward: boolean;
  readonly invalidSetOffNegative: boolean;
  readonly invalidSetOffExcess: boolean;
  readonly invalidSetOff: boolean;
}

export interface IndividualLossSetOffSummary {
  readonly rows: readonly IndividualLossSetOffRow[];
  readonly currentLoss: number;
  readonly broughtForward: number;
  readonly availableLoss: number;
  readonly setOff: number;
  readonly excessSetOff: number;
  readonly carried: number;
  readonly hasInvalidSetOff: boolean;
  readonly validationIssues: readonly string[];
}

export function computeIndividualLossSetOffRows(
  rawState: unknown,
): IndividualLossSetOffSummary {
  const state = asRecord(rawState);
  const assessment = asRecord(state['assessment']);
  const entries = asRecord(state['entries']);
  const lossSetOff = asRecord(state['lossSetOff']);
  const activeSet = new Set(activeHeadKeys(assessment));
  const validationIssues: string[] = [];

  const rows: IndividualLossSetOffRow[] = INDIVIDUAL_LOSS_HEAD_DEFS.map(({ key, label }) => {
    const active = activeSet.has(key);
    const net = active
      ? asList(entries[key]).reduce((sum, entry) => sum + entryGrossAmount(key, entry), 0)
      : 0;
    const cleanNet = Object.is(net, -0) ? 0 : net;
    const currentLoss = cleanNet < 0 ? Math.abs(cleanNet) : 0;
    const row = asRecord(lossSetOff[key]);
    const rawBfVal = row['broughtForward'];
    const rawSetOffVal = row['setOffCurrentYear'];
    const rawBfNum = num(rawBfVal);
    const broughtForward = Math.max(0, rawBfNum);
    const setOff = num(rawSetOffVal);
    const availableLoss = currentLoss + broughtForward;
    const excessSetOff = Math.max(0, setOff - availableLoss);
    const invalidBroughtForward = active && isInvalidNonNegLossInput(rawBfVal);
    const invalidSetOffNegative = active && isInvalidNonNegLossInput(rawSetOffVal);
    const invalidSetOffExcess = active && !invalidSetOffNegative && excessSetOff > 0;
    const invalidSetOff =
      active && (invalidBroughtForward || invalidSetOffNegative || invalidSetOffExcess);
    const carried = Math.max(0, availableLoss - Math.max(0, setOff));

    if (invalidBroughtForward) {
      validationIssues.push(
        `Set Off of Losses (${label}): brought-forward loss cannot be negative.`,
      );
    }
    if (invalidSetOffNegative) {
      validationIssues.push(
        `Set Off of Losses (${label}): set-off amount cannot be negative.`,
      );
    }
    if (invalidSetOffExcess) {
      validationIssues.push(
        `Set Off of Losses (${label}): set-off (${setOff}) cannot exceed available loss (${availableLoss}).`,
      );
    }

    return {
      key,
      label,
      active,
      net: cleanNet,
      currentLoss,
      broughtForward: rawBfNum,
      setOff,
      availableLoss,
      excessSetOff,
      carried,
      invalidBroughtForward,
      invalidSetOffNegative,
      invalidSetOffExcess,
      invalidSetOff,
    };
  });

  let currentLoss = 0;
  let broughtForward = 0;
  let availableLoss = 0;
  let setOff = 0;
  let excessSetOff = 0;
  let carried = 0;
  let hasInvalidSetOff = false;

  for (const r of rows) {
    if (!r.active) continue;
    currentLoss += r.currentLoss;
    broughtForward += r.broughtForward;
    availableLoss += r.availableLoss;
    setOff += r.setOff;
    excessSetOff += r.excessSetOff;
    carried += r.carried;
    if (r.invalidSetOff) hasInvalidSetOff = true;
  }

  return {
    rows,
    currentLoss,
    broughtForward,
    availableLoss,
    setOff,
    excessSetOff,
    carried,
    hasInvalidSetOff,
    validationIssues,
  };
}

export function buildSroEntryBaseFingerprint(
  cat: string,
  entry: Record<string, unknown>,
): string {
  const gross = entryGrossAmount(cat, entry);
  const exempt = Math.max(0, num(entry['exemptIncome']));
  const isSalarySro =
    cat === 'employment' && String(entry['type'] || '') === 'Salary Subject to Reduced Tax Rate';
  const taxable = isSalarySro ? (gross >= exempt ? gross - exempt : 0) : gross;
  const sroRef = String(entry['sroNo'] ?? entry['sroReference'] ?? '').trim();
  const sroYr = String(entry['sroYear'] ?? '').trim();
  return `${cat}|${String(entry['type'] || entry['businessCategory'] || '')}|${taxable}|${exempt}|${sroRef}|${sroYr}`;
}

function assetRowAmount(secKey: string, row: Record<string, unknown>): number {
  if (secKey === 'businessCapital' || secKey === 'otherBusinessCapital') {
    return hasVal(row['businessCapital'])
      ? num(row['businessCapital'])
      : num(row['totalBusinessAssets']) - num(row['businessLiabilities']);
  }
  if (secKey === 'directorShares') return num(row['shareValue']);
  if (secKey === 'partnershipCapital') return num(row['capital']);
  if (secKey === 'nonAgriculturalProperty' || secKey === 'agriculturalProperty') {
    return hasVal(row['endingCost']) ? num(row['endingCost']) : num(row['beginningCost']);
  }
  if (secKey === 'sharesDebentures') return num(row['value']);
  if (secKey === 'cash') return num(row['cashInHand']) + num(row['cashAtBank']);
  if (
    secKey === 'outsideBusinessLiabilities' ||
    secKey === 'nonInstitutionalLiabilities' ||
    secKey === 'otherLiabilities'
  ) {
    return num(row['liabilityAmount']);
  }
  return num(row['assetValue']);
}

function computeNetWealth(assetsRaw: unknown): number {
  const assets = asRecord(assetsRaw);
  const assetKeys = [
    'businessCapital',
    'directorShares',
    'otherBusinessCapital',
    'partnershipCapital',
    'nonAgriculturalProperty',
    'agriculturalProperty',
    'sharesDebentures',
    'sanchayapatra',
    'fdr',
    'dps',
    'loansGiven',
    'providentFunds',
    'motorVehicle',
    'preciousItems',
    'householdGoods',
    'otherSignificantAssets',
    'cash',
    'otherFinancialAssets',
  ];
  const liabilityKeys = [
    'outsideBusinessLiabilities',
    'nonInstitutionalLiabilities',
    'otherLiabilities',
  ];
  let gross = 0;
  let liabilities = 0;
  for (const k of assetKeys) {
    for (const row of asList(assets[k])) gross += assetRowAmount(k, row);
  }
  for (const k of liabilityKeys) {
    for (const row of asList(assets[k])) liabilities += assetRowAmount(k, row);
  }
  return gross - liabilities;
}

function motorVehicleEnvSurchargeForCc(cc: number): number {
  if (cc <= 1500) return 25000;
  if (cc <= 2000) return 50000;
  if (cc <= 2500) return 75000;
  if (cc <= 3000) return 150000;
  if (cc <= 3500) return 200000;
  return 350000;
}

export function computeIndividualAssessmentYearTax(
  rawState: unknown,
): IndividualTaxComputationResult {
  const state = asRecord(rawState);
  const assessment = asRecord(state['assessment']);
  const entries = asRecord(state['entries']);
  const payment = asRecord(state['payment']);
  const assets = asRecord(state['assets']);
  const lossSetOff = asRecord(state['lossSetOff']);

  const assessmentYear = String(assessment['year'] || '2026-2027');
  const isYearVerified = assessmentYear === '2026-2027' || assessmentYear === '2027-2028';
  const isTaxableIncomeYes = assessment['taxable'] !== 'No';
  const residentStatus = String(assessment['resident'] || 'Resident');
  const nonResidentNationality = String(assessment['nonResidentNationality'] || '');
  const isNewTaxpayer = Boolean(assessment['isNewTaxpayer']);

  const heads = activeHeadKeys(assessment);
  let regularTaxableIncome = 0;
  let sroTaxableIncome = 0;
  let exemptIncome = 0;
  let rebateExcludedFirmAopAndFinalIncome = 0;
  let tobaccoNetProfit = 0;
  let u41Liability = 0;
  let u56Liability = 0;
  let hasUnknownEmploymentValuation = false;

  const sroEntries: IndividualSroEntryBreakdown[] = [];
  const headTotalsSignature: string[] = [];

  for (const cat of heads) {
    const list = asList(entries[cat]);
    let catRegular = 0;
    let catSro = 0;
    list.forEach((e, idx) => {
      if (cat === 'employment' && Boolean(e['nonCashVehicle'])) {
        hasUnknownEmploymentValuation = true;
      }
      if (
        cat === 'agriculture' &&
        String(e['type'] || '') === 'Special Agricultural Income' &&
        String(e['specialType'] || '') ===
          'Failure of deduction, collection or Payment of Source Tax [U/S 41(6)]'
      ) {
        const tdsApp = num(e['tdsApplicableAmount']);
        u41Liability += tdsApp + Math.round(tdsApp * 0.5);
        return;
      }
      if (cat === 'business' && isU56BusinessEntry(e)) {
        const tdsApp = sumU56TdsApplicable(e);
        u56Liability += tdsApp + Math.round(tdsApp * 0.5);
        return;
      }

      const gross = entryGrossAmount(cat, e);
      if (cat === 'exempt') {
        exemptIncome += gross;
        return;
      }

      if (
        cat === 'business' &&
        (String(e['businessCategory'] || '') === 'Manufacturing of Tobacco Products' ||
          String(e['specialType'] || '') === 'Manufacturing of Tobacco Products')
      ) {
        tobaccoNetProfit += Math.max(0, gross);
      }

      if (isReducedRateEntry(cat, e)) {
        const ex = Math.max(0, num(e['exemptIncome']));
        const tx =
          cat === 'employment'
            ? gross >= ex
              ? gross - ex
              : 0
            : Math.max(0, gross);
        sroTaxableIncome += tx;
        exemptIncome += ex;
        catSro += tx;

        const baseFingerprint = buildSroEntryBaseFingerprint(cat, e);
        const storedBaseFp =
          typeof e['_applicableTaxBaseFp'] === 'string' ? String(e['_applicableTaxBaseFp']) : '';
        const explicitStale = Boolean(e['_applicableTaxStale']);
        const parsedTax = nonNegNumOrNull(e['applicableTax']);
        const isStale =
          explicitStale || (storedBaseFp !== '' && storedBaseFp !== baseFingerprint && tx > 0);
        const isMissingTax = tx > 0 && parsedTax === null;

        sroEntries.push({
          category: cat,
          entryIndex: idx,
          type: String(e['type'] || e['businessCategory'] || 'Reduced Rate'),
          grossAmount: cat === 'employment' ? gross : gross + ex,
          exemptAmount: ex,
          taxableAmount: tx,
          applicableTaxRaw: e['applicableTax'],
          applicableTaxValue: isStale ? null : parsedTax,
          baseFingerprint,
          isStale,
          isMissingTax,
        });
      } else {
        regularTaxableIncome += gross;
        catRegular += gross;
        const isFinalTaxBiz =
          cat === 'business' &&
          (String(e['businessCategory'] || '') === 'Business Subject to Final Tax' ||
            Boolean(e['isFinalTax']));
        if (cat === 'firm' || cat === 'aop' || isFinalTaxBiz || Boolean(e['isSection163Final'])) {
          rebateExcludedFirmAopAndFinalIncome += Math.max(0, gross);
        }
      }
    });
    headTotalsSignature.push(`${cat}:${catRegular}:${catSro}`);
  }

  const totalSourceTaxFailureLiability = u41Liability + u56Liability;
  const tobaccoSurcharge = Math.round(Math.max(0, tobaccoNetProfit) * 0.025);

  const hasStaleSroTax = sroEntries.some((s) => s.isStale);
  const hasMissingSroTax = sroEntries.some((s) => s.isMissingTax);
  const derivedTaxSro = sroEntries.reduce(
    (sum, s) => sum + (s.isStale || s.applicableTaxValue === null ? 0 : s.applicableTaxValue),
    0,
  );

  // Category & zero-rate exemption threshold (FA 2026 Gazette p.20424)
  const freedomFighter = Boolean(assessment['freedomFighter']);
  const disability = Boolean(assessment['disabilityOrThirdGender']);
  const womanOrSenior65 = Boolean(assessment['womanOrSenior65']);
  const guardianOfDisabled = Boolean(assessment['guardianOfDisabled']);
  const rawDepCount = assessment['guardianDependentCount'] ?? assessment['guardianDisabledDependents'];
  const guardianDepCount = guardianOfDisabled
    ? Math.max(1, Math.floor(num(rawDepCount) || 1))
    : 0;

  let baseThreshold = 400000;
  let categoryLabel = 'General Individual';
  if (freedomFighter) {
    baseThreshold = 550000;
    categoryLabel = 'War-wounded Gazetted Freedom / July Fighter';
  } else if (disability) {
    baseThreshold = 525000;
    categoryLabel = 'Person with Disability / Third Gender';
  } else if (womanOrSenior65) {
    baseThreshold = 450000;
    categoryLabel = 'Woman / Taxpayer aged 65+';
  }

  const isForeignNonResident =
    residentStatus === 'Non Resident' && nonResidentNationality === 'Foreign';
  const zeroRateThreshold = isForeignNonResident
    ? 0
    : baseThreshold + guardianDepCount * 50000;
  if (guardianOfDisabled && !isForeignNonResident) {
    categoryLabel += ` + ${guardianDepCount} disabled dependent(s)`;
  }
  if (isForeignNonResident) {
    categoryLabel = 'Non-Resident Foreign Individual (30% flat)';
  } else if (residentStatus === 'Non Resident' && nonResidentNationality === 'Bangladeshi') {
    categoryLabel = `${categoryLabel} (Non-Resident Bangladeshi)`;
  }

  // Allowable investment rebate base (only when claim === 'Yes')
  const rebateClaimYes = assessment['investmentRebateClaim'] === 'Yes';
  const rebateEnabled = Array.isArray(state['rebateEnabled'])
    ? (state['rebateEnabled'] as unknown[]).map((x) => String(x))
    : [];
  const rebatesObj = asRecord(state['rebates']);
  const rebateNames = [
    'Life Insurance Premium',
    'Deposit Pension Scheme (DPS)',
    'Approved Sanchayapatra and Other Government Securities',
    'Unit Certificate / Mutual Fund / ETF / Joint Investment Scheme',
    'Listed Stocks or Shares',
    'General Provident Fund (GPF)',
    'Recognized Provident Fund (RPF)',
    'Approved Superannuation Fund',
    'Approved Benevolent Fund & Group Insurance Premium',
    'Zakat Fund',
    'Universal Pension Scheme',
    'Other investment under Sixth Schedule Part 3',
    'Investment under SRO',
  ];
  let allowableInvestmentTotal = 0;
  if (rebateClaimYes) {
    rebateNames.forEach((name, idx) => {
      if (!rebateEnabled.includes(name)) return;
      for (const row of asList(rebatesObj[String(idx)])) {
        allowableInvestmentTotal += Math.max(0, num(row['allowableAmount']));
      }
    });
  }

  // Wealth & asset triggers
  const netWealth = computeNetWealth(assets);
  const motorVehicles = asList(assets['motorVehicle']);
  const nonMotoCars = motorVehicles.filter((mv) => {
    const vt = String(mv['vehicleType'] || '').trim();
    return vt !== 'Motorcycle';
  });
  const motorCarCount = nonMotoCars.length;

  let totalHouseFloorAreaSqFt = 0;
  let hasAmbiguousHouseFloorArea = false;
  for (const prop of asList(assets['nonAgriculturalProperty'])) {
    const fl = num(prop['floorArea']);
    if (fl > 0) {
      totalHouseFloorAreaSqFt += fl;
    }
    const unit = String(prop['areaUnit'] || '').trim().toLowerCase();
    if (fl > 0 && unit && !/sq|ft|sft/.test(unit)) {
      hasAmbiguousHouseFloorArea = true;
    }
  }

  // Active loss set-off check
  const activeLossSetOffTotal = heads.reduce((s, k) => {
    const row = asRecord(lossSetOff[k]);
    return s + Math.max(0, num(row['setOffCurrentYear']));
  }, 0);

  // Unverified checks
  const unverifiedReasons: string[] = [];
  const staleReasons: string[] = [];

  if (!isYearVerified) {
    unverifiedReasons.push(
      `Prior Assessment Year (${assessmentYear}) statutory thresholds and minimum tax rules differ from Finance Act 2026 and are UNVERIFIED.`,
    );
  }
  if (hasUnknownEmploymentValuation) {
    unverifiedReasons.push(
      'Employment non-cash Vehicle Facility valuation is UNVERIFIED and cannot be treated as 0 BDT.',
    );
  }
  if (residentStatus === 'Non Resident' && !nonResidentNationality && regularTaxableIncome > 0) {
    unverifiedReasons.push(
      'Non-resident nationality (Bangladeshi vs Foreign citizen) is not specified; Schedule 2 slab eligibility vs 30% flat rate is UNVERIFIED.',
    );
  }
  if (hasMissingSroTax) {
    unverifiedReasons.push(
      'Reduced-rate (SRO) income is declared without Applicable Tax as per SRO entered.',
    );
  }
  if (hasStaleSroTax) {
    staleReasons.push(
      'SRO taxable/exempt income changed after Applicable Tax was entered; prior SRO tax figure is stale and excluded.',
    );
  }
  if (activeLossSetOffTotal > 0) {
    unverifiedReasons.push(
      'Brought-forward / current-year loss set-off ordering and inter-head caps under ITA 2023 remain UNVERIFIED.',
    );
  }
  if (hasAmbiguousHouseFloorArea) {
    unverifiedReasons.push(
      'House property area unit may not be Square Feet; >8,000 sq ft wealth surcharge condition requires verification.',
    );
  }
  if (heads.includes('rent')) {
    const hasUnverifiedRentDeduction = asList(entries['rent']).some((e) => {
      const propType = String(e['propertyType'] || 'House Property');
      if (propType === 'Other Property') return false;
      const hasRentInputs = [
        'residentialAnnualRent',
        'residentialRentReceived',
        'commercialAnnualRent',
        'commercialRentReceived',
        'annualRent',
        'rentReceived',
      ].some((k) => hasVal(e[k]) && num(e[k]) > 0);
      return hasRentInputs && !hasVal(e['allowableDeduction']) && !hasVal(e['repairCollections']);
    });
    if (hasUnverifiedRentDeduction) {
      unverifiedReasons.push(
        'House property statutory repair allowance (25%/30%), area-month proration, and vacancy cap rules are UNVERIFIED; calculation uses entered itemized deductions.',
      );
    }
  }

  // Environmental surcharge verification & derivation
  let derivedEnvironmentalSurcharge: number | null = 0;
  if (motorCarCount > 1) {
    const hasElectricKw = nonMotoCars.some(
      (mv) => String(mv['engineCapacityUnit'] || 'CC').toUpperCase() === 'KW',
    );
    const hasMissingCapacity = nonMotoCars.some((mv) => !hasVal(mv['engineCapacityValue']));
    if (hasElectricKw || hasMissingCapacity) {
      derivedEnvironmentalSurcharge = null;
      unverifiedReasons.push(
        'Environmental surcharge for >1 motor vehicle with electric (KW) rating or unspecified engine capacity is UNVERIFIED.',
      );
    } else {
      const sortedCcs = nonMotoCars
        .map((mv) => num(mv['engineCapacityValue']))
        .sort((a, b) => a - b);
      // Lowest capacity car is exempt under FA 2026 Schedule 2 Part III
      derivedEnvironmentalSurcharge = sortedCcs
        .slice(1)
        .reduce((sum, cc) => sum + motorVehicleEnvSurchargeForCc(cc), 0);
    }
  }

  const totalTaxableIncome = Math.max(0, regularTaxableIncome) + sroTaxableIncome;

  // Fingerprint of all tax-affecting inputs
  const mvSig = motorVehicles
    .map(
      (mv) =>
        `${String(mv['vehicleType'] || '')}:${String(mv['engineCapacityValue'] || '')}:${String(mv['engineCapacityUnit'] || '')}`,
    )
    .join(',');
  const sroSig = sroEntries
    .map((s) => `${s.baseFingerprint}:${s.applicableTaxValue ?? 'blank'}`)
    .join(';');

  const taxBaseFingerprint = [
    assessmentYear,
    isTaxableIncomeYes ? 'T1' : 'T0',
    residentStatus,
    nonResidentNationality,
    freedomFighter ? 'FF1' : 'FF0',
    disability ? 'DIS1' : 'DIS0',
    womanOrSenior65 ? 'W1' : 'W0',
    guardianOfDisabled ? `G${guardianDepCount}` : 'G0',
    isNewTaxpayer ? 'NEW1' : 'NEW0',
    rebateClaimYes ? `REB:${allowableInvestmentTotal}` : 'REB0',
    headTotalsSignature.join(','),
    sroSig,
    `W:${netWealth}`,
    `MV:${mvSig}`,
    `HF:${totalHouseFloorAreaSqFt}`,
    `TOB:${tobaccoSurcharge}`,
    `U41:${u41Liability}`,
    `U56:${u56Liability}`,
  ].join('|');

  const taxContextFingerprint = `${taxBaseFingerprint}|EXP_SRO_RAW:${sroEntries.map((s) => String(s.applicableTaxRaw ?? '')).join(',')}`;

  // Stale manual override detection
  const storedManualFp =
    typeof payment['_manualTaxBaseFp'] === 'string' ? String(payment['_manualTaxBaseFp']) : '';
  const hasStaleManualTax =
    Boolean(payment['_manualTaxStale']) ||
    (storedManualFp !== '' && storedManualFp !== taxBaseFingerprint);
  if (hasStaleManualTax) {
    staleReasons.push(
      'Income, exemption, category, or wealth inputs changed after tax figures were entered; previously entered tax is stale.',
    );
  }

  // Regular tax slab computation (FA 2026)
  const canComputeRegularSlabs =
    isYearVerified &&
    !hasUnknownEmploymentValuation &&
    !(residentStatus === 'Non Resident' && !nonResidentNationality && regularTaxableIncome > 0);

  const slabLines: IndividualTaxSlabLine[] = [];
  let derivedTaxRegular: number | null = null;
  let derivedInvestmentRebate: number | null = null;
  let derivedMinimumTax: number | null = null;
  let wealthSurchargeRatePercent = 0;
  let derivedWealthSurcharge: number | null = null;

  if (canComputeRegularSlabs) {
    if (!isTaxableIncomeYes || regularTaxableIncome <= 0) {
      derivedTaxRegular = 0;
    } else if (isForeignNonResident) {
      const t = Math.round(regularTaxableIncome * 0.3);
      slabLines.push({
        label: 'Non-resident foreign individual flat rate',
        sliceAmount: regularTaxableIncome,
        ratePercent: 30,
        taxAmount: t,
      });
      derivedTaxRegular = t;
    } else {
      let rem = regularTaxableIncome;
      const tiers: Array<[string, number, number]> = [
        [`First ৳${zeroRateThreshold.toLocaleString('en-US')} (Exemption threshold)`, zeroRateThreshold, 0],
        ['Next ৳300,000', 300000, 10],
        ['Next ৳400,000', 400000, 15],
        ['Next ৳500,000', 500000, 20],
        ['Next ৳2,000,000', 2000000, 25],
        ['Remaining balance', Number.POSITIVE_INFINITY, 30],
      ];
      let taxSum = 0;
      for (const [label, limit, rate] of tiers) {
        if (rem <= 0) break;
        const slice = Math.min(rem, limit);
        const tax = (slice * rate) / 100;
        taxSum += tax;
        slabLines.push({
          label,
          sliceAmount: slice,
          ratePercent: rate,
          taxAmount: Math.round(tax),
        });
        rem -= slice;
      }
      derivedTaxRegular = Math.round(taxSum);
    }

    // Rebate (ITA 2023 s.78 FA 2026: excludes exempt, SRO, Firm, AoP, and final-tax income)
    const rebateEligibleIncome = Math.max(
      0,
      regularTaxableIncome - rebateExcludedFirmAopAndFinalIncome,
    );
    const threePct = Math.round(0.03 * rebateEligibleIncome);
    const tenPct = Math.round(0.1 * allowableInvestmentTotal);
    const cap = 750000;
    const rawRebate =
      rebateClaimYes && !isForeignNonResident && derivedTaxRegular > 0
        ? Math.min(threePct, tenPct, cap, derivedTaxRegular)
        : 0;
    derivedInvestmentRebate = rawRebate;

    // Minimum tax (Gazette p.20425)
    derivedMinimumTax =
      isTaxableIncomeYes && totalTaxableIncome > zeroRateThreshold
        ? isNewTaxpayer
          ? 1000
          : 5000
        : 0;

    // Wealth Surcharge (Schedule 2 Part II)
    if (netWealth > 500000000) wealthSurchargeRatePercent = 35;
    else if (netWealth > 200000000) wealthSurchargeRatePercent = 30;
    else if (netWealth > 100000000) wealthSurchargeRatePercent = 20;
    else if (netWealth > 40000000 || motorCarCount > 1 || totalHouseFloorAreaSqFt > 8000) {
      wealthSurchargeRatePercent = 10;
    }

    const grossTaxAll = derivedTaxRegular + derivedTaxSro;
    const afterRebate = Math.max(0, grossTaxAll - derivedInvestmentRebate);
    const payableBeforeSurcharge =
      derivedMinimumTax > 0 || totalTaxableIncome > 0
        ? Math.max(afterRebate, derivedMinimumTax)
        : afterRebate;
    derivedWealthSurcharge = Math.round(
      (payableBeforeSurcharge * wealthSurchargeRatePercent) / 100,
    );
  }

  const hasUnknownTaxLiability =
    hasUnknownEmploymentValuation ||
    hasStaleSroTax ||
    hasMissingSroTax ||
    hasStaleManualTax ||
    derivedEnvironmentalSurcharge === null;

  const verificationStatus: IndividualTaxComputationResult['verificationStatus'] =
    !isYearVerified || hasUnknownEmploymentValuation
      ? 'UNVERIFIED'
      : unverifiedReasons.length > 0 || staleReasons.length > 0
        ? 'PARTIAL_UNVERIFIED'
        : 'VERIFIED';

  const rebateEligibleIncomeFinal = Math.max(
    0,
    regularTaxableIncome - rebateExcludedFirmAopAndFinalIncome,
  );
  const threePctCap = Math.round(0.03 * rebateEligibleIncomeFinal);
  const tenPctCap = Math.round(0.1 * allowableInvestmentTotal);

  const it10bRequired =
    netWealth > 5000000 ||
    motorCarCount > 0 ||
    Boolean(assessment['it10bGrossWealth'] === true || assessment['it10bGrossWealth'] === 'Yes') ||
    Boolean(assessment['it10bMotorCar'] === true || assessment['it10bMotorCar'] === 'Yes') ||
    Boolean(assessment['it10bOffshoreProperty'] === true || assessment['it10bOffshoreProperty'] === 'Yes') ||
    Boolean(assessment['it10bShareholderDirector'] === true || assessment['it10bShareholderDirector'] === 'Yes') ||
    Boolean(assessment['it10bHouseProperty'] === true || assessment['it10bHouseProperty'] === 'Yes');

  const it10bbRequired = isTaxableIncomeYes || totalTaxableIncome > 0 || exemptIncome > 0;

  return {
    assessmentYear,
    isYearVerified,
    isTaxableIncomeYes,
    residentStatus,
    nonResidentNationality,
    zeroRateThreshold,
    categoryLabel,
    regularTaxableIncome,
    sroTaxableIncome,
    exemptIncome,
    totalTaxableIncome,
    slabLines,
    derivedTaxRegular,
    derivedTaxSro,
    allowableInvestmentTotal,
    rebateEligibleIncome: rebateEligibleIncomeFinal,
    rebateThreePercentCap: threePctCap,
    rebateTenPercentCap: tenPctCap,
    rebateStatutoryCap: 750000,
    derivedInvestmentRebate,
    isNewTaxpayer,
    derivedMinimumTax,
    netWealth,
    motorCarCount,
    totalHouseFloorAreaSqFt,
    wealthSurchargeRatePercent,
    derivedWealthSurcharge,
    derivedEnvironmentalSurcharge,
    tobaccoSurcharge,
    u41Liability,
    u56Liability,
    totalSourceTaxFailureLiability,
    rebateExcludedFirmAopAndFinalIncome,
    it10bRequired,
    it10bbRequired,
    sroEntries,
    hasStaleSroTax,
    hasMissingSroTax,
    hasStaleManualTax,
    hasUnknownEmploymentValuation,
    hasUnknownTaxLiability,
    verificationStatus,
    unverifiedReasons,
    staleReasons,
    taxContextFingerprint,
    taxBaseFingerprint,
  };
}
