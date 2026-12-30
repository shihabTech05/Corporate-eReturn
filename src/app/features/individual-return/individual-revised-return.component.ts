import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { WorkspaceTabItem } from '../../core/models/ui.models';
import { LanguageService } from '../../core/state/language.service';
import {
  computeRevisionAdditionalPayable,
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
import { SimulatedPaymentDialogComponent } from '../../shared/components/simulated-payment-dialog/simulated-payment-dialog.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { TabNavComponent } from '../../shared/components/tab-nav/tab-nav.component';
import { ToastContainerComponent } from '../../shared/components/toast-container/toast-container.component';
import { WorkspaceFooterComponent } from '../../shared/components/workspace-footer/workspace-footer.component';
import { WorkspaceHeaderComponent } from '../../shared/components/workspace-header/workspace-header.component';
import { BdCurrencyPipe } from '../../shared/pipes/bd-currency.pipe';
import { buildRegularReturnPrototypeUrl } from '../entry/service-selection/regular-return-prototype-url.rules';
import {
  computeRevisionDiff,
  createLinkedRevisionDraftFromLocal,
  createRevisionDraftFromOriginal,
  createZeroIndividualHeads,
  deleteIndividualRevisionDraft,
  extractIndividualSummaryFromRegularContext,
  INDIVIDUAL_INCOME_HEAD_DEFS,
  IndividualIncomeHeadKey,
  IndividualRevisionDraft,
  isLinkedFullRevisionDraft,
  isLossCapableHead,
  loadIndividualRevisionDrafts,
  loadLocalIndividualRegularRecords,
  OriginalIndividualReturnRecord,
  refreshLinkedRevisionFromCopy,
  sanitizeAmount,
  saveIndividualRevisionDraft,
  sumIndividualHeads,
  validateIndividualOriginalRecord,
  validateIndividualRevisionDraft,
} from './individual-revised-return.rules';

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
    SimulatedPaymentDialogComponent,
    StatusBadgeComponent,
    TabNavComponent,
    ToastContainerComponent,
    WorkspaceFooterComponent,
    WorkspaceHeaderComponent,
  ],
  templateUrl: './individual-revised-return.component.html',
  styleUrl: './individual-revised-return.component.scss',
})
export class IndividualRevisedReturnComponent {
  private readonly router = inject(Router);
  protected readonly i18n = inject(LanguageService);
  protected readonly simulatedPayment = inject(SimulatedPaymentService);
  private readonly toast = inject(ToastService);

  protected readonly assessmentYears = ['2026-2027', '2025-2026', '2024-2025'];
  protected readonly headDefs = INDIVIDUAL_INCOME_HEAD_DEFS;
  protected readonly isLossCapableHead = isLossCapableHead;
  protected readonly isLinkedFullRevisionDraft = isLinkedFullRevisionDraft;

  protected readonly step = signal<RevisionViewStep>('select');
  protected readonly savedDrafts = signal<Readonly<Record<string, IndividualRevisionDraft>>>(
    this.readSavedDrafts(),
  );
  protected readonly localRegularRecords = signal(this.readLocalRegularRecords());

  protected readonly activeDraft = signal<IndividualRevisionDraft | null>(null);
  protected readonly dirty = signal<boolean>(false);
  protected readonly errors = signal<Readonly<Record<string, string>>>({});
  protected readonly discardDialogOpen = signal<boolean>(false);
  private discardTarget: 'select' | 'home' = 'select';
  protected readonly deleteTargetKey = signal<string | null>(null);

  // Shared simulated payment state for revised additional payable
  protected readonly paymentDialogOpen = signal<boolean>(false);
  protected readonly paymentError = signal<string>('');
  protected readonly paymentBusy = signal<boolean>(false);
  protected readonly revisedLiabilityEstimate = signal<number>(0);
  protected readonly hydratedFromImmutableSnapshot = signal<boolean>(false);

  // Unified reusable detail drawers
  protected readonly manageDrawerOpen = signal<boolean>(false);
  protected readonly activeHeadDrawerKey = signal<IndividualIncomeHeadKey | null>(null);

