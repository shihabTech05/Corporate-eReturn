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
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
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
    PageHeaderComponent,
    StatusBadgeComponent,
    TaxAssessmentComponent,
    TaxAssessmentReviewComponent,
    IndividualHistoricalSectionComponent,
  ],
  template: `
    <div class="er-service-context">
      <div class="mb-2 d-none d-md-block">
        <er-button
          label="Return to Dashboard"
          icon="bi-arrow-left"
          variant="quiet"
          size="md"
          (clicked)="goHome()"
        />
      </div>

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
        <er-page-header [title]="pageTitle" [subtitle]="pageSubtitle">
          <div page-actions class="d-flex flex-wrap gap-2">
            @if (accountSession.isIndividual()) {
              <er-button
                label="Start new Individual Return"
                icon="bi-plus-lg"
                variant="primary"
                size="xl"
                (clicked)="recentWork.startNewIndividualReturn(shell.selectedAssessmentYear())"
              />
            } @else {
              <er-button
                label="Open Audited Accounts"
                icon="bi-arrow-right"
                iconPosition="end"
                variant="primary"
                size="xl"
                (clicked)="goAuditedAccounts()"
              />
            }
          </div>
        </er-page-header>

        @if (!accountSession.isIndividual() && businessState.selectedBusiness(); as biz) {
          <section class="er-card er-entity-card p-3 mb-3">
            <div class="er-entity-row d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div class="min-w-0">
                <div class="d-flex align-items-center gap-2 mb-1">
                  <span class="small text-secondary">Active Entity</span>
                  <er-status-badge class="er-entity-badge-mobile" [label]="'AY ' + shell.selectedAssessmentYear()" variant="info" />
                </div>
                <div class="fw-semibold text-dark text-truncate">{{ biz.name }}</div>
              </div>
              <div class="er-entity-actions d-flex flex-wrap align-items-center gap-2">
                <er-status-badge class="er-entity-badge-desktop" [label]="'AY ' + shell.selectedAssessmentYear()" variant="info" />
                <er-button
                  label="Manage Business"
                  icon="bi-gear"
                  variant="secondary"
                  size="md"
                  (clicked)="goBusinesses()"
                />
              </div>
            </div>
          </section>
        }

        @if (mode === 'tax-record') {
          <section class="er-card overflow-hidden mb-3" aria-labelledby="er-saved-drafts-heading" data-er-tax-record-drafts>
            <div class="er-section-bar d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div class="d-flex flex-wrap align-items-center gap-2">
                <h2 id="er-saved-drafts-heading" class="h6 fw-semibold mb-0">Saved Working Drafts</h2>
                <er-status-badge label="Local Prototype Session" variant="neutral" />
              </div>
              <div class="d-flex flex-wrap align-items-center gap-2">
                @if (!accountSession.isCompany()) {
                  <er-button
                    label="Start new Individual"
                    icon="bi-plus-lg"
                    variant="secondary"
                    size="md"
                    (clicked)="recentWork.startNewIndividualReturn(shell.selectedAssessmentYear())"
                  />
                }
                @if (!accountSession.isIndividual()) {
                  <er-button
                    label="Start new Audited Accounts"
                    icon="bi-plus-lg"
                    variant="secondary"
                    size="md"
                    (clicked)="requestStartNewCorporate()"
                  />
                }
                @if (recentWork.visibleDrafts().length > 0) {
                  <er-button
                    label="Clear recent list"
                    icon="bi-eye-slash"
                    variant="quiet"
                    size="md"
                    (clicked)="recentWork.clearRecentListOnly()"
                  />
                }
                @if (recentWork.hiddenDraftCount() > 0) {
                  <er-button
                    [label]="'Show hidden (' + recentWork.hiddenDraftCount() + ')'"
                    icon="bi-arrow-counterclockwise"
                    variant="quiet"
                    size="md"
                    (clicked)="recentWork.restoreRecentList()"
                  />
                }
              </div>
            </div>

            @if (recentWork.storageError(); as err) {
              <div class="p-3 border-bottom" role="alert">
                <div class="alert alert-warning mb-0 small">{{ err }}</div>
              </div>
            }

            @if (recentWork.visibleDrafts().length > 0) {
              <div class="list-group list-group-flush">
                @for (draft of recentWork.visibleDrafts(); track draft.id) {
                  <div class="list-group-item d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-2 py-3">
                    <div class="min-w-0">
                      <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                        <er-status-badge
                          [label]="draft.journey === 'individual-regular' ? 'Individual Regular' : 'Audited Accounts'"
                          [variant]="draft.journey === 'individual-regular' ? 'info' : 'neutral'"
                        />
                        <er-status-badge [label]="'AY ' + draft.assessmentYear" variant="neutral" />
                        <er-status-badge [label]="draft.statusLabel" [variant]="draft.statusVariant" />
                      </div>
                      <div class="fw-semibold text-dark">{{ draft.title }}</div>
                      <div class="small text-secondary">{{ draft.subtitle }} · {{ draft.updatedAtLabel }}</div>
                    </div>
                    <div class="d-flex flex-wrap align-items-center gap-2">
                      <er-button
                        label="Resume"
                        icon="bi-arrow-right"
                        iconPosition="end"
                        variant="secondary"
                        size="md"
                        (clicked)="recentWork.resumeDraft(draft)"
                      />
                      <er-button
                        label="Clear & start new"
                        icon="bi-arrow-repeat"
                        variant="quiet"
                        size="md"
                        (clicked)="requestDeleteDraft(draft, true)"
                      />
                      <er-button
                        label="Delete draft"
                        icon="bi-trash"
                        variant="destructive"
                        size="md"
                        (clicked)="requestDeleteDraft(draft, false)"
                      />
                    </div>
                  </div>
                }
              </div>
            } @else if (recentWork.hiddenDraftCount() > 0) {
              <div class="p-3 small text-secondary d-flex flex-wrap align-items-center justify-content-between gap-2">
                <span>Recent shortcuts are hidden ({{ recentWork.hiddenDraftCount() }} saved drafts retained in browser storage).</span>
                <er-button
                  label="Show saved drafts"
                  icon="bi-arrow-counterclockwise"
                  variant="secondary"
                  size="md"
                  (clicked)="recentWork.restoreRecentList()"
                />
              </div>
            } @else {
              <div class="p-3 small text-secondary">
                No saved working drafts yet in this browser session.
              </div>
            }
          </section>

          @if (accountSession.isIndividual()) {
            <section class="er-card p-3" data-er-tax-record-individual-status>
              @if (submittedIndividualOriginal(); as orig) {
                <div class="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-2">
                  <div>
                    <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                      <span class="fw-semibold text-dark">Submitted Local Individual Return (Simulated)</span>
                      <er-status-badge [label]="'AY ' + orig.assessmentYear" variant="info" />
                      <er-status-badge label="Revised Return Unlocked" variant="success" />
                    </div>
                    <div class="small text-secondary">
                      Ref: {{ orig.submissionRef || orig.returnId }} · TIN {{ orig.entityId }} · Simulated local submission (not filed with NBR).
                    </div>
                  </div>
                  <er-button
                    label="Open Revised Return"
                    icon="bi-arrow-right"
                    iconPosition="end"
                    variant="primary"
                    size="md"
                    (clicked)="openIndividualRevisedReturn(orig)"
                  />
                </div>
                <div class="d-flex flex-wrap align-items-center gap-2 mt-3 pt-2 border-top" data-er-tax-record-sim-docs>
                  <span class="small text-secondary me-1">Local simulated documents:</span>
                  @for (doc of individualSimulatedDocsFor(orig); track doc.kind) {
                    <er-button
                      [label]="doc.labelEn"
                      icon="bi-download"
                      variant="secondary"
                      size="md"
                      [attr.data-er-sim-doc-btn]="doc.kind"
                      (clicked)="downloadIndividualSimulatedDoc(orig, doc.kind)"
                    />
                  }
                </div>
              } @else {
                <er-empty-state
                  title="No locally submitted Individual return for this assessment year"
                  description="Complete simulated payment and local submission inside Individual Regular eReturn to record a local receipt and unlock Revised Return U/S-180(2)."
                  icon="bi-folder2"
                  actionLabel="Start new Individual Return"
                  actionIcon="bi-plus-lg"
                  (actionClicked)="recentWork.startNewIndividualReturn(shell.selectedAssessmentYear())"
                />
              }
            </section>

            <er-individual-historical-section />
          } @else {
            <section class="er-card overflow-hidden mb-3" aria-labelledby="er-working-drafts-heading">
              <div class="er-section-bar d-flex flex-wrap align-items-center justify-content-between gap-2">
                <h2 id="er-working-drafts-heading" class="h6 fw-semibold mb-0">Working Drafts</h2>
                <er-status-badge label="Local Prototype Session" variant="neutral" />
              </div>

              <div class="list-group list-group-flush">

                <div class="list-group-item d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-2 py-3">
                  <div>
                    <div class="fw-semibold text-dark">Audited Accounts Workspace</div>
                    <div class="small text-secondary">
                      Auditor's report, Balance sheet, Income statement, Cashflow, Changes in equity, and Notes
                    </div>
                  </div>
                  <er-button
                    label="Open Workspace"
                    icon="bi-arrow-right"
                    iconPosition="end"
                    variant="secondary"
                    size="md"
                    (clicked)="goAuditedAccounts()"
                  />
                </div>

                <div class="list-group-item d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-2 py-3">
                  <div>
                    <div class="fw-semibold text-dark">Income Computation Sheet</div>
                    <div class="small text-secondary">
                      Business income, allowable/inadmissible adjustments, and tax liability schedule
                    </div>
                  </div>
                  <er-button
                    label="Open Computation"
                    icon="bi-calculator"
                    variant="secondary"
                    size="md"
                    (clicked)="goIncomeComputation()"
                  />
                </div>

                <div class="list-group-item d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-2 py-3">
                  <div>
                    <div class="fw-semibold text-dark">Appendix 10 Certificate</div>
                    <div class="small text-secondary">
                      Certificate of Income Computation under Section 73 of the Income Tax Act, 2023
                    </div>
                  </div>
                  <er-button
                    label="Open Appendix 10"
                    icon="bi-patch-check"
                    variant="secondary"
                    size="md"
                    (clicked)="goAppendix10()"
                  />
                </div>

                <div class="list-group-item d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-2 py-3">
                  <div>
                    <div class="fw-semibold text-dark">Auditor's Report Full View</div>
                    <div class="small text-secondary">
                      Unified printable Audited Accounts document stream with Index navigation
                    </div>
                  </div>
                  <er-button
                    label="Open Full View"
                    icon="bi-file-earmark-text"
                    variant="secondary"
                    size="md"
                    (clicked)="goAuditorReportFullView()"
                  />
                </div>
              </div>
            </section>

            <section class="er-card p-3">
              <er-empty-state
                title="No submitted returns for this assessment year"
                description="Official NBR tax return submission is outside this local prototype. Continue editing working drafts or record simulated local completion inside Audited Accounts."
                icon="bi-folder2"
                actionLabel="Continue Audited Accounts"
                actionIcon="bi-journal-check"
                (actionClicked)="goAuditedAccounts()"
              />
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
                        icon="bi-pencil"
                        variant="secondary"
                        size="md"
                        (clicked)="enterReviewView()"
                      />
                      <er-button
                        label="Clear & start new"
                        icon="bi-arrow-repeat"
                        variant="destructive"
                        size="md"
                        (clicked)="requestClearActiveCorporate()"
                      />
                    </div>
                    <er-button
                      label="Continue to auditor’s report"
                      icon="bi-arrow-right"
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
                    Complete all three assessment information steps and review them before starting audited accounts for {{ biz.name }} (AY {{ shell.selectedAssessmentYear() }}).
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
                      icon="bi-arrow-repeat"
                      variant="destructive"
                      size="md"
                      (clicked)="requestClearActiveCorporate()"
                    />
                    <div class="d-flex flex-wrap gap-2">
                      @if (draft.reviewReady) {
                        <er-button
                          label="Open review"
                          icon="bi-clipboard-check"
                          variant="secondary"
                          size="md"
                          (clicked)="enterReviewView()"
                        />
                      }
                      <er-button
                        label="Resume tax assessment"
                        icon="bi-arrow-right"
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
                  <i class="bi bi-sliders" aria-hidden="true"></i>
                </div>
                <h2 id="er-start-assess-title" class="h5 fw-semibold text-dark mb-2">
                  Start your tax assessment
                </h2>
                <p class="small text-secondary mx-auto mb-4 er-maxw-460">
                  Confirm assessment year dates, status of assessee, and heads of income for {{ biz.name }} (AY {{ shell.selectedAssessmentYear() }}).
                </p>
                <er-button
                  label="Start tax assessment"
                  icon="bi-arrow-right"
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
                    icon="bi-journal-check"
                    variant="secondary"
                    size="md"
                    (clicked)="goAuditedAccounts()"
                  />
                  <er-button
                    label="Income Computation Sheet"
                    icon="bi-calculator"
                    variant="secondary"
                    size="md"
                    (clicked)="goIncomeComputation()"
                  />
                  <er-button
                    label="Appendix 10 Certificate"
                    icon="bi-patch-check"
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
                icon="bi-building-exclamation"
                actionLabel="Manage Business"
                actionIcon="bi-gear"
                (actionClicked)="goBusinesses()"
              />
            </section>
          }
        }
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
      .er-entity-badge-mobile {
        display: none;
      }

      @media (max-width: 760px) {
        .er-entity-badge-mobile {
          display: inline-flex;
        }

        .er-entity-badge-desktop {
          display: none;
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
    this.toast.show(`Downloaded ${doc.labelEn} (Simulated Local)`, 'success');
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
        return `Working drafts and submission status · AY ${this.shell.selectedAssessmentYear()}`;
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
      this.toast.show('Assessment draft saved', 'success', 'Saved in local browser storage.');
    } else {
      this.toast.show(
        'Storage warning',
        'warning',
        res.error ?? 'Could not save assessment draft to browser storage.',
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
      message: `Audited Accounts · ${biz.name} · AY ${ay}. Removes only this company's AY ${ay} assessment, financial statements, linked notes, computation, and auditor's report draft, and starts blank without reloading sample data. Other businesses, other assessment years, and individual drafts remain untouched.`,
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
          ? `${journeyLabel} · ${draft.title} · AY ${draft.assessmentYear}. Removes only this individual regular draft from browser storage without affecting other drafts or corporate workspaces.`
          : `${journeyLabel} · ${draft.title} · AY ${draft.assessmentYear}. Removes only this company's AY ${draft.assessmentYear} working draft and starts blank without reloading sample data.`,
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
