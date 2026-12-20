import { StatusVariant } from '../../../core/models/ui.models';

export interface EntryServiceCard {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly icon: string;
  readonly route: string;
  readonly statusLabel: string;
  readonly statusVariant: StatusVariant;
  readonly actionLabel: string;
}

export const ENTRY_QUICK_SERVICES: readonly EntryServiceCard[] = [
  {
    id: 'manage-business',
    title: 'Manage Business',
    description: 'Select, add, edit, or remove businesses linked to your Corporate eReturn.',
    icon: 'bi-buildings',
    route: '/businesses',
    statusLabel: 'Available',
    statusVariant: 'success',
    actionLabel: 'Manage',
  },
  {
    id: 'regular-return',
    title: 'Regular e-Return',
    description: 'Review corporate return submission context and linked schedules.',
    icon: 'bi-file-earmark-text',
    route: '/regular-return',
    statusLabel: 'Overview',
    statusVariant: 'info',
    actionLabel: 'Open',
  },
  {
    id: 'tax-record',
    title: 'Tax Record',
    description: 'View local working drafts and submitted return status for the assessment year.',
    icon: 'bi-folder2-open',
    route: '/tax-record',
    statusLabel: 'Drafts',
    statusVariant: 'neutral',
    actionLabel: 'View',
  },
  {
    id: 'income-computation',
    title: 'Income Computation Sheet',
    description: 'Business income adjustments and Appendix 10 certificate (scheduled for Batch 7).',
    icon: 'bi-calculator',
    route: '/audited-accounts',
    statusLabel: 'Batch 7',
    statusVariant: 'warning',
    actionLabel: 'Preview Context',
  },
  {
    id: 'revised-return',
    title: 'Revised Return U/S-180(2)',
    description: 'Prepare revision reference details under Section 180(2) of the Income Tax Act.',
    icon: 'bi-file-earmark-diff',
    route: '/revised-return',
    statusLabel: 'Draft',
    statusVariant: 'neutral',
    actionLabel: 'Open',
  },
];
