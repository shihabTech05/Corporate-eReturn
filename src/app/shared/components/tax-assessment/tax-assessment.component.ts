import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AssessmentDraft, ShellStateService } from '../../../core/state/shell-state.service';
import { ToastService } from '../../../core/state/toast.service';
import { deriveAssessmentYearPresets } from '../../../core/state/workspace-slice.rules';
import type { BusinessCategory } from '../../../features/business/business.models';
import {
  ASSESSEE_STATUS_OPTIONS,
  AssessmentFormSnapshot,
  BUSINESS_TYPE_CHOICES,
  INCOME_SOURCE_FLAGS,
  LOCATION_OPTIONS,
  TAXABLE_INCOME_HEADS,
  formatReadableDate,
  getCompletedCorporateAssessmentSteps,
  getMaxReachableCorporateAssessmentStep,
  getPeriodPresetLabel,
  isAssessmentDraftDirty,
  isCorporateAssessmentStepComplete,
  isCorporateStatusSectionReady,
  isCorporateTaxableStageReady,
  validateAssessmentStep,
} from '../../../features/entry/assessment-flow.rules';
import {
  INDIVIDUAL_INCOME_HEAD_DEFS,
  IndividualIncomeHeadKey,
} from '../../../features/individual-return/individual-revised-return.rules';
import {
  INDIVIDUAL_COUNTRY_OPTIONS,
  INDIVIDUAL_IT10B_QUESTIONS,
  INDIVIDUAL_LOCATION_OPTIONS,
  IndividualAssessmentFormState,
  IndividualIncomePeriodType,
  IndividualRegularLandingStep,
  IndividualResidentStatus,
  areCoreStep3DeclarationsAnswered,
  areIndividualStep2ResidencyComplete,
  commitIndividualAssessmentToStorage,
  computeIndividualPeriodDates,
  createDefaultIndividualAssessmentForm,
  evaluateIndividualIt10bSummary,
  formatIndividualDisplayDate,
  getCompletedIndividualAssessmentSteps,
  getMaxReachableIndividualAssessmentStep,
  hydrateIndividualAssessmentFromStorage,
  isIndividualAssessmentStepComplete,
  isIndividualStep3TaxableComplete,
  validateIndividualAssessmentStep,
} from '../../../features/individual-return/individual-assessment-modal/individual-assessment-modal.rules';
import { AppButtonComponent } from '../app-button/app-button.component';
import { AssessmentFieldsetComponent } from '../assessment-fieldset/assessment-fieldset.component';
import {
  AssessmentStepNavComponent,
  AssessmentStepNavItem,
} from '../assessment-step-nav/assessment-step-nav.component';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';
import { HelpTipComponent } from '../help-tip/help-tip.component';
import { maskTin } from '../main-nav/main-nav.rules';
import { ProgressModalComponent } from '../progress-modal/progress-modal.component';
import { ValidationMessageComponent } from '../validation-message/validation-message.component';

export type TaxAssessmentMode = 'corporate' | 'individual';

@Component({
  selector: 'er-tax-assessment',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppButtonComponent,
    AssessmentFieldsetComponent,
    AssessmentStepNavComponent,
    ConfirmDialogComponent,
    HelpTipComponent,
    ProgressModalComponent,
    ValidationMessageComponent,
  ],
  templateUrl: './tax-assessment.component.html',
  styleUrl: './tax-assessment.component.scss',
})
export class TaxAssessmentComponent implements OnChanges {
  private readonly shell = inject(ShellStateService);
  private readonly toast = inject(ToastService);
  private readonly elRef = inject(ElementRef<HTMLElement>);
  protected readonly maskTin = maskTin;

  @Input() mode: TaxAssessmentMode = 'corporate';
  @Input() open = false;
  @Input() presentation: 'modal' | 'panel' | 'inline' = 'modal';
  @Input() showStepNav = true;
  @Input() businessId = '';
  @Input() assessmentYear = '2026-2027';
  @Input() initialStep: 1 | 2 | 3 = 1;
  @Input() returnToReview = false;

  // Individual mode inputs
  @Input() activeTin: string | null = null;
  @Input() defaultTaxpayerName = '';

