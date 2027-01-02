import { CommonModule } from '@angular/common';
import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { WorkspaceTabItem } from '../../core/models/ui.models';
import { AccountSessionService } from '../../core/state/account-session.service';
import { LanguageService } from '../../core/state/language.service';
import { evaluateRevisionRouteAccess } from '../../core/state/revision-access.rules';
import {
  computeRevisionAdditionalPayable,
  readSimulatedPaymentStore,
  SimulatedPaymentMethod,
  SimulatedPaymentOutcome,
  SimulatedSettlementRecord,
} from '../../core/state/simulated-payment.rules';
import { SimulatedPaymentService } from '../../core/state/simulated-payment.service';
import { ToastService } from '../../core/state/toast.service';
import { AppButtonComponent } from '../../shared/components/app-button/app-button.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { DetailDrawerComponent } from '../../shared/components/detail-drawer/detail-drawer.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { LanguageToggleComponent } from '../../shared/components/language-toggle/language-toggle.component';
import { maskTin } from '../../shared/components/main-nav/main-nav.rules';
import { SimulatedPaymentDialogComponent } from '../../shared/components/simulated-payment-dialog/simulated-payment-dialog.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { TabNavComponent } from '../../shared/components/tab-nav/tab-nav.component';
import { ToastContainerComponent } from '../../shared/components/toast-container/toast-container.component';
import { ValidationMessageComponent } from '../../shared/components/validation-message/validation-message.component';
import { WorkspaceCloseDialogComponent } from '../../shared/components/workspace-close-dialog/workspace-close-dialog.component';
import { WorkspaceFooterComponent } from '../../shared/components/workspace-footer/workspace-footer.component';
import { WorkspaceHeaderComponent } from '../../shared/components/workspace-header/workspace-header.component';
import { BdCurrencyPipe } from '../../shared/pipes/bd-currency.pipe';
import { buildRegularReturnPrototypeUrl } from '../entry/service-selection/regular-return-prototype-url.rules';
import {
  applyAuthoritativeSummaryToLinkedDraft,
  computeRevisionDiff,
  createLinkedRevisionDraftFromSubmittedOriginal,
  createZeroIndividualHeads,
  createZeroIndividualSupplementaryHeads,
  deleteIndividualRevisionDraft,
  evaluateIndividualRevisionEligibility,
  extractIndividualSummaryFromRegularContext,
  extractRev10TaxPaymentSummary,
  hasLinkedRevisionCopySummaryChanged,
  INDIVIDUAL_INCOME_HEAD_DEFS,
  INDIVIDUAL_SUPPLEMENTARY_HEAD_DEFS,
  IndividualIncomeHeadKey,
  IndividualRevisionDraft,
  IndividualSupplementaryHeadKey,
  isLinkedFullRevisionDraft,
  isLossCapableHead,
  loadIndividualRevisionDrafts,
  normalizeSupplementaryHeads,
  OriginalIndividualReturnRecord,
  readLinkedRevisionCopyContext,
  refreshLinkedRevisionFromCopy,
  Rev10TaxPaymentSummary,
  sanitizeAmount,
  saveIndividualRevisionDraft,
  sumIndividualHeads,
  sumSupplementaryHeads,
  LinkedRevisionReadinessResult,
  validateIndividualOriginalRecord,
  validateIndividualRevisionDraft,
  validateLinkedRevisionCopyReadiness,
} from './individual-revised-return.rules';
import {
  buildAllIndividualSimulatedDocuments,
  buildSimulatedDocumentSourceFromSettlement,
  SimulatedDocumentKind,
  triggerSimulatedDocumentDownload,
} from './individual-simulated-documents.rules';
import {
  computeIndividualAssessmentYearTax,
  IndividualTaxComputationResult,
} from './individual-tax-computation.rules';

type RevisionViewStep = 'select' | 'edit' | 'review' | 'confirmed';

@Component({
  selector: 'er-individual-revised-return',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppButtonComponent,
    BdCurrencyPipe,
    ConfirmDialogComponent,
    DetailDrawerComponent,
    EmptyStateComponent,
    LanguageToggleComponent,
    SimulatedPaymentDialogComponent,
    StatusBadgeComponent,
    TabNavComponent,
    ToastContainerComponent,
    ValidationMessageComponent,
    WorkspaceCloseDialogComponent,
    WorkspaceFooterComponent,
    WorkspaceHeaderComponent,
  ],
  templateUrl: './individual-revised-return.component.html',
  styleUrl: './individual-revised-return.component.scss',
})
export class IndividualRevisedReturnComponent implements OnDestroy {
  private readonly router = inject(Router);
  protected readonly accountSession = inject(AccountSessionService);
  protected readonly i18n = inject(LanguageService);
  protected readonly simulatedPayment = inject(SimulatedPaymentService);
  private readonly toast = inject(ToastService);

  protected readonly assessmentYears = ['2026-2027', '2025-2026', '2024-2025'];
  protected readonly headDefs = INDIVIDUAL_INCOME_HEAD_DEFS;
  protected readonly supplementaryDefs = INDIVIDUAL_SUPPLEMENTARY_HEAD_DEFS;
  protected readonly isLossCapableHead = isLossCapableHead;
  protected readonly isLinkedFullRevisionDraft = isLinkedFullRevisionDraft;
  protected readonly maskTin = maskTin;

  protected readonly step = signal<RevisionViewStep>('select');
  protected readonly savedDrafts = signal<Readonly<Record<string, IndividualRevisionDraft>>>(
    this.readSavedDrafts(),
  );

  protected readonly activeDraft = signal<IndividualRevisionDraft | null>(null);
  protected readonly dirty = signal<boolean>(false);
  protected readonly errors = signal<Readonly<Record<string, string>>>({});
  protected readonly discardDialogOpen = signal<boolean>(false);
  protected readonly closeDialogOpen = signal<boolean>(false);
  private discardTarget: 'select' | 'home' = 'select';
  protected readonly deleteTargetKey = signal<string | null>(null);

  // Shared simulated payment state for revised additional payable (derived ONLY — no manual override)
  protected readonly paymentDialogOpen = signal<boolean>(false);
  protected readonly paymentError = signal<string>('');
  protected readonly paymentBusy = signal<boolean>(false);
  protected readonly hydratedFromImmutableSnapshot = signal<boolean>(false);
  protected readonly selectedSubmittedOriginalKey = signal<string | null>(null);
  private readonly copyRefreshTick = signal<number>(0);

  // Unified reusable detail drawers
  protected readonly manageDrawerOpen = signal<boolean>(false);
  protected readonly activeHeadDrawerKey = signal<IndividualIncomeHeadKey | null>(null);

  /**
   * Lists all locally submitted Individual Regular originals strictly for the active Individual session TIN + AY
   * so same-taxpayer multiple originals can be chosen explicitly by exact key/ref without cross-taxpayer leakage.
   */
  protected readonly submittedOriginalsForActiveAccount = computed<readonly SimulatedSettlementRecord[]>(() => {
    this.formVersion();
    const activeTin = this.accountSession.activeIndividualTin();
    if (!activeTin || activeTin.length !== 12) {
      return [];
    }
    return this.simulatedPayment.listSubmittedOriginals(this.origAssessmentYear, activeTin);
  });

  protected readonly selectedSubmittedOriginalRecord = computed<SimulatedSettlementRecord | null>(() => {
    const key = this.selectedSubmittedOriginalKey();
    const activeTin = this.accountSession.activeIndividualTin();
    if (!key || !activeTin) {
      return null;
    }
    const rec = this.simulatedPayment.getSubmittedOriginalByKey(key);
    if (!rec || rec.entityId.replace(/\D/g, '') !== activeTin) {
      return null;
    }
    return rec;
  });

