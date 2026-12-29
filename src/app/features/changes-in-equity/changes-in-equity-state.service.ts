import { computed, inject, Injectable, signal } from '@angular/core';
import { ShellStateService } from '../../core/state/shell-state.service';
import { StorageService, StorageWriteResult } from '../../core/state/storage.service';
import { ToastService } from '../../core/state/toast.service';
import {
  makeWorkspaceSliceKey,
  resolveEffectiveIncomePeriod,
  resolveWorkspaceSlice,
} from '../../core/state/workspace-slice.rules';
import { StatementManageFieldOption } from '../audited-accounts/shared/statement-line.models';
import { BusinessStateService } from '../business/business-state.service';
import {
  createEmptyChangesInEquityData,
  createPadmaChangesInEquityData,
} from './changes-in-equity.mock-data';
import {
  ChangesInEquityWorkspaceData,
  EquityColumn,
  EquityMovementRow,
  EquityTotalsSummary,
  ManageColumnOption,
} from './changes-in-equity.models';
import { calculateEquityTotals } from './changes-in-equity.rules';

@Injectable({ providedIn: 'root' })
export class ChangesInEquityStateService {
  private readonly businessState = inject(BusinessStateService);
  private readonly shell = inject(ShellStateService);
  private readonly storage = inject(StorageService);
  private readonly toast = inject(ToastService);

  private readonly store = signal<Readonly<Record<string, ChangesInEquityWorkspaceData>>>({});
  private readonly syncRevision = signal<number>(0);

  private isValidWorkspaceShape(candidate: unknown): candidate is ChangesInEquityWorkspaceData {
    if (!candidate || typeof candidate !== 'object') {
      return false;
    }
    const obj = candidate as Partial<ChangesInEquityWorkspaceData>;
    return Array.isArray(obj.columns) && Array.isArray(obj.rows) && !!obj.priorYearValues;
  }

  private sliceKeyFor(bizId: string): string {
    return makeWorkspaceSliceKey(bizId, this.shell.selectedAssessmentYear());
  }

  private storageKeyFor(bizId: string): string {
    return this.storage.makeKey('cie', bizId, this.shell.selectedAssessmentYear());
  }

