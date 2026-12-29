import { Routes } from '@angular/router';
import { AppShellLayoutComponent } from './shared/components/app-shell-layout.component';
import { AuditedAccountsShellComponent } from './features/audited-accounts/audited-accounts-shell/audited-accounts-shell.component';
import { BusinessListComponent } from './features/business/business-list/business-list.component';
import { DesignSystemShowcaseComponent } from './features/design-system/design-system-showcase.component';
import { PortalEntryComponent } from './features/entry/portal-entry/portal-entry.component';
import { ServiceContextViewComponent } from './features/entry/service-selection/service-context-view.component';
import { ServiceSelectionComponent } from './features/entry/service-selection/service-selection.component';
import { IncomeComputationShellComponent } from './features/income-computation/income-computation-shell/income-computation-shell.component';
import { NotificationsViewComponent } from './features/notifications/notifications-view.component';
import { ProfileViewComponent } from './features/profile/profile-view.component';
import { assessmentRequiredGuard } from './features/entry/assessment-required.guard';
import { IndividualRevisedReturnComponent } from './features/individual-return/individual-revised-return.component';

export const APP_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    component: PortalEntryComponent,
    title: 'Taxpayer Services — Corporate eReturn',
  },
  {
    path: 'revised-return',
    component: IndividualRevisedReturnComponent,
    title: 'Individual Revised Return U/S-180(2) — eReturn',
  },
  {
    path: '',
    component: AppShellLayoutComponent,
    children: [
      {
        path: 'home',
        component: ServiceSelectionComponent,
        title: 'Dashboard & Service Selection — Corporate eReturn',
      },
      {
        path: 'businesses',
        component: BusinessListComponent,
        title: 'Manage Business — Corporate eReturn',
      },
      {
        path: 'audited-accounts',
        component: AuditedAccountsShellComponent,
        canActivate: [assessmentRequiredGuard],
        title: 'Audited Accounts — Corporate eReturn',
      },
      {
        path: 'income-computation',
        component: IncomeComputationShellComponent,
        canActivate: [assessmentRequiredGuard],
        title: 'Income Computation Sheet — Corporate eReturn',
      },
      {
        path: 'regular-return',
        component: ServiceContextViewComponent,
        data: { mode: 'regular-return' },
        title: 'Regular eReturn — Corporate eReturn',
      },
      {
        path: 'tax-record',
        component: ServiceContextViewComponent,
        data: { mode: 'tax-record' },
        title: 'Tax Record — Corporate eReturn',
      },
      {
        path: 'notifications',
        component: NotificationsViewComponent,
        title: 'Notifications — Corporate eReturn',
      },
      {
        path: 'profile',
        component: ProfileViewComponent,
        title: 'Profile — Corporate eReturn',
      },
      {
        path: 'design-system',
        component: DesignSystemShowcaseComponent,
        title: 'Design System Showcase — Corporate eReturn',
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'home',
  },
];
