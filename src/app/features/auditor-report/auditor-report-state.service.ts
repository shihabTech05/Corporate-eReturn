import { Injectable, computed, inject, signal } from '@angular/core';
import { ToastService } from '../../core/state/toast.service';
import { BusinessStateService } from '../business/business-state.service';
import {
  DEFAULT_REPORT_FORMATTING,
  EMPTY_REPORT_SECTIONS,
  INITIAL_AUDITOR_REPORTS,
} from './auditor-report.mock-data';
import {
  AuditorReportFormatting,
  AuditorReportRecord,
  AuditorReportSections,
  AuditorSignatory,
} from './auditor-report.models';

@Injectable({ providedIn: 'root' })
export class AuditorReportStateService {
  private readonly businessState = inject(BusinessStateService);
  private readonly toast = inject(ToastService);

  private readonly reportsMapSignal = signal<Readonly<Record<string, AuditorReportRecord>>>({
    ...INITIAL_AUDITOR_REPORTS,
  });

  readonly lastSavedNotice = signal<string | null>(null);

  readonly activeReport = computed<AuditorReportRecord | null>(() => {
    const biz = this.businessState.selectedBusiness();
    if (!biz) {
      return null;
    }
    const existing = this.reportsMapSignal()[biz.id];
    if (existing) {
      return existing;
    }
    return {
      businessId: biz.id,
      hasReport: false,
      isDraft: true,
      updatedAtLabel: 'Not yet created',
      formatting: { ...DEFAULT_REPORT_FORMATTING },
      sections: { ...EMPTY_REPORT_SECTIONS },
      signatories: [],
    };
  });

  saveReport(
    businessId: string,
    sections: AuditorReportSections,
    signatories: readonly AuditorSignatory[],
    formatting: AuditorReportFormatting,
    asDraft: boolean,
  ): AuditorReportRecord {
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
    };

    this.reportsMapSignal.update((current) => ({
      ...current,
      [businessId]: record,
    }));

    const notice = asDraft
      ? 'Auditor’s report draft saved in local UI state.'
      : 'Auditor’s report updated in local UI state.';
    this.lastSavedNotice.set(notice);
    this.toast.show(
      asDraft ? 'Report draft saved' : 'Auditor’s report saved',
      'success',
      asDraft
        ? 'Your draft is stored in local browser session state for review.'
        : 'Overview and Full Report View now reflect your latest edits.',
    );

    return record;
  }

  clearSavedNotice(): void {
    this.lastSavedNotice.set(null);
  }
}
