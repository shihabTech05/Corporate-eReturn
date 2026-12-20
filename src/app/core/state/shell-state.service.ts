import { Injectable, signal } from '@angular/core';

/**
 * Prototype-only UI shell state service.
 * Note: localStorage usage (if toggled later) is strictly for prototype convenience
 * and does not represent durable production persistence.
 */
@Injectable({ providedIn: 'root' })
export class ShellStateService {
  readonly sidebarCollapsed = signal<boolean>(false);
  readonly mobileSidebarOpen = signal<boolean>(false);
  readonly selectedAssessmentYear = signal<string>('2026-2027');
  readonly activeBusinessName = signal<string>('ACI PLC (consolidated)');
  readonly taxpayerDisplayName = signal<string>('FAYAD MOHIB KHAN');
  readonly activeSidebarId = signal<string>('audited-accounts');
  readonly activeTabId = signal<string>('foundation');
  readonly lastDraftSavedAt = signal<string | null>(null);

  toggleSidebarCollapse(): void {
    this.sidebarCollapsed.update((collapsed) => !collapsed);
  }

  openMobileSidebar(): void {
    this.mobileSidebarOpen.set(true);
  }

  closeMobileSidebar(): void {
    this.mobileSidebarOpen.set(false);
  }

  setAssessmentYear(year: string): void {
    this.selectedAssessmentYear.set(year);
  }

  setActiveSidebar(id: string): void {
    this.activeSidebarId.set(id);
    this.mobileSidebarOpen.set(false);
  }

  setActiveTab(id: string): void {
    this.activeTabId.set(id);
  }

  markDraftSaved(): void {
    const now = new Date();
    const formatted = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    this.lastDraftSavedAt.set(`Saved at ${formatted}`);
  }
}
