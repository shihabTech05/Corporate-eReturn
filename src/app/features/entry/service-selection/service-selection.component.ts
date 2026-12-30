import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { RecentDraftEntry } from '../../../core/state/recent-drafts.rules';
import { RecentWorkService } from '../../../core/state/recent-work.service';
import { ShellStateService } from '../../../core/state/shell-state.service';
import { SimulatedPaymentService } from '../../../core/state/simulated-payment.service';
import { JOURNEY_LABELS } from '../../../core/state/journey-position.rules';
import { ToastService } from '../../../core/state/toast.service';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DetailDrawerComponent } from '../../../shared/components/detail-drawer/detail-drawer.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { BusinessListComponent } from '../../business/business-list/business-list.component';
import { BusinessStateService } from '../../business/business-state.service';
import { isAssessmentReady, resolveAuditedAccountsDestination } from '../assessment-flow.rules';
import { resolveEffectiveIncomePeriod } from '../../../core/state/workspace-slice.rules';
import { ENTRY_QUICK_SERVICES, EntryServiceCard } from './entry.mock-data';
import { buildRegularReturnPrototypeUrl } from './regular-return-prototype-url.rules';
import { writeRegularReturnPrototypeContextHandoff } from './regular-return-prototype-context.rules';

interface PendingDraftAction {
  readonly kind: 'delete' | 'clear-and-start' | 'start-new-corporate-conflict';
  readonly draft?: RecentDraftEntry;
  readonly businessId?: string;
  readonly businessName?: string;
  readonly assessmentYear: string;
  readonly alternateYears?: readonly string[];
  readonly title: string;
  readonly message: string;
  readonly confirmLabel: string;
}

