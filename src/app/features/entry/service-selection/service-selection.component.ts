import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ShellStateService } from '../../../core/state/shell-state.service';
import { JOURNEY_LABELS } from '../../../core/state/journey-position.rules';
import { ToastService } from '../../../core/state/toast.service';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { DetailDrawerComponent } from '../../../shared/components/detail-drawer/detail-drawer.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { BusinessListComponent } from '../../business/business-list/business-list.component';
import { BusinessStateService } from '../../business/business-state.service';
import { isAssessmentReady, resolveAuditedAccountsDestination } from '../assessment-flow.rules';
import { resolveEffectiveIncomePeriod } from '../../../core/state/workspace-slice.rules';
import { ENTRY_QUICK_SERVICES, EntryServiceCard } from './entry.mock-data';
import { buildRegularReturnPrototypeUrl } from './regular-return-prototype-url.rules';
import { writeRegularReturnPrototypeContextHandoff } from './regular-return-prototype-context.rules';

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
    return activeId && this.assessmentReady()
      ? JOURNEY_LABELS[this.shell.getJourneyPosition(activeId)]
      : 'Tax assessment';
  });

  protected readonly assessmentReady = computed(() =>
    isAssessmentReady(this.shell.getAssessmentDraft(this.businessState.selectedBusiness()?.id)),
  );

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
    const active = this.businessState.selectedBusiness();
    if (!active) {
      this.toast.show(
        'Select a business first',
        'warning',
        'Add or select a business in Manage Business before opening Regular eReturn.'
      );
      void this.router.navigate(['/businesses']);
      return;
    }
    let handoffSaved = false;
    try {
      handoffSaved = writeRegularReturnPrototypeContextHandoff(
        window.localStorage,
        {
          id: active.id,
          name: active.name,
          categories: active.categories,
          financialYearEnd: active.financialYearEnd,
          statementBasis: active.statementBasis,
        },
        this.shell.selectedAssessmentYear(),
      );
    } catch {
      handoffSaved = false;
    }
    if (!handoffSaved) {
      this.toast.show(
        'Could not open Regular eReturn',
        'danger',
        'The selected business and assessment year could not be transferred. Check browser storage and try again.'
      );
      return;
    }
    window.location.assign(buildRegularReturnPrototypeUrl(document.baseURI));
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
    const destination = resolveAuditedAccountsDestination(
      this.assessmentReady(),
      this.shell.getJourneyPosition(active.id),
    );
    void this.router.navigate([destination.path], {
      queryParams: destination.queryParams,
    });
  }

  openManageBusinessPage(): void {
    void this.router.navigate(['/businesses']);
  }

  onServiceClick(service: EntryServiceCard): void {
    if (service.id === 'regular-return') {
      this.openRegularReturn();
      return;
    }
    void this.router.navigate([service.route]);
  }

  openIndividualRegularReturn(): void {
    const url = new URL(buildRegularReturnPrototypeUrl(document.baseURI));
    url.searchParams.set('context', 'individual');
    url.hash = '/regular';
    window.location.assign(url.toString());
  }

  openIndividualRevisedReturn(): void {
    void this.router.navigate(['/revised-return']);
  }

  onBusinessOpenedFromDrawer(): void {
    this.manageDrawerOpen.set(false);
    this.openAuditedAccounts();
  }
}
