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
    icon: 'fi-rr-document',
    route: '/regular-return',
    statusLabel: 'Setup',
    statusVariant: 'info',
    actionLabel: 'Open',
  },
  {
    id: 'income-computation',
    title: 'Income Computation Sheet',
    description: 'Live taxable business income adjustments and Appendix 10 certificate.',
    icon: 'fi-rr-calculator-simple',
    route: '/income-computation',
    statusLabel: 'Available',
    statusVariant: 'success',
    actionLabel: 'Open',
  },
  {
    id: 'tax-record',
    title: 'Tax Record',
    description: 'Working drafts, filing status, and return history.',
    icon: 'fi-rr-folder-open',
    route: '/tax-record',
    statusLabel: 'Drafts',
    statusVariant: 'neutral',
    actionLabel: 'View',
  },
];
