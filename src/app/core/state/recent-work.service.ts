import { computed, inject, Injectable, OnDestroy, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuditorReportStateService } from '../../features/auditor-report/auditor-report-state.service';
import { BalanceSheetStateService } from '../../features/balance-sheet/balance-sheet-state.service';
import { BusinessStateService } from '../../features/business/business-state.service';
import { CashFlowStateService } from '../../features/cash-flow/cash-flow-state.service';
import { ChangesInEquityStateService } from '../../features/changes-in-equity/changes-in-equity-state.service';
import { resolveAuditedAccountsDestination, isAssessmentReady } from '../../features/entry/assessment-flow.rules';
import { buildRegularReturnPrototypeUrl } from '../../features/entry/service-selection/regular-return-prototype-url.rules';
import { IncomeComputationStateService } from '../../features/income-computation/income-computation-state.service';
import { IncomeStatementStateService } from '../../features/income-statement/income-statement-state.service';
import { NotesStateService } from '../../features/notes/notes-state.service';
import {
  AtomicMutationResult,
  deleteIndividualRegularDraftScoped,
  enumerateAllRecentDrafts,
  generateUniqueIndividualDraftId,
  hasSavedCorporateWorkspaceDraft,
  INDIVIDUAL_REGULAR_STORAGE_KEY,
  RECENT_HIDDEN_STORAGE_KEY,
  RecentDraftEntry,
  RecentDraftsSnapshot,
  resetCorporateWorkspaceScoped,
  saveHiddenRecentDraftIds,
  SHELL_STORAGE_KEY,
  STORAGE_PREFIX,
} from './recent-drafts.rules';
import { AccountSessionService } from './account-session.service';
import { ShellStateService } from './shell-state.service';
import { ToastService } from './toast.service';
import { LanguageService } from './language.service';
import { presentDraftStorageMessage, presentIndividualDraft } from './individual-draft-presentation.rules';

