import {
  BalanceSheetGroup,
  BalanceSheetGroupId,
  BalanceSheetWorkspaceData,
  GeneralBreakdownRow,
  PpeBreakdownRow,
} from './balance-sheet.models';

/**
 * Predefined property types visible in Edge Cases PDF Page 3–4 (Table 1: PPE Note Table)
 * plus explicit "Other" option per Batch 3 requirements.
 */
export const PPE_PROPERTY_TYPES: readonly string[] = [
  'Building (general) / Buildings or structures constructed of brick, concrete, steel or similar materials',
  'Machinery, Plant and Equipment (unless otherwise specified)',
  'Computer hardware including printers, monitors and ancillary items',
  'Furniture and fittings',
  'Motor vehicles all sorts not plying for hire / Trucks, delivery vans and commercial transport',
  'All such physical assets not mentioned in this table / General machinery & assets',
  'Other',
];

export const BS_BANK_CATALOG: readonly string[] = [
  'BRAC Bank PLC',
  'Bank Asia PLC',
  'City Bank PLC',
  'Eastern Bank PLC',
  'Dhaka Bank PLC',
  'Dutch-Bangla Bank PLC',
  'Mercantile Bank PLC',
  'Sonali Bank PLC',
  'IDLC Finance Limited',
  'Bangladesh Infrastructure Finance Fund Limited',
  'Alliance Finance PLC',
  'Other',
];

/**
 * Available field catalogs per Balance Sheet group.
 * Non Current Asset catalog matches "4. Balance Sheet-Manage Field.png".
 * Other groups contain only account heads visible across the supplied Balance Sheet / PDF references.
 */
export const BALANCE_SHEET_FIELD_CATALOG: Readonly<Record<BalanceSheetGroupId, readonly string[]>> =
  {
    'non-current-asset': [
      'Property, Plant and Equipment',
      'Right of Use Assets',
      'Investment in subsidiaries',
      'Intangible assets',
      'Equity-accounted investees',
      'Other financial assets',
      'Land & Land Development',
      'Other investments',
      'Biological assets',
      'Deferred tax assets',
    ],
    'current-asset': [
      'Cash and cash equivalents',
      'Cash at bank',
      'Inventories',
      'Trade receivables',
      'Other receivables',
      'Receivable from joint-ventures and associates',
      'Current tax assets',
      'Short term investments',
    ],
    equity: [
      'Issued and paid-up share capital',
      'Share premium',
      'Share money deposit',
      'Merger consideration shares reserve',
      'Reserves',
      'Accumulated loss / Retained earnings',
      'Non-controlling interests',
    ],
    'non-current-liabilities': [
      'Employee benefits',
      'Long-term loan',
      'Lease liability',
    ],
    'current-liabilities': [
      'Trade and other payables',
      'Short-term bank loans and overdrafts',
      'Current portion of long-term loan',
      'Current tax liabilities',
    ],
  };

/**
 * Exact 9 rows from Edge Cases PDF Page 3 & 4 ("Table 1: Property, Plant & Equipment Note Table").
 * Verified totals:
 * - WDV as on 01 JUL 2025: 33,81,19,86,126
 * - Addition During This Year: 5,62,80,38,018
 * - Disposal: 1,67,92,51,650
 * - WDV as on 30 JUN 2026: 37,76,10,72,494
 */
