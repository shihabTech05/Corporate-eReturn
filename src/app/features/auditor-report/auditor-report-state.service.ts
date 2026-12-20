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

@Injectable({ providedIn: 'root' })
export class AuditorReportStateService {
  private readonly businessState = inject(BusinessStateService);
  private readonly shell = inject(ShellStateService);
  private readonly storage = inject(StorageService);
  private readonly toast = inject(ToastService);

  private readonly reportsMapSignal = signal<Readonly<Record<string, AuditorReportRecord>>>({});

  readonly lastSavedNotice = signal<string | null>(null);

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

  readonly activeReport = computed<AuditorReportRecord | null>(() => {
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
      createDefault: () => {
        const seeded = INITIAL_AUDITOR_REPORTS[biz.id];
        if (seeded) {
          return {
            ...seeded,
            sections: { ...seeded.sections },
            formatting: { ...seeded.formatting },
            signatories: seeded.signatories.map((s) => ({ ...s })),
          };
        }
        return {
          businessId: biz.id,
          hasReport: false,
          isDraft: true,
          updatedAtLabel: 'Not yet created',
          formatting: { ...DEFAULT_REPORT_FORMATTING },
          sections: { ...EMPTY_REPORT_SECTIONS },
          signatories: [],
          attachment: null,
        };
      },
    });
  });

  persistCurrent(): StorageWriteResult {
    const biz = this.businessState.selectedBusiness();
    const current = this.activeReport();
    if (!biz || !current) {
      return { ok: true };
    }
    return this.storage.write(this.storageKeyFor(biz.id), current);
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
    this.reportsMapSignal.update((current) => ({
      ...current,
      [sliceKey]: record,
    }));
    const writeResult = this.storage.write(this.storageKeyFor(businessId), record);

    if (writeResult.ok) {
      const notice = asDraft
        ? 'Auditor’s report draft saved in local browser storage.'
        : 'Auditor’s report updated in local browser storage.';
      this.lastSavedNotice.set(notice);
      this.toast.show(
        asDraft ? 'Report draft saved' : 'Auditor’s report saved',
        'success',
        asDraft
          ? 'Your draft is stored in local browser storage for review.'
          : 'Overview and Full Report View now reflect your latest edits.',
      );
    } else {
      const warnMsg =
        writeResult.error ??
        'Auditor’s report updated in memory, but browser storage write failed.';
      this.lastSavedNotice.set(warnMsg);
      this.toast.show('Storage warning', 'warning', warnMsg);
    }

    return { record, writeResult };
  }

  clearSavedNotice(): void {
    this.lastSavedNotice.set(null);
  }
}
