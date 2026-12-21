import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  Output,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AssessmentDraft, ShellStateService } from '../../../core/state/shell-state.service';
import { ToastService } from '../../../core/state/toast.service';
import {
  aggregateSaveResults,
  deriveAssessmentYearPresets,
  isValidIsoDate,
} from '../../../core/state/workspace-slice.rules';
import { BusinessStateService } from '../../business/business-state.service';

export const ASSESSEE_STATUS_OPTIONS: readonly string[] = [
  'Company',
  'Firm',
  'AOP',
  'Trust',
  'Co-Operative',
  'Other Artificial Juridical Person',
  'Local Authority',
  'NGO',
  'Corporation',
  'Fund',
];

export const LOCATION_OPTIONS: readonly ('City Corporation' | 'EPZ' | 'Others')[] = [
  'City Corporation',
  'EPZ',
  'Others',
];

export const TAXABLE_INCOME_HEADS: readonly string[] = [
  'Income from Business',
  'Income from Rent',
  'Income from Agriculture',
  'Capital Gains',
  'Income from Financial Assets',
  'Income from Other Sources',
];

export const INCOME_SOURCE_FLAGS: readonly string[] = [
  'Income Earned outside Bangladesh',
  'Any income from JV',
  'Any income from subsidiary or associated income',
];

