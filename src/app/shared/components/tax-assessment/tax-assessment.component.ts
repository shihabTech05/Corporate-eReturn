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
  getAssessmentStepMeta,
  isAssessmentDraftDirty,
  validateAssessmentStep,
} from '../../../features/entry/assessment-flow.rules';
import { AppButtonComponent } from '../app-button/app-button.component';
import { AssessmentFieldsetComponent } from '../assessment-fieldset/assessment-fieldset.component';
import { AssessmentStepNavComponent } from '../assessment-step-nav/assessment-step-nav.component';
import type { AssessmentStepNavItem } from '../assessment-step-nav/assessment-step-nav.component';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';
import { DetailDrawerComponent } from '../detail-drawer/detail-drawer.component';
import { HelpTipComponent } from '../help-tip/help-tip.component';
import { ProgressModalComponent } from '../progress-modal/progress-modal.component';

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
    DetailDrawerComponent,
    HelpTipComponent,
    ProgressModalComponent,
  ],
  templateUrl: './tax-assessment.component.html',
  styleUrl: './tax-assessment.component.scss',
})
export class TaxAssessmentComponent implements OnChanges {
  private readonly shell = inject(ShellStateService);
  private readonly toast = inject(ToastService);
  private readonly elRef = inject(ElementRef<HTMLElement>);

  @Input() open = false;
  @Input() presentation: 'panel' | 'modal' | 'inline' = 'panel';
  @Input() showStepNav = false;
  @Input() businessId = '';
  @Input() assessmentYear = '2026-2027';
  @Input() initialStep: 1 | 2 | 3 = 1;
  @Input() returnToReview = false;

  @Output() closed = new EventEmitter<void>();
  @Output() reviewRequested = new EventEmitter<AssessmentDraft>();
  @Output() draftSaved = new EventEmitter<AssessmentDraft>();

  protected readonly stepItems: readonly AssessmentStepNavItem[] = [
    { step: 1, label: 'Assessment Info' },
    { step: 2, label: 'Status of assessee' },
    { step: 3, label: 'Heads of income' },
  ];
  protected readonly statusOptions = ASSESSEE_STATUS_OPTIONS;
  protected readonly locationOptions = LOCATION_OPTIONS;
  protected readonly businessTypeChoices = BUSINESS_TYPE_CHOICES;
  protected readonly incomeHeadOptions = TAXABLE_INCOME_HEADS;
  protected readonly incomeSourceFlagOptions = INCOME_SOURCE_FLAGS;

  protected readonly currentStep = signal<1 | 2 | 3>(1);
  protected readonly periodPreset = signal<'july-june' | 'jan-dec' | 'custom'>('july-june');
  protected readonly incomeFromDate = signal<string>('');
  protected readonly incomeToDate = signal<string>('');
  protected readonly assesseeStatus = signal<string>('Company');
  protected readonly isPublicCompany = signal<boolean>(false);
  protected readonly businessType = signal<BusinessCategory | ''>('');
  protected readonly businessLocation = signal<'City Corporation' | 'EPZ' | 'Others' | ''>(
    'City Corporation',
  );
  protected readonly hasTaxableIncome = signal<'yes' | 'no' | ''>('yes');
  protected readonly incomeHeads = signal<string[]>(['Income from Business']);
  protected readonly incomeSourceFlags = signal<string[]>([]);
  protected readonly incomeSources = signal<string>('');
  protected readonly isFullyTaxExempt = signal<'yes' | 'no' | ''>('no');
  protected readonly taxExemptDescription = signal<string>('');
  protected readonly hasCsrDonation = signal<'yes' | 'no' | ''>('no');
  protected readonly csrDonationDescription = signal<string>('');
  protected readonly errorMap = signal<Record<string, string>>({});
  protected readonly discardConfirmOpen = signal<boolean>(false);
  protected readonly savedAtLabel = signal<string | null>(null);
  private readonly baselineVersion = signal<number>(0);

  private baselineSnapshot: AssessmentFormSnapshot = this.buildSnapshot();

  protected readonly presets = computed(() => deriveAssessmentYearPresets(this.assessmentYear));
  protected readonly stepMeta = computed(() => getAssessmentStepMeta(this.currentStep()));

  protected readonly primaryActionLabel = computed(() => {
    if (this.returnToReview) {
      return 'Save & return to review';
    }
    return this.currentStep() === 3 ? 'Review assessment' : 'Next';
  });

