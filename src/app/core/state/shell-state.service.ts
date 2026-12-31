import { Injectable, inject, signal } from '@angular/core';
import { StorageService, StorageWriteResult } from './storage.service';
import type { BusinessCategory } from '../../features/business/business.models';
import { getJourneyPosition, isJourneyPosition, JourneyPosition } from './journey-position.rules';
import {
  getLastAuditedTabScoped,
  makeWorkspaceSliceKey,
  setLastAuditedTabScoped,
} from './workspace-slice.rules';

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
  readonly periodPreset: 'july-june' | 'jan-dec' | 'custom' | '';
  readonly incomeFromDate: string;
  readonly incomeToDate: string;
  readonly assesseeStatus: string;
  readonly isPublicCompany: boolean;
  readonly businessLocation: 'City Corporation' | 'EPZ' | 'Others' | '';
  readonly businessType?: BusinessCategory | '';
  readonly appliedBusinessType?: BusinessCategory;
  readonly hasTaxableIncome: 'yes' | 'no' | '';
  readonly incomeHeads: readonly string[];
  readonly incomeSourceFlags?: readonly string[];
  readonly incomeSources: string;
  readonly isFullyTaxExempt: 'yes' | 'no' | '';
  readonly taxExemptDescription?: string;
  readonly hasCsrDonation: 'yes' | 'no' | '';
  readonly csrDonationDescription?: string;
  readonly lastCompletedStep?: 1 | 2 | 3;
  readonly reviewReady?: boolean;
  readonly completed: boolean;
  readonly updatedAtLabel: string;
}

interface PersistedShellSnapshot {
  readonly selectedAssessmentYear: string;
  readonly lastAuditedTabByBusiness: Record<string, string>;
  readonly journeyPositionByWorkspace?: Record<string, string>;
  readonly revisionDrafts: Record<string, RevisionDraft>;
  readonly assessmentDrafts: Record<string, AssessmentDraft>;
  readonly clearedWorkspaces?: Record<string, boolean>;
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
  readonly activeTabId = signal<string>('auditor-report');
  readonly lastAuditedTabByBusiness = signal<Readonly<Record<string, string>>>({});
  readonly journeyPositionByWorkspace = signal<Readonly<Record<string, string>>>({});
  readonly lastDraftSavedAt = signal<string | null>(null);
  readonly revisionDrafts = signal<Readonly<Record<string, RevisionDraft>>>({});
  readonly assessmentDrafts = signal<Readonly<Record<string, AssessmentDraft>>>({});
  readonly clearedWorkspaces = signal<Readonly<Record<string, boolean>>>({});

  constructor() {
    this.hydrate();
  }

  private hydrate(): void {
    const saved = this.storage.read<PersistedShellSnapshot>(this.storageKey);
    if (!saved) {
      this.lastAuditedTabByBusiness.set({});
      this.journeyPositionByWorkspace.set({});
      this.revisionDrafts.set({});
      this.assessmentDrafts.set({});
      this.clearedWorkspaces.set({});
      this.lastDraftSavedAt.set(null);
      return;
    }
    if (saved.selectedAssessmentYear) {
      this.selectedAssessmentYear.set(saved.selectedAssessmentYear);
    }
    this.lastAuditedTabByBusiness.set(
      saved.lastAuditedTabByBusiness && typeof saved.lastAuditedTabByBusiness === 'object'
        ? saved.lastAuditedTabByBusiness
        : {},
    );
    this.journeyPositionByWorkspace.set(
      saved.journeyPositionByWorkspace && typeof saved.journeyPositionByWorkspace === 'object'
        ? saved.journeyPositionByWorkspace
        : {},
    );
    this.revisionDrafts.set(
      saved.revisionDrafts && typeof saved.revisionDrafts === 'object' ? saved.revisionDrafts : {},
    );
    this.assessmentDrafts.set(
      saved.assessmentDrafts && typeof saved.assessmentDrafts === 'object'
        ? saved.assessmentDrafts
        : {},
    );
    this.clearedWorkspaces.set(
      saved.clearedWorkspaces && typeof saved.clearedWorkspaces === 'object'
        ? saved.clearedWorkspaces
        : {},
    );
    this.lastDraftSavedAt.set(saved.lastDraftSavedAt ?? null);
  }

  /** Re-syncs shell signals directly from localStorage after atomic resets or cross-tab edits. */
  syncFromStorage(): void {
    this.hydrate();
  }

  isWorkspaceCleared(businessId: string | null | undefined, assessmentYear?: string): boolean {
    if (!businessId) {
      return false;
    }
    const ay = assessmentYear ?? this.selectedAssessmentYear();
    return Boolean(this.clearedWorkspaces()[makeWorkspaceSliceKey(businessId, ay)]);
  }

