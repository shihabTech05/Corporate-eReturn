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
import { createEmptyNotesData, createPadmaNotesData } from './notes.mock-data';
import { NoteEditorPayload, NotesWorkspaceData, StandaloneNoteItem } from './notes.models';

@Injectable({ providedIn: 'root' })
export class NotesStateService {
  private readonly businessState = inject(BusinessStateService);
  private readonly shell = inject(ShellStateService);
  private readonly storage = inject(StorageService);
  private readonly toast = inject(ToastService);

  private readonly store = signal<Readonly<Record<string, NotesWorkspaceData>>>({});
  private readonly syncRevision = signal<number>(0);

  private isValidWorkspaceShape(candidate: unknown): candidate is NotesWorkspaceData {
    if (!candidate || typeof candidate !== 'object') {
      return false;
    }
    const obj = candidate as Partial<NotesWorkspaceData>;
    return Array.isArray(obj.notes);
  }

  private sliceKeyFor(bizId: string): string {
    return makeWorkspaceSliceKey(bizId, this.shell.selectedAssessmentYear());
  }

  private storageKeyFor(bizId: string): string {
    return this.storage.makeKey('notes', bizId, this.shell.selectedAssessmentYear());
  }

  readonly activeData = computed<NotesWorkspaceData | null>(() => {
    this.syncRevision();
    const biz = this.businessState.selectedBusiness();
    if (!biz) {
      return null;
    }
    const ay = this.shell.selectedAssessmentYear();
    const sliceKey = makeWorkspaceSliceKey(biz.id, ay);
    const storageKey = this.storage.makeKey('notes', biz.id, ay);
    const cleared = this.shell.isWorkspaceCleared(biz.id, ay);
    const base = resolveWorkspaceSlice<NotesWorkspaceData>({
      sliceKey,
      storageKey,
      memoryStore: this.store(),
      readStorage: (k) => this.storage.read<NotesWorkspaceData>(k),
      isValidShape: (c): c is NotesWorkspaceData => this.isValidWorkspaceShape(c),
      createDefault: () =>
        biz.hasSuppliedFinancialDataset && !cleared
          ? createPadmaNotesData(biz.id)
          : createEmptyNotesData(biz.id),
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

  private updateActiveWorkspace(
    updater: (current: NotesWorkspaceData) => NotesWorkspaceData,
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

  createStandaloneNote(payload: NoteEditorPayload): { readonly id: string; readonly writeResult: StorageWriteResult } {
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

    const writeRes = this.updateActiveWorkspace((data) => ({
      ...data,
      notes: [...data.notes, newItem],
    }));

    if (writeRes.ok) {
      this.toast.show(
        'Note created',
        'success',
        `Added Note ${newItem.noteNumber} — ${newItem.title} in browser storage.`,
      );
    } else {
      this.toast.show(
        'Storage warning',
        'warning',
        writeRes.error ?? `Added Note ${newItem.noteNumber} in memory, but browser storage write failed.`,
      );
    }
    return { id, writeResult: writeRes };
  }

  updateStandaloneNote(payload: NoteEditorPayload): StorageWriteResult {
    if (!payload.id) {
      return { ok: false, error: 'Note ID is required.' };
    }
    const writeRes = this.updateActiveWorkspace((data) => ({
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

    if (writeRes.ok) {
      this.toast.show(
        'Note updated',
        'success',
        `Saved changes to Note ${payload.noteNumber.trim()} — ${payload.title.trim()} in browser storage.`,
      );
    } else {
      this.toast.show(
        'Storage warning',
        'warning',
        writeRes.error ?? 'Note updated in memory, but browser storage write failed.',
      );
    }
    return writeRes;
  }

  deleteStandaloneNote(noteId: string): StorageWriteResult {
    let removedLabel = '';
    const writeRes = this.updateActiveWorkspace((data) => {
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
      if (writeRes.ok) {
        this.toast.show(
          'Note deleted',
          'info',
          `Removed Note ${removedLabel} from local UI state.`,
        );
      } else {
        this.toast.show(
          'Storage warning',
          'warning',
          writeRes.error ?? `Removed Note ${removedLabel} in memory, but browser storage write failed.`,
        );
      }
    }
    return writeRes;
  }
}