@Injectable({ providedIn: 'root' })
export class RecentWorkService implements OnDestroy {
  private readonly router = inject(Router);
  private readonly accountSession = inject(AccountSessionService);
  private readonly shell = inject(ShellStateService);
  private readonly businessState = inject(BusinessStateService);
  private readonly balanceSheet = inject(BalanceSheetStateService);
  private readonly incomeStatement = inject(IncomeStatementStateService);
  private readonly cashFlow = inject(CashFlowStateService);
  private readonly changesInEquity = inject(ChangesInEquityStateService);
  private readonly notes = inject(NotesStateService);
  private readonly auditorReport = inject(AuditorReportStateService);
  private readonly incomeComputation = inject(IncomeComputationStateService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(LanguageService);

  private draftTxt(en: string, bn: string): string {
    return this.accountSession.isIndividual() && this.i18n.isBangla() ? bn : en;
  }

  private draftStorageText(message: string): string {
    return presentDraftStorageMessage(message, this.accountSession.isIndividual() && this.i18n.isBangla());
  }

  private readonly refreshTick = signal<number>(0);

  private readonly storageListener = (event: StorageEvent): void => {
    const key = event.key;
    if (
      key === null ||
      key === SHELL_STORAGE_KEY ||
      key === INDIVIDUAL_REGULAR_STORAGE_KEY ||
      key === RECENT_HIDDEN_STORAGE_KEY ||
      key.startsWith(STORAGE_PREFIX)
    ) {
      this.shell.syncFromStorage();
      this.clearAllCorporateMemoryCaches();
      this.refresh();
    }
  };

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', this.storageListener);
    }
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', this.storageListener);
    }
  }

  private getStorage(): Storage | null {
    try {
      return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
    } catch {
      return null;
    }
  }

  readonly snapshot = computed<RecentDraftsSnapshot>(() => {
    this.refreshTick();
    // Subscribe to reactive business & shell signals so dashboard updates immediately on edits
    const businesses = this.businessState.businesses();
    this.shell.assessmentDrafts();
    this.shell.journeyPositionByWorkspace();
    this.shell.lastAuditedTabByBusiness();
    this.shell.clearedWorkspaces();
    this.shell.lastDraftSavedAt();

    return enumerateAllRecentDrafts(
      this.getStorage(),
      businesses.map((b) => ({
        id: b.id,
        name: b.name,
        hasSuppliedFinancialDataset: b.hasSuppliedFinancialDataset,
      })),
    );
  });

  readonly allDrafts = computed<readonly RecentDraftEntry[]>(() => this.snapshot().drafts);
  readonly storageError = computed<string | null>(() => this.snapshot().error);
  readonly hiddenIds = computed<readonly string[]>(() => this.snapshot().hiddenIds);

  /**
   * Drafts visible for the active account context:
   * - Individual account: only Individual Regular drafts (matching active 12-digit TIN if set, plus unassigned drafts).
   * - Company account: only Corporate Audited Accounts drafts.
   * - Unknown / legacy session: all drafts so legacy data stays accessible until account type is chosen.
   */
  readonly scopedDrafts = computed<readonly RecentDraftEntry[]>(() => {
    const accountType = this.accountSession.accountType();
    const activeTin = this.accountSession.activeIndividualTin();
    return this.allDrafts().filter((draft) => {
      if (accountType === 'individual') {
        if (draft.journey !== 'individual-regular') {
          return false;
        }
        if (activeTin && draft.taxpayerTin && draft.taxpayerTin !== activeTin) {
          return false;
        }
        return true;
      }
      if (accountType === 'company') {
        return draft.journey === 'corporate-audited';
      }
      return true;
    });
  });

  readonly otherTaxpayerIndividualDraftCount = computed<number>(() => {
    if (this.accountSession.accountType() !== 'individual') {
      return 0;
    }
    const activeTin = this.accountSession.activeIndividualTin();
    if (!activeTin) {
      return 0;
    }
    return this.allDrafts().filter(
      (draft) => draft.journey === 'individual-regular' && Boolean(draft.taxpayerTin) && draft.taxpayerTin !== activeTin,
    ).length;
  });

  readonly visibleDrafts = computed<readonly RecentDraftEntry[]>(() => {
    const hidden = new Set(this.hiddenIds());
    return this.scopedDrafts().filter((draft) => !hidden.has(draft.id));
  });

  readonly hiddenDraftCount = computed<number>(() => {
    const hidden = new Set(this.hiddenIds());
    return this.scopedDrafts().filter((draft) => hidden.has(draft.id)).length;
  });

  refresh(): void {
    this.refreshTick.update((v) => v + 1);
  }

  hasSavedCorporateDraft(businessId: string, assessmentYear: string): boolean {
    return hasSavedCorporateWorkspaceDraft(this.getStorage(), businessId, assessmentYear);
  }

  private evictCorporateWorkspaceSlices(businessId: string, assessmentYear: string): void {
    this.balanceSheet.evictWorkspace(businessId, assessmentYear);
    this.incomeStatement.evictWorkspace(businessId, assessmentYear);
    this.cashFlow.evictWorkspace(businessId, assessmentYear);
    this.changesInEquity.evictWorkspace(businessId, assessmentYear);
    this.notes.evictWorkspace(businessId, assessmentYear);
    this.auditorReport.evictWorkspace(businessId, assessmentYear);
    this.incomeComputation.evictWorkspace(businessId, assessmentYear);
  }

  private clearAllCorporateMemoryCaches(): void {
    this.balanceSheet.clearMemoryCache();
    this.incomeStatement.clearMemoryCache();
    this.cashFlow.clearMemoryCache();
    this.changesInEquity.clearMemoryCache();
    this.notes.clearMemoryCache();
    this.auditorReport.clearMemoryCache();
    this.incomeComputation.clearMemoryCache();
  }

  /**
   * Builds the URL for opening an individual regular return draft (or a genuinely new draft).
   */
  buildIndividualDraftUrl(
    assessmentYear: string,
    draftId?: string | null,
    isNew = false,
  ): string {
    const url = new URL(buildRegularReturnPrototypeUrl(document.baseURI));
    url.searchParams.set('context', 'individual');
    url.searchParams.set('year', assessmentYear);
    const activeTin = this.accountSession.activeIndividualTin();
    if (activeTin) {
      url.searchParams.set('tin', activeTin);
    }
    if (draftId) {
      url.searchParams.set('draft', draftId);
    }
    if (isNew) {
      url.searchParams.set('new', '1');
    }
    url.hash = '/regular';
    return url.toString();
  }

  /**
   * Starts a genuinely new Individual Regular Return draft without overwriting any retained draft.
   */
  startNewIndividualReturn(assessmentYear = this.shell.selectedAssessmentYear()): void {
    const existingKeys = new Set(
      this.allDrafts()
        .filter((d) => d.journey === 'individual-regular')
        .map((d) => d.contextKey),
    );
    const newDraftId = generateUniqueIndividualDraftId(existingKeys, assessmentYear);
    window.location.assign(this.buildIndividualDraftUrl(assessmentYear, newDraftId, true));
  }

  resumeDraft(draft: RecentDraftEntry): void {
    if (draft.journey === 'individual-regular') {
      window.location.assign(
        this.buildIndividualDraftUrl(draft.assessmentYear, draft.draftId ?? null, false),
      );
      return;
    }

    if (draft.businessId) {
      this.businessState.selectBusiness(draft.businessId);
      this.shell.setAssessmentYear(draft.assessmentYear);
      const assessmentDraft = this.shell.getAssessmentDraft(draft.businessId, draft.assessmentYear);
      const destination = resolveAuditedAccountsDestination(
        isAssessmentReady(assessmentDraft),
        this.shell.getJourneyPosition(draft.businessId, draft.assessmentYear),
      );
      void this.router.navigate([destination.path], {
        queryParams: destination.queryParams,
      });
    }
  }

  /**
   * Deletes ONLY the selected individual regular draft (and optionally starts a genuinely new clean draft).
   */
  deleteIndividualDraft(draft: RecentDraftEntry, startNew: boolean): AtomicMutationResult {
    const res = deleteIndividualRegularDraftScoped(this.getStorage(), draft.contextKey);
    this.refresh();
    if (!res.ok) {
      this.toast.show(
        this.draftTxt('Could not delete draft', 'খসড়া মোছা যায়নি'),
        'danger',
        this.draftStorageText(res.error ?? 'Draft could not be updated. Previous draft state was preserved.'),
      );
      return res;
    }

    this.toast.show(
      startNew ? this.draftTxt('Draft cleared — starting new return', 'খসড়া মুছে নতুন রিটার্ন শুরু হচ্ছে') : this.draftTxt('Individual draft deleted', 'ব্যক্তিগত খসড়া মোছা হয়েছে'),
      'success',
      this.draftTxt(`Removed ${draft.title} (AY ${draft.assessmentYear}).`, `${presentIndividualDraft(draft, true).title} (করবর্ষ ${draft.assessmentYear})-এর খসড়া মোছা হয়েছে।`),
    );

    if (startNew) {
      this.startNewIndividualReturn(draft.assessmentYear);
    }
    return res;
  }

  /**
   * Deletes/resets ONLY the selected corporate audited-accounts workspace (`businessId::assessmentYear`),
   * marks it cleared so supplied sample datasets NEVER resurrect, evicts all 7 slice caches,
   * and optionally navigates to Step 1 of a fresh Tax Assessment.
   */
  deleteCorporateDraft(
    businessId: string,
    assessmentYear: string,
    businessName: string,
    startNew: boolean,
  ): AtomicMutationResult {
    const res = resetCorporateWorkspaceScoped(this.getStorage(), businessId, assessmentYear);
    if (!res.ok) {
      this.toast.show(
        'Could not reset workspace',
        'danger',
        res.error ?? 'Workspace could not be updated. Previous draft state was preserved.',
      );
      return res;
    }

    this.shell.syncFromStorage();
    this.evictCorporateWorkspaceSlices(businessId, assessmentYear);
    this.refresh();

    this.toast.show(
      startNew ? 'Workspace cleared — starting new assessment' : 'Audited accounts draft deleted',
      'success',
      `Cleared ${businessName} (AY ${assessmentYear}) without affecting other businesses or years.`,
    );

    if (startNew) {
      this.businessState.selectBusiness(businessId);
      this.shell.setAssessmentYear(assessmentYear);
      void this.router.navigate(['/regular-return'], {
        queryParams: { start: 'assessment' },
      });
    }
    return res;
  }

  /**
   * Starts a genuinely clean Audited Accounts journey for a workspace that has NO retained draft.
   * Marks `clearedWorkspaces[sliceKey] = true` so sample company datasets are NOT silently preloaded.
   * Callers must check `hasSavedCorporateDraft` first and ask user choice if a retained draft exists!
   */
  startCleanCorporateWorkspace(
    businessId: string,
    assessmentYear: string,
    businessName: string,
  ): AtomicMutationResult {
    return this.deleteCorporateDraft(businessId, assessmentYear, businessName, true);
  }

  /**
   * Hides currently visible recent shortcuts ONLY without deleting any underlying draft data.
   */
  clearRecentListOnly(): AtomicMutationResult {
    const idsToHide = Array.from(
      new Set([...this.hiddenIds(), ...this.visibleDrafts().map((d) => d.id)]),
    );
    const res = saveHiddenRecentDraftIds(this.getStorage(), idsToHide);
    this.refresh();
    if (res.ok) {
      this.toast.show(
        this.draftTxt('Recent list cleared', 'সাম্প্রতিক তালিকা পরিষ্কার হয়েছে'),
        'info',
        this.draftTxt('Cleared recent shortcuts only. Your saved drafts remain stored and can be shown again anytime.', 'শুধু সাম্প্রতিক তালিকা লুকানো হয়েছে। সংরক্ষিত খসড়া আবার দেখা যাবে।'),
      );
    } else {
      this.toast.show(
        this.draftTxt('Could not clear recent list', 'সাম্প্রতিক তালিকা পরিষ্কার করা যায়নি'),
        'warning',
        this.draftStorageText(res.error ?? 'Recent list could not be updated.'),
      );
    }
    return res;
  }

  /**
   * Restores all hidden recent shortcuts so retained drafts can be reopened directly.
   */
  restoreRecentList(): AtomicMutationResult {
    const res = saveHiddenRecentDraftIds(this.getStorage(), []);
    this.refresh();
    if (res.ok) {
      this.toast.show(
        this.draftTxt('Saved drafts restored to recent list', 'সংরক্ষিত খসড়া সাম্প্রতিক তালিকায় ফিরেছে'),
        'info',
        this.draftTxt('All saved drafts are visible again.', 'সব সংরক্ষিত খসড়া আবার দেখা যাচ্ছে।'),
      );
    } else {
      this.toast.show(
        this.draftTxt('Could not restore recent list', 'সাম্প্রতিক তালিকা ফেরানো যায়নি'),
        'warning',
        this.draftStorageText(res.error ?? 'Recent list could not be updated.'),
      );
    }
    return res;
  }
}
