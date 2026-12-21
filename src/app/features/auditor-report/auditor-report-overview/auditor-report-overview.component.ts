import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Output, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ShellStateService } from '../../../core/state/shell-state.service';
import { resolveEffectiveIncomePeriod } from '../../../core/state/workspace-slice.rules';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { DetailDrawerComponent } from '../../../shared/components/detail-drawer/detail-drawer.component';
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
    DetailDrawerComponent,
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
  private readonly shell = inject(ShellStateService);
  protected readonly businessState = inject(BusinessStateService);
  protected readonly reportState = inject(AuditorReportStateService);

  @Output() editRequested = new EventEmitter<void>();
  @Output() fullViewRequested = new EventEmitter<void>();
  @Output() manageBusinessRequested = new EventEmitter<void>();

  protected readonly suppliedPreviewOpen = signal<boolean>(false);

  protected readonly effectivePeriod = computed(() => {
    const biz = this.businessState.selectedBusiness();
    const ay = this.shell.selectedAssessmentYear();
    return resolveEffectiveIncomePeriod(
      ay,
      biz?.financialYearEnd,
      this.shell.getAssessmentDraft(biz?.id, ay),
    );
  });

  protected readonly formattedReportDate = computed(() =>
    formatAuditReportDate(this.effectivePeriod().toDate, 'overview'),
  );

  goToTaxAssessment(): void {
    void this.router.navigate(['/regular-return']);
  }

  openSuppliedPreview(): void {
    if (!this.reportState.activeSuppliedReport()) {
      return;
    }
    this.suppliedPreviewOpen.set(true);
  }

  useSuppliedReport(): void {
    const biz = this.businessState.selectedBusiness();
    if (!biz) {
      return;
    }
    const result = this.reportState.adoptSuppliedReport(biz.id);
    if (result?.writeResult.ok) {
      this.suppliedPreviewOpen.set(false);
    }
  }
}
