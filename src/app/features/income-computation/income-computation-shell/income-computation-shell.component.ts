import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { ShellStateService } from '../../../core/state/shell-state.service';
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

  protected readonly activeSubTab = signal<IncomeComputationSubTab>('computation');
  protected readonly manageDrawerOpen = signal<boolean>(false);
  protected readonly nestedOverlayOpen = signal<boolean>(false);

  protected readonly activeBusiness = computed(() => this.businessState.selectedBusiness());

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const requestedTab = params.get('tab');
      if (requestedTab === 'appendix-10' || requestedTab === 'computation') {
        this.activeSubTab.set(requestedTab);
      }
    });
  }

  openAuditedAccounts(): void {
    void this.router.navigate(['/audited-accounts']);
  }

  returnToDashboard(): void {
    void this.router.navigate(['/home']);
  }

  onBusinessSelectedFromDrawer(): void {
    this.manageDrawerOpen.set(false);
  }
}
