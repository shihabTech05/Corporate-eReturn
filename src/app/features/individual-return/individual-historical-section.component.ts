import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { AccountSessionService } from '../../core/state/account-session.service';
import { RecentWorkService } from '../../core/state/recent-work.service';
import { ToastService } from '../../core/state/toast.service';
import { AppButtonComponent } from '../../shared/components/app-button/app-button.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import {
  HistoricalFixtureEnvelope,
  HistoricalReturnSnapshot,
  buildHistoricalSimulatedDocuments,
  confirmAutofillPreviousNetWealthFor2026,
  getDesignatedIndividualDemoAccount,
  getHistoricalLedgerGroupSummary,
  getHistoricalRefundLinkage,
  getHistoricalSnapshotsOrdered,
  getNewAssessmentYearFixtureConfig,
  isDesignatedIndividualDemoAccount,
  seedIndividualHistoricalFixtureForDemo,
  triggerHistoricalDocumentDownload,
} from './individual-historical-fixture.rules';

@Component({
  selector: 'er-individual-historical-section',
  standalone: true,
  imports: [
    CommonModule,
    AppButtonComponent,
    ConfirmDialogComponent,
    StatusBadgeComponent,
  ],
  template: `
    @if (isEligibleDemo()) {
      <section
        class="er-card overflow-hidden mt-3"
        aria-labelledby="er-hist-returns-heading"
        data-er-historical-demo-section
      >
        <div class="er-section-bar d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div class="d-flex flex-wrap align-items-center gap-2">
            <h2 id="er-hist-returns-heading" class="h6 fw-semibold mb-0">
              Return history
            </h2>
            <er-status-badge label="Sample" variant="warning" />
          </div>
          <div class="d-flex align-items-center gap-2">
            <label for="er-hist-ay-filter" class="small text-secondary mb-0">AY</label>
            <select
              id="er-hist-ay-filter"
              class="form-select form-select-sm"
              style="width: auto; min-width: 132px;"
              [value]="yearFilter()"
              (change)="onYearFilterChange($event)"
              aria-label="Filter return history by assessment year"
              data-er-hist-ay-filter
            >
              <option value="all">All years</option>
              @for (snap of snapshots(); track snap.assessmentYear) {
                <option [value]="snap.assessmentYear">{{ snap.assessmentYear }}</option>
              }
            </select>
          </div>
        </div>

        <div class="p-3 p-md-4">
          @if (storageError(); as err) {
            <div class="alert alert-warning small mb-3" role="alert">{{ err }}</div>
          }

          <div class="er-hist-provenance small mb-3" data-er-hist-provenance>
            Sample returns — not official filings or payments.
          </div>

          <!-- AY 2026-2027 Explicit User-Confirmed Autofill -->
          <div class="er-hist-autofill mb-3" data-er-hist-new-year-panel>
            <div class="d-flex flex-column flex-lg-row align-items-start align-items-lg-center justify-content-between gap-3">
              <div class="min-w-0">
                <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                  <span class="fw-semibold text-dark">AY 2026-2027</span>
                  @if (currentYearStatusBadge(); as badge) {
                    <er-status-badge [label]="badge.label" [variant]="badge.variant" data-er-hist-current-year-badge />
                  }
                  @if (autofillConfirmation()) {
                    <er-status-badge label="Net wealth applied" variant="success" />
                  }
                </div>
                <div class="small text-secondary">
                  Income and tax credits are not carried forward.
                  @if (autofillConfirmation(); as conf) {
                    <span class="d-block mt-1 text-success fw-medium" data-er-hist-autofill-confirmed>
                      Previous net wealth {{ formatBdt(conf.previousNetWealth) }} applied from {{ conf.sourceReturnId }}.
                    </span>
                  } @else {
                    <span class="d-block mt-1">
                      Closing net wealth {{ formatBdt(newYearCfg.previousNetWealthAvailableForExplicitAutofill) }} from {{ newYearCfg.previousNetWealthAutofillSource }} requires your confirmation.
                    </span>
                  }
                </div>
              </div>
              <div class="flex-shrink-0">
                <er-button
                  [label]="autofillConfirmation() ? 'Update previous net wealth' : 'Use previous net wealth'"
                  icon="bi-shield-check"
                  [variant]="autofillConfirmation() ? 'secondary' : 'primary'"
                  size="md"
                  data-er-hist-autofill-btn
                  (clicked)="confirmDialogOpen.set(true)"
                />
              </div>
            </div>
          </div>

          <!-- Compact Return History Table -->
          <div class="table-responsive mb-3">
            <table class="table table-sm table-hover align-middle mb-0 small er-hist-table">
              <thead class="table-light">
                <tr>
                  <th>AY</th>
                  <th>Return ID</th>
                  <th>Date</th>
                  <th class="text-end">Gross Income</th>
                  <th class="text-end">Net Tax</th>
                  <th class="text-end">Credits</th>
                  <th class="text-end">Paid / Refund</th>
                  <th class="text-end">Closing Wealth</th>
                  <th class="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                @for (snap of filteredSnapshots(); track snap.assessmentYear) {
                  <tr
                    [class.table-active]="selectedYear() === snap.assessmentYear"
                    [attr.data-er-hist-year-card]="snap.assessmentYear"
                  >
                    <td class="fw-semibold text-nowrap">AY {{ snap.assessmentYear }}</td>
                    <td class="text-nowrap">{{ snap.returnId }}</td>
                    <td class="text-nowrap text-secondary">{{ snap.submissionDate }}</td>
                    <td class="text-end text-nowrap tabular-nums">{{ formatBdt(snap.incomeSummary.grossIncome) }}</td>
                    <td class="text-end text-nowrap tabular-nums">{{ formatBdt(snap.taxSummary.netTaxLiability) }}</td>
                    <td class="text-end text-nowrap tabular-nums">{{ formatBdt(snap.taxSummary.creditsBeforeSettlement) }}</td>
                    <td class="text-end text-nowrap tabular-nums">
                      @if (snap.taxSummary.refundAtSubmission > 0) {
                        <span class="text-success">Refund {{ formatBdt(snap.taxSummary.refundAtSubmission) }}</span>
                      } @else {
                        {{ formatBdt(snap.taxSummary.taxPaidWithReturn) }} paid
                      }
                    </td>
                    <td class="text-end text-nowrap fw-semibold tabular-nums">{{ formatBdt(snap.wealthSnapshot.netWealth) }}</td>
                    <td class="text-end text-nowrap">
                      <er-button
                        [label]="selectedYear() === snap.assessmentYear ? 'Hide' : 'Details'"
                        [variant]="selectedYear() === snap.assessmentYear ? 'primary' : 'secondary'"
                        size="md"
                        [attr.data-er-hist-toggle]="snap.assessmentYear"
                        (clicked)="toggleYear(snap.assessmentYear)"
                      />
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <!-- Selected Year Return Details -->
          @if (activeSnapshot(); as snap) {
            <div class="er-hist-detail" [attr.data-er-hist-detail]="snap.assessmentYear">
              <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                <div>
                  <h3 class="h6 fw-semibold mb-0">
                    Return details · AY {{ snap.assessmentYear }}
                  </h3>
                  <div class="small text-secondary" data-er-hist-assessment-meta>
                    {{ snap.returnId }} · {{ snap.incomePeriod.from }} to {{ snap.incomePeriod.to }} · {{ snap.filingType }} · {{ snap.assessment.residency }}
                  </div>
                </div>
                <div class="d-flex flex-wrap gap-1" role="tablist" aria-label="Return detail sections">
                  <button
                    type="button"
                    class="er-hist-tab"
                    [class.active]="detailTab() === 'sources'"
                    role="tab"
                    [attr.aria-selected]="detailTab() === 'sources'"
                    (click)="detailTab.set('sources')"
                  >
                    Income sources ({{ snap.incomeSources.length }})
                  </button>
                  <button
                    type="button"
                    class="er-hist-tab"
                    [class.active]="detailTab() === 'ledger'"
                    role="tab"
                    [attr.aria-selected]="detailTab() === 'ledger'"
                    (click)="detailTab.set('ledger')"
                  >
                    Transactions ({{ snap.ledgerTransactions.length }})
                  </button>
                  <button
                    type="button"
                    class="er-hist-tab"
                    [class.active]="detailTab() === 'wealth'"
                    role="tab"
                    [attr.aria-selected]="detailTab() === 'wealth'"
                    (click)="detailTab.set('wealth')"
                  >
                    Wealth &amp; tax
                  </button>
                  <button
                    type="button"
                    class="er-hist-tab"
                    [class.active]="detailTab() === 'docs'"
                    role="tab"
                    [attr.aria-selected]="detailTab() === 'docs'"
                    (click)="detailTab.set('docs')"
                  >
                    Documents ({{ snap.documents.length }})
                  </button>
                </div>
              </div>

              @if (detailTab() === 'sources') {
                <div class="table-responsive">
                  <table class="table table-sm table-bordered align-middle mb-0 small">
                    <thead class="table-light">
                      <tr>
                        <th>ID</th>
                        <th>Head</th>
                        <th>Source</th>
                        <th class="text-end">Gross</th>
                        <th class="text-end">Exempt</th>
                        <th class="text-end">Taxable</th>
                        <th class="text-end">TDS</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (src of snap.incomeSources; track src.sourceId) {
                        <tr>
                          <td class="text-nowrap fw-medium">{{ src.sourceId }}</td>
                          <td>{{ src.head }}</td>
                          <td>
                            <div class="fw-medium">{{ src.label }}</div>
                            @if (detailPairs(src.details).length > 0) {
                              <div class="text-secondary mt-1">{{ detailSummaryText(src.details) }}</div>
                            }
                            @if (src.sourceTaxTransactionIds.length > 0) {
                              <div class="text-primary mt-1">
                                Linked TDS: {{ src.sourceTaxTransactionIds.join(', ') }}
                              </div>
                            }
                          </td>
                          <td class="text-end text-nowrap tabular-nums">{{ formatBdt(src.grossIncome) }}</td>
                          <td class="text-end text-nowrap tabular-nums">{{ formatBdt(src.exemptIncome) }}</td>
                          <td class="text-end text-nowrap tabular-nums">{{ formatBdt(src.taxableIncome) }}</td>
                          <td class="text-end text-nowrap tabular-nums">{{ formatBdt(src.sourceTaxDeducted) }}</td>
                        </tr>
                      }
                    </tbody>
                    <tfoot class="table-light fw-semibold">
                      <tr>
                        <td colspan="3">Total ({{ snap.assessmentYear }})</td>
                        <td class="text-end text-nowrap tabular-nums">{{ formatBdt(snap.incomeSummary.grossIncome) }}</td>
                        <td class="text-end text-nowrap tabular-nums">{{ formatBdt(snap.incomeSummary.exemptIncome) }}</td>
                        <td class="text-end text-nowrap tabular-nums">{{ formatBdt(snap.incomeSummary.taxableIncome) }}</td>
                        <td class="text-end text-nowrap tabular-nums">{{ formatBdt(snap.taxSummary.sourceTaxCredit) }}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              } @else if (detailTab() === 'ledger') {
                <div class="d-flex flex-wrap gap-2 mb-3">
                  @for (grp of ledgerGroupsFor(snap); track grp.group) {
                    <div class="er-hist-group-tile">
                      <div class="small text-secondary">{{ grp.group }}</div>
                      <div class="fw-semibold text-dark tabular-nums">{{ formatBdt(grp.includedTotal) }}</div>
                      <div class="small text-secondary">{{ grp.includedCount }}/{{ grp.count }} included</div>
                    </div>
                  }
                </div>

                <div class="table-responsive">
                  <table class="table table-sm table-bordered align-middle mb-0 small">
                    <thead class="table-light">
                      <tr>
                        <th>Txn ID</th>
                        <th>Date</th>
                        <th>Category &amp; authority</th>
                        <th>Document / ref</th>
                        <th class="text-end">Available / doc</th>
                        <th class="text-end">Claimed / included</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (txn of snap.ledgerTransactions; track txn.transactionId) {
                        <tr>
                          <td class="text-nowrap fw-medium">{{ txn.transactionId }}</td>
                          <td class="text-nowrap">{{ txn.transactionDate }}</td>
                          <td>
                            <div class="fw-medium">{{ txn.category }}</div>
                            <div class="text-secondary">{{ txn.group }} · {{ txn.authority }}</div>
                            @if (detailPairs(txn.details).length > 0) {
                              <div class="text-secondary mt-1">{{ detailSummaryText(txn.details) }}</div>
                            }
                          </td>
                          <td>
                            <div>{{ txn.documentType }}</div>
                            <div class="text-secondary text-nowrap">{{ txn.reference }}</div>
                          </td>
                          <td class="text-end text-nowrap tabular-nums">
                            <div>{{ formatBdt(txn.availableAmount) }}</div>
                            <div class="text-secondary">Doc: {{ formatBdt(txn.documentAmount) }}</div>
                          </td>
                          <td class="text-end text-nowrap tabular-nums">
                            <div>Claim: {{ formatBdt(txn.claimedAmount) }}</div>
                            <div class="fw-medium">Incl: {{ formatBdt(txn.includedAmount) }}</div>
                          </td>
                          <td>
                            <div>{{ txn.status }}</div>
                            @if (txn.details['adjustmentTransactionId']) {
                              <div class="text-primary fw-medium">
                                Adjusted → {{ txn.details['adjustmentTransactionId'] }} ({{ txn.details['adjustedInAssessmentYear'] }})
                              </div>
                            }
                            @if (txn.details['originRefundTransactionId']) {
                              <div class="text-primary fw-medium">
                                From refund ← {{ txn.details['originRefundTransactionId'] }} ({{ txn.details['originAssessmentYear'] }})
                              </div>
                            }
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              } @else if (detailTab() === 'wealth') {
                <div class="row g-3 small">
                  <div class="col-12 col-lg-4">
                    <div class="p-3 bg-light rounded-3 border h-100">
                      <div class="fw-semibold text-dark mb-2">Net wealth &amp; assets</div>
                      <dl class="er-hist-metrics mb-0">
                        <div>
                          <dt>Previous net wealth</dt>
                          <dd>{{ formatBdt(snap.wealthSnapshot.previousNetWealth) }}</dd>
                        </div>
                        @for (item of objectMoneyEntries(snap.wealthSnapshot.assets); track item.key) {
                          <div>
                            <dt>{{ humanizeKey(item.key) }}</dt>
                            <dd>{{ formatBdt(item.value) }}</dd>
                          </div>
                        }
                        <div>
                          <dt class="fw-medium text-dark">Gross assets</dt>
                          <dd class="fw-semibold text-dark">{{ formatBdt(snap.wealthSnapshot.grossAssets) }}</dd>
                        </div>
                        @for (item of objectMoneyEntries(snap.wealthSnapshot.liabilities); track item.key) {
                          <div>
                            <dt>Liability: {{ humanizeKey(item.key) }}</dt>
                            <dd>{{ formatBdt(item.value) }}</dd>
                          </div>
                        }
                        <div>
                          <dt class="fw-medium text-dark">Closing net wealth</dt>
                          <dd class="fw-semibold text-dark">{{ formatBdt(snap.wealthSnapshot.netWealth) }}</dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                  <div class="col-12 col-lg-4">
                    <div class="p-3 bg-light rounded-3 border h-100">
                      <div class="fw-semibold text-dark mb-2">Fund flow</div>
                      <dl class="er-hist-metrics mb-0">
                        <div>
                          <dt>Net wealth increase</dt>
                          <dd>{{ formatBdt(snap.wealthSnapshot.netWealthIncrease) }}</dd>
                        </div>
                        <div>
                          <dt>Cash source of fund</dt>
                          <dd>{{ formatBdt(snap.wealthSnapshot.cashSourceOfFund) }}</dd>
                        </div>
                        <div>
                          <dt>Net non-cash benefits</dt>
                          <dd>{{ formatBdt(snap.incomeSummary.netNonCashBenefits) }}</dd>
                        </div>
                        <div>
                          <dt>Living &amp; other expenses</dt>
                          <dd>{{ formatBdt(snap.wealthSnapshot.expenditure.livingAndOtherExpenses) }}</dd>
                        </div>
                        <div>
                          <dt>Tax paid &amp; withheld</dt>
                          <dd>{{ formatBdt(snap.wealthSnapshot.expenditure.taxPaidAndWithheld) }}</dd>
                        </div>
                        <div>
                          <dt>Total expenditure</dt>
                          <dd>{{ formatBdt(snap.wealthSnapshot.expenditure.total) }}</dd>
                        </div>
                        <div>
                          <dt>Status</dt>
                          <dd [class.text-success]="snap.wealthSnapshot.reconciliationDifference === 0" class="fw-semibold">
                            @if (snap.wealthSnapshot.reconciliationDifference === 0) {
                              Reconciled
                            } @else {
                              Diff {{ formatBdt(snap.wealthSnapshot.reconciliationDifference) }}
                            }
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                  <div class="col-12 col-lg-4">
                    <div class="p-3 bg-light rounded-3 border h-100">
                      <div class="fw-semibold text-dark mb-2">Tax summary</div>
                      <dl class="er-hist-metrics mb-0">
                        <div>
                          <dt>Gross assessed tax</dt>
                          <dd>{{ formatBdt(snap.taxSummary.grossAssessedTax) }}</dd>
                        </div>
                        <div>
                          <dt>Investment rebate</dt>
                          <dd>{{ formatBdt(snap.taxSummary.investmentRebate) }}</dd>
                        </div>
                        <div>
                          <dt>Other liabilities / surcharges</dt>
                          <dd>{{ formatBdt(snap.taxSummary.otherLiabilities + snap.taxSummary.surcharges) }}</dd>
                        </div>
                        <div>
                          <dt class="fw-medium text-dark">Net tax liability</dt>
                          <dd class="fw-semibold text-dark">{{ formatBdt(snap.taxSummary.netTaxLiability) }}</dd>
                        </div>
                        <div>
                          <dt>Source tax (TDS)</dt>
                          <dd>{{ formatBdt(snap.taxSummary.sourceTaxCredit) }}</dd>
                        </div>
                        <div>
                          <dt>Advance tax (AIT)</dt>
                          <dd>{{ formatBdt(snap.taxSummary.advanceTaxCredit) }}</dd>
                        </div>
                        <div>
                          <dt>Prior refund adjustment</dt>
                          <dd>{{ formatBdt(snap.taxSummary.priorRefundAdjustment) }}</dd>
                        </div>
                        <div>
                          <dt>Credits before settlement</dt>
                          <dd>{{ formatBdt(snap.taxSummary.creditsBeforeSettlement) }}</dd>
                        </div>
                        <div>
                          <dt>Net before settlement</dt>
                          <dd>{{ formatBdt(snap.taxSummary.netBeforeSettlement) }}</dd>
                        </div>
                        <div>
                          <dt>Tax paid with return</dt>
                          <dd>{{ formatBdt(snap.taxSummary.taxPaidWithReturn) }}</dd>
                        </div>
                        <div>
                          <dt>Total recognized credits</dt>
                          <dd>{{ formatBdt(snap.taxSummary.totalRecognizedCredits) }}</dd>
                        </div>
                        <div>
                          <dt>Refund (submission / disbursed)</dt>
                          <dd>{{ formatBdt(snap.taxSummary.refundAtSubmission) }} / {{ formatBdt(snap.taxSummary.refundDisbursed) }}</dd>
                        </div>
                        <div>
                          <dt>Outstanding</dt>
                          <dd class="text-success fw-semibold">{{ formatBdt(snap.taxSummary.outstandingAfterSettlement) }}</dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                </div>
              } @else {
                <div class="d-flex flex-wrap gap-2">
                  @for (doc of docsFor(snap); track doc.reference) {
                    <er-button
                      [label]="doc.type"
                      icon="bi-download"
                      variant="secondary"
                      size="md"
                      [attr.data-er-hist-doc-btn]="doc.reference"
                      (clicked)="downloadDoc(doc)"
                    />
                  }
                </div>
                <p class="small text-secondary mt-2 mb-0">
                  Sample HTML documents — not official NBR records.
                </p>
              }
            </div>
          }
        </div>
      </section>

      <er-confirm-dialog
        [open]="confirmDialogOpen()"
        [centered]="true"
        title="Use previous net wealth"
        [message]="'Apply ' + formatBdt(newYearCfg.previousNetWealthAvailableForExplicitAutofill) + ' from ' + newYearCfg.previousNetWealthAutofillSource + ' (AY 2025-2026) as previous net wealth for AY 2026-2027? Income and tax credits are not carried forward.'"
        confirmLabel="Apply"
        cancelLabel="Cancel"
        variant="primary"
        (cancelled)="confirmDialogOpen.set(false)"
        (confirmed)="applyConfirmedAutofill()"
      />
    }
  `,
  styles: [
    `
      .er-hist-provenance {
        background: #fffbeb;
        border: 1px solid #fde68a;
        border-radius: 10px;
        padding: 8px 12px;
        color: #78350f;
      }

      .er-hist-autofill {
        background: #f0f9ff;
        border: 1px solid #bae6fd;
        border-radius: 12px;
        padding: 12px 16px;
      }

      .er-hist-table th {
        font-weight: 600;
        white-space: nowrap;
      }

      .tabular-nums {
        font-variant-numeric: tabular-nums;
      }

      .er-hist-metrics {
        display: grid;
        gap: 6px;
        font-size: 0.8125rem;
      }

      .er-hist-metrics > div {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        border-bottom: 1px dashed var(--er-border);
        padding-bottom: 4px;
      }

      .er-hist-metrics > div:last-child {
        border-bottom: 0;
        padding-bottom: 0;
      }

      .er-hist-metrics dt {
        color: var(--er-ink-secondary);
        font-weight: 400;
        margin: 0;
      }

      .er-hist-metrics dd {
        margin: 0;
        text-align: right;
        font-variant-numeric: tabular-nums;
      }

      .er-hist-detail {
        border: 1px solid var(--er-border-strong);
        border-radius: 12px;
        padding: 16px;
        background: var(--er-bg-surface);
      }

      .er-hist-tab {
        appearance: none;
        border: 1px solid var(--er-border);
        background: var(--er-bg-surface);
        color: var(--er-ink-secondary);
        font-size: 0.78rem;
        font-weight: 500;
        padding: 6px 10px;
        border-radius: 8px;
        cursor: pointer;
      }

      .er-hist-tab.active {
        background: var(--er-primary, #085587);
        border-color: var(--er-primary, #085587);
        color: #fff;
      }

      .er-hist-group-tile {
        border: 1px solid var(--er-border);
        border-radius: 10px;
        padding: 8px 12px;
        background: var(--er-bg-subtle);
        min-width: 145px;
      }

      @media (max-width: 760px) {
        .er-hist-detail {
          padding: 12px;
        }
      }
    `,
  ],
})
export class IndividualHistoricalSectionComponent {
  private readonly accountSession = inject(AccountSessionService);
  private readonly recentWork = inject(RecentWorkService);
  private readonly toast = inject(ToastService);