@Component({
  selector: 'er-service-selection',
  standalone: true,
  imports: [
    CommonModule,
    AppButtonComponent,
    BusinessListComponent,
    ConfirmDialogComponent,
    DetailDrawerComponent,
    EmptyStateComponent,
    StatusBadgeComponent,
  ],
  templateUrl: './service-selection.component.html',
  styleUrl: './service-selection.component.scss',
})
export class ServiceSelectionComponent {
  protected readonly shell = inject(ShellStateService);
  protected readonly businessState = inject(BusinessStateService);
  protected readonly recentWork = inject(RecentWorkService);
  protected readonly simulatedPayment = inject(SimulatedPaymentService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly services = ENTRY_QUICK_SERVICES;
  protected readonly assessmentYears = ['2026-2027', '2025-2026', '2024-2025'];
  protected readonly manageDrawerOpen = signal<boolean>(false);
  protected readonly nestedOverlayOpen = signal<boolean>(false);
  protected readonly pendingAction = signal<PendingDraftAction | null>(null);

  protected readonly submittedIndividualOriginal = computed(() =>
    this.simulatedPayment.getSubmittedOriginal(this.shell.selectedAssessmentYear()),
  );

  protected readonly revisionUnlocked = computed(() => Boolean(this.submittedIndividualOriginal()));

  protected readonly lastTabLabel = computed(() => {
    const activeId = this.businessState.selectedBusiness()?.id ?? null;
    return activeId && this.assessmentReady()
      ? JOURNEY_LABELS[this.shell.getJourneyPosition(activeId)]
      : 'Tax assessment';
  });

  protected readonly assessmentReady = computed(() =>
    isAssessmentReady(this.shell.getAssessmentDraft(this.businessState.selectedBusiness()?.id)),
  );

  protected readonly primaryCategory = computed(() => {
    const cats = this.businessState.selectedBusiness()?.categories ?? [];
    return cats.length ? cats.join(', ') : 'Uncategorized';
  });

  protected readonly effectivePeriod = computed(() => {
    const biz = this.businessState.selectedBusiness();
    const ay = this.shell.selectedAssessmentYear();
    const draft = this.shell.getAssessmentDraft(biz?.id ?? null, ay);
    return resolveEffectiveIncomePeriod(ay, biz?.financialYearEnd ?? null, draft);
  });

  onYearChange(event: Event): void {
    const select = event.target as HTMLSelectElement | null;
    if (select?.value) {
      this.shell.setAssessmentYear(select.value);
      this.toast.show(
        `Assessment Year ${select.value}`,
        'info',
        'Dashboard updated for the selected assessment year.'
      );
    }
  }

  openRegularReturn(): void {
    const active = this.businessState.selectedBusiness();
    if (!active) {
      this.toast.show(
        'Select a business first',
        'warning',
        'Add or select a business in Manage Business before opening Regular eReturn.'
      );
      void this.router.navigate(['/businesses']);
      return;
    }
    let handoffSaved = false;
    try {
      handoffSaved = writeRegularReturnPrototypeContextHandoff(
        window.localStorage,
        {
          id: active.id,
          name: active.name,
          categories: active.categories,
          financialYearEnd: active.financialYearEnd,
          statementBasis: active.statementBasis,
        },
        this.shell.selectedAssessmentYear(),
      );
    } catch {
      handoffSaved = false;
    }
    if (!handoffSaved) {
      this.toast.show(
        'Could not open Regular eReturn',
        'danger',
        'The selected business and assessment year could not be transferred. Check browser storage and try again.'
      );
      return;
    }
    window.location.assign(buildRegularReturnPrototypeUrl(document.baseURI));
  }

  openAuditedAccounts(): void {
    const active = this.businessState.selectedBusiness();
    if (!active) {
      this.toast.show(
        'Select a business first',
        'warning',
        'Add or select a business in Manage Business before opening Audited Accounts.'
      );
      void this.router.navigate(['/businesses']);
      return;
    }
    const destination = resolveAuditedAccountsDestination(
      this.assessmentReady(),
      this.shell.getJourneyPosition(active.id),
    );
    void this.router.navigate([destination.path], {
      queryParams: destination.queryParams,
    });
  }

  openManageBusinessPage(): void {
    void this.router.navigate(['/businesses']);
  }

  onServiceClick(service: EntryServiceCard): void {
    if (service.id === 'regular-return') {
      this.openRegularReturn();
      return;
    }
    void this.router.navigate([service.route]);
  }

  openPrimaryJourney(): void {
    if (this.revisionUnlocked()) {
      this.openIndividualRevisedReturn();
      return;
    }
    this.openIndividualRegularReturn();
  }

  openIndividualRegularReturn(): void {
    const url = new URL(buildRegularReturnPrototypeUrl(document.baseURI));
    url.searchParams.set('context', 'individual');
    url.searchParams.set('year', this.shell.selectedAssessmentYear());
    url.hash = '/regular';
    window.location.assign(url.toString());
  }

  openIndividualRevisedReturn(): void {
    const orig = this.submittedIndividualOriginal();
    if (!orig) {
      this.toast.show(
        'Revised Return locked',
        'info',
        `Complete simulated payment (or zero-due) and local submission for an AY ${this.shell.selectedAssessmentYear()} Individual Regular eReturn first.`,
      );
      return;
    }
    void this.router.navigate(['/revised-return'], {
      queryParams: {
        year: orig.assessmentYear,
        tin: orig.entityId,
      },
    });
  }

  startNewIndividualReturn(): void {
    this.recentWork.startNewIndividualReturn(this.shell.selectedAssessmentYear());
  }

  startNewAuditedAccounts(): void {
    const active = this.businessState.selectedBusiness();
    if (!active) {
      this.toast.show(
        'Select a business first',
        'warning',
        'Add or select a business in Manage Business before starting a clean Audited Accounts workspace.',
      );
      void this.router.navigate(['/businesses']);
      return;
    }
    const ay = this.shell.selectedAssessmentYear();
    if (this.recentWork.hasSavedCorporateDraft(active.id, ay)) {
      const alternateYears = this.assessmentYears.filter(
        (year) => year !== ay && !this.recentWork.hasSavedCorporateDraft(active.id, year),
      );
      this.pendingAction.set({
        kind: 'start-new-corporate-conflict',
        businessId: active.id,
        businessName: active.name,
        assessmentYear: ay,
        alternateYears,
        title: `Start new Audited Accounts for ${active.name}?`,
        message: `Audited Accounts · ${active.name} · AY ${ay} already has saved working draft data. Choose an unused assessment year below to keep this draft intact, or clear and start a blank AY ${ay} workspace (removes only this company's AY ${ay} assessment, statements, notes, computation, and auditor report draft).`,
        confirmLabel: `Clear AY ${ay} & start new`,
      });
      return;
    }
    this.recentWork.startCleanCorporateWorkspace(active.id, ay, active.name);
  }

  startNewCorporateInAlternateYear(year: string): void {
    const action = this.pendingAction();
    if (!action?.businessId || !action.businessName) {
      return;
    }
    this.pendingAction.set(null);
    this.recentWork.startCleanCorporateWorkspace(action.businessId, year, action.businessName);
  }

  requestDeleteDraft(draft: RecentDraftEntry, startNew: boolean): void {
    const journeyLabel =
      draft.journey === 'individual-regular' ? 'Individual Regular eReturn' : 'Audited Accounts';
    const removedDetail =
      draft.journey === 'individual-regular'
        ? 'Removes only this individual regular draft (assessment, income declarations, rebate, expenditure, assets, payment, and local review state) from browser storage. Other individual drafts, revised returns, and corporate workspaces are untouched.'
        : `Removes only ${draft.title}'s AY ${draft.assessmentYear} tax assessment, audited financial statements, linked notes, income computation, and auditor's report draft, and starts blank without reloading sample data. Other businesses, other assessment years, business profiles, and individual drafts are untouched.`;

    this.pendingAction.set({
      kind: startNew ? 'clear-and-start' : 'delete',
      draft,
      assessmentYear: draft.assessmentYear,
      title: startNew
        ? `Clear & start new · ${draft.title} (AY ${draft.assessmentYear})`
        : `Delete draft · ${draft.title} (AY ${draft.assessmentYear})`,
      message: `${journeyLabel} · ${draft.title} · AY ${draft.assessmentYear}. ${removedDetail}`,
      confirmLabel: startNew ? 'Clear & start new' : 'Delete draft',
    });
  }

  cancelPendingAction(): void {
    this.pendingAction.set(null);
  }

  confirmPendingAction(): void {
    const action = this.pendingAction();
    if (!action) {
      return;
    }
    this.pendingAction.set(null);

    if (action.kind === 'start-new-corporate-conflict' && action.businessId && action.businessName) {
      this.recentWork.deleteCorporateDraft(
        action.businessId,
        action.assessmentYear,
        action.businessName,
        true,
      );
      return;
    }

    const draft = action.draft;
    if (!draft) {
      return;
    }
    const startNew = action.kind === 'clear-and-start';
    if (draft.journey === 'individual-regular') {
      this.recentWork.deleteIndividualDraft(draft, startNew);
    } else if (draft.businessId) {
      this.recentWork.deleteCorporateDraft(
        draft.businessId,
        draft.assessmentYear,
        draft.title,
        startNew,
      );
    }
  }

  resumeRecentDraft(draft: RecentDraftEntry): void {
    this.recentWork.resumeDraft(draft);
  }

  clearRecentListOnly(): void {
    this.recentWork.clearRecentListOnly();
  }

  restoreRecentList(): void {
    this.recentWork.restoreRecentList();
  }

  onBusinessOpenedFromDrawer(): void {
    this.manageDrawerOpen.set(false);
    this.openAuditedAccounts();
  }
}
