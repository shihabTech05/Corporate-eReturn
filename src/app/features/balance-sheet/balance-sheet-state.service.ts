import { computed, inject, Injectable, signal } from '@angular/core';
import { ShellStateService } from '../../core/state/shell-state.service';
import { StorageService, StorageWriteResult } from '../../core/state/storage.service';
import { ToastService } from '../../core/state/toast.service';
import {
  makeWorkspaceSliceKey,
  resolveEffectiveIncomePeriod,
  resolveWorkspaceSlice,
} from '../../core/state/workspace-slice.rules';
import { BusinessStateService } from '../business/business-state.service';
import { NotesStateService } from '../notes/notes-state.service';
import { buildNestedStandaloneChildTotals, NotePeriodTotalsMap } from '../notes/notes.rules';
import {
  createEmptyBalanceSheetData,
  createPadmaBalanceSheetData,
} from './balance-sheet.mock-data';
import {
  BalanceSheetAccountRow,
  BalanceSheetGroup,
  BalanceSheetGroupId,
  BalanceSheetTotalsSummary,
  BalanceSheetWorkspaceData,
  ManageFieldOption,
  NotesBreakdownSavePayload,
} from './balance-sheet.models';
import {
  calculateBalanceSheetTotals,
  isRowComputedFromChildren,
} from './balance-sheet.rules';

@Injectable({ providedIn: 'root' })
export class BalanceSheetStateService {
  private readonly businessState = inject(BusinessStateService);
  private readonly notesState = inject(NotesStateService);
  private readonly shell = inject(ShellStateService);
  private readonly storage = inject(StorageService);
  private readonly toast = inject(ToastService);

  private readonly store = signal<Readonly<Record<string, BalanceSheetWorkspaceData>>>({});
  private readonly syncRevision = signal<number>(0);

  readonly nestedNoteTotals = computed<NotePeriodTotalsMap>(() =>
    buildNestedStandaloneChildTotals(this.notesState.activeData()?.notes ?? []),
  );

  private isValidWorkspaceShape(candidate: unknown): candidate is BalanceSheetWorkspaceData {
    if (!candidate || typeof candidate !== 'object') {
      return false;
    }
    const obj = candidate as Partial<BalanceSheetWorkspaceData>;
    return Array.isArray(obj.groups) && obj.groups.length > 0;
  }

  private sliceKeyFor(bizId: string): string {
    return makeWorkspaceSliceKey(bizId, this.shell.selectedAssessmentYear());
  }

  private storageKeyFor(bizId: string): string {
    return this.storage.makeKey('bs', bizId, this.shell.selectedAssessmentYear());
  }

