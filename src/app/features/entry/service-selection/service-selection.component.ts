import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { isValidTwelveDigitTin, normalizeSessionTin } from '../../../core/state/account-session.rules';
import { AccountSessionService } from '../../../core/state/account-session.service';
import { RecentDraftEntry } from '../../../core/state/recent-drafts.rules';
import { presentIndividualDraft, presentDraftStorageMessage } from '../../../core/state/individual-draft-presentation.rules';
import { RecentWorkService } from '../../../core/state/recent-work.service';
import { LanguageService } from '../../../core/state/language.service';
import { ShellStateService } from '../../../core/state/shell-state.service';
import { SimulatedPaymentService } from '../../../core/state/simulated-payment.service';
import { JOURNEY_LABELS } from '../../../core/state/journey-position.rules';
import { ToastService } from '../../../core/state/toast.service';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DetailDrawerComponent } from '../../../shared/components/detail-drawer/detail-drawer.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ValidationMessageComponent } from '../../../shared/components/validation-message/validation-message.component';
import { BusinessListComponent } from '../../business/business-list/business-list.component';
import { BusinessStateService } from '../../business/business-state.service';
import { isAssessmentReady, resolveAuditedAccountsDestination } from '../assessment-flow.rules';
import { resolveEffectiveIncomePeriod } from '../../../core/state/workspace-slice.rules';
import { ENTRY_QUICK_SERVICES, EntryServiceCard } from './entry.mock-data';
import { TaxAssessmentComponent } from '../../../shared/components/tax-assessment/tax-assessment.component';
import {
  IndividualRegularLandingStep,
  buildIndividualRegularLandingUrl,
} from '../../individual-return/individual-assessment-modal/individual-assessment-modal.rules';
import {
  REGULAR_RETURN_PROTOTYPE_FILE,
  buildRegularReturnPrototypeUrl,
} from './regular-return-prototype-url.rules';
import { writeRegularReturnPrototypeContextHandoff } from './regular-return-prototype-context.rules';
import { evaluateIndividualRevisionEligibility } from '../../individual-return/individual-revised-return.rules';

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
    FormsModule,
    AppButtonComponent,
    BusinessListComponent,
    ConfirmDialogComponent,
    DetailDrawerComponent,
    EmptyStateComponent,
    StatusBadgeComponent,
    TaxAssessmentComponent,
    ValidationMessageComponent,
  ],
  templateUrl: './service-selection.component.html',
  styleUrl: './service-selection.component.scss',
})
export class ServiceSelectionComponent {
  protected readonly accountSession = inject(AccountSessionService);
  protected readonly i18n = inject(LanguageService);
  protected readonly shell = inject(ShellStateService);
  protected readonly businessState = inject(BusinessStateService);
  protected readonly recentWork = inject(RecentWorkService);
  protected readonly simulatedPayment = inject(SimulatedPaymentService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected txt(en: string, bn: string): string {
    return this.i18n.isBangla() ? bn : en;
  }

  protected draftTxt(en: string, bn: string): string {
    return this.accountSession.isIndividual() ? this.txt(en, bn) : en;
  }

  protected draftStorageText(message: string): string {
    return presentDraftStorageMessage(message, this.accountSession.isIndividual() && this.i18n.isBangla());
  }

  protected readonly displayedDrafts = computed(() =>
    this.recentWork.visibleDrafts().map((draft) => ({
      draft,
      display: presentIndividualDraft(draft, this.accountSession.isIndividual() && this.i18n.isBangla()),
    })),
  );

  protected readonly assessmentYears = ['2026-2027', '2025-2026', '2024-2025'];
  protected readonly manageDrawerOpen = signal<boolean>(false);
  protected readonly nestedOverlayOpen = signal<boolean>(false);
  protected readonly individualAssessmentModalOpen = signal<boolean>(false);
  protected readonly pendingAction = signal<PendingDraftAction | null>(null);
  protected readonly pendingActionDisplay = computed<PendingDraftAction | null>(() => {
    const action = this.pendingAction();
    if (!action || action.draft?.journey !== 'individual-regular' ||
        !this.accountSession.isIndividual() || !this.i18n.isBangla()) return action;
    const draft = presentIndividualDraft(action.draft, true);
    const clear = action.kind === 'clear-and-start';
    return {
      ...action,
      title: (clear ? 'মুছে নতুন করে শুরু করুন' : 'খসড়া মুছুন') + ' · ' + draft.title + ' (করবর্ষ ' + draft.assessmentYear + ')',
      message: 'ব্যক্তিগত নিয়মিত রিটার্ন · ' + draft.title + ' · করবর্ষ ' + draft.assessmentYear +
        '। শুধু এই খসড়ার কর নির্ধারণ, আয়, রেয়াত, ব্যয়, সম্পদ, পরিশোধ ও পর্যালোচনার তথ্য মুছে যাবে। অন্য ব্যক্তিগত খসড়া, সংশোধিত রিটার্ন ও প্রাতিষ্ঠানিক হিসাব অপরিবর্তিত থাকবে।',
      confirmLabel: clear ? 'মুছে নতুন করে শুরু করুন' : 'খসড়া মুছুন',
    };
  });

  protected contextIndividualTinInput = '';
  protected readonly contextTinError = signal<string | null>(null);

  protected readonly visibleServices = computed<readonly EntryServiceCard[]>(() => {
    if (this.accountSession.isIndividual()) {
      const unlocked = !!this.submittedIndividualOriginal();
      return ENTRY_QUICK_SERVICES
        .filter((s) => s.id !== 'income-computation')
        .map((s) =>
          s.id === 'regular-return'
            ? unlocked
              ? {
                  ...s,
                  title: 'Submit Revised Return',
                  icon: 'fi-rr-file-edit',
                  description: 'Submitted return',
                }
              : {
                  ...s,
                  title: 'Start Regular Return',
                  description: 'Individual income tax return',
                }
            : s,
        );
    }
    return ENTRY_QUICK_SERVICES;
  });

  protected readonly submittedIndividualOriginal = computed(() => {
    if (!this.accountSession.isIndividual()) {
      return null;
    }
    const activeTin = this.accountSession.activeIndividualTin();
    if (!activeTin) {
      return null;
    }
    return this.simulatedPayment.getSubmittedOriginal(
      this.shell.selectedAssessmentYear(),
      activeTin,
    );
  });

  protected readonly revisionEligibility = computed(() => {
    const orig = this.submittedIndividualOriginal();
    if (!orig) {
      return null;
    }
    return evaluateIndividualRevisionEligibility(orig, this.simulatedPayment.listAllRecords());
  });

  protected readonly hasSubmittedOriginal = computed(() => !!this.submittedIndividualOriginal());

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

  selectAccountContext(type: 'individual' | 'company'): void {
    this.contextTinError.set(null);
    if (type === 'individual') {
      const cleaned = normalizeSessionTin(this.contextIndividualTinInput);
      if (cleaned && !isValidTwelveDigitTin(cleaned)) {
        this.contextTinError.set('Enter a valid 12-digit TIN or leave blank to enter later.');
        return;
      }
      const res = this.accountSession.setSession({
        accountType: 'individual',
        taxpayerTin: cleaned || undefined,
      });
      if (!res.ok) {
        this.toast.show('Account session storage warning', 'warning', res.error);
        return;
      }
      this.contextIndividualTinInput = '';
      this.toast.show(
        'Individual account active',
        'info',
        cleaned ? `Scoped to Individual TIN ${cleaned}.` : 'Showing Individual eReturn tools only.',
      );
      return;
    }
    const res = this.accountSession.setSession({ accountType: 'company' });
    if (!res.ok) {
      this.toast.show('Account session storage warning', 'warning', res.error);
      return;
    }
    this.toast.show(
      'Company account active',
      'info',
      'Showing corporate Audited Accounts and Regular eReturn tools.',
    );
  }

  applyIndividualTinForSession(): void {
    const cleaned = normalizeSessionTin(this.contextIndividualTinInput);
    if (!isValidTwelveDigitTin(cleaned)) {
      this.contextTinError.set(this.txt('Enter a valid 12-digit Individual TIN.', 'সঠিক ১২ সংখ্যার ব্যক্তিগত টিআইএন দিন।'));
      return;
    }
    this.contextTinError.set(null);
    const res = this.accountSession.setSession({
      accountType: 'individual',
      taxpayerTin: cleaned,
    });
    if (!res.ok) {
      this.toast.show('Account session storage warning', 'warning', res.error);
      return;
    }
    this.contextIndividualTinInput = '';
    this.toast.show(this.txt('Individual TIN confirmed', 'ব্যক্তিগত টিআইএন নিশ্চিত হয়েছে'), 'success', this.txt(`Dashboard scoped to TIN ${cleaned}.`, `ড্যাশবোর্ডে শুধু টিআইএন ${cleaned}-এর তথ্য দেখানো হচ্ছে।`));
  }

  switchAccount(): void {
    void this.router.navigate(['/'], { fragment: '/sign-in' });
  }

  recoverCorruptAccountSession(): void {
    const res = this.accountSession.recoverCorruptSession();
    if (res.ok) {
      this.toast.show(
        'Corrupt session archived & reset',
        'info',
        res.backupKey
          ? `Unreadable bytes were archived under ${res.backupKey}. Select Individual or Company to continue.`
          : 'Account session reset cleanly.',
      );
    } else {
      this.toast.show('Recovery failed', 'danger', res.error ?? 'Could not reset account session.');
    }
  }

  recoverCorruptPaymentStore(): void {
    const res = this.simulatedPayment.recoverCorruptStore();
    if (res.ok) {
      this.toast.show(
        'Corrupt payment store archived & reset',
        'info',
        res.backupKey
          ? `Unreadable payment data was archived under ${res.backupKey}.`
          : 'Payment records reset cleanly.',
      );
    } else {
      this.toast.show('Recovery failed', 'danger', res.error ?? 'Could not reset payment records.');
    }
  }

  onYearChange(event: Event): void {
    const select = event.target as HTMLSelectElement | null;
    if (select?.value) {
      this.shell.setAssessmentYear(select.value);
      this.toast.show(
        `Assessment Year ${select.value}`,
        'info',
        'Dashboard updated for the selected assessment year.',
      );
    }
  }

  openRegularReturn(): void {
    if (this.accountSession.isIndividual()) {
      this.openIndividualRegularReturn();
      return;
    }
    const active = this.businessState.selectedBusiness();
    if (!active) {
      this.toast.show(
        'Select a business first',
        'warning',
        'Add or select a business in Manage Business before opening Regular eReturn.',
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
        'The selected business and assessment year could not be loaded. Please try again.',
      );
      return;
    }
    window.location.assign(buildRegularReturnPrototypeUrl(document.baseURI));
  }

  openAuditedAccounts(): void {
    if (this.accountSession.isIndividual()) {
      this.toast.show(
        'Corporate-only workspace',
        'info',
        'Switch to a Company account to access Audited Accounts.',
      );
      return;
    }
    const active = this.businessState.selectedBusiness();
    if (!active) {
      this.toast.show(
        'Select a business first',
        'warning',
        'Add or select a business in Manage Business before opening Audited Accounts.',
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

  openAuditedAccountsSelectionFlow(): void {
    if (this.accountSession.isIndividual()) {
      this.toast.show(
        'Corporate-only workspace',
        'info',
        'Switch to a Company account to access Audited Accounts.',
      );
      return;
    }
    void this.router.navigate(['/businesses'], {
      queryParams: { flow: 'audited-accounts' },
    });
  }

  openTaxRecord(): void {
    void this.router.navigate(['/tax-record']);
  }

  openManageBusinessPage(): void {
    void this.router.navigate(['/businesses']);
  }

  onServiceClick(service: EntryServiceCard): void {
    if (service.id === 'regular-return') {
      if (this.accountSession.isIndividual()) {
        this.openPrimaryJourney();
        return;
      }
      this.openRegularReturn();
      return;
    }
    void this.router.navigate([service.route]);
  }

  openPrimaryJourney(): void {
    if (this.accountSession.isCompany()) {
      this.openRegularReturn();
      return;
    }
    if (this.hasSubmittedOriginal()) {
      this.openIndividualRevisedReturn();
      return;
    }
    this.openIndividualRegularReturn();
  }

  openSecondaryJourney(): void {
    if (this.accountSession.isIndividual()) {
      this.openTaxRecord();
      return;
    }
    this.openAuditedAccountsSelectionFlow();
  }

  openIndividualRegularReturn(): void {
    if (this.hasSubmittedOriginal()) {
      this.openIndividualRevisedReturn();
      return;
    }
    this.individualAssessmentModalOpen.set(true);
  }

  onIndividualAssessmentCompleted(evt: {
    readonly contextKey: string;
    readonly landingStep: IndividualRegularLandingStep;
    readonly tin: string | null;
  }): void {
    this.individualAssessmentModalOpen.set(false);
    const activeTin = this.accountSession.activeIndividualTin();
    const cleanEvtTin = normalizeSessionTin(evt.tin ?? '');
    if (!activeTin && cleanEvtTin && isValidTwelveDigitTin(cleanEvtTin)) {
      this.accountSession.setSession({
        accountType: 'individual',
        taxpayerTin: cleanEvtTin,
      });
    }
    const effectiveTin = activeTin || (isValidTwelveDigitTin(cleanEvtTin) ? cleanEvtTin : null);
    window.location.assign(
      buildIndividualRegularLandingUrl(
        document.baseURI,
        REGULAR_RETURN_PROTOTYPE_FILE,
        this.shell.selectedAssessmentYear(),
        effectiveTin,
        evt.landingStep,
        evt.contextKey,
      ),
    );
  }

  openIndividualRevisedReturn(): void {
    const orig = this.submittedIndividualOriginal();
    const eligibility = this.revisionEligibility();
    if (!orig || !eligibility?.eligible) {
      this.toast.show(
        'Revised Return unavailable',
        'info',
        eligibility?.reasons[0] ??
          `Submit your AY ${this.shell.selectedAssessmentYear()} Individual Regular eReturn first.`,
      );
      return;
    }
    void this.router.navigate(['/revised-return'], {
      queryParams: {
        year: orig.assessmentYear,
        tin: orig.entityId,
        origKey: orig.key,
      },
    });
  }

  startNewIndividualReturn(): void {
    if (this.hasSubmittedOriginal()) {
      this.openIndividualRevisedReturn();
      return;
    }
    this.recentWork.startNewIndividualReturn(this.shell.selectedAssessmentYear());
  }

  startNewAuditedAccounts(): void {
    if (this.accountSession.isIndividual()) {
      return;
    }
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
        ? 'Removes only this individual regular draft (assessment, income declarations, rebate, expenditure, assets, payment, and review state). Other individual drafts, revised returns, and corporate workspaces are untouched.'
        : `Removes only ${draft.title}'s AY ${draft.assessmentYear} tax assessment, audited financial statements, linked notes, income computation, and auditor's report draft, and starts a blank draft. Other businesses, other assessment years, business profiles, and individual drafts are untouched.`;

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
