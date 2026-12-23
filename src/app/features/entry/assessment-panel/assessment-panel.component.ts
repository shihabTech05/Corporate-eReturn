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
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DetailDrawerComponent } from '../../../shared/components/detail-drawer/detail-drawer.component';
import type { BusinessCategory } from '../../business/business.models';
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
} from '../assessment-flow.rules';

@Component({
  selector: 'er-assessment-panel',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppButtonComponent,
    ConfirmDialogComponent,
    DetailDrawerComponent,
  ],
  template: `
    <er-detail-drawer
      [open]="open"
      [title]="stepMeta().title"
      [stepLabel]="stepMeta().stepLabel"
      [progressPercent]="stepMeta().progressPercent"
      size="lg"
      presentation="panel"
      closeAriaLabel="Close tax assessment panel"
      [closeOnEscape]="!discardConfirmOpen()"
      (closed)="requestClose()"
    >
      <div class="d-flex flex-column gap-3">
        <!-- Compact step pills -->
        <nav aria-label="Tax assessment steps">
          <div class="d-flex align-items-center gap-1 p-1 rounded-3 bg-light border">
            @for (s of stepNums; track s) {
              <button
                type="button"
                class="btn btn-sm flex-fill border-0 fw-medium er-assess-step-pill"
                [class.bg-white]="currentStep() === s"
                [class.text-primary]="currentStep() === s"
                [class.shadow-xs]="currentStep() === s"
                [class.text-secondary]="currentStep() !== s"
                [attr.aria-current]="currentStep() === s ? 'step' : null"
                (click)="jumpToStep(s)"
              >
                {{ s }}. {{ s === 1 ? 'Assessment' : s === 2 ? 'Status' : 'Income' }}
              </button>
            }
          </div>
        </nav>

        <!-- STEP 1: Assessment information -->
        @if (currentStep() === 1) {
          <section class="d-flex flex-column gap-3" aria-labelledby="er-ap-s1-label">
            <h3 id="er-ap-s1-label" class="visually-hidden">Step 1 — Assessment information</h3>

            <div class="row g-3">
              <div class="col-12 col-sm-6">
                <label for="er-ap-scheme" class="form-label small fw-medium text-secondary">Return scheme</label>
                <input
                  id="er-ap-scheme"
                  type="text"
                  class="form-control bg-light"
                  value="Corporate Tax"
                  readonly
                />
              </div>
              <div class="col-12 col-sm-6">
                <label for="er-ap-ay" class="form-label small fw-medium text-secondary">Assessment year</label>
                <input
                  id="er-ap-ay"
                  type="text"
                  class="form-control bg-light"
                  [value]="assessmentYear"
                  readonly
                />
              </div>
            </div>

            <fieldset class="border-0 p-0 m-0">
              <legend class="form-label small fw-semibold text-dark mb-2">
                Financial year <span class="text-danger">*</span>
              </legend>
              <div class="d-flex flex-column gap-2" id="er-ap-fy-radios">
                <label class="er-radio-card" [class.is-selected]="periodPreset() === 'july-june'">
                  <input
                    type="radio"
                    name="er-fy-preset"
                    class="form-check-input mt-0"
                    value="july-june"
                    [checked]="periodPreset() === 'july-june'"
                    (change)="selectPreset('july-june')"
                  />
                  <span class="min-w-0">
                    <span class="d-block fw-semibold small text-dark">July–June</span>
                    <span class="d-block small text-secondary">{{ presets().julyJune.label }}</span>
                  </span>
                </label>

                <label class="er-radio-card" [class.is-selected]="periodPreset() === 'jan-dec'">
                  <input
                    type="radio"
                    name="er-fy-preset"
                    class="form-check-input mt-0"
                    value="jan-dec"
                    [checked]="periodPreset() === 'jan-dec'"
                    (change)="selectPreset('jan-dec')"
                  />
                  <span class="min-w-0">
                    <span class="d-block fw-semibold small text-dark">January–December</span>
                    <span class="d-block small text-secondary">{{ presets().janDec.label }}</span>
                  </span>
                </label>

                <label class="er-radio-card" [class.is-selected]="periodPreset() === 'custom'">
                  <input
                    type="radio"
                    name="er-fy-preset"
                    class="form-check-input mt-0"
                    value="custom"
                    [checked]="periodPreset() === 'custom'"
                    (change)="selectPreset('custom')"
                  />
                  <span class="min-w-0">
                    <span class="d-block fw-semibold small text-dark">Custom</span>
                    <span class="d-block small text-secondary">Enter custom start and end dates</span>
                  </span>
                </label>
              </div>
            </fieldset>

            @if (periodPreset()) {
              <div class="row g-3 pt-1">
                <div class="col-12 col-sm-6">
                  <label for="er-ap-from" class="form-label small fw-medium text-dark">
                    From <span class="text-danger">*</span>
                  </label>
                  <input
                    id="er-ap-from"
                    type="date"
                    class="form-control"
                    [class.bg-light]="periodPreset() !== 'custom'"
                    [class.is-invalid]="!!errorMap()['incomeFromDate']"
                    [readonly]="periodPreset() !== 'custom'"
                    [ngModel]="incomeFromDate()"
                    (ngModelChange)="incomeFromDate.set($event); clearError('incomeFromDate')"
                  />
                  @if (periodPreset() !== 'custom' && incomeFromDate()) {
                    <div class="form-text">{{ formatDate(incomeFromDate()) }}</div>
                  }
                  @if (errorMap()['incomeFromDate']; as err) {
                    <div class="invalid-feedback d-block">{{ err }}</div>
                  }
                </div>

                <div class="col-12 col-sm-6">
                  <label for="er-ap-to" class="form-label small fw-medium text-dark">
                    To <span class="text-danger">*</span>
                  </label>
                  <input
                    id="er-ap-to"
                    type="date"
                    class="form-control"
                    [class.bg-light]="periodPreset() !== 'custom'"
                    [class.is-invalid]="!!errorMap()['incomeToDate']"
                    [readonly]="periodPreset() !== 'custom'"
                    [ngModel]="incomeToDate()"
                    (ngModelChange)="incomeToDate.set($event); clearError('incomeToDate')"
                  />
                  @if (periodPreset() !== 'custom' && incomeToDate()) {
                    <div class="form-text">{{ formatDate(incomeToDate()) }}</div>
                  }
                  @if (errorMap()['incomeToDate']; as err) {
                    <div class="invalid-feedback d-block">{{ err }}</div>
                  }
                </div>
              </div>
            }
          </section>
        }

        <!-- STEP 2: Status of assessee -->
        @if (currentStep() === 2) {
          <section class="d-flex flex-column gap-3" aria-labelledby="er-ap-s2-label">
            <h3 id="er-ap-s2-label" class="visually-hidden">Step 2 — Status of assessee</h3>

            <div>
              <label for="er-ap-status" class="form-label small fw-semibold text-dark">
                Status of assessee <span class="text-danger">*</span>
              </label>
              <select
                id="er-ap-status"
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
              <div>
                <label for="er-ap-company-type" class="form-label small fw-semibold text-dark">
                  Company type
                </label>
                <select
                  id="er-ap-company-type"
                  class="form-select"
                  [ngModel]="isPublicCompany() ? 'public' : 'private'"
                  (ngModelChange)="isPublicCompany.set($event === 'public')"
                >
                  <option value="public">Public Company</option>
                  <option value="private">Private Company</option>
                </select>
              </div>
            }

            <fieldset class="border-0 p-0 m-0">
              <legend class="form-label small fw-semibold text-dark mb-2">
                Location <span class="text-danger">*</span>
              </legend>
              <div class="d-flex flex-column gap-2" id="er-ap-location">
                @for (loc of locationOptions; track loc) {
                  <label class="er-radio-card" [class.is-selected]="businessLocation() === loc">
                    <input
                      type="radio"
                      name="er-biz-location"
                      class="form-check-input mt-0"
                      [value]="loc"
                      [checked]="businessLocation() === loc"
                      (change)="businessLocation.set(loc); clearError('businessLocation')"
                    />
                    <span class="fw-medium small text-dark">{{ loc }}</span>
                  </label>
                }
              </div>
              @if (errorMap()['businessLocation']; as err) {
                <div class="invalid-feedback d-block mt-1">{{ err }}</div>
              }
            </fieldset>

            <fieldset class="border-0 p-0 m-0" id="er-ap-business-type">
              <legend class="form-label small fw-semibold text-dark mb-2">
                Business type <span class="text-danger">*</span>
              </legend>
              <div class="d-flex flex-column gap-2">
                @for (choice of businessTypeChoices; track choice.value) {
                  <label class="er-radio-card" [class.is-selected]="businessType() === choice.value">
                    <input
                      type="radio"
                      name="er-assessment-business-type"
                      class="form-check-input mt-0"
                      [value]="choice.value"
                      [checked]="businessType() === choice.value"
                      (change)="businessType.set(choice.value); clearError('businessType')"
                    />
                    <span class="min-w-0">
                      <span class="d-block fw-semibold small text-dark">{{ choice.label }}</span>
                      <span class="d-block small text-secondary">{{ choice.description }}</span>
                    </span>
                  </label>
                }
              </div>
              @if (errorMap()['businessType']; as err) {
                <div class="invalid-feedback d-block mt-1">{{ err }}</div>
              }
            </fieldset>
          </section>
        }

        <!-- STEP 3: Heads of income -->
        @if (currentStep() === 3) {
          <section class="d-flex flex-column gap-4" aria-labelledby="er-ap-s3-label">
            <h3 id="er-ap-s3-label" class="visually-hidden">Step 3 — Heads of income</h3>

            <fieldset class="border-0 p-0 m-0">
              <legend class="form-label small fw-semibold text-dark mb-2">
                Any taxable income in the income year? <span class="text-danger">*</span>
              </legend>
              <div class="d-flex gap-2" id="er-ap-taxable-radios">
                <label class="er-radio-card flex-fill" [class.is-selected]="hasTaxableIncome() === 'yes'">
                  <input
                    type="radio"
                    name="er-has-taxable"
                    class="form-check-input mt-0"
                    value="yes"
                    [checked]="hasTaxableIncome() === 'yes'"
                    (change)="setHasTaxableIncome('yes')"
                  />
                  <span class="fw-medium small text-dark">Yes</span>
                </label>
                <label class="er-radio-card flex-fill" [class.is-selected]="hasTaxableIncome() === 'no'">
                  <input
                    type="radio"
                    name="er-has-taxable"
                    class="form-check-input mt-0"
                    value="no"
                    [checked]="hasTaxableIncome() === 'no'"
                    (change)="setHasTaxableIncome('no')"
                  />
                  <span class="fw-medium small text-dark">No</span>
                </label>
              </div>
              @if (errorMap()['hasTaxableIncome']; as err) {
                <div class="invalid-feedback d-block mt-1">{{ err }}</div>
              }

              @if (hasTaxableIncome() === 'yes') {
                <div class="mt-3 p-3 rounded-3 bg-light border d-flex flex-column gap-3" id="er-ap-heads-group">
                  <div>
                    <div class="small fw-semibold text-dark mb-2">
                      Heads of income <span class="text-danger">*</span>
                    </div>
                    <div class="d-flex flex-column gap-2">
                      @for (head of incomeHeadOptions; track head) {
                        <label class="er-check-row">
                          <input
                            type="checkbox"
                            class="form-check-input mt-0"
                            [checked]="incomeHeads().includes(head)"
                            (change)="toggleIncomeHead(head)"
                          />
                          <span class="small text-dark">{{ head }}</span>
                        </label>
                      }
                    </div>
                  </div>

                  <div class="border-top pt-3">
                    <div class="small fw-semibold text-dark mb-2">Additional source flags</div>
                    <div class="d-flex flex-column gap-2">
                      @for (flag of incomeSourceFlagOptions; track flag) {
                        <label class="er-check-row">
                          <input
                            type="checkbox"
                            class="form-check-input mt-0"
                            [checked]="incomeSourceFlags().includes(flag)"
                            (change)="toggleIncomeSourceFlag(flag)"
                          />
                          <span class="small text-dark">{{ flag }}</span>
                        </label>
                      }
                    </div>
                  </div>

                  @if (errorMap()['incomeHeads']; as err) {
                    <div class="invalid-feedback d-block">{{ err }}</div>
                  }

                  <div>
                    <label for="er-ap-sources" class="form-label small fw-medium text-dark">
                      Source description <span class="text-secondary fw-normal">(optional)</span>
                    </label>
                    <input
                      id="er-ap-sources"
                      type="text"
                      class="form-control"
                      placeholder="e.g. Export garments, local wholesale, advisory fees"
                      [ngModel]="incomeSources()"
                      (ngModelChange)="incomeSources.set($event)"
                    />
                  </div>
                </div>
              }
            </fieldset>

            <fieldset class="border-0 p-0 m-0">
              <legend class="form-label small fw-semibold text-dark mb-2">
                Any fully tax-exempt income? <span class="text-danger">*</span>
              </legend>
              <div class="d-flex gap-2" id="er-ap-exempt-radios">
                <label class="er-radio-card flex-fill" [class.is-selected]="isFullyTaxExempt() === 'yes'">
                  <input
                    type="radio"
                    name="er-tax-exempt"
                    class="form-check-input mt-0"
                    value="yes"
                    [checked]="isFullyTaxExempt() === 'yes'"
                    (change)="isFullyTaxExempt.set('yes'); clearError('isFullyTaxExempt')"
                  />
                  <span class="fw-medium small text-dark">Yes</span>
                </label>
                <label class="er-radio-card flex-fill" [class.is-selected]="isFullyTaxExempt() === 'no'">
                  <input
                    type="radio"
                    name="er-tax-exempt"
                    class="form-check-input mt-0"
                    value="no"
                    [checked]="isFullyTaxExempt() === 'no'"
                    (change)="isFullyTaxExempt.set('no'); taxExemptDescription.set(''); clearError('isFullyTaxExempt')"
                  />
                  <span class="fw-medium small text-dark">No</span>
                </label>
              </div>
              @if (isFullyTaxExempt() === 'yes') {
                <div class="mt-2">
                  <label for="er-ap-exempt-desc" class="form-label small fw-medium text-dark">
                    Exempt income details <span class="text-secondary fw-normal">(optional)</span>
                  </label>
                  <input
                    id="er-ap-exempt-desc"
                    type="text"
                    class="form-control"
                    placeholder="Reference provision or exemption description"
                    [ngModel]="taxExemptDescription()"
                    (ngModelChange)="taxExemptDescription.set($event)"
                  />
                </div>
              }
              @if (errorMap()['isFullyTaxExempt']; as err) {
                <div class="invalid-feedback d-block mt-1">{{ err }}</div>
              }
            </fieldset>

            <fieldset class="border-0 p-0 m-0">
              <legend class="form-label small fw-semibold text-dark mb-2">
                Any CSR donation under 6th schedule part 2? <span class="text-danger">*</span>
              </legend>
              <div class="d-flex gap-2" id="er-ap-csr-radios">
                <label class="er-radio-card flex-fill" [class.is-selected]="hasCsrDonation() === 'yes'">
                  <input
                    type="radio"
                    name="er-csr-donation"
                    class="form-check-input mt-0"
                    value="yes"
                    [checked]="hasCsrDonation() === 'yes'"
                    (change)="hasCsrDonation.set('yes'); clearError('hasCsrDonation')"
                  />
                  <span class="fw-medium small text-dark">Yes</span>
                </label>
                <label class="er-radio-card flex-fill" [class.is-selected]="hasCsrDonation() === 'no'">
                  <input
                    type="radio"
                    name="er-csr-donation"
                    class="form-check-input mt-0"
                    value="no"
                    [checked]="hasCsrDonation() === 'no'"
                    (change)="hasCsrDonation.set('no'); csrDonationDescription.set(''); clearError('hasCsrDonation')"
                  />
                  <span class="fw-medium small text-dark">No</span>
                </label>
              </div>
              @if (hasCsrDonation() === 'yes') {
                <div class="mt-2">
                  <label for="er-ap-csr-desc" class="form-label small fw-medium text-dark">
                    CSR donation details <span class="text-secondary fw-normal">(optional)</span>
                  </label>
                  <input
                    id="er-ap-csr-desc"
                    type="text"
                    class="form-control"
                    placeholder="Approved institution or donation description"
                    [ngModel]="csrDonationDescription()"
                    (ngModelChange)="csrDonationDescription.set($event)"
                  />
                </div>
              }
              @if (errorMap()['hasCsrDonation']; as err) {
                <div class="invalid-feedback d-block mt-1">{{ err }}</div>
              }
            </fieldset>
          </section>
        }
      </div>

      <ng-container drawer-footer>
        <div class="d-flex flex-column-reverse flex-sm-row align-items-stretch align-items-sm-center justify-content-between gap-2 w-100">
          <div class="d-flex align-items-center justify-content-between justify-content-sm-start gap-2">
            <er-button
              [label]="currentStep() === 1 || returnToReview ? 'Cancel' : 'Previous'"
              [icon]="currentStep() === 1 || returnToReview ? '' : 'bi-arrow-left'"
              variant="quiet"
              size="sm"
              (clicked)="onLeftAction()"
            />
            <div class="d-sm-none">
              <er-button
                label="Save draft"
                variant="secondary"
                size="sm"
                (clicked)="saveDraftOnly()"
              />
            </div>
          </div>

          <div class="d-flex align-items-center justify-content-end gap-2">
            <div class="d-none d-sm-block">
              <er-button
                label="Save draft"
                variant="secondary"
                size="sm"
                (clicked)="saveDraftOnly()"
              />
            </div>
            <er-button
              [label]="primaryActionLabel()"
              icon="bi-arrow-right"
              iconPosition="end"
              variant="primary"
              size="sm"
              [fullWidth]="false"
              class="flex-grow-1 flex-sm-grow-0 er-assess-primary-cta"
              (clicked)="onPrimaryAction()"
            />
          </div>
        </div>
      </ng-container>
    </er-detail-drawer>

    <er-confirm-dialog
      [open]="discardConfirmOpen()"
      title="Discard unsaved changes?"
      message="You have unsaved changes in this tax assessment step. Closing now will discard them."
      confirmLabel="Discard changes"
      cancelLabel="Keep editing"
      variant="destructive"
      (confirmed)="confirmDiscard()"
      (cancelled)="discardConfirmOpen.set(false)"
    />
  `,
  styles: [
    `
      .er-assess-step-pill {
        min-height: 36px;
        font-size: 0.78rem;
        border-radius: var(--er-radius-xs);

        &[aria-current='step'] {
          box-shadow: var(--er-shadow-xs);
        }
      }

      .er-radio-card {
        display: flex;
        align-items: center;
        gap: 0.65rem;
        padding: 0.7rem 0.9rem;
        border: 1px solid var(--er-border-strong);
        border-radius: var(--er-radius-sm);
        background-color: var(--er-bg-surface);
        cursor: pointer;
        min-height: 44px;
        transition: background-color 0.14s ease, border-color 0.14s ease;

        &:hover {
          background-color: var(--er-bg-subtle);
        }

        &.is-selected {
          background-color: var(--er-primary-soft);
          border-color: var(--er-primary);
        }
      }

      .er-check-row {
        display: flex;
        align-items: center;
        gap: 0.6rem;
        padding: 0.45rem 0.65rem;
        border-radius: var(--er-radius-xs);
        background-color: var(--er-bg-surface);
        border: 1px solid var(--er-border);
        cursor: pointer;
        min-height: 40px;
      }

      @media (max-width: 760px) {
        .er-check-row {
          min-height: 44px;
        }

        .er-assess-primary-cta ::ng-deep button {
          width: 100%;
          justify-content: center;
        }
      }
    `,
  ],
})
export class AssessmentPanelComponent implements OnChanges {
  private readonly shell = inject(ShellStateService);
  private readonly toast = inject(ToastService);
  private readonly elRef = inject(ElementRef<HTMLElement>);

