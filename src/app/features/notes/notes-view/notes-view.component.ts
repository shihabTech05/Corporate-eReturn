import { CommonModule } from '@angular/common';
import { Component, computed, EventEmitter, inject, Output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ValidationMessageComponent } from '../../../shared/components/validation-message/validation-message.component';
import { BdCurrencyPipe } from '../../../shared/pipes/bd-currency.pipe';
import { AuditedAccountsNoteRegistryService } from '../../audited-accounts/audited-accounts-note-registry.service';
import {
  calculateBankLoanTotals,
  calculateGeneralBreakdownTotals,
  calculatePpeScheduleTotals,
  calculateShareCapitalTotals,
  computePpeRow,
} from '../../balance-sheet/balance-sheet.rules';
import { BusinessStateService } from '../../business/business-state.service';
import { ManageNotesModalComponent } from '../manage-notes-modal/manage-notes-modal.component';
import { NoteEditorModalComponent } from '../note-editor-modal/note-editor-modal.component';
import { NotesStateService } from '../notes-state.service';
import { NoteEditorPayload, NoteSourceKind, UnifiedNoteNode } from '../notes.models';
import {
  calculateChildSummaryTotals,
  filterNoteTree,
  findNoteInTree,
  getEffectiveNoteAmounts,
} from '../notes.rules';

@Component({
  selector: 'er-notes-view',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppButtonComponent,
    BdCurrencyPipe,
    ConfirmDialogComponent,
    EmptyStateComponent,
    ManageNotesModalComponent,
    NoteEditorModalComponent,
    StatusBadgeComponent,
    ValidationMessageComponent,
  ],
  templateUrl: './notes-view.component.html',
  styleUrl: './notes-view.component.scss',
})
export class NotesViewComponent {
  protected readonly businessState = inject(BusinessStateService);
  protected readonly notesState = inject(NotesStateService);
  protected readonly noteRegistry = inject(AuditedAccountsNoteRegistryService);

  @Output() manageBusinessRequested = new EventEmitter<void>();
  @Output() navigateToTabRequested = new EventEmitter<string>();

  protected readonly searchQuery = signal<string>('');
  protected readonly selectedNoteId = signal<string | null>('note-1');
  protected readonly mobilePane = signal<'list' | 'detail'>('list');
  protected readonly expandedIds = signal<ReadonlySet<string>>(
    new Set<string>(['note-1', 'note-1-3']),
  );

  protected readonly manageNotesOpen = signal<boolean>(false);
  protected readonly editorOpen = signal<boolean>(false);
  protected readonly editorMode = signal<'create' | 'edit'>('create');
  protected readonly editorInitialTitle = signal<string>('');
  protected readonly deleteConfirmOpen = signal<boolean>(false);

  protected readonly filteredTree = computed<readonly UnifiedNoteNode[]>(() =>
    filterNoteTree(this.noteRegistry.unifiedNoteTree(), this.searchQuery()),
  );

  protected readonly selectedNote = computed<UnifiedNoteNode | null>(() => {
    const tree = this.noteRegistry.unifiedNoteTree();
    const byId = findNoteInTree(tree, this.selectedNoteId());
    if (byId) {
      return byId;
    }
    return tree.length > 0 ? tree[0] : null;
  });

  protected readonly selectedChildTotals = computed(() => {
    const note = this.selectedNote();
    return note ? calculateChildSummaryTotals(note) : { current: 0, prior: 0 };
  });

  protected readonly selectedGeneralTotals = computed(() => {
    const note = this.selectedNote();
    return note ? calculateGeneralBreakdownTotals(note.generalRows) : { current: 0, prior: 0 };
  });

  protected readonly selectedPpeTotals = computed(() => {
    const note = this.selectedNote();
    return note ? calculatePpeScheduleTotals(note.ppeRows) : null;
  });

  protected readonly selectedBankLoanTotals = computed(() => {
    const note = this.selectedNote();
    return note ? calculateBankLoanTotals(note.bankLoanRows ?? []) : { current: 0, prior: 0 };
  });