  /**
   * Finding 3: Bind settlement strictly by exact `originalSettlementKey`, or exact
   * `(assessmentYear, taxpayerTin, originalReturnId, originalSubmissionRef)` — never arbitrary newest-for-year.
   */
  protected readonly originalSettlementRecord = computed<SimulatedSettlementRecord | null>(() => {
    const draft = this.activeDraft();
    if (!draft) return null;
    if (draft.originalSettlementKey) {
      return this.simulatedPayment.getSubmittedOriginalByKey(draft.originalSettlementKey);
    }
    return this.simulatedPayment.getSubmittedOriginal(
      draft.assessmentYear,
      draft.original.taxpayerTin,
      draft.originalReturnId,
      draft.originalSubmissionRef || draft.original.originalReturnRef,
    );
  });

  protected readonly activeRevisionSettlement = computed<SimulatedSettlementRecord | null>(() => {
    const draft = this.activeDraft();
    if (!draft) return null;
    return this.simulatedPayment.getRecord(
      'individual-revised',
      draft.original.taxpayerTin,
      draft.assessmentYear,
      draft.key,
    );
  });

  /**
   * Finding 4: Derive revised net payable directly from the amended `rvr-*` full return copy.
   * Explicitly marks summary-only drafts, missing copies, blank tax liability, or selected
   * unverified vehicle non-cash benefits as unknown so zero-due / submission is never faked.
   */
  protected readonly derivedRevisionPaymentSummary = computed<{
    readonly kind: 'derived' | 'unknown' | 'summary-only' | 'missing-copy';
    readonly summary: Rev10TaxPaymentSummary | null;
    readonly netPayable: number | null;
    readonly reason: string | null;
  }>(() => {
    this.copyRefreshTick();
    const draft = this.activeDraft();
    if (!draft) {
      return { kind: 'summary-only', summary: null, netPayable: null, reason: null };
    }
    if (!isLinkedFullRevisionDraft(draft) || !draft.revisionContextKey) {
      return {
        kind: 'summary-only',
        summary: null,
        netPayable: null,
        reason:
          'Summary-only revision drafts do not include a full Tax & Payment schedule. Revised tax liability is unknown and cannot be settled or certified as zero-due.',
      };
    }
    const copyCtx =
      typeof window !== 'undefined'
        ? readLinkedRevisionCopyContext(window.localStorage, draft.revisionContextKey)
        : null;
    if (!copyCtx) {
      return {
        kind: 'missing-copy',
        summary: null,
        netPayable: null,
        reason: 'The linked full revision copy is unavailable. Revised tax liability is unknown.',
      };
    }
    const summary = extractRev10TaxPaymentSummary(draft.revisionContextKey, copyCtx);
    if (summary.hasUnknownTaxLiability || summary.netPayable === null) {
      return {
        kind: 'unknown',
        summary,
        netPayable: null,
        reason: summary.unknownReason ?? 'Revised tax liability is unknown in the amended return copy.',
      };
    }
    return {
      kind: 'derived',
      summary,
      netPayable: summary.netPayable,
      reason: null,
    };
  });

  protected readonly linkedCopyReadiness = computed<LinkedRevisionReadinessResult>(() => {
    this.copyRefreshTick();
    const draft = this.activeDraft();
    if (!draft || !isLinkedFullRevisionDraft(draft) || !draft.revisionContextKey) {
      return { valid: true, issues: [] };
    }
    const copyCtx =
      typeof window !== 'undefined'
        ? readLinkedRevisionCopyContext(window.localStorage, draft.revisionContextKey)
        : null;
    return validateLinkedRevisionCopyReadiness(copyCtx);
  });

  protected readonly originalTaxComputation = computed<IndividualTaxComputationResult | null>(() => {
    const draft = this.activeDraft();
    const snap =
      draft?.original.sourceSnapshot ??
      this.originalSettlementRecord()?.immutableOriginalSnapshot ??
      null;
    if (!snap || typeof snap !== 'object' || Array.isArray(snap)) {
      return null;
    }
    return computeIndividualAssessmentYearTax(snap);
  });

  protected readonly additionalPayableComparison = computed(() => {
    const derived = this.derivedRevisionPaymentSummary();
    if (derived.kind !== 'derived' || derived.netPayable === null) {
      return null;
    }
    const settled = this.originalSettlementRecord()?.settledAmount ?? 0;
    return computeRevisionAdditionalPayable(settled, derived.netPayable);
  });

  protected readonly revisionEligibility = computed(() => {
    this.formVersion();
    this.copyRefreshTick();
    const targetOrig =
      this.step() === 'select'
        ? this.selectedSubmittedOriginalRecord()
        : this.originalSettlementRecord();
    let allRecords: SimulatedSettlementRecord[] = [];
    if (typeof window !== 'undefined') {
      const store = readSimulatedPaymentStore(window.localStorage);
      if (store.ok) {
        allRecords = Object.values(store.store.records);
      }
    }
    const derived = this.derivedRevisionPaymentSummary();
    const origSnap = targetOrig?.immutableOriginalSnapshot;
    const origPaySummary =
      origSnap && typeof origSnap === 'object' && !Array.isArray(origSnap)
        ? extractRev10TaxPaymentSummary(
            `individual|${targetOrig?.assessmentYear ?? this.origAssessmentYear}|${targetOrig?.returnId ?? 'orig'}`,
            origSnap as Record<string, unknown>,
          )
        : null;
    return evaluateIndividualRevisionEligibility(targetOrig, allRecords, {
      isAuditSelected: this.isAuditSelectedSim || Boolean(this.activeDraft()?.isAuditSelected),
      revisedTotalPayable: this.step() === 'select' ? null : (derived.summary?.totalPayable ?? null),
      originalTotalPayable: this.step() === 'select' ? null : (origPaySummary?.totalPayable ?? null),
    });
  });

  protected readonly confirmedSimulatedDocs = computed(() => {
    const draft = this.activeDraft();
    if (!draft) return [];
    const revSet = this.activeRevisionSettlement();
    const derived = this.derivedRevisionPaymentSummary();
    const baseRecord: SimulatedSettlementRecord = revSet ?? {
      key: draft.key,
      context: 'individual-revised',
      entityId: draft.original.taxpayerTin,
      entityName: draft.original.taxpayerName,
      assessmentYear: draft.assessmentYear,
      returnId: draft.key,
      currency: 'BDT',
      amountDue: derived.netPayable ?? 0,
      settledAmount: 0,
      method: 'Internet Banking',
      transactionId: null,
      paymentOutcome: 'none',
      paymentAtIso: null,
      settledAmountFingerprint: null,
      submissionStatus: 'submitted',
      submissionRef: `LOCAL-REV-${draft.original.originalReturnRef}`,
      submittedAtIso: draft.savedAtIso,
      attempts: [],
      updatedAtIso: draft.savedAtIso,
    };
    const totalIncome = sumIndividualHeads(draft.amendedHeads) + sumSupplementaryHeads(draft.amendedSupplementaryHeads);
    return buildAllIndividualSimulatedDocuments(
      buildSimulatedDocumentSourceFromSettlement(baseRecord, {
        totalIncome,
        taxableIncome: totalIncome,
        exemptIncome: draft.amendedExemptIncome ?? 0,
        totalPayable: derived.summary?.totalPayable ?? baseRecord.amountDue,
        totalCredits: derived.summary?.totalCredits ?? baseRecord.settledAmount,
        isRevision: true,
        originalRef: draft.originalSubmissionRef || draft.original.originalReturnRef,
        revisionReason: draft.reason,
      }),
    );
  });

  protected downloadConfirmedSimulatedDoc(kind: SimulatedDocumentKind): void {
    const doc = this.confirmedSimulatedDocs().find((d) => d.kind === kind);
    if (!doc) return;
    triggerSimulatedDocumentDownload(doc);
    this.toast.show(
      this.txt(`Downloaded ${doc.labelEn}`, `${doc.labelBn} ডাউনলোড হয়েছে`),
      'success',
    );
  }

  protected readonly deleteTargetDraft = computed<IndividualRevisionDraft | null>(() => {
    const key = this.deleteTargetKey();
    return key ? (this.savedDrafts()[key] ?? null) : null;
  });

