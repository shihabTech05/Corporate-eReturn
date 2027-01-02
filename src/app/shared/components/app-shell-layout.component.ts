import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs/operators';
import { SidebarNavItem } from '../../core/models/ui.models';
import { isValidTwelveDigitTin, normalizeSessionTin } from '../../core/state/account-session.rules';
import { AccountSessionService } from '../../core/state/account-session.service';
import { ShellStateService } from '../../core/state/shell-state.service';
import { SimulatedPaymentService } from '../../core/state/simulated-payment.service';
import { ToastService } from '../../core/state/toast.service';
import {
  PORTAL_NAV_ITEMS,
  buildIndividualPortalNavItems,
} from '../../features/design-system/design-system.mock-data';
import { REGULAR_RETURN_PROTOTYPE_FILE } from '../../features/entry/service-selection/regular-return-prototype-url.rules';
import { TaxAssessmentComponent } from './tax-assessment/tax-assessment.component';
import {
  IndividualRegularLandingStep,
  buildIndividualRegularLandingUrl,
} from '../../features/individual-return/individual-assessment-modal/individual-assessment-modal.rules';
import { evaluateIndividualRevisionEligibility } from '../../features/individual-return/individual-revised-return.rules';
import { resolveLedgerSection } from '../../features/individual-return/ledger-navigation.rules';
import { AppShellComponent, ReturnMenuChoice } from './app-shell/app-shell.component';