export const ACI_PPE_VERIFIED_ROWS: readonly PpeBreakdownRow[] = [
  {
    id: 'ppe-1',
    propertyType: PPE_PROPERTY_TYPES[0],
    customPropertyType: '',
    description: 'Building',
    value: 8230816140,
    openingWdv: 7049053299,
    addition: 151232322,
    accumulatedDepreciation: 1256942459,
    disposal: 226429940,
    depreciationRate: 0,
  },
  {
    id: 'ppe-2',
    propertyType: PPE_PROPERTY_TYPES[1],
    customPropertyType: '',
    description: 'Office machinery',
    value: 1546362286,
    openingWdv: 344991117,
    addition: 128772197,
    accumulatedDepreciation: 1195156496,
    disposal: 121557523,
    depreciationRate: 0,
  },
  {
    id: 'ppe-3',
    propertyType: PPE_PROPERTY_TYPES[2],
    customPropertyType: '',
    description: 'Electronics and appliances',
    value: 1628219203,
    openingWdv: 608993833,
    addition: 138816000,
    accumulatedDepreciation: 1004161556,
    disposal: 121752566,
    depreciationRate: 0,
  },
  {
    id: 'ppe-4',
    propertyType: PPE_PROPERTY_TYPES[3],
    customPropertyType: '',
    description: 'Furniture and fixture',
    value: 2038455744,
    openingWdv: 584688999,
    addition: 113190999,
    accumulatedDepreciation: 1475782330,
    disposal: 134986584,
    depreciationRate: 0,
  },
  {
    id: 'ppe-5',
    propertyType: PPE_PROPERTY_TYPES[4],
    customPropertyType: '',
    description: 'Motor Vehicles',
    value: 121557523,
    openingWdv: 591415075,
    addition: 81248841,
    accumulatedDepreciation: 1576741599,
    disposal: 73146370,
    depreciationRate: 0,
  },
  {
    id: 'ppe-6',
    propertyType: PPE_PROPERTY_TYPES[5],
    customPropertyType: '',
    description: 'Land',
    value: 14849698196,
    openingWdv: 12149112037,
    addition: 2498986159,
    accumulatedDepreciation: 0,
    disposal: 0,
    depreciationRate: 0,
  },
  {
    id: 'ppe-7',
    propertyType: PPE_PROPERTY_TYPES[5],
    customPropertyType: '',
    description: 'Capital work in progress',
    value: 7289979121,
    openingWdv: 6775417136,
    addition: 514161985,
    accumulatedDepreciation: 0,
    disposal: 0,
    depreciationRate: 0,
  },
  {
    id: 'ppe-8',
    propertyType: PPE_PROPERTY_TYPES[5],
    customPropertyType: '',
    description: 'Leased assets',
    value: 75788568,
    openingWdv: 2635160,
    addition: 62396858,
    accumulatedDepreciation: 18931499,
    disposal: 8196950,
    depreciationRate: 0,
  },
  {
    id: 'ppe-9',
    propertyType: PPE_PROPERTY_TYPES[1],
    customPropertyType: '',
    description: 'Plant and machinery',
    value: 13708010700,
    openingWdv: 5705679470,
    addition: 1939532657,
    accumulatedDepreciation: 7055580268,
    disposal: 993181717,
    depreciationRate: 0,
  },
];

/**
 * Exact 5 rows from Edge Cases PDF Page 6 ("Table 6: General Table" — Note 10 Equity-accounted investees).
 * Exact totals: 2,76,06,24,290 (30 JUN 2026) and 2,92,08,70,711 (01 JUL 2025).
 */
const ACI_EQUITY_INVESTEES_ROWS: readonly GeneralBreakdownRow[] = [
  {
    id: 'inv-1',
    particulars: 'ACI Godrej Agrovet (Pvt.) Limited',
    currentSign: '+',
    currentMagnitude: 1762207617,
    priorSign: '+',
    priorMagnitude: 2005779681,
  },
  {
    id: 'inv-2',
    particulars: 'Pladis ACI Bangladesh Limited',
    currentSign: '+',
    currentMagnitude: 302623938,
    priorSign: '+',
    priorMagnitude: 315763554,
  },
  {
    id: 'inv-3',
    particulars: 'Colgate-Palmolive ACI Bangladesh Pvt. Limited',
    currentSign: '+',
    currentMagnitude: 343379416,
    priorSign: '+',
    priorMagnitude: 214811439,
  },
  {
    id: 'inv-4',
    particulars: 'ACI CO-RO Bangladesh Ltd',
    currentSign: '+',
    currentMagnitude: 351351134,
    priorSign: '+',
    priorMagnitude: 383453852,
  },
  {
    id: 'inv-5',
    particulars: 'Stochastic Logic Limited',
    currentSign: '+',
    currentMagnitude: 1062185,
    priorSign: '+',
    priorMagnitude: 1062185,
  },
];

/**
 * Exact visible rows from "4. Balance Sheet-Notes Modal.png" (Note 90 Other investments).
 * Marked as partial source breakdown because additional rows exist below the scroll fold in the screenshot.
 */
