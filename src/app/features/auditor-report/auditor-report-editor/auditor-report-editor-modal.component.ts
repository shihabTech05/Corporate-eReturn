import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  inject,
  signal,
} from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
} from '@angular/forms';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DetailDrawerComponent } from '../../../shared/components/detail-drawer/detail-drawer.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { ValidationMessageComponent } from '../../../shared/components/validation-message/validation-message.component';
import {
  DEFAULT_REPORT_FORMATTING,
  EMPTY_REPORT_SECTIONS,
} from '../auditor-report.mock-data';
import {
  AuditorReportFormatting,
  AuditorReportRecord,
  AuditorReportSections,
  AuditorSignatory,
  ReportBlockStyle,
  ReportFontSize,
  ReportSectionValidationErrors,
  ReportTextAlignment,
  ReportToolbarCommand,
  SIGNATORY_DESIGNATIONS,
  SignatoryDesignation,
  SignatoryRowValidationErrors,
} from '../auditor-report.models';
import {
  applyBlockStyleToSelection,
  applyToolbarCommandToText,
  formatAuditReportDate,
  hasUnsavedReportChanges,
  validateReportDetails,
  validateSignatories,
} from '../auditor-report.rules';
import { ReportContentRendererComponent } from '../report-content-renderer.component';

type SectionControlKey = keyof AuditorReportSections;

interface SignatoryFormGroup {
  id: FormControl<string>;
  designation: FormControl<SignatoryDesignation | ''>;
  tin: FormControl<string>;
  name: FormControl<string>;
}

export interface AuditorReportSavePayload {
  readonly sections: AuditorReportSections;
  readonly signatories: readonly AuditorSignatory[];
  readonly formatting: AuditorReportFormatting;
  readonly asDraft: boolean;
}

@Component({
  selector: 'er-auditor-report-editor-modal',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    AppButtonComponent,
    ConfirmDialogComponent,
    DetailDrawerComponent,
    FormFieldComponent,
    ReportContentRendererComponent,
    ValidationMessageComponent,
  ],
  templateUrl: './auditor-report-editor-modal.component.html',
  styleUrl: './auditor-report-editor-modal.component.scss',
})
export class AuditorReportEditorModalComponent implements OnChanges {
  private readonly fb = inject(FormBuilder);

  @Input() open = false;
  @Input() report: AuditorReportRecord | null = null;
  @Input() businessName = '';
  @Input() financialYearEnd = '2026-06-30';

  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<AuditorReportSavePayload>();

  protected readonly designations = SIGNATORY_DESIGNATIONS;
  protected readonly fontSizes: readonly ReportFontSize[] = [
    '12px',
    '14px',
    '16px',
    '18px',
    '24px',
  ];

  protected readonly currentStep = signal<1 | 2 | 3>(1);
  protected readonly step1Attempted = signal<boolean>(false);
  protected readonly step2Attempted = signal<boolean>(false);
  protected readonly step1Errors = signal<ReportSectionValidationErrors>({});
  protected readonly step2ListError = signal<string | null>(null);
  protected readonly step2RowErrors = signal<readonly SignatoryRowValidationErrors[]>([]);
  protected readonly discardDialogOpen = signal<boolean>(false);
  protected readonly activeSectionKey = signal<SectionControlKey>('opinionIntro');
  protected readonly formatting = signal<AuditorReportFormatting>({ ...DEFAULT_REPORT_FORMATTING });
  protected readonly blockStyle = signal<ReportBlockStyle>('normal');
  protected readonly toolbarAnnouncement = signal<string>('');

  private activeTextareaEl: HTMLTextAreaElement | null = null;
  private baselineSnapshot: Pick<
    AuditorReportRecord,
    'sections' | 'signatories' | 'formatting'
  > = {
    sections: { ...EMPTY_REPORT_SECTIONS },
    signatories: [],
    formatting: { ...DEFAULT_REPORT_FORMATTING },
  };

  protected readonly form = this.fb.group({
    sections: this.fb.group({
      opinionIntro: this.fb.nonNullable.control(''),
      opinionConclusion: this.fb.nonNullable.control(''),
      basisForOpinion: this.fb.nonNullable.control(''),
      keyAuditMatters: this.fb.nonNullable.control(''),
      otherLegalAndRegulatory: this.fb.nonNullable.control(''),
    }),
    signatories: this.fb.array<FormGroup<SignatoryFormGroup>>([]),
  });

  get signatoriesArray(): FormArray<FormGroup<SignatoryFormGroup>> {
    return this.form.controls.signatories;
  }

  get modalTitle(): string {
    return this.report?.hasReport ? 'Add Audit Report' : 'Add Audit Report';
  }

  get formattedFullViewDate(): string {
    return formatAuditReportDate(this.financialYearEnd, 'fullView');
  }

  get previewSections(): AuditorReportSections {
    return this.getCurrentSections();
  }

  get previewSignatories(): readonly AuditorSignatory[] {
    return this.getCurrentSignatories();
  }

  get step1Complete(): boolean {
    return validateReportDetails(this.getCurrentSections()).valid;
  }

