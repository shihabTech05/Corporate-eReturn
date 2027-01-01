export type ParityItemCategory =
  | 'assessment'
  | 'employment'
  | 'financialAssets'
  | 'rent'
  | 'agriculture'
  | 'business'
  | 'capitalGain'
  | 'otherSources'
  | 'firm'
  | 'aop'
  | 'foreign'
  | 'spouseMinor'
  | 'exempt'
  | 'rebate'
  | 'expenditure'
  | 'assets'
  | 'taxPayment'
  | 'crossCutting'
  | 'runtimeBoundary';

export type ParityItemStatus =
  | 'implemented'
  | 'excluded-simulation-boundary'
  | 'excluded-unverified-rule';

export interface IndividualParityManifestItem {
  readonly id: string;
  readonly section: string;
  readonly category: ParityItemCategory;
  readonly title: string;
  readonly status: ParityItemStatus;
  readonly componentPaths: readonly string[];
  readonly testIds: readonly string[];
  readonly notes?: string;
}

const REG_PROTOTYPE = 'public/corporate-ereturn-interactive-prototype-rev10.html';
const TAX_COMPUTATION = 'src/app/features/individual-return/individual-tax-computation.rules.ts';
const TAX_CALC = 'src/app/features/individual-return/individual-tax-calculation.rules.ts';
const ASSESS_MODAL = 'src/app/features/individual-return/individual-assessment-modal/individual-assessment-modal.rules.ts';
const TAX_ASSESS_COMP = 'src/app/shared/components/tax-assessment/tax-assessment.component.ts';
const REVISED_RULES = 'src/app/features/individual-return/individual-revised-return.rules.ts';
const HIST_RULES = 'src/app/features/individual-return/individual-historical-fixture.rules.ts';
const HIST_COMP = 'src/app/features/individual-return/individual-historical-section.component.ts';
const SIM_RULES = 'src/app/core/state/simulated-payment.rules.ts';

function fIdRange(
  start: number,
  end: number,
  section: string,
  category: ParityItemCategory,
  titles: readonly string[],
  status: ParityItemStatus = 'implemented',
  componentPaths: readonly string[] = [REG_PROTOTYPE],
  testIds: readonly string[] = ['PARITY-MANIFEST'],
  notes?: string,
): IndividualParityManifestItem[] {
  const out: IndividualParityManifestItem[] = [];
  for (let n = start; n <= end; n++) {
    const id = `ER5-F${String(n).padStart(3, '0')}`;
    const title = titles[n - start];
    if (!title) {
      throw new Error(`Missing exact Section K title for ${id}`);
    }
    out.push({ id, section, category, title, status, componentPaths, testIds, notes });
  }
  return out;
}

/**
 * Exact Section K parity manifest aligned 1:1 with eReturn_Individual_Gemini_Reference.txt:
 * - ER5-F001..ER5-F163: 163 functional groups (all implemented locally; payment methods simulated).
 * - ER5-F164..ER5-F168: 5 current runtime evidence boundaries.
 */
