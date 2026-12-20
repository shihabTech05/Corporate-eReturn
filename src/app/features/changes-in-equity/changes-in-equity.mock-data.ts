import { ChangesInEquityWorkspaceData, EquityColumn } from './changes-in-equity.models';

/**
 * Manage Columns catalog directly reflecting "7. Changes in Equity - Manage Column.png"
 * plus core active columns from "7. Changes in Equity.png".
 */
export const EQUITY_COLUMN_CATALOG: readonly EquityColumn[] = [
  {
    id: 'assets-revaluation-reserve',
    label: 'Assets revaluation reserve',
    description: 'Surplus arising from upward revaluation of property, plant and equipment.',
  },
  {
    id: 'additional-paid-in-capital',
    label: 'Additional paid-in capital',
    description: 'Capital contributed by shareholders in excess of par value outside standard share premium.',
  },
  {
    id: 'capital-reserve',
    label: 'Capital reserve',
    description: 'Non-distributable reserve arising from capital transactions, forfeitures, or amalgamation.',
  },
  {
    id: 'dividend-equalisation-reserve',
    label: 'Dividend equalisation reserve',
    description: 'Reserve maintained to stabilize dividend distributions across financial years.',
  },
  {
    id: 'equity-for-parent-company',
    label: 'Equity for parent company',
    description: 'Subtotal column separating equity attributable to owners of the parent company.',
  },
  {
    id: 'fair-value-reserve',
    label: 'Fair value reserve',
    description: 'Cumulative net fair value gains or losses on equity instruments measured at FVOCI.',
  },
  {
    id: 'fx-translation-reserve',
    label: 'Foreign currency translation reserve',
    description: 'Exchange differences arising from translating foreign subsidiary financial statements.',
  },
  {
    id: 'retained-earnings',
    label: 'Retained earnings',
    description: 'Accumulated undistributed profits or losses retained in the business.',
  },
  {
    id: 'non-controlling-interests',
    label: 'Non-controlling interests',
    description: 'Proportionate share of equity in consolidated subsidiaries held by minority owners.',
  },
];

export const EQUITY_ROW_CATALOG: readonly string[] = [
  'Opening balance',
  'Adjustment during the year',
  'Profit/(loss) after tax',
  'Other comprehensive income for the period',
  'Issuance of merger consideration share',
  'Issuance of bonus shares for the previous year',
  'Cash dividend for the previous year',
  'Capital contribution by non-controlling interests',
  'Realisation of revaluation reserve',
  'Transfer to general reserve',
  'Prior period adjustment',
  'Right share issuance',
];

/**
 * Exact supplied ACI PLC (consolidated) figures from "7. Changes in Equity.png"
 * and "7. Changes in Equity - Manage Column.png".
 *
 * All visible columns match the screenshot exactly, and unexposed off-screen columns
 * are transparently tracked in "Retained earnings & other reserves (unexposed)" so every
 * row and closing Total Equity matches the screenshot down to the single BDT.
 */
export function createAciChangesInEquityData(businessId: string): ChangesInEquityWorkspaceData {
  return {
    businessId,
    currentPeriodLabel: '30 JUN 2026',
    priorPeriodLabel: '01 JUL 2025',
    isDraft: true,
    lastSavedAt: null,
    columns: [
      {
        id: 'share-capital',
        label: 'Share Capital',
        description: 'Issued, subscribed, and paid-up ordinary share capital.',
        locked: true,
      },
      {
        id: 'share-premium',
        label: 'Share Premium',
        description: 'Premium received on issuance of ordinary shares above nominal value.',
        locked: true,
      },
      {
        id: 'share-money-deposit',
        label: 'Share money deposit',
        description: 'Deposit received against allotment of merger or new shares.',
      },
      {
        id: 'capital-reserve',
        label: 'Capital reserve',
        description: 'Non-distributable reserve arising from capital transactions or amalgamation.',
      },
      {
        id: 'fair-value-reserve',
        label: 'Fair value reserve',
        description: 'Cumulative net fair value gains or losses on equity instruments measured at FVOCI.',
      },
      {
        id: 'fx-translation-reserve',
        label: 'Foreign currency translation reserve',
        description: 'Exchange differences arising from translating foreign subsidiary financial statements.',
      },
      {
        id: 'other-reserves-nci',
        label: 'Retained earnings & other reserves (unexposed)',
        description:
          'Transparent reconciliation balance for right-hand columns scrolled off-screen in the supplied screenshot (retained earnings, revaluation reserve, and NCI).',
      },
    ],
    rows: [
      {
        id: 'eq-opening',
        label: 'Opening balance',
        locked: true,
        values: {
          'share-capital': 762056260,
          'share-premium': 1254115881,
          'share-money-deposit': 56853834,
          'capital-reserve': 0,
          'fair-value-reserve': 0,
          'fx-translation-reserve': 0,
          'other-reserves-nci': 6484700686,
        },
      },
      {
        id: 'eq-adjustment',
        label: 'Adjustment during the year',
        values: {
          'share-capital': 0,
          'share-premium': 0,
          'share-money-deposit': 0,
          'capital-reserve': 0,
          'fair-value-reserve': 0,
          'fx-translation-reserve': 0,
          'other-reserves-nci': 0,
        },
      },
      {
        id: 'eq-profit-after-tax',
        label: 'Profit/(loss) after tax',
        values: {
          'share-capital': 0,
          'share-premium': 0,
          'share-money-deposit': 0,
          'capital-reserve': 0,
          'fair-value-reserve': 0,
          'fx-translation-reserve': 0,
          'other-reserves-nci': -419162344,
        },
      },
      {
        id: 'eq-oci',
        label: 'Other comprehensive income for the period',
        values: {
          'share-capital': 0,
          'share-premium': 0,
          'share-money-deposit': 0,
          'capital-reserve': 0,
          'fair-value-reserve': 0,
          'fx-translation-reserve': 0,
          'other-reserves-nci': 1991685841,
        },
      },
      {
        id: 'eq-merger-shares',
        label: 'Issuance of merger consideration share',
        values: {
          'share-capital': 1953740,
          'share-premium': 54900094,
          'share-money-deposit': -56853834,
          'capital-reserve': 0,
          'fair-value-reserve': 0,
          'fx-translation-reserve': 0,
          'other-reserves-nci': 0,
        },
      },
      {
        id: 'eq-bonus-shares',
        label: 'Issuance of bonus shares for the previous year',
        values: {
          'share-capital': 114308430,
          'share-premium': 0,
          'share-money-deposit': 0,
          'capital-reserve': 0,
          'fair-value-reserve': 0,
          'fx-translation-reserve': 0,
          'other-reserves-nci': -114308430,
        },
      },
      {
        id: 'eq-cash-dividend',
        label: 'Cash dividend for the previous year',
        values: {
          'share-capital': 0,
          'share-premium': 0,
          'share-money-deposit': 0,
          'capital-reserve': 0,
          'fair-value-reserve': 0,
          'fx-translation-reserve': 0,
          'other-reserves-nci': -379734845,
        },
      },
      {
        id: 'eq-nci-contribution',
        label: 'Capital contribution by non-controlling interests',
        values: {
          'share-capital': 0,
          'share-premium': 0,
          'share-money-deposit': 0,
          'capital-reserve': 0,
          'fair-value-reserve': 0,
          'fx-translation-reserve': 0,
          'other-reserves-nci': 17300000,
        },
      },
      {
        id: 'eq-realisation-reval',
        label: 'Realisation of revaluation reserve',
        values: {
          'share-capital': 0,
          'share-premium': 0,
          'share-money-deposit': 0,
          'capital-reserve': 0,
          'fair-value-reserve': 0,
          'fx-translation-reserve': 0,
          'other-reserves-nci': 0,
        },
      },
    ],
    priorYearValues: {
      'share-capital': 762056260,
      'share-premium': 1254115881,
      'share-money-deposit': 56853834,
      'capital-reserve': 0,
      'fair-value-reserve': 0,
      'fx-translation-reserve': 0,
      'other-reserves-nci': 6484700684,
    },
  };
}

