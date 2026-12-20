import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ShellStateService } from '../../../core/state/shell-state.service';
import { ToastService } from '../../../core/state/toast.service';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { DetailDrawerComponent } from '../../../shared/components/detail-drawer/detail-drawer.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { BusinessListComponent } from '../../business/business-list/business-list.component';
import { BusinessStateService } from '../../business/business-state.service';
import { resolveEffectiveIncomePeriod } from '../../../core/state/workspace-slice.rules';
import { ENTRY_QUICK_SERVICES, EntryServiceCard } from './entry.mock-data';

@Component({
  selector: 'er-service-selection',
  standalone: true,
  imports: [
    CommonModule,
    AppButtonComponent,
    BusinessListComponent,
    DetailDrawerComponent,
    EmptyStateComponent,
  ],
  templateUrl: './service-selection.component.html',
  styleUrl: './service-selection.component.scss',
})
export class ServiceSelectionComponent {
  protected readonly shell = inject(ShellStateService);
  protected readonly businessState = inject(BusinessStateService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly services = ENTRY_QUICK_SERVICES;
  protected readonly assessmentYears = ['2026-2027', '2025-2026', '2024-2025'];
  protected readonly manageDrawerOpen = signal<boolean>(false);
  protected readonly nestedOverlayOpen = signal<boolean>(false);

  protected readonly lastTabLabel = computed(() => {
    const activeId = this.businessState.selectedBusiness()?.id ?? null;
    return this.shell.getLastAuditedTabLabel(activeId);
  });

  protected readonly primaryCategory = computed(() => {
    const cats = this.businessState.selectedBusiness()?.categories ?? [];
    return cats.length ? cats.join(', ') : 'Uncategorized';
  });

  protected readonly effectivePeriod = computed(() => {
    const biz = this.businessState.selectedBusiness();
    const ay = this.shell.selectedAssessmentYear();
    const draft = this.shell.getAssessmentDraft(biz?.id ?? null, ay);
    return resolveEffectiveIncomePeriod(ay, biz?.financialYearEnd ?? null, draft);
  });

  onYearChange(event: Event): void {
    const select = event.target as HTMLSelectElement | null;
    if (select?.value) {
      this.shell.setAssessmentYear(select.value);
      this.toast.show(
        `Assessment Year ${select.value}`,
        'info',
        'Dashboard updated for the selected assessment year.'
      );
    }
  }

  openRegularReturn(): void {
    void this.router.navigate(['/regular-return']);
  }

  openAuditedAccounts(): void {
    const active = this.businessState.selectedBusiness();
    if (!active) {
      this.toast.show(
        'Select a business first',
        'warning',
        'Add or select a business in Manage Business before opening Audited Accounts.'
      );
      void this.router.navigate(['/businesses']);
      return;
    }
    const lastTab = this.shell.getLastAuditedTab(active.id);
    void this.router.navigate(['/audited-accounts'], {
      queryParams: { tab: lastTab },
    });
  }

  openManageBusinessPage(): void {
    void this.router.navigate(['/businesses']);
  }

  onServiceClick(service: EntryServiceCard): void {
    void this.router.navigate([service.route]);
  }

  onBusinessOpenedFromDrawer(): void {
    this.manageDrawerOpen.set(false);
    const active = this.businessState.selectedBusiness();
    const lastTab = this.shell.getLastAuditedTab(active?.id ?? null);
    void this.router.navigate(['/audited-accounts'], {
      queryParams: { tab: lastTab },
    });
  }
}