  private readonly envelopeState = signal<HistoricalFixtureEnvelope | null>(null);
  protected readonly storageError = signal<string | null>(null);
  protected readonly yearFilter = signal<string>('all');
  protected readonly selectedYear = signal<string | null>('2025-2026');
  protected readonly detailTab = signal<'sources' | 'ledger' | 'wealth' | 'docs'>('sources');
  protected readonly confirmDialogOpen = signal<boolean>(false);

  protected readonly newYearCfg = getNewAssessmentYearFixtureConfig();

  protected readonly isEligibleDemo = computed(() =>
    isDesignatedIndividualDemoAccount(this.accountSession.session()),
  );

  protected readonly snapshots = computed(() =>
    getHistoricalSnapshotsOrdered(this.envelopeState()),
  );

  protected readonly filteredSnapshots = computed(() => {
    const filter = this.yearFilter();
    const list = this.snapshots();
    if (filter === 'all') return list;
    return list.filter((s) => s.assessmentYear === filter);
  });

  protected readonly activeSnapshot = computed(() => {
    const yr = this.selectedYear();
    if (!yr) return null;
    return this.filteredSnapshots().find((s) => s.assessmentYear === yr) ?? null;
  });

  protected readonly refundLinks = computed(() =>
    getHistoricalRefundLinkage(this.snapshots()),
  );

