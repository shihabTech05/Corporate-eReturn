import {
  IncomeStatementBlockId,
  IncomeStatementTerminology,
  IncomeStatementWorkspaceData,
} from './income-statement.models';

export const DEFAULT_INCOME_TERMINOLOGY: IncomeStatementTerminology = {
  revenueLabel: 'Revenue',
  costOfSalesLabel: 'Cost of Goods Sold/ Cost of Service',
};

export const REVENUE_TERMINOLOGY_PRESETS: readonly string[] = [
  'Revenue',
  'Turnover',
  'Sales Revenue',
  'Service Income',
  'Interest Income',
  'Gross Premium Income',
];

export const COGS_TERMINOLOGY_PRESETS: readonly string[] = [
  'Cost of Goods Sold/ Cost of Service',
  'Cost of Sales',
  'Cost of Services',
  'Direct Operating Costs',
  'Interest Expenses',
  'Claims and Benefits Incurred',
];

export const INCOME_STATEMENT_FIELD_CATALOG: Readonly<Record<IncomeStatementBlockId, readonly string[]>> = {
  'revenue-cogs': [
    'Revenue',
    'Cost of Goods Sold/ Cost of Service',
    'Export Sales Revenue',
    'Local Sales Revenue',
    'Service Contract Revenue',
    'Direct Factory Overhead',
  ],
  operating: [
    'Other Income',
    'Administrative Expenses',
    'Selling and Distribution Expenses',
    'Other Operating Expenses',
    'Research and Development Expenses',
    'Depreciation and Amortisation (Operating)',
    'Impairment Loss on Trade Receivables',
  ],
  financial: [
    'Financial Income',
    'Financial Expenses',
    'Other Expenses',
    'Share of profit of equity accounted investees',
    'Foreign Exchange Gain/(Loss)',
    'Gain/(Loss) on Disposal of Assets',
  ],
  wppf: [
    'Contribution to WPPF',
    'Workers Welfare Fund Allocation',
  ],
  tax: [
    'Income Tax Expense',
    'Current Tax Expense',
    'Deferred Tax (Income)/Expense',
    'Prior Year Tax Adjustment',
  ],
};

/**
 * Exact supplied ACI PLC (consolidated) figures from "5. Income Statement.png".
 * All amounts in BDT (30 JUN 2026 | 01 JUL 2025).
 */
