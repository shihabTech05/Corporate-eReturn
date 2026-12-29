import { computed, inject, Injectable, signal } from '@angular/core';
import { ShellStateService } from '../../core/state/shell-state.service';
import { StorageService, StorageWriteResult } from '../../core/state/storage.service';
import { ToastService } from '../../core/state/toast.service';
import {
  makeWorkspaceSliceKey,
  resolveEffectiveIncomePeriod,
  resolveWorkspaceSlice,
} from '../../core/state/workspace-slice.rules';
import {
  StatementAccountRow,
  StatementBreakdownSavePayload,
  StatementManageFieldOption,
} from '../audited-accounts/shared/statement-line.models';
import { BusinessStateService } from '../business/business-state.service';
import { NotesStateService } from '../notes/notes-state.service';
import { buildNestedStandaloneChildTotals, NotePeriodTotalsMap } from '../notes/notes.rules';
import {
  createEmptyIncomeStatementData,
  createPadmaIncomeStatementData,
  createServiceIncomeStatementData,
} from './income-statement.mock-data';
import {
  IncomeStatementBlock,
  IncomeStatementBlockId,
  IncomeStatementTerminology,
  IncomeStatementTotalsSummary,
  IncomeStatementWorkspaceData,
} from './income-statement.models';
import {
  calculateIncomeStatementTotals,
  isIncomeRowComputedFromChildren,
} from './income-statement.rules';

@Injectable({ providedIn: 'root' })
export class IncomeStatementStateService {
  private readonly businessState = inject(BusinessStateService);
  private readonly notesState = inject(NotesStateService);
  private readonly shell = inject(ShellStateService);
  private readonly storage = inject(StorageService);
  private readonly toast = inject(ToastService);

  private readonly store = signal<Readonly<Record<string, IncomeStatementWorkspaceData>>>({});
  private readonly syncRevision = signal<number>(0);

  readonly nestedNoteTotals = computed<NotePeriodTotalsMap>(() =>
    buildNestedStandaloneChildTotals(this.notesState.activeData()?.notes ?? []),
  );

  private isValidWorkspaceShape(candidate: unknown): candidate is IncomeStatementWorkspaceData {
    if (!candidate || typeof candidate !== 'object') {
      return false;
    }
    const obj = candidate as Partial<IncomeStatementWorkspaceData>;
    return Array.isArray(obj.blocks) && obj.blocks.length > 0 && !!obj.terminology;
  }

  private sliceKeyFor(bizId: string): string {
    return makeWorkspaceSliceKey(bizId, this.shell.selectedAssessmentYear());
  }

  private storageKeyFor(bizId: string): string {
    return this.storage.makeKey('is', bizId, this.shell.selectedAssessmentYear());
  }

  readonly activeData = computed<IncomeStatementWorkspaceData | null>(() => {
    this.syncRevision();
    const biz = this.businessState.selectedBusiness();
    if (!biz) {
      return null;
    }
    const ay = this.shell.selectedAssessmentYear();
    const sliceKey = makeWorkspaceSliceKey(biz.id, ay);
    const storageKey = this.storage.makeKey('is', biz.id, ay);
    const isServiceOnly = biz.categories.length === 1 && biz.categories[0] === 'Service';
    const cleared = this.shell.isWorkspaceCleared(biz.id, ay);
    const base = resolveWorkspaceSlice<IncomeStatementWorkspaceData>({
      sliceKey,
      storageKey,
      memoryStore: this.store(),
      readStorage: (k) => this.storage.read<IncomeStatementWorkspaceData>(k),
      isValidShape: (c): c is IncomeStatementWorkspaceData => this.isValidWorkspaceShape(c),
      createDefault: () =>
        biz.hasSuppliedFinancialDataset && !cleared
          ? createPadmaIncomeStatementData(biz.id)
          : isServiceOnly && !cleared
            ? createServiceIncomeStatementData(biz.id)
            : createEmptyIncomeStatementData(biz.id),
    });
    const period = resolveEffectiveIncomePeriod(
      ay,
      biz.financialYearEnd,
      this.shell.getAssessmentDraft(biz.id, ay),
    );
    return base.currentPeriodLabel === period.currentPeriodLabel &&
      base.priorPeriodLabel === period.priorPeriodLabel
      ? base
      : {
          ...base,
          currentPeriodLabel: period.currentPeriodLabel,
          priorPeriodLabel: period.priorPeriodLabel,
        };
  });

