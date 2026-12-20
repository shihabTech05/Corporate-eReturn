import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { WorkspaceTabItem } from '../../../core/models/ui.models';
import { ShellStateService } from '../../../core/state/shell-state.service';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { DetailDrawerComponent } from '../../../shared/components/detail-drawer/detail-drawer.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { TabNavComponent } from '../../../shared/components/tab-nav/tab-nav.component';
import { ValidationMessageComponent } from '../../../shared/components/validation-message/validation-message.component';
import { AuditorReportStateService } from '../../auditor-report/auditor-report-state.service';
import {
  AuditorReportEditorModalComponent,
  AuditorReportSavePayload,
} from '../../auditor-report/auditor-report-editor/auditor-report-editor-modal.component';
import { AuditorReportFullViewComponent } from '../../auditor-report/auditor-report-full-view/auditor-report-full-view.component';
import { AuditorReportOverviewComponent } from '../../auditor-report/auditor-report-overview/auditor-report-overview.component';
import { BalanceSheetViewComponent } from '../../balance-sheet/balance-sheet-view/balance-sheet-view.component';
import { BusinessListComponent } from '../../business/business-list/business-list.component';
import { BusinessStateService } from '../../business/business-state.service';

@Component({
  selector: 'er-audited-accounts-shell',
  standalone: true,
  imports: [
    CommonModule,
    AppButtonComponent,
    AuditorReportEditorModalComponent,
    AuditorReportFullViewComponent,
    AuditorReportOverviewComponent,
    BalanceSheetViewComponent,
    BusinessListComponent,
    DetailDrawerComponent,
    EmptyStateComponent,
    PageHeaderComponent,
    TabNavComponent,
    ValidationMessageComponent,
  ],
  templateUrl: './audited-accounts-shell.component.html',
  styleUrl: './audited-accounts-shell.component.scss',
})
export class AuditedAccountsShellComponent {
  protected readonly shell = inject(ShellStateService);
  protected readonly businessState = inject(BusinessStateService);
  protected readonly auditorReportState = inject(AuditorReportStateService);
  private readonly router = inject(Router);

  protected readonly manageDrawerOpen = signal<boolean>(false);
  protected readonly nestedOverlayOpen = signal<boolean>(false);
  protected readonly reportEditorOpen = signal<boolean>(false);
  protected readonly activeTabId = signal<string>('auditor-report');

  protected readonly tabs: readonly WorkspaceTabItem[] = [
    {
      id: 'auditor-report',
      label: "Auditor's report",
    },
    {
      id: 'balance-sheet',
      label: 'Balance sheet',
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
    },
  ];

  protected readonly activeBusiness = computed(() => this.businessState.selectedBusiness());

  get workspaceTitle(): string {
    const active = this.activeBusiness();
    return active ? `Audited Accounts (${active.name})` : 'Audited Accounts';
  }

  returnToDashboard(): void {
    void this.router.navigate(['/home']);
  }

  openReportEditor(): void {
    if (!this.activeBusiness()) {
      this.manageDrawerOpen.set(true);
      return;
    }
    this.reportEditorOpen.set(true);
  }

  onReportSaved(payload: AuditorReportSavePayload): void {
    const active = this.activeBusiness();
    if (!active) {
      return;
    }
    this.auditorReportState.saveReport(
      active.id,
      payload.sections,
      payload.signatories,
      payload.formatting,
      payload.asDraft,
    );
    this.reportEditorOpen.set(false);
  }

  onBusinessSelectedFromDrawer(): void {
    this.manageDrawerOpen.set(false);
    this.auditorReportState.clearSavedNotice();
  }
}