  protected readonly isDirty = computed(() => {
    this.baselineVersion();
    return isAssessmentDraftDirty(this.baselineSnapshot, this.buildSnapshot());
  });

  protected readonly footerStatusText = computed(() => {
    if (this.isDirty()) {
      return 'Unsaved changes';
    }
    return this.savedAtLabel() ?? 'Draft ready';
  });

  ngOnChanges(changes: SimpleChanges): void {
    const openedNow = changes['open']?.currentValue === true;
    const inlineContextChanged =
      this.presentation === 'inline' &&
      (changes['businessId'] || changes['assessmentYear'] || changes['initialStep']);
    if (openedNow || inlineContextChanged) {
      this.hydrateFromStorage();
    }
  }

  private hydrateFromStorage(): void {
    this.errorMap.set({});
    this.discardConfirmOpen.set(false);
    const saved = this.shell.getAssessmentDraft(this.businessId, this.assessmentYear);
    const ayPresets = deriveAssessmentYearPresets(this.assessmentYear);

    if (saved) {
      this.periodPreset.set(saved.periodPreset);
      this.incomeFromDate.set(saved.incomeFromDate);
      this.incomeToDate.set(saved.incomeToDate);
      this.assesseeStatus.set(saved.assesseeStatus);
      this.isPublicCompany.set(saved.assesseeStatus === 'Company' ? saved.isPublicCompany : false);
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
      this.periodPreset.set('july-june');
      this.incomeFromDate.set(ayPresets.julyJune.from);
      this.incomeToDate.set(ayPresets.julyJune.to);
      this.assesseeStatus.set('Company');
      this.isPublicCompany.set(false);
      this.businessLocation.set('City Corporation');
      this.businessType.set('');
      this.hasTaxableIncome.set('yes');
      this.incomeHeads.set(['Income from Business']);
      this.incomeSourceFlags.set([]);
      this.incomeSources.set('');
      this.isFullyTaxExempt.set('no');
      this.taxExemptDescription.set('');
      this.hasCsrDonation.set('no');
      this.csrDonationDescription.set('');
      this.savedAtLabel.set(null);
    }

    this.currentStep.set(this.initialStep);
    this.syncBaseline();
  }

  private syncBaseline(): void {
    this.baselineSnapshot = this.buildSnapshot();
    this.baselineVersion.update((v) => v + 1);
  }