  @Input() open = false;
  @Input() businessId = '';
  @Input() assessmentYear = '2026-2027';
  @Input() initialStep: 1 | 2 | 3 = 1;
  @Input() returnToReview = false;

  @Output() closed = new EventEmitter<void>();
  @Output() reviewRequested = new EventEmitter<AssessmentDraft>();

  protected readonly stepNums: readonly (1 | 2 | 3)[] = [1, 2, 3];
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

  private baselineSnapshot: AssessmentFormSnapshot = this.buildSnapshot();

  protected readonly presets = computed(() => deriveAssessmentYearPresets(this.assessmentYear));
  protected readonly stepMeta = computed(() => getAssessmentStepMeta(this.currentStep()));

  protected readonly primaryActionLabel = computed(() => {
    if (this.returnToReview) {
      return 'Save & return to review';
    }
    return this.currentStep() === 3 ? 'Review assessment' : 'Next';
  });

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']?.currentValue === true) {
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
    }

    this.currentStep.set(this.initialStep);
    this.baselineSnapshot = this.buildSnapshot();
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
      completed: options.completed && !!existing?.completed
        && !isAssessmentDraftDirty(this.baselineSnapshot, this.buildSnapshot()),
      updatedAtLabel: `Saved at ${formatted}`,
    };
  }

  protected formatDate(iso: string): string {
    return formatReadableDate(iso);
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

  protected jumpToStep(target: 1 | 2 | 3): void {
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

  protected onLeftAction(): void {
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
      this.baselineSnapshot = this.buildSnapshot();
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
      this.baselineSnapshot = this.buildSnapshot();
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
    this.baselineSnapshot = this.buildSnapshot();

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
