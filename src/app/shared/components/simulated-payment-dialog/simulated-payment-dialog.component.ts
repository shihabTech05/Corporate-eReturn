import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  SIMULATED_PAYMENT_METHODS,
  SimulatedPaymentMethod,
  SimulatedPaymentOutcome,
  SimulatedSettlementRecord,
  isSettlementComplete,
  isSettlementStale,
} from '../../../core/state/simulated-payment.rules';
import { BdCurrencyPipe } from '../../pipes/bd-currency.pipe';
import { AppButtonComponent } from '../app-button/app-button.component';
import { DetailDrawerComponent } from '../detail-drawer/detail-drawer.component';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';
import { ValidationMessageComponent } from '../validation-message/validation-message.component';

@Component({
  selector: 'er-simulated-payment-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppButtonComponent,
    BdCurrencyPipe,
    DetailDrawerComponent,
    StatusBadgeComponent,
    ValidationMessageComponent,
  ],
  template: `
    <er-detail-drawer
      [open]="open"
      [title]="title"
      [subtitle]="subtitle"
      presentation="modal"
      size="md"
      (closed)="closed.emit()"
    >
      <div class="d-flex flex-column gap-3">
        @if (note) {
          <div class="p-3 rounded-3 border bg-light d-flex align-items-start gap-2 small">
            <i class="fi fi-rr-info text-primary mt-1 flex-shrink-0" aria-hidden="true"></i>
            <div class="text-secondary">{{ note }}</div>
          </div>
        }

        <div class="p-3 rounded-3 border bg-white">
          <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
            <span class="small text-secondary">{{ entityLabel }}</span>
            <er-status-badge [label]="'AY ' + assessmentYear" variant="neutral" />
          </div>
          <div class="fw-semibold text-dark mb-2">{{ entityName }}</div>
          <div class="d-flex align-items-baseline justify-content-between gap-2 pt-2 border-top">
            <span class="small text-secondary">{{ amountLabel }}</span>
            <span class="fs-5 fw-semibold er-tabular text-dark">{{ effectiveAmountDue() | bdCurrency }}</span>
          </div>
        </div>

        @if (allowCustomAmount && !isSettledValid()) {
          <div>
            <label class="form-label small fw-medium" for="er-sim-pay-amount">
              Payment amount (BDT)
            </label>
            <input
              id="er-sim-pay-amount"
              type="number"
              min="0"
              step="any"
              class="form-control text-end er-tabular"
              [ngModel]="editableAmount()"
              (ngModelChange)="onAmountInput($event)"
            >
            <div class="form-text small">
              Leave 0 to record a zero-due completion without creating a payment transaction.
            </div>
          </div>
        }

        @if (errorMessage) {
          <er-validation-message
            mode="banner"
            variant="warning"
            [compact]="true"
            [message]="errorMessage"
          />
        }

        @if (isStale()) {
          <er-validation-message
            mode="banner"
            variant="warning"
            [compact]="true"
            message="Amount due changed since the previous payment. Re-settle the updated amount before completing submission."
          />
        }

        @if (isSettledValid() && settlement) {
          <div class="p-3 rounded-3 border border-success-subtle bg-success-subtle" role="status">
            <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
              <span class="fw-semibold text-success-emphasis">
                {{ settlement.paymentOutcome === 'no-payment-due' ? 'Zero-due recorded' : 'Payment recorded' }}
              </span>
              <er-status-badge
                [label]="settlement.submissionStatus === 'submitted' ? 'Submitted' : 'Paid · Not submitted'"
                [variant]="settlement.submissionStatus === 'submitted' ? 'success' : 'warning'"
              />
            </div>
            <div class="small text-dark d-grid gap-1">
              @if (settlement.transactionId) {
                <div class="d-flex justify-content-between gap-2">
                  <span class="text-secondary">Transaction ID</span>
                  <span class="er-tabular fw-medium">{{ settlement.transactionId }}</span>
                </div>
              }
              <div class="d-flex justify-content-between gap-2">
                <span class="text-secondary">Method</span>
                <span>{{ settlement.method }}</span>
              </div>
              <div class="d-flex justify-content-between gap-2">
                <span class="text-secondary">Settled</span>
                <span class="er-tabular fw-medium">{{ settlement.settledAmount | bdCurrency }}</span>
              </div>
              @if (settlement.submissionRef) {
                <div class="d-flex justify-content-between gap-2">
                  <span class="text-secondary">Submission ref</span>
                  <span class="er-tabular fw-medium">{{ settlement.submissionRef }}</span>
                </div>
              }
            </div>
          </div>
        } @else if (effectiveAmountDue() > 0) {
          <div>
            <div class="small fw-medium text-dark mb-2">Select payment method</div>
            <div class="d-flex flex-wrap gap-2" role="radiogroup" aria-label="Payment method">
              @for (m of methods; track m) {
                <button
                  type="button"
                  role="radio"
                  [attr.aria-checked]="selectedMethod() === m"
                  class="er-sim-pay-method-btn"
                  [class.is-active]="selectedMethod() === m"
                  (click)="selectedMethod.set(m)"
                >
                  {{ m }}
                </button>
              }
            </div>
          </div>
        } @else {
          <div class="p-3 rounded-3 border bg-light small text-secondary">
            Amount due is 0 BDT. Completing this step records a zero-due settlement with no payment transaction required.
          </div>
        }
      </div>

      <ng-container drawer-footer>
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 w-100">
          <div class="d-flex flex-wrap gap-2">
            @if (!isSettledValid() && effectiveAmountDue() > 0) {
              <er-button
                label="Payment Failed"
                variant="quiet"
                size="md"
                [disabled]="busy"
                (clicked)="triggerOutcome('failed')"
              />
              <er-button
                label="Cancel Payment"
                variant="quiet"
                size="md"
                [disabled]="busy"
                (clicked)="triggerOutcome('cancelled')"
              />
            } @else {
              <er-button
                label="Close"
                variant="secondary"
                size="md"
                (clicked)="closed.emit()"
              />
            }
          </div>

          <div class="d-flex flex-wrap gap-2">
            @if (!isSettledValid()) {
              @if (effectiveAmountDue() === 0) {
                <er-button
                  label="Record Zero-Due"
                  icon="fi-rr-check-circle"
                  variant="primary"
                  size="md"
                  [disabled]="busy"
                  (clicked)="triggerOutcome('no-payment-due')"
                />
              } @else {
                <er-button
                  label="Pay Now"
                  icon="fi-rr-shield-check"
                  variant="primary"
                  size="md"
                  [disabled]="busy"
                  (clicked)="triggerOutcome('success')"
                />
              }
            } @else if (settlement?.submissionStatus !== 'submitted' && showSubmitButton) {
              <er-button
                [label]="submitLabel"
                icon="fi-rr-check-double"
                variant="primary"
                size="md"
                [disabled]="busy"
                (clicked)="submitRequested.emit(effectiveAmountDue())"
              />
            } @else if (settlement?.submissionStatus === 'submitted') {
              <er-button
                label="Done"
                icon="fi-rr-check"
                variant="primary"
                size="md"
                (clicked)="closed.emit()"
              />
            }
          </div>
        </div>
      </ng-container>
    </er-detail-drawer>
  `,
  styles: [
    `
      .er-sim-pay-method-btn {
        min-height: 2.15rem;
        padding: 0 0.75rem;
        border-radius: var(--er-radius-sm);
        border: 1px solid var(--er-border);
        background: var(--er-bg-surface);
        color: var(--er-ink);
        font-size: var(--er-fs-sm);
        font-weight: var(--er-fw-medium);
        cursor: pointer;
        transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease;
      }

      .er-sim-pay-method-btn:hover {
        background: var(--er-primary-soft);
        border-color: var(--er-info-border);
        color: var(--er-primary);
      }

      .er-sim-pay-method-btn.is-active {
        background: var(--er-primary);
        border-color: var(--er-primary);
        color: var(--er-bg-surface);
      }

      .er-sim-pay-method-btn:focus-visible {
        outline: none;
        box-shadow: var(--er-focus-ring);
      }
    `,
  ],
})
export class SimulatedPaymentDialogComponent implements OnChanges {
  @Input() open = false;
  @Input() title = 'Tax Payment';
  @Input() subtitle = 'Payment & return submission';
  @Input() entityLabel = 'Taxpayer / Entity';
  @Input() entityName = '';
  @Input() assessmentYear = '';
  @Input() amountLabel = 'Amount due (BDT)';
  @Input() amountDue = 0;
  @Input() allowCustomAmount = false;
  @Input() note = '';
  @Input() settlement: SimulatedSettlementRecord | null = null;
  @Input() showSubmitButton = true;
  @Input() submitLabel = 'Submit Return';
  @Input() busy = false;
  @Input() errorMessage = '';