const ACI_OTHER_INVESTMENTS_VISIBLE_ROWS: readonly GeneralBreakdownRow[] = [
  {
    id: 'oi-1',
    particulars: 'Mutual Trust Bank PLC',
    currentSign: '+',
    currentMagnitude: 323164977,
    priorSign: '+',
    priorMagnitude: 373566854,
  },
  {
    id: 'oi-2',
    particulars: 'Investment Corporation of Bangladesh',
    currentSign: '+',
    currentMagnitude: 375654,
    priorSign: '+',
    priorMagnitude: 671675,
  },
  {
    id: 'oi-3',
    particulars: 'Titas Gas Transmission and Distribution Company Limited',
    currentSign: '+',
    currentMagnitude: 662400,
    priorSign: '+',
    priorMagnitude: 1635300,
  },
  {
    id: 'oi-4',
    particulars: 'RD Services Limited',
    currentSign: '+',
    currentMagnitude: 50000000,
    priorSign: '+',
    priorMagnitude: 50000000,
  },
  {
    id: 'oi-5',
    particulars: 'Central Depository Bangladesh Limited',
    currentSign: '+',
    currentMagnitude: 3138890,
    priorSign: '+',
    priorMagnitude: 3138890,
  },
  {
    id: 'oi-6',
    particulars: 'Computer Technology Limited',
    currentSign: '+',
    currentMagnitude: 20000,
    priorSign: '+',
    priorMagnitude: 20000,
  },
];

/**
 * Supplied ACI PLC (consolidated) Balance Sheet data matching:
 * - "4. Balance Sheet-Summary View.png"
 * - "4. Balance Sheet-Extended View.png"
 * - "4. Balance Sheet-Manage Field.png"
 * - "4. Balance Sheet-Notes Modal.png"
 * - Edge Cases PDF Page 3–4 (Note 8 PPE) & Page 6 (Note 10 Equity-accounted investees)
 */
export function createAciBalanceSheetData(businessId: string): BalanceSheetWorkspaceData {
  const groups: BalanceSheetGroup[] = [
    {
      id: 'non-current-asset',
      section: 'assets',
      title: 'Non Current Asset',
      totalLabel: 'Total Non Current Asset',
      aggregateCurrent: 0,
      aggregatePrior: 0,
      usesAggregateSummary: false,
      rows: [
        {
          id: 'nca-ppe',
          label: 'Property, Plant and Equipment',
          noteNumber: '8',
          noteName: 'Property, Plant and Equipment',
          noteDescription:
            'Property, plant and equipment schedule covering cost/revaluation, additions, accumulated depreciation, disposals, and written down value.',
          currentAmount: 37761072494,
          priorAmount: 33811986126,
          breakdownKind: 'ppe',
          calculationEnabled: true,
          locked: true,
          generalRows: [],
          ppeRows: ACI_PPE_VERIFIED_ROWS.map((r) => ({ ...r })),
        },
        {
          id: 'nca-rou',
          label: 'Right of Use Assets',
          noteNumber: '',
          noteName: 'Right of Use Assets',
          noteDescription: '',
          currentAmount: -2914578773,
          priorAmount: -3184833929,
          breakdownKind: 'general',
          calculationEnabled: false,
          generalRows: [],
          ppeRows: [],
        },
        {
          id: 'nca-investees',
          label: 'Equity-accounted investees',
          noteNumber: '10',
          noteName: 'Equity-accounted investees',
          noteDescription:
            'Investments in joint ventures and associates accounted for using the equity method.',
          currentAmount: 2760624290,
          priorAmount: 2920870711,
          breakdownKind: 'general',
          calculationEnabled: true,
          generalRows: ACI_EQUITY_INVESTEES_ROWS.map((r) => ({ ...r })),
          ppeRows: [],
        },
        {
          id: 'nca-other-inv',
          label: 'Other investments',
          noteNumber: '90',
          noteName: 'Other investments',
          noteDescription:
            'Visible rows from the supplied Notes & breakdowns screenshot. Additional rows below the scroll fold were not exposed in the source image.',
          currentAmount: 1197149699,
          priorAmount: 1131177165,
          breakdownKind: 'general',
          calculationEnabled: true,
          isPartialSourceBreakdown: true,
          generalRows: ACI_OTHER_INVESTMENTS_VISIBLE_ROWS.map((r) => ({ ...r })),
          ppeRows: [],
        },
        {
          id: 'nca-intangible',
          label: 'Intangible assets',
          noteNumber: '11',
          noteName: 'Intangible assets',
          noteDescription: '',
          currentAmount: 1383389053,
          priorAmount: 1415464576,
          breakdownKind: 'general',
          calculationEnabled: false,
          generalRows: [],
          ppeRows: [],
        },
        {
          id: 'nca-biological',
          label: 'Biological assets',
          noteNumber: '12',
          noteName: 'Biological assets',
          noteDescription: '',
          currentAmount: 58442581,
          priorAmount: 52492932,
          breakdownKind: 'general',
          calculationEnabled: false,
          generalRows: [],
          ppeRows: [],
        },
        {
          id: 'nca-deferred-tax',
          label: 'Deferred tax assets',
          noteNumber: '23',
          noteName: 'Deferred tax assets',
          noteDescription: '',
          currentAmount: 1087556405,
          priorAmount: 532202282,
          breakdownKind: 'general',
          calculationEnabled: false,
          generalRows: [],
          ppeRows: [],
        },
      ],
    },
    {
      id: 'current-asset',
      section: 'assets',
      title: 'Current Asset',
      totalLabel: 'Total Current Asset',
      aggregateCurrent: 52049125975,
      aggregatePrior: 46414106886,
      usesAggregateSummary: true,
      rows: [],
    },
    {
      id: 'equity',
      section: 'equity-liabilities',
      title: 'Equity',
      totalLabel: 'Total Equity',
      aggregateCurrent: 9767815312,
      aggregatePrior: 8557726661,
      usesAggregateSummary: true,
      rows: [],
    },
    {
      id: 'non-current-liabilities',
      section: 'equity-liabilities',
      title: 'Non Current Liabilities',
      totalLabel: 'Total Non Current Liabilities',
      aggregateCurrent: 10131008038,
      aggregatePrior: 11450618412,
      usesAggregateSummary: true,
      rows: [],
    },
    {
      id: 'current-liabilities',
      section: 'equity-liabilities',
      title: 'Current Liabilities',
      totalLabel: 'Total Current Liabilities',
      aggregateCurrent: 84087416703,
      aggregatePrior: 74086385784,
      usesAggregateSummary: true,
      rows: [],
    },
  ];

  return {
    businessId,
    currentPeriodLabel: '30 JUN 2026',
    priorPeriodLabel: '01 JUL 2025',
    groups,
    isDraft: false,
    lastSavedAt: null,
  };
}

