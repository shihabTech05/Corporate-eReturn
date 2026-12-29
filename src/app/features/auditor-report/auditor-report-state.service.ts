import { Injectable, computed, inject, signal } from '@angular/core';
import { ShellStateService } from '../../core/state/shell-state.service';
import { StorageService, StorageWriteResult } from '../../core/state/storage.service';
import { ToastService } from '../../core/state/toast.service';
import {
  makeWorkspaceSliceKey,
  resolveWorkspaceSlice,
} from '../../core/state/workspace-slice.rules';
import { BusinessStateService } from '../business/business-state.service';
import {
  DEFAULT_REPORT_FORMATTING,
  EMPTY_REPORT_SECTIONS,
  INITIAL_AUDITOR_REPORTS,
} from './auditor-report.mock-data';
import {
  AuditorReportAttachmentMeta,
  AuditorReportFormatting,
  AuditorReportRecord,
  AuditorReportSections,
  AuditorSignatory,
} from './auditor-report.models';
import { resolveSuppliedAuditorReport } from './auditor-report.rules';

@Injectable({ providedIn: 'root' })
export class AuditorReportStateService {
  private readonly businessState = inject(BusinessStateService);
  private readonly shell = inject(ShellStateService);
  private readonly storage = inject(StorageService);
  private readonly toast = inject(ToastService);

  private readonly reportsMapSignal = signal<Readonly<Record<string, AuditorReportRecord>>>({});
  private readonly syncRevision = signal<number>(0);

  readonly lastSavedNotice = signal<string | null>(null);
  readonly lastSavedNoticeVariant = signal<'success' | 'warning' | 'info'>('success');

  private isValidReportShape(candidate: unknown): candidate is AuditorReportRecord {
    if (!candidate || typeof candidate !== 'object') {
      return false;
    }
    const obj = candidate as Partial<AuditorReportRecord>;
    return (
      typeof obj.businessId === 'string' &&
      typeof obj.sections === 'object' &&
      obj.sections !== null &&
      Array.isArray(obj.signatories) &&
      typeof obj.formatting === 'object' &&
      obj.formatting !== null
    );
  }

  private sliceKeyFor(bizId: string): string {
    return makeWorkspaceSliceKey(bizId, this.shell.selectedAssessmentYear());
  }

  private storageKeyFor(bizId: string): string {
    return this.storage.makeKey('auditor_report', bizId, this.shell.selectedAssessmentYear());
  }

  /**
   * Returns the optional supplied illustrative report for a business (e.g. Padma Textiles Ltd.).
   * Returns null for blank businesses that have no supplied source report.
   */
  getSuppliedReportForBusiness(businessId?: string | null): AuditorReportRecord | null {
    return resolveSuppliedAuditorReport(businessId, INITIAL_AUDITOR_REPORTS);
  }

  /**
   * Active report for the selected business and assessment year.
   * Rev03: Every unsaved context starts in a genuine empty beginning state (hasReport: false)
   * until the user creates a report or deliberately adopts the supplied report.
   */
  readonly activeReport = computed<AuditorReportRecord | null>(() => {
    this.syncRevision();
    const biz = this.businessState.selectedBusiness();
    if (!biz) {
      return null;
    }
    const ay = this.shell.selectedAssessmentYear();
    const sliceKey = makeWorkspaceSliceKey(biz.id, ay);
    const storageKey = this.storage.makeKey('auditor_report', biz.id, ay);

    return resolveWorkspaceSlice<AuditorReportRecord>({
      sliceKey,
      storageKey,
      memoryStore: this.reportsMapSignal(),
      readStorage: (k) => this.storage.read<AuditorReportRecord>(k),
      isValidShape: (c): c is AuditorReportRecord => this.isValidReportShape(c),
      createDefault: () => ({
        businessId: biz.id,
        hasReport: false,
        isDraft: true,
        updatedAtLabel: 'Not yet created',
        formatting: { ...DEFAULT_REPORT_FORMATTING },
        sections: { ...EMPTY_REPORT_SECTIONS },
        signatories: [],
        attachment: null,
      }),
    });
  });

