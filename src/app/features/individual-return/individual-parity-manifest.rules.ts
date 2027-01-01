export type ParityItemCategory =
  | 'assessment'
  | 'employment'
  | 'financialAssets'
  | 'rent'
  | 'agriculture'
  | 'business'
  | 'capitalGain'
  | 'otherSources'
  | 'supplementary'
  | 'rebate'
  | 'expenditure'
  | 'assets'
  | 'taxComputation'
  | 'section86Ledger'
  | 'returnViewDocs'
  | 'revisedReturn'
  | 'paymentHistory'
  | 'unverifiedBoundary';

export type ParityItemStatus =
  | 'implemented'
  | 'excluded-simulation-boundary'
  | 'excluded-unverified-rule';

export interface IndividualParityManifestItem {
  readonly id: string;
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
const REVISED_COMP = 'src/app/features/individual-return/individual-revised-return.component.ts';
const SERVICE_CTX = 'src/app/features/entry/service-selection/service-context-view.component.ts';
const SIM_RULES = 'src/app/core/state/simulated-payment.rules.ts';

function fIdRange(
  start: number,
  end: number,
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
    const title = titles[n - start] ?? `Specification requirement ${id}`;
    out.push({ id, category, title, status, componentPaths, testIds, notes });
  }
  return out;
}

/**
 * Exhaustive parity manifest covering ER5-F001..ER5-F168, unnumbered Section A–L workflows,
 * and CE-01..31 Payment & Transaction History parity criteria.
 */
