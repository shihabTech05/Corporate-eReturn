import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AccountSessionService } from '../../../core/state/account-session.service';
import { RecentDraftEntry } from '../../../core/state/recent-drafts.rules';
import { RecentWorkService } from '../../../core/state/recent-work.service';
import { AssessmentDraft, ShellStateService } from '../../../core/state/shell-state.service';
import { SimulatedPaymentService } from '../../../core/state/simulated-payment.service';
import { ToastService } from '../../../core/state/toast.service';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { PageFrameComponent } from '../../../shared/components/page-frame/page-frame.component';
import { RecordRegisterComponent } from '../../../shared/components/record-register/record-register.component';
import {
  RegisterFilterField,
  RegisterFilterValues,
} from '../../../shared/components/record-register/record-register.rules';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { BusinessStateService } from '../../business/business-state.service';
import { IncomeStatementStateService } from '../../income-statement/income-statement-state.service';
import {
  formatReadableDate,
  getPeriodPresetLabel,
  getTerminologyForBusinessType,
  assessmentSnapshotFromDraft,
  isAssessmentReady,
  validateAllAssessmentSteps,
} from '../assessment-flow.rules';
import { TaxAssessmentReviewComponent } from '../../../shared/components/tax-assessment/tax-assessment-review.component';
import { TaxAssessmentComponent } from '../../../shared/components/tax-assessment/tax-assessment.component';
import { SimulatedSettlementRecord } from '../../../core/state/simulated-payment.rules';
import {
  buildAllIndividualSimulatedDocuments,
  buildSimulatedDocumentSourceFromSettlement,
  SimulatedDocumentKind,
  triggerSimulatedDocumentDownload,
} from '../../individual-return/individual-simulated-documents.rules';
import { IndividualHistoricalSectionComponent } from '../../individual-return/individual-historical-section.component';
import { evaluateIndividualRevisionEligibility } from '../../individual-return/individual-revised-return.rules';

type ContextMode = 'regular-return' | 'tax-record';
type RegularPageView = 'start' | 'review' | 'summary';

