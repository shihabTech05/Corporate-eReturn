import { computed, inject, Injectable } from '@angular/core';
import { StorageWriteResult } from '../../core/state/storage.service';
import { ToastService } from '../../core/state/toast.service';
import { NoteAssignment } from '../../core/utils/financial-rules';
import { BalanceSheetStateService } from '../balance-sheet/balance-sheet-state.service';
import { BalanceSheetGroupId } from '../balance-sheet/balance-sheet.models';
import {
  collectBalanceSheetNoteAssignments,
  getEffectiveRowAmounts,
} from '../balance-sheet/balance-sheet.rules';
import { CashFlowStateService } from '../cash-flow/cash-flow-state.service';
import { CashFlowGroupId } from '../cash-flow/cash-flow.models';
import {
  collectCashFlowNoteAssignments,
  getEffectiveCashFlowRowAmounts,
} from '../cash-flow/cash-flow.rules';
import { IncomeStatementStateService } from '../income-statement/income-statement-state.service';
import { IncomeStatementBlockId } from '../income-statement/income-statement.models';
import {
  collectIncomeStatementNoteAssignments,
  getEffectiveIncomeRowAmounts,
  resolveIncomeRowDisplayLabel,
} from '../income-statement/income-statement.rules';
import { NotesStateService } from '../notes/notes-state.service';
import { NoteEditorPayload, UnifiedNoteNode } from '../notes/notes.models';
import {
  buildNoteHierarchy,
  collectStandaloneNoteAssignments,
} from '../notes/notes.rules';

/**
 * Single cross-statement note registry aggregating Balance Sheet, Income Statement,
 * Cash Flow, and Standalone Notes for the currently selected business.
 *
 * Powers:
 * 1. Cross-statement duplicate note validation across all financial statements & Notes.
 * 2. Live two-way synchronization between statement line notes and the Notes tab.
 */
@Injectable({ providedIn: 'root' })
export class AuditedAccountsNoteRegistryService {
  private readonly bsState = inject(BalanceSheetStateService);
  private readonly isState = inject(IncomeStatementStateService);
  private readonly cfState = inject(CashFlowStateService);
  private readonly notesState = inject(NotesStateService);
  private readonly toast = inject(ToastService);

  readonly allNoteAssignments = computed<readonly NoteAssignment[]>(() => {
    const assignments: NoteAssignment[] = [];

    const bs = this.bsState.activeData();
    if (bs) {
      for (const item of collectBalanceSheetNoteAssignments(bs.groups)) {
        assignments.push({
          ...item,
          locationLabel: `${item.locationLabel} · Balance Sheet`,
        });
      }
    }

    const is = this.isState.activeData();
    if (is) {
      assignments.push(...collectIncomeStatementNoteAssignments(is.blocks, is.terminology));
    }

    const cf = this.cfState.activeData();
    if (cf) {
      assignments.push(...collectCashFlowNoteAssignments(cf.groups));
    }

    const notes = this.notesState.activeData();
    if (notes) {
      assignments.push(...collectStandaloneNoteAssignments(notes.notes));
    }

    return assignments;
  });

  readonly unifiedFlatNotes = computed<readonly Omit<UnifiedNoteNode, 'children'>[]>(() => {
    const items: Omit<UnifiedNoteNode, 'children'>[] = [];

    const notes = this.notesState.activeData();
    if (notes) {
      for (const n of notes.notes) {
        items.push({
          id: n.id,
          noteNumber: n.noteNumber,
          title: n.title,
          parentId: n.parentId,
          source: 'standalone',
          sourceLabel: 'Disclosure',
          sourceGroupId: null,
          sourceGroupTitle: null,
          description: n.description,
          currentAmount: n.currentAmount,
          priorAmount: n.priorAmount,
          breakdownKind: 'general',
          generalRows: n.generalRows,
          ppeRows: [],
        });
      }
    }

    const bs = this.bsState.activeData();
    if (bs) {
      for (const group of bs.groups) {
        for (const row of group.rows) {
          const num = row.noteNumber.trim();
          if (!num) continue;
          const amounts = getEffectiveRowAmounts(row, this.bsState.nestedNoteTotals());
          items.push({
            id: row.id,
            noteNumber: num,
            title: row.noteName.trim() || row.label,
            parentId: null,
            source: 'balance-sheet',
            sourceLabel: 'Balance Sheet',
            sourceGroupId: group.id,
            sourceGroupTitle: group.title,
            description: row.noteDescription,
            currentAmount: amounts.current,
            priorAmount: amounts.prior,
            breakdownKind: row.breakdownKind,
            generalRows: row.generalRows,
            ppeRows: row.ppeRows,
            bankLoanRows: row.bankLoanRows,
            shareCapitalAuthorized: row.shareCapitalAuthorized,
            shareholderRows: row.shareholderRows,
          });
        }
      }
    }

    const is = this.isState.activeData();
    if (is) {
      for (const block of is.blocks) {
        for (const row of block.rows) {
          const num = row.noteNumber.trim();
          if (!num) continue;
          const amounts = getEffectiveIncomeRowAmounts(row, this.isState.nestedNoteTotals());
          items.push({
            id: row.id,
            noteNumber: num,
            title: row.noteName.trim() || resolveIncomeRowDisplayLabel(row, is.terminology),
            parentId: null,
            source: 'income-statement',
            sourceLabel: 'Income Statement',
            sourceGroupId: block.id,
            sourceGroupTitle: block.title,
            description: row.noteDescription,
            currentAmount: amounts.current,
            priorAmount: amounts.prior,
            breakdownKind: 'general',
            generalRows: row.generalRows,
            ppeRows: [],
          });
        }
      }
    }

    const cf = this.cfState.activeData();
    if (cf) {
      for (const group of cf.groups) {
        for (const row of group.rows) {
          const num = row.noteNumber.trim();
          if (!num) continue;
          const amounts = getEffectiveCashFlowRowAmounts(row, this.cfState.nestedNoteTotals());
          items.push({
            id: row.id,
            noteNumber: num,
            title: row.noteName.trim() || row.label,
            parentId: null,
            source: 'cash-flow',
            sourceLabel: 'Cash Flow',
            sourceGroupId: group.id,
            sourceGroupTitle: group.title,
            description: row.noteDescription,
            currentAmount: amounts.current,
            priorAmount: amounts.prior,
            breakdownKind: 'general',
            generalRows: row.generalRows,
            ppeRows: [],
          });
        }
      }
    }

    return items;
  });

