import { Injectable, inject, signal } from '@angular/core';
import { StorageService } from './storage.service';

export interface RevisionDraft {
  readonly businessId: string;
  readonly assessmentYear?: string;
  readonly originalReturnRef: string;
  readonly reason: string;
  readonly updatedAtLabel: string;
}

export interface AssessmentDraft {
  readonly businessId: string;
  readonly assessmentYear: string;
  readonly periodPreset: 'july-june' | 'jan-dec' | 'custom';
  readonly incomeFromDate: string;
  readonly incomeToDate: string;
  readonly assesseeStatus: string;
  readonly isPublicCompany: boolean;
  readonly businessLocation: 'City Corporation' | 'EPZ' | 'Others' | '';
  readonly hasTaxableIncome: 'yes' | 'no' | '';
  readonly incomeHeads: readonly string[];
  readonly incomeSources: string;
  readonly isFullyTaxExempt: 'yes' | 'no' | '';
  readonly hasCsrDonation: 'yes' | 'no' | '';
  readonly completed: boolean;
  readonly updatedAtLabel: string;
}

interface PersistedShellSnapshot {
  readonly selectedAssessmentYear: string;
  readonly lastAuditedTabByBusiness: Record<string, string>;
  readonly revisionDrafts: Record<string, RevisionDraft>;
  readonly assessmentDrafts: Record<string, AssessmentDraft>;
  readonly lastDraftSavedAt: string | null;
}

export const AUDITED_TAB_LABELS: Readonly<Record<string, string>> = {
  'auditor-report': "Auditor's report",
  'balance-sheet': 'Balance sheet',
  'income-statement': 'Income statement',
  cashflow: 'Cash flow statement',
  'changes-in-equity': 'Changes in equity',
  notes: 'Notes',
  'auditor-report-view': "Auditor's report view",
};

@Injectable({ providedIn: 'root' })
export class ShellStateService {
  private readonly storage = inject(StorageService);
  private readonly storageKey = this.storage.makeKey('shell');

  readonly sidebarCollapsed = signal<boolean>(false);
  readonly mobileSidebarOpen = signal<boolean>(false);
  readonly isWorkspaceRoute = signal<boolean>(false);
  readonly selectedAssessmentYear = signal<string>('2026-2027');
  readonly activeBusinessName = signal<string>('Padma Textiles Ltd.');
  readonly activeBusinessId = signal<string>('biz-padma');
  readonly taxpayerDisplayName = signal<string>('NASIM RAHMAN');
  readonly activeSidebarId = signal<string>('home');
  readonly activeTabId = signal<string>('balance-sheet');
  readonly lastAuditedTabByBusiness = signal<Readonly<Record<string, string>>>({});
  readonly lastDraftSavedAt = signal<string | null>(null);
  readonly revisionDrafts = signal<Readonly<Record<string, RevisionDraft>>>({});
  readonly assessmentDrafts = signal<Readonly<Record<string, AssessmentDraft>>>({});

  constructor() {
    this.hydrate();
  }

  private hydrate(): void {
    const saved = this.storage.read<PersistedShellSnapshot>(this.storageKey);
    if (!saved) {
      return;
    }
    if (saved.selectedAssessmentYear) {
      this.selectedAssessmentYear.set(saved.selectedAssessmentYear);
    }
    if (saved.lastAuditedTabByBusiness && typeof saved.lastAuditedTabByBusiness === 'object') {
      this.lastAuditedTabByBusiness.set(saved.lastAuditedTabByBusiness);
    }
    if (saved.revisionDrafts && typeof saved.revisionDrafts === 'object') {
      this.revisionDrafts.set(saved.revisionDrafts);
    }
    if (saved.assessmentDrafts && typeof saved.assessmentDrafts === 'object') {
      this.assessmentDrafts.set(saved.assessmentDrafts);
    }
    if (saved.lastDraftSavedAt) {
      this.lastDraftSavedAt.set(saved.lastDraftSavedAt);
    }
  }

