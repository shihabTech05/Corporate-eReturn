import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Output, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ValidationMessageComponent } from '../../../shared/components/validation-message/validation-message.component';
import { BusinessStateService } from '../../business/business-state.service';
import { AuditorReportStateService } from '../auditor-report-state.service';
import { formatAuditReportDate } from '../auditor-report.rules';
import { ReportContentRendererComponent } from '../report-content-renderer.component';

@Component({
  selector: 'er-auditor-report-overview',
  standalone: true,
  imports: [
    CommonModule,
    AppButtonComponent,
    EmptyStateComponent,
    ReportContentRendererComponent,
    StatusBadgeComponent,
    ValidationMessageComponent,
  ],
  templateUrl: './auditor-report-overview.component.html',
  styleUrl: './auditor-report-overview.component.scss',
})
export class AuditorReportOverviewComponent {
  private readonly router = inject(Router);
  protected readonly businessState = inject(BusinessStateService);
  protected readonly reportState = inject(AuditorReportStateService);

  @Output() editRequested = new EventEmitter<void>();
  @Output() fullViewRequested = new EventEmitter<void>();
  @Output() manageBusinessRequested = new EventEmitter<void>();

  protected readonly formattedReportDate = computed(() =>
    formatAuditReportDate(this.businessState.selectedBusiness()?.financialYearEnd, 'overview'),
  );

  goToTaxAssessment(): void {
    void this.router.navigate(['/regular-return']);
  }
}