  protected readonly autofillConfirmation = computed(
    () => this.envelopeState()?.newAssessmentYearAutofill ?? null,
  );

  /**
   * LUI-049: Derive AY 2026-2027 status dynamically from current-year draft state;
   * never show a hardcoded "Empty · Credits ৳ 0" badge once a draft or credit exists.
   */
  protected readonly currentYearStatusBadge = computed<{
    readonly label: string;
    readonly variant: 'info' | 'warning' | 'success' | 'neutral';
  } | null>(() => {
    const drafts = this.recentWork.allDrafts();
    const has2026Draft = drafts.some(
      (d) => d.journey === 'individual-regular' && d.assessmentYear === '2026-2027',
    );
    const draftCredits = this.readCurrentYearDraftCredits('2026-2027');
    if (draftCredits > 0) {
      return {
        label: `In progress · Credits ${this.formatBdt(draftCredits)}`,
        variant: 'info',
      };
    }
    if (has2026Draft) {
      return { label: 'Draft in progress', variant: 'info' };
    }
    return { label: 'No draft yet', variant: 'neutral' };
  });

  constructor() {
    effect(() => {
      const session = this.accountSession.session();
      if (!isDesignatedIndividualDemoAccount(session)) {
        this.envelopeState.set(null);
        this.storageError.set(null);
        return;
      }
      const res = seedIndividualHistoricalFixtureForDemo(this.getStorage(), session);
      if (!res.ok) {
        this.storageError.set(res.error ?? 'Unable to load return history.');
        this.envelopeState.set(null);
        return;
      }
      this.storageError.set(null);
      this.envelopeState.set(res.envelope);
    });
  }