  @Output() readonly closed = new EventEmitter<void>();
  @Output() readonly reviewRequested = new EventEmitter<AssessmentDraft>();
  @Output() readonly corporateConfirmed = new EventEmitter<AssessmentDraft>();
  @Output() readonly draftSaved = new EventEmitter<AssessmentDraft>();
  @Output() readonly individualCompleted = new EventEmitter<{
    readonly contextKey: string;
    readonly landingStep: IndividualRegularLandingStep;
    readonly tin: string | null;
  }>();

  // Corporate option lists
  protected readonly statusOptions = ASSESSEE_STATUS_OPTIONS;
  protected readonly corporateLocationOptions = LOCATION_OPTIONS;
  protected readonly businessTypeChoices = BUSINESS_TYPE_CHOICES;
  protected readonly corporateIncomeHeadOptions = TAXABLE_INCOME_HEADS;
  protected readonly incomeSourceFlagOptions = INCOME_SOURCE_FLAGS;

  // Individual option lists
  protected readonly individualHeadDefs = INDIVIDUAL_INCOME_HEAD_DEFS;
  protected readonly individualLocationOptions = INDIVIDUAL_LOCATION_OPTIONS;
  protected readonly countryOptions = INDIVIDUAL_COUNTRY_OPTIONS;
  protected readonly it10bQuestions = INDIVIDUAL_IT10B_QUESTIONS;

  protected readonly periodChoices: ReadonlyArray<{
    readonly value: IndividualIncomePeriodType;
    readonly corpValue: 'july-june' | 'jan-dec' | 'custom';
    readonly label: string;
    readonly tip: string;
  }> = [
    {
      value: 'July-June',
      corpValue: 'july-june',
      label: 'July- June',
      tip: 'Standard fiscal income year in Bangladesh (1 July to 30 June).',
    },
    {
      value: 'January-December',
      corpValue: 'jan-dec',
      label: 'January- December',
      tip: 'Calendar income year (1 January to 31 December).',
    },
    {
      value: 'Custom',
      corpValue: 'custom',
      label: 'Custom',
      tip: 'Choose custom start and end dates for a transitional period.',
    },
  ];

  // Shared modal navigation state (Steps 1-3 + Step 4 Review)
  protected readonly currentStep = signal<1 | 2 | 3 | 4>(1);
  protected readonly errorMap = signal<Record<string, string>>({});
  protected readonly discardConfirmOpen = signal<boolean>(false);

  // Corporate signals
  protected readonly periodPreset = signal<'july-june' | 'jan-dec' | 'custom' | ''>('');
  protected readonly incomeFromDate = signal<string>('');
  protected readonly incomeToDate = signal<string>('');
  protected readonly assesseeStatus = signal<string>('');
  protected readonly companyTypeChoice = signal<'public' | 'private' | ''>('');
  protected readonly isPublicCompany = signal<boolean>(false);
  protected readonly businessType = signal<BusinessCategory | ''>('');
  protected readonly businessLocation = signal<'City Corporation' | 'EPZ' | 'Others' | ''>('');
  protected readonly hasTaxableIncome = signal<'yes' | 'no' | ''>('');
  protected readonly incomeHeads = signal<string[]>([]);
  protected readonly incomeSourceFlags = signal<string[]>([]);
  protected readonly incomeSources = signal<string>('');
  protected readonly isFullyTaxExempt = signal<'yes' | 'no' | ''>('');
  protected readonly taxExemptDescription = signal<string>('');
  protected readonly hasCsrDonation = signal<'yes' | 'no' | ''>('');
  protected readonly csrDonationDescription = signal<string>('');
  protected readonly savedAtLabel = signal<string | null>(null);
  private readonly baselineVersion = signal<number>(0);
  private baselineSnapshot: AssessmentFormSnapshot = this.buildCorporateSnapshot();

  // Individual form state
  protected readonly indFormVersion = signal<number>(0);
  protected readonly indDirty = signal<boolean>(false);
  protected indForm: IndividualAssessmentFormState = createDefaultIndividualAssessmentForm('2026-2027');

  protected readonly presets = computed(() => deriveAssessmentYearPresets(this.assessmentYear));