export const INDIVIDUAL_PARITY_MANIFEST: readonly IndividualParityManifestItem[] = [
  // ER5-F001..ER5-F006: Assessment
  ...fIdRange(
    1,
    6,
    'Assessment',
    'assessment',
    [
      'Return Scheme',
      'Assessment Year',
      'Income Year From / To',
      'Resident Status',
      'Tax Exempted Income Yes/No',
      'Has taxable income / source gating',
    ],
    'implemented',
    [ASSESS_MODAL, TAX_ASSESS_COMP, REG_PROTOTYPE],
    ['ASSESS-FLOW', 'CE-01'],
  ),

  // ER5-F007..ER5-F013: Assessment — Heads of Income
  ...fIdRange(
    7,
    13,
    'Assessment — Heads of Income',
    'assessment',
    [
      'Income from Employment',
      'Income from Rent',
      'Income from Agriculture',
      'Income from Business',
      'Capital Gains',
      'Income from Financial Assets',
      'Income from Other Sources',
    ],
    'implemented',
    [ASSESS_MODAL, TAX_ASSESS_COMP, REG_PROTOTYPE],
    ['ASSESS-HEADS', 'CE-02'],
  ),

  // ER5-F014..ER5-F015: Assessment — Additional Information
  ...fIdRange(
    14,
    15,
    'Assessment — Additional Information',
    'assessment',
    [
      'Main source/location of income',
      'Other income information',
    ],
    'implemented',
    [ASSESS_MODAL, TAX_ASSESS_COMP, REG_PROTOTYPE],
    ['ASSESS-GUARDIAN', 'ASSESS-FLOW'],
  ),

  // ER5-F016..ER5-F017: Assessment — IT-10B Requirement
  ...fIdRange(
    16,
    17,
    'Assessment — IT-10B Requirement',
    'assessment',
    [
      'Asset amount / asset-related trigger inputs',
      'Motor vehicle indicator',
    ],
    'implemented',
    [ASSESS_MODAL, TAX_ASSESS_COMP, REG_PROTOTYPE],
    ['ASSESS-IT10B'],
  ),

  // ER5-F018..ER5-F023: Income — Employment
  ...fIdRange(
    18,
    23,
    'Income — Employment',
    'employment',
    [
      'Employment Type',
      'Employer / employment record identity',
      'Gross employment income / pay components',
      'Exempt employment amount',
      'Taxable employment income',
      'Add More / multiple employment records',
    ],
    'implemented',
    [REG_PROTOTYPE, TAX_COMPUTATION, REVISED_RULES],
    ['EMP-BRANCHES', 'EMP-57-ROWS', 'EMP-NONCASH'],
  ),

  // ER5-F024..ER5-F032: Income — Financial Assets
  ...fIdRange(
    24,
    32,
    'Income — Financial Assets',
    'financialAssets',
    [
      'Financial Assets Type',
      'Instrument/account/category identity fields',
      'Value',
      'Gross income/profit',
      'Expense',
      'Exempt amount',
      'Taxable amount',
      'Tax applicable / tax amount',
      'Add Another / multiple financial asset records',
    ],
    'implemented',
    [REG_PROTOTYPE, REVISED_RULES],
    ['FIN-ASSETS-105'],
  ),

  // ER5-F033..ER5-F041: Income — Rent
  ...fIdRange(
    33,
    41,
    'Income — Rent',
    'rent',
    [
      'Property Type',
      'Property identity/location',
      'Ownership share',
      'Residential/commercial period',
      'Gross rent / annual rental value',
      'Allowable deductions / expenses',
      'Special rental income',
      'Rent Summary',
      'Add Another Property',
    ],
    'implemented',
    [REG_PROTOTYPE, REVISED_RULES],
    ['RENT-MIXED-COOWNER'],
  ),

  // ER5-F042..ER5-F051: Income — Agriculture
  ...fIdRange(
    42,
    51,
    'Income — Agriculture',
    'agriculture',
    [
      'Agriculture Type',
      'Cultivation / farming income',
      'Gross agricultural receipts/income',
      'Agricultural expenses/deductions',
      'Net agricultural income',
      'Exempt / SRO agricultural branch',
      'Tea / rubber split',
      'Other agricultural income',
      'Special agricultural income',
      'Add Another agriculture record',
    ],
    'implemented',
    [REG_PROTOTYPE, TAX_COMPUTATION, REVISED_RULES],
    ['AGRI-U41', 'TAX-U41-U56'],
  ),

  // ER5-F052..ER5-F064: Income — Business
  ...fIdRange(
    52,
    64,
    'Income — Business',
    'business',
    [
      'Business Income Type',
      'Regular Business Income',
      'Business Subject to Minimum Tax / profession-consultancy-services',
      'Tobacco business branch',
      'Tea / rubber business component',
      'Reduced-rate business branch',
      'Special business branch',
      'Gross receipts / sales / revenue',
      'Allowable expenses / deductions',
      'Bad Debt Expense',
      'Net Profit',
      'Balance sheet / business capital summary',
      'Add More / multiple business records',
    ],
    'implemented',
    [REG_PROTOTYPE, TAX_COMPUTATION, REVISED_RULES],
    ['BIZ-U56', 'BIZ-TOBACCO-25', 'TAX-U41-U56'],
  ),

  // ER5-F065..ER5-F071: Income — Capital Gain
  ...fIdRange(
    65,
    71,
    'Income — Capital Gain',
    'capitalGain',
    [
      'Capital Gain Type / Category',
      'Asset/disposal identity',
      'Disposal/transfer consideration',
      'Cost/base information',
      'Gain amount',
      'Special/reduced-rate branch',
      'Add Another Category',
    ],
    'implemented',
    [REG_PROTOTYPE, TAX_COMPUTATION, REVISED_RULES],
    ['GAIN-13'],
  ),

  // ER5-F072..ER5-F080: Income — Other Sources
  ...fIdRange(
    72,
    80,
    'Income — Other Sources',
    'otherSources',
    [
      'Other Source Category',
      'Royalty / WPPF / license / technical / intangible-income branch',
      'Cash subsidy branch',
      'Lottery / game branch',
      'TDS-related other income branch',
      'Any Other Income',
      'Reduced-rate income branch',
      'Income amount / taxable amount',
      'Add Another record',
    ],
    'implemented',
    [REG_PROTOTYPE, REVISED_RULES],
    ['OTHER-SOURCES'],
  ),

  // ER5-F081..ER5-F083: Income — Firm
  ...fIdRange(
    81,
    83,
    'Income — Firm',
    'firm',
    [
      'Entity/person/source identity fields',
      'Income/share amount',
      'Add More / multiple records',
    ],
    'implemented',
    [REG_PROTOTYPE, TAX_COMPUTATION],
    ['FIRM-AOP-SHARE'],
  ),

  // ER5-F084..ER5-F085: Income — AoP
  ...fIdRange(
    84,
    85,
    'Income — AoP',
    'aop',
    [
      'Entity/person/source identity fields',
      'Income/share amount',
    ],
    'implemented',
    [REG_PROTOTYPE, TAX_COMPUTATION],
    ['FIRM-AOP-SHARE'],
  ),

  // ER5-F086..ER5-F087: Income — Foreign Income
  ...fIdRange(
    86,
    87,
    'Income — Foreign Income',
    'foreign',
    [
      'Entity/person/source identity fields',
      'Income/share amount',
    ],
    'implemented',
    [REG_PROTOTYPE, TAX_COMPUTATION],
    ['FOREIGN-NR'],
  ),

  // ER5-F088..ER5-F090: Income — Spouse / Minor Income
  ...fIdRange(
    88,
    90,
    'Income — Spouse / Minor Income',
    'spouseMinor',
    [
      'Entity/person/source identity fields',
      'Income/share amount',
      'Add More / multiple records',
    ],
    'implemented',
    [REG_PROTOTYPE],
    ['SPOUSE-MINOR'],
  ),

  // ER5-F091..ER5-F101: Income — Tax Exempted
  ...fIdRange(
    91,
    101,
    'Income — Tax Exempted',
    'exempt',
    [
      'Tax Exempted Income Type',
      'Foreign remittance',
      'Software / IT income',
      'Handicrafts',
      'Exempt bond / securities',
      'Welfare allowance',
      'Government rewards',
      'Old-home income',
      'Sixth Schedule Part 1 exemption',
      'SRO exemption',
      'Exempt income amount',
    ],
    'implemented',
    [REG_PROTOTYPE, TAX_COMPUTATION],
    ['EXEMPT-PARAS'],
  ),

  // ER5-F102..ER5-F110: Rebate
  ...fIdRange(
    102,
    110,
    'Rebate',
    'rebate',
    [
      'Rebate-eligible investment category checklist',
      'Life insurance',
      'DPS',
      'Sanchayapatra',
      'GPF',
      'Actual investment amount',
      'Allowable investment for rebate',
      'Total Actual Investment',
      'Total Allowable Investment for Rebate',
    ],
    'implemented',
    [REG_PROTOTYPE, TAX_COMPUTATION],
    ['REBATE-BENEVOLENT-SCALAR'],
  ),

  // ER5-F111..ER5-F115: Expenditure
  ...fIdRange(
    111,
    115,
    'Expenditure',
    'expenditure',
    [
      'Grouped annual expenditure amounts',
      'Comments / explanation',
      'Tax paid',
      'Surcharge paid',
      'Total lifestyle expenditure',
    ],
    'implemented',
    [REG_PROTOTYPE],
    ['EXPENDITURE-GROUPS'],
  ),

  // ER5-F116..ER5-F135: Assets & Liabilities
  ...fIdRange(
    116,
    135,
    'Assets & Liabilities',
    'assets',
    [
      'Autofill from previous return',
      'Business capital',
      'Non-agricultural property',
      'Agricultural property',
      'Financial assets — shares/debentures',
      'Financial assets — savings certificate',
      'Financial assets — FDR',
      'Financial assets — DPS',
      'Motor vehicle',
      'Gold / diamond',
      'Household goods',
      'Cash',
      'Other assets',
      'Liabilities Outside Business',
      'Other Outflow',
      'Source of Fund — taxable income',
      'Source of Fund — tax-exempt income',
      'Source of Fund — gift / other receipts',
      'Net wealth at end of previous income year',
      'Assets/liabilities summary / calculated difference',
    ],
    'implemented',
    [REG_PROTOTYPE, TAX_COMPUTATION, HIST_RULES, HIST_COMP],
    ['ASSETS-105-BANK', 'WEALTH-NONCASH-EXCL', 'HIST-AUTOFILL'],
  ),

  // ER5-F136..ER5-F158: Tax & Payment (incl. F155-F158 simulated local payment controls)
  ...fIdRange(
    136,
    158,
    'Tax & Payment',
    'taxPayment',
    [
      'Tax on Regular Income',
      'Tax on income under s.163 / Seventh Schedule',
      'Tax on SRO Income',
      'Gross Tax before Rebate',
      'Rebate — Investment',
      'Rebate — Firm/AoP Share',
      'Rebate — Foreign Tax Relief',
      'Rebate — Other Rebate',
      'Minimum / current s.163 interaction',
      'Surcharge',
      'Total Amount Payable',
      'Source Tax',
      'Advance Income Tax (AIT)',
      'Tax Paid with Return',
      'Environmental Surcharge',
      'Adjustment of Tax Refund',
      'Total Payment',
      'Refundable',
      'Final Payable',
      'Pay Now amount',
      'Payment method — Internet Banking',
      'Payment method — Card',
      'Payment method — Mobile Banking',
    ],
    'implemented',
    [REG_PROTOTYPE, TAX_COMPUTATION, TAX_CALC, SIM_RULES],
    ['TAX-SLABS', 'TAX-U41-U56', 'SEC86-IBAS-CAP', 'SEC86-DEDUP', 'SIM-PAYMENT'],
    'Pay Now amount and payment methods are implemented as local simulations; live bank/MFS/NBR gateways are out of scope.',
  ),

  // ER5-F159..ER5-F163: Cross-cutting controls
  ...fIdRange(
    159,
    163,
    'Cross-cutting controls',
    'crossCutting',
    [
      'Save Draft',
      'Save & Continue',
      'Add More / Add Another',
      'Autofill',
      'Sync from Income',
    ],
    'implemented',
    [REG_PROTOTYPE, HIST_RULES, HIST_COMP, REVISED_RULES],
    ['SAVE-RESUME', 'HIST-AUTOFILL', 'REVISED-180D'],
  ),

  // ER5-F164..ER5-F168: Current Runtime Boundary (5 evidence boundaries)
  ...fIdRange(
    164,
    168,
    'Current Runtime Boundary',
    'runtimeBoundary',
    [
      'Exact 2026-27 dropdown option lists for every conditional editor',
      'Exact required/optional flags for every current runtime field',
      'Exact 2026-27 validation message text',
      'Exact hidden show/hide conditions not exposed in public evidence',
      'Exact current edit/delete/reset availability after save',
    ],
    'excluded-unverified-rule',
    [TAX_CALC, TAX_COMPUTATION, REG_PROTOTYPE],
    ['BOUNDARY-UNVERIFIED'],
    'Evidence boundary from Section K — unobservable live staging rules are not fabricated.',
  ),
];