  private getStorage(): Storage | null {
    try {
      return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
    } catch {
      return null;
    }
  }

  private readCurrentYearDraftCredits(ay: string): number {
    const storage = this.getStorage();
    if (!storage) return 0;
    try {
      const raw = storage.getItem('corporate-ereturn-regular-v2');
      if (!raw) return 0;
      const parsed = JSON.parse(raw) as { contexts?: Record<string, unknown> };
      const contexts = parsed?.contexts;
      if (!contexts || typeof contexts !== 'object') return 0;
      let total = 0;
      for (const [key, value] of Object.entries(contexts)) {
        if (!key.startsWith(`individual|${ay}|`)) continue;
        const ctx = value as {
          payment?: Record<string, unknown>;
          entries?: Record<string, Array<Record<string, unknown>>>;
        };
        const pay = ctx?.payment ?? {};
        for (const k of ['advanceTax', 'taxPaidWithReturn', 'refundAdjustment', 'carryForward']) {
          const n = Number(pay[k]);
          if (Number.isFinite(n) && n > 0) total += n;
        }
        const entries = ctx?.entries ?? {};
        for (const list of Object.values(entries)) {
          if (!Array.isArray(list)) continue;
          for (const entry of list) {
            const tds = Number(entry?.['tds'] ?? entry?.['sourceTax'] ?? entry?.['taxDeducted']);
            if (Number.isFinite(tds) && tds > 0) total += tds;
          }
        }
      }
      return total;
    } catch {
      return 0;
    }
  }