  readonly activeData = computed<ChangesInEquityWorkspaceData | null>(() => {
    this.syncRevision();
    const biz = this.businessState.selectedBusiness();
    if (!biz) {
      return null;
    }
    const ay = this.shell.selectedAssessmentYear();
    const sliceKey = makeWorkspaceSliceKey(biz.id, ay);
    const storageKey = this.storage.makeKey('cie', biz.id, ay);
    const cleared = this.shell.isWorkspaceCleared(biz.id, ay);
    const base = resolveWorkspaceSlice<ChangesInEquityWorkspaceData>({
      sliceKey,
      storageKey,
      memoryStore: this.store(),
      readStorage: (k) => this.storage.read<ChangesInEquityWorkspaceData>(k),
      isValidShape: (c): c is ChangesInEquityWorkspaceData => this.isValidWorkspaceShape(c),
      createDefault: () =>
        biz.hasSuppliedFinancialDataset && !cleared
          ? createPadmaChangesInEquityData(biz.id)
          : createEmptyChangesInEquityData(biz.id),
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

  readonly totals = computed<EquityTotalsSummary | null>(() => {
    const data = this.activeData();
    return data
      ? calculateEquityTotals(data.columns, data.rows, data.priorYearValues)
      : null;
  });

  private updateActiveWorkspace(
    updater: (current: ChangesInEquityWorkspaceData) => ChangesInEquityWorkspaceData,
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

  updateCellValue(rowId: string, colId: string, signedAmount: number): void {
    this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      rows: data.rows.map((row) =>
        row.id === rowId
          ? {
              ...row,
              values: {
                ...row.values,
                [colId]: signedAmount,
              },
            }
          : row,
      ),
    }));
  }

  toggleCellSign(rowId: string, colId: string): void {
    this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      rows: data.rows.map((row) => {
        if (row.id !== rowId) {
          return row;
        }
        const currentVal = row.values[colId] ?? 0;
        return {
          ...row,
          values: {
            ...row.values,
            [colId]: currentVal === 0 ? 0 : -currentVal,
          },
        };
      }),
    }));
  }

  updatePriorYearValue(colId: string, signedAmount: number): void {
    this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      priorYearValues: {
        ...data.priorYearValues,
        [colId]: signedAmount,
      },
    }));
  }

  togglePriorYearSign(colId: string): void {
    this.updateActiveWorkspace((data) => {
      const currentVal = data.priorYearValues[colId] ?? 0;
      return {
        ...data,
        isDraft: true,
        priorYearValues: {
          ...data.priorYearValues,
          [colId]: currentVal === 0 ? 0 : -currentVal,
        },
      };
    });
  }

  reorderRow(rowId: string, direction: -1 | 1): void {
    this.updateActiveWorkspace((data) => {
      const index = data.rows.findIndex((r) => r.id === rowId);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= data.rows.length) {
        return data;
      }
      const nextRows = [...data.rows];
      const [moved] = nextRows.splice(index, 1);
      nextRows.splice(target, 0, moved);
      return { ...data, isDraft: true, rows: nextRows };
    });
  }

  reorderColumn(colId: string, direction: -1 | 1): void {
    this.updateActiveWorkspace((data) => {
      const index = data.columns.findIndex((c) => c.id === colId);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= data.columns.length) {
        return data;
      }
      const nextCols = [...data.columns];
      const [moved] = nextCols.splice(index, 1);
      nextCols.splice(target, 0, moved);
      return { ...data, isDraft: true, columns: nextCols };
    });
  }

  applyManageColumns(options: readonly ManageColumnOption[]): StorageWriteResult {
    const writeRes = this.updateActiveWorkspace((data) => {
      const selectedOptions = options.filter((o) => o.checked);
      const existingOrder = new Map(data.columns.map((c, idx) => [c.id, idx]));

      // Keep existing columns in their current visual order, then append newly enabled columns
      const sorted = [...selectedOptions].sort((a, b) => {
        const idxA = existingOrder.has(a.id) ? existingOrder.get(a.id)! : Number.MAX_SAFE_INTEGER;
        const idxB = existingOrder.has(b.id) ? existingOrder.get(b.id)! : Number.MAX_SAFE_INTEGER;
        return idxA - idxB;
      });

      const nextColumns: EquityColumn[] = sorted.map((opt) => ({
        id: opt.id,
        label: opt.label.trim(),
        description: opt.description,
        locked: opt.locked,
      }));

      const nextRows: EquityMovementRow[] = data.rows.map((row) => {
        const nextValues: Record<string, number> = {};
        for (const col of nextColumns) {
          nextValues[col.id] = row.values[col.id] ?? 0;
        }
        return { ...row, values: nextValues };
      });

      const nextPrior: Record<string, number> = {};
      for (const col of nextColumns) {
        nextPrior[col.id] = data.priorYearValues[col.id] ?? 0;
      }

      return {
        ...data,
        isDraft: true,
        columns: nextColumns,
        rows: nextRows,
        priorYearValues: nextPrior,
      };
    });

    if (writeRes.ok) {
      this.toast.show(
        'Equity columns updated',
        'success',
        'Updated active Changes in Equity columns in local UI state.',
      );
    } else {
      this.toast.show(
        'Storage warning',
        'warning',
        writeRes.error ?? 'Updated Equity columns in memory, but browser storage write failed.',
      );
    }
    return writeRes;
  }

  applyManageRows(selectedOptions: readonly StatementManageFieldOption[]): StorageWriteResult {
    const writeRes = this.updateActiveWorkspace((data) => {
      const existingById = new Map(data.rows.map((r) => [r.id, r]));
      const nextRows: EquityMovementRow[] = [];

      for (const opt of selectedOptions) {
        if (!opt.checked) {
          continue;
        }
        const existing = existingById.get(opt.id);
        if (existing) {
          nextRows.push(existing);
        } else {
          const zeroValues: Record<string, number> = {};
          for (const col of data.columns) {
            zeroValues[col.id] = 0;
          }
          nextRows.push({
            id: opt.id.startsWith('cat-')
              ? `eq-row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
              : opt.id,
            label: opt.label.trim(),
            locked: opt.locked,
            values: zeroValues,
          });
        }
      }

      return {
        ...data,
        isDraft: true,
        rows: nextRows,
      };
    });

    if (writeRes.ok) {
      this.toast.show(
        'Equity rows updated',
        'success',
        'Updated Changes in Equity movement rows in local UI state.',
      );
    } else {
      this.toast.show(
        'Storage warning',
        'warning',
        writeRes.error ?? 'Updated Equity rows in memory, but browser storage write failed.',
      );
    }
    return writeRes;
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
        'Changes in Equity draft saved',
        'success',
        `Saved in browser storage at ${formattedTime}.`,
      );
    } else {
      this.toast.show(
        'Storage warning',
        'warning',
        writeRes.error ?? 'Could not save Changes in Equity to browser storage. Changes remain in memory.',
      );
    }
    return writeRes;
  }
}
