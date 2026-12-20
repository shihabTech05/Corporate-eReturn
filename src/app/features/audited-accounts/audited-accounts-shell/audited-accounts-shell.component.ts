import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { WorkspaceTabItem } from '../../../core/models/ui.models';
import { ShellStateService } from '../../../core/state/shell-state.service';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { DetailDrawerComponent } from '../../../shared/components/detail-drawer/detail-drawer.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { TabNavComponent } from '../../../shared/components/tab-nav/tab-nav.component';
import { ValidationMessageComponent } from '../../../shared/components/validation-message/validation-message.component';
import { BusinessListComponent } from '../../business/business-list/business-list.component';
import { BusinessStateService } from '../../business/business-state.service';

@Component({
  selector: 'er-audited-accounts-shell',
  standalone: true,
  imports: [
    CommonModule,
    AppButtonComponent,
    BusinessListComponent,
    DetailDrawerComponent,
    EmptyStateComponent,
    PageHeaderComponent,
    StatusBadgeComponent,
    TabNavComponent,
    ValidationMessageComponent,
  ],
  templateUrl: './audited-accounts-shell.component.html',
  styleUrl: './audited-accounts-shell.component.scss',
})
export class AuditedAccountsShellComponent {
  protected readonly shell = inject(ShellStateService);
  protected readonly businessState = inject(BusinessStateService);
  private readonly router = inject(Router);

  protected readonly manageDrawerOpen = signal<boolean>(false);
  protected readonly nestedOverlayOpen = signal<boolean>(false);
  protected readonly activeTabId = signal<string>('overview');

  protected readonly tabs: readonly WorkspaceTabItem[] = [
    {
      id: 'overview',
      label: 'Workspace Overview',
      badge: 'Batch 1',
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
      id: 'income-statement',
      label: 'Income statement',
      disabled: true,
      disabledReason: 'Scheduled for Batch 4 (Income & Cash Flow Statements)',
    },
    {
      id: 'cashflow',
      label: 'Cashflow',
      disabled: true,
      disabledReason: 'Scheduled for Batch 4 (Income & Cash Flow Statements)',
    },
    {
      id: 'changes-in-equity',
      label: 'Changes in equity',
      disabled: true,
      disabledReason: 'Scheduled for Batch 5 (Changes in Equity)',
    },
    {
      id: 'notes',
      label: 'Notes',
      disabled: true,
      disabledReason: 'Scheduled for Batch 6 (Notes & Manage Notes)',
    },
    {
      id: 'auditor-report-view',
      label: "Auditor's report view",
      disabled: true,
      disabledReason: 'Scheduled for Batch 2 (Auditor Report Full View)',
    },
  ];

  get workspaceTitle(): string {
    const active = this.businessState.selectedBusiness();
    return active ? `Audited Accounts (${active.name})` : 'Audited Accounts';
  }

  returnToDashboard(): void {
    void this.router.navigate(['/home']);
  }

  openManageBusinessPage(): void {
    void this.router.navigate(['/businesses']);
  }

  openDesignSystem(): void {
    void this.router.navigate(['/design-system']);
  }

  onBusinessSelectedFromDrawer(): void {
    this.manageDrawerOpen.set(false);
  }
}
