import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ShellStateService } from '../../../core/state/shell-state.service';
import { ToastService } from '../../../core/state/toast.service';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { DetailDrawerComponent } from '../../../shared/components/detail-drawer/detail-drawer.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { BusinessListComponent } from '../../business/business-list/business-list.component';
import { BusinessStateService } from '../../business/business-state.service';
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
    PageHeaderComponent,
    StatusBadgeComponent,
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
  protected readonly manageDrawerOpen = signal<boolean>(false);
  protected readonly nestedOverlayOpen = signal<boolean>(false);

  openAuditedAccounts(): void {
    if (!this.businessState.selectedBusiness()) {
      this.toast.show(
        'Select a business first',
        'warning',
        'Add or select a business in Manage Business before opening Audited Accounts.'
      );
      void this.router.navigate(['/businesses']);
      return;
    }
    void this.router.navigate(['/audited-accounts']);
  }

  openManageBusinessPage(): void {
    void this.router.navigate(['/businesses']);
  }

  openDesignSystem(): void {
    void this.router.navigate(['/design-system']);
  }

  onServiceClick(service: EntryServiceCard): void {
    if (service.id === 'income-computation') {
      this.toast.show(
        'Income Computation Sheet',
        'info',
        'Scheduled for Batch 7. Opening Audited Accounts workspace context.'
      );
    }
    void this.router.navigate([service.route]);
  }

  onBusinessOpenedFromDrawer(): void {
    this.manageDrawerOpen.set(false);
    void this.router.navigate(['/audited-accounts']);
  }
}