export interface ParityManifestSummary {
  readonly totalItems: number;
  readonly implementedCount: number;
  readonly excludedSimulationCount: number;
  readonly excludedUnverifiedCount: number;
  readonly inScopeTotal: number;
  readonly inScopeCoveragePercent: number;
  readonly hasExactF001ToF168: boolean;
}

export function summarizeParityManifest(
  manifest: readonly IndividualParityManifestItem[] = INDIVIDUAL_PARITY_MANIFEST,
): ParityManifestSummary {
  const implementedCount = manifest.filter((i) => i.status === 'implemented').length;
  const excludedSimulationCount = manifest.filter(
    (i) => i.status === 'excluded-simulation-boundary',
  ).length;
  const excludedUnverifiedCount = manifest.filter(
    (i) => i.status === 'excluded-unverified-rule',
  ).length;
  const inScopeTotal = manifest.length - excludedSimulationCount - excludedUnverifiedCount;
  const ids = new Set(manifest.map((i) => i.id));
  let hasExactF001ToF168 = manifest.length === 168;
  for (let n = 1; n <= 168; n++) {
    if (!ids.has(`ER5-F${String(n).padStart(3, '0')}`)) {
      hasExactF001ToF168 = false;
      break;
    }
  }
  return {
    totalItems: manifest.length,
    implementedCount,
    excludedSimulationCount,
    excludedUnverifiedCount,
    inScopeTotal,
    inScopeCoveragePercent: inScopeTotal > 0 ? Math.round((implementedCount / inScopeTotal) * 1000) / 10 : 100,
    hasExactF001ToF168,
  };
}
