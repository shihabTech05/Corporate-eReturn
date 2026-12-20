import { CommonModule } from '@angular/common';
import { Component, EventEmitter, HostListener, Input, Output, inject } from '@angular/core';
import { SidebarNavItem } from '../../../core/models/ui.models';
import { ShellStateService } from '../../../core/state/shell-state.service';
import { ToastContainerComponent } from '../toast-container/toast-container.component';

@Component({
  selector: 'er-app-shell',
  standalone: true,
  imports: [CommonModule, ToastContainerComponent],
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.scss',
})
export class AppShellComponent {
  protected readonly shell = inject(ShellStateService);

  @Input({ required: true }) navItems: readonly SidebarNavItem[] = [];
  @Input() assessmentYears: readonly string[] = ['2026-2027', '2025-2026', '2024-2025'];

  @Output() navItemSelected = new EventEmitter<SidebarNavItem>();
  @Output() assessmentYearChanged = new EventEmitter<string>();

  protected expandedGroupIds = new Set<string>(['submission']);

  get taxpayerInitials(): string {
    return this.shell
      .taxpayerDisplayName()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  }

  onMenuToggle(): void {
    if (window.innerWidth < 992) {
      if (this.shell.mobileSidebarOpen()) {
        this.shell.closeMobileSidebar();
      } else {
        this.shell.openMobileSidebar();
      }
    } else {
      this.shell.toggleSidebarCollapse();
    }
  }

  isGroupExpanded(id: string): boolean {
    return this.expandedGroupIds.has(id);
  }

  onNavClick(item: SidebarNavItem): void {
    if (item.children && item.children.length > 0) {
      if (this.expandedGroupIds.has(item.id)) {
        this.expandedGroupIds.delete(item.id);
      } else {
        this.expandedGroupIds.add(item.id);
      }
      return;
    }

    if (item.disabled) {
      return;
    }

    this.shell.setActiveSidebar(item.id);
    this.navItemSelected.emit(item);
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
    if (this.shell.mobileSidebarOpen()) {
      this.shell.closeMobileSidebar();
    }
  }
}
