import { computed, inject, Injectable, signal } from '@angular/core';
import { ShellStateService } from '../../core/state/shell-state.service';
import { StorageService } from '../../core/state/storage.service';
import { ToastService } from '../../core/state/toast.service';
import { deriveStatementPeriodLabels } from '../../core/utils/financial-rules';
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

  private readonly store = signal<Readonly<Record<string, ChangesInEquityWorkspaceData>>>({
    'biz-padma': createPadmaChangesInEquityData('biz-padma'),
  });

  private storageKeyFor(bizId: string): string {
    return this.storage.makeKey('cie', bizId, this.shell.selectedAssessmentYear());
  }

  readonly activeData = computed<ChangesInEquityWorkspaceData | null>(() => {
    const biz = this.businessState.selectedBusiness();
    if (!biz) {
      return null;
    }
    const mem = this.store()[biz.id];
    const persisted = !mem ? this.storage.read<ChangesInEquityWorkspaceData>(this.storageKeyFor(biz.id)) : null;
    const base =
      mem ??
      persisted ??
      (biz.hasSuppliedFinancialDataset
        ? createPadmaChangesInEquityData(biz.id)
        : createEmptyChangesInEquityData(biz.id));
    const periods = deriveStatementPeriodLabels(biz.financialYearEnd);
    return base.currentPeriodLabel === periods.currentPeriodLabel &&
      base.priorPeriodLabel === periods.priorPeriodLabel
      ? base
      : { ...base, ...periods };
  });

  readonly totals = computed<EquityTotalsSummary | null>(() => {
    const data = this.activeData();
    return data
      ? calculateEquityTotals(data.columns, data.rows, data.priorYearValues)
      : null;
  });

  private updateActiveWorkspace(
    updater: (current: ChangesInEquityWorkspaceData) => ChangesInEquityWorkspaceData,
  ): void {
    const biz = this.businessState.selectedBusiness();
    const current = this.activeData();
    if (!biz || !current) {
      return;
    }
    const next = updater(current);
    this.store.update((map) => ({
      ...map,
      [biz.id]: next,
    }));
    this.storage.write(this.storageKeyFor(biz.id), next);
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

  applyManageColumns(options: readonly ManageColumnOption[]): void {
    this.updateActiveWorkspace((data) => {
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

    this.toast.show(
      'Equity columns updated',
      'success',
      'Updated active Changes in Equity columns in local UI state.',
    );
  }

  applyManageRows(selectedOptions: readonly StatementManageFieldOption[]): void {
    this.updateActiveWorkspace((data) => {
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

    this.toast.show(
      'Equity rows updated',
      'success',
      'Updated Changes in Equity movement rows in local UI state.',
    );
  }

  saveDraft(): void {
    const formattedTime = new Date().toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
    });
    this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      lastSavedAt: formattedTime,
    }));
    this.toast.show(
      'Changes in Equity draft saved',
      'success',
      `Saved in local in-memory workspace at ${formattedTime}.`,
    );
  }
}