  protected readonly stepItems = computed<readonly AssessmentStepNavItem[]>(() => {
    if (this.mode === 'individual') {
      return [
        { step: 1, label: 'Assessment Info', ariaLabel: 'Step 1: Assessment Info' },
        { step: 2, label: 'Taxpayer & Status', ariaLabel: 'Step 2: Taxpayer & Status' },
        { step: 3, label: 'Heads of income', ariaLabel: 'Step 3: Heads of income' },
      ];
    }
    return [
      { step: 1, label: 'Assessment Info', ariaLabel: 'Step 1: Assessment Info' },
      { step: 2, label: 'Status of assessee', ariaLabel: 'Step 2: Status of assessee' },
      { step: 3, label: 'Heads of income', ariaLabel: 'Step 3: Heads of income' },
    ];
  });

  protected readonly modalTitle = computed(() =>
    this.currentStep() === 4 ? 'Review Tax Assessment' : 'Tax Assessment',
  );

  protected readonly currentStepLabel = computed(() => {
    const step = this.currentStep();
    if (step === 1) return 'Assessment Info';
    if (step === 2) return this.mode === 'individual' ? 'Taxpayer & Status' : 'Status of assessee';
    if (step === 3) return 'Heads of income';
    return 'Review & Confirm';
  });

  protected readonly modalSubtitle = computed(() => {
    const stepPrefix = `Step ${this.currentStep()} of 4 · ${this.currentStepLabel()}`;
    if (this.mode === 'individual') {
      this.indFormVersion();
      return `${stepPrefix} · Individual · AY ${this.indForm.year || this.assessmentYear}`;
    }
    const biz = this.shell.activeBusinessName().trim();
    const prefix = biz && biz !== 'No Business Selected' ? biz : 'Corporate';
    return `${stepPrefix} · ${prefix} · AY ${this.assessmentYear}`;
  });

  protected readonly completedSteps = computed<readonly number[]>(() => {
    if (this.mode === 'individual') {
      this.indFormVersion();
      return getCompletedIndividualAssessmentSteps(this.indForm);
    }
    this.corpDependencyTick();
    return getCompletedCorporateAssessmentSteps(this.buildCorporateSnapshot());
  });

  protected readonly maxReachableStep = computed<1 | 2 | 3 | 4>(() => {
    if (this.mode === 'individual') {
      this.indFormVersion();
      return getMaxReachableIndividualAssessmentStep(this.indForm);
    }
    this.corpDependencyTick();
    return getMaxReachableCorporateAssessmentStep(this.buildCorporateSnapshot());
  });

  protected readonly canAdvanceCurrentStep = computed<boolean>(() => {
    const s = this.currentStep();
    if (this.mode === 'individual') {
      this.indFormVersion();
      if (s === 4) {
        return (
          isIndividualAssessmentStepComplete(1, this.indForm) &&
          isIndividualAssessmentStepComplete(2, this.indForm) &&
          isIndividualAssessmentStepComplete(3, this.indForm)
        );
      }
      return isIndividualAssessmentStepComplete(s, this.indForm);
    }

    const snap = this.buildCorporateSnapshot();
    this.corpDependencyTick();
    if (s === 4) {
      return (
        isCorporateAssessmentStepComplete(1, snap) &&
        isCorporateAssessmentStepComplete(2, snap) &&
        isCorporateAssessmentStepComplete(3, snap)
      );
    }
    return isCorporateAssessmentStepComplete(s, snap);
  });

  // Corporate progressive flags
  protected readonly corpStatusReady = computed<boolean>(() => {
    this.corpDependencyTick();
    return isCorporateStatusSectionReady(this.buildCorporateSnapshot());
  });

  protected readonly corpTaxableReady = computed<boolean>(() => {
    this.corpDependencyTick();
    return isCorporateTaxableStageReady(this.buildCorporateSnapshot());
  });

  // Individual progressive flags
  protected readonly indResidencyReady = computed<boolean>(() => {
    this.indFormVersion();
    return areIndividualStep2ResidencyComplete(this.indForm);
  });

  protected readonly indTaxableReady = computed<boolean>(() => {
    this.indFormVersion();
    return isIndividualStep3TaxableComplete(this.indForm);
  });

  protected readonly indCoreStep3Ready = computed<boolean>(() => {
    this.indFormVersion();
    return areCoreStep3DeclarationsAnswered(this.indForm);
  });

  protected readonly indIt10bSummary = computed(() => {
    this.indFormVersion();
    return evaluateIndividualIt10bSummary(this.indForm);
  });