  readonly activeSuppliedReport = computed<AuditorReportRecord | null>(() => {
    const biz = this.businessState.selectedBusiness();
    if (!biz) {
      return null;
    }
    return this.getSuppliedReportForBusiness(biz.id);
  });

  persistCurrent(): StorageWriteResult {
    const biz = this.businessState.selectedBusiness();
    const current = this.activeReport();
    if (!biz || !current) {
      return { ok: true };
    }
    return this.storage.write(this.storageKeyFor(biz.id), current);
  }

  evictWorkspace(businessId: string, assessmentYear: string): void {
    const sliceKey = makeWorkspaceSliceKey(businessId, assessmentYear);
    this.reportsMapSignal.update((map) => {
      if (!(sliceKey in map)) {
        return map;
      }
      const next = { ...map };
      delete next[sliceKey];
      return next;
    });
    this.lastSavedNotice.set(null);
    this.syncRevision.update((v) => v + 1);
  }

  clearMemoryCache(): void {
    this.reportsMapSignal.set({});
    this.lastSavedNotice.set(null);
    this.syncRevision.update((v) => v + 1);
  }

  adoptSuppliedReport(
    businessId: string,
  ): { readonly record: AuditorReportRecord; readonly writeResult: StorageWriteResult } | null {
    const supplied = this.getSuppliedReportForBusiness(businessId);
    if (!supplied) {
      return null;
    }
    return this.saveReport(
      businessId,
      supplied.sections,
      supplied.signatories,
      supplied.formatting,
      true,
      supplied.attachment ?? null,
    );
  }

  saveReport(
    businessId: string,
    sections: AuditorReportSections,
    signatories: readonly AuditorSignatory[],
    formatting: AuditorReportFormatting,
    asDraft: boolean,
    attachment?: AuditorReportAttachmentMeta | null,
  ): { readonly record: AuditorReportRecord; readonly writeResult: StorageWriteResult } {
    const timestamp = new Date().toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const record: AuditorReportRecord = {
      businessId,
      hasReport: true,
      isDraft: asDraft,
      updatedAtLabel: asDraft
        ? `Draft saved locally (${timestamp})`
        : `Saved locally (${timestamp})`,
      sections: {
        opinionIntro: sections.opinionIntro.trim(),
        opinionConclusion: sections.opinionConclusion.trim(),
        basisForOpinion: sections.basisForOpinion.trim(),
        keyAuditMatters: sections.keyAuditMatters.trim(),
        otherLegalAndRegulatory: sections.otherLegalAndRegulatory.trim(),
      },
      signatories: signatories.map((sig) => ({
        id: sig.id,
        designation: sig.designation,
        tin: sig.tin.trim(),
        name: sig.name.trim(),
      })),
      formatting: { ...formatting },
      attachment: attachment ?? null,
    };

    const sliceKey = this.sliceKeyFor(businessId);
    const prevMap = this.reportsMapSignal();
    this.reportsMapSignal.update((current) => ({
      ...current,
      [sliceKey]: record,
    }));
    const writeResult = this.storage.write(this.storageKeyFor(businessId), record);

    if (writeResult.ok) {
      const notice = asDraft
        ? 'Auditor’s report draft saved in local browser storage.'
        : 'Auditor’s report updated in local browser storage.';
      this.lastSavedNoticeVariant.set('success');
      this.lastSavedNotice.set(notice);
      this.toast.show(
        asDraft ? 'Report draft saved' : 'Auditor’s report saved',
        'success',
        asDraft
          ? 'Your draft is stored in local browser storage for review.'
          : 'Overview and Full Report View now reflect your latest edits.',
      );
    } else {
      this.reportsMapSignal.set(prevMap);
      const warnMsg =
        writeResult.error ??
        'Could not save Auditor’s report to browser storage. Previous saved state was preserved.';
      this.lastSavedNoticeVariant.set('warning');
      this.lastSavedNotice.set(warnMsg);
      this.toast.show('Storage warning', 'warning', warnMsg);
    }

    return { record, writeResult };
  }

  clearSavedNotice(): void {
    this.lastSavedNotice.set(null);
  }
}
