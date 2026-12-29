import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  inject,
  Input,
  OnChanges,
  Output,
  signal,
  SimpleChanges,
} from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NoteAssignment, parseCurrencyInput } from '../../../core/utils/financial-rules';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DetailDrawerComponent } from '../../../shared/components/detail-drawer/detail-drawer.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { ValidationMessageComponent } from '../../../shared/components/validation-message/validation-message.component';
import { BdCurrencyPipe } from '../../../shared/pipes/bd-currency.pipe';
import {
  NoteEditorPayload,
  UnifiedNoteNode,
} from '../notes.models';
import { validateNoteDraft, wouldCreateNoteCycle } from '../notes.rules';

@Component({
  selector: 'er-note-editor-modal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    AppButtonComponent,
    BdCurrencyPipe,
    ConfirmDialogComponent,
    DetailDrawerComponent,
    FormFieldComponent,
    ValidationMessageComponent,
  ],
  templateUrl: './note-editor-modal.component.html',
  styleUrl: './note-editor-modal.component.scss',
})
export class NoteEditorModalComponent implements OnChanges {
  private readonly fb = inject(FormBuilder);

  @Input() open = false;
  @Input() mode: 'create' | 'edit' = 'create';
  @Input() initialTitle = '';
  @Input() editingNode: UnifiedNoteNode | null = null;
  @Input() parentCandidates: readonly Pick<UnifiedNoteNode, 'id' | 'parentId' | 'noteNumber' | 'title'>[] = [];
  @Input() allNoteAssignments: readonly NoteAssignment[] = [];
  @Input() currentPeriodLabel = '30 JUN 2026';
  @Input() priorPeriodLabel = '01 JUL 2025';

  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<NoteEditorPayload>();

  protected readonly form = this.fb.nonNullable.group({
    noteNumber: [''],
    title: [''],
    parentId: [''],
    description: [''],
    currentAmountText: ['0'],
    priorAmountText: ['0'],
  });

