import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs/operators';
import { SidebarNavItem } from './core/models/ui.models';
import { ShellStateService } from './core/state/shell-state.service';
import { ToastService } from './core/state/toast.service';
import { PORTAL_NAV_ITEMS } from './features/design-system/design-system.mock-data';
import { AppShellComponent } from './shared/components/app-shell/app-shell.component';

@Component({
  selector: 'er-root',
  standalone: true,
  imports: [RouterOutlet, AppShellComponent],
  template: `
    <er-app-shell
      [navItems]="navItems"
      (navItemSelected)="onNavSelected($event)"
      (assessmentYearChanged)="onYearChanged($event)"
    >
      <router-outlet />
    </er-app-shell>
  `,
})
export class AppComponent {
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
      'income-computation': '/audited-accounts',
    };

    if (item.id === 'income-computation') {
      this.toast.show(
        'Income Computation Sheet',
        'info',
        'Scheduled for Batch 7. Opening Audited Accounts workspace context.'
      );
    }

    const target = routeMap[item.id] ?? '/home';
    void this.router.navigate([target]);
  }

  onYearChanged(year: string): void {
    this.toast.show(
      `Assessment Year ${year}`,
      'info',
      'Workspace header updated for the selected assessment year.'
    );
  }

  private syncSidebarWithUrl(url: string): void {
    if (url.startsWith('/audited-accounts') || url.startsWith('/businesses') || url.startsWith('/design-system')) {
      this.shell.activeSidebarId.set('audited-accounts');
    } else if (url.startsWith('/regular-return')) {
      this.shell.activeSidebarId.set('regular-return');
    } else if (url.startsWith('/revised-return')) {
      this.shell.activeSidebarId.set('revised-return');
    } else if (url.startsWith('/tax-record')) {
      this.shell.activeSidebarId.set('tax-record');
    } else {
      this.shell.activeSidebarId.set('home');
    }
  }
}