  private buildSnapshot(): AssessmentFormSnapshot {
    return {
      periodPreset: this.periodPreset(),
      incomeFromDate: this.incomeFromDate(),
      incomeToDate: this.incomeToDate(),
      assesseeStatus: this.assesseeStatus(),
      isPublicCompany: this.isPublicCompany(),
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

  private buildDraft(options: {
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
      completed:
        options.completed &&
        !!existing?.completed &&
        !isAssessmentDraftDirty(this.baselineSnapshot, this.buildSnapshot()),
      updatedAtLabel: `Saved at ${formatted}`,
    };
  }

  protected formatDate(iso: string): string {
    return formatReadableDate(iso);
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

  protected selectPreset(preset: 'july-june' | 'jan-dec' | 'custom'): void {
    this.periodPreset.set(preset);
    const p = this.presets();
    if (preset === 'july-june') {
      this.incomeFromDate.set(p.julyJune.from);
      this.incomeToDate.set(p.julyJune.to);
    } else if (preset === 'jan-dec') {
      this.incomeFromDate.set(p.janDec.from);
      this.incomeToDate.set(p.janDec.to);
    }
    this.clearError('incomeFromDate');
    this.clearError('incomeToDate');
  }

  protected onStatusChange(value: string): void {
    this.assesseeStatus.set(value);
    if (value !== 'Company') {
      this.isPublicCompany.set(false);
    }
    this.clearError('assesseeStatus');
  }

  protected setHasTaxableIncome(choice: 'yes' | 'no'): void {
    this.hasTaxableIncome.set(choice);
    if (choice === 'no') {
      this.incomeHeads.set([]);
      this.incomeSourceFlags.set([]);
      this.incomeSources.set('');
      this.clearError('incomeHeads');
    }
    this.clearError('hasTaxableIncome');
  }

  protected toggleIncomeHead(head: string): void {
    const current = this.incomeHeads();
    this.incomeHeads.set(
      current.includes(head) ? current.filter((h) => h !== head) : [...current, head],
    );
    this.clearError('incomeHeads');
  }

  protected toggleIncomeSourceFlag(flag: string): void {
    const current = this.incomeSourceFlags();
    this.incomeSourceFlags.set(
      current.includes(flag) ? current.filter((f) => f !== flag) : [...current, flag],
    );
    this.clearError('incomeHeads');
  }

  protected clearError(key: string): void {
    const next = { ...this.errorMap() };
    delete next[key];
    this.errorMap.set(next);
  }

  protected jumpToStep(target: number): void {
    if (target !== 1 && target !== 2 && target !== 3) {
      return;
    }
    if (target === this.currentStep()) {
      return;
    }
    if (target < this.currentStep()) {
      this.errorMap.set({});
      this.currentStep.set(target);
      return;
    }
    for (let s = this.currentStep(); s < target; s++) {
      if (!this.runStepValidation(s as 1 | 2 | 3)) {
        this.currentStep.set(s as 1 | 2 | 3);
        return;
      }
    }
    this.currentStep.set(target);
  }

  protected onBackAction(): void {
    if (this.currentStep() === 1 || this.returnToReview) {
      this.requestClose();
      return;
    }
    this.errorMap.set({});
    this.currentStep.update((s) => (s === 3 ? 2 : 1));
  }

  protected saveDraftOnly(): void {
    const existing = this.shell.getAssessmentDraft(this.businessId, this.assessmentYear);
    const step = this.currentStep();
    const draft = this.buildDraft({
      completed: !!existing?.completed,
      reviewReady: !!existing?.reviewReady && !this.hasInvalidCurrentStep(),
      lastCompletedStep: step,
    });
    const res = this.shell.saveAssessmentDraft(draft);
    if (res.ok) {
      this.savedAtLabel.set(draft.updatedAtLabel);
      this.syncBaseline();
      this.draftSaved.emit(draft);
      this.toast.show(
        'Assessment draft saved',
        'success',
        'Your answers are saved in local browser storage. Continue editing when ready.',
      );
    } else {
      this.toast.show(
        'Storage warning',
        'warning',
        res.error ?? 'Could not save assessment draft. Changes remain in memory for this session.',
      );
    }
  }

  protected onPrimaryAction(): void {
    const step = this.currentStep();
    if (!this.runStepValidation(step)) {
      return;
    }

    if (this.returnToReview) {
      const existing = this.shell.getAssessmentDraft(this.businessId, this.assessmentYear);
      const draft = this.buildDraft({
        completed: !!existing?.completed,
        reviewReady: true,
        lastCompletedStep: 3,
      });
      const res = this.shell.saveAssessmentDraft(draft);
      if (!res.ok) {
        this.toast.show(
          'Storage warning',
          'warning',
          res.error ?? 'Could not save changes to browser storage. Please retry.',
        );
        return;
      }
      this.savedAtLabel.set(draft.updatedAtLabel);
      this.syncBaseline();
      this.reviewRequested.emit(draft);
      return;
    }

    const nextReviewReady = step === 3;
    const draft = this.buildDraft({
      completed: false,
      reviewReady: nextReviewReady,
      lastCompletedStep: step,
    });
    const res = this.shell.saveAssessmentDraft(draft);
    if (!res.ok) {
      this.toast.show(
        'Storage warning',
        'warning',
        res.error ?? 'Could not save assessment progress to browser storage. Please retry.',
      );
      return;
    }
    this.savedAtLabel.set(draft.updatedAtLabel);
    this.syncBaseline();

    if (step < 3) {
      this.errorMap.set({});
      this.currentStep.set((step + 1) as 1 | 2 | 3);
    } else {
      this.reviewRequested.emit(draft);
    }
  }

  protected requestClose(): void {
    if (isAssessmentDraftDirty(this.baselineSnapshot, this.buildSnapshot())) {
      this.discardConfirmOpen.set(true);
      return;
    }
    this.closed.emit();
  }

  protected confirmDiscard(): void {
    this.discardConfirmOpen.set(false);
    this.closed.emit();
  }

  private hasInvalidCurrentStep(): boolean {
    return Object.keys(validateAssessmentStep(this.currentStep(), this.buildSnapshot())).length > 0;
  }

  private runStepValidation(step: 1 | 2 | 3): boolean {
    const errors = validateAssessmentStep(step, this.buildSnapshot());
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
}