export const INDIVIDUAL_PARITY_MANIFEST: readonly IndividualParityManifestItem[] = [
  // ER5-F001 .. ER5-F020: Assessment, Taxpayer Category, Income Heads, Supplementary, IT-10B/IT-10BB
  ...fIdRange(
    1,
    20,
    'assessment',
    [
      'Return scheme (Self / Normal) & Assessment Year binding',
      'Income period presets (July-June, January-December, Custom) & ISO date range',
      'Taxpayer name and optional 12-digit TIN validation',
      'Resident status (Resident vs Non-Resident) progressive branch',
      'Location selector for Residents (City Corp / Pouroshova / Other) & Country + Nationality for Non-Residents',
      'Reset Resident/Non-Resident conditional fields & foreign head on status change',
      'Taxpayer categories (Woman/65+, Freedom/July Fighter, Disability/Third Gender, Guardian of Disabled, New Taxpayer)',
      'Guardian of Disabled dependent count dual-key compatibility',
      'Any taxable income? Yes/No gate clearing taxable heads on No',
      '7 primary heads of income multi-select + supplementary toggles',
      'Foreign income disabled for Non-Resident status',
      'Tax-exempted income? Yes/No toggle activating Exempt schedule',
      'Investment rebate claim? Yes/No gate',
      'Sixth Schedule Part 2 donation Yes/No progressive prompt',
      'IT-10B gross wealth over 50,00,000 trigger',
      'IT-10B motor car ownership trigger',
      'IT-10B offshore property ownership trigger',
      'IT-10B shareholder/director of a company trigger',
      'IT-10B house property ownership & IT-10BB expenditure applicability',
      'Read-only Assessment detail drawer with per-block inline Edit & recalculate',
    ],
    'implemented',
    [ASSESS_MODAL, TAX_ASSESS_COMP, REG_PROTOTYPE],
    ['ASSESS-GUARDIAN', 'ASSESS-FLOW'],
  ),

  // ER5-F021 .. ER5-F042: Income from Employment (4 branches, 50 gov / 14 private Add More, 57-row summary, non-cash, wealth exclusion)
  ...fIdRange(
    21,
    42,
    'employment',
    [
      'Employment type 4-branch selector',
      'Gov Pay Scale (Payment through iBAS++): Name of the Office & Designation',
      'Gov Pay Scale (Payment through iBAS++): Basic Pay, HRA, Medical, Bangla New Year, Festival',
      'Gov Pay Scale (Payment through iBAS++): 50-item Add More Allowance Particulars (Conveyance inside Add More)',
      'Gov Pay Scale (Payment not through iBAS++): Name of the Employer & Designation',
      'Gov Pay Scale (Payment not through iBAS++): Gov base fields + 50-item Add More',
      'Private/Other than Government Pay Scale: Name of the Employer, Designation, Shareholder Director?',
      'Private/Other than Government Pay Scale: Basic Salary, HRA, Medical, Conveyance, Festival Bonus',
      'Private/Other than Government Pay Scale: Exact 14-item Add More list',
      'Salary Subject to Reduced Tax Rate: clean reduced-rate schema without redundant generic salary fields (legacy preserved)',
      'Salary Subject to Reduced Tax Rate: SRO No., Year, Particular, Exempt, Taxable, Applicable Tax',
      'Non-cash benefit Rent Free Accommodation checkbox & value',
      'Non-cash benefit Accommodation at Concessional Rate checkbox & max(0, Value - Rent Paid)',
      'Non-cash benefit Vehicle Facility Provided checkbox, capacity & unverified flag',
      'Non-cash benefit Other Non-Cash Benefit checkbox, particular & value',
      'Simultaneous activation of all 4 non-cash checkboxes without mutual exclusion',
      '57-row Employment Summary Table with exact ordering (#29 Bangla New Year Allowance)',
      'Employment Summary columns Amount, Tax Exempted, Taxable Income',
      'Employment Summary Total Regular Income, Total SRO Income & Total Amount roll-ups',
      'Inline Section 86 iBAS++ TDS claim cap: claimed <= min(documentAmount, ledgerAvailable)',
      'Legacy employment field migration compatibility',
      'Wealth Source of Fund non-cash employment net taxable benefit exclusion',
    ],
    'implemented',
    [REG_PROTOTYPE, TAX_COMPUTATION, REVISED_RULES],
    ['EMP-BRANCHES', 'EMP-57-ROWS', 'EMP-NONCASH', 'SEC86-IBAS-CAP', 'WEALTH-NONCASH-EXCL'],
  ),

  // ER5-F043 .. ER5-F056: Financial Assets & Rent
  ...fIdRange(
    43,
    56,
    'financialAssets',
    [
      'Financial Assets 8 ordered types',
      'Sanchayapatra scheme, registration, issue date, value, interest, TDS, encashed',
      'Bank/FI interest 105-option Bank/FI catalog including Post Office & MFS',
      'Post Office Savings Bank/Fixed Deposit account fields',
      'Treasury Bill/Bond/SUKUK/Other Securities with TDS',
      'Dividend (Any kind) & inline Section 117 TDS proof link',
      'Interest From Any Other Securities/Financial Assets',
      'Securities & Income Subject to Reduced Tax Rate SRO breakdown',
      'Financial Assets NSD/Income draft merge without dropping unrelated rows',
      'Rent Property Type branch (House Property vs Other Property)',
      'Rent House Property Residential & Commercial mixed-use parallel columns',
      'Rent Other Property 7 categories with non-deducted expense & area/description toggle',
      'Rent co-owner percentage share & sole-owner live recomputation',
      'Rent 9-row Rent Summary & deduction breakdown (incl. pre-rental interest / repair)',
    ],
    'implemented',
    [REG_PROTOTYPE, REVISED_RULES],
    ['FIN-ASSETS-105', 'RENT-MIXED-COOWNER'],
  ),

  // ER5-F057 .. ER5-F074: Agriculture & Business or Profession
  ...fIdRange(
    57,
    74,
    'agriculture',
    [
      'Agriculture 5 ordered income types',
      'Agriculture Income from Farming 14 ordered farming types',
      'Agriculture Books of Accounts Yes/No gating Other Allowable Deduction',
      'Agriculture Production of Tea or Rubber 60% agricultural / 40% business split + balance sheet',
      'Agriculture Special Sale of Capital Asset / Insurance Receipt (Cost - WDV disposal)',
      'Agriculture Special Failure of Deduction u/s 41(6) liability computation (never income or credit)',
      'Business 11 ordered categories (incl. Cash & Other Business Income where applicable)',
      'Business 8 expense fields + Gross Profit / Net Profit live calculation',
      'Business Maintain books of accounts Yes/No balance sheet fields toggle',
      'Business Turnover-tax exempt 5 sub-types & Agro-business 7 sub-types',
      'Business Tea or Rubber crop 60/40 handling & Tobacco 2.5% net profit surcharge',
      'Business Royalty/Intangibles 4 options (excluding Cash Subsidy)',
      'Business Special u/s 46 6 ordered options',
      'Business Source-tax failure u/s 56 liability (added to payable, never credit)',
      'Business Import u/s 120 BIN & Customs bill-of-entry TDS claim dialog',
      'Business Commercial Vehicle u/s 138 transaction/registration/chassis & TDS',
      'Business Services u/s 90 & u/s 89 TDS Depositing Authority + Reduced Rate SRO',
      'Business Balance Sheet & WPPF / Capital reconciliation fields',
    ],
    'implemented',
    [REG_PROTOTYPE, TAX_COMPUTATION, REVISED_RULES],
    ['AGRI-U41', 'BIZ-U56', 'BIZ-TOBACCO-25', 'BIZ-IMPORT-BIN'],
  ),

  // ER5-F075 .. ER5-F095: Capital Gains, Other Sources, Firm/AoP, Foreign, Spouse/Minor, Exempt, Voluntary, Loss Set-Off
  ...fIdRange(
    75,
    95,
    'capitalGain',
    [
      'Capital Gains 13 ordered categories selector & entry modal',
      'Property transfer (Land / House/Apartment) city/area/deed/excess bank details',
      'Signing Money from Developer with agreement & receive date',
      'Non-cash Developer flat/floor value minus cost & 3-year tax allocation toggle',
      'Compensation against property acquisition net proceeds minus cost',
      'Listed Share Individual BO ID & portfolio realized gain minus expense',
      'Listed Director/Sponsor, Unlisted Share & Business/Undertaking transfers',
      'Personal Effects, Valuable Assets, Other & Reduced-Rate Capital Gains',
      'Other Sources 11 ordered categories preserving exact TDS presence per branch',
      'Other Sources Joint Venture/Profit Share venture TIN, profit after tax & share',
      'Partner of a Firm entity details, Tax Paid by Firm Yes/No, own & other partner remuneration',
      'Firm calculated Share of Firm Income & Taxed vs Not-Taxed allocation',
      'Member of an AoP entity details, Tax Paid by AoP Yes/No, own & other member remuneration',
      'AoP calculated Share of AoP Income & Taxed vs Not-Taxed allocation',
      'Income of Spouse / Minor Children relationship & head attribution',
      'Foreign Income (Resident only) gross income & separate foreign tax paid credit',
      'Tax-Exempt Income 11 categories incl. 6th Sch Pt 1 paragraph dynamic fields (Para 1 vs Para 33)',
      'Software & IT Business 18 sub-types & books balance sheet under Exempt',
      'Tax-Exempt Bonds (USD Investment, USD Premium, Wage Earner Dev) & Prize (10 awards)',
      'Voluntary Disclosure First Schedule reference, lawful declaration checkbox & earning year',
      'Loss Set-Off & Carry-Forward Schedule (brought-forward & current-year caps)',
    ],
    'implemented',
    [REG_PROTOTYPE, TAX_COMPUTATION, REVISED_RULES],
    ['GAIN-13', 'FIRM-AOP-SHARE', 'EXEMPT-PARAS'],
  ),

  // ER5-F096 .. ER5-F115: Rebate, Donation Pt 2, Expenditure, Assets & Liabilities
  ...fIdRange(
    96,
    115,
    'rebate',
    [
      'Investment Rebate 13 ordered categories',
      'Benevolent Fund & Group Insurance Premium as 2 direct scalar inputs (no repeatable table)',
      'Universal Pension Scheme 4 options (Probash, Progoti, Surakkha, Samata)',
      'Rebate actual investment vs allowable investment live totals',
      'Conditional Donation under Sixth Schedule Part 2 repeatable table',
      'As-Sunnah Foundation institute auto-population & readonly lock + bank fields',
      'Annual Expenditure 12-item group hierarchy + lifestyle vs tax/surcharge split',
      'Expenditure per-line Amount & Comment live subtotal sync',
      'Assets & Liabilities 105 Bank/FI selector (plus 104 for bank borrowing)',
      'Non-Agricultural Property acquisition types & floor area controls (disabled on Land)',
      'Institutional Liabilities disabled Institute Name for regular bank borrowing',
      'Director Shareholdings, Business Capital, Partnership Capital & Shares/Debentures',
      'Sanchayapatra, FDR, DPS, Loans Given, Provident Funds & Other Financial Assets',
      'Motor Vehicle CC/KW capacity & multi-car surcharge tracking',
      'Gold/Diamond/Gems units, Household Goods & Other Significant Assets',
      'Cash in hand & Cash at bank/card accounts',
      'Gift, Donation and Contribution & Other Outflows schedule',
      'Sources of Fund & Previous Year Net Wealth explicit zero/blank handling',
      'Live Wealth & Source-of-Fund Reconciliation excluding net non-cash employment benefits',
      'Verified same-taxpayer prior-year TIN/ID Asset & Wealth autofill guard',
    ],
    'implemented',
    [REG_PROTOTYPE, TAX_COMPUTATION],
    ['REBATE-BENEVOLENT-SCALAR', 'ASSETS-105-BANK', 'WEALTH-NONCASH-EXCL'],
  ),

  // ER5-F116 .. ER5-F142: Tax & Payment Computation, Section 86 Proofs, Return View, Simulated Docs
  ...fIdRange(
    116,
    142,
    'taxComputation',
    [
      'FA 2026 zero-rate threshold: 400k general, 450k woman/65+, 525k disability/3rd gender, 550k freedom fighter',
      'FA 2026 guardian allowance +50,000 per disabled dependent (dual key compatibility)',
      'FA 2026 progressive income slabs (0/10/15/20/25/30%) & Foreign NR 30% flat',
      'Section 78 rebate base exclusion of Firm, AoP & final-tax / u/s 163 income',
      '3-way Section 78 rebate cap (min of 3% eligible income, 10% allowable investment, 750,000)',
      'FA 2026 Firm/AoP average-rate tax rebate formula',
      'FA 2026 minimum tax (5,000 standard / 1,000 new taxpayer when total taxable > zero-rate)',
      'Tobacco 2.5% surcharge derived on Manufacturing of Tobacco Products net profit',
      'Wealth surcharge (10/20/30/35% tiers incl. >1 motor car & >8000 sq ft house floor)',
      'Multi-car Environmental Surcharge for CC units (>1 non-motorcycle car)',
      'Failure of Deduction Liabilities u/s 41(6) & u/s 56 summed into Payable',
      'Effective Gross Tax aggregation preventing double counting of Regular + 163 + SRO',
      '1st-quarter submission incentive & Total After Incentive',
      'Section 86 proof claim enforcement: claimed <= min(documentAmount, ledgerAvailable)',
      'Cross-head & inactive->active Section 86 proof identity deduplication',
      'Assessment change staleness detection & Tax Basis fingerprint invalidation',
      'Tax & Payment inputs reconciliation with saved Ledger items (AIT, Return, Refund, Carry-Forward)',
      'Return View Short / Detail display toggle & EN / BN language toggle',
      'Stage 1-6 validation readiness checks before local confirmation',
      'Simulated local submission creating immutable snapshot (original preserved permanently)',
      'Simulated Downloadable/Printable Individual Return document from submitted snapshot',
      'Simulated Downloadable/Printable Acknowledgement Receipt from submitted snapshot',
      'Simulated Downloadable/Printable Income Tax Certificate from submitted snapshot',
      'Simulated Downloadable/Printable Payment Challan from settled record',
      'Tax Record (/tax-record) access to submitted snapshot & all 4 simulated documents',
      'Revised Return 180-day statutory window from original submission date (u/s 180(2))',
      'Revised Return 1-revision limit, u/s 182 audit block, supporting-docs confirmation & original liability floor',
    ],
    'implemented',
    [TAX_COMPUTATION, TAX_CALC, REG_PROTOTYPE, REVISED_RULES, REVISED_COMP, SERVICE_CTX, SIM_RULES],
    ['TAX-SLABS', 'TAX-U41-U56', 'SEC86-DEDUP', 'RETURN-DOCS', 'REVISED-180D'],
  ),

  // ER5-F143 .. ER5-F154: Payment & Transaction History (CE-01..CE-31)
  ...fIdRange(
    143,
    154,
    'paymentHistory',
    [
      'Ledger renamed to Payment & Transaction History (strictly read-only ledger surface)',
      'CE-01..09 Empty states, tab switching & Income/Payment source navigation links',
      'CE-10..15 Section 86, Import BIN u/s 120, Commercial Vehicle u/s 138, AIT Car/154/Import views',
      'CE-16..20 Tax Paid with Return & Carry-Forward adjustment read-only projection',
      'CE-21..25 Syncing & retaining unrelated local source-tax rows across re-renders',
      'CE-26..27 Refund Adjustment creation & edit filingDate/date persistence fix',
      'CE-28..29 Zone -> Circle dependent dropdown with Barishal exact 23 options & reset on Zone change',
      'CE-30..31 Responsive Payment & Transaction History layout & EN/BN headings',
      'Corrupt simulated-payment storage archive & recovery banner',
      'Context-isolated recent drafts & delete/start-new protections',
      'Individual Revised Return deep-link copy isolation (rvr-* contexts)',
      'Individual Revised Return additional payable simulation & local submission',
    ],
    'implemented',
    [REG_PROTOTYPE, SERVICE_CTX, SIM_RULES],
    ['LEDGER-CE27-REFUND', 'LEDGER-CE28-BARISHAL', 'PAYMENT-HISTORY-RO'],
  ),

  // ER5-F155 .. ER5-F158: Excluded Real Payment & External Verification Boundaries
  ...fIdRange(
    155,
    158,
    'unverifiedBoundary',
    [
      'Real online payment gateway integration (bKash/Nagad/SSLCommerz/A-Challan)',
      'Live NBR production filing submission & server acknowledgement',
      'Live iBAS++, NSD, BRTA & Customs BIN external API verification',
      'Live Zone/Circle & Challan server-side verification lookup',
    ],
    'excluded-simulation-boundary',
    [REG_PROTOTYPE, SIM_RULES, REVISED_COMP],
    ['BOUNDARY-SIM-ONLY'],
    'Explicitly local/simulated only; real external gateways and NBR lookups are out of scope.',
  ),

  // ER5-F159 .. ER5-F163: Additional Revised Return & Local Persistence Guarantees
  ...fIdRange(
    159,
    163,
    'revisedReturn',
    [
      'Revised Return written reason & supporting-documents declaration validation (u/s 175)',
      'Revised Return Section 173 additional tax settlement before or at filing',
      'Revised Return Before vs After diff summary & immutable original preservation',
      'Tax Record quick-launch into Revised Return U/S-180(2)',
      'Corporate Audited Accounts & <er-tax-assessment> non-regression boundary',
    ],
    'implemented',
    [REVISED_RULES, REVISED_COMP, SERVICE_CTX, TAX_ASSESS_COMP],
    ['REVISED-180D', 'REVISED-FLOOR', 'CORP-ISOLATION'],
  ),

  // ER5-F164 .. ER5-F168: Excluded Unverified Statutory Rules
  ...fIdRange(
    164,
    168,
    'unverifiedBoundary',
    [
      'Prior assessment year (AY 2024-25 / 2025-26) unverified statutory rates & slabs',
      'Electric Vehicle (EV) KW-to-CC surcharge conversion table',
      'Statutory regular salary exemption caps & perquisite vehicle valuation table',
      'Cross-head general loss set-off statutory ordering & carry-forward cap enforcement',
      'Employer/SRO automated NBR verification lookup rules',
    ],
    'excluded-unverified-rule',
    [TAX_CALC, TAX_COMPUTATION, REG_PROTOTYPE],
    ['BOUNDARY-UNVERIFIED'],
    'Explicitly surfaced as UNVERIFIED in tax computation & UI rather than guessing unverified NBR formulas.',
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
