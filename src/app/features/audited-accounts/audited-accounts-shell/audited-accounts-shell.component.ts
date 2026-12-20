import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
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
import { CashFlowViewComponent } from '../../cash-flow/cash-flow-view/cash-flow-view.component';
import { ChangesInEquityViewComponent } from '../../changes-in-equity/changes-in-equity-view/changes-in-equity-view.component';
import { IncomeStatementViewComponent } from '../../income-statement/income-statement-view/income-statement-view.component';
import { NotesViewComponent } from '../../notes/notes-view/notes-view.component';
import { AuditedAccountsNoteRegistryService } from '../audited-accounts-note-registry.service';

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
    CashFlowViewComponent,
    ChangesInEquityViewComponent,
    DetailDrawerComponent,
    EmptyStateComponent,
    IncomeStatementViewComponent,
    NotesViewComponent,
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
  protected readonly noteRegistry = inject(AuditedAccountsNoteRegistryService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly manageDrawerOpen = signal<boolean>(false);
  protected readonly nestedOverlayOpen = signal<boolean>(false);
  protected readonly reportEditorOpen = signal<boolean>(false);
  protected readonly activeTabId = signal<string>('auditor-report');

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const requestedTab = params.get('tab');
      if (requestedTab && this.tabs.some((t) => t.id === requestedTab)) {
        this.activeTabId.set(requestedTab);
      }
    });
  }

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
    },
    {
      id: 'cashflow',
      label: 'Cashflow',
    },
    {
      id: 'changes-in-equity',
      label: 'Changes in equity',
    },
    {
      id: 'notes',
      label: 'Notes',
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

  openIncomeComputation(): void {
    void this.router.navigate(['/income-computation']);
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