  protected readonly deleteConfirmMessage = computed<string>(() => {
    const target = this.deleteTargetDraft();
    if (!target) {
      return this.txt(
        'This removes only this individual revision draft. Original records and corporate drafts are never affected.',
        'এটি শুধুমাত্র এই ব্যক্তিগত সংশোধনী খসড়াটি মুছে ফেলবে।',
      );
    }
    return this.txt(
      `Individual Revised Return · ${target.original.taxpayerName} (TIN ${maskTin(target.original.taxpayerTin)}) · AY ${target.assessmentYear} · Ref ${target.original.originalReturnRef}. Removes only this revision draft. Original records, other revision drafts, and corporate data remain untouched.`,
      `ব্যক্তিগত সংশোধিত রিটার্ন · ${target.original.taxpayerName} (টিআইএন ${maskTin(target.original.taxpayerTin)}) · করবর্ষ ${target.assessmentYear} · রেফারেন্স ${target.original.originalReturnRef}। এটি শুধুমাত্র এই সংশোধনী খসড়াটি মুছে ফেলবে।`,
    );
  });

  // Original submitted individual return identification form fields (never auto-seeded with fake company data)
  protected origAssessmentYear = '2026-2027';
  protected origTaxpayerName = '';
  protected origTaxpayerTin = '';
  protected origReturnRef = '';
  protected origFiledDate = '';
  protected origSource: 'user-entered' | 'individual-local-draft' = 'user-entered';
  protected origSourceContextKey: string | null = null;
  protected origHeads: Record<IndividualIncomeHeadKey, string> = this.zeroHeadInputs();
  protected origSupplementaryHeads: Record<IndividualSupplementaryHeadKey, string> =
    this.zeroSupplementaryInputs();
  protected origExemptIncome = '0';
  protected origForeignTaxPaid = '0';
  protected origTds = '0';
  protected origRebate = '0';
  protected origExpenditure = '0';
  protected origNetAssets = '0';

  private readonly storageListener = (): void => {
    this.savedDrafts.set(this.readSavedDrafts());
    this.syncActiveLinkedDraftIfNeeded();
    this.copyRefreshTick.update((v) => v + 1);
    this.syncStaleRevisionSettlementIfNeeded();
  };

