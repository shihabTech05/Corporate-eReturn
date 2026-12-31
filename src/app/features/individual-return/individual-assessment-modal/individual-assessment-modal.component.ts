import { CommonModule } from '@angular/common';
import {
  Component,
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
import { ToastService } from '../../../core/state/toast.service';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import {
  AssessmentStepNavComponent,
  AssessmentStepNavItem,
} from '../../../shared/components/assessment-step-nav/assessment-step-nav.component';
import { HelpTipComponent } from '../../../shared/components/help-tip/help-tip.component';
import { ProgressModalComponent } from '../../../shared/components/progress-modal/progress-modal.component';
import {
  INDIVIDUAL_INCOME_HEAD_DEFS,
  IndividualIncomeHeadKey,
} from '../individual-revised-return.rules';
import {
  INDIVIDUAL_COUNTRY_OPTIONS,
  INDIVIDUAL_IT10B_QUESTIONS,
  INDIVIDUAL_LOCATION_OPTIONS,
  IndividualAssessmentFormState,
  IndividualIncomePeriodType,
  IndividualRegularLandingStep,
  IndividualResidentStatus,
  areCoreStep3DeclarationsAnswered,
  commitIndividualAssessmentToStorage,
  computeIndividualPeriodDates,
  createDefaultIndividualAssessmentForm,
  formatIndividualDisplayDate,
  getCompletedIndividualAssessmentSteps,
  getMaxReachableIndividualAssessmentStep,
  hydrateIndividualAssessmentFromStorage,
  isIndividualAssessmentStepComplete,
  validateIndividualAssessmentStep,
} from './individual-assessment-modal.rules';

@Component({
  selector: 'er-individual-assessment-modal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppButtonComponent,
    AssessmentStepNavComponent,
    HelpTipComponent,
    ProgressModalComponent,
  ],
  templateUrl: './individual-assessment-modal.component.html',
  styleUrl: './individual-assessment-modal.component.scss',
})
export class IndividualAssessmentModalComponent implements OnChanges {
  private readonly toast = inject(ToastService);

  @Input() open = false;
  @Input() assessmentYear = '2026-2027';
  @Input() activeTin: string | null = null;
  @Input() defaultTaxpayerName = '';

  @Output() readonly closed = new EventEmitter<void>();
  @Output() readonly completed = new EventEmitter<{
    readonly contextKey: string;
    readonly landingStep: IndividualRegularLandingStep;
    readonly tin: string | null;
  }>();

  protected readonly headDefs = INDIVIDUAL_INCOME_HEAD_DEFS;
  protected readonly locationOptions = INDIVIDUAL_LOCATION_OPTIONS;
  protected readonly countryOptions = INDIVIDUAL_COUNTRY_OPTIONS;
  protected readonly it10bQuestions = INDIVIDUAL_IT10B_QUESTIONS;

  protected readonly periodChoices: ReadonlyArray<{
    readonly value: IndividualIncomePeriodType;
    readonly label: string;
    readonly tip: string;
  }> = [
    {
      value: 'July-June',
      label: 'July- June',
      tip: 'Standard fiscal income year in Bangladesh (1 July to 30 June).',
    },
    {
      value: 'January-December',
      label: 'January- December',
      tip: 'Calendar income year (1 January to 31 December).',
    },
    {
      value: 'Custom',
      label: 'Custom',
      tip: 'Choose custom start and end dates for a transitional period.',
    },
  ];

  protected readonly stepItems: readonly AssessmentStepNavItem[] = [
    { step: 1, label: 'Assessment Info', ariaLabel: 'Step 1: Assessment Info' },
    { step: 2, label: 'Taxpayer & Status', ariaLabel: 'Step 2: Taxpayer & Status' },
    { step: 3, label: 'Heads of income', ariaLabel: 'Step 3: Heads of income' },
  ];

  protected readonly currentStep = signal<1 | 2 | 3 | 4>(1);
  protected readonly hasExistingDraft = signal<boolean>(false);
  protected readonly formVersion = signal<number>(0);
  protected readonly dirty = signal<boolean>(false);
  protected readonly stepErrors = signal<Readonly<Record<string, string>>>({});
  protected form: IndividualAssessmentFormState = createDefaultIndividualAssessmentForm('2026-2027');

