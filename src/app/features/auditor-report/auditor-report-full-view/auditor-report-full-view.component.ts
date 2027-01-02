import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Output, computed, inject, signal } from '@angular/core';
import { ShellStateService } from '../../../core/state/shell-state.service';
import { resolveEffectiveIncomePeriod } from '../../../core/state/workspace-slice.rules';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { ValidationMessageComponent } from '../../../shared/components/validation-message/validation-message.component';
import { BdCurrencyPipe } from '../../../shared/pipes/bd-currency.pipe';
import { AuditedAccountsNoteRegistryService } from '../../audited-accounts/audited-accounts-note-registry.service';
import { StatementAccountRow } from '../../audited-accounts/shared/statement-line.models';
import { BalanceSheetStateService } from '../../balance-sheet/balance-sheet-state.service';
import {
  BalanceSheetAccountRow,
  BalanceSheetGroupId,
  BankLoanBreakdownRow,
  GeneralBreakdownRow,
  PpeBreakdownRow,
} from '../../balance-sheet/balance-sheet.models';
import {
  calculateShareCapitalTotals,
  computePpeRow,
  getEffectiveRowAmounts,
} from '../../balance-sheet/balance-sheet.rules';
import { BusinessStateService } from '../../business/business-state.service';
import { CashFlowStateService } from '../../cash-flow/cash-flow-state.service';
import { CashFlowGroupId } from '../../cash-flow/cash-flow.models';
import { getEffectiveCashFlowRowAmounts } from '../../cash-flow/cash-flow.rules';
import { ChangesInEquityStateService } from '../../changes-in-equity/changes-in-equity-state.service';
import { EquityMovementRow } from '../../changes-in-equity/changes-in-equity.models';
import { IncomeStatementStateService } from '../../income-statement/income-statement-state.service';
import { IncomeStatementBlockId } from '../../income-statement/income-statement.models';
import {
  getEffectiveIncomeRowAmounts,
  resolveIncomeRowDisplayLabel,
} from '../../income-statement/income-statement.rules';
import { UnifiedNoteNode } from '../../notes/notes.models';
import {
  calculateChildSummaryTotals,
  getEffectiveNoteAmounts,
} from '../../notes/notes.rules';
import { AuditorReportStateService } from '../auditor-report-state.service';
import { FULL_REPORT_INDEX_ITEMS } from '../auditor-report.mock-data';
import {
  formatSignatoryDesignationLabel,
  FullReportIndexItem,
} from '../auditor-report.models';
import { formatAuditReportDate } from '../auditor-report.rules';
import { ReportContentRendererComponent } from '../report-content-renderer.component';

export interface FullViewNoteEntry {
  readonly anchorId: string;
  readonly depth: number;
  readonly node: UnifiedNoteNode;
}

@Component({
  selector: 'er-auditor-report-full-view',
  standalone: true,
  imports: [
    CommonModule,
    AppButtonComponent,
    BdCurrencyPipe,
    EmptyStateComponent,
    ReportContentRendererComponent,
    ValidationMessageComponent,
  ],
  templateUrl: './auditor-report-full-view.component.html',
  styleUrl: './auditor-report-full-view.component.scss',
})
export class AuditorReportFullViewComponent {
  protected readonly shell = inject(ShellStateService);
  protected readonly businessState = inject(BusinessStateService);
  protected readonly reportState = inject(AuditorReportStateService);
  protected readonly bsState = inject(BalanceSheetStateService);
  protected readonly isState = inject(IncomeStatementStateService);
  protected readonly cfState = inject(CashFlowStateService);
  protected readonly eqState = inject(ChangesInEquityStateService);
  protected readonly noteRegistry = inject(AuditedAccountsNoteRegistryService);

  @Output() editRequested = new EventEmitter<void>();
  @Output() backToOverviewRequested = new EventEmitter<void>();
  @Output() manageBusinessRequested = new EventEmitter<void>();

  protected readonly activeSectionId = signal<string>('section-auditors-report');

  protected formatSignatoryDesignation(designation: string | null | undefined): string {
    return formatSignatoryDesignationLabel(designation);
  }

  protected readonly effectivePeriod = computed(() => {
    const biz = this.businessState.selectedBusiness();
    const ay = this.shell.selectedAssessmentYear();
    return resolveEffectiveIncomePeriod(
      ay,
      biz?.financialYearEnd,
      this.shell.getAssessmentDraft(biz?.id, ay),
    );
  });

  protected readonly formattedReportDate = computed(() =>
    formatAuditReportDate(this.effectivePeriod().toDate, 'fullView'),
  );

  protected readonly statementPeriodLabels = computed(() => {
    const bs = this.bsState.activeData();
    if (bs) {
      return {
        currentPeriodLabel: bs.currentPeriodLabel,
        priorPeriodLabel: bs.priorPeriodLabel,
      };
    }
    const eff = this.effectivePeriod();
    return {
      currentPeriodLabel: eff.currentPeriodLabel,
      priorPeriodLabel: eff.priorPeriodLabel,
    };
  });