  private persist(): StorageWriteResult {
    const snapshot: PersistedShellSnapshot = {
      selectedAssessmentYear: this.selectedAssessmentYear(),
      lastAuditedTabByBusiness: { ...this.lastAuditedTabByBusiness() },
      journeyPositionByWorkspace: { ...this.journeyPositionByWorkspace() },
      revisionDrafts: { ...this.revisionDrafts() },
      assessmentDrafts: { ...this.assessmentDrafts() },
      clearedWorkspaces: { ...this.clearedWorkspaces() },
      lastDraftSavedAt: this.lastDraftSavedAt(),
    };
    return this.storage.write(this.storageKey, snapshot);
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

  setAssessmentYear(year: string): StorageWriteResult {
    const prev = this.selectedAssessmentYear();
    this.selectedAssessmentYear.set(year);
    const res = this.persist();
    if (!res.ok) {
      this.selectedAssessmentYear.set(prev);
    }
    return res;
  }

  setActiveSidebar(id: string): void {
    this.activeSidebarId.set(id);
    this.mobileSidebarOpen.set(false);
  }

  setActiveTab(id: string): void {
    this.activeTabId.set(id);
  }

  setLastAuditedTab(businessId: string, tabId: string, assessmentYear?: string): StorageWriteResult {
    // Only record actual audited-accounts tabs; never overwrite with income-computation or appendix-10
    if (!businessId || !(tabId in AUDITED_TAB_LABELS)) {
      return { ok: true };
    }
    const ay = assessmentYear ?? this.selectedAssessmentYear();
    const prevTabs = this.lastAuditedTabByBusiness();
    const prevJourney = this.journeyPositionByWorkspace();
    this.lastAuditedTabByBusiness.update((map) =>
      setLastAuditedTabScoped(map, businessId, ay, tabId, AUDITED_TAB_LABELS),
    );
    this.journeyPositionByWorkspace.update((map) => ({
      ...map,
      [makeWorkspaceSliceKey(businessId, ay)]: tabId,
    }));
    const res = this.persist();
    if (!res.ok) {
      this.lastAuditedTabByBusiness.set(prevTabs);
      this.journeyPositionByWorkspace.set(prevJourney);
    }
    return res;
  }

  getJourneyPosition(businessId: string, assessmentYear = this.selectedAssessmentYear()): JourneyPosition {
    return getJourneyPosition(
      this.journeyPositionByWorkspace(),
      makeWorkspaceSliceKey(businessId, assessmentYear),
      this.getLastAuditedTab(businessId, assessmentYear),
    );
  }

  setJourneyPosition(businessId: string, position: JourneyPosition): StorageWriteResult {
    if (!businessId || !isJourneyPosition(position)) {
      return { ok: false, error: 'Invalid journey position.' };
    }
    const key = makeWorkspaceSliceKey(businessId, this.selectedAssessmentYear());
    const prev = this.journeyPositionByWorkspace();
    this.journeyPositionByWorkspace.update((map) => ({ ...map, [key]: position }));
    const res = this.persist();
    if (!res.ok) {
      this.journeyPositionByWorkspace.set(prev);
    }
    return res;
  }

  getLastAuditedTab(businessId?: string | null, assessmentYear?: string): string {
    const ay = assessmentYear ?? this.selectedAssessmentYear();
    return getLastAuditedTabScoped(
      this.lastAuditedTabByBusiness(),
      businessId,
      ay,
      AUDITED_TAB_LABELS,
    );
  }

  getLastAuditedTabLabel(businessId?: string | null, assessmentYear?: string): string {
    return AUDITED_TAB_LABELS[this.getLastAuditedTab(businessId, assessmentYear)] ?? "Auditor's report";
  }

  markDraftSaved(): StorageWriteResult {
    const now = new Date();
    const formatted = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const prev = this.lastDraftSavedAt();
    this.lastDraftSavedAt.set(`Saved at ${formatted}`);
    const res = this.persist();
    if (!res.ok) {
      this.lastDraftSavedAt.set(prev);
    }
    return res;
  }

  saveRevisionDraft(
    businessId: string,
    originalReturnRef: string,
    reason: string,
  ): { readonly draft: RevisionDraft; readonly writeResult: StorageWriteResult } {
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
    const prev = this.revisionDrafts();
    this.revisionDrafts.update((map) => ({
      ...map,
      [compositeKey]: draft,
    }));
    const writeResult = this.persist();
    if (!writeResult.ok) {
      this.revisionDrafts.set(prev);
    }
    return { draft, writeResult };
  }

  getRevisionDraft(businessId: string | null | undefined): RevisionDraft | null {
    if (!businessId) {
      return null;
    }
    const ay = this.selectedAssessmentYear();
    const exact = this.revisionDrafts()[`${businessId}::${ay}`];
    if (exact) {
      return exact;
    }
    const legacy = this.revisionDrafts()[businessId];
    if (legacy && (!legacy.assessmentYear || legacy.assessmentYear === ay)) {
      return legacy;
    }
    return null;
  }

  saveAssessmentDraft(draft: AssessmentDraft): StorageWriteResult {
    const key = `${draft.businessId}::${draft.assessmentYear}`;
    const prev = this.assessmentDrafts();
    this.assessmentDrafts.update((map) => ({
      ...map,
      [key]: draft,
    }));
    const res = this.persist();
    if (!res.ok) {
      this.assessmentDrafts.set(prev);
    }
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