@Component({
  selector: 'er-app-shell-layout',
  standalone: true,
  imports: [RouterOutlet, AppShellComponent, TaxAssessmentComponent],
  template: `
    <er-app-shell
      [navItems]="navItems()"
      [accountType]="accountSession.accountType()"
      [hasSubmittedOriginal]="!!submittedIndividualOriginal()"
      (navItemSelected)="onNavSelected($event)"
      (returnChoiceSelected)="onReturnChoiceSelected($event)"
      (assessmentYearChanged)="onYearChanged($event)"
    >
      <router-outlet />
    </er-app-shell>
    @if (accountSession.isIndividual()) {
      <er-tax-assessment
        mode="individual"
        presentation="modal"
        [open]="individualAssessmentModalOpen()"
        [assessmentYear]="shell.selectedAssessmentYear()"
        [activeTin]="accountSession.activeIndividualTin()"
        (closed)="closeIndividualAssessmentModal()"
        (individualCompleted)="onIndividualAssessmentCompleted($event)"
      />
    }
  `,
})
export class AppShellLayoutComponent {
  private readonly router = inject(Router);
  protected readonly accountSession = inject(AccountSessionService);
  protected readonly shell = inject(ShellStateService);
  private readonly simulatedPayment = inject(SimulatedPaymentService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly individualAssessmentModalOpen = signal<boolean>(false);

  protected readonly navItems = computed<readonly SidebarNavItem[]>(() => {
    if (this.accountSession.isIndividual()) {
      return buildIndividualPortalNavItems();
    }
    return PORTAL_NAV_ITEMS;
  });

  protected readonly submittedIndividualOriginal = computed(() => {
    if (!this.accountSession.isIndividual()) {
      return null;
    }
    const activeTin = this.accountSession.activeIndividualTin();
    if (!activeTin) {
      return null;
    }
    return this.simulatedPayment.getSubmittedOriginal(
      this.shell.selectedAssessmentYear(),
      activeTin,
    );
  });

  protected readonly revisionEligibility = computed(() => {
    const orig = this.submittedIndividualOriginal();
    if (!orig) {
      return null;
    }
    return evaluateIndividualRevisionEligibility(orig, this.simulatedPayment.listAllRecords());
  });


  constructor() {
    this.syncSidebarWithUrl(this.router.url);
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((event) => {
        this.syncSidebarWithUrl(event.urlAfterRedirects);
      });
  }

  onNavSelected(item: SidebarNavItem): void {
    if (
      this.accountSession.isIndividual() &&
      (item.id === 'businesses' || item.id === 'audited-accounts')
    ) {
      this.toast.show(
        'Corporate-only workspace',
        'info',
        'Switch to a Company account to access Businesses or Audited Accounts.',
      );
      void this.router.navigate(['/home']);
      return;
    }
    if (item.id === 'submission-regular') {
      this.onReturnChoiceSelected('regular-return');
      return;
    }
    if (item.id === 'revised-return') {
      this.onReturnChoiceSelected('revised-return');
      return;
    }
    const routeMap: Record<string, string> = {
      home: '/home',
      businesses: '/businesses',
      'regular-return': '/regular-return',
      'tax-record': '/tax-record',
      'tax-record-return': '/tax-record/return',
      'audited-accounts': '/audited-accounts',
      'income-computation': '/income-computation',
      'payment-transaction-history': '/payment-transaction-history',
      notifications: '/notifications',
      profile: '/profile',
    };

    const target = item.route ?? routeMap[item.id] ?? '/home';
    void this.router.navigate([target]);
  }

  onReturnChoiceSelected(choice: ReturnMenuChoice): void {
    if (choice === 'revised-return') {
      const orig = this.submittedIndividualOriginal();
      const eligibility = this.revisionEligibility();
      if (!orig || !eligibility?.eligible) {
        this.toast.show(
          'Revised Return unavailable',
          'info',
          eligibility?.reasons[0] ?? 'Submit your return to apply for revision.',
        );
        return;
      }
      void this.router.navigate(['/revised-return'], {
        queryParams: {
          year: orig.assessmentYear,
          tin: orig.entityId,
          origKey: orig.key,
        },
      });
      return;
    }
    if (choice === 'regular-return') {
      if (this.accountSession.isIndividual()) {
        if (this.submittedIndividualOriginal()) {
          this.onReturnChoiceSelected('revised-return');
          return;
        }
        this.individualAssessmentModalOpen.set(true);
        return;
      }
      void this.router.navigate(['/regular-return']);
    } else {
      if (this.accountSession.isIndividual()) {
        this.toast.show(
          'Corporate-only workspace',
          'info',
          'Audited Accounts is available under Company accounts only.',
        );
        return;
      }
      void this.router.navigate(['/businesses'], {
        queryParams: { flow: 'audited-accounts' },
      });
    }
  }

  closeIndividualAssessmentModal(): void {
    this.individualAssessmentModalOpen.set(false);
    this.syncSidebarWithUrl(this.router.url);
  }

  onIndividualAssessmentCompleted(evt: {
    readonly contextKey: string;
    readonly landingStep: IndividualRegularLandingStep;
    readonly tin: string | null;
  }): void {
    this.individualAssessmentModalOpen.set(false);
    const activeTin = this.accountSession.activeIndividualTin();
    const cleanEvtTin = normalizeSessionTin(evt.tin ?? '');
    if (!activeTin && cleanEvtTin && isValidTwelveDigitTin(cleanEvtTin)) {
      this.accountSession.setSession({
        accountType: 'individual',
        taxpayerTin: cleanEvtTin,
      });
    }
    const effectiveTin = activeTin || (isValidTwelveDigitTin(cleanEvtTin) ? cleanEvtTin : null);
    window.location.assign(
      buildIndividualRegularLandingUrl(
        document.baseURI,
        REGULAR_RETURN_PROTOTYPE_FILE,
        this.shell.selectedAssessmentYear(),
        effectiveTin,
        evt.landingStep,
        evt.contextKey,
      ),
    );
  }

  onYearChanged(year: string): void {
    this.toast.show(
      `Assessment Year ${year}`,
      'info',
      'Portal updated for the selected assessment year.',
    );
  }

  private syncSidebarWithUrl(url: string): void {
    const isWorkspace = url.startsWith('/audited-accounts') || url.startsWith('/income-computation');
    this.shell.isWorkspaceRoute.set(isWorkspace);

    if (url.startsWith('/businesses')) {
      this.shell.activeSidebarId.set('businesses');
    } else if (url.startsWith('/income-computation')) {
      this.shell.activeSidebarId.set('income-computation');
    } else if (url.startsWith('/ledger/')) {
      this.shell.activeSidebarId.set('ledger-' + resolveLedgerSection(url.split(/[/?#]/)[2] || null));
    } else if (url.startsWith('/payment-transaction-history')) {
      this.shell.activeSidebarId.set('payment-transaction-history');
    } else if (url.startsWith('/tax-record')) {
      this.shell.activeSidebarId.set('tax-record');
    } else if (url.startsWith('/notifications')) {
      this.shell.activeSidebarId.set('notifications');
    } else if (url.startsWith('/profile')) {
      this.shell.activeSidebarId.set('profile');
    } else if (url.startsWith('/regular-return')) {
      this.shell.activeSidebarId.set('home');
    } else if (url.startsWith('/audited-accounts')) {
      this.shell.activeSidebarId.set('home');
    } else if (url.startsWith('/design-system')) {
      this.shell.activeSidebarId.set('home');
    } else {
      this.shell.activeSidebarId.set('home');
    }
  }
}