  get step2Complete(): boolean {
    return validateSignatories(this.getCurrentSignatories()).valid;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']?.currentValue === true) {
      this.initializeFormFromReport();
    }
  }

  private initializeFormFromReport(): void {
    const sourceSections: AuditorReportSections = this.report?.hasReport
      ? { ...this.report.sections }
      : { ...EMPTY_REPORT_SECTIONS };
    const sourceFormatting: AuditorReportFormatting = this.report?.hasReport
      ? { ...this.report.formatting }
      : { ...DEFAULT_REPORT_FORMATTING };
    const sourceSignatories: AuditorSignatory[] =
      this.report?.hasReport && this.report.signatories.length > 0
        ? this.report.signatories.map((s) => ({ ...s }))
        : [
            {
              id: this.createSignatoryId(),
              designation: 'Chartered Accountant',
              tin: '',
              name: '',
            },
          ];

    this.form.controls.sections.setValue(sourceSections, { emitEvent: false });
    this.signatoriesArray.clear({ emitEvent: false });
    for (const sig of sourceSignatories) {
      this.signatoriesArray.push(this.createSignatoryGroup(sig), { emitEvent: false });
    }

    this.formatting.set(sourceFormatting);
    this.blockStyle.set('normal');
    this.currentStep.set(1);
    this.step1Attempted.set(false);
    this.step2Attempted.set(false);
    this.step1Errors.set({});
    this.step2ListError.set(null);
    this.step2RowErrors.set([]);
    this.discardDialogOpen.set(false);
    this.activeSectionKey.set('opinionIntro');
    this.activeTextareaEl = null;
    this.toolbarAnnouncement.set('');

    this.baselineSnapshot = {
      sections: { ...sourceSections },
      signatories: sourceSignatories.map((s) => ({ ...s })),
      formatting: { ...sourceFormatting },
    };
  }

  private createSignatoryId(): string {
    return `sig-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  }

  private createSignatoryGroup(sig?: Partial<AuditorSignatory>): FormGroup<SignatoryFormGroup> {
    return this.fb.group<SignatoryFormGroup>({
      id: this.fb.nonNullable.control(sig?.id ?? this.createSignatoryId()),
      designation: this.fb.nonNullable.control<SignatoryDesignation | ''>(
        sig?.designation ?? 'Chartered Accountant',
      ),
      tin: this.fb.nonNullable.control(sig?.tin ?? ''),
      name: this.fb.nonNullable.control(sig?.name ?? ''),
    });
  }

  protected onTextareaFocus(key: SectionControlKey, event: FocusEvent): void {
    this.activeSectionKey.set(key);
    this.activeTextareaEl = event.target instanceof HTMLTextAreaElement ? event.target : null;
  }

  protected onSectionInput(): void {
    if (this.step1Attempted()) {
      this.step1Errors.set(validateReportDetails(this.getCurrentSections()).errors);
    }
  }

  protected onSignatoryInput(): void {
    if (this.step2Attempted()) {
      const check = validateSignatories(this.getCurrentSignatories());
      this.step2ListError.set(check.listError ?? null);
      this.step2RowErrors.set(check.rowErrors);
    }
  }

  protected onBlockStyleChange(event: Event): void {
    const style = (event.target as HTMLSelectElement).value as ReportBlockStyle;
    this.blockStyle.set(style);

    const key = this.activeSectionKey();
    const control = this.form.controls.sections.controls[key];
    const currentText = control.value;
    const start = this.activeTextareaEl?.selectionStart ?? currentText.length;
    const end = this.activeTextareaEl?.selectionEnd ?? currentText.length;

    const result = applyBlockStyleToSelection(currentText, start, end, style);
    control.setValue(result.text);
    this.restoreTextareaCaret(result.caret);
    this.toolbarAnnouncement.set(`Applied ${style === 'normal' ? 'Normal' : style.toUpperCase()} block style.`);
  }

  protected onFontSizeChange(event: Event): void {
    const fontSize = (event.target as HTMLSelectElement).value as ReportFontSize;
    this.formatting.update((f) => ({ ...f, fontSize }));
    this.toolbarAnnouncement.set(`Font size set to ${fontSize}.`);
  }

  protected onTextColorChange(event: Event): void {
    const textColor = (event.target as HTMLInputElement).value;
    this.formatting.update((f) => ({ ...f, textColor }));
    this.toolbarAnnouncement.set('Updated report text color.');
  }

  protected toggleHighlight(): void {
    this.formatting.update((f) => ({
      ...f,
      highlightColor: f.highlightColor === 'transparent' ? '#fffbeb' : 'transparent',
    }));
    const active = this.formatting().highlightColor !== 'transparent';
    this.toolbarAnnouncement.set(active ? 'Highlight shading enabled.' : 'Highlight shading cleared.');
  }

  protected setAlignment(textAlign: ReportTextAlignment): void {
    this.formatting.update((f) => ({ ...f, textAlign }));
    this.toolbarAnnouncement.set(`Text alignment set to ${textAlign}.`);
  }

  protected applyToolbarCommand(command: ReportToolbarCommand): void {
    const key = this.activeSectionKey();
    const control = this.form.controls.sections.controls[key];
    const currentText = control.value;
    const start = this.activeTextareaEl?.selectionStart ?? currentText.length;
    const end = this.activeTextareaEl?.selectionEnd ?? currentText.length;

    const result = applyToolbarCommandToText(currentText, start, end, command);
    control.setValue(result.text);
    this.onSectionInput();
    this.restoreTextareaCaret(result.caret);
    this.toolbarAnnouncement.set(`Applied ${command.replace('-', ' ')} formatting.`);
  }

  private restoreTextareaCaret(caret: number): void {
    const el = this.activeTextareaEl;
    if (!el) {
      return;
    }
    window.setTimeout(() => {
      el.focus();
      el.setSelectionRange(caret, caret);
    }, 0);
  }

  protected addSignatoryRow(): void {
    this.signatoriesArray.push(
      this.createSignatoryGroup({
        designation: 'Managing Director',
        tin: '',
        name: '',
      }),
    );
    if (this.step2Attempted()) {
      this.onSignatoryInput();
    }
  }

  protected removeSignatoryRow(index: number): void {
    this.signatoriesArray.removeAt(index);
    if (this.step2Attempted()) {
      this.onSignatoryInput();
    }
  }

  protected goToStep(targetStep: 1 | 2 | 3): void {
    const current = this.currentStep();
    if (targetStep === current) {
      return;
    }
    if (targetStep < current) {
      this.currentStep.set(targetStep);
      return;
    }

    if (current === 1) {
      if (!this.validateStep1()) {
        return;
      }
      if (targetStep === 3 && !this.validateStep2()) {
        this.currentStep.set(2);
        return;
      }
      this.currentStep.set(targetStep);
      return;
    }

    if (current === 2 && targetStep === 3) {
      if (!this.validateStep2()) {
        return;
      }
      this.currentStep.set(3);
    }
  }

  protected goBack(): void {
    const step = this.currentStep();
    if (step === 2) {
      this.currentStep.set(1);
    } else if (step === 3) {
      this.currentStep.set(2);
    }
  }

  protected goNext(): void {
    const step = this.currentStep();
    if (step === 1) {
      if (this.validateStep1()) {
        this.currentStep.set(2);
      }
    } else if (step === 2) {
      if (this.validateStep2()) {
        this.currentStep.set(3);
      }
    }
  }

  protected saveDraft(): void {
    const sections = this.getCurrentSections();
    const signatories = this.getCurrentSignatories();
    this.saved.emit({
      sections,
      signatories,
      formatting: { ...this.formatting() },
      asDraft: true,
    });
  }

  protected saveFinalReport(): void {
    if (!this.validateStep1()) {
      this.currentStep.set(1);
      return;
    }
    if (!this.validateStep2()) {
      this.currentStep.set(2);
      return;
    }

    this.saved.emit({
      sections: this.getCurrentSections(),
      signatories: this.getCurrentSignatories(),
      formatting: { ...this.formatting() },
      asDraft: false,
    });
  }

  protected requestCancel(): void {
    if (this.isDirty()) {
      this.discardDialogOpen.set(true);
      return;
    }
    this.closed.emit();
  }

  protected confirmDiscard(): void {
    this.discardDialogOpen.set(false);
    this.closed.emit();
  }

  protected keepEditing(): void {
    this.discardDialogOpen.set(false);
  }

  protected getRowError(index: number): SignatoryRowValidationErrors {
    return this.step2RowErrors()[index] ?? {};
  }

  private validateStep1(): boolean {
    this.step1Attempted.set(true);
    const result = validateReportDetails(this.getCurrentSections());
    this.step1Errors.set(result.errors);
    return result.valid;
  }

  private validateStep2(): boolean {
    this.step2Attempted.set(true);
    const result = validateSignatories(this.getCurrentSignatories());
    this.step2ListError.set(result.listError ?? null);
    this.step2RowErrors.set(result.rowErrors);
    return result.valid;
  }

  private isDirty(): boolean {
    return hasUnsavedReportChanges(this.baselineSnapshot, {
      sections: this.getCurrentSections(),
      signatories: this.getCurrentSignatories(),
      formatting: this.formatting(),
    });
  }

  private getCurrentSections(): AuditorReportSections {
    const raw = this.form.controls.sections.getRawValue();
    return {
      opinionIntro: raw.opinionIntro,
      opinionConclusion: raw.opinionConclusion,
      basisForOpinion: raw.basisForOpinion,
      keyAuditMatters: raw.keyAuditMatters,
      otherLegalAndRegulatory: raw.otherLegalAndRegulatory,
    };
  }

  private getCurrentSignatories(): AuditorSignatory[] {
    return this.signatoriesArray.controls.map((group) => {
      const raw = group.getRawValue();
      return {
        id: raw.id,
        designation: raw.designation,
        tin: raw.tin,
        name: raw.name,
      };
    });
  }
}