  readonly totals = computed<IncomeStatementTotalsSummary | null>(() => {
    const data = this.activeData();
    return data ? calculateIncomeStatementTotals(data.blocks, this.nestedNoteTotals()) : null;
  });

  readonly hasAnyNonZeroValues = computed<boolean>(() => {
    const data = this.activeData();
    if (!data) {
      return false;
    }
    return data.blocks.some((b) =>
      b.rows.some((r) => r.currentAmount !== 0 || r.priorAmount !== 0 || r.noteNumber.trim() !== ''),
    );
  });

  private updateActiveWorkspace(
    updater: (current: IncomeStatementWorkspaceData) => IncomeStatementWorkspaceData,
  ): StorageWriteResult {
    const biz = this.businessState.selectedBusiness();
    const current = this.activeData();
    if (!biz || !current) {
      return { ok: true };
    }
    const sliceKey = this.sliceKeyFor(biz.id);
    const prevStore = this.store();
    const next = updater(current);
    this.store.update((map) => ({
      ...map,
      [sliceKey]: next,
    }));
    const res = this.storage.write(this.storageKeyFor(biz.id), next);
    if (!res.ok) {
      this.store.set(prevStore);
    }
    return res;
  }

  persistCurrent(): StorageWriteResult {
    const biz = this.businessState.selectedBusiness();
    const current = this.activeData();
    if (!biz || !current) {
      return { ok: true };
    }
    return this.storage.write(this.storageKeyFor(biz.id), current);
  }

  evictWorkspace(businessId: string, assessmentYear: string): void {
    const sliceKey = makeWorkspaceSliceKey(businessId, assessmentYear);
    this.store.update((map) => {
      if (!(sliceKey in map)) {
        return map;
      }
      const next = { ...map };
      delete next[sliceKey];
      return next;
    });
    this.syncRevision.update((v) => v + 1);
  }

  clearMemoryCache(): void {
    this.store.set({});
    this.syncRevision.update((v) => v + 1);
  }

