import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ShellStateService } from '../../../core/state/shell-state.service';
import { ToastService } from '../../../core/state/toast.service';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DetailDrawerComponent } from '../../../shared/components/detail-drawer/detail-drawer.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { BusinessStateService } from '../../business/business-state.service';
import { AssessmentWizardComponent } from '../assessment-wizard/assessment-wizard.component';

type ContextMode = 'regular-return' | 'tax-record' | 'revised-return';

@Component({
  selector: 'er-service-context-view',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    AppButtonComponent,
    AssessmentWizardComponent,
    ConfirmDialogComponent,
    DetailDrawerComponent,
    EmptyStateComponent,
    FormFieldComponent,
    PageHeaderComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="er-service-context">
      <div class="mb-2">
        <er-button
          label="Return to Dashboard"
          icon="bi-arrow-left"
          variant="quiet"
          size="sm"
          (clicked)="goHome()"
        />
      </div>

      <er-page-header [title]="pageTitle" [subtitle]="pageSubtitle">
        <div page-actions class="d-flex flex-wrap gap-2">
          <er-button
            label="Open Audited Accounts"
            icon="bi-arrow-right"
            iconPosition="end"
            variant="primary"
            size="sm"
            (clicked)="goAuditedAccounts()"
          />
        </div>
      </er-page-header>

      @if (businessState.selectedBusiness(); as biz) {
        <section class="er-card p-3 mb-3">
          <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div>
              <div class="small text-secondary">Active Entity</div>
              <div class="fw-semibold text-dark">{{ biz.name }}</div>
            </div>
            <div class="d-flex flex-wrap align-items-center gap-2">
              <er-status-badge [label]="'AY ' + shell.selectedAssessmentYear()" variant="info" />
              <er-button
                label="Manage Business"
                icon="bi-gear"
                variant="secondary"
                size="sm"
                (clicked)="goBusinesses()"
              />
            </div>
          </div>
        </section>
      }

      @if (mode === 'revised-return') {
        <section class="er-card overflow-hidden mb-3" aria-labelledby="er-rev-title">
          <div class="er-section-bar d-flex flex-wrap align-items-center justify-content-between gap-2">
            <h2 id="er-rev-title" class="h6 fw-semibold mb-0">
              Revised Return U/S-180(2) — Revision Draft Summary
            </h2>
            @if (activeRevisionDraft(); as draft) {
              <er-status-badge [label]="draft.updatedAtLabel" variant="success" />
            } @else {
              <er-status-badge label="No draft saved" variant="neutral" />
            }
          </div>

          <div class="p-3 p-md-4">
            @if (businessState.selectedBusiness(); as biz) {
              @if (activeRevisionDraft(); as draft) {
                <div class="row g-3 mb-3">
                  <div class="col-12 col-md-6">
                    <div class="p-3 rounded-3 bg-light border h-100">
                      <div class="small text-secondary mb-1">Original return reference</div>
                      <div class="fw-semibold text-dark">{{ draft.originalReturnRef }}</div>
                    </div>
                  </div>
                  <div class="col-12 col-md-6">
                    <div class="p-3 rounded-3 bg-light border h-100">
                      <div class="small text-secondary mb-1">Active entity &amp; assessment year</div>
                      <div class="fw-semibold text-dark">
                        {{ biz.name }} · AY {{ shell.selectedAssessmentYear() }}
                      </div>
                    </div>
                  </div>
                  <div class="col-12">
                    <div class="p-3 rounded-3 bg-light border">
                      <div class="small text-secondary mb-1">Reason for revision</div>
                      <div class="text-dark small">{{ draft.reason }}</div>
                    </div>
                  </div>
                </div>

                <div class="d-flex flex-wrap align-items-center justify-content-end gap-2 pt-2 border-top">
                  <er-button
                    label="View Tax Record"
                    icon="bi-folder2"
                    variant="secondary"
                    size="sm"
                    (clicked)="goTaxRecord()"
                  />
                  <er-button
                    label="Edit Revision Draft"
                    icon="bi-pencil"
                    variant="primary"
                    size="sm"
                    (clicked)="openRevisionPanel()"
                  />
                </div>
              } @else {
                <er-empty-state
                  title="No revised return draft for this assessment year"
                  description="Prepare a Section 180(2) revised corporate return draft in the side editor while keeping your entity summary visible."
                  icon="bi-file-earmark-diff"
                  actionLabel="Create Revision Draft"
                  actionIcon="bi-pencil-square"
                  (actionClicked)="openRevisionPanel()"
                />
              }
            } @else {
              <er-empty-state
                title="Select a business first"
                description="Select an active corporate entity in Manage Business before preparing a Revised Return U/S-180(2) draft."
                icon="bi-building-exclamation"
                actionLabel="Manage Business"
                actionIcon="bi-gear"
                (actionClicked)="goBusinesses()"
              />
            }
          </div>
        </section>

        <!-- Right-Side Revision Draft Panel -->
        <er-detail-drawer
          [open]="revisionPanelOpen()"
          title="Revised Return U/S-180(2)"
          [subtitle]="'AY ' + shell.selectedAssessmentYear() + ' · Revision draft'"
          size="md"
          presentation="panel"
          closeAriaLabel="Close Revised Return editor panel"
          [closeOnEscape]="!discardRevisionConfirmOpen()"
          (closed)="requestCloseRevisionPanel()"
        >
          @if (businessState.selectedBusiness(); as biz) {
            <form [formGroup]="revisionForm" novalidate id="er-revision-panel-form" (ngSubmit)="saveRevisionDraft()">
              <div class="p-3 rounded-3 bg-light border mb-3">
                <div class="small text-secondary">Active Business &amp; AY</div>
                <div class="fw-semibold text-dark small">
                  {{ biz.name }} · AY {{ shell.selectedAssessmentYear() }}
                </div>
              </div>

              <er-form-field
                label="Original return reference"
                controlId="er-rev-orig-ref"
                [required]="true"
                [error]="origRefError()"
              >
                <input
                  id="er-rev-orig-ref"
                  type="text"
                  class="form-control"
                  [class.is-invalid]="!!origRefError()"
                  formControlName="originalReturnRef"
                  placeholder="e.g. NBR-CORP-2026-00419"
                  [attr.aria-invalid]="!!origRefError()"
                />
              </er-form-field>

              <er-form-field
                label="Reason for revision"
                controlId="er-rev-reason"
                [required]="true"
                [error]="reasonError()"
              >
                <textarea
                  id="er-rev-reason"
                  rows="5"
                  class="form-control"
                  [class.is-invalid]="!!reasonError()"
                  formControlName="reason"
                  placeholder="State grounds for filing a revised corporate return under Section 180(2)..."
                  [attr.aria-invalid]="!!reasonError()"
                ></textarea>
              </er-form-field>
            </form>
          }

          <ng-container drawer-footer>
            <er-button
              label="Cancel"
              variant="quiet"
              size="sm"
              (clicked)="requestCloseRevisionPanel()"
            />
            <er-button
              label="Save draft"
              icon="bi-save"
              variant="primary"
              size="sm"
              (clicked)="saveRevisionDraft()"
            />
          </ng-container>
        </er-detail-drawer>

        <er-confirm-dialog
          [open]="discardRevisionConfirmOpen()"
          title="Discard unsaved revision draft?"
          message="You have unsaved edits in the Revised Return draft panel. Closing now will discard them."
          confirmLabel="Discard Changes"
          cancelLabel="Keep Editing"
          variant="destructive"
          (confirmed)="confirmDiscardRevision()"
          (cancelled)="discardRevisionConfirmOpen.set(false)"
        />
      } @else if (mode === 'tax-record') {
        <section class="er-card overflow-hidden mb-3" aria-labelledby="er-working-drafts-heading">
          <div class="er-section-bar d-flex flex-wrap align-items-center justify-content-between gap-2">
            <h2 id="er-working-drafts-heading" class="h6 fw-semibold mb-0">Working Drafts</h2>
            <er-status-badge label="Local Prototype Session" variant="neutral" />
          </div>

          <div class="list-group list-group-flush">
            @if (activeRevisionDraft(); as draft) {
              <div class="list-group-item d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-2 py-3">
                <div>
                  <div class="d-flex align-items-center gap-2 flex-wrap">
                    <span class="fw-semibold text-dark">Revised Return U/S-180(2) Draft</span>
                    <er-status-badge [label]="draft.updatedAtLabel" variant="success" />
                  </div>
                  <div class="small text-secondary mt-1">
                    Ref: <strong class="text-dark">{{ draft.originalReturnRef }}</strong> — {{ draft.reason }}
                  </div>
                </div>
                <er-button
                  label="Edit Draft"
                  icon="bi-pencil"
                  variant="secondary"
                  size="sm"
                  (clicked)="goRevisedReturn()"
                />
              </div>
            }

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
                size="sm"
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
                size="sm"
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
                size="sm"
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
                size="sm"
                (clicked)="goAuditorReportFullView()"
              />
            </div>
          </div>
        </section>

        <section class="er-card p-3">
          <er-empty-state
            title="No submitted returns for this assessment year"
            description="Final tax return submission is outside this UI-only prototype. Continue editing working drafts above."
            icon="bi-folder2"
            actionLabel="Continue Audited Accounts"
            actionIcon="bi-journal-check"
            (actionClicked)="goAuditedAccounts()"
          />
        </section>
      } @else {
        @if (businessState.selectedBusiness(); as biz) {
          <section class="er-card p-3 mb-3" aria-label="Company overview links">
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
                  size="sm"
                  (clicked)="goAuditedAccounts()"
                />
                <er-button
                  label="Income Computation Sheet"
                  icon="bi-calculator"
                  variant="secondary"
                  size="sm"
                  (clicked)="goIncomeComputation()"
                />
                <er-button
                  label="Appendix 10 Certificate"
                  icon="bi-patch-check"
                  variant="secondary"
                  size="sm"
                  (clicked)="goAppendix10()"
                />
              </div>
            </div>
          </section>

          <section class="er-card overflow-hidden mb-3" aria-labelledby="er-assessment-summary-heading">
            <div class="er-section-bar d-flex flex-wrap align-items-center justify-content-between gap-2">
              <h2 id="er-assessment-summary-heading" class="h6 fw-semibold mb-0">
                Regular eReturn Assessment Setup
              </h2>
              @if (activeAssessmentDraft(); as draft) {
                <er-status-badge
                  [label]="draft.completed ? 'Confirmed' : draft.updatedAtLabel"
                  [variant]="draft.completed ? 'success' : 'info'"
                />
              } @else {
                <er-status-badge label="Not started" variant="neutral" />
              }
            </div>

            <div class="p-3 p-md-4">
              @if (activeAssessmentDraft(); as draft) {
                <div class="row g-3 mb-3">
                  <div class="col-12 col-md-4">
                    <div class="p-3 rounded-3 bg-light border h-100">
                      <div class="small text-secondary mb-1">Income year period</div>
                      <div class="fw-semibold text-dark small">
                        {{ draft.incomeFromDate }} to {{ draft.incomeToDate }}
                      </div>
                    </div>
                  </div>
                  <div class="col-12 col-md-4">
                    <div class="p-3 rounded-3 bg-light border h-100">
                      <div class="small text-secondary mb-1">Status &amp; location</div>
                      <div class="fw-semibold text-dark small">
                        {{ draft.assesseeStatus }} · {{ draft.businessLocation }}
                      </div>
                    </div>
                  </div>
                  <div class="col-12 col-md-4">
                    <div class="p-3 rounded-3 bg-light border h-100">
                      <div class="small text-secondary mb-1">Taxable income</div>
                      <div class="fw-semibold text-dark small text-capitalize">
                        {{ draft.hasTaxableIncome }}
                        @if (draft.incomeHeads.length) {
                          · {{ draft.incomeHeads.length }} head(s)
                        }
                      </div>
                    </div>
                  </div>
                </div>
                <div class="d-flex flex-wrap justify-content-end gap-2 pt-2 border-top">
                  <er-button
                    label="Edit Assessment"
                    icon="bi-sliders"
                    variant="primary"
                    size="sm"
                    (clicked)="wizardPanelOpen.set(true)"
                  />
                </div>
              } @else {
                <er-empty-state
                  title="Configure assessment period & declarations"
                  description="Open the Regular eReturn setup panel on the right to choose your income year, assessee status, location, and tax declarations."
                  icon="bi-sliders"
                  actionLabel="Start Assessment"
                  actionIcon="bi-arrow-right"
                  (actionClicked)="wizardPanelOpen.set(true)"
                />
              }
            </div>
          </section>

          <er-detail-drawer
            [open]="wizardPanelOpen()"
            title="Regular eReturn Assessment Setup"
            [subtitle]="'AY ' + shell.selectedAssessmentYear() + ' · ' + biz.name"
            size="lg"
            presentation="panel"
            closeAriaLabel="Close assessment setup panel"
            (closed)="wizardPanelOpen.set(false)"
          >
            <er-assessment-wizard
              [embeddedInPanel]="true"
              (completed)="onWizardCompleted()"
              (cancelled)="wizardPanelOpen.set(false)"
            />

            <ng-container drawer-footer>
              <er-button
                label="Close"
                variant="secondary"
                size="sm"
                (clicked)="wizardPanelOpen.set(false)"
              />
            </ng-container>
          </er-detail-drawer>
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
    </div>
  `,
})
export class ServiceContextViewComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  protected readonly shell = inject(ShellStateService);
  protected readonly businessState = inject(BusinessStateService);

  protected readonly submitAttempted = signal<boolean>(false);
  protected readonly revisionPanelOpen = signal<boolean>(false);
  protected readonly discardRevisionConfirmOpen = signal<boolean>(false);
  protected readonly wizardPanelOpen = signal<boolean>(false);

  protected readonly revisionForm = this.fb.nonNullable.group({
    originalReturnRef: ['', [Validators.required]],
    reason: ['', [Validators.required]],
  });

  protected readonly activeRevisionDraft = computed(() =>
    this.shell.getRevisionDraft(this.businessState.selectedBusiness()?.id),
  );

  protected readonly activeAssessmentDraft = computed(() =>
    this.shell.getAssessmentDraft(
      this.businessState.selectedBusiness()?.id,
      this.shell.selectedAssessmentYear(),
    ),
  );

  constructor() {
    effect(() => {
      const bizId = this.businessState.selectedBusiness()?.id;
      const existing = this.shell.getRevisionDraft(bizId);
      this.submitAttempted.set(false);
      this.revisionForm.reset({
        originalReturnRef: existing?.originalReturnRef ?? '',
        reason: existing?.reason ?? '',
      });
    });
  }

  get mode(): ContextMode {
    return (this.route.snapshot.data['mode'] as ContextMode | undefined) ?? 'regular-return';
  }

  get pageTitle(): string {
    switch (this.mode) {
      case 'tax-record':
        return 'Tax Record';
      case 'revised-return':
        return 'Revised Return U/S-180(2)';
      default:
        return 'Regular eReturn';
    }
  }

  get pageSubtitle(): string {
    switch (this.mode) {
      case 'tax-record':
        return `Working drafts and submission status · AY ${this.shell.selectedAssessmentYear()}`;
      case 'revised-return':
        return `Section 180(2) revised corporate return draft · AY ${this.shell.selectedAssessmentYear()}`;
      default:
        return 'Corporate return entry point and linked audited-accounts workspace';
    }
  }

  origRefError(): string | null {
    const ctrl = this.revisionForm.controls.originalReturnRef;
    if (!this.submitAttempted() && !ctrl.touched) {
      return null;
    }
    if (!ctrl.value.trim()) {
      return 'Original return reference is required.';
    }
    return null;
  }

  reasonError(): string | null {
    const ctrl = this.revisionForm.controls.reason;
    if (!this.submitAttempted() && !ctrl.touched) {
      return null;
    }
    if (!ctrl.value.trim()) {
      return 'Reason for revision is required.';
    }
    return null;
  }

  openRevisionPanel(): void {
    const bizId = this.businessState.selectedBusiness()?.id;
    const existing = this.shell.getRevisionDraft(bizId);
    this.submitAttempted.set(false);
    this.revisionForm.reset({
      originalReturnRef: existing?.originalReturnRef ?? '',
      reason: existing?.reason ?? '',
    });
    this.revisionPanelOpen.set(true);
  }

  requestCloseRevisionPanel(): void {
    if (this.revisionForm.dirty) {
      this.discardRevisionConfirmOpen.set(true);
      return;
    }
    this.revisionPanelOpen.set(false);
  }

  confirmDiscardRevision(): void {
    this.discardRevisionConfirmOpen.set(false);
    this.revisionForm.markAsPristine();
    this.revisionPanelOpen.set(false);
  }

  saveRevisionDraft(): void {
    this.submitAttempted.set(true);
    const biz = this.businessState.selectedBusiness();
    const ref = this.revisionForm.controls.originalReturnRef.value.trim();
    const reason = this.revisionForm.controls.reason.value.trim();

    if (!biz || !ref || !reason) {
      return;
    }

    const { writeResult } = this.shell.saveRevisionDraft(biz.id, ref, reason);
    if (!writeResult.ok) {
      this.toast.show(
        'Storage warning',
        'warning',
        writeResult.error ?? 'Revision draft kept in memory only; browser storage write failed.',
      );
      return;
    }
    this.revisionForm.markAsPristine();
    this.revisionPanelOpen.set(false);
    this.toast.show(
      'Revised return draft saved',
      'success',
      `Saved U/S-180(2) revision draft (${ref}) in browser storage.`,
    );
    void this.router.navigate(['/tax-record']);
  }

  onWizardCompleted(): void {
    this.wizardPanelOpen.set(false);
    this.goAuditedAccounts();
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

  goAuditedAccounts(): void {
    void this.router.navigate(['/audited-accounts']);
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

  goRevisedReturn(): void {
    void this.router.navigate(['/revised-return']);
  }
}