  protected readonly primaryActionLabel = computed(() => {
    if (this.mode === 'corporate' && this.returnToReview) {
      return 'Save & return to review';
    }
    if (this.currentStep() === 4) {
      return this.mode === 'individual'
        ? 'Save & Start Regular eReturn'
        : 'Save & Start Tax Assessment';
    }
    return 'Save & Go to Next Step';
  });

  protected readonly isDirty = computed(() => {
    if (this.mode === 'individual') {
      return this.indDirty();
    }
    this.baselineVersion();
    this.corpDependencyTick();
    return isAssessmentDraftDirty(this.baselineSnapshot, this.buildCorporateSnapshot());
  });

  ngOnChanges(changes: SimpleChanges): void {
    const openedNow = changes['open']?.currentValue === true;
    const inlineContextChanged =
      this.presentation === 'inline' &&
      (changes['mode'] ||
        changes['businessId'] ||
        changes['assessmentYear'] ||
        changes['initialStep'] ||
        changes['activeTin']);
    if (openedNow || inlineContextChanged) {
      this.hydrateFromStorage();
    }
  }

  private corpDependencyTick(): void {
    this.periodPreset();
    this.incomeFromDate();
    this.incomeToDate();
    this.assesseeStatus();
    this.companyTypeChoice();
    this.isPublicCompany();
    this.businessLocation();
    this.businessType();
    this.hasTaxableIncome();
    this.incomeHeads();
    this.incomeSourceFlags();
    this.incomeSources();
    this.isFullyTaxExempt();
    this.taxExemptDescription();
    this.hasCsrDonation();
    this.csrDonationDescription();
  }

  private hydrateFromStorage(): void {
    this.errorMap.set({});
    this.discardConfirmOpen.set(false);

    if (this.mode === 'individual') {
      this.currentStep.set(1);
      this.indDirty.set(false);
      if (typeof window === 'undefined') {
        this.indForm = createDefaultIndividualAssessmentForm(this.assessmentYear, {
          taxpayerName: this.defaultTaxpayerName,
          tin: this.activeTin,
        });
      } else {
        const hydrated = hydrateIndividualAssessmentFromStorage(
          window.localStorage,
          this.assessmentYear,
          {
            taxpayerName: this.defaultTaxpayerName,
            tin: this.activeTin,
          },
        );
        this.indForm = {
          ...hydrated.form,
          heads: [...hydrated.form.heads],
        };
      }
      this.indFormVersion.update((v) => v + 1);
      return;
    }

    const saved = this.shell.getAssessmentDraft(this.businessId, this.assessmentYear);
    if (saved) {
      this.periodPreset.set(saved.periodPreset);
      this.incomeFromDate.set(saved.incomeFromDate);
      this.incomeToDate.set(saved.incomeToDate);
      this.assesseeStatus.set(saved.assesseeStatus);
      const isPub = saved.assesseeStatus === 'Company' ? saved.isPublicCompany : false;
      this.isPublicCompany.set(isPub);
      this.companyTypeChoice.set(
        saved.assesseeStatus === 'Company' ? (isPub ? 'public' : 'private') : '',
      );
      this.businessLocation.set(saved.businessLocation);
      this.businessType.set(saved.businessType ?? '');
      this.hasTaxableIncome.set(saved.hasTaxableIncome);
      this.incomeHeads.set([...saved.incomeHeads]);
      this.incomeSourceFlags.set([...(saved.incomeSourceFlags ?? [])]);
      this.incomeSources.set(saved.incomeSources ?? '');
      this.isFullyTaxExempt.set(saved.isFullyTaxExempt);
      this.taxExemptDescription.set(saved.taxExemptDescription ?? '');
      this.hasCsrDonation.set(saved.hasCsrDonation);
      this.csrDonationDescription.set(saved.csrDonationDescription ?? '');
      this.savedAtLabel.set(saved.updatedAtLabel || null);
    } else {
      // Fresh progressive corporate draft: all options start unselected
      this.periodPreset.set('');
      this.incomeFromDate.set('');
      this.incomeToDate.set('');
      this.assesseeStatus.set('');
      this.companyTypeChoice.set('');
      this.isPublicCompany.set(false);
      this.businessLocation.set('');
      this.businessType.set('');
      this.hasTaxableIncome.set('');
      this.incomeHeads.set([]);
      this.incomeSourceFlags.set([]);
      this.incomeSources.set('');
      this.isFullyTaxExempt.set('');
      this.taxExemptDescription.set('');
      this.hasCsrDonation.set('');
      this.csrDonationDescription.set('');
      this.savedAtLabel.set(null);
    }

    this.currentStep.set(this.initialStep);
    this.syncCorporateBaseline();
  }

