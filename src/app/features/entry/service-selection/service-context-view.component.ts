import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ShellStateService } from '../../../core/state/shell-state.service';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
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
    AppButtonComponent,
    EmptyStateComponent,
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
        <div page-actions>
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

      @if (mode === 'tax-record') {
        <section class="er-card overflow-hidden mb-3">
          <div class="er-section-bar">
            <h2 class="h6 fw-semibold mb-0">Working Drafts</h2>
          </div>
          <div class="p-3 d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-2">
            <div>
              <div class="fw-semibold">Audited Accounts Draft</div>
              <div class="small text-secondary">
                {{ businessState.selectedBusiness()?.name || 'No business selected' }} · Local prototype session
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
        </section>

        <section class="er-card p-3">
          <er-empty-state
            title="No submitted returns for this assessment year"
            description="Final tax return submission is outside this UI-only prototype. Continue working in Audited Accounts or Manage Business."
            icon="bi-folder2"
            actionLabel="Continue Audited Accounts"
            actionIcon="bi-journal-check"
            (actionClicked)="goAuditedAccounts()"
          />
        </section>
      } @else {
        <er-validation-message
          mode="banner"
          variant="info"
          [title]="pageTitle + ' — Entry Route'"
          [message]="contextMessage"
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
  protected readonly shell = inject(ShellStateService);
  protected readonly businessState = inject(BusinessStateService);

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
        return 'Section 180(2) revised corporate return entry overview';
      default:
        return 'Corporate return entry point and linked audited-accounts workspace';
    }
  }

  get contextMessage(): string {
    if (this.mode === 'revised-return') {
      return 'Revised Return U/S-180(2) filing submission is outside this Audited Accounts UI batch. You can return to the Dashboard or open Audited Accounts directly.';
    }
    return 'Regular e-Return tax assessment intake links directly to the Audited Accounts workspace. Use Open Audited Accounts to continue with the selected business.';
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
}
