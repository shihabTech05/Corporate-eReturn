import { CommonModule } from '@angular/common';
import { Component, ElementRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { WorkspaceTabItem } from '../../../core/models/ui.models';
import { RecentWorkService } from '../../../core/state/recent-work.service';
import { ShellStateService } from '../../../core/state/shell-state.service';
import { SimulatedPaymentMethod, SimulatedPaymentOutcome, SimulatedSettlementRecord } from '../../../core/state/simulated-payment.rules';
import { SimulatedPaymentService } from '../../../core/state/simulated-payment.service';
import { ToastService } from '../../../core/state/toast.service';
import {
  aggregateSaveResults,
  resolveEffectiveIncomePeriod,
  SliceWriteCheck,
} from '../../../core/state/workspace-slice.rules';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DetailDrawerComponent } from '../../../shared/components/detail-drawer/detail-drawer.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { SimulatedPaymentDialogComponent } from '../../../shared/components/simulated-payment-dialog/simulated-payment-dialog.component';
import { TabNavComponent } from '../../../shared/components/tab-nav/tab-nav.component';
import { ValidationMessageComponent } from '../../../shared/components/validation-message/validation-message.component';
import { WorkspaceCloseDialogComponent } from '../../../shared/components/workspace-close-dialog/workspace-close-dialog.component';
import { WorkspaceFooterComponent } from '../../../shared/components/workspace-footer/workspace-footer.component';
import { WorkspaceHeaderComponent } from '../../../shared/components/workspace-header/workspace-header.component';
import { isAssessmentReady } from '../../entry/assessment-flow.rules';
import { AuditorReportStateService } from '../../auditor-report/auditor-report-state.service';
import {
  AuditorReportEditorModalComponent,
  AuditorReportSavePayload,
} from '../../auditor-report/auditor-report-editor/auditor-report-editor-modal.component';
import { AuditorReportFullViewComponent } from '../../auditor-report/auditor-report-full-view/auditor-report-full-view.component';
import { AuditorReportOverviewComponent } from '../../auditor-report/auditor-report-overview/auditor-report-overview.component';
import { BalanceSheetStateService } from '../../balance-sheet/balance-sheet-state.service';
import { BalanceSheetViewComponent } from '../../balance-sheet/balance-sheet-view/balance-sheet-view.component';
import { BusinessListComponent } from '../../business/business-list/business-list.component';
import { BusinessStateService } from '../../business/business-state.service';
import { CashFlowStateService } from '../../cash-flow/cash-flow-state.service';
import { CashFlowViewComponent } from '../../cash-flow/cash-flow-view/cash-flow-view.component';
import { ChangesInEquityStateService } from '../../changes-in-equity/changes-in-equity-state.service';
import { ChangesInEquityViewComponent } from '../../changes-in-equity/changes-in-equity-view/changes-in-equity-view.component';
import { IncomeStatementStateService } from '../../income-statement/income-statement-state.service';
import { IncomeStatementViewComponent } from '../../income-statement/income-statement-view/income-statement-view.component';
import { NotesStateService } from '../../notes/notes-state.service';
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
    ConfirmDialogComponent,
    DetailDrawerComponent,
    EmptyStateComponent,
    IncomeStatementViewComponent,
    NotesViewComponent,
    SimulatedPaymentDialogComponent,
    TabNavComponent,
    ValidationMessageComponent,
    WorkspaceCloseDialogComponent,
    WorkspaceFooterComponent,
    WorkspaceHeaderComponent,
  ],
  templateUrl: './audited-accounts-shell.component.html',
  styleUrl: './audited-accounts-shell.component.scss',
})
export class AuditedAccountsShellComponent {
  protected readonly shell = inject(ShellStateService);
  protected readonly businessState = inject(BusinessStateService);
  protected readonly auditorReportState = inject(AuditorReportStateService);
  protected readonly balanceSheetState = inject(BalanceSheetStateService);
  protected readonly incomeStatementState = inject(IncomeStatementStateService);
  protected readonly cashFlowState = inject(CashFlowStateService);
  protected readonly changesInEquityState = inject(ChangesInEquityStateService);
  protected readonly notesState = inject(NotesStateService);
  protected readonly noteRegistry = inject(AuditedAccountsNoteRegistryService);
  protected readonly recentWork = inject(RecentWorkService);
  protected readonly simulatedPayment = inject(SimulatedPaymentService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  private readonly element = inject(ElementRef<HTMLElement>);

  protected readonly manageDrawerOpen = signal<boolean>(false);
  protected readonly nestedOverlayOpen = signal<boolean>(false);
  protected readonly reportEditorOpen = signal<boolean>(false);
  protected readonly clearConfirmOpen = signal<boolean>(false);
  protected readonly closeDialogOpen = signal<boolean>(false);
  protected readonly paymentDialogOpen = signal<boolean>(false);
  protected readonly paymentError = signal<string>('');
  protected readonly paymentBusy = signal<boolean>(false);
  protected readonly activeTabId = signal<string>('auditor-report');

  protected readonly activeSettlement = computed<SimulatedSettlementRecord | null>(() => {
    const biz = this.activeBusiness();
    if (!biz) return null;
    return this.simulatedPayment.getRecord(
      'corporate-audited',
      biz.id,
      this.shell.selectedAssessmentYear(),
      biz.id,
    );
  });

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
      label: 'Cash flow statement',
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

  protected readonly effectivePeriod = computed(() => {
    const biz = this.activeBusiness();
    const ay = this.shell.selectedAssessmentYear();
    return resolveEffectiveIncomePeriod(
      ay,
      biz?.financialYearEnd,
      this.shell.getAssessmentDraft(biz?.id, ay),
    );
  });

  protected readonly activeTabIndex = computed(() => {
    const idx = this.tabs.findIndex((t) => t.id === this.activeTabId());
    return idx >= 0 ? idx : 0;
  });

  protected readonly progressPercent = computed(() =>
    Math.round(((this.activeTabIndex() + 1) / this.tabs.length) * 100)
  );

  protected readonly activeTabLabel = computed(
    () => this.tabs[this.activeTabIndex()]?.label ?? "Auditor's report"
  );

  protected readonly nextStepLabel = computed(() => {
    const idx = this.activeTabIndex();
    if (idx === 0 && !this.auditorReportState.activeReport()?.hasReport) {
      return 'Create new auditor’s report';
    }
    if (idx < this.tabs.length - 1) {
      return `Next: ${this.tabs[idx + 1].label}`;
    }
    return 'Next: Income computation sheet';
  });

  constructor() {
    const activeBizId = this.businessState.selectedBusiness()?.id ?? null;
    const defaultTab = this.shell.getLastAuditedTab(activeBizId);
    this.activeTabId.set(defaultTab);

    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const requestedTab = params.get('tab');
      if (!requestedTab) {
        return;
      }
      const normalized = requestedTab === 'cash-flow' ? 'cashflow' : requestedTab;
      if (this.tabs.some((t) => t.id === normalized)) {
        this.selectTab(normalized, false, false);
      }
    });
  }

  selectTab(tabId: string, updateUrl = true, recordPosition = true): void {
    const normalized = tabId === 'cash-flow' ? 'cashflow' : tabId;
    if (!this.tabs.some((t) => t.id === normalized)) {
      return;
    }
    this.activeTabId.set(normalized);
    const activeId = this.activeBusiness()?.id;
    if (activeId && recordPosition) {
      this.shell.setLastAuditedTab(activeId, normalized);
    }
    if (updateUrl) {
      void this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { tab: normalized },
        queryParamsHandling: 'merge',
      });
    }
  }

  onMobileTabChange(event: Event): void {
    const select = event.target as HTMLSelectElement | null;
    if (select?.value) {
      this.selectTab(select.value);
    }
  }

  goPreviousStep(): void {
    const idx = this.activeTabIndex();
    if (idx > 0) {
      this.selectTab(this.tabs[idx - 1].id);
      this.scrollWorkspaceTop();
    } else {
      void this.router.navigate(['/regular-return']);
    }
  }

  goNextStep(): void {
    const idx = this.activeTabIndex();
    if (idx === 0 && !this.auditorReportState.activeReport()?.hasReport) {
      this.openReportEditor();
      return;
    }
    if (idx < this.tabs.length - 1) {
      this.selectTab(this.tabs[idx + 1].id);
      this.scrollWorkspaceTop();
    } else {
      this.openIncomeComputation();
    }
  }

  saveDraft(): void {
    const checks: SliceWriteCheck[] = [
      { slice: 'Balance sheet', ...this.balanceSheetState.persistCurrent() },
      { slice: 'Income statement', ...this.incomeStatementState.persistCurrent() },
      { slice: 'Cash flow statement', ...this.cashFlowState.persistCurrent() },
      { slice: 'Changes in equity', ...this.changesInEquityState.persistCurrent() },
      { slice: 'Notes', ...this.notesState.persistCurrent() },
      { slice: "Auditor's report", ...this.auditorReportState.persistCurrent() },
    ];
    const sliceAggregate = aggregateSaveResults(checks);
    if (!sliceAggregate.ok) {
      this.toast.show(
        'Storage warning',
        'warning',
        sliceAggregate.error ?? 'Could not save one or more statement drafts. Changes remain in memory.',
      );
      return;
    }

    const shellRes = this.shell.markDraftSaved();
    if (shellRes.ok) {
      this.toast.show('Draft saved', 'success', 'Workspace progress saved in browser storage.');
    } else {
      this.toast.show(
        'Storage warning',
        'warning',
        shellRes.error ?? 'Could not save workspace metadata. Changes remain in memory.',
      );
    }
  }

  returnToDashboard(): void {
    void this.router.navigate(['/home']);
  }

  onSaveDraftAndExit(): void {
    this.closeDialogOpen.set(false);
    this.saveDraft();
    this.returnToDashboard();
  }

  onExitWithoutSaving(): void {
    this.closeDialogOpen.set(false);
    this.returnToDashboard();
  }

  onRestartFromCloseDialog(): void {
    this.closeDialogOpen.set(false);
    this.confirmClearWorkspace();
  }

  openIncomeComputation(): void {
    const activeId = this.activeBusiness()?.id;
    if (activeId) {
      this.shell.setJourneyPosition(activeId, 'computation');
    }
    void this.router.navigate(['/income-computation'], { queryParams: { journey: '1' } });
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
    const { writeResult } = this.auditorReportState.saveReport(
      active.id,
      payload.sections,
      payload.signatories,
      payload.formatting,
      payload.asDraft,
      payload.attachment,
    );
    // Keep editor open with all entered values if browser storage write failed so user can retry.
    if (writeResult.ok) {
      this.reportEditorOpen.set(false);
    }
  }

  onBusinessSelectedFromDrawer(): void {
    this.manageDrawerOpen.set(false);
    this.auditorReportState.clearSavedNotice();
    const activeId = this.businessState.selectedBusiness()?.id ?? null;
    if (activeId && !isAssessmentReady(this.shell.getAssessmentDraft(activeId))) {
      void this.router.navigate(['/regular-return'], { queryParams: { start: 'assessment' } });
      return;
    }
    this.activeTabId.set(this.shell.getLastAuditedTab(activeId));
  }

  requestClearWorkspace(): void {
    if (!this.activeBusiness()) {
      return;
    }
    this.clearConfirmOpen.set(true);
  }

  confirmClearWorkspace(): void {
    const active = this.activeBusiness();
    this.clearConfirmOpen.set(false);
    if (!active) {
      return;
    }
    this.recentWork.deleteCorporateDraft(
      active.id,
      this.shell.selectedAssessmentYear(),
      active.name,
      true,
    );
  }

  openPaymentDialog(): void {
    if (!this.activeBusiness()) {
      this.manageDrawerOpen.set(true);
      return;
    }
    this.paymentError.set('');
    this.paymentDialogOpen.set(true);
  }

  onCorporatePaymentAction(event: {
    outcome: Exclude<SimulatedPaymentOutcome, 'none'>;
    method: SimulatedPaymentMethod;
    amountDue: number;
  }): void {
    const biz = this.activeBusiness();
    if (!biz || this.paymentBusy()) return;
    this.paymentBusy.set(true);
    this.paymentError.set('');
    const res = this.simulatedPayment.recordAttempt(
      {
        context: 'corporate-audited',
        entityId: biz.id,
        entityName: biz.name,
        assessmentYear: this.shell.selectedAssessmentYear(),
        returnId: biz.id,
        amountDue: event.amountDue,
        method: event.method,
      },
      event.outcome,
    );
    this.paymentBusy.set(false);
    if (!res.ok) {
      this.paymentError.set(res.error);
      return;
    }
    if (event.outcome === 'failed') {
      this.paymentError.set('Simulated payment failed. Corporate statements and notes are preserved — retry anytime.');
    } else if (event.outcome === 'cancelled') {
      this.toast.show('Payment cancelled', 'info', 'All corporate statements and notes remain intact.');
      this.paymentDialogOpen.set(false);
    } else {
      this.toast.show(
        event.outcome === 'no-payment-due' ? 'Zero-due recorded' : 'Simulated payment recorded',
        'success',
        'Complete local submission to save the local completion state.',
      );
    }
  }

  onCorporateSubmitRequested(amountDue: number): void {
    const biz = this.activeBusiness();
    if (!biz || this.paymentBusy()) return;
    this.paymentBusy.set(true);
    this.paymentError.set('');
    const res = this.simulatedPayment.submitLocally(
      'corporate-audited',
      biz.id,
      this.shell.selectedAssessmentYear(),
      biz.id,
      amountDue,
    );
    this.paymentBusy.set(false);
    if (!res.ok) {
      this.paymentError.set(res.error);
      return;
    }
    this.toast.show(
      'Local completion saved',
      'success',
      'Audited accounts marked complete locally (not an official audit certification or NBR filing).',
    );
  }

  private scrollWorkspaceTop(): void {
    this.element.nativeElement.querySelector('.er-workspace-content')?.scrollTo({ top: 0 });
  }
}
