import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { AssessmentDraft } from '../../../core/state/shell-state.service';
import {
  formatReadableDate,
  getPeriodPresetLabel,
} from '../../../features/entry/assessment-flow.rules';
import { AppButtonComponent } from '../app-button/app-button.component';

@Component({
  selector: 'er-tax-assessment-review',
  standalone: true,
  imports: [CommonModule, AppButtonComponent],
  templateUrl: './tax-assessment-review.component.html',
  styleUrl: './tax-assessment-review.component.scss',
})
export class TaxAssessmentReviewComponent {
  @Input({ required: true }) draft!: AssessmentDraft;
  @Input() businessName = '';
  @Input() showTopControls = true;
  @Input() showFooterActions = true;
  @Input() continueLabel = 'Save & continue to auditor’s report';

  @Output() editStepRequested = new EventEmitter<1 | 2 | 3>();
  @Output() saveDraftClicked = new EventEmitter<void>();
  @Output() closed = new EventEmitter<void>();
  @Output() previousClicked = new EventEmitter<void>();
  @Output() continueClicked = new EventEmitter<void>();

  protected formatDate(iso: string | null | undefined): string {
    return formatReadableDate(iso);
  }

  protected presetLabel(preset: 'july-june' | 'jan-dec' | 'custom' | ''): string {
    return getPeriodPresetLabel(preset);
  }
}