  protected readonly flattenedNotes = computed<readonly FullViewNoteEntry[]>(() => {
    const out: FullViewNoteEntry[] = [];
    const visit = (nodes: readonly UnifiedNoteNode[], depth: number): void => {
      for (const node of nodes) {
        out.push({
          anchorId: this.noteAnchorId(node.noteNumber, node.id),
          depth,
          node,
        });
        if (node.children.length > 0) {
          visit(node.children, depth + 1);
        }
      }
    };
    visit(this.noteRegistry.unifiedNoteTree(), 0);
    return out;
  });

  protected readonly indexItems = computed<readonly FullReportIndexItem[]>(() => {
    const base: FullReportIndexItem[] = [...FULL_REPORT_INDEX_ITEMS];
    for (const entry of this.flattenedNotes()) {
      base.push({
        id: entry.anchorId,
        noteNumber: entry.node.noteNumber,
        label: entry.node.title,
        indentLevel: Math.min(3, entry.depth + 1) as 1 | 2 | 3,
        availableInBatch: 'implemented',
      });
    }
    return base;
  });

  protected noteAnchorId(noteNumber: string, fallbackId: string): string {
    const slug = noteNumber
      .trim()
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    return slug ? `section-note-${slug}` : `section-note-${fallbackId}`;
  }

  protected getBsGroupTotal(groupId: BalanceSheetGroupId): { current: number; prior: number } {
    return this.bsState.totals()?.groupTotals[groupId] ?? { current: 0, prior: 0 };
  }

  protected getBsRowAmounts(row: BalanceSheetAccountRow): { current: number; prior: number } {
    return getEffectiveRowAmounts(row, this.bsState.nestedNoteTotals());
  }

  protected getGeneralRowAmounts(row: GeneralBreakdownRow): { current: number; prior: number } {
    const cur = row.currentSign === '-' ? -Math.abs(row.currentMagnitude) : Math.abs(row.currentMagnitude);
    const pri = row.priorSign === '-' ? -Math.abs(row.priorMagnitude) : Math.abs(row.priorMagnitude);
    return { current: cur, prior: pri };
  }

  protected getBankLoanRowAmounts(row: BankLoanBreakdownRow): { current: number; prior: number } {
    const cur = row.currentSign === '-' ? -Math.abs(row.currentMagnitude) : Math.abs(row.currentMagnitude);
    const pri = row.priorSign === '-' ? -Math.abs(row.priorMagnitude) : Math.abs(row.priorMagnitude);
    return { current: cur, prior: pri };
  }

  protected getShareCapitalTotals(node: UnifiedNoteNode) {
    return calculateShareCapitalTotals(node.shareholderRows ?? []);
  }

  protected getPpeClosingWdv(row: PpeBreakdownRow): number {
    return computePpeRow(row).closingWdv;
  }

  protected getIsRowLabel(row: StatementAccountRow): string {
    const terminology = this.isState.activeData()?.terminology;
    return terminology ? resolveIncomeRowDisplayLabel(row, terminology) : row.label;
  }

  protected getIsRowAmounts(row: StatementAccountRow): { current: number; prior: number } {
    return getEffectiveIncomeRowAmounts(row, this.isState.nestedNoteTotals());
  }

  protected getIsCumulative(blockId: IncomeStatementBlockId): { current: number; prior: number } {
    return this.isState.totals()?.cumulativeTotals[blockId] ?? { current: 0, prior: 0 };
  }

  protected getCfGroupTotal(groupId: CashFlowGroupId): { current: number; prior: number } {
    return this.cfState.totals()?.groupTotals[groupId] ?? { current: 0, prior: 0 };
  }

  protected getCfRowAmounts(row: StatementAccountRow): { current: number; prior: number } {
    return getEffectiveCashFlowRowAmounts(row, this.cfState.nestedNoteTotals());
  }

  protected getEqCellValue(row: EquityMovementRow, colId: string): number {
    return row.values[colId] ?? 0;
  }

  protected getEqRowTotal(rowId: string): number {
    return this.eqState.totals()?.rowTotals[rowId] ?? 0;
  }

  protected getEqColumnTotal(colId: string): number {
    return this.eqState.totals()?.columnTotals[colId] ?? 0;
  }

  protected getEqPriorYearValue(colId: string): number {
    return this.eqState.activeData()?.priorYearValues[colId] ?? 0;
  }

  protected getEffectiveNoteAmounts(
    node: UnifiedNoteNode,
  ): { current: number; prior: number } {
    return getEffectiveNoteAmounts(node);
  }

  protected getChildTotal(
    node: UnifiedNoteNode,
  ): { current: number; prior: number } {
    return calculateChildSummaryTotals(node);
  }

  protected jumpToSection(item: FullReportIndexItem): void {
    this.activeSectionId.set(item.id);
    const el = document.getElementById(item.id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  protected onMobileIndexChange(event: Event): void {
    const id = (event.target as HTMLSelectElement | null)?.value;
    if (!id) {
      return;
    }
    const found = this.indexItems().find((item) => item.id === id);
    if (found) {
      this.jumpToSection(found);
    }
  }

  protected printReport(): void {
    window.print();
  }
}