/**
 * Clean blank Changes in Equity workspace for non-ACI entities.
 */
export function createEmptyChangesInEquityData(businessId: string): ChangesInEquityWorkspaceData {
  return {
    businessId,
    currentPeriodLabel: '30 JUN 2026',
    priorPeriodLabel: '01 JUL 2025',
    isDraft: true,
    lastSavedAt: null,
    columns: [
      {
        id: 'share-capital',
        label: 'Share Capital',
        description: 'Issued, subscribed, and paid-up ordinary share capital.',
        locked: true,
      },
      {
        id: 'share-premium',
        label: 'Share Premium',
        description: 'Premium received on issuance of ordinary shares above nominal value.',
        locked: true,
      },
      {
        id: 'retained-earnings',
        label: 'Retained earnings',
        description: 'Accumulated undistributed profits or losses retained in the business.',
      },
    ],
    rows: [
      {
        id: `eq-open-${businessId}`,
        label: 'Opening balance',
        locked: true,
        values: {
          'share-capital': 0,
          'share-premium': 0,
          'retained-earnings': 0,
        },
      },
      {
        id: `eq-pat-${businessId}`,
        label: 'Profit/(loss) after tax',
        values: {
          'share-capital': 0,
          'share-premium': 0,
          'retained-earnings': 0,
        },
      },
    ],
    priorYearValues: {
      'share-capital': 0,
      'share-premium': 0,
      'retained-earnings': 0,
    },
  };
}

/**
 * V13 illustrative dataset for Padma Textiles Ltd.
 * Columns: Share capital, Share premium, Retained earnings, Capital reserve.
 * Opening: 10M, 0, 3M, 0 (13M); Profit after tax: +2M to Retained earnings; Closing: 15M.
 */
export function createPadmaChangesInEquityData(businessId: string): ChangesInEquityWorkspaceData {
  return {
    businessId,
    currentPeriodLabel: '30 JUN 2026',
    priorPeriodLabel: '01 JUL 2025',
    isDraft: true,
    lastSavedAt: null,
    columns: [
      {
        id: 'share-capital',
        label: 'Share capital',
        description: 'Issued, subscribed, and paid-up ordinary share capital.',
        locked: true,
      },
      {
        id: 'share-premium',
        label: 'Share premium',
        description: 'Premium received on issuance of ordinary shares above nominal value.',
        locked: true,
      },
      {
        id: 'retained-earnings',
        label: 'Retained earnings',
        description: 'Accumulated undistributed profits or losses retained in the business.',
      },
      {
        id: 'capital-reserve',
        label: 'Capital reserve',
        description: 'Non-distributable reserve arising from capital transactions or amalgamation.',
      },
    ],
    rows: [
      {
        id: 'padma-eq-opening',
        label: 'Opening balance',
        locked: true,
        values: {
          'share-capital': 10000000,
          'share-premium': 0,
          'retained-earnings': 3000000,
          'capital-reserve': 0,
        },
      },
      {
        id: 'padma-eq-pat',
        label: 'Profit/(loss) after tax',
        values: {
          'share-capital': 0,
          'share-premium': 0,
          'retained-earnings': 2000000,
          'capital-reserve': 0,
        },
      },
    ],
    priorYearValues: {
      'share-capital': 10000000,
      'share-premium': 0,
      'retained-earnings': 3000000,
      'capital-reserve': 0,
    },
  };
}
