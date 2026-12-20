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
    id: 'regular-return',
    title: 'Regular eReturn',
    description: 'Assessment details, income year dates, and return setup.',
    icon: 'bi-file-earmark-text',
    route: '/regular-return',
    statusLabel: 'Setup',
    statusVariant: 'info',
    actionLabel: 'Open',
  },
  {
    id: 'income-computation',
    title: 'Income Computation Sheet',
    description: 'Live taxable business income adjustments and Appendix 10 certificate.',
    icon: 'bi-calculator',
    route: '/income-computation',
    statusLabel: 'Available',
    statusVariant: 'success',
    actionLabel: 'Open',
  },
  {
    id: 'tax-record',
    title: 'Tax Record',
    description: 'Working drafts and return status saved in this browser.',
    icon: 'bi-folder2-open',
    route: '/tax-record',
    statusLabel: 'Drafts',
    statusVariant: 'neutral',
    actionLabel: 'View',
  },
];