  private syncCorporateBaseline(): void {
    this.baselineSnapshot = this.buildCorporateSnapshot();
    this.baselineVersion.update((v) => v + 1);
  }

  private buildCorporateSnapshot(): AssessmentFormSnapshot {
    return {
      periodPreset: this.periodPreset(),
      incomeFromDate: this.incomeFromDate(),
      incomeToDate: this.incomeToDate(),
      assesseeStatus: this.assesseeStatus(),
      isPublicCompany: this.isPublicCompany(),
      companyTypeSelected:
        this.assesseeStatus() === 'Company' ? this.companyTypeChoice() !== '' : true,
      businessLocation: this.businessLocation(),
      businessType: this.businessType(),
      hasTaxableIncome: this.hasTaxableIncome(),
      incomeHeads: [...this.incomeHeads()],
      incomeSourceFlags: [...this.incomeSourceFlags()],
      incomeSources: this.incomeSources(),
      isFullyTaxExempt: this.isFullyTaxExempt(),
      taxExemptDescription: this.taxExemptDescription(),
      hasCsrDonation: this.hasCsrDonation(),
      csrDonationDescription: this.csrDonationDescription(),
    };
  }

  private buildCorporateDraft(options: {
    readonly completed: boolean;
    readonly reviewReady: boolean;
    readonly lastCompletedStep: 1 | 2 | 3;
  }): AssessmentDraft {
    const existing = this.shell.getAssessmentDraft(this.businessId, this.assessmentYear);
    const now = new Date();
    const formatted = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return {
      businessId: this.businessId,
      assessmentYear: this.assessmentYear,
      periodPreset: this.periodPreset(),
      incomeFromDate: this.incomeFromDate().trim(),
      incomeToDate: this.incomeToDate().trim(),
      assesseeStatus: this.assesseeStatus(),
      isPublicCompany: this.assesseeStatus() === 'Company' ? this.isPublicCompany() : false,
      businessLocation: this.businessLocation(),
      businessType: this.businessType(),
      appliedBusinessType: existing?.appliedBusinessType,
      hasTaxableIncome: this.hasTaxableIncome(),
      incomeHeads: [...this.incomeHeads()],
      incomeSourceFlags: [...this.incomeSourceFlags()],
      incomeSources: this.incomeSources().trim(),
      isFullyTaxExempt: this.isFullyTaxExempt(),
      taxExemptDescription: this.taxExemptDescription().trim(),
      hasCsrDonation: this.hasCsrDonation(),
      csrDonationDescription: this.csrDonationDescription().trim(),
      lastCompletedStep: options.lastCompletedStep,
      reviewReady: options.reviewReady,
      completed: options.completed,
      updatedAtLabel: `Saved at ${formatted}`,
    };
  }

  // Corporate change handlers
  protected selectCorporatePreset(preset: 'july-june' | 'jan-dec' | 'custom'): void {
    this.periodPreset.set(preset);
    const p = this.presets();
    if (preset === 'july-june') {
      this.incomeFromDate.set(p.julyJune.from);
      this.incomeToDate.set(p.julyJune.to);
    } else if (preset === 'jan-dec') {
      this.incomeFromDate.set(p.janDec.from);
      this.incomeToDate.set(p.janDec.to);
    }
    this.clearError('periodPreset');
    this.clearError('incomeFromDate');
    this.clearError('incomeToDate');
  }

  protected onCorporateStatusChange(value: string): void {
    this.assesseeStatus.set(value);
    if (value !== 'Company') {
      this.companyTypeChoice.set('');
      this.isPublicCompany.set(false);
    }
    if (!value) {
      this.businessLocation.set('');
      this.businessType.set('');
    }
    this.clearError('assesseeStatus');
    this.clearError('companyType');
  }

  protected onCorporateCompanyTypeChange(value: '' | 'public' | 'private'): void {
    this.companyTypeChoice.set(value);
    this.isPublicCompany.set(value === 'public');
    this.clearError('companyType');
  }