  protected onYearFilterChange(event: Event): void {
    const val = (event.target as HTMLSelectElement)?.value || 'all';
    this.yearFilter.set(val);
    if (val !== 'all') {
      this.selectedYear.set(val);
    } else if (!this.selectedYear() && this.snapshots().length > 0) {
      this.selectedYear.set(this.snapshots()[this.snapshots().length - 1].assessmentYear);
    }
  }

  protected formatBdt(value: number): string {
    const safe = Number.isFinite(value) ? Math.round(value) : 0;
    return `৳ ${safe.toLocaleString('en-IN')}`;
  }

  protected humanizeKey(key: string): string {
    return key
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/[_-]+/g, ' ')
      .replace(/^./, (c) => c.toUpperCase());
  }

  protected detailPairs(details: Readonly<Record<string, unknown>>): readonly {
    readonly key: string;
    readonly value: string;
  }[] {
    if (!details || typeof details !== 'object') {
      return [];
    }
    return Object.entries(details)
      .filter(
        ([k, v]) =>
          v !== null &&
          v !== undefined &&
          v !== '' &&
          k !== 'originRefundTransactionId' &&
          k !== 'originAssessmentYear' &&
          k !== 'adjustmentTransactionId' &&
          k !== 'adjustedInAssessmentYear',
      )
      .map(([k, v]) => ({
        key: this.humanizeKey(k),
        value:
          typeof v === 'boolean'
            ? v
              ? 'Yes'
              : 'No'
            : typeof v === 'number'
              ? v.toLocaleString('en-IN')
              : String(v),
      }));
  }

  protected detailSummaryText(details: Readonly<Record<string, unknown>>): string {
    return this.detailPairs(details)
      .map((pair) => `${pair.key}: ${pair.value}`)
      .join(' · ');
  }

  protected objectMoneyEntries(record: Readonly<Record<string, number>>): readonly {
    readonly key: string;
    readonly value: number;
  }[] {
    return Object.entries(record ?? {}).map(([key, value]) => ({
      key,
      value: Number.isFinite(value) ? value : 0,
    }));
  }

  protected toggleYear(year: string): void {
    this.selectedYear.set(this.selectedYear() === year ? null : year);
  }

  protected ledgerGroupsFor(snap: HistoricalReturnSnapshot) {
    return getHistoricalLedgerGroupSummary(snap);
  }

  protected docsFor(snap: HistoricalReturnSnapshot) {
    const demo = getDesignatedIndividualDemoAccount();
    return buildHistoricalSimulatedDocuments(snap, demo.displayName, demo.tin);
  }

  protected downloadDoc(doc: ReturnType<IndividualHistoricalSectionComponent['docsFor']>[number]): void {
    triggerHistoricalDocumentDownload(doc);
    this.toast.show(`Downloaded ${doc.type}`, 'success', 'Sample HTML document.');
  }

  protected applyConfirmedAutofill(): void {
    this.confirmDialogOpen.set(false);
    const res = confirmAutofillPreviousNetWealthFor2026(
      this.getStorage(),
      this.accountSession.session(),
      true,
    );
    if (!res.ok || !res.envelope) {
      this.toast.show('Autofill blocked', 'warning', res.error ?? 'Unable to apply previous net wealth.');
      return;
    }
    this.envelopeState.set(res.envelope);
    this.recentWork.refresh();
    this.toast.show(
      'Previous net wealth applied',
      'success',
      'Applied ৳ 36,00,000 from SIM-2025-RETURN to AY 2026-2027.',
    );
  }
}