  @Output() closed = new EventEmitter<void>();
  @Output() paymentAction = new EventEmitter<{
    outcome: Exclude<SimulatedPaymentOutcome, 'none'>;
    method: SimulatedPaymentMethod;
    amountDue: number;
  }>();
  @Output() submitRequested = new EventEmitter<number>();

  protected readonly methods = SIMULATED_PAYMENT_METHODS;
  protected readonly selectedMethod = signal<SimulatedPaymentMethod>('Internet Banking');
  protected readonly editableAmount = signal<number>(0);

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['amountDue'] || changes['open']) {
      const safe = Number.isFinite(this.amountDue) && this.amountDue >= 0 ? this.amountDue : 0;
      this.editableAmount.set(safe);
    }
    if (changes['settlement'] && this.settlement?.method) {
      this.selectedMethod.set(this.settlement.method);
    }
  }

  protected onAmountInput(raw: unknown): void {
    const num = Number(raw);
    this.editableAmount.set(Number.isFinite(num) && num >= 0 ? num : 0);
  }

  protected effectiveAmountDue(): number {
    return this.allowCustomAmount ? this.editableAmount() : Math.max(0, Number.isFinite(this.amountDue) ? this.amountDue : 0);
  }

  protected isStale(): boolean {
    return isSettlementStale(this.settlement, this.effectiveAmountDue());
  }

  protected isSettledValid(): boolean {
    return isSettlementComplete(this.settlement) && !this.isStale();
  }

  protected triggerOutcome(outcome: Exclude<SimulatedPaymentOutcome, 'none'>): void {
    if (this.busy) return;
    this.paymentAction.emit({
      outcome,
      method: this.selectedMethod(),
      amountDue: this.effectiveAmountDue(),
    });
  }
}