  protected setCorporateTaxableIncome(choice: 'yes' | 'no'): void {
    this.hasTaxableIncome.set(choice);
    if (choice === 'no') {
      this.incomeHeads.set([]);
      this.incomeSourceFlags.set([]);
      this.incomeSources.set('');
      this.clearError('incomeHeads');
    }
    this.clearError('hasTaxableIncome');
  }

  protected toggleCorporateIncomeHead(head: string): void {
    const current = this.incomeHeads();
    this.incomeHeads.set(
      current.includes(head) ? current.filter((h) => h !== head) : [...current, head],
    );
    this.clearError('incomeHeads');
  }

  protected toggleCorporateSourceFlag(flag: string): void {
    const current = this.incomeSourceFlags();
    this.incomeSourceFlags.set(
      current.includes(flag) ? current.filter((f) => f !== flag) : [...current, flag],
    );
    this.clearError('incomeHeads');
  }

  // Individual change handlers
  protected markIndDirty(): void {
    this.indDirty.set(true);
    this.errorMap.set({});
    this.indFormVersion.update((v) => v + 1);
  }

  protected onIndPeriodChange(period: IndividualIncomePeriodType): void {
    this.indForm.period = period;
    const dates = computeIndividualPeriodDates(
      this.indForm.year,
      period,
      this.indForm.from,
      this.indForm.to,
    );
    this.indForm.from = dates.from;
    this.indForm.to = dates.to;
    this.markIndDirty();
  }

  protected onIndResidentChange(resident: '' | IndividualResidentStatus): void {
    this.indForm.resident = resident;
    if (resident === 'Resident') {
      this.indForm.country = '';
      this.indForm.nonResidentNationality = '';
    } else if (resident === 'Non Resident') {
      this.indForm.location = '';
      this.indForm.foreign = false;
    } else {
      this.indForm.location = '';
      this.indForm.country = '';
      this.indForm.nonResidentNationality = '';
    }
    this.markIndDirty();
  }

  protected onIndTaxableChange(choice: 'Yes' | 'No'): void {
    this.indForm.taxable = choice;
    if (choice === 'No') {
      this.indForm.heads = [];
      this.indForm.firm = false;
      this.indForm.aop = false;
      this.indForm.spouseMinor = false;
      this.indForm.foreign = false;
      this.indForm.voluntary = false;
    }
    this.markIndDirty();
  }

  protected isIndHeadSelected(key: IndividualIncomeHeadKey): boolean {
    return this.indForm.heads.includes(key);
  }

  protected toggleIndHead(key: IndividualIncomeHeadKey): void {
    if (this.indForm.taxable !== 'Yes') {
      return;
    }
    if (this.indForm.heads.includes(key)) {
      this.indForm.heads = this.indForm.heads.filter((k) => k !== key);
    } else {
      this.indForm.heads = [...this.indForm.heads, key];
    }
    this.markIndDirty();
  }

  // Navigation & actions
  protected clearError(key: string): void {
    const next = { ...this.errorMap() };
    delete next[key];
    this.errorMap.set(next);
  }

  protected jumpToStep(step: number): void {
    const target = (step === 2 ? 2 : step === 3 ? 3 : 1) as 1 | 2 | 3;
    const maxStep = this.maxReachableStep();
    if (target > maxStep) {
      return;
    }
    this.errorMap.set({});
    this.currentStep.set(target);
  }

  protected editFromReview(step: 1 | 2 | 3): void {
    this.errorMap.set({});
    this.currentStep.set(step);
  }

  protected onBackAction(): void {
    const step = this.currentStep();
    if (step > 1) {
      this.errorMap.set({});
      this.currentStep.set((step - 1) as 1 | 2 | 3);
      return;
    }
    this.requestClose();
  }

  protected onPrimaryAction(): void {
    const step = this.currentStep();
    if (this.mode === 'individual') {
      this.handleIndividualPrimary(step);
      return;
    }
    this.handleCorporatePrimary(step);
  }

