import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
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
import { ToastContainerComponent } from '../toast-container/toast-container.component';

export type ReturnMenuChoice = 'regular-return' | 'audited-accounts' | 'revised-return';

@Component({
  selector: 'er-app-shell',
  standalone: true,
  imports: [CommonModule, ToastContainerComponent, ConfirmDialogComponent],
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
  private readonly hostRef = inject(ElementRef<HTMLElement>);

  @ViewChild('desktopMenuTrigger') desktopMenuTrigger?: ElementRef<HTMLButtonElement>;
  @ViewChild('mobileDockTrigger') mobileDockTrigger?: ElementRef<HTMLButtonElement>;

  @Input({ required: true }) navItems: readonly SidebarNavItem[] = [];
  @Input() assessmentYears: readonly string[] = ['2026-2027', '2025-2026', '2024-2025'];
  @Input() accountType: PortalAccountType = 'unknown';
  @Input() hasSubmittedOriginal = false;

  @Output() navItemSelected = new EventEmitter<SidebarNavItem>();
  @Output() returnChoiceSelected = new EventEmitter<ReturnMenuChoice>();
  @Output() assessmentYearChanged = new EventEmitter<string>();

  protected expandedGroupIds = new Set<string>();
  private collapsedLedger = false;
  protected readonly desktopMenuOpen = signal<boolean>(false);
  protected readonly mobileMenuOpen = signal<boolean>(false);
  protected readonly logoutDialogOpen = signal<boolean>(false);

  navLabel(item: SidebarNavItem): string {
    return this.i18n.navLabel(item.id, item.label);
  }

  navCount(item: SidebarNavItem): number | null {
    if (typeof item.badgeCount === 'number') {
      return item.badgeCount > 0 ? item.badgeCount : null;
    }
    if (item.id === 'notifications') {
      const count = this.notifications.unreadCount();
      return count > 0 ? count : null;
    }
    return null;
  }

  openProfile(): void {
    this.desktopMenuOpen.set(false);
    this.mobileMenuOpen.set(false);
    this.shell.closeMobileSidebar();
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
    this.desktopMenuOpen.set(false);
    this.mobileMenuOpen.set(false);
    this.shell.closeMobileSidebar();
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
    this.desktopMenuOpen.set(false);
    this.mobileMenuOpen.set(false);
    this.shell.closeMobileSidebar();
    this.shell.setActiveSidebar('home');
    void this.router.navigate(['/home']);
  }

  toggleDesktopReturnMenu(): void {
    const next = !this.desktopMenuOpen();
    this.desktopMenuOpen.set(next);
    if (next) {
      queueMicrotask(() => {
        const first = this.hostRef.nativeElement.querySelector(
          '.er-return-menu--desktop [role="menuitem"]'
        ) as HTMLButtonElement | null;
        first?.focus();
      });
    }
  }

  toggleMobileReturnMenu(): void {
    const next = !this.mobileMenuOpen();
    this.mobileMenuOpen.set(next);
    if (next) {
      queueMicrotask(() => {
        const first = this.hostRef.nativeElement.querySelector(
          '.er-return-menu--dock [role="menuitem"]'
        ) as HTMLButtonElement | null;
        first?.focus();
      });
    }
  }

  selectReturnChoice(choice: ReturnMenuChoice, source: 'desktop' | 'dock' | 'drawer'): void {
    this.desktopMenuOpen.set(false);
    this.mobileMenuOpen.set(false);
    this.shell.closeMobileSidebar();
    this.returnChoiceSelected.emit(choice);
    if (source === 'desktop') {
      this.desktopMenuTrigger?.nativeElement?.focus();
    } else if (source === 'dock') {
      this.mobileDockTrigger?.nativeElement?.focus();
    }
  }

  onReturnMenuKeydown(event: KeyboardEvent, source: 'desktop' | 'dock'): void {
    const selector =
      source === 'desktop'
        ? '.er-return-menu--desktop [role="menuitem"]'
        : '.er-return-menu--dock [role="menuitem"]';
    const items = Array.from(
      this.hostRef.nativeElement.querySelectorAll(selector)
    ) as HTMLButtonElement[];
    if (!items.length) {
      return;
    }

    const activeIdx = items.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      items[(activeIdx + 1) % items.length].focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      items[(activeIdx - 1 + items.length) % items.length].focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      items[0].focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      items[items.length - 1].focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      if (source === 'desktop') {
        this.desktopMenuOpen.set(false);
        this.desktopMenuTrigger?.nativeElement?.focus();
      } else {
        this.mobileMenuOpen.set(false);
        this.mobileDockTrigger?.nativeElement?.focus();
      }
    }
  }

  isNavItemActive(item: SidebarNavItem): boolean {
    const active = this.shell.activeSidebarId();
    return item.id === active || !!item.children?.some((child) => child.id === active);
  }

  isGroupExpanded(id: string): boolean {
    if (id === 'ledger') return this.expandedGroupIds.has(id) || (this.isLedgerActive() && !this.collapsedLedger);
    return this.expandedGroupIds.has(id);
  }

  isLedgerActive(): boolean {
    const id = this.shell.activeSidebarId();
    return id === 'ledger' || id.startsWith('ledger-') || id === 'payment-transaction-history';
  }

  onNavClick(item: SidebarNavItem): void {
    if (item.id === 'ledger' && item.children?.length) {
      if (this.isGroupExpanded(item.id)) {
        this.expandedGroupIds.delete(item.id);
        this.collapsedLedger = true;
      } else {
        this.expandedGroupIds.add(item.id);
        this.collapsedLedger = false;
        if (!this.isLedgerActive()) this.navItemSelected.emit(item);
      }
      return;
    }
    if (item.children && item.children.length > 0) {
      if (this.expandedGroupIds.has(item.id)) {
        this.expandedGroupIds.delete(item.id);
      } else {
        this.expandedGroupIds.add(item.id);
      }
      if (item.route) {
        this.desktopMenuOpen.set(false);
        this.mobileMenuOpen.set(false);
        this.navItemSelected.emit(item);
      }
      return;
    }

    if (item.disabled) {
      return;
    }

    this.desktopMenuOpen.set(false);
    this.mobileMenuOpen.set(false);
    this.shell.setActiveSidebar(item.id);
    if (item.id.startsWith('ledger-') || item.id === 'payment-transaction-history') this.shell.closeMobileSidebar();
    this.navItemSelected.emit(item);
  }

  onDockNav(target: 'home' | 'tax-record' | 'report' | 'transactions'): void {
    this.mobileMenuOpen.set(false);
    if (target === 'report') {
      this.shell.setActiveSidebar('audited-accounts');
      void this.router.navigate(['/audited-accounts'], {
        queryParams: { tab: 'auditor-report-view' },
      });
      return;
    }
    if (target === 'transactions') {
      this.collapsedLedger = false;
      this.shell.setActiveSidebar('ledger-status');
      void this.router.navigate(['/ledger/status']);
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

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node | null;
    if (!target) {
      return;
    }
    const desktopWrap = this.hostRef.nativeElement.querySelector('.er-return-trigger-wrap--desktop');
    if (this.desktopMenuOpen() && desktopWrap && !desktopWrap.contains(target)) {
      this.desktopMenuOpen.set(false);
    }
    const dockWrap = this.hostRef.nativeElement.querySelector('.er-return-trigger-wrap--dock');
    if (this.mobileMenuOpen() && dockWrap && !dockWrap.contains(target)) {
      this.mobileMenuOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.desktopMenuOpen()) {
      this.desktopMenuOpen.set(false);
      this.desktopMenuTrigger?.nativeElement?.focus();
      return;
    }
    if (this.mobileMenuOpen()) {
      this.mobileMenuOpen.set(false);
      this.mobileDockTrigger?.nativeElement?.focus();
      return;
    }
    if (this.shell.mobileSidebarOpen()) {
      this.shell.closeMobileSidebar();
    }
  }
}