  protected readonly selectedShareCapitalTotals = computed(() => {
    const note = this.selectedNote();
    return note ? calculateShareCapitalTotals(note.shareholderRows ?? []) : null;
  });

  get currentPeriodLabel(): string {
    return this.notesState.activeData()?.currentPeriodLabel ?? '30 JUN 2026';
  }

  get priorPeriodLabel(): string {
    return this.notesState.activeData()?.priorPeriodLabel ?? '01 JUL 2025';
  }

  isExpanded(nodeId: string): boolean {
    if (this.searchQuery().trim().length > 0) {
      return true;
    }
    return this.expandedIds().has(nodeId);
  }

  toggleExpand(nodeId: string, event: Event): void {
    event.stopPropagation();
    this.expandedIds.update((set) => {
      const next = new Set(set);
      if (next.has(nodeId)) {
        next.delete(nodeId);
      } else {
        next.add(nodeId);
      }
      return next;
    });
  }

  selectNote(node: UnifiedNoteNode): void {
    this.selectedNoteId.set(node.id);
    this.mobilePane.set('detail');
    if (typeof window !== 'undefined' && window.innerWidth <= 760) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (node.children.length > 0 && !this.expandedIds().has(node.id)) {
      this.expandedIds.update((set) => {
        const next = new Set(set);
        next.add(node.id);
        return next;
      });
    }
  }

  backToNotesList(): void {
    this.mobilePane.set('list');
    if (typeof window !== 'undefined' && window.innerWidth <= 760) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  openAddNoteFlow(): void {
    this.manageNotesOpen.set(true);
  }

  onProceedFromManageNotes(templateTitle: string): void {
    this.manageNotesOpen.set(false);
    this.editorMode.set('create');
    this.editorInitialTitle.set(templateTitle);
    this.editorOpen.set(true);
  }

  openEditNote(): void {
    if (!this.selectedNote()) {
      return;
    }
    this.editorMode.set('edit');
    this.editorInitialTitle.set('');
    this.editorOpen.set(true);
  }

  onNoteSaved(payload: NoteEditorPayload): void {
    const { id: savedId, writeResult } = this.noteRegistry.saveNoteFromEditor(payload);
    if (savedId) {
      this.selectedNoteId.set(savedId);
      this.mobilePane.set('detail');
      if (payload.parentId) {
        this.expandedIds.update((set) => {
          const next = new Set(set);
          next.add(payload.parentId!);
          return next;
        });
      }
    }
    if (writeResult.ok) {
      this.editorOpen.set(false);
    }
  }

  confirmDeleteSelected(): void {
    const note = this.selectedNote();
    if (!note) {
      return;
    }
    const writeResult = this.noteRegistry.deleteOrUnlinkNote(note);
    if (writeResult.ok) {
      this.deleteConfirmOpen.set(false);
      this.selectedNoteId.set(null);
    }
  }

  openSourceStatement(source: NoteSourceKind): void {
    if (source === 'balance-sheet') {
      this.navigateToTabRequested.emit('balance-sheet');
    } else if (source === 'income-statement') {
      this.navigateToTabRequested.emit('income-statement');
    } else if (source === 'cash-flow') {
      this.navigateToTabRequested.emit('cashflow');
    }
  }

  getNoteAmount(node: UnifiedNoteNode, period: 'current' | 'prior'): number {
    return getEffectiveNoteAmounts(node)[period];
  }

  getPpeClosingWdv(rowIndex: number): number {
    const note = this.selectedNote();
    if (!note || !note.ppeRows[rowIndex]) {
      return 0;
    }
    return computePpeRow(note.ppeRows[rowIndex]).closingWdv;
  }

  getSourceBadgeVariant(source: NoteSourceKind): 'info' | 'success' | 'warning' | 'neutral' {
    switch (source) {
      case 'balance-sheet':
        return 'info';
      case 'income-statement':
        return 'success';
      case 'cash-flow':
        return 'warning';
      default:
        return 'neutral';
    }
  }
}
