import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Output, computed, inject, signal } from '@angular/core';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { BusinessStateService } from '../../business/business-state.service';
import { AuditorReportStateService } from '../auditor-report-state.service';
import { FULL_REPORT_INDEX_ITEMS } from '../auditor-report.mock-data';
import { FullReportIndexItem } from '../auditor-report.models';
import { formatAuditReportDate } from '../auditor-report.rules';
import { ReportContentRendererComponent } from '../report-content-renderer.component';

@Component({
  selector: 'er-auditor-report-full-view',
  standalone: true,
  imports: [
    CommonModule,
    AppButtonComponent,
    EmptyStateComponent,
    ReportContentRendererComponent,
    StatusBadgeComponent,
  ],
  templateUrl: './auditor-report-full-view.component.html',
  styleUrl: './auditor-report-full-view.component.scss',
})
export class AuditorReportFullViewComponent {
  protected readonly businessState = inject(BusinessStateService);
  protected readonly reportState = inject(AuditorReportStateService);

  @Output() editRequested = new EventEmitter<void>();
  @Output() backToOverviewRequested = new EventEmitter<void>();
  @Output() manageBusinessRequested = new EventEmitter<void>();

  protected readonly indexItems = FULL_REPORT_INDEX_ITEMS;
  protected readonly activeSectionId = signal<string>('section-auditors-report');

  protected readonly formattedReportDate = computed(() =>
    formatAuditReportDate(this.businessState.selectedBusiness()?.financialYearEnd, 'fullView'),
  );

  protected readonly upcomingIndexSections = FULL_REPORT_INDEX_ITEMS.filter(
    (item) => item.availableInBatch === 'upcoming' && item.indentLevel === 0,
  );

  protected readonly noteSubItems = FULL_REPORT_INDEX_ITEMS.filter(
    (item) => item.indentLevel === 1,
  );

  protected jumpToSection(item: FullReportIndexItem): void {
    this.activeSectionId.set(item.id);
    const el = document.getElementById(item.id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  protected onMobileIndexChange(event: Event): void {
    const id = (event.target as HTMLSelectElement | null)?.value;
    if (!id) {
      return;
    }
    const found = this.indexItems.find((item) => item.id === id);
    if (found) {
      this.jumpToSection(found);
    }
  }

  protected printReport(): void {
    window.print();
  }
}
