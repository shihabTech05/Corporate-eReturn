import {
  ComputationGroup,
  ComputationGroupId,
  ComputationLineItem,
  IncomeComputationWorkspaceData,
} from './income-computation.models';

function row(
  id: string,
  label: string,
  options?: {
    amount?: number;
    defaultSign?: '+' | '-';
    hasSignToggle?: boolean;
    signLocked?: boolean;
    locked?: boolean;
  },
): ComputationLineItem {
  return {
    id,
    label,
    amount: options?.amount ?? 0,
    defaultSign: options?.defaultSign ?? '+',
    hasSignToggle: options?.hasSignToggle ?? false,
    signLocked: options?.signLocked ?? false,
    locked: options?.locked ?? false,
  };
}

export const COMPUTATION_FIELD_CATALOG: Readonly<Record<ComputationGroupId, readonly string[]>> = {
  'separate-income': [
    'Income From Financial Assets',
    'Agriculture',
    'Capital Gains',
    'Dividend Income',
    'Rental Income / House Property',
    'Other Income For Separate Consideration',
  ],
  'separate-expenses': [
    'Depreciation Of Assets',
    'Amortization Of Intangible Assets',
    'Promotional Expense',
    'Foreign Travel Expense',
    'Entertainment Expenses',
    'Free Sample Distribution Expenses',
    'Royalty Expense',
    'Research & Development Expense',
  ],
  'inadmissible-expenses': [
    'Excess Perquisites',
    'Salary Expense Not Through Banking Channel',
    'Rental Expense Not Through Banking Channel',
    'Capital Expenditure',
    'Expense Directly Not Related To Business Income',
    'Provision For Bad & Doubtful Debts',
    'Penalty & Fine',
  ],
  'admissible-expenses': [
    'Tax Depreciation Of Assets As Per 3rd Schedule',
    'Amortisation As Per 3rd Schedule',
    'Royalty Expense',
    'Promotional Expense',
    'Foreign Travel',
    'Free Sample Distribution Expenses',
    'Bad Debts Written Off',
  ],
};

export function createInitialComputationGroups(): readonly ComputationGroup[] {
  return [
    {
      id: 'separate-income',
      title: 'Less: Income For Separate Consideration',
      subtotalLabel: 'Total Income For Separate Consideration',
      cumulativeLabel: 'Calculated Income',
      operation: 'subtract',
      rows: [
        row('ic-fin-assets', 'Income From Financial Assets', { hasSignToggle: true }),
        row('ic-agriculture', 'Agriculture', { hasSignToggle: true }),
      ],
    },
    {
      id: 'separate-expenses',
      title: 'Add: Expenses For Separate Consideration',
      subtotalLabel: 'Total Expenses For Separate Consideration',
      cumulativeLabel: 'Calculated Income',
      operation: 'add',
      rows: [
        row('ic-dep-assets', 'Depreciation Of Assets', {
          defaultSign: '-',
          hasSignToggle: true,
          signLocked: true,
        }),
        row('ic-amort-intangibles', 'Amortization Of Intangible Assets'),
        row('ic-promo-exp', 'Promotional Expense'),
        row('ic-foreign-travel-exp', 'Foreign Travel Expense'),
        row('ic-ent-exp', 'Entertainment Expenses'),
        row('ic-sample-exp', 'Free Sample Distribution Expenses'),
      ],
    },
    {
      id: 'inadmissible-expenses',
      title: 'Add: In-Admissible Expenses',
      subtotalLabel: 'Total In-Admissible Expenses',
      cumulativeLabel: 'Calculated Income',
      operation: 'add',
      rows: [
        row('ic-excess-perq', 'Excess Perquisites'),
        row('ic-sal-cash', 'Salary Expense Not Through Banking Channel'),
        row('ic-rent-cash', 'Rental Expense Not Through Banking Channel'),
        row('ic-capex', 'Capital Expenditure'),
        row('ic-non-business', 'Expense Directly Not Related To Business Income'),
      ],
    },
    {
      id: 'admissible-expenses',
      title: 'Less: Admissible Expenses',
      subtotalLabel: 'Total Admissible Expenses',
      cumulativeLabel: 'Income From Business Before Entertainment',
      operation: 'subtract',
      rows: [
        row('ic-tax-dep', 'Tax Depreciation Of Assets As Per 3rd Schedule'),
        row('ic-tax-amort', 'Amortisation As Per 3rd Schedule'),
        row('ic-royalty', 'Royalty Expense'),
        row('ic-adm-promo', 'Promotional Expense'),
        row('ic-adm-travel', 'Foreign Travel'),
        row('ic-adm-sample', 'Free Sample Distribution Expenses'),
      ],
    },
  ];
}

export function createComputationWorkspaceData(
  businessId: string,
  taxpayerName: string,
  taxpayerTin: string,
): IncomeComputationWorkspaceData {
  return {
    businessId,
    taxpayerName,
    taxpayerTin,
    professional: {
      name: '',
      designation: '',
      memberNumber: '',
    },
    turnover: 0,
    netProfitBeforeTax: 0,
    netProfitSign: '+',
    groups: createInitialComputationGroups(),
    allowableEntertainment: 0,
    isDraft: false,
    lastSavedAt: null,
  };
}