  private persist(): boolean {
    const snapshot: PersistedShellSnapshot = {
      selectedAssessmentYear: this.selectedAssessmentYear(),
      lastAuditedTabByBusiness: { ...this.lastAuditedTabByBusiness() },
      revisionDrafts: { ...this.revisionDrafts() },
      assessmentDrafts: { ...this.assessmentDrafts() },
      lastDraftSavedAt: this.lastDraftSavedAt(),
    };
    return this.storage.write(this.storageKey, snapshot).ok;
  }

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
    this.persist();
  }

  setActiveSidebar(id: string): void {
    this.activeSidebarId.set(id);
    this.mobileSidebarOpen.set(false);
  }

  setActiveTab(id: string): void {
    this.activeTabId.set(id);
  }

  setLastAuditedTab(businessId: string, tabId: string): void {
    // Only record actual audited-accounts tabs; never overwrite with income-computation or appendix-10
    if (!businessId || !(tabId in AUDITED_TAB_LABELS)) {
      return;
    }
    this.lastAuditedTabByBusiness.update((map) => ({
      ...map,
      [businessId]: tabId,
    }));
    this.persist();
  }

  getLastAuditedTab(businessId?: string | null): string {
    if (!businessId) {
      return 'balance-sheet';
    }
    const saved = this.lastAuditedTabByBusiness()[businessId];
    return saved && saved in AUDITED_TAB_LABELS ? saved : 'balance-sheet';
  }

  getLastAuditedTabLabel(businessId?: string | null): string {
    return AUDITED_TAB_LABELS[this.getLastAuditedTab(businessId)] ?? 'Balance sheet';
  }

  markDraftSaved(): { ok: boolean; error?: string } {
    const now = new Date();
    const formatted = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const prev = this.lastDraftSavedAt();
    this.lastDraftSavedAt.set(`Saved at ${formatted}`);
    const res = this.storage.write<PersistedShellSnapshot>(this.storageKey, {
      selectedAssessmentYear: this.selectedAssessmentYear(),
      lastAuditedTabByBusiness: { ...this.lastAuditedTabByBusiness() },
      revisionDrafts: { ...this.revisionDrafts() },
      assessmentDrafts: { ...this.assessmentDrafts() },
      lastDraftSavedAt: `Saved at ${formatted}`,
    });
    if (!res.ok) {
      this.lastDraftSavedAt.set(prev);
    }
    return res;
  }

  saveRevisionDraft(businessId: string, originalReturnRef: string, reason: string): RevisionDraft {
    const now = new Date();
    const formatted = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const ay = this.selectedAssessmentYear();
    const draft: RevisionDraft = {
      businessId,
      assessmentYear: ay,
      originalReturnRef: originalReturnRef.trim(),
      reason: reason.trim(),
      updatedAtLabel: `Saved at ${formatted}`,
    };
    const compositeKey = `${businessId}::${ay}`;
    this.revisionDrafts.update((map) => ({
      ...map,
      [compositeKey]: draft,
      [businessId]: draft,
    }));
    this.persist();
    return draft;
  }

  getRevisionDraft(businessId: string | null | undefined): RevisionDraft | null {
    if (!businessId) {
      return null;
    }
    const ay = this.selectedAssessmentYear();
    return this.revisionDrafts()[`${businessId}::${ay}`] ?? this.revisionDrafts()[businessId] ?? null;
  }

  saveAssessmentDraft(draft: AssessmentDraft): { ok: boolean; error?: string } {
    const key = `${draft.businessId}::${draft.assessmentYear}`;
    this.assessmentDrafts.update((map) => ({
      ...map,
      [key]: draft,
    }));
    const res = this.storage.write<PersistedShellSnapshot>(this.storageKey, {
      selectedAssessmentYear: this.selectedAssessmentYear(),
      lastAuditedTabByBusiness: { ...this.lastAuditedTabByBusiness() },
      revisionDrafts: { ...this.revisionDrafts() },
      assessmentDrafts: { ...this.assessmentDrafts() },
      lastDraftSavedAt: this.lastDraftSavedAt(),
    });
    return res;
  }

  getAssessmentDraft(businessId: string | null | undefined, assessmentYear?: string): AssessmentDraft | null {
    if (!businessId) {
      return null;
    }
    const ay = assessmentYear ?? this.selectedAssessmentYear();
    return this.assessmentDrafts()[`${businessId}::${ay}`] ?? null;
  }
}
