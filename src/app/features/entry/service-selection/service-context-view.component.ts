import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ShellStateService } from '../../../core/state/shell-state.service';
import { ToastService } from '../../../core/state/toast.service';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ValidationMessageComponent } from '../../../shared/components/validation-message/validation-message.component';
import { BusinessStateService } from '../../business/business-state.service';

type ContextMode = 'regular-return' | 'tax-record' | 'revised-return';

@Component({
  selector: 'er-service-context-view',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    AppButtonComponent,
    EmptyStateComponent,
    FormFieldComponent,
    PageHeaderComponent,
    StatusBadgeComponent,
    ValidationMessageComponent,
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
              Revised Return U/S-180(2) — Section 180(2) Revision Draft
            </h2>
            @if (activeRevisionDraft(); as draft) {
              <er-status-badge [label]="draft.updatedAtLabel" variant="success" />
            }
          </div>

          <div class="p-3 p-md-4">
            @if (businessState.selectedBusiness(); as biz) {
              <form [formGroup]="revisionForm" novalidate (ngSubmit)="saveRevisionDraft()">
                <div class="row g-3">
                  <div class="col-12 col-md-6">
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
                  </div>

                  <div class="col-12 col-md-6">
                    <div class="form-label fw-medium small text-secondary mb-1">Active Business &amp; AY</div>
                    <div class="form-control bg-light text-dark small">
                      {{ biz.name }} · AY {{ shell.selectedAssessmentYear() }}
                    </div>
                  </div>

                  <div class="col-12">
                    <er-form-field
                      label="Reason for revision"
                      controlId="er-rev-reason"
                      [required]="true"
                      [error]="reasonError()"
                    >
                      <textarea
                        id="er-rev-reason"
                        rows="4"
                        class="form-control"
                        [class.is-invalid]="!!reasonError()"
                        formControlName="reason"
                        placeholder="State grounds for filing a revised corporate return under Section 180(2)..."
                        [attr.aria-invalid]="!!reasonError()"
                      ></textarea>
                    </er-form-field>
                  </div>
                </div>

                <div class="d-flex flex-wrap align-items-center justify-content-end gap-2 mt-3 pt-3 border-top">
                  <er-button
                    label="Cancel"
                    variant="quiet"
                    size="sm"
                    (clicked)="goHome()"
                  />
                  <er-button
                    label="Save draft"
                    icon="bi-save"
                    variant="primary"
                    size="sm"
                    type="submit"
                  />
                </div>
              </form>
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
        <section class="er-card overflow-hidden mb-3" aria-labelledby="er-reg-schedules-heading">
          <div class="er-section-bar">
            <h2 id="er-reg-schedules-heading" class="h6 fw-semibold mb-0">
              Regular e-Return — Corporate Filing Schedules
            </h2>
          </div>
          <div class="list-group list-group-flush">
            <div class="list-group-item d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-2 py-3">
              <div>
                <div class="fw-semibold text-dark">1. Entity &amp; Assessment Setup</div>
                <div class="small text-secondary">Select corporate taxpayer entity, FY End, and incorporation details</div>
              </div>
              <er-button label="Manage Business" icon="bi-gear" variant="secondary" size="sm" (clicked)="goBusinesses()" />
            </div>
            <div class="list-group-item d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-2 py-3">
              <div>
                <div class="fw-semibold text-dark">2. Audited Accounts &amp; Statements</div>
                <div class="small text-secondary">Prepare Auditor's Report, Balance Sheet, Income Statement, Cash Flow, Changes in Equity, and Notes</div>
              </div>
              <er-button label="Open Audited Accounts" icon="bi-journal-check" variant="secondary" size="sm" (clicked)="goAuditedAccounts()" />
            </div>
            <div class="list-group-item d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-2 py-3">
              <div>
                <div class="fw-semibold text-dark">3. Income Computation Sheet &amp; Appendix 10</div>
                <div class="small text-secondary">Review business income adjustments and preview the Appendix 10 Certificate of Income Computation</div>
              </div>
              <div class="d-flex flex-wrap gap-2">
                <er-button label="Income Computation" icon="bi-calculator" variant="secondary" size="sm" (clicked)="goIncomeComputation()" />
                <er-button label="Appendix 10" icon="bi-patch-check" variant="quiet" size="sm" (clicked)="goAppendix10()" />
              </div>
            </div>
          </div>
        </section>

        <er-validation-message
          mode="banner"
          variant="info"
          title="Regular e-Return — UI Prototype Scope"
          message="Final NBR return transmission is outside this frontend-only prototype. All schedules and financial statements can be prepared across the sections above."
          actionLabel="Open Audited Accounts"
          (actionClicked)="goAuditedAccounts()"
        />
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

  protected readonly revisionForm = this.fb.nonNullable.group({
    originalReturnRef: ['', [Validators.required]],
    reason: ['', [Validators.required]],
  });

  protected readonly activeRevisionDraft = computed(() =>
    this.shell.getRevisionDraft(this.businessState.selectedBusiness()?.id),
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
        return 'Regular e-Return';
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

  saveRevisionDraft(): void {
    this.submitAttempted.set(true);
    const biz = this.businessState.selectedBusiness();
    const ref = this.revisionForm.controls.originalReturnRef.value.trim();
    const reason = this.revisionForm.controls.reason.value.trim();

    if (!biz || !ref || !reason) {
      return;
    }

    this.shell.saveRevisionDraft(biz.id, ref, reason);
    this.toast.show(
      'Revised return draft saved',
      'success',
      `Saved U/S-180(2) revision draft (${ref}) in local prototype session.`,
    );
    void this.router.navigate(['/tax-record']);
  }

  goHome(): void {
    void this.router.navigate(['/home']);
  }

  goBusinesses(): void {
    void this.router.navigate(['/businesses']);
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
