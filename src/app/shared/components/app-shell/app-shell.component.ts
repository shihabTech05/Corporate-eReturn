import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  HostListener,
  Input,
  Output,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { SidebarNavItem } from '../../../core/models/ui.models';
import { PortalAccountType } from '../../../core/state/account-session.rules';
import { AccountSessionService } from '../../../core/state/account-session.service';
import { LanguageService } from '../../../core/state/language.service';
import { NotificationsService } from '../../../core/state/notifications.service';
import { ShellStateService } from '../../../core/state/shell-state.service';
import { ToastService } from '../../../core/state/toast.service';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';
import {
  DockNavTarget,
  PortalMobileDockComponent,
  PortalNavBrandComponent,
  PortalNavListComponent,
  PortalNavRailComponent,
  PortalReturnActionComponent,
  PortalUtilityCardComponent,
  ReturnMenuChoice,
} from '../main-nav';
import { ToastContainerComponent } from '../toast-container/toast-container.component';

export type { ReturnMenuChoice } from '../main-nav';

@Component({
  selector: 'er-app-shell',
  standalone: true,
  imports: [
    CommonModule,
    ToastContainerComponent,
    ConfirmDialogComponent,
    PortalNavRailComponent,
    PortalNavBrandComponent,
    PortalNavListComponent,
    PortalReturnActionComponent,
    PortalUtilityCardComponent,
    PortalMobileDockComponent,
  ],
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.scss',
})
export class AppShellComponent {
  protected readonly shell = inject(ShellStateService);
  protected readonly accountSession = inject(AccountSessionService);
  protected readonly i18n = inject(LanguageService);
  protected readonly notifications = inject(NotificationsService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  @ViewChild('desktopReturnAction') desktopReturnAction?: PortalReturnActionComponent;
  @ViewChild('mobileDock') mobileDock?: PortalMobileDockComponent;

  @Input({ required: true }) navItems: readonly SidebarNavItem[] = [];
  @Input() assessmentYears: readonly string[] = ['2026-2027', '2025-2026', '2024-2025'];
  @Input() accountType: PortalAccountType = 'unknown';
  @Input() hasSubmittedOriginal = false;

  protected get activeTaxpayerName(): string {
    return this.accountSession.session().taxpayerName || '';
  }

  protected get activeTaxpayerTin(): string {
    return this.accountType === 'company'
      ? this.accountSession.activeCompanyTin()
      : this.accountSession.activeIndividualTin();
  }

  @Output() navItemSelected = new EventEmitter<SidebarNavItem>();
  @Output() returnChoiceSelected = new EventEmitter<ReturnMenuChoice>();
  @Output() assessmentYearChanged = new EventEmitter<string>();

  protected expandedGroupIds = new Set<string>();
  protected readonly logoutDialogOpen = signal<boolean>(false);

  protected readonly navLabel = (item: SidebarNavItem): string => {
    return this.i18n.navLabel(item.id, item.label);
  };

  private closeAllOverlays(): void {
    this.desktopReturnAction?.closeMenu();
    this.mobileDock?.closeMenu();
    this.shell.closeMobileSidebar();
  }

  openProfile(): void {
    this.closeAllOverlays();
    this.shell.setActiveSidebar('profile');
    void this.router.navigate(['/profile']);
  }

  toggleLanguage(): void {
    this.i18n.toggle();
    this.toast.show(
      this.i18n.t('lang.switchedTitle'),
      'info',
      this.i18n.t('lang.switchedDetail'),
    );
  }

  requestLogout(): void {
    this.closeAllOverlays();
    this.logoutDialogOpen.set(true);
  }

  confirmLogout(): void {
    this.logoutDialogOpen.set(false);
    this.shell.closeMobileSidebar();
    this.accountSession.clear();
    this.toast.show(
      this.i18n.t('logout.toastTitle'),
      'info',
      this.i18n.t('logout.toastDetail'),
    );
    void this.router.navigate(['/']);
  }

  goHome(): void {
    this.closeAllOverlays();
    this.shell.setActiveSidebar('home');
    void this.router.navigate(['/home']);
  }

  selectReturnChoice(choice: ReturnMenuChoice): void {
    this.closeAllOverlays();
    this.returnChoiceSelected.emit(choice);
  }

  onNavClick(item: SidebarNavItem): void {
    if (item.children && item.children.length > 0) {
      const next = new Set(this.expandedGroupIds);
      if (next.has(item.id)) {
        next.delete(item.id);
      } else {
        next.add(item.id);
      }
      this.expandedGroupIds = next;
      if (item.route) {
        this.desktopReturnAction?.closeMenu();
        this.mobileDock?.closeMenu();
        this.navItemSelected.emit(item);
      }
      return;
    }

    if (item.disabled) {
      return;
    }

    this.desktopReturnAction?.closeMenu();
    this.mobileDock?.closeMenu();
    this.shell.setActiveSidebar(item.id);
    this.navItemSelected.emit(item);
  }

  onDockNav(target: DockNavTarget): void {
    this.mobileDock?.closeMenu();
    if (target === 'report') {
      this.shell.setActiveSidebar('audited-accounts');
      void this.router.navigate(['/audited-accounts'], {
        queryParams: { tab: 'auditor-report-view' },
      });
      return;
    }
    if (target === 'transactions') {
      this.shell.setActiveSidebar('payment-transaction-history');
      void this.router.navigate(['/payment-transaction-history']);
      return;
    }
    if (target === 'tax-record') {
      const isInd = this.accountType === 'individual';
      this.shell.setActiveSidebar('tax-record');
      void this.router.navigate([isInd ? '/tax-record/return' : '/tax-record']);
      return;
    }
    this.shell.setActiveSidebar(target);
    void this.router.navigate(['/home']);
  }

  onYearChange(event: Event): void {
    const select = event.target as HTMLSelectElement | null;
    if (select?.value) {
      this.shell.setAssessmentYear(select.value);
      this.assessmentYearChanged.emit(select.value);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.desktopReturnAction?.closeMenu();
    this.mobileDock?.closeMenu();
    if (this.shell.mobileSidebarOpen()) {
      this.shell.closeMobileSidebar();
    }
  }
}