  protected readonly modalTitle = computed(() =>
    this.currentStep() === 4 ? 'Review Tax Assessment' : 'Tax Assessment',
  );

  protected readonly completedSteps = computed<readonly number[]>(() => {
    this.formVersion();
    return getCompletedIndividualAssessmentSteps(this.form);
  });

  protected readonly maxReachableStep = computed<1 | 2 | 3 | 4>(() => {
    this.formVersion();
    return getMaxReachableIndividualAssessmentStep(this.form);
  });

  protected readonly canAdvanceCurrentStep = computed<boolean>(() => {
    this.formVersion();
    const s = this.currentStep();
    if (s === 4) {
      return (
        isIndividualAssessmentStepComplete(1, this.form) &&
        isIndividualAssessmentStepComplete(2, this.form) &&
        isIndividualAssessmentStepComplete(3, this.form)
      );
    }
    return isIndividualAssessmentStepComplete(s, this.form);
  });

  protected readonly showIt10bSection = computed<boolean>(() => {
    this.formVersion();
    return areCoreStep3DeclarationsAnswered(this.form);
  });

  protected readonly primaryLabel = computed(() =>
    this.currentStep() === 4 ? 'Save & Start Regular eReturn' : 'Save & Go to Next Step',
  );

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] && this.open) {
      this.hydrate();
    }
  }

  private hydrate(): void {
    this.currentStep.set(1);
    this.stepErrors.set({});
    this.dirty.set(false);
    if (typeof window === 'undefined') {
      this.form = createDefaultIndividualAssessmentForm(this.assessmentYear, {
        taxpayerName: this.defaultTaxpayerName,
        tin: this.activeTin,
      });
      this.hasExistingDraft.set(false);
      this.formVersion.update((v) => v + 1);
      return;
    }
    const hydrated = hydrateIndividualAssessmentFromStorage(
      window.localStorage,
      this.assessmentYear,
      {
        taxpayerName: this.defaultTaxpayerName,
        tin: this.activeTin,
      },
    );
    this.form = {
      ...hydrated.form,
      heads: [...hydrated.form.heads],
    };
    this.hasExistingDraft.set(hydrated.hasExistingDraft);
    this.formVersion.update((v) => v + 1);
  }

  protected markDirty(): void {
    this.dirty.set(true);
    this.stepErrors.set({});
    this.formVersion.update((v) => v + 1);
  }

  protected formatDate(iso: string): string {
    return formatIndividualDisplayDate(iso);
  }

  protected onPeriodChange(period: IndividualIncomePeriodType): void {
    this.form.period = period;
    const dates = computeIndividualPeriodDates(
      this.form.year,
      period,
      this.form.from,
      this.form.to,
    );
    this.form.from = dates.from;
    this.form.to = dates.to;
    this.markDirty();
  }

  protected onResidentChange(resident: '' | IndividualResidentStatus): void {
    this.form.resident = resident;
    if (resident === 'Resident') {
      this.form.country = '';
      this.form.nonResidentNationality = '';
    } else if (resident === 'Non Resident') {
      this.form.location = '';
      this.form.foreign = false;
    } else {
      this.form.location = '';
      this.form.country = '';
      this.form.nonResidentNationality = '';
    }
    this.markDirty();
  }

  protected onTaxableChange(choice: 'Yes' | 'No'): void {
    this.form.taxable = choice;
    if (choice === 'No') {
      this.form.heads = [];
      this.form.firm = false;
      this.form.aop = false;
      this.form.spouseMinor = false;
      this.form.foreign = false;
      this.form.voluntary = false;
    }
    this.markDirty();
  }

  protected isHeadSelected(key: IndividualIncomeHeadKey): boolean {
    return this.form.heads.includes(key);
  }

  protected toggleHead(key: IndividualIncomeHeadKey): void {
    if (this.form.taxable !== 'Yes') {
      return;
    }
    if (this.form.heads.includes(key)) {
      this.form.heads = this.form.heads.filter((k) => k !== key);
    } else {
      this.form.heads = [...this.form.heads, key];
    }
    this.markDirty();
  }

  protected onStepSelect(step: number): void {
    const target = (step === 2 ? 2 : step === 3 ? 3 : 1) as 1 | 2 | 3;
    const maxStep = getMaxReachableIndividualAssessmentStep(this.form);
    if (target > maxStep) {
      return;
    }
    this.stepErrors.set({});
    this.currentStep.set(target);
  }

  protected editFromReview(step: 1 | 2 | 3): void {
    this.stepErrors.set({});
    this.currentStep.set(step);
  }

  protected onBack(): void {
    const step = this.currentStep();
    if (step > 1) {
      this.stepErrors.set({});
      this.currentStep.set((step - 1) as 1 | 2 | 3);
      return;
    }
    this.closed.emit();
  }

  protected onPrimary(): void {
    const step = this.currentStep();
    if (step < 4) {
      const check = validateIndividualAssessmentStep(step as 1 | 2 | 3, this.form);
      if (!check.valid) {
        this.stepErrors.set(check.errors);
        return;
      }
      // Persist progressive draft safely as user moves forward
      if (typeof window !== 'undefined') {
        commitIndividualAssessmentToStorage(window.localStorage, this.form, {
          saveAsDraftOnly: true,
        });
      }
      this.stepErrors.set({});
      this.currentStep.set((step + 1) as 2 | 3 | 4);
      return;
    }

    // Final confirmation on Review step
    for (const s of [1, 2, 3] as const) {
      const fullCheck = validateIndividualAssessmentStep(s, this.form);
      if (!fullCheck.valid) {
        this.currentStep.set(s);
        this.stepErrors.set(fullCheck.errors);
        return;
      }
    }

    if (typeof window === 'undefined') {
      return;
    }
    const res = commitIndividualAssessmentToStorage(window.localStorage, this.form, {
      saveAsDraftOnly: false,
    });
    if (!res.ok || !res.contextKey || !res.landingStep) {
      this.toast.show(
        'Could not save assessment',
        'danger',
        res.error ?? 'Check browser storage and try again.',
      );
      return;
    }
    this.dirty.set(false);
    const cleanTin = this.form.tin.replace(/\D/g, '');
    this.completed.emit({
      contextKey: res.contextKey,
      landingStep: res.landingStep,
      tin: cleanTin.length === 12 ? cleanTin : this.activeTin,
    });
  }

  protected onCancel(): void {
    this.closed.emit();
  }

  protected selectedHeadLabels(): string {
    if (!this.form.heads.length) return 'None selected';
    return this.form.heads
      .map((k) => this.headDefs.find((d) => d.key === k)?.labelEn ?? k)
      .join(', ');
  }

  protected selectedSupplementaryLabels(): string {
    const out: string[] = [];
    if (this.form.firm) out.push('Partner of a Firm');
    if (this.form.aop) out.push('Member of an AoP');
    if (this.form.spouseMinor) out.push('Spouse / Minor Children Income');
    if (this.form.resident !== 'Non Resident' && this.form.foreign) {
      out.push('Income outside Bangladesh');
    }
    if (this.form.voluntary) out.push('Voluntary Disclosure');
    return out.join(', ');
  }

  protected selectedCategoryLabels(): string {
    const tags: string[] = [];
    if (this.form.womanOrSenior65) tags.push('Woman / Senior (65+)');
    if (this.form.freedomFighter) tags.push('Freedom / July Fighter');
    if (this.form.disabilityOrThirdGender) tags.push('Disability / Third Gender');
    if (this.form.guardianOfDisabled) {
      tags.push(`Guardian of Disabled (${Math.max(1, this.form.guardianDisabledDependents || 1)})`);
    }
    if (this.form.isNewTaxpayer) tags.push('New Taxpayer');
    return tags.length ? tags.join(', ') : 'General Individual';
  }

  protected selectedIt10bLabels(): string {
    const yes = this.it10bQuestions
      .filter((q) => this.form[q.key] === 'Yes')
      .map((q) => q.label);
    return yes.length ? yes.join(', ') : 'None triggered';
  }

  protected errorList(): readonly string[] {
    return Object.values(this.stepErrors());
  }
}
