import {
  FinancialTableGroup,
  SidebarNavItem,
  WorkspaceTabItem,
} from '../../core/models/ui.models';
import { NoteAssignment } from '../../core/utils/financial-rules';

export const PORTAL_NAV_ITEMS: readonly SidebarNavItem[] = [
  {
    id: 'home',
    label: 'Home',
    icon: 'bi-house-door',
    route: '/home',
  },
  {
    id: 'businesses',
    label: 'Businesses',
    icon: 'bi-building',
    route: '/businesses',
  },
  {
    id: 'tax-record',
    label: 'Tax Record',
    icon: 'bi-folder2-open',
    route: '/tax-record',
  },
  {
    id: 'income-computation',
    label: 'Income Computation Sheet',
    icon: 'bi-calculator',
    route: '/income-computation',
  },
  {
    id: 'notifications',
    label: 'Notifications',
    icon: 'bi-bell',
    route: '/notifications',
  },
];

export function buildIndividualPortalNavItems(revisionUnlocked = false): readonly SidebarNavItem[] {
  return [
    { id: 'home', label: 'Home', icon: 'bi-house-door', route: '/home' },
    { id: 'submission', label: 'Submission', icon: 'bi-file-earmark-text',
      children: [
        { id: 'submission-regular', label: 'Regular e-Return', icon: 'bi-file-earmark-text' },
        ...(revisionUnlocked ? [{ id: 'revised-return', label: 'Revised Return U/S-180(2)', icon: 'bi-file-earmark-diff' }] : []),
      ],
    },
    { id: 'tax-record', label: 'Tax Record', icon: 'bi-folder2-open', route: '/tax-record/return',
      children: [{ id: 'tax-record-return', label: 'Return', icon: 'bi-file-earmark-text', route: '/tax-record/return' }],
    },
    { id: 'income-computation', label: 'Income Computation Sheet', icon: 'bi-calculator', route: '/income-computation' },
    { id: 'payment-transaction-history', label: 'Payment & Transaction History', shortLabel: 'Transactions',
      icon: 'bi-receipt', route: '/payment-transaction-history' },
  ];
}

export const BATCH0_WORKSPACE_TABS: readonly WorkspaceTabItem[] = [
  {
    id: 'all',
    label: 'All Foundation Patterns',
    badge: 'Unified',
  },
  {
    id: 'foundation',
    label: 'Tokens & Typography',
  },
  {
    id: 'controls',
    label: 'Controls & Feedback',
  },
  {
    id: 'forms',
    label: 'Forms & Rules',
  },
  {
    id: 'tables',
    label: 'Financial Table & Overlays',
  },
  {
    id: 'auditor-report',
    label: "Auditor's report",
    disabled: true,
    disabledReason: 'Scheduled for Batch 2 (Auditor Report Flow)',
  },
  {
    id: 'balance-sheet',
    label: 'Balance sheet',
    disabled: true,
    disabledReason: 'Scheduled for Batch 3 (Balance Sheet Workspace)',
  },
  {
    id: 'notes',
    label: 'Notes',
    disabled: true,
    disabledReason: 'Scheduled for Batch 6 (Notes & Manage Notes)',
  },
];

export const EXISTING_NOTE_ASSIGNMENTS: readonly NoteAssignment[] = [
  {
    locationId: 'ppe',
    locationLabel: 'Property, Plant and Equipment',
    noteNumber: '8',
  },
  {
    locationId: 'equity-investees',
    locationLabel: 'Equity-accounted investees',
    noteNumber: '10',
  },
  {
    locationId: 'intangibles',
    locationLabel: 'Intangible assets',
    noteNumber: '11',
  },
  {
    locationId: 'biological',
    locationLabel: 'Biological assets',
    noteNumber: '12',
  },
  {
    locationId: 'deferred-tax',
    locationLabel: 'Deferred tax assets',
    noteNumber: '23',
  },
];

export const SAMPLE_STATEMENT_GROUPS: readonly FinancialTableGroup[] = [
  {
    id: 'non-current-asset',
    title: 'Non Current Asset',
    sectionTotalLabel: 'Total Non Current Asset',
    currentTotal: 41333655749,
    priorTotal: 36679359863,
    expandedByDefault: true,
    canManageFields: true,
    rows: [
      {
        id: 'ppe',
        label: 'Property, Plant and Equipment',
        noteNumber: '8',
        isComputedParent: true,
        currentAmount: 37761072494,
        priorAmount: 33811986126,
        helperText: 'Derived from PPE asset schedule (Note 8)',
      },
      {
        id: 'rou-assets',
        label: 'Right of Use Assets',
        noteNumber: null,
        isComputedParent: true,
        currentAmount: -2914578773,
        priorAmount: -3184833929,
        status: 'warning',
        statusLabel: 'Net Negative',
        helperText: 'Auto-calculated net balance from signed child entries',
      },
      {
        id: 'equity-investees',
        label: 'Equity-accounted investees',
        noteNumber: '10',
        isComputedParent: false,
        currentAmount: 2760624290,
        priorAmount: 2920870711,
      },
      {
        id: 'other-investments',
        label: 'Other investments',
        noteNumber: '90',
        isComputedParent: false,
        currentAmount: 1197149699,
        priorAmount: 1131177165,
      },
      {
        id: 'intangibles',
        label: 'Intangible assets',
        noteNumber: '11',
        isComputedParent: false,
        currentAmount: 1383389053,
        priorAmount: 1415464576,
      },
      {
        id: 'deferred-tax',
        label: 'Deferred tax assets',
        noteNumber: '23',
        isComputedParent: false,
        currentAmount: 1087556405,
        priorAmount: 532202282,
      },
    ],
  },
  {
    id: 'current-asset',
    title: 'Current Asset',
    sectionTotalLabel: 'Total Current Asset',
    currentTotal: 52049125975,
    priorTotal: 46414106886,
    expandedByDefault: false,
    canManageFields: true,
    rows: [
      {
        id: 'cash-equivalents',
        label: 'Cash and cash equivalents',
        noteNumber: '82',
        isComputedParent: true,
        currentAmount: 6421947300,
        priorAmount: 5590359651,
      },
      {
        id: 'inventories',
        label: 'Inventories',
        noteNumber: '15',
        isComputedParent: false,
        currentAmount: 25148171680,
        priorAmount: 21290152451,
      },
      {
        id: 'trade-receivables',
        label: 'Trade receivables',
        noteNumber: '16',
        isComputedParent: false,
        currentAmount: 18411064782,
        priorAmount: 17639829818,
      },
      {
        id: 'short-term-investments',
        label: 'Short term investments',
        noteNumber: '18',
        isComputedParent: false,
        currentAmount: 2067942213,
        priorAmount: 1964917380,
      },
    ],
  },
];
