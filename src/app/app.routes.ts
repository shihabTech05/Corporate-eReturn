import { Routes } from '@angular/router';
import { PortalEntryComponent } from './features/entry/portal-entry/portal-entry.component';
import { assessmentRequiredGuard } from './features/entry/assessment-required.guard';
import { corporateRouteGuard } from './features/entry/corporate-route.guard';
import { incomeComputationGuard } from './features/entry/income-computation.guard';
import { revisionUnlockedGuard } from './features/entry/revision-unlocked.guard';

export const APP_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    component: PortalEntryComponent,
    title: 'Taxpayer Services — eReturn',
  },
  {
    path: 'revised-return',
    canActivate: [revisionUnlockedGuard],
    loadComponent: () =>
      import('./features/individual-return/individual-revised-return.component').then(
        (m) => m.IndividualRevisedReturnComponent,
      ),
    title: 'Individual Revised Return U/S-180(2) — eReturn',
  },
  {
    path: '',
    loadComponent: () =>
      import('./shared/components/app-shell-layout.component').then(
        (m) => m.AppShellLayoutComponent,
      ),
    children: [
      {
        path: 'home',
        loadComponent: () =>
          import('./features/entry/service-selection/service-selection.component').then(
            (m) => m.ServiceSelectionComponent,
          ),
        title: 'Dashboard & Service Selection — eReturn',
      },
      {
        path: 'businesses',
        canActivate: [corporateRouteGuard],
        loadComponent: () =>
          import('./features/business/business-list/business-list.component').then(
            (m) => m.BusinessListComponent,
          ),
        title: 'Manage Business — Corporate eReturn',
      },
      {
        path: 'audited-accounts',
        loadComponent: () =>
          import('./features/audited-accounts/audited-accounts-shell/audited-accounts-shell.component').then(
            (m) => m.AuditedAccountsShellComponent,
          ),
        canActivate: [corporateRouteGuard, assessmentRequiredGuard],
        title: 'Audited Accounts — Corporate eReturn',
      },
      {
        path: 'income-computation',
        loadComponent: () =>
          import('./features/income-computation/income-computation-shell/income-computation-shell.component').then(
            (m) => m.IncomeComputationShellComponent,
          ),
        canActivate: [incomeComputationGuard],
        title: 'Income Computation Sheet — eReturn',
      },
      {
        path: 'regular-return',
        canActivate: [corporateRouteGuard],
        loadComponent: () =>
          import('./features/entry/service-selection/service-context-view.component').then(
            (m) => m.ServiceContextViewComponent,
          ),
        data: { mode: 'regular-return' },
        title: 'Regular eReturn — Corporate eReturn',
      },
      {
        path: 'tax-record',
        loadComponent: () =>
          import('./features/entry/service-selection/service-context-view.component').then(
            (m) => m.ServiceContextViewComponent,
          ),
        data: { mode: 'tax-record' },
        title: 'Tax Record — eReturn',
      },
      {
        path: 'tax-record/return',
        loadComponent: () =>
          import('./features/entry/service-selection/service-context-view.component').then(
            (m) => m.ServiceContextViewComponent,
          ),
        data: { mode: 'tax-record' },
        title: 'Return — Tax Record — eReturn',
      },
      {
        path: 'ledger', redirectTo: 'ledger/status', pathMatch: 'full',
      },
      {
        path: 'ledger/:section',
        loadComponent: () => import('./features/individual-return/payment-transaction-history.component').then(m => m.PaymentTransactionHistoryComponent),
        title: 'Ledger — eReturn',
      },
      {
        path: 'payment-transaction-history',
        loadComponent: () =>
          import('./features/individual-return/payment-transaction-history.component').then(
            (m) => m.PaymentTransactionHistoryComponent,
          ),
        title: 'Payment & Transaction History — eReturn',
      },
      {
        path: 'notifications',
        loadComponent: () =>
          import('./features/notifications/notifications-view.component').then(
            (m) => m.NotificationsViewComponent,
          ),
        title: 'Notifications — Corporate eReturn',
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./features/profile/profile-view.component').then(
            (m) => m.ProfileViewComponent,
          ),
        title: 'Profile — eReturn',
      },
      {
        path: 'design-system',
        loadComponent: () =>
          import('./features/design-system/design-system-showcase.component').then(
            (m) => m.DesignSystemShowcaseComponent,
          ),
        title: 'Design System Showcase — eReturn',
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'home',
  },
];
