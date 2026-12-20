import { BusinessRecord } from './business.models';

/**
 * Typed mock dataset matching Priority #1 screenshot ("1. Manage Business.png").
 * Local prototype data only — does not represent durable production persistence.
 */
export const INITIAL_BUSINESS_RECORDS: readonly BusinessRecord[] = [
  {
    id: 'aci-plc',
    name: 'ACI PLC (consolidated)',
    categories: ['Manufacturing And Trading'],
    financialYearEnd: '2026-06-30',
    statementBasis: 'consolidated',
    hasSuppliedFinancialDataset: true,
    updatedAtLabel: 'Supplied screenshot dataset',
  },
  {
    id: 'crown-cement',
    name: 'Crown Cement Annual Report',
    categories: [
      'Trading',
      'Service',
      'Bank And Finance',
      'Manufacturing And Trading',
      'Insurance',
    ],
    financialYearEnd: '2026-06-30',
    statementBasis: 'consolidated',
    hasSuppliedFinancialDataset: false,
    updatedAtLabel: 'Local mock business',
  },
  {
    id: 'monika-limited',
    name: 'Monika Limited',
    categories: ['Service'],
    financialYearEnd: '2026-06-30',
    statementBasis: 'separate',
    hasSuppliedFinancialDataset: false,
    updatedAtLabel: 'Local mock business',
  },
  {
    id: 'mandela',
    name: 'Mandela',
    categories: ['Trading'],
    financialYearEnd: '2026-06-30',
    statementBasis: 'separate',
    hasSuppliedFinancialDataset: false,
    updatedAtLabel: 'Local mock business',
  },
  {
    id: 'grameenphone-ltd',
    name: 'Grameenphone Ltd.',
    categories: ['Service'],
    financialYearEnd: '2026-06-30',
    statementBasis: 'separate',
    hasSuppliedFinancialDataset: false,
    updatedAtLabel: 'Local mock business',
  },
];
