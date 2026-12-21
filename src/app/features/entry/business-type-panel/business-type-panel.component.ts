import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  signal,
} from '@angular/core';
import { BusinessCategory } from '../../business/business.models';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { DetailDrawerComponent } from '../../../shared/components/detail-drawer/detail-drawer.component';
import { BUSINESS_TYPE_CHOICES } from '../assessment-flow.rules';

@Component({
  selector: 'er-business-type-panel',
  standalone: true,
  imports: [CommonModule, AppButtonComponent, DetailDrawerComponent],
  template: `
    <er-detail-drawer
      [open]="open"
      title="Choose your business type"
      [subtitle]="businessName ? businessName + ' · Audited Accounts setup' : 'Audited Accounts setup'"
      size="md"
      presentation="panel"
      closeAriaLabel="Close choose your business type panel"
      (closed)="cancelled.emit()"
    >
      <p class="small text-secondary mb-3">
        Select the business type for this draft’s statement terminology. Existing row IDs and saved figures will be preserved.
      </p>

      <fieldset class="border-0 p-0 m-0">
        <legend class="visually-hidden">Business type</legend>
        <div class="d-flex flex-column gap-2" id="er-bt-choices">
          @for (choice of choices; track choice.value) {
            <label
              class="er-bt-card"
              [class.is-selected]="selectedType() === choice.value"
            >
              <input
                type="radio"
                name="er-business-type"
                class="form-check-input mt-0 flex-shrink-0"
                [value]="choice.value"
                [checked]="selectedType() === choice.value"
                (change)="selectType(choice.value)"
              />
              <span class="min-w-0">
                <span class="d-block fw-semibold small text-dark">{{ choice.label }}</span>
                <span class="d-block small text-secondary">{{ choice.description }}</span>
              </span>
            </label>
          }
        </div>
      </fieldset>

      @if (validationError(); as err) {
        <div class="invalid-feedback d-block mt-2" role="alert">{{ err }}</div>
      }

      <ng-container drawer-footer>
        <er-button
          label="Cancel"
          variant="quiet"
          size="sm"
          (clicked)="cancelled.emit()"
        />
        <er-button
          label="Start audited accounts"
          icon="bi-arrow-right"
          iconPosition="end"
          variant="primary"
          size="sm"
          (clicked)="confirm()"
        />
      </ng-container>
    </er-detail-drawer>
  `,
  styles: [
    `
      .er-bt-card {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        padding: 0.8rem 0.95rem;
        border: 1px solid var(--er-border-strong);
        border-radius: var(--er-radius-sm);
        background-color: var(--er-bg-surface);
        cursor: pointer;
        min-height: 52px;
        transition: background-color 0.14s ease, border-color 0.14s ease;

        &:hover {
          background-color: var(--er-bg-subtle);
        }

        &.is-selected {
          background-color: var(--er-primary-soft);
          border-color: var(--er-primary);
        }
      }
    `,
  ],
})
export class BusinessTypePanelComponent implements OnChanges {
  @Input() open = false;
  @Input() businessName = '';
  @Input() defaultType: BusinessCategory | null = null;

  @Output() cancelled = new EventEmitter<void>();
  @Output() confirmed = new EventEmitter<BusinessCategory>();

  protected readonly choices = BUSINESS_TYPE_CHOICES;
  protected readonly selectedType = signal<BusinessCategory | null>(null);
  protected readonly validationError = signal<string | null>(null);

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']?.currentValue === true) {
      this.validationError.set(null);
      this.selectedType.set(this.defaultType ?? null);
    }
  }

  protected selectType(type: BusinessCategory): void {
    this.selectedType.set(type);
    this.validationError.set(null);
  }

  protected confirm(): void {
    const type = this.selectedType();
    if (!type) {
      this.validationError.set('Select a business type to start audited accounts.');
      return;
    }
    this.confirmed.emit(type);
  }
}