@Component({
  selector: 'er-assessment-wizard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div [class.er-card]="!embeddedInPanel" [class.p-3]="!embeddedInPanel" [class.p-md-4]="!embeddedInPanel">
      <!-- Wizard Progress Header -->
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 pb-3 mb-4 border-bottom">
        <div>
          <h2 class="h5 fw-bold mb-1 text-dark">Regular eReturn Assessment Setup</h2>
          <p class="small text-secondary mb-0">
            Complete the 3 steps and confirm before opening your audited accounts workspace.
          </p>
        </div>

        <div class="d-flex align-items-center gap-1" aria-label="Wizard progress">
          @for (s of [1, 2, 3, 4]; track s) {
            <button
              type="button"
              class="er-wiz-step-dot"
              [class.is-active]="step() === s"
              [class.is-done]="step() > s"
              [attr.aria-label]="s === 4 ? 'Review' : 'Step ' + s"
              (click)="jumpToStep(s)"
            >
              {{ s === 4 ? '✓' : s }}
            </button>
          }
        </div>
      </div>

      @if (step() === 1) {
        <section aria-labelledby="wiz-s1-title">
          <h3 id="wiz-s1-title" class="h6 fw-semibold mb-3">Step 1 · Return type &amp; income year</h3>
          <div class="row g-3">
            <div class="col-12 col-md-6">
              <label for="wiz-tax-type" class="form-label fw-medium small">Taxpayer / Return type</label>
              <input id="wiz-tax-type" type="text" class="form-control" value="Corporate Tax" readonly />
            </div>
            <div class="col-12 col-md-6">
              <label for="wiz-ay" class="form-label fw-medium small">Assessment Year</label>
              <input id="wiz-ay" type="text" class="form-control" [value]="shell.selectedAssessmentYear()" readonly />
            </div>

            <div class="col-12">
              <div class="form-label fw-medium small mb-2">Income Year Period <span class="text-danger">*</span></div>
              <div class="d-flex flex-wrap gap-2">
                <button
                  type="button"
                  class="er-wiz-choice"
                  [class.is-selected]="periodPreset() === 'july-june'"
                  (click)="selectPreset('july-june')"
                >
                  {{ presets().julyJune.label }}
                </button>
                <button
                  type="button"
                  class="er-wiz-choice"
                  [class.is-selected]="periodPreset() === 'jan-dec'"
                  (click)="selectPreset('jan-dec')"
                >
                  {{ presets().janDec.label }}
                </button>
                <button
                  type="button"
                  class="er-wiz-choice"
                  [class.is-selected]="periodPreset() === 'custom'"
                  (click)="selectPreset('custom')"
                >
                  Custom range
                </button>
              </div>
            </div>

            <div class="col-12 col-md-6">
              <label for="wiz-from" class="form-label fw-medium small">Income year from <span class="text-danger">*</span></label>
              <input
                id="wiz-from"
                type="date"
                class="form-control"
                [class.is-invalid]="!!errorMap()['incomeFromDate']"
                [readonly]="periodPreset() !== 'custom'"
                [ngModel]="incomeFromDate()"
                (ngModelChange)="incomeFromDate.set($event); clearError('incomeFromDate')"
              />
              @if (errorMap()['incomeFromDate']; as err) {
                <div class="invalid-feedback d-block">{{ err }}</div>
              }
            </div>

            <div class="col-12 col-md-6">
              <label for="wiz-to" class="form-label fw-medium small">Income year to <span class="text-danger">*</span></label>
              <input
                id="wiz-to"
                type="date"
                class="form-control"
                [class.is-invalid]="!!errorMap()['incomeToDate']"
                [readonly]="periodPreset() !== 'custom'"
                [ngModel]="incomeToDate()"
                (ngModelChange)="incomeToDate.set($event); clearError('incomeToDate')"
              />
              @if (errorMap()['incomeToDate']; as err) {
                <div class="invalid-feedback d-block">{{ err }}</div>
              }
            </div>
          </div>
        </section>
      }

      @if (step() === 2) {
        <section aria-labelledby="wiz-s2-title">
          <h3 id="wiz-s2-title" class="h6 fw-semibold mb-3">Step 2 · Status of assessee &amp; location</h3>
          <div class="row g-3">
            <div class="col-12 col-md-6">
              <label for="wiz-status" class="form-label fw-medium small">Status of assessee <span class="text-danger">*</span></label>
              <select
                id="wiz-status"
                class="form-select"
                [class.is-invalid]="!!errorMap()['assesseeStatus']"
                [ngModel]="assesseeStatus()"
                (ngModelChange)="onStatusChange($event)"
              >
                <option value="">Select status...</option>
                @for (opt of statusOptions; track opt) {
                  <option [value]="opt">{{ opt }}</option>
                }
              </select>
              @if (errorMap()['assesseeStatus']; as err) {
                <div class="invalid-feedback d-block">{{ err }}</div>
              }
            </div>

            @if (assesseeStatus() === 'Company') {
              <div class="col-12 col-md-6 d-flex align-items-end">
                <div class="form-check form-switch p-3 ps-5 rounded-3 bg-light w-100 border">
                  <input
                    id="wiz-public-co"
                    class="form-check-input"
                    type="checkbox"
                    [ngModel]="isPublicCompany()"
                    (ngModelChange)="isPublicCompany.set($event)"
                  />
                  <label class="form-check-label fw-medium small" for="wiz-public-co">
                    Public Company
                  </label>
                </div>
              </div>
            }

            <div class="col-12">
              <div class="form-label fw-medium small mb-2">Principal business location <span class="text-danger">*</span></div>
              <div class="d-flex flex-wrap gap-2" id="wiz-location">
                @for (loc of locationOptions; track loc) {
                  <button
                    type="button"
                    class="er-wiz-choice"
                    [class.is-selected]="businessLocation() === loc"
                    (click)="businessLocation.set(loc); clearError('businessLocation')"
                  >
                    {{ loc }}
                  </button>
                }
              </div>
              @if (errorMap()['businessLocation']; as err) {
                <div class="invalid-feedback d-block mt-1">{{ err }}</div>
              }
            </div>
          </div>
        </section>
      }

      @if (step() === 3) {
        <section aria-labelledby="wiz-s3-title">
          <h3 id="wiz-s3-title" class="h6 fw-semibold mb-3">Step 3 · Income &amp; declarations</h3>
          <div class="d-flex flex-column gap-4">
            <div>
              <div class="form-label fw-medium small mb-2">
                Do you have any taxable income? <span class="text-danger">*</span>
              </div>
              <div class="d-flex gap-2" id="wiz-has-income">
                <button
                  type="button"
                  class="er-wiz-choice"
                  [class.is-selected]="hasTaxableIncome() === 'yes'"
                  (click)="setHasTaxableIncome('yes')"
                >
                  Yes
                </button>
                <button
                  type="button"
                  class="er-wiz-choice"
                  [class.is-selected]="hasTaxableIncome() === 'no'"
                  (click)="setHasTaxableIncome('no')"
                >
                  No
                </button>
              </div>
              @if (errorMap()['hasTaxableIncome']; as err) {
                <div class="invalid-feedback d-block mt-1">{{ err }}</div>
              }

              @if (hasTaxableIncome() === 'yes') {
                <div class="mt-3 p-3 rounded-3 bg-light border">
                  <div class="small fw-semibold mb-2">Select applicable heads of income <span class="text-danger">*</span></div>
                  <div class="d-flex flex-wrap gap-2 mb-3">
                    @for (head of incomeHeadOptions; track head) {
                      <label class="er-wiz-check">
                        <input
                          type="checkbox"
                          class="form-check-input me-2"
                          [checked]="incomeHeads().includes(head)"
                          (change)="toggleIncomeHead(head)"
                        />
                        <span>{{ head }}</span>
                      </label>
                    }
                  </div>

                  <div class="small fw-semibold mb-2">Additional income source declarations</div>
                  <div class="d-flex flex-wrap gap-2 mb-3">
                    @for (flag of incomeSourceFlagOptions; track flag) {
                      <label class="er-wiz-check">
                        <input
                          type="checkbox"
                          class="form-check-input me-2"
                          [checked]="incomeSourceFlags().includes(flag)"
                          (change)="toggleIncomeSourceFlag(flag)"
                        />
                        <span>{{ flag }}</span>
                      </label>
                    }
                  </div>

                  @if (errorMap()['incomeHeads']; as err) {
                    <div class="invalid-feedback d-block mb-2">{{ err }}</div>
                  }

                  <label for="wiz-sources" class="form-label small fw-medium">Primary income sources (optional)</label>
                  <input
                    id="wiz-sources"
                    type="text"
                    class="form-control"
                    placeholder="e.g. Export garments, local wholesale, advisory fees"
                    [ngModel]="incomeSources()"
                    (ngModelChange)="incomeSources.set($event)"
                  />
                </div>
              }
            </div>

            <div>
              <div class="form-label fw-medium small mb-2">
                Are you fully tax-exempt under any provision? <span class="text-danger">*</span>
              </div>
              <div class="d-flex gap-2" id="wiz-exempt">
                <button
                  type="button"
                  class="er-wiz-choice"
                  [class.is-selected]="isFullyTaxExempt() === 'yes'"
                  (click)="isFullyTaxExempt.set('yes'); clearError('isFullyTaxExempt')"
                >
                  Yes
                </button>
                <button
                  type="button"
                  class="er-wiz-choice"
                  [class.is-selected]="isFullyTaxExempt() === 'no'"
                  (click)="isFullyTaxExempt.set('no'); clearError('isFullyTaxExempt')"
                >
                  No
                </button>
              </div>
              @if (errorMap()['isFullyTaxExempt']; as err) {
                <div class="invalid-feedback d-block mt-1">{{ err }}</div>
              }
            </div>

            <div>
              <div class="form-label fw-medium small mb-2">
                Did you make any CSR donation under 6th Schedule Part 2? <span class="text-danger">*</span>
              </div>
              <div class="d-flex gap-2" id="wiz-csr">
                <button
                  type="button"
                  class="er-wiz-choice"
                  [class.is-selected]="hasCsrDonation() === 'yes'"
                  (click)="hasCsrDonation.set('yes'); clearError('hasCsrDonation')"
                >
                  Yes
                </button>
                <button
                  type="button"
                  class="er-wiz-choice"
                  [class.is-selected]="hasCsrDonation() === 'no'"
                  (click)="hasCsrDonation.set('no'); clearError('hasCsrDonation')"
                >
                  No
                </button>
              </div>
              @if (errorMap()['hasCsrDonation']; as err) {
                <div class="invalid-feedback d-block mt-1">{{ err }}</div>
              }
            </div>
          </div>
        </section>
      }

      @if (step() === 4) {
        <section aria-labelledby="wiz-review-title">
          <h3 id="wiz-review-title" class="h6 fw-semibold mb-3">Review assessment details</h3>

          <div class="d-flex flex-column gap-3 mb-4">
            <div class="er-wiz-review-card">
              <div class="d-flex justify-content-between align-items-start gap-2">
                <div>
                  <div class="small text-secondary fw-semibold mb-1">1. Return type &amp; income year</div>
                  <div class="fw-semibold text-dark">Corporate Tax · AY {{ shell.selectedAssessmentYear() }}</div>
                  <div class="small text-secondary">{{ incomeFromDate() }} to {{ incomeToDate() }}</div>
                </div>
                <button type="button" class="btn btn-sm btn-er-quiet" (click)="step.set(1)">Edit</button>
              </div>
            </div>

            <div class="er-wiz-review-card">
              <div class="d-flex justify-content-between align-items-start gap-2">
                <div>
                  <div class="small text-secondary fw-semibold mb-1">2. Status &amp; location</div>
                  <div class="fw-semibold text-dark">
                    {{ assesseeStatus() }}
                    @if (assesseeStatus() === 'Company' && isPublicCompany()) {
                      (Public Company)
                    }
                  </div>
                  <div class="small text-secondary">Location: {{ businessLocation() }}</div>
                </div>
                <button type="button" class="btn btn-sm btn-er-quiet" (click)="step.set(2)">Edit</button>
              </div>
            </div>

            <div class="er-wiz-review-card">
              <div class="d-flex justify-content-between align-items-start gap-2">
                <div>
                  <div class="small text-secondary fw-semibold mb-1">3. Income &amp; declarations</div>
                  <div class="small text-dark">
                    Taxable income: <strong class="text-capitalize">{{ hasTaxableIncome() }}</strong>
                    @if (hasTaxableIncome() === 'yes' && incomeHeads().length) {
                      — {{ incomeHeads().join(', ') }}
                    }
                  </div>
                  @if (hasTaxableIncome() === 'yes' && incomeSourceFlags().length) {
                    <div class="small text-secondary">
                      Additional sources: {{ incomeSourceFlags().join(', ') }}
                    </div>
                  }
                  <div class="small text-secondary">
                    Fully tax-exempt: <strong class="text-capitalize">{{ isFullyTaxExempt() }}</strong> ·
                    CSR donation u/ 6th Sch. Part 2: <strong class="text-capitalize">{{ hasCsrDonation() }}</strong>
                  </div>
                </div>
                <button type="button" class="btn btn-sm btn-er-quiet" (click)="step.set(3)">Edit</button>
              </div>
            </div>
          </div>

          <div class="p-3 rounded-3 bg-light border">
            <div class="small fw-semibold text-dark mb-2">Choose active business to continue</div>
            <div class="d-flex flex-wrap gap-2">
              @for (biz of businessState.businesses(); track biz.id) {
                <button
                  type="button"
                  class="er-wiz-choice"
                  [class.is-selected]="selectedBusinessId() === biz.id"
                  (click)="selectedBusinessId.set(biz.id)"
                >
                  {{ biz.name }} <span class="text-muted">({{ biz.categories.join(', ') }})</span>
                </button>
              }
            </div>
          </div>
        </section>
      }

      <!-- Footer Navigation -->
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-4 pt-3 border-top">
        <button
          type="button"
          class="btn btn-er-secondary px-3"
          (click)="onBack()"
        >
          <i class="bi bi-arrow-left me-1" aria-hidden="true"></i>
          {{ step() === 1 ? 'Cancel' : 'Previous' }}
        </button>

        <div class="d-flex align-items-center gap-2">
          <button
            type="button"
            class="btn btn-er-quiet px-3"
            (click)="saveDraftOnly()"
          >
            Save draft
          </button>
          @if (step() < 4) {
            <button
              type="button"
              class="btn btn-primary rounded-pill px-4"
              (click)="onNext()"
            >
              Next <i class="bi bi-arrow-right ms-1" aria-hidden="true"></i>
            </button>
          } @else {
            <button
              type="button"
              class="btn btn-primary rounded-pill px-4"
              (click)="onConfirm()"
            >
              Confirm &amp; open Audited Accounts
              <i class="bi bi-arrow-right ms-1" aria-hidden="true"></i>
            </button>
          }
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .er-wiz-step-dot {
        appearance: none;
        width: 30px;
        height: 30px;
        border-radius: 50%;
        border: 1.5px solid var(--er-border-strong);
        background: var(--er-bg-surface);
        color: var(--er-ink-muted);
        font-size: 0.78rem;
        font-weight: 600;
        cursor: pointer;

        &.is-active {
          border-color: var(--er-primary);
          background: var(--er-primary);
          color: var(--er-ink-inverse);
        }

        &.is-done {
          border-color: var(--er-success-border);
          background: var(--er-success-bg);
          color: var(--er-success);
        }
      }

      .er-wiz-choice {
        appearance: none;
        border: 1px solid var(--er-border-strong);
        background: var(--er-bg-surface);
        color: var(--er-ink);
        padding: 9px 15px;
        border-radius: var(--er-radius-pill);
        font-size: 0.85rem;
        font-weight: 500;
        min-height: 40px;
        cursor: pointer;
        transition: background-color 0.14s ease, border-color 0.14s ease;

        &:hover {
          background: var(--er-bg-subtle);
        }

        &.is-selected {
          background: var(--er-primary-soft);
          border-color: var(--er-primary);
          color: var(--er-primary-dark);
          font-weight: 600;
        }
      }

      .er-wiz-check {
        display: inline-flex;
        align-items: center;
        padding: 8px 14px;
        border-radius: var(--er-radius-pill);
        border: 1px solid var(--er-border);
        background: var(--er-bg-surface);
        font-size: 0.84rem;
        cursor: pointer;
      }

      .er-wiz-review-card {
        border: 1px solid var(--er-border);
        border-radius: 14px;
        padding: 14px 16px;
        background: var(--er-bg-surface);
      }

      @media (max-width: 760px) {
        .er-wiz-choice {
          min-height: 44px;
          font-size: 0.84rem;
        }
      }
    `,
  ],
})
export class AssessmentWizardComponent {
  protected readonly shell = inject(ShellStateService);
  protected readonly businessState = inject(BusinessStateService);
  private readonly toast = inject(ToastService);
  private readonly elRef = inject(ElementRef<HTMLElement>);

  @Input() startAtReview = false;
  @Input() embeddedInPanel = false;
  @Output() completed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  protected readonly statusOptions = ASSESSEE_STATUS_OPTIONS;
  protected readonly locationOptions = LOCATION_OPTIONS;
  protected readonly incomeHeadOptions = TAXABLE_INCOME_HEADS;
  protected readonly incomeSourceFlagOptions = INCOME_SOURCE_FLAGS;

  protected readonly presets = computed(() =>
    deriveAssessmentYearPresets(this.shell.selectedAssessmentYear())
  );

  protected readonly step = signal<number>(1);
  protected readonly periodPreset = signal<'july-june' | 'jan-dec' | 'custom'>('july-june');
  protected readonly incomeFromDate = signal<string>('');
  protected readonly incomeToDate = signal<string>('');
  protected readonly assesseeStatus = signal<string>('Company');
  protected readonly isPublicCompany = signal<boolean>(false);
  protected readonly businessLocation = signal<'City Corporation' | 'EPZ' | 'Others' | ''>(
    'City Corporation'
  );
  protected readonly hasTaxableIncome = signal<'yes' | 'no' | ''>('yes');
  protected readonly incomeHeads = signal<string[]>(['Income from Business']);
  protected readonly incomeSourceFlags = signal<string[]>([]);
  protected readonly incomeSources = signal<string>('');
  protected readonly isFullyTaxExempt = signal<'yes' | 'no' | ''>('no');
  protected readonly hasCsrDonation = signal<'yes' | 'no' | ''>('no');
  protected readonly selectedBusinessId = signal<string>('');
  protected readonly errorMap = signal<Record<string, string>>({});

  private lastHydratedContext = '';

  constructor() {
    effect(() => {
      const ay = this.shell.selectedAssessmentYear();
      const biz = this.businessState.selectedBusiness();
      const bizId = biz?.id ?? this.businessState.businesses()[0]?.id ?? '';
      const ctxKey = `${bizId}::${ay}`;
      if (ctxKey === this.lastHydratedContext) {
        return;
      }
      this.lastHydratedContext = ctxKey;
      this.hydrateForContext(bizId, ay);
    });
  }

  private hydrateForContext(bizId: string, ay: string): void {
    this.selectedBusinessId.set(bizId);
    this.errorMap.set({});
    const ayPresets = deriveAssessmentYearPresets(ay);
    const saved = this.shell.getAssessmentDraft(bizId || null, ay);

    if (saved) {
      this.periodPreset.set(saved.periodPreset);
      this.incomeFromDate.set(saved.incomeFromDate);
      this.incomeToDate.set(saved.incomeToDate);
      this.assesseeStatus.set(saved.assesseeStatus);
      this.isPublicCompany.set(saved.isPublicCompany);
      this.businessLocation.set(saved.businessLocation);
      this.hasTaxableIncome.set(saved.hasTaxableIncome);
      this.incomeHeads.set([...saved.incomeHeads]);
      this.incomeSourceFlags.set([...(saved.incomeSourceFlags ?? [])]);
      this.incomeSources.set(saved.incomeSources);
      this.isFullyTaxExempt.set(saved.isFullyTaxExempt);
      this.hasCsrDonation.set(saved.hasCsrDonation);
      this.step.set(this.startAtReview && saved.completed ? 4 : 1);
      return;
    }

    this.periodPreset.set('july-june');
    this.incomeFromDate.set(ayPresets.julyJune.from);
    this.incomeToDate.set(ayPresets.julyJune.to);
    this.assesseeStatus.set('Company');
    this.isPublicCompany.set(false);
    this.businessLocation.set('City Corporation');
    this.hasTaxableIncome.set('yes');
    this.incomeHeads.set(['Income from Business']);
    this.incomeSourceFlags.set([]);
    this.incomeSources.set('');
    this.isFullyTaxExempt.set('no');
    this.hasCsrDonation.set('no');
    this.step.set(1);
  }

  selectPreset(preset: 'july-june' | 'jan-dec' | 'custom'): void {
    this.periodPreset.set(preset);
    const ayPresets = this.presets();
    if (preset === 'july-june') {
      this.incomeFromDate.set(ayPresets.julyJune.from);
      this.incomeToDate.set(ayPresets.julyJune.to);
    } else if (preset === 'jan-dec') {
      this.incomeFromDate.set(ayPresets.janDec.from);
      this.incomeToDate.set(ayPresets.janDec.to);
    }
    this.clearError('incomeFromDate');
    this.clearError('incomeToDate');
  }

  onStatusChange(value: string): void {
    this.assesseeStatus.set(value);
    if (value !== 'Company') {
      this.isPublicCompany.set(false);
    }
    this.clearError('assesseeStatus');
  }

  setHasTaxableIncome(choice: 'yes' | 'no'): void {
    this.hasTaxableIncome.set(choice);
    if (choice === 'no') {
      this.incomeHeads.set([]);
      this.incomeSourceFlags.set([]);
      this.incomeSources.set('');
      this.clearError('incomeHeads');
    }
    this.clearError('hasTaxableIncome');
  }

  toggleIncomeHead(head: string): void {
    const current = this.incomeHeads();
    if (current.includes(head)) {
      this.incomeHeads.set(current.filter((h) => h !== head));
    } else {
      this.incomeHeads.set([...current, head]);
    }
    this.clearError('incomeHeads');
  }

  toggleIncomeSourceFlag(flag: string): void {
    const current = this.incomeSourceFlags();
    if (current.includes(flag)) {
      this.incomeSourceFlags.set(current.filter((f) => f !== flag));
    } else {
      this.incomeSourceFlags.set([...current, flag]);
    }
    this.clearError('incomeHeads');
  }

  clearError(field: string): void {
    const next = { ...this.errorMap() };
    delete next[field];
    this.errorMap.set(next);
  }

  jumpToStep(target: number): void {
    if (target < this.step()) {
      this.step.set(target);
      return;
    }
    for (let s = this.step(); s < target; s++) {
      if (!this.validateStep(s)) {
        this.step.set(s);
        return;
      }
    }
    this.step.set(target);
  }

  onBack(): void {
    if (this.step() === 1) {
      this.cancelled.emit();
    } else {
      this.step.update((s) => s - 1);
    }
  }

  onNext(): void {
    const current = this.step();
    if (!this.validateStep(current)) {
      return;
    }
    const res = this.saveCurrentDraft(false);
    if (!res.ok) {
      this.toast.show(
        'Storage warning',
        'warning',
        res.error ?? 'Assessment progress kept in memory.'
      );
    }
    this.step.set(current + 1);
  }

  saveDraftOnly(): void {
    const res = this.saveCurrentDraft(false);
    if (res.ok) {
      this.toast.show('Assessment draft saved', 'success', 'Saved in browser storage.');
    } else {
      this.toast.show('Storage warning', 'warning', res.error ?? 'Draft kept in memory.');
    }
  }

  onConfirm(): void {
    if (!this.validateStep(1) || !this.validateStep(2) || !this.validateStep(3)) {
      return;
    }
    const targetBizId = this.selectedBusinessId() || this.businessState.selectedBusiness()?.id || '';
    const writeEntries: { slice: string; ok: boolean; error?: string }[] = [];
    if (targetBizId) {
      const selRes = this.businessState.selectBusiness(targetBizId);
      writeEntries.push({
        slice: 'Active Business',
        ok: selRes.writeResult.ok,
        error: selRes.writeResult.error,
      });
      const fyRes = this.businessState.updateFinancialYearEnd(targetBizId, this.incomeToDate());
      writeEntries.push({ slice: 'Business Profile', ok: fyRes.ok, error: fyRes.error });
    }
    const draftRes = this.saveCurrentDraft(true);
    writeEntries.push({ slice: 'Assessment Setup', ok: draftRes.ok, error: draftRes.error });

    const aggregated = aggregateSaveResults(writeEntries);
    if (!aggregated.ok) {
      this.toast.show(
        'Storage warning',
        'warning',
        aggregated.error ?? 'Assessment confirmed in memory only; browser storage write failed.'
      );
    } else {
      this.toast.show(
        'Assessment confirmed',
        'success',
        `Income period ${this.incomeFromDate()} to ${this.incomeToDate()} applied to Audited Accounts.`
      );
    }
    this.completed.emit();
  }

  private validateStep(stepNum: number): boolean {
    const errors: Record<string, string> = {};
    if (stepNum === 1) {
      const from = this.incomeFromDate().trim();
      const to = this.incomeToDate().trim();
      if (!from) {
        errors['incomeFromDate'] = 'Start date is required.';
      } else if (!isValidIsoDate(from)) {
        errors['incomeFromDate'] = 'Enter a valid start date (YYYY-MM-DD).';
      }
      if (!to) {
        errors['incomeToDate'] = 'End date is required.';
      } else if (!isValidIsoDate(to)) {
        errors['incomeToDate'] = 'Enter a valid end date (YYYY-MM-DD).';
      }
      if (isValidIsoDate(from) && isValidIsoDate(to) && from > to) {
        errors['incomeToDate'] = 'End date must be on or after start date.';
      }
    } else if (stepNum === 2) {
      if (!this.assesseeStatus()) {
        errors['assesseeStatus'] = 'Select status of assessee.';
      }
      if (!this.businessLocation()) {
        errors['businessLocation'] = 'Select a business location.';
      }
    } else if (stepNum === 3) {
      if (!this.hasTaxableIncome()) {
        errors['hasTaxableIncome'] = 'Select Yes or No.';
      } else if (
        this.hasTaxableIncome() === 'yes' &&
        this.incomeHeads().length === 0 &&
        this.incomeSourceFlags().length === 0
      ) {
        errors['incomeHeads'] = 'Select at least one head of income or source declaration.';
      }
      if (!this.isFullyTaxExempt()) {
        errors['isFullyTaxExempt'] = 'Select Yes or No.';
      }
      if (!this.hasCsrDonation()) {
        errors['hasCsrDonation'] = 'Select Yes or No.';
      }
    }

    this.errorMap.set(errors);
    const firstKey = Object.keys(errors)[0];
    if (firstKey) {
      queueMicrotask(() => {
        const focusIdMap: Record<string, string> = {
          incomeFromDate: '#wiz-from',
          incomeToDate: '#wiz-to',
          assesseeStatus: '#wiz-status',
          businessLocation: '#wiz-location button',
          hasTaxableIncome: '#wiz-has-income button',
          incomeHeads: '.er-wiz-check input',
          isFullyTaxExempt: '#wiz-exempt button',
          hasCsrDonation: '#wiz-csr button',
        };
        const sel = focusIdMap[firstKey];
        const el = sel ? (this.elRef.nativeElement.querySelector(sel) as HTMLElement | null) : null;
        el?.focus();
      });
      return false;
    }
    return true;
  }

  private saveCurrentDraft(completed: boolean): { ok: boolean; error?: string } {
    const bizId = this.selectedBusinessId() || this.businessState.selectedBusiness()?.id || 'default';
    const now = new Date();
    const draft: AssessmentDraft = {
      businessId: bizId,
      assessmentYear: this.shell.selectedAssessmentYear(),
      periodPreset: this.periodPreset(),
      incomeFromDate: this.incomeFromDate(),
      incomeToDate: this.incomeToDate(),
      assesseeStatus: this.assesseeStatus(),
      isPublicCompany: this.isPublicCompany(),
      businessLocation: this.businessLocation(),
      hasTaxableIncome: this.hasTaxableIncome(),
      incomeHeads: [...this.incomeHeads()],
      incomeSourceFlags: [...this.incomeSourceFlags()],
      incomeSources: this.incomeSources(),
      isFullyTaxExempt: this.isFullyTaxExempt(),
      hasCsrDonation: this.hasCsrDonation(),
      completed,
      updatedAtLabel: `Saved at ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
    };
    return this.shell.saveAssessmentDraft(draft);
  }
}