  private handleIndividualPrimary(step: 1 | 2 | 3 | 4): void {
    if (step < 4) {
      const check = validateIndividualAssessmentStep(step as 1 | 2 | 3, this.indForm);
      if (!check.valid) {
        this.errorMap.set({ ...check.errors });
        return;
      }
      if (typeof window !== 'undefined') {
        commitIndividualAssessmentToStorage(window.localStorage, this.indForm, {
          saveAsDraftOnly: true,
        });
      }
      this.errorMap.set({});
      this.currentStep.set((step + 1) as 2 | 3 | 4);
      return;
    }

    for (const s of [1, 2, 3] as const) {
      const fullCheck = validateIndividualAssessmentStep(s, this.indForm);
      if (!fullCheck.valid) {
        this.currentStep.set(s);
        this.errorMap.set({ ...fullCheck.errors });
        return;
      }
    }

    if (typeof window === 'undefined') {
      return;
    }
    const res = commitIndividualAssessmentToStorage(window.localStorage, this.indForm, {
      saveAsDraftOnly: false,
    });
    if (!res.ok || !res.contextKey || !res.landingStep) {
      this.toast.show(
        'Could not save assessment',
        'danger',
        res.error ?? 'Please try saving again.',
      );
      return;
    }
    this.indDirty.set(false);
    const cleanTin = this.indForm.tin.replace(/\D/g, '');
    this.individualCompleted.emit({
      contextKey: res.contextKey,
      landingStep: res.landingStep,
      tin: cleanTin.length === 12 ? cleanTin : this.activeTin,
    });
  }

  private handleCorporatePrimary(step: 1 | 2 | 3 | 4): void {
    if (step < 4) {
      if (!this.runCorporateStepValidation(step as 1 | 2 | 3)) {
        return;
      }

      if (this.returnToReview) {
        const existing = this.shell.getAssessmentDraft(this.businessId, this.assessmentYear);
        const draft = this.buildCorporateDraft({
          completed:
            !!existing?.completed &&
            !isAssessmentDraftDirty(this.baselineSnapshot, this.buildCorporateSnapshot()),
          reviewReady: true,
          lastCompletedStep: 3,
        });
        const res = this.shell.saveAssessmentDraft(draft);
        if (!res.ok) {
          this.toast.show(
            'Storage warning',
            'warning',
            res.error ?? 'Could not save changes. Please retry.',
          );
          return;
        }
        this.savedAtLabel.set(draft.updatedAtLabel);
        this.syncCorporateBaseline();
        this.reviewRequested.emit(draft);
        return;
      }

      const draft = this.buildCorporateDraft({
        completed: false,
        reviewReady: step === 3,
        lastCompletedStep: step as 1 | 2 | 3,
      });
      const res = this.shell.saveAssessmentDraft(draft);
      if (!res.ok) {
        this.toast.show(
          'Storage warning',
          'warning',
          res.error ?? 'Could not save assessment progress. Please retry.',
        );
        return;
      }
      this.savedAtLabel.set(draft.updatedAtLabel);
      this.syncCorporateBaseline();
      this.errorMap.set({});
      this.currentStep.set((step + 1) as 2 | 3 | 4);
      return;
    }

    // Final confirmation on Corporate Review step (Step 4)
    for (const s of [1, 2, 3] as const) {
      if (!this.runCorporateStepValidation(s)) {
        this.currentStep.set(s);
        return;
      }
    }
    const confirmedDraft = this.buildCorporateDraft({
      completed: true,
      reviewReady: true,
      lastCompletedStep: 3,
    });
    const res = this.shell.saveAssessmentDraft(confirmedDraft);
    if (!res.ok) {
      this.toast.show(
        'Storage warning',
        'warning',
        res.error ?? 'Could not save assessment. Please retry.',
      );
      return;
    }
    this.savedAtLabel.set(confirmedDraft.updatedAtLabel);
    this.syncCorporateBaseline();
    this.corporateConfirmed.emit(confirmedDraft);
  }

  protected requestClose(): void {
    if (this.mode === 'corporate' && this.isDirty()) {
      this.discardConfirmOpen.set(true);
      return;
    }
    this.closed.emit();
  }

  protected confirmDiscard(): void {
    this.discardConfirmOpen.set(false);
    this.closed.emit();
  }

