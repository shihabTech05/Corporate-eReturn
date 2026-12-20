import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { ShellStateService } from '../../../core/state/shell-state.service';
import { ToastService } from '../../../core/state/toast.service';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { DetailDrawerComponent } from '../../../shared/components/detail-drawer/detail-drawer.component';
import { BusinessListComponent } from '../../business/business-list/business-list.component';
import { BusinessStateService } from '../../business/business-state.service';
import { Appendix10CertificateComponent } from '../appendix-10-certificate/appendix-10-certificate.component';
import { IncomeComputationViewComponent } from '../income-computation-view/income-computation-view.component';

export type IncomeComputationSubTab = 'computation' | 'appendix-10';

@Component({
  selector: 'er-income-computation-shell',
  standalone: true,
  imports: [
    CommonModule,
    AppButtonComponent,
    Appendix10CertificateComponent,
    BusinessListComponent,
    DetailDrawerComponent,
    IncomeComputationViewComponent,
  ],
  templateUrl: './income-computation-shell.component.html',
  styleUrl: './income-computation-shell.component.scss',
})
export class IncomeComputationShellComponent {
  protected readonly shell = inject(ShellStateService);
  protected readonly businessState = inject(BusinessStateService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);

  protected readonly activeSubTab = signal<IncomeComputationSubTab>('computation');
  protected readonly manageDrawerOpen = signal<boolean>(false);
  protected readonly nestedOverlayOpen = signal<boolean>(false);

  protected readonly activeBusiness = computed(() => this.businessState.selectedBusiness());
  protected readonly progressPercent = computed(() =>
    this.activeSubTab() === 'computation' ? 89 : 100
  );

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const requestedTab = params.get('tab');
      if (requestedTab === 'appendix-10' || requestedTab === 'computation') {
        this.activeSubTab.set(requestedTab);
      }
    });
  }

  openAuditedAccounts(tab?: string): void {
    const activeId = this.activeBusiness()?.id ?? null;
    const targetTab = tab ?? this.shell.getLastAuditedTab(activeId);
    void this.router.navigate(['/audited-accounts'], {
      queryParams: { tab: targetTab },
    });
  }

  returnToDashboard(): void {
    void this.router.navigate(['/home']);
  }

  saveDraft(): void {
    const res = this.shell.markDraftSaved();
    if (res.ok) {
      this.toast.show('Draft saved', 'success', 'Income computation draft saved in browser storage.');
    } else {
      this.toast.show('Storage warning', 'warning', res.error ?? 'Changes kept in memory.');
    }
  }

  goPrevious(): void {
    if (this.activeSubTab() === 'appendix-10') {
      this.activeSubTab.set('computation');
    } else {
      this.openAuditedAccounts('auditor-report-view');
    }
  }

  goNext(): void {
    if (this.activeSubTab() === 'computation') {
      this.activeSubTab.set('appendix-10');
    } else {
      this.returnToDashboard();
    }
  }

  onBusinessSelectedFromDrawer(): void {
    this.manageDrawerOpen.set(false);
  }
}
