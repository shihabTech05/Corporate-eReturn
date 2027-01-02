import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ViewChild,
  computed,
  inject,
} from '@angular/core';
import { PanelStateService } from '../../../core/state/panel-state.service';
import { handleFocusTrapKeydown } from '../../utils/focus-trap';
import { AppButtonComponent } from '../app-button/app-button.component';
import {
  ProgressModalBackdropMode,
  ProgressModalSize,
  resolveBackdropClass,
  resolveModalSizeClass,
  resolveProgressPercent,
} from './progress-modal.rules';

@Component({
  selector: 'er-progress-modal',
  standalone: true,
  imports: [CommonModule, AppButtonComponent],
  templateUrl: './progress-modal.component.html',
  styleUrl: './progress-modal.component.scss',
})
export class ProgressModalComponent implements OnChanges, OnDestroy {
  private readonly panelState = inject(PanelStateService);

  @Input() open = false;
  @Input({ required: true }) title = '';
  @Input() subtitle = '';
  @Input() instruction = '';
  @Input() progressPercent: number | null = null;
  @Input() currentStep: number | null = null;
  @Input() totalSteps: number | null = null;
  @Input() showProgressBar = true;
  @Input() progressAriaLabel = '';
  @Input() size: ProgressModalSize = 'lg';
  @Input() backdropMode: ProgressModalBackdropMode = 'scrim';

  @Input() showBack = true;
  @Input() backDisabled = false;
  @Input() backAriaLabel = 'Go back';
  @Input() closeAriaLabel = 'Close modal';
  @Input() closeOnEscape = true;
  @Input() closeOnBackdrop = true;

  @Input() useCustomFooter = false;
  @Input() statusText = '';
  @Input() statusDirty = false;
  @Input() showSaveDraft = true;
  @Input() saveDraftLabel = 'Save draft';
  @Input() disableSaveDraft = false;
  @Input() showCancel = true;
  @Input() cancelLabel = 'Cancel';
  @Input() showPrimary = true;
  @Input() primaryLabel = 'Next';
  @Input() primaryIcon = 'fi-rr-arrow-right';
  @Input() primaryIconPosition: 'start' | 'end' = 'end';
  @Input() disablePrimary = false;

  @Output() backClicked = new EventEmitter<void>();
  @Output() closed = new EventEmitter<void>();
  @Output() saveDraftClicked = new EventEmitter<void>();
  @Output() cancelClicked = new EventEmitter<void>();
  @Output() primaryClicked = new EventEmitter<void>();

  @ViewChild('dialogSurface') private dialogSurface?: ElementRef<HTMLElement>;
  @ViewChild('dialogBody') private dialogBody?: ElementRef<HTMLElement>;

  private readonly overlayId = `er-pm-${Math.random().toString(36).slice(2, 9)}`;
  readonly titleId = `er-pm-title-${Math.random().toString(36).slice(2, 8)}`;
  readonly instructionId = `er-pm-inst-${Math.random().toString(36).slice(2, 8)}`;
  private previouslyFocused: HTMLElement | null = null;
  private isRegistered = false;

  protected readonly isMobile = computed(() => this.panelState.mode() === 'mobile');
  protected readonly coveredByConfirm = computed(
    () => this.panelState.hasConfirmOpen() && !this.panelState.isTop(this.overlayId),
  );

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['currentStep'] && !changes['currentStep'].firstChange) {
      window.setTimeout(() => {
        if (this.dialogBody?.nativeElement) {
          this.dialogBody.nativeElement.scrollTop = 0;
        }
      }, 0);
    }
    if (changes['open']) {
      if (this.open) {
        if (!this.isRegistered) {
          this.panelState.register(this.overlayId, 'modal');
          this.isRegistered = true;
        }
        this.previouslyFocused =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
        window.setTimeout(() => {
          this.panelState.requestMeasure();
          this.dialogSurface?.nativeElement.focus();
        }, 0);
      } else {
        if (this.isRegistered) {
          this.panelState.unregister(this.overlayId);
          this.isRegistered = false;
        }
        if (!changes['open'].firstChange && this.previouslyFocused) {
          const toRestore = this.previouslyFocused;
          this.previouslyFocused = null;
          window.setTimeout(() => toRestore.focus(), 0);
        }
      }
    }
  }

  ngOnDestroy(): void {
    if (this.isRegistered) {
      this.panelState.unregister(this.overlayId);
      this.isRegistered = false;
    }
  }

  @HostListener('document:keydown', ['$event'])
  onDocumentKeydown(event: KeyboardEvent): void {
    if (!this.open || !this.panelState.isTop(this.overlayId)) {
      return;
    }
    if (event.key === 'Escape' && this.closeOnEscape) {
      event.stopPropagation();
      this.requestClose();
      return;
    }
    if (event.key === 'Tab') {
      handleFocusTrapKeydown(event, this.dialogSurface?.nativeElement);
    }
  }

  protected resolvedProgress(): number {
    return resolveProgressPercent({
      progressPercent: this.progressPercent,
      currentStep: this.currentStep,
      totalSteps: this.totalSteps,
    });
  }

  protected sizeClass(): string {
    return resolveModalSizeClass(this.size);
  }

  protected backdropClass(): string {
    return resolveBackdropClass(this.backdropMode);
  }

  protected onBackdropClick(): void {
    if (this.closeOnBackdrop && this.panelState.isTop(this.overlayId)) {
      this.requestClose();
    }
  }

  protected onViewportClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.onBackdropClick();
    }
  }

  protected onBackClick(): void {
    if (!this.backDisabled) {
      this.backClicked.emit();
    }
  }

  protected requestClose(): void {
    this.closed.emit();
  }
}