@Component({
  selector: 'er-service-context-view',
  standalone: true,
  imports: [
    CommonModule,
    AppButtonComponent,
    ConfirmDialogComponent,
    EmptyStateComponent,
    PageFrameComponent,
    RecordRegisterComponent,
    StatusBadgeComponent,
    TaxAssessmentComponent,
    TaxAssessmentReviewComponent,
    IndividualHistoricalSectionComponent,
  ],
  template: `
    <div class="er-service-context">
      @if (mode !== 'tax-record') {
        <div class="mb-2 d-none d-md-block">
          <er-button
            label="Return to Dashboard"
            icon="fi-rr-arrow-left"
            variant="quiet"
            size="md"
            (clicked)="goHome()"
          />
        </div>
      }

      @if (mode === 'regular-return' && regularView() === 'review' && businessState.selectedBusiness(); as biz) {
        <!-- Reusable Full-Page Review Tax Assessment -->
        @if (activeAssessmentDraft(); as draft) {
          <er-tax-assessment-review
            [draft]="draft"
            [businessName]="biz.name"
            (editStepRequested)="openAssessmentStep($event, true)"
            (saveDraftClicked)="saveReviewDraft()"
            (closed)="closeReview()"
            (previousClicked)="openAssessmentStep(3, false)"
            (continueClicked)="confirmAndStartAssessment()"
          />
        }
      } @else {
        <er-page-frame [title]="pageTitle" [subtitle]="pageSubtitle">
          @if (!accountSession.isIndividual()) {
            <div page-actions class="d-flex flex-wrap gap-2">
              <er-button
                label="Open Audited Accounts"
                icon="fi-rr-arrow-right"
                iconPosition="end"
                variant="primary"
                size="xl"
                (clicked)="goAuditedAccounts()"
              />
            </div>
          }

        @if (!accountSession.isIndividual() && businessState.selectedBusiness(); as biz) {
          <section page-summary class="er-surface-strip er-entity-card">
            <div class="er-entity-row d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div class="min-w-0">
                <div class="d-flex align-items-center gap-2">
                  <span class="fw-semibold text-dark text-truncate">{{ biz.name }}</span>
                  <span class="er-inline-meta er-entity-badge-desktop">AY {{ shell.selectedAssessmentYear() }}</span>
                </div>
                <div class="small text-secondary">
                  Active entity
                  <span class="er-entity-badge-mobile"> · AY {{ shell.selectedAssessmentYear() }}</span>
                </div>
              </div>
              <div class="er-entity-actions d-flex flex-wrap align-items-center gap-2">
                <er-button
                  label="Manage Business"
                  icon="fi-rr-settings"
                  variant="secondary"
                  size="md"
                  (clicked)="goBusinesses()"
                />
              </div>
            </div>
          </section>
        }

        @if (mode === 'tax-record') {
          @if (!accountSession.isIndividual()) {
          <div class="mb-3" data-er-tax-record-drafts>
            <er-record-register
              title="Saved Working Drafts"
              [countLabel]="filteredDrafts().length + (filteredDrafts().length === 1 ? ' draft' : ' drafts')"
              [searchable]="true"
              searchPlaceholder="Search draft, year, or status"
              searchAriaLabel="Search saved working drafts"
              [searchQuery]="draftSearchQuery()"
              [filters]="draftFilterFields()"
              [filterValues]="draftFilterValues()"
              filterButtonAriaLabel="Filter saved drafts by year or status"
              filterPanelTestId="drafts-filters"
              [customBody]="true"
              aria-labelledby="er-saved-drafts-heading"
              (searchChange)="draftSearchQuery.set($event)"
              (filtersApply)="onDraftFiltersApply($event)"
              (filtersReset)="resetDraftFilters()"
            >
              <div register-actions class="d-flex flex-wrap align-items-center gap-2">
                <er-button
                  label="Start new Audited Accounts"
                  icon="fi-rr-plus"
                  variant="secondary"
                  size="md"
                  (clicked)="requestStartNewCorporate()"
                />
                @if (recentWork.visibleDrafts().length > 0) {
                  <er-button
                    label="Clear recent list"
                    icon="fi-rr-eye-crossed"
                    variant="quiet"
                    size="md"
                    (clicked)="recentWork.clearRecentListOnly()"
                  />
                }
                @if (recentWork.hiddenDraftCount() > 0) {
                  <er-button
                    [label]="'Show hidden (' + recentWork.hiddenDraftCount() + ')'"
                    icon="fi-rr-rotate-left"
                    variant="quiet"
                    size="md"
                    (clicked)="recentWork.restoreRecentList()"
                  />
                }
              </div>

              @if (recentWork.storageError(); as err) {
                <div register-notice class="mb-2" role="alert">
                  <div class="alert alert-warning mb-0 small">{{ err }}</div>
                </div>
              }

              <div register-body class="er-tr-row-list">
                @if (filteredDrafts().length > 0) {
                  @for (draft of filteredDrafts(); track draft.id) {
                    <article class="er-tr-row-card list-group-item">
                      <div class="er-tr-row-main min-w-0">
                        <div class="er-tr-row-title-line">
                          <span class="er-tr-row-title">{{ draft.title }}</span>
                          <span class="er-tr-status-pill" [attr.data-variant]="draft.statusVariant">
                            <span class="er-tr-status-dot" aria-hidden="true"></span>
                            {{ draft.statusLabel }}
                          </span>
                        </div>
                        <div class="er-tr-row-meta">
                          <span>{{ draft.journey === 'individual-regular' ? 'Individual Regular' : 'Audited Accounts' }}</span>
                          <span aria-hidden="true">·</span>
                          <span class="er-tabular">AY {{ draft.assessmentYear }}</span>
                          <span aria-hidden="true">·</span>
                          <span>{{ draft.subtitle }}</span>
                          <span aria-hidden="true">·</span>
                          <span>{{ draft.updatedAtLabel }}</span>
                        </div>
                      </div>

                      <div class="er-tr-row-actions">
                        <er-button
                          label="Resume"
                          icon="fi-rr-arrow-right"
                          iconPosition="end"
                          variant="secondary"
                          size="md"
                          (clicked)="recentWork.resumeDraft(draft)"
                        />
                        <er-button
                          label="Clear & start new"
                          icon="fi-rr-refresh"
                          variant="quiet"
                          size="md"
                          (clicked)="requestDeleteDraft(draft, true)"
                        />
                        <er-button
                          label="Delete draft"
                          icon="fi-rr-trash"
                          variant="destructive-outline"
                          size="md"
                          (clicked)="requestDeleteDraft(draft, false)"
                        />
                      </div>
                    </article>
                  }
                } @else if (recentWork.hiddenDraftCount() > 0) {
                  <div class="er-tr-compact-empty">
                    <er-button
                      [label]="'Show saved drafts (' + recentWork.hiddenDraftCount() + ')'"
                      icon="fi-rr-rotate-left"
                      variant="secondary"
                      size="md"
                      (clicked)="recentWork.restoreRecentList()"
                    />
                  </div>
                } @else {
                  <div class="er-tr-compact-empty">
                    <span>{{ recentWork.visibleDrafts().length > 0 ? 'No saved drafts match your search or filters.' : 'No saved drafts for this assessment year.' }}</span>
                    @if (recentWork.visibleDrafts().length > 0) {
                      <er-button
                        label="Reset filters"
                        variant="quiet"
                        size="md"
                        (clicked)="resetDraftFilters()"
                      />
                    }
                  </div>
                }
              </div>
            </er-record-register>
          </div>
          }

          @if (accountSession.isIndividual()) {
            @if (submittedIndividualOriginal(); as orig) {
              <section class="er-surface-strip mb-3" data-er-tax-record-individual-status>
                <div class="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-2">
                  <div class="min-w-0">
                    <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                      <span class="fw-semibold text-dark">Submitted Return</span>
                      <span class="er-inline-meta er-tabular">AY {{ orig.assessmentYear }}</span>
                      @if (revisionEligibility()?.eligible) {
                        <er-status-badge label="Eligible for revision" variant="success" data-er-tax-record-revision-badge />
                      } @else {
                        <er-status-badge label="Revision unavailable" variant="neutral" data-er-tax-record-revision-badge />
                      }
                    </div>
                    <div class="small text-secondary er-tabular">
                      Ref: {{ orig.submissionRef || orig.returnId }} · TIN {{ orig.entityId }}
                      @if (!revisionEligibility()?.eligible && revisionEligibility()?.reasons?.[0]; as reason) {
                        <span class="d-block mt-1 text-secondary" data-er-tax-record-ineligible-reason>{{ reason }}</span>
                      }
                    </div>
                  </div>
                  @if (revisionEligibility()?.eligible) {
                    <er-button
                      label="Open Revised Return"
                      icon="fi-rr-arrow-right"
                      iconPosition="end"
                      variant="primary"
                      size="md"
                      (clicked)="openIndividualRevisedReturn(orig)"
                    />
                  }
                </div>
                <div class="d-flex flex-wrap align-items-center gap-2 mt-3 pt-2 border-top" data-er-tax-record-sim-docs>
                  <span class="small text-secondary me-1">Documents:</span>
                  @for (doc of individualSimulatedDocsFor(orig); track doc.kind) {
                    <er-button
                      [label]="doc.labelEn"
                      icon="fi-rr-download"
                      variant="secondary"
                      size="md"
                      [attr.data-er-sim-doc-btn]="doc.kind"
                      (clicked)="downloadIndividualSimulatedDoc(orig, doc.kind)"
                    />
                  }
                </div>
              </section>
            }

            <div class="mb-3" data-er-tax-record-services>
              <er-record-register
                title="Tax Record services"
                [countLabel]="filteredTaxRecordServices().length + (filteredTaxRecordServices().length === 1 ? ' service' : ' services')"
                [searchable]="true"
                searchPlaceholder="Search service or status"
                searchAriaLabel="Search Tax Record services"
                [searchQuery]="trServiceSearchQuery()"
                [filters]="trServiceFilterFields"
                [filterValues]="trServiceFilterValues()"
                filterButtonAriaLabel="Filter Tax Record services by availability"
                filterPanelTestId="tr-services-filters"
                [customBody]="true"
                (searchChange)="trServiceSearchQuery.set($event)"
                (filtersApply)="onTrServiceFiltersApply($event)"
                (filtersReset)="resetTrServiceFilters()"
              >
                <div register-body class="er-tr-row-list">
                  @for (svc of filteredTaxRecordServices(); track svc.id) {
                    <article class="er-tr-row-card" [attr.data-er-tr-service]="svc.id">
                      <div class="er-tr-row-main min-w-0">
                        <div class="er-tr-row-title-line">
                          <i [class]="'fi ' + svc.icon + ' text-secondary'" aria-hidden="true"></i>
                          <span class="er-tr-row-title">{{ svc.title }}</span>
                          <er-status-badge [label]="svc.badgeLabel" [variant]="svc.badgeVariant" />
                        </div>
                        <div class="er-tr-row-meta">{{ svc.description }}</div>
                      </div>
                      @if (svc.actionKind === 'download' && svc.docKind) {
                        @if (submittedIndividualOriginal(); as orig) {
                          <er-button
                            label="Download"
                            icon="fi-rr-download"
                            variant="secondary"
                            size="md"
                            (clicked)="downloadIndividualSimulatedDoc(orig, svc.docKind)"
                          />
                        }
                      } @else if (svc.actionKind === 'history') {
                        <er-button
                          label="Open history"
                          icon="fi-rr-arrow-right"
                          iconPosition="end"
                          variant="secondary"
                          size="md"
                          (clicked)="goPaymentTransactionHistory()"
                        />
                      }
                    </article>
                  } @empty {
                    <div class="er-tr-compact-empty">
                      <span>No Tax Record services match your search or filter.</span>
                      <er-button
                        label="Reset filters"
                        variant="quiet"
                        size="md"
                        (clicked)="resetTrServiceFilters()"
                      />
                    </div>
                  }
                </div>
              </er-record-register>
            </div>

            <er-individual-historical-section />
          } @else {
            <div class="mb-3">
              <er-record-register
                title="Corporate Modules"
                [countLabel]="filteredCorporateModules().length + (filteredCorporateModules().length === 1 ? ' module' : ' modules')"
                [searchable]="true"
                searchPlaceholder="Search modules"
                searchAriaLabel="Search corporate modules"
                [searchQuery]="moduleSearchQuery()"
                [filters]="moduleFilterFields"
                [filterValues]="moduleFilterValues()"
                filterButtonAriaLabel="Filter corporate modules by group"
                filterPanelTestId="module-filters"
                [customBody]="true"
                (searchChange)="moduleSearchQuery.set($event)"
                (filtersApply)="onModuleFiltersApply($event)"
                (filtersReset)="resetModuleFilters()"
              >
                <div register-body class="er-tr-row-list">
                  @for (mod of filteredCorporateModules(); track mod.id) {
                    <article class="er-tr-row-card">
                      <div class="er-tr-row-main min-w-0">
                        <div class="er-tr-row-title">{{ mod.title }}</div>
                        <div class="er-tr-row-meta">{{ mod.description }}</div>
                      </div>
                      <er-button
                        [label]="mod.actionLabel"
                        [icon]="mod.icon"
                        [iconPosition]="mod.iconPosition"
                        variant="secondary"
                        size="md"
                        (clicked)="openCorporateModule(mod.id)"
                      />
                    </article>
                  } @empty {
                    <div class="er-tr-compact-empty">
                      <span>No modules match your search or filter.</span>
                      <er-button
                        label="Reset filters"
                        variant="quiet"
                        size="md"
                        (clicked)="resetModuleFilters()"
                      />
                    </div>
                  }
                </div>
              </er-record-register>
            </div>

            <section class="er-surface-strip">
              <div class="er-tr-inline-status flex-column flex-md-row align-items-start align-items-md-center gap-3">
                <div class="d-flex align-items-center gap-3 min-w-0 flex-grow-1">
                  <span class="er-tr-inline-icon" aria-hidden="true">
                    <i class="fi fi-rr-folder"></i>
                  </span>
                  <div class="min-w-0">
                    <div class="fw-semibold text-dark er-tr-inline-title">No submitted returns for AY {{ shell.selectedAssessmentYear() }}</div>
                    <div class="small text-secondary">Continue working on your drafts or complete a return submission.</div>
                  </div>
                </div>
                <div class="flex-shrink-0">
                  <er-button
                    label="Continue Audited Accounts"
                    icon="fi-rr-memo-circle-check"
                    variant="secondary"
                    size="md"
                    (clicked)="goAuditedAccounts()"
                  />
                </div>
              </div>
            </section>
          }
        } @else {
          <!-- Regular eReturn: Start / Resume / Saved Tax Assessment Summary -->
          @if (businessState.selectedBusiness(); as biz) {
            @let draft = activeAssessmentDraft();
            @if (regularView() === 'summary' && draft) {
              <section class="er-card overflow-hidden mb-3" aria-labelledby="er-saved-summary-heading">
                <div class="er-section-bar d-flex flex-wrap align-items-center justify-content-between gap-2">
                  <div class="d-flex flex-wrap align-items-center gap-2">
                    <h2 id="er-saved-summary-heading" class="h6 fw-semibold mb-0">
                      Tax assessment summary
                    </h2>
                    <er-status-badge label="Saved" variant="success" />
                  </div>
                  <span class="small text-secondary">{{ draft.updatedAtLabel }}</span>
                </div>

                <div class="p-3 p-md-4">
                  <div class="row g-3 mb-3">
                    <div class="col-12 col-md-4">
                      <div class="p-3 rounded-3 bg-light border h-100">
                        <div class="small text-secondary mb-1">Financial year</div>
                        <div class="fw-semibold text-dark small">
                          {{ formatDate(draft.incomeFromDate) }} – {{ formatDate(draft.incomeToDate) }}
                        </div>
                        <div class="small text-secondary mt-1">{{ presetLabel(draft.periodPreset) }} · Corporate Tax</div>
                      </div>
                    </div>

                    <div class="col-12 col-md-4">
                      <div class="p-3 rounded-3 bg-light border h-100">
                        <div class="small text-secondary mb-1">Status of assessee</div>
                        <div class="fw-semibold text-dark small">
                          {{ draft.assesseeStatus }}
                          @if (draft.assesseeStatus === 'Company') {
                            · {{ draft.isPublicCompany ? 'Public Company' : 'Private Company' }}
                          }
                        </div>
                        <div class="small text-secondary mt-1">{{ draft.businessLocation }}</div>
                          <div class="small text-secondary mt-1">{{ draft.businessType || 'Business type not set' }}</div>
                      </div>
                    </div>

                    <div class="col-12 col-md-4">
                      <div class="p-3 rounded-3 bg-light border h-100">
                        <div class="small text-secondary mb-1">Heads of income</div>
                        <div class="fw-semibold text-dark small text-capitalize">
                          Taxable income: {{ draft.hasTaxableIncome }}
                        </div>
                        @if (draft.hasTaxableIncome === 'yes' && draft.incomeHeads.length) {
                          <div class="small text-secondary mt-1">{{ draft.incomeHeads.join(', ') }}</div>
                        }
                        <div class="small text-secondary mt-1">
                          Exempt: <span class="text-capitalize">{{ draft.isFullyTaxExempt }}</span> ·
                          CSR: <span class="text-capitalize">{{ draft.hasCsrDonation }}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-3 border-top">
                    <div class="d-flex flex-wrap gap-2">
                      <er-button
                        label="Edit assessment"
                        icon="fi-rr-pencil"
                        variant="secondary"
                        size="md"
                        (clicked)="enterReviewView()"
                      />
                      <er-button
                        label="Clear & start new"
                        icon="fi-rr-refresh"
                        variant="destructive"
                        size="md"
                        (clicked)="requestClearActiveCorporate()"
                      />
                    </div>
                    <er-button
                      label="Continue to auditor’s report"
                      icon="fi-rr-arrow-right"
                      iconPosition="end"
                      variant="primary"
                      size="xl"
                      (clicked)="continueToAuditorReport()"
                    />
                  </div>
                </div>
              </section>
            } @else if (draft) {
              <!-- Partial / Incomplete Draft Resume Card -->
              <section class="er-card overflow-hidden mb-3" aria-labelledby="er-partial-assessment-heading">
                <div class="er-section-bar d-flex flex-wrap align-items-center justify-content-between gap-2">
                  <div class="d-flex flex-wrap align-items-center gap-2">
                    <h2 id="er-partial-assessment-heading" class="h6 fw-semibold mb-0">
                      Tax assessment draft
                    </h2>
                    <er-status-badge
                      [label]="'Draft · Step ' + (draft.lastCompletedStep || 1) + ' of 3'"
                      variant="warning"
                    />
                  </div>
                  <span class="small text-secondary">{{ draft.updatedAtLabel }}</span>
                </div>

                <div class="p-3 p-md-4">
                  <p class="small text-secondary mb-3">
                    Complete Tax Assessment to continue.
                  </p>

                  <div class="row g-3 mb-3">
                    <div class="col-12 col-md-4">
                      <div class="p-3 rounded-3 bg-light border h-100">
                        <div class="small text-secondary mb-1">Financial year</div>
                        <div class="fw-semibold text-dark small">
                          {{ draft.incomeFromDate ? formatDate(draft.incomeFromDate) + ' – ' + formatDate(draft.incomeToDate) : 'Not set' }}
                        </div>
                      </div>
                    </div>
                    <div class="col-12 col-md-4">
                      <div class="p-3 rounded-3 bg-light border h-100">
                        <div class="small text-secondary mb-1">Status &amp; location</div>
                        <div class="fw-semibold text-dark small">
                          {{ draft.assesseeStatus || 'Not set' }}
                          @if (draft.businessLocation) {
                            · {{ draft.businessLocation }}
                          }
                        </div>
                      </div>
                    </div>
                    <div class="col-12 col-md-4">
                      <div class="p-3 rounded-3 bg-light border h-100">
                        <div class="small text-secondary mb-1">Taxable income</div>
                        <div class="fw-semibold text-dark small text-capitalize">
                          {{ draft.hasTaxableIncome || 'Not set' }}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 pt-2 border-top">
                    <er-button
                      label="Clear & start new"
                      icon="fi-rr-refresh"
                      variant="destructive"
                      size="md"
                      (clicked)="requestClearActiveCorporate()"
                    />
                    <div class="d-flex flex-wrap gap-2">
                      @if (draft.reviewReady) {
                        <er-button
                          label="Open review"
                          icon="fi-rr-clipboard-check"
                          variant="secondary"
                          size="md"
                          (clicked)="enterReviewView()"
                        />
                      }
                      <er-button
                        label="Resume tax assessment"
                        icon="fi-rr-arrow-right"
                        iconPosition="end"
                        variant="primary"
                        size="xl"
                        (clicked)="resumeAssessmentDraft(draft)"
                      />
                    </div>
                  </div>
                </div>
              </section>
            } @else {
              <!-- Compact Initial Start Your Tax Assessment Card -->
              <section class="er-card p-4 p-md-5 text-center mb-3" aria-labelledby="er-start-assess-title">
                <div
                  class="mx-auto mb-3 d-inline-flex align-items-center justify-content-center rounded-circle er-icon-badge-52"
                >
                  <i class="fi fi-rr-settings-sliders" aria-hidden="true"></i>
                </div>
                <h2 id="er-start-assess-title" class="h5 fw-semibold text-dark mb-2">
                  Start your tax assessment
                </h2>
                <p class="small text-secondary mx-auto mb-4 er-maxw-460">
                  Confirm assessment year dates, status of assessee, and heads of income for {{ biz.name }} (AY {{ shell.selectedAssessmentYear() }}).
                </p>
                <er-button
                  label="Start tax assessment"
                  icon="fi-rr-arrow-right"
                  iconPosition="end"
                  variant="primary"
                  size="xl"
                  (clicked)="openAssessmentStep(1, false)"
                />
              </section>
            }

            <section class="er-card p-3" aria-label="Company overview links">
              <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <div>
                  <div class="small fw-semibold text-dark">Company Overview · {{ biz.name }}</div>
                  <div class="small text-secondary">
                    Jump directly to any return module for AY {{ shell.selectedAssessmentYear() }}
                  </div>
                </div>
                <div class="d-flex flex-wrap gap-2">
                  <er-button
                    label="Audited Accounts"
                    icon="fi-rr-memo-circle-check"
                    variant="secondary"
                    size="md"
                    (clicked)="goAuditedAccounts()"
                  />
                  <er-button
                    label="Income Computation Sheet"
                    icon="fi-rr-calculator-simple"
                    variant="secondary"
                    size="md"
                    (clicked)="goIncomeComputation()"
                  />
                  <er-button
                    label="Appendix 10 Certificate"
                    icon="fi-rr-badge-check"
                    variant="secondary"
                    size="md"
                    (clicked)="goAppendix10()"
                  />
                </div>
              </div>
            </section>
          } @else {
            <section class="er-card p-3">
              <er-empty-state
                title="Select a business first"
                description="Add or select an active business in Manage Business before configuring your Regular eReturn assessment."
                icon="fi-rr-triangle-warning"
                actionLabel="Manage Business"
                actionIcon="fi-rr-settings"
                (actionClicked)="goBusinesses()"
              />
            </section>
          }
        }
        </er-page-frame>
      }

      @if (mode === 'regular-return' && businessState.selectedBusiness(); as biz) {
        <!-- Reusable Progressive 3-Step + Review Tax Assessment Modal -->
        <er-tax-assessment
          mode="corporate"
          presentation="modal"
          [open]="assessmentPanelOpen()"
          [businessId]="biz.id"
          [assessmentYear]="shell.selectedAssessmentYear()"
          [initialStep]="assessmentInitialStep()"
          [returnToReview]="editingFromReview()"
          (closed)="assessmentPanelOpen.set(false)"
          (reviewRequested)="onReviewRequested($event)"
          (corporateConfirmed)="onCorporateConfirmedFromModal($event)"
        />
      }

      @if (pendingDraftConfirm(); as pending) {
        <er-confirm-dialog
          [open]="true"
          [title]="pending.title"
          [message]="pending.message"
          [confirmLabel]="pending.confirmLabel"
          cancelLabel="Cancel"
          variant="destructive"
          (cancelled)="pendingDraftConfirm.set(null)"
          (confirmed)="confirmPendingDraftAction()"
        />
      }
    </div>
  `,
  styles: [
    `
      .er-surface-strip {
        background: var(--er-bg-surface);
        border: 1px solid var(--er-border);
        border-radius: 16px;
        padding: 14px 18px;
        box-shadow: var(--er-shadow-xs);
      }

      .er-inline-meta {
        font-size: 0.8rem;
        font-weight: var(--er-fw-medium);
        color: var(--er-ink-muted);
        white-space: nowrap;
      }

      .er-tr-row-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .er-tr-row-card {
        display: flex;
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem 1rem;
        padding: 0.95rem 1.25rem;
        border: 1px solid var(--er-border);
        border-radius: var(--er-radius-md);
        background: var(--er-bg-surface);
        box-shadow: var(--er-shadow-xs);
        transition: border-color 0.14s ease, background-color 0.14s ease;

        &:hover {
          border-color: var(--er-border-strong);
          background: var(--er-bg-hover);
        }
      }

      .er-tr-row-main {
        flex: 1 1 auto;
      }

      .er-tr-row-title-line {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        margin-bottom: 2px;
      }

      .er-tr-row-title {
        font-size: 0.94rem;
        font-weight: var(--er-fw-semibold);
        color: var(--er-ink);
        line-height: 1.32;
      }

      .er-tr-row-meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 5px 6px;
        font-size: 0.82rem;
        color: var(--er-ink-muted);
        line-height: 1.35;
      }

      .er-tr-status-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: 0.76rem;
        font-weight: var(--er-fw-medium);
        padding: 2px 8px;
        border-radius: 6px;
        background: var(--er-neutral-bg);
        color: var(--er-neutral-ink);

        &[data-variant='warning'] {
          background: var(--er-warning-bg);
          color: var(--er-warning);
        }

        &[data-variant='success'] {
          background: var(--er-success-bg);
          color: var(--er-success);
        }

        &[data-variant='info'] {
          background: var(--er-primary-soft);
          color: var(--er-primary-dark);
        }

        &[data-variant='danger'] {
          background: var(--er-danger-bg);
          color: var(--er-danger);
        }
      }

      .er-tr-status-dot {
        width: 5px;
        height: 5px;
        border-radius: 50%;
        background: currentColor;
        flex-shrink: 0;
      }

      .er-tr-row-actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }

      .er-tr-compact-empty {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 12px 14px;
        border-radius: 10px;
        background: var(--er-bg-subtle);
        border: 1px solid var(--er-border);
        font-size: 0.85rem;
        color: var(--er-ink-muted);
      }

      .er-tr-inline-status {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }

      .er-tr-inline-icon {
        width: 38px;
        height: 38px;
        border-radius: 10px;
        background: var(--er-bg-subtle);
        border: 1px solid var(--er-border);
        color: var(--er-ink-muted);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 1.05rem;
        flex-shrink: 0;
      }

      .er-tr-inline-title {
        font-size: 0.92rem;
        line-height: 1.3;
      }

      .er-entity-badge-mobile {
        display: none;
      }

      @media (max-width: 900px) {
        .er-tr-row-card {
          flex-direction: column;
          align-items: stretch;
          gap: 10px;
        }

        .er-tr-row-actions {
          width: 100%;
          padding-top: 8px;
          border-top: 1px solid var(--er-border);
        }
      }

      @media (max-width: 760px) {
        .er-entity-badge-mobile {
          display: inline;
        }

        .er-entity-badge-desktop {
          display: none;
        }

        .er-surface-strip {
          padding: 12px 14px;
          border-radius: 16px;
        }

        .er-tr-row-actions {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 8px;

          ::ng-deep er-button {
            width: 100%;
            min-width: 0;
          }

          ::ng-deep er-button button {
            width: 100%;
            min-height: 40px;
            padding: 0 10px;
            border-radius: 10px;
            font-size: 0.8rem;
            justify-content: center;
          }

          ::ng-deep er-button:first-child {
            grid-column: 1 / -1;
          }
        }

        .er-entity-card {
          padding: 12px 14px !important;
        }

        .er-entity-row {
          flex-direction: column;
          align-items: stretch !important;
          gap: 10px !important;

          > .min-w-0 > .d-flex {
            justify-content: space-between;
            width: 100%;
          }

          > .min-w-0 .small {
            white-space: nowrap;
          }
        }

        .er-entity-actions {
          width: 100%;

          ::ng-deep er-button {
            width: 100%;
          }

          ::ng-deep er-button button {
            width: 100%;
            min-height: 40px;
            padding: 0 12px;
            border-radius: 10px;
            font-size: 0.8125rem;
            justify-content: center;
          }
        }

        .er-service-context {
          ::ng-deep er-page-header .er-page-header {
            gap: 10px !important;
            margin-bottom: 12px !important;
          }

          ::ng-deep er-page-header .er-page-title {
            font-size: 1.3rem;
            line-height: 1.25;
          }

          ::ng-deep er-page-header .er-page-subtitle {
            font-size: 0.8125rem;
          }

          ::ng-deep er-page-header .er-page-actions,
          ::ng-deep er-page-header [page-actions] {
            width: 100%;
          }

          ::ng-deep er-page-header [page-actions] er-button {
            width: 100%;
          }

          ::ng-deep er-page-header [page-actions] button {
            width: 100%;
            min-height: 44px;
            border-radius: 12px;
            font-size: 0.875rem;
            justify-content: center;
          }

          ::ng-deep .mb-2 > er-button button {
            min-height: 36px;
            padding: 0 8px 0 0;
            font-size: 0.8125rem;
          }

          .er-card {
            border-radius: 16px;
            box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
          }

          .er-section-bar {
            padding: 12px 14px;
            gap: 10px !important;

            .h6 {
              font-size: 0.9375rem;
            }

            > .d-flex:last-child {
              width: 100%;
              display: grid !important;
              grid-template-columns: 1fr;
              gap: 8px !important;

              ::ng-deep er-button {
                width: 100%;
                min-width: 0;
              }

              ::ng-deep er-button button {
                width: 100%;
                min-height: 44px;
                padding: 0 12px;
                border-radius: 10px;
                font-size: 0.85rem;
                line-height: 1.2;
                justify-content: center;
                white-space: nowrap;
                text-align: center;
              }
            }
          }

          .list-group-item {
            padding: 12px 14px !important;
            gap: 10px !important;

            > .d-flex {
              width: 100%;
              display: grid !important;
              grid-template-columns: repeat(2, minmax(0, 1fr));
              gap: 6px !important;

              ::ng-deep er-button {
                width: 100%;
              }

              ::ng-deep er-button button {
                width: 100%;
                min-height: 40px;
                padding: 0 10px;
                border-radius: 10px;
                font-size: 0.8rem;
              }

              ::ng-deep er-button:first-child {
                grid-column: 1 / -1;
              }
            }

            > er-button {
              width: 100%;

              ::ng-deep button {
                width: 100%;
                min-height: 40px;
                border-radius: 10px;
                font-size: 0.8125rem;
              }
            }
          }

          ::ng-deep er-empty-state .er-empty-state {
            padding: 20px 14px !important;
          }

          ::ng-deep er-empty-state .er-empty-icon {
            width: 40px;
            height: 40px;
            font-size: 1.1rem;
            margin-bottom: 8px !important;
          }

          ::ng-deep er-empty-state button {
            width: 100%;
            min-height: 44px;
            border-radius: 12px;
            font-size: 0.875rem;
          }

          section[aria-labelledby='er-start-assess-title'] {
            padding: 24px 16px !important;

            ::ng-deep er-button {
              width: 100%;
            }

            ::ng-deep er-button button {
              width: 100%;
              min-height: 46px;
              border-radius: 12px;
              font-size: 0.9rem;
              justify-content: center;
            }
          }

          section[aria-label='Company overview links'] {
            .d-flex.flex-wrap.gap-2 {
              width: 100%;
              flex-direction: column;
            }

            ::ng-deep er-button {
              width: 100%;
            }

            ::ng-deep er-button button {
              width: 100%;
              min-height: 42px;
              border-radius: 10px;
              font-size: 0.85rem;
              justify-content: center;
            }
          }
        }
      }
    `,
  ],
})
export class ServiceContextViewComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  protected readonly accountSession = inject(AccountSessionService);
  protected readonly simulatedPayment = inject(SimulatedPaymentService);
  protected readonly shell = inject(ShellStateService);
  protected readonly businessState = inject(BusinessStateService);
  protected readonly recentWork = inject(RecentWorkService);
  private readonly incomeStatementState = inject(IncomeStatementStateService);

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

  protected individualSimulatedDocsFor(orig: SimulatedSettlementRecord) {
    return buildAllIndividualSimulatedDocuments(buildSimulatedDocumentSourceFromSettlement(orig));
  }

  protected downloadIndividualSimulatedDoc(
    orig: SimulatedSettlementRecord,
    kind: SimulatedDocumentKind,
  ): void {
    const doc = this.individualSimulatedDocsFor(orig).find((d) => d.kind === kind);
    if (!doc) return;
    triggerSimulatedDocumentDownload(doc);
    this.toast.show(`Downloaded ${doc.labelEn}`, 'success');
  }

  protected readonly assessmentPanelOpen = signal<boolean>(false);
  protected readonly assessmentInitialStep = signal<1 | 2 | 3>(1);
  protected readonly editingFromReview = signal<boolean>(false);
  protected readonly pendingDraftConfirm = signal<{
    readonly title: string;
    readonly message: string;
    readonly confirmLabel: string;
    readonly run: () => void;
  } | null>(null);
  private readonly viewModeOverride = signal<RegularPageView | null>(null);

  protected readonly activeAssessmentDraft = computed(() =>
    this.shell.getAssessmentDraft(
      this.businessState.selectedBusiness()?.id,
      this.shell.selectedAssessmentYear(),
    ),
  );

  protected readonly regularView = computed<RegularPageView>(() => {
    const override = this.viewModeOverride();
    if (override) {
      return override;
    }
    const draft = this.activeAssessmentDraft();
    if (isAssessmentReady(draft)) {
      return 'summary';
    }
    return 'start';
  });

  protected readonly draftSearchQuery = signal<string>('');
  protected readonly draftYearFilter = signal<string>('all');
  protected readonly draftStatusFilter = signal<string>('all');
  protected readonly moduleSearchQuery = signal<string>('');
  protected readonly moduleGroupFilter = signal<string>('all');
  protected readonly trServiceSearchQuery = signal<string>('');
  protected readonly trServiceStatusFilter = signal<string>('all');

  protected readonly draftFilterFields = computed<readonly RegisterFilterField[]>(() => {
    const years = Array.from(
      new Set(this.recentWork.visibleDrafts().map((d) => d.assessmentYear)),
    ).sort((a, b) => b.localeCompare(a));
    const statuses = Array.from(
      new Set(this.recentWork.visibleDrafts().map((d) => d.statusLabel)),
    ).sort();
    return [
      {
        id: 'year',
        label: 'Assessment year',
        testId: 'draft-year-filter',
        options: [
          { value: 'all', label: 'All years' },
          ...years.map((y) => ({ value: y, label: `AY ${y}` })),
        ],
      },
      {
        id: 'status',
        label: 'Status',
        testId: 'draft-status-filter',
        options: [
          { value: 'all', label: 'All statuses' },
          ...statuses.map((s) => ({ value: s, label: s })),
        ],
      },
    ];
  });

  protected readonly draftFilterValues = computed<RegisterFilterValues>(() => ({
    year: this.draftYearFilter(),
    status: this.draftStatusFilter(),
  }));

  protected readonly filteredDrafts = computed(() => {
    const year = this.draftYearFilter();
    const status = this.draftStatusFilter();
    const needle = this.draftSearchQuery().trim().toLowerCase();
    return this.recentWork.visibleDrafts().filter((draft) => {
      if (year !== 'all' && draft.assessmentYear !== year) return false;
      if (status !== 'all' && draft.statusLabel !== status) return false;
      if (!needle) return true;
      const text = `${draft.title} ${draft.subtitle} ${draft.assessmentYear} ${draft.statusLabel}`.toLowerCase();
      return text.includes(needle);
    });
  });

  protected readonly moduleFilterFields: readonly RegisterFilterField[] = [
    {
      id: 'group',
      label: 'Module group',
      testId: 'module-group-filter',
      options: [
        { value: 'all', label: 'All modules' },
        { value: 'accounts', label: 'Audited accounts' },
        { value: 'computation', label: 'Tax computation' },
        { value: 'reports', label: 'Certificates & print' },
      ],
    },
  ];

  private readonly corporateModules = [
    {
      id: 'workspace' as const,
      group: 'accounts',
      title: 'Audited Accounts Workspace',
      description: "Auditor's report, Balance sheet, Income statement, Cashflow, Changes in equity, and Notes",
      actionLabel: 'Open Workspace',
      icon: 'fi-rr-arrow-right',
      iconPosition: 'end' as const,
    },
    {
      id: 'computation' as const,
      group: 'computation',
      title: 'Income Computation Sheet',
      description: 'Business income, allowable/inadmissible adjustments, and tax liability schedule',
      actionLabel: 'Open Computation',
      icon: 'fi-rr-calculator-simple',
      iconPosition: 'start' as const,
    },
    {
      id: 'appendix10' as const,
      group: 'reports',
      title: 'Appendix 10 Certificate',
      description: 'Certificate of Income Computation under Section 73 of the Income Tax Act, 2023',
      actionLabel: 'Open Appendix 10',
      icon: 'fi-rr-badge-check',
      iconPosition: 'start' as const,
    },
    {
      id: 'fullView' as const,
      group: 'reports',
      title: "Auditor's Report Full View",
      description: 'Unified printable Audited Accounts document stream with Index navigation',
      actionLabel: 'Open Full View',
      icon: 'fi-rr-document',
      iconPosition: 'start' as const,
    },
  ];

  protected readonly moduleFilterValues = computed<RegisterFilterValues>(() => ({
    group: this.moduleGroupFilter(),
  }));

  protected readonly filteredCorporateModules = computed(() => {
    const group = this.moduleGroupFilter();
    const needle = this.moduleSearchQuery().trim().toLowerCase();
    return this.corporateModules.filter((mod) => {
      if (group !== 'all' && mod.group !== group) return false;
      if (!needle) return true;
      return `${mod.title} ${mod.description}`.toLowerCase().includes(needle);
    });
  });

  protected onDraftFiltersApply(values: Record<string, string>): void {
    this.draftYearFilter.set(values['year'] || 'all');
    this.draftStatusFilter.set(values['status'] || 'all');
  }

  protected resetDraftFilters(): void {
    this.draftSearchQuery.set('');
    this.draftYearFilter.set('all');
    this.draftStatusFilter.set('all');
  }

  protected onModuleFiltersApply(values: Record<string, string>): void {
    this.moduleGroupFilter.set(values['group'] || 'all');
  }

  protected resetModuleFilters(): void {
    this.moduleSearchQuery.set('');
    this.moduleGroupFilter.set('all');
  }

  protected readonly trServiceFilterFields: readonly RegisterFilterField[] = [
    {
      id: 'status',
      label: 'Availability',
      testId: 'tr-service-status-filter',
      defaultValue: 'all',
      options: [
        { value: 'all', label: 'All statuses' },
        { value: 'available', label: 'Available locally' },
        { value: 'unverified', label: 'Unverified' },
        { value: 'none', label: 'No submission' },
      ],
    },
  ];

  protected readonly trServiceFilterValues = computed<RegisterFilterValues>(() => ({
    status: this.trServiceStatusFilter(),
  }));

  private readonly individualTaxRecordServices = computed(() => {
    const hasSubmission = Boolean(this.submittedIndividualOriginal());
    const docStatus: 'available' | 'none' = hasSubmission ? 'available' : 'none';
    const docBadgeLabel = hasSubmission ? 'Available locally' : 'No submission';
    const docBadgeVariant: 'success' | 'neutral' = hasSubmission ? 'success' : 'neutral';

    return [
      {
        id: 'tin-certificate',
        icon: 'fi-rr-badge-check',
        title: 'TIN Certificate',
        description: 'Authenticated certificate download workflow was not observed in staging; unavailable in local mode.',
        status: 'unverified' as const,
        badgeLabel: 'Unverified',
        badgeVariant: 'neutral' as const,
        actionKind: null,
        docKind: null as SimulatedDocumentKind | null,
      },
      {
        id: 'express-psr-request',
        icon: 'fi-rr-shield-check',
        title: 'Express Certificate / PSR Verification Request',
        description: 'Authenticated request workflow was not observed in staging; public PSR lookup is not substituted.',
        status: 'unverified' as const,
        badgeLabel: 'Unverified',
        badgeVariant: 'neutral' as const,
        actionKind: null,
        docKind: null as SimulatedDocumentKind | null,
      },
      {
        id: 'certificate-status',
        icon: 'fi-rr-clock',
        title: 'Certificate Status',
        description: 'Authenticated processing status feed is unavailable in local mode.',
        status: 'unverified' as const,
        badgeLabel: 'Unverified',
        badgeVariant: 'neutral' as const,
        actionKind: null,
        docKind: null as SimulatedDocumentKind | null,
      },
      {
        id: 'acknowledgement',
        icon: 'fi-rr-document',
        title: 'Acknowledgement',
        description: 'Local simulated acknowledgement generated after return submission.',
        status: docStatus,
        badgeLabel: docBadgeLabel,
        badgeVariant: docBadgeVariant,
        actionKind: 'download' as const,
        docKind: 'acknowledgement' as SimulatedDocumentKind,
      },
      {
        id: 'return',
        icon: 'fi-rr-file-invoice',
        title: 'Return',
        description: 'Local simulated return copy for the selected assessment year.',
        status: docStatus,
        badgeLabel: docBadgeLabel,
        badgeVariant: docBadgeVariant,
        actionKind: 'download' as const,
        docKind: 'return' as SimulatedDocumentKind,
      },
      {
        id: 'challan',
        icon: 'fi-rr-receipt',
        title: 'Challan',
        description: 'Local simulated payment challan copy generated from return payment.',
        status: docStatus,
        badgeLabel: docBadgeLabel,
        badgeVariant: docBadgeVariant,
        actionKind: 'download' as const,
        docKind: 'challan' as SimulatedDocumentKind,
      },
      {
        id: 'history',
        icon: 'fi-rr-rotate-left',
        title: 'History',
        description: 'Prior return snapshots appear below and in Ledger → Payment & Transaction History.',
        status: 'available' as const,
        badgeLabel: 'Available locally',
        badgeVariant: 'success' as const,
        actionKind: 'history' as const,
        docKind: null as SimulatedDocumentKind | null,
      },
    ];
  });

  protected readonly filteredTaxRecordServices = computed(() => {
    const status = this.trServiceStatusFilter();
    const needle = this.trServiceSearchQuery().trim().toLowerCase();
    return this.individualTaxRecordServices().filter((svc) => {
      if (status !== 'all' && svc.status !== status) return false;
      if (!needle) return true;
      return `${svc.title} ${svc.description} ${svc.badgeLabel}`.toLowerCase().includes(needle);
    });
  });

  protected onTrServiceFiltersApply(values: Record<string, string>): void {
    this.trServiceStatusFilter.set(values['status'] || 'all');
  }

  protected resetTrServiceFilters(): void {
    this.trServiceSearchQuery.set('');
    this.trServiceStatusFilter.set('all');
  }

  protected openCorporateModule(id: 'workspace' | 'computation' | 'appendix10' | 'fullView'): void {
    if (id === 'workspace') this.goAuditedAccounts();
    else if (id === 'computation') this.goIncomeComputation();
    else if (id === 'appendix10') this.goAppendix10();
    else this.goAuditorReportFullView();
  }

  private lastCtxKey = '';

  constructor() {
    effect(() => {
      const bizId = this.businessState.selectedBusiness()?.id ?? '';
      const ay = this.shell.selectedAssessmentYear();
      const ctxKey = `${bizId}::${ay}`;
      if (ctxKey !== this.lastCtxKey) {
        this.lastCtxKey = ctxKey;
        this.viewModeOverride.set(null);
        this.assessmentPanelOpen.set(false);
        if (this.mode === 'regular-return' && this.route.snapshot.queryParamMap.get('start') === 'assessment') {
          const draft = this.shell.getAssessmentDraft(bizId, ay);
          const invalid = draft ? validateAllAssessmentSteps(assessmentSnapshotFromDraft(draft)).firstInvalidStep : null;
          if (!isAssessmentReady(draft)) {
            this.openAssessmentStep(invalid ?? draft?.lastCompletedStep ?? 1, false);
          }
        }
      }
    });
  }

  get mode(): ContextMode {
    return (this.route.snapshot.data['mode'] as ContextMode | undefined) ?? 'regular-return';
  }

  get pageTitle(): string {
    switch (this.mode) {
      case 'tax-record':
        return 'Tax Record';
      default:
        return 'Regular eReturn';
    }
  }

  get pageSubtitle(): string {
    switch (this.mode) {
      case 'tax-record':
        return this.accountSession.isIndividual()
          ? `Filed returns · AY ${this.shell.selectedAssessmentYear()}`
          : `Working drafts and submission status · AY ${this.shell.selectedAssessmentYear()}`;
      default:
        return `Tax assessment and corporate return entry · AY ${this.shell.selectedAssessmentYear()}`;
    }
  }

  protected formatDate(iso: string | null | undefined): string {
    return formatReadableDate(iso);
  }

  protected presetLabel(preset: 'july-june' | 'jan-dec' | 'custom' | ''): string {
    return getPeriodPresetLabel(preset);
  }

  protected openAssessmentStep(step: 1 | 2 | 3, returnToReview: boolean): void {
    this.assessmentInitialStep.set(step);
    this.editingFromReview.set(returnToReview);
    this.assessmentPanelOpen.set(true);
  }

  protected resumeAssessmentDraft(draft: AssessmentDraft): void {
    const step = validateAllAssessmentSteps(assessmentSnapshotFromDraft(draft)).firstInvalidStep
      ?? draft.lastCompletedStep ?? 1;
    this.openAssessmentStep(step, false);
  }

  protected enterReviewView(): void {
    this.viewModeOverride.set('review');
  }

  protected closeReview(): void {
    const draft = this.activeAssessmentDraft();
    this.viewModeOverride.set(draft?.completed ? 'summary' : 'start');
  }

  protected onReviewRequested(_draft: AssessmentDraft): void {
    this.assessmentPanelOpen.set(false);
    this.editingFromReview.set(false);
    this.viewModeOverride.set('review');
  }

  protected onCorporateConfirmedFromModal(_draft: AssessmentDraft): void {
    this.assessmentPanelOpen.set(false);
    this.editingFromReview.set(false);
    this.confirmAndStartAssessment();
  }

  protected saveReviewDraft(): void {
    const draft = this.activeAssessmentDraft();
    if (!draft) {
      return;
    }
    const now = new Date();
    const res = this.shell.saveAssessmentDraft({
      ...draft,
      updatedAtLabel: `Saved at ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
    });
    if (res.ok) {
      this.toast.show('Assessment draft saved', 'success', 'Changes saved.');
    } else {
      this.toast.show(
        'Storage warning',
        'warning',
        res.error ?? 'Could not save assessment draft.',
      );
    }
  }

  protected continueToAuditorReport(): void {
    this.confirmAndStartAssessment();
  }

  protected confirmAndStartAssessment(): void {
    const draft = this.activeAssessmentDraft();
    if (!draft) {
      this.openAssessmentStep(1, false);
      return;
    }

    const check = validateAllAssessmentSteps(assessmentSnapshotFromDraft(draft));
    if (!check.valid && check.firstInvalidStep) {
      this.toast.show('Complete required details', 'warning', 'Resolve the missing or invalid assessment details before continuing.');
      this.openAssessmentStep(check.firstInvalidStep, false);
      return;
    }
    if (!draft.businessType) {
      this.openAssessmentStep(2, false);
      return;
    }

    if (draft.appliedBusinessType !== draft.businessType) {
      const terminology = getTerminologyForBusinessType(draft.businessType);
      const applied = this.incomeStatementState.applyBusinessTypeTerminology(terminology);
      if (!applied.ok) {
        this.toast.show('Storage warning', 'warning', applied.error ?? 'Could not apply business type terminology. Please retry.');
        return;
      }
    }

    const now = new Date();
    const confirmedDraft: AssessmentDraft = {
      ...draft,
      appliedBusinessType: draft.businessType,
      completed: true,
      reviewReady: true,
      lastCompletedStep: 3,
      updatedAtLabel: `Saved at ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
    };
    const res = this.shell.saveAssessmentDraft(confirmedDraft);
    if (!res.ok) {
      this.toast.show('Storage warning', 'warning', res.error ?? 'Could not persist the assessment. Please retry.');
      return;
    }

    this.toast.show('Tax assessment saved', 'success', 'The confirmed assessment is saved for this business and year.');
    void this.router.navigate(['/audited-accounts'], { queryParams: { tab: 'auditor-report' } });
  }

  goHome(): void {
    void this.router.navigate(['/home']);
  }

  goBusinesses(): void {
    void this.router.navigate(['/businesses']);
  }

  goTaxRecord(): void {
    void this.router.navigate(['/tax-record']);
  }

  goPaymentTransactionHistory(): void {
    void this.router.navigate(['/payment-transaction-history']);
  }

  openIndividualRevisedReturn(orig: {
    readonly assessmentYear: string;
    readonly entityId: string;
    readonly key: string;
  }): void {
    void this.router.navigate(['/revised-return'], {
      queryParams: {
        year: orig.assessmentYear,
        tin: orig.entityId,
        origKey: orig.key,
      },
    });
  }

  goAuditedAccounts(): void {
    const biz = this.businessState.selectedBusiness();
    if (!biz) {
      void this.router.navigate(['/audited-accounts']);
      return;
    }
    const targetTab = this.shell.getLastAuditedTab(biz.id, this.shell.selectedAssessmentYear());
    void this.router.navigate(['/audited-accounts'], {
      queryParams: { tab: targetTab },
    });
  }

  goAuditorReportFullView(): void {
    void this.router.navigate(['/audited-accounts'], {
      queryParams: { tab: 'auditor-report-view' },
    });
  }

  goIncomeComputation(): void {
    void this.router.navigate(['/income-computation']);
  }

  goAppendix10(): void {
    void this.router.navigate(['/income-computation'], {
      queryParams: { tab: 'appendix-10' },
    });
  }

  protected requestStartNewCorporate(): void {
    const biz = this.businessState.selectedBusiness();
    if (!biz) {
      this.goBusinesses();
      return;
    }
    const ay = this.shell.selectedAssessmentYear();
    if (!this.recentWork.hasSavedCorporateDraft(biz.id, ay)) {
      this.recentWork.startCleanCorporateWorkspace(biz.id, ay, biz.name);
      return;
    }
    this.requestClearActiveCorporate();
  }

  protected requestClearActiveCorporate(): void {
    const biz = this.businessState.selectedBusiness();
    if (!biz) {
      return;
    }
    const ay = this.shell.selectedAssessmentYear();
    this.pendingDraftConfirm.set({
      title: `Clear & start new · ${biz.name} (AY ${ay})`,
      message: `Audited Accounts · ${biz.name} · AY ${ay}. Removes only this company's AY ${ay} assessment, financial statements, linked notes, computation, and auditor's report draft, and starts a blank draft. Other businesses, other assessment years, and individual drafts remain untouched.`,
      confirmLabel: 'Clear & start new',
      run: () => {
        const res = this.recentWork.deleteCorporateDraft(biz.id, ay, biz.name, false);
        if (res.ok) {
          this.viewModeOverride.set('start');
          this.openAssessmentStep(1, false);
        }
      },
    });
  }

  protected requestDeleteDraft(draft: RecentDraftEntry, startNew: boolean): void {
    const journeyLabel =
      draft.journey === 'individual-regular' ? 'Individual Regular eReturn' : 'Audited Accounts';
    this.pendingDraftConfirm.set({
      title: startNew
        ? `Clear & start new · ${draft.title} (AY ${draft.assessmentYear})`
        : `Delete draft · ${draft.title} (AY ${draft.assessmentYear})`,
      message:
        draft.journey === 'individual-regular'
          ? `${journeyLabel} · ${draft.title} · AY ${draft.assessmentYear}. Removes only this individual regular draft without affecting other drafts or corporate workspaces.`
          : `${journeyLabel} · ${draft.title} · AY ${draft.assessmentYear}. Removes only this company's AY ${draft.assessmentYear} working draft and starts a blank draft.`,
      confirmLabel: startNew ? 'Clear & start new' : 'Delete draft',
      run: () => {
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
      },
    });
  }

  protected confirmPendingDraftAction(): void {
    const pending = this.pendingDraftConfirm();
    this.pendingDraftConfirm.set(null);
    pending?.run();
  }
}