/**
 * Empty Balance Sheet dataset for businesses without supplied screenshot figures
 * (ensuring ACI PLC numbers are never copied onto other entities).
 */
export function createEmptyBalanceSheetData(businessId: string): BalanceSheetWorkspaceData {
  const groups: BalanceSheetGroup[] = [
    {
      id: 'non-current-asset',
      section: 'assets',
      title: 'Non Current Asset',
      totalLabel: 'Total Non Current Asset',
      aggregateCurrent: 0,
      aggregatePrior: 0,
      usesAggregateSummary: false,
      rows: [],
    },
    {
      id: 'current-asset',
      section: 'assets',
      title: 'Current Asset',
      totalLabel: 'Total Current Asset',
      aggregateCurrent: 0,
      aggregatePrior: 0,
      usesAggregateSummary: false,
      rows: [],
    },
    {
      id: 'equity',
      section: 'equity-liabilities',
      title: 'Equity',
      totalLabel: 'Total Equity',
      aggregateCurrent: 0,
      aggregatePrior: 0,
      usesAggregateSummary: false,
      rows: [],
    },
    {
      id: 'non-current-liabilities',
      section: 'equity-liabilities',
      title: 'Non Current Liabilities',
      totalLabel: 'Total Non Current Liabilities',
      aggregateCurrent: 0,
      aggregatePrior: 0,
      usesAggregateSummary: false,
      rows: [],
    },
    {
      id: 'current-liabilities',
      section: 'equity-liabilities',
      title: 'Current Liabilities',
      totalLabel: 'Total Current Liabilities',
      aggregateCurrent: 0,
      aggregatePrior: 0,
      usesAggregateSummary: false,
      rows: [],
    },
  ];

  return {
    businessId,
    currentPeriodLabel: '30 JUN 2026',
    priorPeriodLabel: '01 JUL 2025',
    groups,
    isDraft: true,
    lastSavedAt: null,
  };
}
