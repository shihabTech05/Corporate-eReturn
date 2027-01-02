import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { AccountSessionService } from '../../../core/state/account-session.service';
import { RecentWorkService } from '../../../core/state/recent-work.service';
import { ShellStateService } from '../../../core/state/shell-state.service';
import { ToastService } from '../../../core/state/toast.service';
import {
  aggregateSaveResults,
  resolveEffectiveIncomePeriod,
  SliceWriteCheck,
} from '../../../core/state/workspace-slice.rules';
import { WorkspaceTabItem } from '../../../core/models/ui.models';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { DetailDrawerComponent } from '../../../shared/components/detail-drawer/detail-drawer.component';
import { TabNavComponent } from '../../../shared/components/tab-nav/tab-nav.component';
import { BusinessListComponent } from '../../business/business-list/business-list.component';
import { BusinessStateService } from '../../business/business-state.service';
import { isAssessmentReady } from '../../entry/assessment-flow.rules';
import { JourneyGuideComponent } from '../../../shared/components/journey-guide/journey-guide.component';
import { maskTin } from '../../../shared/components/main-nav/main-nav.rules';
import { WorkspaceCloseDialogComponent } from '../../../shared/components/workspace-close-dialog/workspace-close-dialog.component';
import { WorkspaceFooterComponent } from '../../../shared/components/workspace-footer/workspace-footer.component';
import { WorkspaceHeaderComponent } from '../../../shared/components/workspace-header/workspace-header.component';
import { IncomeStatementStateService } from '../../income-statement/income-statement-state.service';
import { Appendix10CertificateComponent } from '../appendix-10-certificate/appendix-10-certificate.component';
import { IncomeComputationStateService } from '../income-computation-state.service';
import { IncomeComputationViewComponent } from '../income-computation-view/income-computation-view.component';

export type IncomeComputationSubTab = 'computation' | 'appendix-10';

@Component({
  selector: 'er-income-computation-shell',
  standalone: true,
  imports: [
    CommonModule,
    AppButtonComponent,
    Appendix10CertificateComponent,
    BusinessListComponent,
    DetailDrawerComponent,
    IncomeComputationViewComponent,
    JourneyGuideComponent,
    TabNavComponent,
    WorkspaceCloseDialogComponent,
    WorkspaceFooterComponent,
    WorkspaceHeaderComponent,
  ],
  templateUrl: './income-computation-shell.component.html',
  styleUrl: './income-computation-shell.component.scss',
})
export class IncomeComputationShellComponent {
  protected readonly accountSession = inject(AccountSessionService);
  protected readonly maskTin = maskTin;
  protected readonly shell = inject(ShellStateService);
  protected readonly businessState = inject(BusinessStateService);
  private readonly icState = inject(IncomeComputationStateService);
  private readonly incomeStatementState = inject(IncomeStatementStateService);
  private readonly recentWork = inject(RecentWorkService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);

  protected readonly icTabs: readonly WorkspaceTabItem[] = [
    { id: 'computation', label: 'Income computation sheet' },
    { id: 'appendix-10', label: 'Appendix 10 certificate' },
  ];
  protected readonly activeSubTab = signal<IncomeComputationSubTab>('computation');
  protected readonly manageDrawerOpen = signal<boolean>(false);
  protected readonly nestedOverlayOpen = signal<boolean>(false);
  protected readonly closeDialogOpen = signal<boolean>(false);
  private readonly journeyMode = signal<boolean>(false);

  protected readonly activeBusiness = computed(() =>
    this.accountSession.isIndividual() ? null : this.businessState.selectedBusiness(),
  );
  protected readonly headerTitle = computed(() =>
    this.accountSession.isIndividual()
      ? 'Income Computation Sheet'
      : (this.activeBusiness()?.name ?? 'Income Computation Sheet'),
  );
  protected readonly effectivePeriod = computed(() => {
    const biz = this.activeBusiness();
    const ay = this.shell.selectedAssessmentYear();
    return resolveEffectiveIncomePeriod(
      ay,
      biz?.financialYearEnd,
      this.shell.getAssessmentDraft(biz?.id, ay),
    );
  });
  protected readonly progressPercent = computed(() =>
    this.activeSubTab() === 'computation' ? 90 : 100
  );

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      this.journeyMode.set(params.get('journey') === '1');
      const requestedTab = params.get('tab');
      if (requestedTab === 'appendix-10' || requestedTab === 'computation') {
        this.activeSubTab.set(requestedTab);
      }
    });
  }

  onSubTabSelected(tabId: string): void {
    if (tabId === 'computation' || tabId === 'appendix-10') {
      this.selectSubTab(tabId);
    }
  }

  selectSubTab(tab: IncomeComputationSubTab): void {
    this.activeSubTab.set(tab);
    const activeId = this.activeBusiness()?.id;
    if (this.journeyMode() && activeId) {
      this.shell.setJourneyPosition(activeId, tab);
    }
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab },
      queryParamsHandling: 'merge',
    });
  }

  openAuditedAccounts(tab?: string): void {
    const activeId = this.activeBusiness()?.id ?? null;
    const targetTab = tab ?? this.shell.getLastAuditedTab(activeId);
    void this.router.navigate(['/audited-accounts'], {
      queryParams: { tab: targetTab },
    });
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
    const active = this.activeBusiness();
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

  saveDraft(): void {
    const checks: SliceWriteCheck[] = this.accountSession.isIndividual()
      ? [{ slice: 'Income computation', ...this.icState.persistCurrent() }]
      : [
          { slice: 'Income computation', ...this.icState.persistCurrent() },
          { slice: 'Income statement', ...this.incomeStatementState.persistCurrent() },
        ];
    const aggregate = aggregateSaveResults(checks);
    if (!aggregate.ok) {
      this.toast.show(
        'Storage warning',
        'warning',
        aggregate.error ?? 'Could not save computation draft. Changes remain active for this session.',
      );
      return;
    }

    const res = this.shell.markDraftSaved();
    if (res.ok) {
      this.toast.show('Draft saved', 'success', 'Income computation draft saved.');
    } else {
      this.toast.show('Storage warning', 'warning', res.error ?? 'Changes kept for this session.');
    }
  }

  goPrevious(): void {
    if (this.activeSubTab() === 'appendix-10') {
      this.selectSubTab('computation');
    } else if (this.accountSession.isIndividual()) {
      this.returnToDashboard();
    } else {
      this.openAuditedAccounts('auditor-report-view');
    }
  }

  goNext(): void {
    if (this.activeSubTab() === 'computation') {
      this.selectSubTab('appendix-10');
    } else {
      this.returnToDashboard();
    }
  }

  onBusinessSelectedFromDrawer(): void {
    this.manageDrawerOpen.set(false);
    const activeId = this.activeBusiness()?.id;
    if (activeId && !isAssessmentReady(this.shell.getAssessmentDraft(activeId))) {
      void this.router.navigate(['/regular-return'], { queryParams: { start: 'assessment' } });
    }
  }
}