export function createAciIncomeStatementData(businessId: string): IncomeStatementWorkspaceData {
  return {
    businessId,
    currentPeriodLabel: '30 JUN 2026',
    priorPeriodLabel: '01 JUL 2025',
    terminology: { ...DEFAULT_INCOME_TERMINOLOGY },
    isDraft: true,
    lastSavedAt: null,
    blocks: [
      {
        id: 'revenue-cogs',
        title: 'Revenue & Cost of Sales',
        subtotalLabel: 'Gross Profit',
        rows: [
          {
            id: 'is-revenue',
            label: DEFAULT_INCOME_TERMINOLOGY.revenueLabel,
            noteNumber: '31',
            noteName: 'Revenue',
            noteDescription:
              'Consolidated revenue from pharmaceuticals, consumer brands, agribusiness, retail chain, and other reportable operating segments net of VAT and trade discounts.',
            defaultSign: '+',
            currentAmount: 137903639562,
            priorAmount: 124315921225,
            calculationEnabled: false,
            locked: true,
            generalRows: [],
          },
          {
            id: 'is-cogs',
            label: DEFAULT_INCOME_TERMINOLOGY.costOfSalesLabel,
            noteNumber: '32',
            noteName: 'Cost of Goods Sold/ Cost of Service',
            noteDescription:
              'Direct raw materials consumed, factory overhead, cost of traded goods, and direct service delivery costs across consolidated entities.',
            defaultSign: '-',
            currentAmount: -103568254055,
            priorAmount: -94568985200,
            calculationEnabled: false,
            locked: true,
            generalRows: [],
          },
        ],
      },
      {
        id: 'operating',
        title: 'Operating Income & Expenses',
        subtotalLabel: 'Operating Profit',
        rows: [
          {
            id: 'is-other-income',
            label: 'Other Income',
            noteNumber: '34',
            noteName: 'Other Income',
            noteDescription:
              'Rental income, scrap sales, dividend income, and miscellaneous non-operating recoveries.',
            defaultSign: '+',
            currentAmount: 465895084,
            priorAmount: 572608770,
            calculationEnabled: false,
            generalRows: [],
          },
          {
            id: 'is-admin-exp',
            label: 'Administrative Expenses',
            noteNumber: '33',
            noteName: 'Administrative Expenses',
            noteDescription:
              'Head office staff salaries, depreciation, professional fees, utilities, and corporate administrative overhead.',
            defaultSign: '-',
            currentAmount: -24192304493,
            priorAmount: -23194951288,
            calculationEnabled: false,
            generalRows: [],
          },
          {
            id: 'is-selling-dist',
            label: 'Selling and Distribution Expenses',
            noteNumber: '',
            noteName: 'Selling and Distribution Expenses',
            noteDescription: '',
            defaultSign: '-',
            currentAmount: 0,
            priorAmount: 0,
            calculationEnabled: false,
            generalRows: [],
          },
          {
            id: 'is-other-op-exp',
            label: 'Other Operating Expenses',
            noteNumber: '',
            noteName: 'Other Operating Expenses',
            noteDescription: '',
            defaultSign: '-',
            currentAmount: 0,
            priorAmount: 0,
            calculationEnabled: false,
            generalRows: [],
          },
        ],
      },
      {
        id: 'financial',
        title: 'Financial & Investment Items',
        subtotalLabel: 'Profit Before Contribution To Wppf',
        rows: [
          {
            id: 'is-fin-income',
            label: 'Financial Income',
            noteNumber: '',
            noteName: 'Financial Income',
            noteDescription: '',
            defaultSign: '+',
            currentAmount: 0,
            priorAmount: 0,
            calculationEnabled: false,
            generalRows: [],
          },
          {
            id: 'is-fin-expense',
            label: 'Financial Expenses',
            noteNumber: '35',
            noteName: 'Financial Expenses',
            noteDescription:
              'Interest on bank loans, lease liabilities, commercial paper, and bank charges net of interest income.',
            defaultSign: '-',
            currentAmount: -8935128165,
            priorAmount: -6582930526,
            calculationEnabled: false,
            generalRows: [],
          },
          {
            id: 'is-other-expense',
            label: 'Other Expenses',
            noteNumber: '',
            noteName: 'Other Expenses',
            noteDescription: '',
            defaultSign: '-',
            currentAmount: 0,
            priorAmount: 0,
            calculationEnabled: false,
            generalRows: [],
          },
          {
            id: 'is-share-profit-eai',
            label: 'Share of profit of equity accounted investees',
            noteNumber: '',
            noteName: 'Share of profit of equity accounted investees',
            noteDescription: '',
            defaultSign: '+',
            currentAmount: 490673789,
            priorAmount: 663072542,
            calculationEnabled: false,
            generalRows: [],
          },
        ],
      },
      {
        id: 'wppf',
        title: 'Workers Profit Participation Fund',
        subtotalLabel: 'Profit Before Tax',
        rows: [
          {
            id: 'is-wppf',
            label: 'Contribution to WPPF',
            noteNumber: '73',
            noteName: 'Contribution to WPPF',
            noteDescription:
              'Statutory 5% contribution to Workers Profit Participation Fund and Welfare Fund under the Bangladesh Labour Act.',
            defaultSign: '-',
            currentAmount: -460299406,
            priorAmount: -384414886,
            calculationEnabled: false,
            generalRows: [],
          },
        ],
      },
      {
        id: 'tax',
        title: 'Income Tax',
        subtotalLabel: 'Profit After Tax',
        rows: [
          {
            id: 'is-income-tax',
            label: 'Income Tax Expense',
            noteNumber: '36',
            noteName: 'Income Tax Expense',
            noteDescription:
              'Consolidated current tax expense and deferred tax movement recognised in profit or loss.',
            defaultSign: '-',
            currentAmount: -2123384662,
            priorAmount: -2105025446,
            calculationEnabled: false,
            generalRows: [],
          },
        ],
      },
    ],
  };
}

/**
 * Clean blank Income Statement workspace for non-ACI entities.
 */
export function createEmptyIncomeStatementData(businessId: string): IncomeStatementWorkspaceData {
  return {
    businessId,
    currentPeriodLabel: '30 JUN 2026',
    priorPeriodLabel: '01 JUL 2025',
    terminology: { ...DEFAULT_INCOME_TERMINOLOGY },
    isDraft: true,
    lastSavedAt: null,
    blocks: [
      {
        id: 'revenue-cogs',
        title: 'Revenue & Cost of Sales',
        subtotalLabel: 'Gross Profit',
        rows: [
          {
            id: `is-rev-${businessId}`,
            label: DEFAULT_INCOME_TERMINOLOGY.revenueLabel,
            noteNumber: '',
            noteName: DEFAULT_INCOME_TERMINOLOGY.revenueLabel,
            noteDescription: '',
            defaultSign: '+',
            currentAmount: 0,
            priorAmount: 0,
            calculationEnabled: false,
            locked: true,
            generalRows: [],
          },
          {
            id: `is-cogs-${businessId}`,
            label: DEFAULT_INCOME_TERMINOLOGY.costOfSalesLabel,
            noteNumber: '',
            noteName: DEFAULT_INCOME_TERMINOLOGY.costOfSalesLabel,
            noteDescription: '',
            defaultSign: '-',
            currentAmount: 0,
            priorAmount: 0,
            calculationEnabled: false,
            locked: true,
            generalRows: [],
          },
        ],
      },
      {
        id: 'operating',
        title: 'Operating Income & Expenses',
        subtotalLabel: 'Operating Profit',
        rows: [],
      },
      {
        id: 'financial',
        title: 'Financial & Investment Items',
        subtotalLabel: 'Profit Before Contribution To Wppf',
        rows: [],
      },
      {
        id: 'wppf',
        title: 'Workers Profit Participation Fund',
        subtotalLabel: 'Profit Before Tax',
        rows: [],
      },
      {
        id: 'tax',
        title: 'Income Tax',
        subtotalLabel: 'Profit After Tax',
        rows: [],
      },
    ],
  };
}