  updateTerminology(terminology: IncomeStatementTerminology): StorageWriteResult {
    const trimmedRev = terminology.revenueLabel.trim();
    const trimmedCogs = terminology.costOfSalesLabel.trim();
    const writeRes = this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      terminology: {
        revenueLabel: trimmedRev,
        costOfSalesLabel: trimmedCogs,
      },
      blocks: data.blocks.map((block) =>
        block.id !== 'revenue-cogs'
          ? block
          : {
              ...block,
              rows: block.rows.map((row) => {
                if (row.id === 'is-revenue' || row.id.startsWith('is-rev-')) {
                  return { ...row, label: trimmedRev };
                }
                if (row.id === 'is-cogs' || row.id.startsWith('is-cogs-')) {
                  return { ...row, label: trimmedCogs };
                }
                return row;
              }),
            },
      ),
    }));

    if (writeRes.ok) {
      this.toast.show(
        'Terminology updated',
        'success',
        `Updated labels to "${trimmedRev}" and "${trimmedCogs}" in local UI state.`,
      );
    } else {
      this.toast.show(
        'Storage warning',
        'warning',
        writeRes.error ?? 'Updated terminology in memory, but browser storage write failed.',
      );
    }
    return writeRes;
  }

  /**
   * Applies business-type Revenue / Cost of Sales labels to the active AY draft
   * while preserving stable row IDs, amounts, notes, and breakdowns.
   */
  applyBusinessTypeTerminology(terminology: IncomeStatementTerminology): StorageWriteResult {
    const trimmedRev = terminology.revenueLabel.trim();
    const trimmedCogs = terminology.costOfSalesLabel.trim();
    return this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      terminology: {
        revenueLabel: trimmedRev,
        costOfSalesLabel: trimmedCogs,
      },
      blocks: data.blocks.map((block) =>
        block.id !== 'revenue-cogs'
          ? block
          : {
              ...block,
              rows: block.rows.map((row) => {
                if (row.id === 'is-revenue' || row.id.startsWith('is-rev-')) {
                  return { ...row, label: trimmedRev };
                }
                if (row.id === 'is-cogs' || row.id.startsWith('is-cogs-')) {
                  return { ...row, label: trimmedCogs };
                }
                return row;
              }),
            },
      ),
    }));
  }

  updateRowAmount(
    blockId: IncomeStatementBlockId,
    rowId: string,
    period: 'current' | 'prior',
    signedAmount: number,
  ): void {
    this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      blocks: data.blocks.map((block) => {
        if (block.id !== blockId) {
          return block;
        }
        return {
          ...block,
          rows: block.rows.map((row) => {
            if (
              row.id !== rowId ||
              isIncomeRowComputedFromChildren(row) ||
              this.nestedNoteTotals().has(row.id)
            ) {
              return row;
            }
            return period === 'current'
              ? { ...row, currentAmount: signedAmount }
              : { ...row, priorAmount: signedAmount };
          }),
        };
      }),
    }));
  }

  toggleRowSign(
    blockId: IncomeStatementBlockId,
    rowId: string,
    period: 'current' | 'prior',
  ): void {
    this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      blocks: data.blocks.map((block) => {
        if (block.id !== blockId) {
          return block;
        }
        return {
          ...block,
          rows: block.rows.map((row) => {
            if (
              row.id !== rowId ||
              isIncomeRowComputedFromChildren(row) ||
              this.nestedNoteTotals().has(row.id)
            ) {
              return row;
            }
            if (period === 'current') {
              if (row.currentAmount === 0) {
                return { ...row, defaultSign: row.defaultSign === '-' ? '+' : '-' };
              }
              return { ...row, currentAmount: -row.currentAmount };
            }
            if (row.priorAmount === 0) {
              return { ...row, defaultSign: row.defaultSign === '-' ? '+' : '-' };
            }
            return { ...row, priorAmount: -row.priorAmount };
          }),
        };
      }),
    }));
  }

  reorderRow(blockId: IncomeStatementBlockId, rowId: string, direction: -1 | 1): void {
    this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      blocks: data.blocks.map((block) => {
        if (block.id !== blockId) {
          return block;
        }
        const index = block.rows.findIndex((r) => r.id === rowId);
        const target = index + direction;
        if (index < 0 || target < 0 || target >= block.rows.length) {
          return block;
        }
        const nextRows = [...block.rows];
        const [moved] = nextRows.splice(index, 1);
        nextRows.splice(target, 0, moved);
        return { ...block, rows: nextRows };
      }),
    }));
  }

  applyManageFields(
    blockId: IncomeStatementBlockId,
    selectedOptions: readonly StatementManageFieldOption[],
  ): StorageWriteResult {
    let blockTitle = '';
    const writeRes = this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      blocks: data.blocks.map((block) => {
        if (block.id !== blockId) {
          return block;
        }
        blockTitle = block.title;
        const existingById = new Map(block.rows.map((r) => [r.id, r]));
        const nextRows: StatementAccountRow[] = [];

        for (const opt of selectedOptions) {
          if (!opt.checked) {
            continue;
          }
          const existing = existingById.get(opt.id);
          if (existing) {
            nextRows.push(existing);
          } else {
            nextRows.push({
              id: opt.id.startsWith('cat-')
                ? `is-row-${blockId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
                : opt.id,
              label: opt.label.trim(),
              noteNumber: '',
              noteName: opt.label.trim(),
              noteDescription: '',
              defaultSign: opt.defaultSign,
              currentAmount: 0,
              priorAmount: 0,
              calculationEnabled: false,
              locked: opt.locked,
              generalRows: [],
            });
          }
        }
        return { ...block, rows: nextRows };
      }),
    }));

    if (blockTitle) {
      if (writeRes.ok) {
        this.toast.show(
          'Fields updated',
          'success',
          `Updated Income Statement fields for ${blockTitle} in local UI state.`,
        );
      } else {
        this.toast.show(
          'Storage warning',
          'warning',
          writeRes.error ?? `Updated fields for ${blockTitle} in memory, but browser storage write failed.`,
        );
      }
    }
    return writeRes;
  }

  saveBreakdown(payload: StatementBreakdownSavePayload): StorageWriteResult {
    let targetLabel = '';
    const writeRes = this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      blocks: data.blocks.map((block) => {
        if (block.id !== payload.groupId) {
          return block;
        }
        return {
          ...block,
          rows: block.rows.map((row) => {
            if (row.id !== payload.rowId) {
              return row;
            }
            targetLabel = row.label;
            const useComputed = payload.calculationEnabled && payload.generalRows.length > 0;
            return {
              ...row,
              noteNumber: payload.noteNumber.trim(),
              noteName: payload.noteName.trim() || row.label,
              noteDescription: payload.noteDescription,
              calculationEnabled: payload.calculationEnabled,
              generalRows: payload.generalRows.map((g) => ({ ...g })),
              currentAmount:
                useComputed && payload.computedCurrentAmount !== null
                  ? payload.computedCurrentAmount
                  : row.currentAmount,
              priorAmount:
                useComputed && payload.computedPriorAmount !== null
                  ? payload.computedPriorAmount
                  : row.priorAmount,
            };
          }),
        };
      }),
    }));

    if (targetLabel) {
      if (writeRes.ok) {
        this.toast.show(
          payload.stayOpen ? 'Note draft saved' : 'Note & breakdown saved',
          'success',
          `Updated "${targetLabel}" (Note ${payload.noteNumber.trim()}) in local browser storage.`,
        );
      } else {
        this.toast.show(
          'Storage warning',
          'warning',
          writeRes.error ?? `Updated "${targetLabel}" in memory, but browser storage write failed.`,
        );
      }
    }
    return writeRes;
  }

  unlinkNote(blockId: IncomeStatementBlockId, rowId: string): StorageWriteResult {
    let unlinkedLabel = '';
    const writeRes = this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      blocks: data.blocks.map((block) => {
        if (block.id !== blockId) {
          return block;
        }
        return {
          ...block,
          rows: block.rows.map((row) => {
            if (row.id !== rowId) {
              return row;
            }
            unlinkedLabel = row.label;
            return {
              ...row,
              noteNumber: '',
              noteDescription: '',
              calculationEnabled: false,
              generalRows: [],
            };
          }),
        };
      }),
    }));

    if (unlinkedLabel) {
      if (writeRes.ok) {
        this.toast.show(
          'Note unlinked',
          'info',
          `Removed note mapping from "${unlinkedLabel}". Its amount remains editable directly.`,
        );
      } else {
        this.toast.show(
          'Storage warning',
          'warning',
          writeRes.error ?? `Unlinked "${unlinkedLabel}" in memory, but browser storage write failed.`,
        );
      }
    }
    return writeRes;
  }

  /** Updates linked note metadata directly from the Notes tab */
  updateLinkedNoteMeta(
    rowId: string,
    noteNumber: string,
    noteName: string,
    noteDescription: string,
  ): { readonly matched: boolean; readonly writeResult: StorageWriteResult } {
    let matched = false;
    const writeResult = this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      blocks: data.blocks.map((block) => ({
        ...block,
        rows: block.rows.map((row) => {
          if (row.id !== rowId) {
            return row;
          }
          matched = true;
          return {
            ...row,
            noteNumber: noteNumber.trim(),
            noteName: noteName.trim() || row.label,
            noteDescription,
          };
        }),
      })),
    }));
    return { matched, writeResult };
  }

  saveDraft(): StorageWriteResult {
    const formattedTime = new Date().toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const writeRes = this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      lastSavedAt: formattedTime,
    }));
    if (writeRes.ok) {
      this.toast.show(
        'Income Statement draft saved',
        'success',
        `Saved in browser storage at ${formattedTime}.`,
      );
    } else {
      this.toast.show(
        'Storage warning',
        'warning',
        writeRes.error ?? 'Could not save Income Statement to browser storage. Changes remain in memory.',
      );
    }
    return writeRes;
  }

  getBlockById(blockId: IncomeStatementBlockId): IncomeStatementBlock | null {
    return this.activeData()?.blocks.find((b) => b.id === blockId) ?? null;
  }

  getRowById(
    blockId: IncomeStatementBlockId,
    rowId: string,
  ): { block: IncomeStatementBlock; row: StatementAccountRow } | null {
    const block = this.getBlockById(blockId);
    if (!block) {
      return null;
    }
    const row = block.rows.find((r) => r.id === rowId);
    return row ? { block, row } : null;
  }
}