  private runCorporateStepValidation(step: 1 | 2 | 3): boolean {
    const errors = validateAssessmentStep(step, this.buildCorporateSnapshot());
    this.errorMap.set(errors);
    const firstKey = Object.keys(errors)[0];
    if (!firstKey) {
      return true;
    }
    queueMicrotask(() => {
      const selectors: Record<string, string> = {
        incomeFromDate: '#er-ap-from',
        incomeToDate: '#er-ap-to',
        assesseeStatus: '#er-ap-status',
        companyType: '#er-ap-company-type',
        businessLocation: '#er-ap-location input[type="radio"]',
        businessType: '#er-ap-business-type input[type="radio"]',
        hasTaxableIncome: '#er-ap-taxable-radios input[type="radio"]',
        incomeHeads: '#er-ap-heads-group input[type="checkbox"]',
        isFullyTaxExempt: '#er-ap-exempt-radios input[type="radio"]',
        hasCsrDonation: '#er-ap-csr-radios input[type="radio"]',
      };
      const sel = selectors[firstKey];
      const target = sel
        ? (this.elRef.nativeElement.querySelector(sel) as HTMLElement | null)
        : null;
      target?.focus();
    });
    return false;
  }

  // Formatting & Review display helpers
  protected formatCorporateDate(iso: string): string {
    return formatReadableDate(iso);
  }

  protected corporatePresetLabel(preset: 'july-june' | 'jan-dec' | 'custom' | ''): string {
    return getPeriodPresetLabel(preset);
  }

  protected formatIndDate(iso: string): string {
    return formatIndividualDisplayDate(iso);
  }

  protected locationHelpText(location: 'City Corporation' | 'EPZ' | 'Others'): string {
    switch (location) {
      case 'City Corporation':
        return 'Registered office or primary operations inside a City Corporation area.';
      case 'EPZ':
        return 'Located within an Export Processing Zone under BEPZA.';
      default:
        return 'Municipality, Pourashava, or other areas outside City Corporation / EPZ.';
    }
  }

  protected incomeHeadHelpText(head: string): string {
    const map: Record<string, string> = {
      'Income from Rent': 'Rental income from house property or commercial premises.',
      'Income from Agriculture': 'Income derived from agricultural operations and produce.',
      'Income from Business': 'Profits and gains from regular business or profession.',
      'Capital Gains': 'Gains arising from transfer of capital assets or shares.',
      'Income from Financial Assets': 'Interest, profit, dividends, and securities returns.',
      'Income from Other Sources': 'Other residual receipts not covered by specific heads.',
    };
    return map[head] ?? 'Statutory taxable head under the Income Tax Act.';
  }

  protected sourceFlagHelpText(flag: string): string {
    if (flag.includes('outside Bangladesh')) {
      return 'Check if the company earned income sourced outside Bangladesh.';
    }
    if (flag.includes('JV')) {
      return 'Check if any income arises from joint venture participation.';
    }
    return 'Check if any income comes from subsidiaries or associated enterprises.';
  }

  protected selectedIndHeadLabels(): string {
    if (!this.indForm.heads.length) return 'None selected';
    return this.indForm.heads
      .map((k) => this.individualHeadDefs.find((d) => d.key === k)?.labelEn ?? k)
      .join(', ');
  }

  protected selectedIndSupplementaryLabels(): string {
    const out: string[] = [];
    if (this.indForm.firm) out.push('Partner of a Firm');
    if (this.indForm.aop) out.push('Member of an AoP');
    if (this.indForm.spouseMinor) out.push('Spouse / Minor Children Income');
    if (this.indForm.resident !== 'Non Resident' && this.indForm.foreign) {
      out.push('Income outside Bangladesh');
    }
    if (this.indForm.voluntary) out.push('Voluntary Disclosure');
    return out.join(', ');
  }

  protected selectedIndCategoryLabels(): string {
    const tags: string[] = [];
    if (this.indForm.womanOrSenior65) tags.push('Woman / Senior (65+)');
    if (this.indForm.freedomFighter) tags.push('Freedom / July Fighter');
    if (this.indForm.disabilityOrThirdGender) tags.push('Disability / Third Gender');
    if (this.indForm.guardianOfDisabled) {
      tags.push(
        `Guardian of Disabled (${Math.max(1, this.indForm.guardianDisabledDependents || 1)})`,
      );
    }
    if (this.indForm.isNewTaxpayer) tags.push('New Taxpayer');
    return tags.length ? tags.join(', ') : 'General Individual';
  }

  protected selectedIt10bLabels(): string {
    const yes = this.it10bQuestions
      .filter((q) => this.indForm[q.key] === 'Yes')
      .map((q) => q.label);
    return yes.length ? yes.join(', ') : 'None triggered';
  }

  protected errorList(): readonly string[] {
    return Object.values(this.errorMap());
  }
}
