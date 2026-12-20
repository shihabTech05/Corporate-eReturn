import { computed, inject, Injectable, signal } from '@angular/core';
import { ToastService } from '../../core/state/toast.service';
import { deriveStatementPeriodLabels } from '../../core/utils/financial-rules';
import { BusinessStateService } from '../business/business-state.service';
import { createAciNotesData, createEmptyNotesData } from './notes.mock-data';
import { NoteEditorPayload, NotesWorkspaceData, StandaloneNoteItem } from './notes.models';

@Injectable({ providedIn: 'root' })
export class NotesStateService {
  private readonly businessState = inject(BusinessStateService);
  private readonly toast = inject(ToastService);

  private readonly store = signal<Readonly<Record<string, NotesWorkspaceData>>>({
    'biz-aci': createAciNotesData('biz-aci'),
  });

  readonly activeData = computed<NotesWorkspaceData | null>(() => {
    const biz = this.businessState.selectedBusiness();
    if (!biz) {
      return null;
    }
    const base =
      this.store()[biz.id] ??
      (biz.hasSuppliedFinancialDataset ? createAciNotesData(biz.id) : createEmptyNotesData(biz.id));
    const periods = deriveStatementPeriodLabels(biz.financialYearEnd);
    return base.currentPeriodLabel === periods.currentPeriodLabel &&
      base.priorPeriodLabel === periods.priorPeriodLabel
      ? base
      : { ...base, ...periods };
  });

  private updateActiveWorkspace(
    updater: (current: NotesWorkspaceData) => NotesWorkspaceData,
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
  }

  createStandaloneNote(payload: NoteEditorPayload): string {
    const id = `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newItem: StandaloneNoteItem = {
      id,
      noteNumber: payload.noteNumber.trim(),
      title: payload.title.trim(),
      parentId: payload.parentId,
      description: payload.description,
      currentAmount: payload.currentAmount,
      priorAmount: payload.priorAmount,
      generalRows: payload.generalRows.map((g) => ({ ...g })),
    };

    this.updateActiveWorkspace((data) => ({
      ...data,
      notes: [...data.notes, newItem],
    }));

    this.toast.show(
      'Note created',
      'success',
      `Added Note ${newItem.noteNumber} — ${newItem.title} in local UI state.`,
    );
    return id;
  }

  updateStandaloneNote(payload: NoteEditorPayload): void {
    if (!payload.id) {
      return;
    }
    this.updateActiveWorkspace((data) => ({
      ...data,
      notes: data.notes.map((n) =>
        n.id === payload.id
          ? {
              ...n,
              noteNumber: payload.noteNumber.trim(),
              title: payload.title.trim(),
              parentId: payload.parentId === n.id ? null : payload.parentId,
              description: payload.description,
              currentAmount: payload.currentAmount,
              priorAmount: payload.priorAmount,
              generalRows: payload.generalRows.map((g) => ({ ...g })),
            }
          : n,
      ),
    }));

    this.toast.show(
      'Note updated',
      'success',
      `Saved changes to Note ${payload.noteNumber.trim()} — ${payload.title.trim()} in local UI state.`,
    );
  }

  deleteStandaloneNote(noteId: string): void {
    let removedLabel = '';
    this.updateActiveWorkspace((data) => {
      // Collect target + all descendants so orphaned sub-notes are cleaned up
      const toRemove = new Set<string>([noteId]);
      let changed = true;
      while (changed) {
        changed = false;
        for (const item of data.notes) {
          if (item.parentId && toRemove.has(item.parentId) && !toRemove.has(item.id)) {
            toRemove.add(item.id);
            changed = true;
          }
        }
      }
      const target = data.notes.find((n) => n.id === noteId);
      if (target) {
        removedLabel = `${target.noteNumber} ${target.title}`;
      }
      return {
        ...data,
        notes: data.notes.filter((n) => !toRemove.has(n.id)),
      };
    });

    if (removedLabel) {
      this.toast.show(
        'Note deleted',
        'info',
        `Removed Note ${removedLabel} from local UI state.`,
      );
    }
  }
}