  constructor() {
    this.resumeFromQueryParam();
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', this.storageListener);
    }
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', this.storageListener);
    }
  }

  // Editable amended values (kept strictly separate from original snapshot)
  protected amendedReason = '';
  protected supportingDocsAttached = false;
  protected isAuditSelectedSim = false;
  protected amendedHeads: Record<IndividualIncomeHeadKey, string> = this.zeroHeadInputs();
  protected amendedSupplementaryHeads: Record<IndividualSupplementaryHeadKey, string> =
    this.zeroSupplementaryInputs();
  protected amendedExemptIncome = '0';
  protected amendedForeignTaxPaid = '0';
  protected amendedTds = '0';
  protected amendedRebate = '0';
  protected amendedExpenditure = '0';
  protected amendedNetAssets = '0';

  protected readonly savedDraftList = computed(() => {
    const activeTin = this.accountSession.activeIndividualTin();
    return Object.values(this.savedDrafts())
      .filter((d) => !activeTin || d.original.taxpayerTin.replace(/\D/g, '') === activeTin)
      .sort((a, b) => b.savedAtIso.localeCompare(a.savedAtIso));
  });

  // Explicit signal tick so computed diff & header meta update immediately on [(ngModel)] edits
  private readonly formVersion = signal<number>(0);

  protected readonly activeTabId = computed<string>(() => {
    const s = this.step();
    return s === 'confirmed' ? 'review' : s;
  });

  protected readonly navTabs = computed<readonly WorkspaceTabItem[]>(() => {
    const hasDraft = Boolean(this.activeDraft());
    const disabledReason = this.txt(
      'Identify an original return first',
      'প্রথমে মূল রিটার্ন শনাক্ত করুন',
    );
    return [
      {
        id: 'select',
        label: this.txt('Original Return', 'মূল রিটার্ন'),
      },
      {
        id: 'edit',
        label: this.txt('Revise Details', 'তথ্য সংশোধন'),
        disabled: !hasDraft,
        disabledReason,
      },
      {
        id: 'review',
        label: this.txt('Before / After Review', 'পর্যালোচনা'),
        disabled: !hasDraft,
        disabledReason,
      },
    ];
  });

  protected readonly progressPercent = computed<number>(() => {
    switch (this.step()) {
      case 'select':
        return 33;
      case 'edit':
        return 67;
      case 'review':
      case 'confirmed':
        return 100;
    }
  });

  protected readonly headerTitle = computed<string>(() => {
    this.formVersion();
    const draft = this.activeDraft();
    if (draft) {
      return draft.original.taxpayerName;
    }
    const typedName = this.origTaxpayerName.trim();
    return typedName || this.txt('Individual Revised Return', 'ব্যক্তিগত সংশোধিত রিটার্ন');
  });

  protected readonly headerAssessmentYear = computed<string>(() => {
    this.formVersion();
    return this.activeDraft()?.assessmentYear ?? this.origAssessmentYear;
  });

  protected readonly activeHeadDrawerIndex = computed<number>(() => {
    const key = this.activeHeadDrawerKey();
    return key ? this.headDefs.findIndex((d) => d.key === key) : -1;
  });

  protected readonly activeHeadDrawerDef = computed(() => {
    const idx = this.activeHeadDrawerIndex();
    return idx >= 0 ? this.headDefs[idx] : null;
  });

  protected readonly activeHeadDrawerDelta = computed<number>(() => {
    this.formVersion();
    const key = this.activeHeadDrawerKey();
    const draft = this.activeDraft();
    if (!key || !draft) {
      return 0;
    }
    const before = draft.original.heads[key] ?? 0;
    const after = sanitizeAmount(this.amendedHeads[key]);
    return after - before;
  });

  protected readonly draftPreview = computed<IndividualRevisionDraft | null>(() => {
    const base = this.activeDraft();
    if (!base) {
      return null;
    }
    const parsedHeads: Record<IndividualIncomeHeadKey, number> = { ...createZeroIndividualHeads() };
    for (const def of this.headDefs) {
      parsedHeads[def.key] = sanitizeAmount(this.amendedHeads[def.key]);
    }
    return {
      ...base,
      reason: this.amendedReason,
      amendedHeads: parsedHeads,
      amendedSupplementaryHeads: this.parseSupplementaryInputs(this.amendedSupplementaryHeads),
      amendedExemptIncome: sanitizeAmount(this.amendedExemptIncome),
      amendedForeignTaxPaid: sanitizeAmount(this.amendedForeignTaxPaid),
      amendedSourceTaxTds: sanitizeAmount(this.amendedTds),
      amendedInvestmentRebateBase: sanitizeAmount(this.amendedRebate),
      amendedExpenditureTotal: sanitizeAmount(this.amendedExpenditure),
      amendedNetAssetsTotal: sanitizeAmount(this.amendedNetAssets),
    };
  });

  protected readonly diffSummary = computed(() => {
    this.formVersion();
    const current = this.buildDraftFromForm();
    return current ? computeRevisionDiff(current) : null;
  });

  protected readonly totalOriginalFromForm = computed(() => {
    this.formVersion();
    const heads = this.parseHeadInputs(this.origHeads);
    const sup = this.parseSupplementaryInputs(this.origSupplementaryHeads);
    return sumIndividualHeads(heads) + sumSupplementaryHeads(sup);
  });

  protected readonly totalOriginalExemptFromForm = computed(() => {
    this.formVersion();
    const val = sanitizeAmount(this.origExemptIncome);
    return Number.isFinite(val) ? val : 0;
  });

  protected get lang(): 'en' | 'bn' {
    return this.i18n.lang();
  }

  protected txt(en: string, bn: string): string {
    return this.lang === 'bn' ? bn : en;
  }

  protected headLabel(key: IndividualIncomeHeadKey): string {
    const def = this.headDefs.find((d) => d.key === key);
    if (!def) {
      return key;
    }
    return this.lang === 'bn' ? def.labelBn : def.labelEn;
  }

  protected supplementaryLabel(key: IndividualSupplementaryHeadKey): string {
    const def = this.supplementaryDefs.find((d) => d.key === key);
    if (!def) {
      return key;
    }
    return this.lang === 'bn' ? def.labelBn : def.labelEn;
  }

  protected diffDeltaFor(rowId: string): number {
    const row = this.diffSummary()?.rows.find((r) => r.id === rowId);
    return row?.delta ?? 0;
  }

  protected toggleLanguage(): void {
    this.i18n.toggle();
  }

  protected selectNavTab(tabId: string): void {
    if (tabId === 'select') {
      if (this.step() === 'edit') {
        this.cancelEdit();
      } else {
        this.activeHeadDrawerKey.set(null);
        this.step.set('select');
      }
      return;
    }
    if (!this.activeDraft()) {
      return;
    }
    if (tabId === 'edit') {
      this.activeHeadDrawerKey.set(null);
      this.step.set('edit');
      return;
    }
    if (tabId === 'review') {
      this.activeHeadDrawerKey.set(null);
      if (this.step() === 'edit') {
        this.goToReview();
      } else if (this.activeDraft()?.status === 'review-confirmed') {
        this.step.set('confirmed');
      } else {
        this.step.set('review');
      }
    }
  }

  protected openHeadDrawer(key: IndividualIncomeHeadKey): void {
    if (this.step() !== 'edit' || !this.activeDraft()) {
      return;
    }
    this.manageDrawerOpen.set(false);
    this.activeHeadDrawerKey.set(key);
  }

  protected stepHeadDrawer(delta: number): void {
    const idx = this.activeHeadDrawerIndex();
    if (idx < 0) {
      return;
    }
    const nextIdx = idx + delta;
    if (nextIdx >= 0 && nextIdx < this.headDefs.length) {
      this.activeHeadDrawerKey.set(this.headDefs[nextIdx].key);
    }
  }

  protected resetHeadToOriginal(key: IndividualIncomeHeadKey): void {
    const draft = this.activeDraft();
    if (!draft || isLinkedFullRevisionDraft(draft)) {
      return;
    }
    this.amendedHeads[key] = String(draft.original.heads[key] ?? 0);
    this.markFormChanged();
  }

  protected goBack(): void {
    if (this.dirty()) {
      this.discardTarget = 'home';
      this.discardDialogOpen.set(true);
      return;
    }
    void this.router.navigate(['/home']);
  }

  protected openCloseDialog(): void {
    this.closeDialogOpen.set(true);
  }

  protected onSaveDraftAndExit(): void {
    this.closeDialogOpen.set(false);
    if (this.activeDraft()) {
      const draft = this.buildDraftFromForm();
      if (draft) {
        const now = new Date();
        const toSave: IndividualRevisionDraft = {
          ...draft,
          savedAtIso: now.toISOString(),
          updatedAtLabel: `Saved at ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
        };
        this.writeDraft(toSave);
        this.activeDraft.set(toSave);
        this.savedDrafts.set(this.readSavedDrafts());
        this.dirty.set(false);
        this.toast.show(
          this.txt('Revision draft saved', 'সংশোধনী খসড়া সংরক্ষিত হয়েছে'),
          'success',
        );
      }
    }
    void this.router.navigate(['/home']);
  }

  protected onExitWithoutSaving(): void {
    this.closeDialogOpen.set(false);
    this.dirty.set(false);
    void this.router.navigate(['/home']);
  }

  protected onRestartFromCloseDialog(): void {
    this.closeDialogOpen.set(false);
    this.startAnotherRevision();
    this.toast.show(
      this.txt('Started fresh revision setup', 'নতুন সংশোধনী শুরু হয়েছে'),
      'info',
      this.txt(
        'Your submitted original return remains intact.',
        'আপনার দাখিলকৃত মূল রিটার্ন অপরিবর্তিত রয়েছে।',
      ),
    );
  }

  protected openIndividualRegularPrototype(): void {
    const url = new URL(buildRegularReturnPrototypeUrl(document.baseURI));
    url.searchParams.set('context', 'individual');
    url.hash = '/regular';
    window.location.assign(url.toString());
  }

  protected markFormChanged(): void {
    this.dirty.set(true);
    const current = this.activeDraft();
    if (current?.status === 'review-confirmed') {
      this.activeDraft.set({ ...current, status: 'draft' });
    }
    this.formVersion.update((v) => v + 1);
  }

  protected markOriginalChanged(): void {
    this.formVersion.update((v) => v + 1);
  }

  protected onAssessmentYearChanged(): void {
    this.formVersion.update((v) => v + 1);
    this.syncDefaultSubmittedOriginalSelection();
  }

  private syncDefaultSubmittedOriginalSelection(): void {
    const list = this.submittedOriginalsForActiveAccount();
    const currentKey = this.selectedSubmittedOriginalKey();
    const existingMatch = currentKey ? list.find((o) => o.key === currentKey) : null;
    if (existingMatch) {
      this.applySubmittedOriginalSnapshot(existingMatch);
      return;
    }
    if (list.length > 0) {
      this.applySubmittedOriginalSnapshot(list[0]);
      return;
    }
    this.selectedSubmittedOriginalKey.set(null);
    this.hydratedFromImmutableSnapshot.set(false);
    this.origTaxpayerName = '';
    this.origTaxpayerTin = this.accountSession.activeIndividualTin() || '';
    this.origReturnRef = '';
    this.origFiledDate = '';
    this.origHeads = this.zeroHeadInputs();
    this.origSupplementaryHeads = this.zeroSupplementaryInputs();
    this.origExemptIncome = '0';
    this.origForeignTaxPaid = '0';
    this.origTds = '0';
    this.origRebate = '0';
    this.origExpenditure = '0';
    this.origNetAssets = '0';
    this.errors.set({});
    this.markOriginalChanged();
  }

  protected applySubmittedOriginalSnapshot(orig: SimulatedSettlementRecord): void {
    const activeTin = this.accountSession.activeIndividualTin();
    const cleanTin = orig.entityId.replace(/\D/g, '');
    if (activeTin && cleanTin !== activeTin) {
      return;
    }
    this.selectedSubmittedOriginalKey.set(orig.key);
    this.origSource = 'individual-local-draft';
    this.origSourceContextKey = null;
    if (orig.immutableOriginalSnapshot) {
      const snapSummary = extractIndividualSummaryFromRegularContext(
        `individual|${orig.assessmentYear}|${orig.returnId}`,
        orig.immutableOriginalSnapshot as Record<string, unknown>,
      );
      this.origAssessmentYear = snapSummary.assessmentYear || orig.assessmentYear;
      this.origTaxpayerName = snapSummary.taxpayerName || orig.entityName;
      this.origTaxpayerTin = snapSummary.taxpayerTin || cleanTin;
      for (const def of this.headDefs) {
        const val = isLossCapableHead(def.key)
          ? (snapSummary.signedHeads[def.key] ?? 0)
          : (snapSummary.heads[def.key] ?? 0);
        this.origHeads[def.key] = String(val);
      }
      for (const def of this.supplementaryDefs) {
        this.origSupplementaryHeads[def.key] = String(snapSummary.supplementaryHeads[def.key] ?? 0);
      }
      this.origExemptIncome = String(snapSummary.exemptIncome ?? 0);
      this.origForeignTaxPaid = String(snapSummary.foreignTaxPaid ?? 0);
      this.origTds = String(snapSummary.tds ?? 0);
      this.origRebate = String(snapSummary.investmentRebateBase ?? 0);
      this.origExpenditure = String(snapSummary.expenditureTotal ?? 0);
      this.origNetAssets = String(snapSummary.netAssetsTotal ?? 0);
      this.hydratedFromImmutableSnapshot.set(true);
    } else {
      this.origAssessmentYear = orig.assessmentYear;
      this.origTaxpayerName = orig.entityName;
      this.origTaxpayerTin = cleanTin;
      this.origSupplementaryHeads = this.zeroSupplementaryInputs();
      this.origExemptIncome = '0';
      this.origForeignTaxPaid = '0';
      this.hydratedFromImmutableSnapshot.set(false);
    }
    this.origReturnRef = orig.submissionRef || `LOCAL-SUB-${orig.returnId}`;
    this.origFiledDate = orig.submittedAtIso ? orig.submittedAtIso.slice(0, 10) : '';
    this.errors.set({});
    this.markOriginalChanged();
  }

  protected resetOriginalForm(): void {
    this.origAssessmentYear = '2026-2027';
    this.origSource = 'individual-local-draft';
    this.origSourceContextKey = null;
    this.selectedSubmittedOriginalKey.set(null);
    this.errors.set({});
    this.formVersion.update((v) => v + 1);
    this.syncDefaultSubmittedOriginalSelection();
  }

  protected startAnotherRevision(): void {
    this.activeHeadDrawerKey.set(null);
    this.manageDrawerOpen.set(false);
    this.activeDraft.set(null);
    this.dirty.set(false);
    this.resetOriginalForm();
    this.step.set('select');
  }

  protected startRevisionFromOriginal(): void {
    const activeTin = this.accountSession.activeIndividualTin();
    const submittedOrig = this.selectedSubmittedOriginalRecord();
    if (
      !activeTin ||
      !submittedOrig ||
      submittedOrig.submissionStatus !== 'submitted' ||
      !submittedOrig.immutableOriginalSnapshot ||
      submittedOrig.entityId.replace(/\D/g, '') !== activeTin
    ) {
      this.errors.set({
        originalSelection: this.txt(
          'Select a submitted original return for your active TIN and assessment year before starting a revision.',
          'নতুন সংশোধনী শুরু করার আগে আপনার সক্রিয় টিআইএন ও করবর্ষের একটি দাখিলকৃত মূল রিটার্ন নির্বাচন করুন।',
        ),
      });
      this.toast.show(
        this.txt('Submitted original required', 'দাখিলকৃত মূল রিটার্ন প্রয়োজন'),
        'warning',
        this.txt(
          'New revisions must start from a submitted original return. Unsubmitted drafts and incomplete older records cannot start a revision.',
          'নতুন সংশোধনী অবশ্যই দাখিলকৃত মূল রিটার্ন থেকে শুরু করতে হবে। খসড়া বা অসম্পূর্ণ পুরনো তথ্য থেকে সংশোধনী শুরু করা যাবে না।',
        ),
      );
      return;
    }

    const eligibility = this.revisionEligibility();
    if (!eligibility.eligible) {
      this.errors.set({ originalSelection: eligibility.reasons[0] ?? 'Not eligible for revision.' });
      this.toast.show(
        this.txt('Revision blocked by statutory rule', 'আইনগত শর্তে সংশোধনী স্থগিত'),
        'warning',
        eligibility.reasons[0] ?? '',
      );
      return;
    }

    const record: OriginalIndividualReturnRecord = {
      id: `orig-${Date.now()}`,
      assessmentYear: this.origAssessmentYear,
      taxpayerName: this.origTaxpayerName,
      taxpayerTin: activeTin,
      originalReturnRef: this.origReturnRef,
      filedDate: this.origFiledDate,
      source: 'individual-local-draft',
      heads: this.parseHeadInputs(this.origHeads),
      supplementaryHeads: this.parseSupplementaryInputs(this.origSupplementaryHeads),
      exemptIncome: sanitizeAmount(this.origExemptIncome),
      foreignTaxPaid: sanitizeAmount(this.origForeignTaxPaid),
      sourceTaxTds: sanitizeAmount(this.origTds),
      investmentRebateBase: sanitizeAmount(this.origRebate),
      expenditureTotal: sanitizeAmount(this.origExpenditure),
      netAssetsTotal: sanitizeAmount(this.origNetAssets),
    };
    const check = validateIndividualOriginalRecord(record);
    if (!check.valid) {
      this.errors.set(check.errors);
      this.toast.show(
        this.txt('Complete original return details', 'মূল রিটার্নের তথ্য সম্পন্ন করুন'),
        'warning',
        this.txt(
          'Fix the highlighted fields before creating a separate revision draft.',
          'আলাদা সংশোধনী খসড়া তৈরি করার আগে চিহ্নিত ঘরগুলো ঠিক করুন।',
        ),
      );
      return;
    }

    const linked = createLinkedRevisionDraftFromSubmittedOriginal(
      window.localStorage,
      submittedOrig,
      {
        taxpayerName: this.origTaxpayerName,
        originalReturnRef: this.origReturnRef,
        filedDate: this.origFiledDate,
      },
    );
    if (!linked.ok) {
      this.toast.show(
        this.txt('Could not build revision copy from submitted snapshot', 'জমাকৃত স্ন্যাপশট থেকে কপি তৈরি করা যায়নি'),
        'warning',
        linked.error,
      );
      return;
    }
    this.savedDrafts.set(this.readSavedDrafts());
    this.errors.set({});
    this.loadDraftIntoEditor(linked.draft, false);
    this.step.set('edit');
    this.toast.show(
      this.txt('Revision copy created', 'সংশোধনী কপি তৈরি হয়েছে'),
      'success',
      this.txt(
        'Created an editable copy from your submitted original return.',
        'আপনার দাখিলকৃত মূল রিটার্ন থেকে আলাদা সম্পাদনাযোগ্য কপি তৈরি হয়েছে।',
      ),
    );
  }

  protected openLinkedRevisionCopy(): void {
    const base = this.buildDraftFromForm();
    if (!base || !isLinkedFullRevisionDraft(base) || !base.revisionDraftId) {
      return;
    }
    const toSave: IndividualRevisionDraft = {
      ...base,
      status: this.dirty() ? 'draft' : base.status,
    };
    const res = this.writeDraft(toSave);
    if (!res.ok) {
      this.toast.show(
        this.txt('Storage warning', 'স্টোরেজ সতর্কতা'),
        'warning',
        res.error ?? this.txt('Could not save revision draft before opening copy.', 'কপি খোলার আগে খসড়া সংরক্ষণ করা যায়নি।'),
      );
      return;
    }
    this.activeDraft.set(toSave);
    this.savedDrafts.set(this.readSavedDrafts());
    this.dirty.set(false);
    if (!toSave.revisionDraftId) {
      return;
    }
    const url = new URL(buildRegularReturnPrototypeUrl(document.baseURI));
    url.searchParams.set('context', 'individual');
    url.searchParams.set('year', toSave.assessmentYear);
    url.searchParams.set('draft', toSave.revisionDraftId);
    url.searchParams.set('revision', toSave.key);
    url.searchParams.set('returnTo', `/revised-return?revision=${encodeURIComponent(toSave.key)}`);
    url.hash = '/regular';
    window.location.assign(url.toString());
  }

  protected refreshFromLinkedCopy(): void {
    const base = this.buildDraftFromForm();
    if (!base || !isLinkedFullRevisionDraft(base)) {
      return;
    }
    const res = refreshLinkedRevisionFromCopy(window.localStorage, base);
    if (!res.ok) {
      this.toast.show(
        this.txt('Could not refresh figures', 'তথ্য হালনাগাদ করা যায়নি'),
        'warning',
        res.error,
      );
      return;
    }
    this.savedDrafts.set(this.readSavedDrafts());
    this.loadDraftIntoEditor(res.draft, false);
    this.copyRefreshTick.update((v) => v + 1);
    this.syncStaleRevisionSettlementIfNeeded();
    this.toast.show(
      this.txt('Figures refreshed from revision copy', 'সংশোধনী কপি থেকে তথ্য হালনাগাদ হয়েছে'),
      'success',
      this.txt(
        'Original snapshot remains unchanged. Review confirmation was reset to draft.',
        'মূল স্ন্যাপশট অপরিবর্তিত রয়েছে। পর্যালোচনার নিশ্চিতকরণ পুনরায় খসড়ায় সেট করা হয়েছে।',
      ),
    );
  }

  protected resumeDraft(draft: IndividualRevisionDraft): void {
    this.errors.set({});
    this.manageDrawerOpen.set(false);
    this.activeHeadDrawerKey.set(null);
    const active = this.syncLinkedDraftWithCopy(draft);
    this.loadDraftIntoEditor(active, false);
    this.syncStaleRevisionSettlementIfNeeded();
    this.step.set(active.status === 'review-confirmed' ? 'confirmed' : 'edit');
  }

  protected goToReview(): void {
    const draft = this.buildDraftFromForm();
    if (!draft) {
      return;
    }
    const check = validateIndividualRevisionDraft(draft);
    if (!check.valid) {
      this.errors.set(check.errors);
      this.toast.show(
        this.txt('Check revision details', 'সংশোধনের তথ্য যাচাই করুন'),
        'warning',
        this.txt(
          'Provide a revision reason and valid amounts before reviewing.',
          'পর্যালোচনার আগে সংশোধনের কারণ এবং সঠিক সংখ্যা প্রদান করুন।',
        ),
      );
      return;
    }
    this.errors.set({});
    this.activeHeadDrawerKey.set(null);
    this.activeDraft.set(this.dirty() ? { ...draft, status: 'draft' } : draft);
    this.step.set('review');
  }

  protected saveDraft(keepEditing = true): void {
    const draft = this.buildDraftFromForm();
    if (!draft) {
      return;
    }
    const check = validateIndividualRevisionDraft(draft);
    if (!check.valid) {
      this.errors.set(check.errors);
      this.toast.show(
        this.txt('Check revision details', 'সংশোধনের তথ্য যাচাই করুন'),
        'warning',
        this.txt(
          'Provide a revision reason and valid amounts before saving.',
          'সংরক্ষণের আগে সংশোধনের কারণ এবং সঠিক সংখ্যা প্রদান করুন।',
        ),
      );
      return;
    }
    const now = new Date();
    const toSave: IndividualRevisionDraft = {
      ...draft,
      status: 'draft',
      savedAtIso: now.toISOString(),
      updatedAtLabel: `Saved at ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
    };
    const res = this.writeDraft(toSave);
    if (!res.ok) {
      this.toast.show(
        this.txt('Storage warning', 'স্টোরেজ সতর্কতা'),
        'warning',
        res.error ?? this.txt('Could not save draft.', 'খসড়া সংরক্ষণ করা যায়নি।'),
      );
      return;
    }
    this.activeDraft.set(toSave);
    this.savedDrafts.set(this.readSavedDrafts());
    this.dirty.set(false);
    this.errors.set({});
    this.toast.show(
      this.txt('Individual revision draft saved', 'ব্যক্তিগত সংশোধনী খসড়া সংরক্ষিত হয়েছে'),
      'success',
      this.txt(
        'Saved separately from the original return and isolated from corporate data.',
        'মূল রিটার্ন ও কর্পোরেট ডেটা থেকে আলাদাভাবে সংরক্ষিত হয়েছে।',
      ),
    );
    if (!keepEditing) {
      this.step.set('select');
    }
  }

  protected confirmLocalReview(): void {
    const draft = this.buildDraftFromForm();
    if (!draft) {
      return;
    }
    const check = validateIndividualRevisionDraft(draft);
    if (!check.valid) {
      this.errors.set(check.errors);
      this.step.set('edit');
      return;
    }
    const readiness = this.linkedCopyReadiness();
    if (!readiness.valid) {
      this.toast.show(
        this.txt('Complete amended return sections first', 'আগে সংশোধিত রিটার্নের অংশগুলো সম্পূর্ণ করুন'),
        'warning',
        readiness.issues[0],
      );
      return;
    }
    const now = new Date();
    const confirmed: IndividualRevisionDraft = {
      ...draft,
      status: 'review-confirmed',
      savedAtIso: now.toISOString(),
      updatedAtLabel: `Confirmed at ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
    };
    const res = this.writeDraft(confirmed);
    if (!res.ok) {
      this.toast.show(
        this.txt('Storage warning', 'স্টোরেজ সতর্কতা'),
        'warning',
        res.error ?? this.txt('Could not persist confirmation.', 'নিশ্চিতকরণ সংরক্ষণ করা যায়নি।'),
      );
      return;
    }
    this.activeDraft.set(confirmed);
    this.savedDrafts.set(this.readSavedDrafts());
    this.dirty.set(false);
    this.step.set('confirmed');
    this.toast.show(
      this.txt('Revision review confirmed', 'সংশোধনী পর্যালোচনা নিশ্চিত হয়েছে'),
      'success',
      this.txt(
        'Review summary confirmed and ready for payment and submission.',
        'পর্যালোচনা নিশ্চিত হয়েছে এবং পেমেন্ট ও দাখিলের জন্য প্রস্তুত।',
      ),
    );
  }

  protected cancelEdit(): void {
    if (this.dirty()) {
      this.discardTarget = 'select';
      this.discardDialogOpen.set(true);
      return;
    }
    this.activeHeadDrawerKey.set(null);
    this.step.set('select');
  }

  protected confirmDiscard(): void {
    const target = this.discardTarget;
    this.discardTarget = 'select';
    this.discardDialogOpen.set(false);
    this.dirty.set(false);
    this.errors.set({});
    this.activeHeadDrawerKey.set(null);
    if (target === 'home') {
      void this.router.navigate(['/home']);
      return;
    }
    this.step.set('select');
  }

  protected requestDeleteDraft(key: string): void {
    this.deleteTargetKey.set(key);
  }

  protected confirmDeleteDraft(): void {
    const key = this.deleteTargetKey();
    this.deleteTargetKey.set(null);
    if (!key) {
      return;
    }
    try {
      const res = deleteIndividualRevisionDraft(window.localStorage, key);
      if (!res.ok) {
        this.toast.show(this.txt('Could not delete draft', 'খসড়া মুছে ফেলা যায়নি'), 'warning', res.error);
        return;
      }
      this.savedDrafts.set(this.readSavedDrafts());
      if (this.activeDraft()?.key === key) {
        this.activeDraft.set(null);
        this.activeHeadDrawerKey.set(null);
        this.dirty.set(false);
        this.step.set('select');
      }
      this.toast.show(
        this.txt('Revision draft deleted', 'সংশোধনী খসড়া মুছে ফেলা হয়েছে'),
        'info',
      );
    } catch {
      this.toast.show(this.txt('Storage error', 'স্টোরেজ ত্রুটি'), 'warning');
    }
  }

  protected printSummary(): void {
    window.print();
  }

  private loadDraftIntoEditor(draft: IndividualRevisionDraft, markDirty: boolean): void {
    this.activeDraft.set(draft);
    this.amendedReason = draft.reason;
    this.supportingDocsAttached = Boolean(draft.supportingDocsAttached);
    this.isAuditSelectedSim = Boolean(draft.isAuditSelected);
    for (const def of this.headDefs) {
      this.amendedHeads[def.key] = String(draft.amendedHeads[def.key] ?? 0);
    }
    const normSup = normalizeSupplementaryHeads(draft.amendedSupplementaryHeads);
    for (const def of this.supplementaryDefs) {
      this.amendedSupplementaryHeads[def.key] = String(normSup[def.key] ?? 0);
    }
    this.amendedExemptIncome = String(draft.amendedExemptIncome ?? 0);
    this.amendedForeignTaxPaid = String(draft.amendedForeignTaxPaid ?? 0);
    this.amendedTds = String(draft.amendedSourceTaxTds ?? 0);
    this.amendedRebate = String(draft.amendedInvestmentRebateBase ?? 0);
    this.amendedExpenditure = String(draft.amendedExpenditureTotal ?? 0);
    this.amendedNetAssets = String(draft.amendedNetAssetsTotal ?? 0);
    this.dirty.set(markDirty);
    this.copyRefreshTick.update((v) => v + 1);
    this.formVersion.update((v) => v + 1);
  }

  private buildDraftFromForm(): IndividualRevisionDraft | null {
    const base = this.activeDraft();
    if (!base) {
      return null;
    }
    if (typeof window !== 'undefined' && isLinkedFullRevisionDraft(base) && base.revisionContextKey) {
      const copyCtx = readLinkedRevisionCopyContext(window.localStorage, base.revisionContextKey);
      if (copyCtx) {
        const liveSummary = extractIndividualSummaryFromRegularContext(base.revisionContextKey, copyCtx);
        return {
          ...applyAuthoritativeSummaryToLinkedDraft(base, liveSummary),
          reason: this.amendedReason,
          supportingDocsAttached: this.supportingDocsAttached,
          isAuditSelected: this.isAuditSelectedSim,
        };
      }
    }
    return {
      ...base,
      reason: this.amendedReason,
      supportingDocsAttached: this.supportingDocsAttached,
      isAuditSelected: this.isAuditSelectedSim,
      amendedHeads: this.parseHeadInputs(this.amendedHeads),
      amendedSupplementaryHeads: this.parseSupplementaryInputs(this.amendedSupplementaryHeads),
      amendedExemptIncome: sanitizeAmount(this.amendedExemptIncome),
      amendedForeignTaxPaid: sanitizeAmount(this.amendedForeignTaxPaid),
      amendedSourceTaxTds: sanitizeAmount(this.amendedTds),
      amendedInvestmentRebateBase: sanitizeAmount(this.amendedRebate),
      amendedExpenditureTotal: sanitizeAmount(this.amendedExpenditure),
      amendedNetAssetsTotal: sanitizeAmount(this.amendedNetAssets),
    };
  }

  private parseHeadInputs(source: Record<IndividualIncomeHeadKey, string>): Record<IndividualIncomeHeadKey, number> {
    const result = { ...createZeroIndividualHeads() };
    for (const def of this.headDefs) {
      result[def.key] = sanitizeAmount(source[def.key]);
    }
    return result;
  }

  private parseSupplementaryInputs(
    source: Record<IndividualSupplementaryHeadKey, string>,
  ): Record<IndividualSupplementaryHeadKey, number> {
    const result = { ...createZeroIndividualSupplementaryHeads() };
    for (const def of this.supplementaryDefs) {
      result[def.key] = sanitizeAmount(source[def.key]);
    }
    return result;
  }

  private zeroHeadInputs(): Record<IndividualIncomeHeadKey, string> {
    return {
      employment: '0',
      rent: '0',
      agriculture: '0',
      business: '0',
      capitalGain: '0',
      financialAssets: '0',
      otherSources: '0',
    };
  }

  private zeroSupplementaryInputs(): Record<IndividualSupplementaryHeadKey, string> {
    return {
      firm: '0',
      aop: '0',
      spouseMinor: '0',
      foreign: '0',
      voluntary: '0',
    };
  }

  private readSavedDrafts(): Readonly<Record<string, IndividualRevisionDraft>> {
    try {
      return loadIndividualRevisionDrafts(window.localStorage);
    } catch {
      return {};
    }
  }

  private writeDraft(draft: IndividualRevisionDraft): { ok: boolean; error?: string } {
    try {
      return saveIndividualRevisionDraft(window.localStorage, draft);
    } catch {
      return { ok: false, error: 'Unable to save draft.' };
    }
  }

  protected openRevisionPaymentDialog(): void {
    const draft = this.activeDraft();
    if (!draft) return;
    this.syncActiveLinkedDraftIfNeeded();
    this.copyRefreshTick.update((v) => v + 1);
    this.syncStaleRevisionSettlementIfNeeded();
    const readiness = this.linkedCopyReadiness();
    if (!readiness.valid) {
      this.toast.show(
        this.txt('Complete amended return sections first', 'আগে সংশোধিত রিটার্নের অংশগুলো সম্পূর্ণ করুন'),
        'warning',
        readiness.issues[0],
      );
      return;
    }
    const derived = this.derivedRevisionPaymentSummary();
    if (derived.kind !== 'derived' || this.additionalPayableComparison() === null) {
      this.toast.show(
        this.txt('Revised tax liability unknown', 'সংশোধিত কর দায় অজানা'),
        'warning',
        derived.reason ??
          this.txt(
            'Enter evidenced tax liability inside the amended full revision copy before settling or submitting.',
            'পরিশোধ বা দাখিলের আগে সংশোধিত পূর্ণ কপিতে প্রমাণিত কর দায় উল্লেখ করুন।',
          ),
      );
      return;
    }
    this.paymentError.set('');
    this.paymentDialogOpen.set(true);
  }

  private syncStaleRevisionSettlementIfNeeded(): void {
    const draft = this.activeDraft();
    const rec = this.activeRevisionSettlement();
    if (!draft || !rec || rec.submissionStatus === 'submitted') {
      return;
    }
    const comp = this.additionalPayableComparison();
    this.simulatedPayment.invalidateStale(
      'individual-revised',
      draft.original.taxpayerTin,
      draft.assessmentYear,
      draft.key,
      comp ? comp.additionalDue : null,
    );
  }

  protected onRevisionPaymentAction(event: {
    outcome: Exclude<SimulatedPaymentOutcome, 'none'>;
    method: SimulatedPaymentMethod;
    amountDue: number;
  }): void {
    this.syncActiveLinkedDraftIfNeeded();
    this.copyRefreshTick.update((v) => v + 1);
    this.syncStaleRevisionSettlementIfNeeded();
    const draft = this.activeDraft();
    if (!draft || this.paymentBusy()) return;
    const readiness = this.linkedCopyReadiness();
    if (!readiness.valid) {
      this.paymentError.set(
        readiness.issues[0] ??
          this.txt('Complete required sections in the amended return copy before paying.', 'পেমেন্টের আগে সংশোধিত রিটার্ন কপির আবশ্যক অংশগুলো সম্পূর্ণ করুন।'),
      );
      return;
    }
    const comp = this.additionalPayableComparison();
    if (!comp) {
      this.paymentError.set(
        this.derivedRevisionPaymentSummary().reason ??
          this.txt('Revised tax liability is unknown and cannot be settled.', 'সংশোধিত কর দায় অজানা।'),
      );
      return;
    }
    this.paymentBusy.set(true);
    this.paymentError.set('');
    const effectiveDue = comp.additionalDue;
    const effectiveOutcome: Exclude<SimulatedPaymentOutcome, 'none'> =
      effectiveDue === 0 && event.outcome === 'success' ? 'no-payment-due' : event.outcome;
    const res = this.simulatedPayment.recordAttempt(
      {
        context: 'individual-revised',
        entityId: draft.original.taxpayerTin,
        entityName: draft.original.taxpayerName,
        assessmentYear: draft.assessmentYear,
        returnId: draft.key,
        amountDue: effectiveDue,
        method: event.method,
      },
      effectiveOutcome,
    );
    this.paymentBusy.set(false);
    if (!res.ok) {
      this.paymentError.set(res.error);
      return;
    }
    if (effectiveOutcome === 'failed') {
      this.paymentError.set(
        this.txt(
          'Payment failed. Your revision draft and original return remain intact.',
          'পেমেন্ট ব্যর্থ হয়েছে। আপনার সংশোধনী খসড়া ও মূল রিটার্ন নিরাপদ রয়েছে।',
        ),
      );
    } else if (effectiveOutcome === 'cancelled') {
      this.toast.show(this.txt('Payment cancelled', 'পেমেন্ট বাতিল'), 'info');
      this.paymentDialogOpen.set(false);
    } else {
      this.toast.show(
        effectiveOutcome === 'no-payment-due'
          ? this.txt('No additional payment due recorded', 'অতিরিক্ত কোনো প্রদেয় নেই')
          : this.txt('Additional payment recorded', 'অতিরিক্ত পেমেন্ট সংরক্ষিত হয়েছে'),
        'success',
      );
    }
  }

  protected onRevisionSubmitRequested(_amountDue: number): void {
    this.syncActiveLinkedDraftIfNeeded();
    this.copyRefreshTick.update((v) => v + 1);
    this.syncStaleRevisionSettlementIfNeeded();
    const draft = this.buildDraftFromForm();
    if (!draft || this.paymentBusy()) return;
    // Validate the revision draft AND verify derived tax liability BEFORE mutating any store.
    const check = validateIndividualRevisionDraft(draft);
    if (!check.valid) {
      this.errors.set(check.errors);
      this.paymentDialogOpen.set(false);
      this.step.set('edit');
      this.toast.show(
        this.txt('Check revision details', 'সংশোধনের তথ্য যাচাই করুন'),
        'warning',
        this.txt(
          'Provide a revision reason and valid amounts before submitting.',
          'দাখিল করার আগে সংশোধনের কারণ এবং সঠিক সংখ্যা প্রদান করুন।',
        ),
      );
      return;
    }
    if (!draft.supportingDocsAttached) {
      this.errors.set({
        supportingDocsAttached: this.txt(
          'Confirm supporting documents are attached before submitting this revised return.',
          'সংশোধিত রিটার্ন দাখিলের আগে সহায়ক দলিলাদি সংযুক্ত রয়েছে তা নিশ্চিত করুন।',
        ),
      });
      this.paymentDialogOpen.set(false);
      this.step.set('edit');
      this.toast.show(
        this.txt('Supporting documents required', 'সহায়ক দলিল আবশ্যক'),
        'warning',
      );
      return;
    }
    const eligibility = this.revisionEligibility();
    if (!eligibility.eligible) {
      this.paymentError.set(eligibility.reasons[0] ?? 'Revision is blocked by statutory eligibility rules.');
      return;
    }
    const readiness = this.linkedCopyReadiness();
    if (!readiness.valid) {
      this.paymentError.set(readiness.issues[0] ?? 'Complete required sections in the amended return copy before submitting.');
      return;
    }
    const comp = this.additionalPayableComparison();
    if (!comp) {
      this.paymentError.set(
        this.derivedRevisionPaymentSummary().reason ??
          this.txt('Revised tax liability is unknown and cannot be submitted.', 'সংশোধিত কর দায় অজানা।'),
      );
      return;
    }
    this.paymentBusy.set(true);
    this.paymentError.set('');

    // Finding 6: Two-step submission safety — persist confirmed revision draft first;
    // if simulated submission fails, restore prior draft so neither store reports false completion.
    const priorDraft = this.savedDrafts()[draft.key] ?? null;
    const now = new Date();
    const confirmed: IndividualRevisionDraft = {
      ...draft,
      status: 'review-confirmed',
      savedAtIso: now.toISOString(),
      updatedAtLabel: `Confirmed at ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
    };
    const saveRes = this.writeDraft(confirmed);
    if (!saveRes.ok) {
      this.paymentBusy.set(false);
      this.paymentError.set(
        saveRes.error ??
          this.txt('Could not persist revised draft confirmation. Submission was not recorded.', 'সংশোধিত খসড়া নিশ্চিতকরণ সংরক্ষণ করা যায়নি।'),
      );
      return;
    }

    const linkedContext = draft.revisionContextKey && typeof window !== 'undefined'
      ? readLinkedRevisionCopyContext(window.localStorage, draft.revisionContextKey) : null;
    const res = this.simulatedPayment.submitLocally(
      'individual-revised',
      draft.original.taxpayerTin,
      draft.assessmentYear,
      draft.key,
      comp.additionalDue,
      linkedContext ? { ...linkedContext, _ledgerContextKey: draft.revisionContextKey, _ledgerOriginalKey: draft.originalSettlementKey } : null,
    );
    this.paymentBusy.set(false);
    if (!res.ok) {
      if (priorDraft) {
        this.writeDraft(priorDraft);
      } else {
        this.writeDraft({ ...draft, status: 'draft' });
      }
      this.savedDrafts.set(this.readSavedDrafts());
      this.paymentError.set(res.error);
      return;
    }

    this.activeDraft.set(confirmed);
    this.savedDrafts.set(this.readSavedDrafts());
    this.dirty.set(false);
    this.errors.set({});
    this.step.set('confirmed');
    this.toast.show(
      this.txt('Revised return submitted', 'সংশোধিত রিটার্ন দাখিল হয়েছে'),
      'success',
      this.txt(
        'Both original and revised return versions are preserved.',
        'মূল এবং সংশোধিত উভয় সংস্করণ সংরক্ষিত রয়েছে।',
      ),
    );
  }

  private resumeFromQueryParam(): void {
    try {
      const params = new URLSearchParams(window.location.search);
      const decision = evaluateRevisionRouteAccess(
        window.localStorage,
        this.accountSession.session(),
        {
          revision: params.get('revision'),
          origKey: params.get('origKey'),
          tin: params.get('tin'),
          year: params.get('year'),
        },
        this.origAssessmentYear,
      );
      if (!decision.allowed) {
        this.toast.show(
          this.txt('Revised Return unavailable', 'সংশোধিত রিটার্ন অনুপলব্ধ'),
          'warning',
          decision.reason,
        );
        void this.router.navigate(['/home']);
        return;
      }
      if (decision.mode === 'existing-revision' && decision.draft) {
        let active = this.syncLinkedDraftWithCopy(decision.draft);
        this.loadDraftIntoEditor(active, false);
        this.syncStaleRevisionSettlementIfNeeded();
        this.step.set(active.status === 'review-confirmed' ? 'confirmed' : 'edit');
        return;
      }
      if (decision.mode === 'exact-original' && decision.original) {
        const orig = decision.original;
        const cleanTin = orig.entityId.replace(/\D/g, '');
        const matchingDraft = Object.values(this.savedDrafts()).find(
          (d) =>
            d.originalSettlementKey === orig.key ||
            (d.assessmentYear === orig.assessmentYear &&
              d.original.taxpayerTin.replace(/\D/g, '') === cleanTin &&
              Boolean(orig.submissionRef && d.original.originalReturnRef === orig.submissionRef)),
        );
        if (matchingDraft) {
          const activeMatch = this.syncLinkedDraftWithCopy(matchingDraft);
          this.loadDraftIntoEditor(activeMatch, false);
          this.syncStaleRevisionSettlementIfNeeded();
          this.step.set(activeMatch.status === 'review-confirmed' ? 'confirmed' : 'edit');
          return;
        }
        this.applySubmittedOriginalSnapshot(orig);
        return;
      }
      const yearParam = (params.get('year') ?? '').trim();
      if (yearParam) {
        this.origAssessmentYear = yearParam;
      }
      const activeTin = this.accountSession.activeIndividualTin();
      if (activeTin) {
        this.origTaxpayerTin = activeTin;
      }
      this.formVersion.update((v) => v + 1);
      this.syncDefaultSubmittedOriginalSelection();
    } catch {
      // Ignore malformed query string
    }
  }

  private syncActiveLinkedDraftIfNeeded(): void {
    const current = this.activeDraft();
    if (!current || !isLinkedFullRevisionDraft(current) || !current.revisionContextKey) {
      return;
    }
    const reasonBefore = this.amendedReason;
    const synced = this.syncLinkedDraftWithCopy(current);
    if (synced !== current) {
      const keepDirtyReason = this.dirty() && reasonBefore !== synced.reason;
      this.loadDraftIntoEditor(
        keepDirtyReason ? { ...synced, reason: reasonBefore } : synced,
        keepDirtyReason,
      );
    }
  }

  private syncLinkedDraftWithCopy(existing: IndividualRevisionDraft): IndividualRevisionDraft {
    if (!isLinkedFullRevisionDraft(existing) || !existing.revisionContextKey) {
      return existing;
    }
    const copyCtx = readLinkedRevisionCopyContext(window.localStorage, existing.revisionContextKey);
    if (!copyCtx) {
      return existing;
    }
    const live = extractIndividualSummaryFromRegularContext(existing.revisionContextKey, copyCtx);
    if (!hasLinkedRevisionCopySummaryChanged(existing, live)) {
      return existing;
    }
    const refreshed = refreshLinkedRevisionFromCopy(window.localStorage, existing);
    if (!refreshed.ok) {
      return existing;
    }
    this.savedDrafts.set(this.readSavedDrafts());
    return refreshed.draft;
  }
}
