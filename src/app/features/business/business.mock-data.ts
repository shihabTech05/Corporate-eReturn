import { BusinessRecord } from './business.models';

/**
 * V13 seed dataset:
 * - Padma Textiles Ltd. (Manufacturing And Trading) — pre-populated balanced illustrative figures
 * - Shapla Consulting Ltd. (Service) — blank workspace using Service income / Cost of services
 * - Meghna Imports Ltd. (Trading) — blank workspace
 */
export const INITIAL_BUSINESS_RECORDS: readonly BusinessRecord[] = [
  {
    id: 'biz-padma',
    name: 'Padma Textiles Ltd.',
    categories: ['Manufacturing And Trading'],
    financialYearEnd: '2026-06-30',
    statementBasis: 'separate',
    hasSuppliedFinancialDataset: true,
    updatedAtLabel: 'Financial statements loaded',
  },
  {
    id: 'biz-shapla',
    name: 'Shapla Consulting Ltd.',
    categories: ['Service'],
    financialYearEnd: '2026-06-30',
    statementBasis: 'separate',
    hasSuppliedFinancialDataset: false,
    updatedAtLabel: 'Blank service entity',
  },
  {
    id: 'biz-meghna',
    name: 'Meghna Imports Ltd.',
    categories: ['Trading'],
    financialYearEnd: '2026-06-30',
    statementBasis: 'separate',
    hasSuppliedFinancialDataset: false,
    updatedAtLabel: 'Blank trading entity',
  },
];
