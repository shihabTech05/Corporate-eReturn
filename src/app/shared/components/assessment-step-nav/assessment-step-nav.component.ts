import { Component, EventEmitter, Input, Output } from '@angular/core';

export interface AssessmentStepNavItem {
  readonly step: number;
  readonly label: string;
  readonly marker?: string;
  readonly ariaLabel?: string;
}

@Component({
  selector: 'er-assessment-step-nav',
  standalone: true,
  template: `
    <nav class="assessment-step-nav" [attr.aria-label]="ariaLabel">
      @if (variant === 'pills') {
        <div class="pill-track">
          @for (item of items; track item.step) {
            <button
              type="button"
              class="step-pill"
              [class.is-active]="activeStep === item.step"
              [attr.aria-current]="activeStep === item.step ? 'step' : null"
              (click)="stepSelected.emit(item.step)"
            >
              {{ item.step }}. {{ item.label }}
            </button>
          }
        </div>
      } @else {
        <div class="dot-track">
          @for (item of items; track item.step) {
            <button
              type="button"
              class="step-dot"
              [class.is-active]="activeStep === item.step"
              [class.is-done]="activeStep > item.step"
              [attr.aria-label]="item.ariaLabel ?? (item.label || 'Step ' + item.step)"
              [attr.aria-current]="activeStep === item.step ? 'step' : null"
              (click)="stepSelected.emit(item.step)"
            >
              {{ item.marker ?? item.step }}
            </button>
          }
        </div>
      }
    </nav>
  `,
  styles: [`
    :host {
      display: block;
      min-width: 0;
    }

    .assessment-step-nav {
      min-width: 0;
    }

    .pill-track {
      display: flex;
      align-items: center;
      gap: 0.25rem;
      padding: 0.25rem;
      border: 1px solid var(--er-border);
      border-radius: var(--er-radius-sm, 0.75rem);
      background: var(--er-bg-subtle, #f7f8fa);
    }

    .step-pill {
      appearance: none;
      flex: 1 1 0;
      min-width: max-content;
      min-height: 36px;
      padding: 0.35rem 0.65rem;
      border: 0;
      border-radius: var(--er-radius-xs, 0.5rem);
      background: transparent;
      color: var(--er-ink-muted, #606e80);
      font-size: var(--er-fs-sm, 0.875rem);
      font-weight: 500;
      white-space: nowrap;
      cursor: pointer;
      transition: background-color 0.14s ease, color 0.14s ease, box-shadow 0.14s ease;

      &:hover {
        color: var(--er-primary-dark, #0f487d);
      }

      &.is-active {
        background: var(--er-bg-surface, #fff);
        color: var(--er-primary, #145da0);
        font-weight: 600;
        box-shadow: var(--er-shadow-xs, 0 1px 2px rgb(15 23 42 / 10%));
      }

      &:focus-visible {
        outline: 2px solid var(--er-primary, #145da0);
        outline-offset: 2px;
        position: relative;
        z-index: 1;
      }
    }

    .dot-track {
      display: flex;
      align-items: center;
      gap: 0.25rem;
    }

    .step-dot {
      appearance: none;
      width: 30px;
      height: 30px;
      flex: 0 0 30px;
      border-radius: 50%;
      border: 1.5px solid var(--er-border-strong, #cdd4de);
      background: var(--er-bg-surface, #fff);
      color: var(--er-ink-muted, #606e80);
      font-size: var(--er-fs-sm, 0.875rem);
      font-weight: 600;
      cursor: pointer;
      transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease;

      &.is-active {
        border-color: var(--er-primary, #145da0);
        background: var(--er-primary, #145da0);
        color: var(--er-ink-inverse, #fff);
      }

      &.is-done {
        border-color: var(--er-success-border, #bbf7d0);
        background: var(--er-success-bg, #ecfdf3);
        color: var(--er-success, #166534);
      }

      &:focus-visible {
        outline: 2px solid var(--er-primary, #145da0);
        outline-offset: 2px;
      }
    }

    @media (max-width: 575.98px) {
      .pill-track {
        overflow-x: auto;
      }

      .step-pill {
        flex: 0 0 auto;
      }
    }
  `],
})
export class AssessmentStepNavComponent {
  @Input({ required: true }) items: readonly AssessmentStepNavItem[] = [];
  @Input() activeStep = 1;
  @Input() ariaLabel = 'Assessment steps';
  @Input() variant: 'pills' | 'dots' = 'pills';
  @Output() readonly stepSelected = new EventEmitter<number>();
}