  readonly unifiedNoteTree = computed<readonly UnifiedNoteNode[]>(() =>
    buildNoteHierarchy(this.unifiedFlatNotes()),
  );

  saveNoteFromEditor(
    payload: NoteEditorPayload,
  ): { readonly id: string | null; readonly writeResult: StorageWriteResult } {
    if (payload.mode === 'create' || payload.source === 'standalone') {
      if (payload.mode === 'create') {
        const created = this.notesState.createStandaloneNote(payload);
        return { id: created.id, writeResult: created.writeResult };
      }
      const writeResult = this.notesState.updateStandaloneNote(payload);
      return { id: payload.id, writeResult };
    }

    if (!payload.id) {
      return { id: null, writeResult: { ok: false, error: 'Missing linked note identifier.' } };
    }

    if (payload.source === 'balance-sheet') {
      const { matched, writeResult } = this.bsState.updateLinkedNoteMeta(
        payload.id,
        payload.noteNumber,
        payload.title,
        payload.description,
      );
      if (matched) {
        if (writeResult.ok) {
          this.toast.show(
            'Balance Sheet note updated',
            'success',
            `Synced Note ${payload.noteNumber.trim()} (${payload.title.trim()}) back to Balance Sheet.`,
          );
        } else {
          this.toast.show(
            'Storage warning',
            'warning',
            writeResult.error ?? 'Updated Balance Sheet note in memory, but browser storage write failed.',
          );
        }
      }
      return { id: payload.id, writeResult };
    }

    if (payload.source === 'income-statement') {
      const { matched, writeResult } = this.isState.updateLinkedNoteMeta(
        payload.id,
        payload.noteNumber,
        payload.title,
        payload.description,
      );
      if (matched) {
        if (writeResult.ok) {
          this.toast.show(
            'Income Statement note updated',
            'success',
            `Synced Note ${payload.noteNumber.trim()} (${payload.title.trim()}) back to Income Statement.`,
          );
        } else {
          this.toast.show(
            'Storage warning',
            'warning',
            writeResult.error ?? 'Updated Income Statement note in memory, but browser storage write failed.',
          );
        }
      }
      return { id: payload.id, writeResult };
    }

    if (payload.source === 'cash-flow') {
      const { matched, writeResult } = this.cfState.updateLinkedNoteMeta(
        payload.id,
        payload.noteNumber,
        payload.title,
        payload.description,
      );
      if (matched) {
        if (writeResult.ok) {
          this.toast.show(
            'Cash Flow note updated',
            'success',
            `Synced Note ${payload.noteNumber.trim()} (${payload.title.trim()}) back to Cash Flow Statement.`,
          );
        } else {
          this.toast.show(
            'Storage warning',
            'warning',
            writeResult.error ?? 'Updated Cash Flow note in memory, but browser storage write failed.',
          );
        }
      }
      return { id: payload.id, writeResult };
    }

    return { id: null, writeResult: { ok: false, error: 'Unsupported note source.' } };
  }

  deleteOrUnlinkNote(node: UnifiedNoteNode): StorageWriteResult {
    if (node.source === 'standalone') {
      return this.notesState.deleteStandaloneNote(node.id);
    }
    if (node.source === 'balance-sheet' && node.sourceGroupId) {
      return this.bsState.unlinkNote(node.sourceGroupId as BalanceSheetGroupId, node.id);
    }
    if (node.source === 'income-statement' && node.sourceGroupId) {
      return this.isState.unlinkNote(node.sourceGroupId as IncomeStatementBlockId, node.id);
    }
    if (node.source === 'cash-flow' && node.sourceGroupId) {
      return this.cfState.unlinkNote(node.sourceGroupId as CashFlowGroupId, node.id);
    }
    return { ok: true };
  }
}