  readonly activeData = computed<BalanceSheetWorkspaceData | null>(() => {
    this.syncRevision();
    const biz = this.businessState.selectedBusiness();
    if (!biz) {
      return null;
    }
    const ay = this.shell.selectedAssessmentYear();
    const sliceKey = makeWorkspaceSliceKey(biz.id, ay);
    const storageKey = this.storage.makeKey('bs', biz.id, ay);
    const cleared = this.shell.isWorkspaceCleared(biz.id, ay);
    const base = resolveWorkspaceSlice<BalanceSheetWorkspaceData>({
      sliceKey,
      storageKey,
      memoryStore: this.store(),
      readStorage: (k) => this.storage.read<BalanceSheetWorkspaceData>(k),
      isValidShape: (c): c is BalanceSheetWorkspaceData => this.isValidWorkspaceShape(c),
      createDefault: () =>
        biz.hasSuppliedFinancialDataset && !cleared
          ? createPadmaBalanceSheetData(biz.id)
          : createEmptyBalanceSheetData(biz.id),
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

  readonly totals = computed<BalanceSheetTotalsSummary | null>(() => {
    const data = this.activeData();
    return data ? calculateBalanceSheetTotals(data.groups, this.nestedNoteTotals()) : null;
  });

  readonly hasAnyLineItems = computed<boolean>(() => {
    const data = this.activeData();
    if (!data) {
      return false;
    }
    return data.groups.some(
      (g) => g.rows.length > 0 || (g.usesAggregateSummary && (g.aggregateCurrent !== 0 || g.aggregatePrior !== 0)),
    );
  });

  private updateActiveWorkspace(
    updater: (current: BalanceSheetWorkspaceData) => BalanceSheetWorkspaceData,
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

  updateRowAmount(
    groupId: BalanceSheetGroupId,
    rowId: string,
    period: 'current' | 'prior',
    signedAmount: number,
  ): void {
    this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      groups: data.groups.map((group) => {
        if (group.id !== groupId) {
          return group;
        }
        return {
          ...group,
          rows: group.rows.map((row) => {
            if (
              row.id !== rowId ||
              isRowComputedFromChildren(row) ||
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
    groupId: BalanceSheetGroupId,
    rowId: string,
    period: 'current' | 'prior',
  ): void {
    this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      groups: data.groups.map((group) => {
        if (group.id !== groupId) {
          return group;
        }
        return {
          ...group,
          rows: group.rows.map((row) => {
            if (
              row.id !== rowId ||
              isRowComputedFromChildren(row) ||
              this.nestedNoteTotals().has(row.id)
            ) {
              return row;
            }
            if (period === 'current') {
              const nextVal = row.currentAmount === 0 ? 0 : -row.currentAmount;
              return { ...row, currentAmount: nextVal };
            }
            const nextVal = row.priorAmount === 0 ? 0 : -row.priorAmount;
            return { ...row, priorAmount: nextVal };
          }),
        };
      }),
    }));
  }

  updateAggregateTotal(
    groupId: BalanceSheetGroupId,
    period: 'current' | 'prior',
    signedAmount: number,
  ): void {
    this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      groups: data.groups.map((group) => {
        if (group.id !== groupId || !group.usesAggregateSummary || group.rows.length > 0) {
          return group;
        }
        return period === 'current'
          ? { ...group, aggregateCurrent: signedAmount }
          : { ...group, aggregatePrior: signedAmount };
      }),
    }));
  }

  reorderRow(groupId: BalanceSheetGroupId, rowId: string, direction: -1 | 1): void {
    this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      groups: data.groups.map((group) => {
        if (group.id !== groupId) {
          return group;
        }
        const index = group.rows.findIndex((r) => r.id === rowId);
        const target = index + direction;
        if (index < 0 || target < 0 || target >= group.rows.length) {
          return group;
        }
        const nextRows = [...group.rows];
        const [moved] = nextRows.splice(index, 1);
        nextRows.splice(target, 0, moved);
        return { ...group, rows: nextRows };
      }),
    }));
  }

  unlinkNote(groupId: BalanceSheetGroupId, rowId: string): StorageWriteResult {
    let unlinkedLabel = '';
    const writeRes = this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      groups: data.groups.map((group) => {
        if (group.id !== groupId) {
          return group;
        }
        return {
          ...group,
          rows: group.rows.map((row) => {
            if (row.id !== rowId) {
              return row;
            }
            unlinkedLabel = row.label;
            return {
              ...row,
              noteNumber: '',
              noteDescription: '',
              calculationEnabled: false,
              isPartialSourceBreakdown: false,
              generalRows: [],
              ppeRows: [],
              bankLoanRows: [],
              shareholderRows: [],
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
          `Removed note mapping from "${unlinkedLabel}". Its current amount was retained for direct editing.`,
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

  applyManageFields(
    groupId: BalanceSheetGroupId,
    selectedOptions: readonly ManageFieldOption[],
  ): StorageWriteResult {
    let groupTitle = '';
    const writeRes = this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      groups: data.groups.map((group) => {
        if (group.id !== groupId) {
          return group;
        }
        groupTitle = group.title;
        const existingById = new Map(group.rows.map((r) => [r.id, r]));
        const nextRows: BalanceSheetAccountRow[] = [];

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
                ? `row-${groupId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
                : opt.id,
              label: opt.label.trim(),
              noteNumber: '',
              noteName: opt.label.trim(),
              noteDescription: '',
              currentAmount: 0,
              priorAmount: 0,
              breakdownKind: opt.breakdownKind,
              calculationEnabled: false,
              locked: opt.locked,
              generalRows: [],
              ppeRows: [],
            });
          }
        }

        const nextUsesAggregate = nextRows.length === 0 ? group.usesAggregateSummary : false;
        return {
          ...group,
          usesAggregateSummary: nextUsesAggregate,
          rows: nextRows,
        };
      }),
    }));

    if (groupTitle) {
      if (writeRes.ok) {
        this.toast.show(
          'Fields updated',
          'success',
          `Updated account heads for ${groupTitle} in local UI state.`,
        );
      } else {
        this.toast.show(
          'Storage warning',
          'warning',
          writeRes.error ?? `Updated fields for ${groupTitle} in memory, but browser storage write failed.`,
        );
      }
    }
    return writeRes;
  }

  saveNotesBreakdown(payload: NotesBreakdownSavePayload): StorageWriteResult {
    let targetLabel = '';
    const writeRes = this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      groups: data.groups.map((group) => {
        if (group.id !== payload.groupId) {
          return group;
        }
        return {
          ...group,
          rows: group.rows.map((row) => {
            if (row.id !== payload.rowId) {
              return row;
            }
            targetLabel = row.label;
            const bankLen = payload.bankLoanRows?.length ?? 0;
            const shareLen = payload.shareholderRows?.length ?? 0;
            const useComputed =
              payload.calculationEnabled &&
              !payload.isPartialSourceBreakdown &&
              ((row.breakdownKind === 'ppe' && payload.ppeRows.length > 0) ||
                ((row.breakdownKind === 'bank' || row.breakdownKind === 'loan') && bankLen > 0) ||
                (row.breakdownKind === 'shares' && shareLen > 0) ||
                (row.breakdownKind === 'general' && payload.generalRows.length > 0));

            return {
              ...row,
              noteNumber: payload.noteNumber.trim(),
              noteName: payload.noteName.trim() || row.label,
              noteDescription: payload.noteDescription,
              calculationEnabled: payload.calculationEnabled,
              isPartialSourceBreakdown: payload.isPartialSourceBreakdown,
              generalRows: payload.generalRows.map((g) => ({ ...g })),
              ppeRows: payload.ppeRows.map((p) => ({ ...p })),
              bankLoanRows: payload.bankLoanRows?.map((b) => ({ ...b })) ?? row.bankLoanRows ?? [],
              shareCapitalAuthorized: payload.shareCapitalAuthorized
                ? { ...payload.shareCapitalAuthorized }
                : row.shareCapitalAuthorized,
              shareholderRows: payload.shareholderRows?.map((s) => ({ ...s })) ?? row.shareholderRows ?? [],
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
          `Updated "${targetLabel}" (Note ${payload.noteNumber.trim() || 'unassigned'}) in local browser storage.`,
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

  saveDraft(): StorageWriteResult {
    const now = new Date();
    const formattedTime = now.toLocaleTimeString('en-GB', {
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
        'Balance Sheet draft saved',
        'success',
        `Saved in browser storage at ${formattedTime}.`,
      );
    } else {
      this.toast.show(
        'Storage warning',
        'warning',
        writeRes.error ?? 'Could not save Balance Sheet to browser storage. Changes remain in memory.',
      );
    }
    return writeRes;
  }

  getGroupById(groupId: BalanceSheetGroupId): BalanceSheetGroup | null {
    const data = this.activeData();
    if (!data) {
      return null;
    }
    return data.groups.find((g) => g.id === groupId) ?? null;
  }

  getRowById(
    groupId: BalanceSheetGroupId,
    rowId: string,
  ): { group: BalanceSheetGroup; row: BalanceSheetAccountRow } | null {
    const group = this.getGroupById(groupId);
    if (!group) {
      return null;
    }
    const row = group.rows.find((r) => r.id === rowId);
    return row ? { group, row } : null;
  }

  /** Updates linked note metadata directly from the Notes workspace tab */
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
      groups: data.groups.map((group) => ({
        ...group,
        rows: group.rows.map((row) => {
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
}