  protected readonly isDirty = signal<boolean>(false);
  protected readonly submitAttempted = signal<boolean>(false);
  protected readonly noteNumberError = signal<string | null>(null);
  protected readonly titleError = signal<string | null>(null);
  protected readonly parentError = signal<string | null>(null);
  protected readonly currentAmountError = signal<string | null>(null);
  protected readonly priorAmountError = signal<string | null>(null);
  protected readonly discardDialogOpen = signal<boolean>(false);

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['open'] || changes['editingNode'] || changes['initialTitle']) && this.open) {
      if (this.mode === 'edit' && this.editingNode) {
        this.form.reset({
          noteNumber: this.editingNode.noteNumber,
          title: this.editingNode.title,
          parentId: this.editingNode.parentId ?? '',
          description: this.editingNode.description,
          currentAmountText: String(this.editingNode.currentAmount),
          priorAmountText: String(this.editingNode.priorAmount),
        });
      } else {
        this.form.reset({
          noteNumber: '',
          title: this.initialTitle || '',
          parentId: '',
          description: '',
          currentAmountText: '0',
          priorAmountText: '0',
        });
      }
      this.isDirty.set(false);
      this.submitAttempted.set(false);
      this.noteNumberError.set(null);
      this.titleError.set(null);
      this.parentError.set(null);
      this.currentAmountError.set(null);
      this.priorAmountError.set(null);
      this.discardDialogOpen.set(false);
    }
  }

  get isLinkedStatementNote(): boolean {
    return this.mode === 'edit' && !!this.editingNode && this.editingNode.source !== 'standalone';
  }

  get modalTitle(): string {
    return this.mode === 'edit' ? 'Edit Note' : 'Add Note';
  }

  get modalSubtitle(): string {
    if (this.isLinkedStatementNote && this.editingNode) {
      return `Linked to ${this.editingNode.sourceLabel} · Edits sync back automatically`;
    }
    return 'Configure note number, title, hierarchy, and disclosure text';
  }

  get availableParents(): readonly Pick<UnifiedNoteNode, 'id' | 'parentId' | 'noteNumber' | 'title'>[] {
    const currentId = this.mode === 'edit' ? (this.editingNode?.id ?? null) : null;
    return this.parentCandidates.filter(
      (parent) =>
        parent.id !== currentId &&
        !wouldCreateNoteCycle(currentId, parent.id, this.parentCandidates),
    );
  }

  onInput(): void {
    this.isDirty.set(true);
    this.validateFields(false);
  }

  onAmountInput(): void {
    this.isDirty.set(true);
    this.validateAmounts();
  }

  onParentChange(): void {
    this.isDirty.set(true);
    this.validateParent();
  }

  private validateParent(): boolean {
    if (this.isLinkedStatementNote) {
      this.parentError.set(null);
      return true;
    }

    const currentId = this.mode === 'edit' ? (this.editingNode?.id ?? null) : null;
    const parentId = this.form.controls.parentId.value.trim() || null;
    const hasCycle = wouldCreateNoteCycle(
      currentId,
      parentId,
      this.parentCandidates,
    );
    this.parentError.set(
      hasCycle ? 'A note cannot be nested under one of its own sub-notes.' : null,
    );
    return !hasCycle;
  }

  private validateFields(enforceRequired: boolean): boolean {
    const currentId = this.mode === 'edit' && this.editingNode ? this.editingNode.id : '__new_note__';
    const rawNum = this.form.controls.noteNumber.value;
    const rawTitle = this.form.controls.title.value;

    const result = validateNoteDraft(rawNum, rawTitle, currentId, this.allNoteAssignments);

    if (!enforceRequired && !this.submitAttempted()) {
      // Show live duplicate errors immediately, defer empty required error until submit
      this.noteNumberError.set(rawNum.trim() ? result.noteNumberError : null);
      this.titleError.set(null);
      return !this.noteNumberError();
    }

    this.noteNumberError.set(result.noteNumberError);
    this.titleError.set(result.titleError);
    return result.isValid;
  }

  private validateAmounts(): boolean {
    if (this.isLinkedStatementNote) {
      this.currentAmountError.set(null);
      this.priorAmountError.set(null);
      return true;
    }
    const curRaw = this.form.controls.currentAmountText.value;
    const priRaw = this.form.controls.priorAmountText.value;
    const curInvalid = curRaw.trim() !== '' && parseCurrencyInput(curRaw) === null;
    const priInvalid = priRaw.trim() !== '' && parseCurrencyInput(priRaw) === null;
    const msg = 'Enter a valid numeric amount (commas and parentheses are supported).';
    this.currentAmountError.set(curInvalid ? msg : null);
    this.priorAmountError.set(priInvalid ? msg : null);
    return !curInvalid && !priInvalid;
  }

  save(): void {
    this.submitAttempted.set(true);
    const fieldsValid = this.validateFields(true);
    const parentValid = this.validateParent();
    const amountsValid = this.validateAmounts();
    if (!fieldsValid || !parentValid || !amountsValid) {
      return;
    }

    const curRaw = this.form.controls.currentAmountText.value;
    const priRaw = this.form.controls.priorAmountText.value;
    const curParsed = curRaw.trim() === '' ? 0 : (parseCurrencyInput(curRaw) ?? 0);
    const priParsed = priRaw.trim() === '' ? 0 : (parseCurrencyInput(priRaw) ?? 0);

    this.isDirty.set(false);
    this.saved.emit({
      mode: this.mode,
      id: this.mode === 'edit' ? (this.editingNode?.id ?? null) : null,
      source: this.mode === 'edit' && this.editingNode ? this.editingNode.source : 'standalone',
      noteNumber: this.form.controls.noteNumber.value.trim(),
      title: this.form.controls.title.value.trim(),
      parentId: this.isLinkedStatementNote
        ? null
        : this.form.controls.parentId.value.trim() || null,
      description: this.form.controls.description.value,
      currentAmount: this.isLinkedStatementNote
        ? (this.editingNode?.currentAmount ?? 0)
        : curParsed,
      priorAmount: this.isLinkedStatementNote
        ? (this.editingNode?.priorAmount ?? 0)
        : priParsed,
      generalRows: this.editingNode?.generalRows ?? [],
    });
  }

  requestClose(): void {
    if (this.isDirty()) {
      this.discardDialogOpen.set(true);
      return;
    }
    this.closed.emit();
  }

  confirmDiscard(): void {
    this.discardDialogOpen.set(false);
    this.isDirty.set(false);
    this.closed.emit();
  }
}