  protected readonly originalSettlementRecord = computed<SimulatedSettlementRecord | null>(() => {
    const draft = this.activeDraft();
    if (!draft) return null;
    return this.simulatedPayment.getSubmittedOriginal(
      draft.assessmentYear,
      draft.original.taxpayerTin,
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

  protected readonly additionalPayableComparison = computed(() => {
    const settled = this.originalSettlementRecord()?.settledAmount ?? 0;
    return computeRevisionAdditionalPayable(settled, this.revisedLiabilityEstimate());
  });

  protected readonly deleteTargetDraft = computed<IndividualRevisionDraft | null>(() => {
    const key = this.deleteTargetKey();
    return key ? (this.savedDrafts()[key] ?? null) : null;
  });

  protected readonly deleteConfirmMessage = computed<string>(() => {
    const target = this.deleteTargetDraft();
    if (!target) {
      return this.txt(
        'This removes only this local individual revision draft. Original records and corporate drafts are never affected.',
        'এটি শুধুমাত্র এই স্থানীয় ব্যক্তিগত সংশোধনী খসড়াটি মুছে ফেলবে।',
      );
    }
    return this.txt(
      `Individual Revised Return · ${target.original.taxpayerName} (TIN ${target.original.taxpayerTin}) · AY ${target.assessmentYear} · Ref ${target.original.originalReturnRef}. Removes only this local revision draft. Original records, other revision drafts, and corporate data remain untouched.`,
      `ব্যক্তিগত সংশোধিত রিটার্ন · ${target.original.taxpayerName} (টিআইএন ${target.original.taxpayerTin}) · করবর্ষ ${target.assessmentYear} · রেফারেন্স ${target.original.originalReturnRef}। এটি শুধুমাত্র এই স্থানীয় সংশোধনী খসড়াটি মুছে ফেলবে।`,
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
  protected origTds = '0';
  protected origRebate = '0';
  protected origExpenditure = '0';
  protected origNetAssets = '0';

  constructor() {
    this.resumeFromQueryParam();
  }

  // Editable amended values (kept strictly separate from original snapshot)
  protected amendedReason = '';
  protected amendedHeads: Record<IndividualIncomeHeadKey, string> = this.zeroHeadInputs();
  protected amendedTds = '0';
  protected amendedRebate = '0';
  protected amendedExpenditure = '0';
  protected amendedNetAssets = '0';

  protected readonly savedDraftList = computed(() =>
    Object.values(this.savedDrafts()).sort((a, b) => b.savedAtIso.localeCompare(a.savedAtIso)),
  );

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
    return sumIndividualHeads(heads);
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
    if (!draft) {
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

  protected onRevisedLiabilityEstimateChange(raw: unknown): void {
    const num = Number(raw);
    this.revisedLiabilityEstimate.set(Number.isFinite(num) && num >= 0 ? num : 0);
  }

  protected markOriginalChanged(): void {
    this.formVersion.update((v) => v + 1);
  }

  protected applyLocalIndividualDraft(contextKey: string): void {
    const record = this.localRegularRecords().find((r) => r.contextKey === contextKey);
    if (!record) {
      return;
    }
    this.origAssessmentYear = record.assessmentYear;
    this.origSource = 'individual-local-draft';
    this.origSourceContextKey = record.contextKey;
    this.origTaxpayerName = record.taxpayerName || '';
    this.origTaxpayerTin = record.taxpayerTin || '';
    this.origReturnRef = '';
    this.origFiledDate = '';
    for (const def of this.headDefs) {
      const value = isLossCapableHead(def.key)
        ? (record.signedHeads[def.key] ?? 0)
        : (record.heads[def.key] ?? 0);
      this.origHeads[def.key] = String(value);
    }
    this.origTds = String(record.tds ?? 0);
    this.origRebate = String(record.investmentRebateBase ?? 0);
    this.origExpenditure = String(record.expenditureTotal ?? 0);
    this.origNetAssets = String(record.netAssetsTotal ?? 0);
    this.markOriginalChanged();
    this.manageDrawerOpen.set(false);
    this.toast.show(
      this.txt('Loaded local individual draft figures', 'স্থানীয় ব্যক্তিগত খসড়ার তথ্য যুক্ত হয়েছে'),
      'info',
      this.txt(
        'Loaded from local browser storage only (not fetched from NBR). Enter your original return reference and filing date to continue.',
        'শুধুমাত্র স্থানীয় ব্রাউজার খসড়া থেকে লোড হয়েছে (এনবিআর থেকে নয়)। এগিয়ে যেতে মূল রিটার্নের রেফারেন্স ও দাখিলের তারিখ দিন।',
      ),
    );
  }

  protected resetOriginalForm(): void {
    this.origAssessmentYear = '2026-2027';
    this.origTaxpayerName = '';
    this.origTaxpayerTin = '';
    this.origReturnRef = '';
    this.origFiledDate = '';
    this.origSource = 'user-entered';
    this.origSourceContextKey = null;
    this.origHeads = this.zeroHeadInputs();
    this.origTds = '0';
    this.origRebate = '0';
    this.origExpenditure = '0';
    this.origNetAssets = '0';
    this.errors.set({});
    this.hydratedFromImmutableSnapshot.set(false);
    this.markOriginalChanged();
  }

  protected detachLinkedSource(): void {
    this.origSourceContextKey = null;
    this.origSource = 'user-entered';
    this.markOriginalChanged();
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
    const record: OriginalIndividualReturnRecord = {
      id: `orig-${Date.now()}`,
      assessmentYear: this.origAssessmentYear,
      taxpayerName: this.origTaxpayerName,
      taxpayerTin: this.origTaxpayerTin,
      originalReturnRef: this.origReturnRef,
      filedDate: this.origFiledDate,
      source: this.origSource,
      heads: this.parseHeadInputs(this.origHeads),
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
    if (this.origSourceContextKey) {
      const linked = createLinkedRevisionDraftFromLocal(
        window.localStorage,
        this.origSourceContextKey,
        record,
      );
      if (!linked.ok) {
        this.toast.show(
          this.txt('Could not link original draft', 'মূল খসড়া লিঙ্ক করা যায়নি'),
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
        this.txt('Linked revision copy created', 'সংযুক্ত সংশোধনী কপি তৈরি হয়েছে'),
        'success',
        this.txt(
          'An immutable original snapshot was saved alongside a separate editable full copy.',
          'মূল খসড়ার অপরিবর্তনীয় স্ন্যাপশট ও আলাদা সম্পাদনাযোগ্য কপি সংরক্ষিত হয়েছে।',
        ),
      );
      return;
    }
    const draft = createRevisionDraftFromOriginal(record);
    this.errors.set({});
    this.loadDraftIntoEditor(draft, false);
    this.step.set('edit');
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
    this.loadDraftIntoEditor(draft, false);
    this.step.set(draft.status === 'review-confirmed' ? 'confirmed' : 'edit');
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
        res.error ?? this.txt('Could not save draft in browser storage.', 'ব্রাউজারে খসড়া সংরক্ষণ করা যায়নি।'),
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
    const now = new Date();
    const confirmed: IndividualRevisionDraft = {
      ...draft,
      status: 'review-confirmed',
      savedAtIso: now.toISOString(),
      updatedAtLabel: `Confirmed locally at ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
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
      this.txt('Local revision review confirmed', 'স্থানীয় সংশোধনী পর্যালোচনা নিশ্চিত হয়েছে'),
      'success',
      this.txt(
        'Stored locally for review only — no return was submitted to NBR.',
        'শুধুমাত্র পর্যালোচনার জন্য স্থানীয়ভাবে সংরক্ষিত — এনবিআরে জমা দেওয়া হয়নি।',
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
    for (const def of this.headDefs) {
      this.amendedHeads[def.key] = String(draft.amendedHeads[def.key] ?? 0);
    }
    this.amendedTds = String(draft.amendedSourceTaxTds ?? 0);
    this.amendedRebate = String(draft.amendedInvestmentRebateBase ?? 0);
    this.amendedExpenditure = String(draft.amendedExpenditureTotal ?? 0);
    this.amendedNetAssets = String(draft.amendedNetAssetsTotal ?? 0);
    this.dirty.set(markDirty);
    const settled = this.simulatedPayment.getSubmittedOriginal(
      draft.assessmentYear,
      draft.original.taxpayerTin,
    )?.settledAmount ?? 0;
    const revSettled = this.simulatedPayment.getRecord(
      'individual-revised',
      draft.original.taxpayerTin,
      draft.assessmentYear,
      draft.key,
    );
    this.revisedLiabilityEstimate.set(
      revSettled && revSettled.amountDue > 0 ? settled + revSettled.amountDue : settled,
    );
    this.formVersion.update((v) => v + 1);
  }

  private buildDraftFromForm(): IndividualRevisionDraft | null {
    const base = this.activeDraft();
    if (!base) {
      return null;
    }
    return {
      ...base,
      reason: this.amendedReason,
      amendedHeads: this.parseHeadInputs(this.amendedHeads),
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

  private readSavedDrafts(): Readonly<Record<string, IndividualRevisionDraft>> {
    try {
      return loadIndividualRevisionDrafts(window.localStorage);
    } catch {
      return {};
    }
  }

  private readLocalRegularRecords() {
    try {
      return loadLocalIndividualRegularRecords(window.localStorage);
    } catch {
      return [];
    }
  }

  private writeDraft(draft: IndividualRevisionDraft): { ok: boolean; error?: string } {
    try {
      return saveIndividualRevisionDraft(window.localStorage, draft);
    } catch {
      return { ok: false, error: 'Browser storage is unavailable.' };
    }
  }

  protected openRevisionPaymentDialog(): void {
    const draft = this.activeDraft();
    if (!draft) return;
    this.paymentError.set('');
    this.paymentDialogOpen.set(true);
  }

  protected onRevisionPaymentAction(event: {
    outcome: Exclude<SimulatedPaymentOutcome, 'none'>;
    method: SimulatedPaymentMethod;
    amountDue: number;
  }): void {
    const draft = this.activeDraft();
    if (!draft || this.paymentBusy()) return;
    this.paymentBusy.set(true);
    this.paymentError.set('');
    const comp = this.additionalPayableComparison();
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
          'Simulated payment failed. Your revision draft and original return remain intact.',
          'সিমুলেটেড পেমেন্ট ব্যর্থ হয়েছে। আপনার সংশোধনী খসড়া ও মূল রিটার্ন নিরাপদ রয়েছে।',
        ),
      );
    } else if (effectiveOutcome === 'cancelled') {
      this.toast.show(this.txt('Payment cancelled', 'পেমেন্ট বাতিল'), 'info');
      this.paymentDialogOpen.set(false);
    } else {
      this.toast.show(
        effectiveOutcome === 'no-payment-due'
          ? this.txt('No additional payment due recorded', 'অতিরিক্ত কোনো প্রদেয় নেই')
          : this.txt('Additional simulated payment recorded', 'অতিরিক্ত সিমুলেটেড পেমেন্ট সংরক্ষিত হয়েছে'),
        'success',
      );
    }
  }

  protected onRevisionSubmitRequested(_amountDue: number): void {
    const draft = this.buildDraftFromForm();
    if (!draft || this.paymentBusy()) return;
    // Validate the revision draft BEFORE mutating simulated submission state.
    const check = validateIndividualRevisionDraft(draft);
    if (!check.valid) {
      this.errors.set(check.errors);
      this.paymentDialogOpen.set(false);
      this.step.set('edit');
      this.toast.show(
        this.txt('Check revision details', 'সংশোধনের তথ্য যাচাই করুন'),
        'warning',
        this.txt(
          'Provide a revision reason and valid amounts before submitting locally.',
          'স্থানীয়ভাবে দাখিল করার আগে সংশোধনের কারণ এবং সঠিক সংখ্যা প্রদান করুন।',
        ),
      );
      return;
    }
    const comp = this.additionalPayableComparison();
    this.paymentBusy.set(true);
    this.paymentError.set('');
    const res = this.simulatedPayment.submitLocally(
      'individual-revised',
      draft.original.taxpayerTin,
      draft.assessmentYear,
      draft.key,
      comp.additionalDue,
    );
    this.paymentBusy.set(false);
    if (!res.ok) {
      this.paymentError.set(res.error);
      return;
    }
    const now = new Date();
    const confirmed: IndividualRevisionDraft = {
      ...draft,
      status: 'review-confirmed',
      savedAtIso: now.toISOString(),
      updatedAtLabel: `Confirmed locally at ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
    };
    const saveRes = this.writeDraft(confirmed);
    if (!saveRes.ok) {
      this.paymentError.set(
        saveRes.error ?? this.txt('Could not persist revised draft confirmation.', 'সংশোধিত খসড়া নিশ্চিতকরণ সংরক্ষণ করা যায়নি।'),
      );
      return;
    }
    this.activeDraft.set(confirmed);
    this.savedDrafts.set(this.readSavedDrafts());
    this.dirty.set(false);
    this.errors.set({});
    this.step.set('confirmed');
    this.toast.show(
      this.txt('Revised return submitted locally', 'সংশোধিত রিটার্ন স্থানীয়ভাবে দাখিল হয়েছে'),
      'success',
      this.txt(
        'Both original and revised versions are preserved locally (not submitted to NBR).',
        'মূল এবং সংশোধিত উভয় সংস্করণ স্থানীয়ভাবে সংরক্ষিত হয়েছে।',
      ),
    );
  }

  private resumeFromQueryParam(): void {
    try {
      const params = new URLSearchParams(window.location.search);
      const revKey = params.get('revision');
      if (revKey) {
        const existing = this.savedDrafts()[revKey];
        if (existing) {
          this.loadDraftIntoEditor(existing, false);
          this.step.set(existing.status === 'review-confirmed' ? 'confirmed' : 'edit');
          return;
        }
      }
      const year = params.get('year');
      const tin = params.get('tin');
      if (year) {
        const orig = this.simulatedPayment.getSubmittedOriginal(year, tin);
        if (orig) {
          const cleanTin = orig.entityId.replace(/\D/g, '');
          const matchingDraft = Object.values(this.savedDrafts()).find(
            (d) =>
              d.assessmentYear === orig.assessmentYear &&
              d.original.taxpayerTin.replace(/\D/g, '') === cleanTin &&
              (!orig.submissionRef || d.original.originalReturnRef === orig.submissionRef),
          );
          if (matchingDraft) {
            this.loadDraftIntoEditor(matchingDraft, false);
            this.step.set(matchingDraft.status === 'review-confirmed' ? 'confirmed' : 'edit');
            return;
          }
          const matchedLocal = this.localRegularRecords().find(
            (r) => r.assessmentYear === orig.assessmentYear && (!cleanTin || r.taxpayerTin === cleanTin),
          );
          if (matchedLocal) {
            this.applyLocalIndividualDraft(matchedLocal.contextKey);
            this.hydratedFromImmutableSnapshot.set(false);
          } else if (orig.immutableOriginalSnapshot) {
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
            this.origTds = String(snapSummary.tds ?? 0);
            this.origRebate = String(snapSummary.investmentRebateBase ?? 0);
            this.origExpenditure = String(snapSummary.expenditureTotal ?? 0);
            this.origNetAssets = String(snapSummary.netAssetsTotal ?? 0);
            this.hydratedFromImmutableSnapshot.set(true);
          } else {
            this.origAssessmentYear = orig.assessmentYear;
            this.origTaxpayerName = orig.entityName;
            this.origTaxpayerTin = cleanTin;
            this.hydratedFromImmutableSnapshot.set(false);
          }
          if (orig.submissionRef) {
            this.origReturnRef = orig.submissionRef;
          }
          if (orig.submittedAtIso) {
            this.origFiledDate = orig.submittedAtIso.slice(0, 10);
          }
          this.markOriginalChanged();
        }
      }
    } catch {
      // Ignore malformed query string
    }
  }
}
