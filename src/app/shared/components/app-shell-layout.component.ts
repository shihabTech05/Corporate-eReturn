import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs/operators';
import { SidebarNavItem } from '../../core/models/ui.models';
import { ShellStateService } from '../../core/state/shell-state.service';
import { ToastService } from '../../core/state/toast.service';
import { PORTAL_NAV_ITEMS } from '../../features/design-system/design-system.mock-data';
import { AppShellComponent } from './app-shell/app-shell.component';

@Component({
  selector: 'er-app-shell-layout',
  standalone: true,
  imports: [RouterOutlet, AppShellComponent],
  template: `
    <er-app-shell
      [navItems]="navItems"
      (navItemSelected)="onNavSelected($event)"
      (returnChoiceSelected)="onReturnChoiceSelected($event)"
      (assessmentYearChanged)="onYearChanged($event)"
    >
      <router-outlet />
    </er-app-shell>
  `,
})
export class AppShellLayoutComponent {
  private readonly router = inject(Router);
  private readonly shell = inject(ShellStateService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly navItems = PORTAL_NAV_ITEMS;

  constructor() {
    this.syncSidebarWithUrl(this.router.url);
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((event) => {
        this.syncSidebarWithUrl(event.urlAfterRedirects);
      });
  }

  onNavSelected(item: SidebarNavItem): void {
    const routeMap: Record<string, string> = {
      home: '/home',
      'regular-return': '/regular-return',
      'revised-return': '/revised-return',
      'tax-record': '/tax-record',
      'audited-accounts': '/audited-accounts',
      'income-computation': '/income-computation',
      notifications: '/notifications',
      profile: '/profile',
    };

    const target = routeMap[item.id] ?? '/home';
    void this.router.navigate([target]);
  }

  onReturnChoiceSelected(choice: 'regular-return' | 'audited-accounts'): void {
    if (choice === 'regular-return') {
      void this.router.navigate(['/regular-return']);
    } else {
      void this.router.navigate(['/audited-accounts']);
    }
  }

  onYearChanged(year: string): void {
    this.toast.show(
      `Assessment Year ${year}`,
      'info',
      'Portal updated for the selected assessment year.'
    );
  }

  private syncSidebarWithUrl(url: string): void {
    const isWorkspace = url.startsWith('/audited-accounts') || url.startsWith('/income-computation');
    this.shell.isWorkspaceRoute.set(isWorkspace);

    if (url.startsWith('/income-computation')) {
      this.shell.activeSidebarId.set('income-computation');
    } else if (url.startsWith('/revised-return')) {
      this.shell.activeSidebarId.set('revised-return');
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
    } else if (url.startsWith('/businesses') || url.startsWith('/design-system')) {
      this.shell.activeSidebarId.set('home');
    } else {
      this.shell.activeSidebarId.set('home');
    }
  }
}
