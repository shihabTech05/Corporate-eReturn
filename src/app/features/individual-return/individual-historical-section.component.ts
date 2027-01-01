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
  getEmptyCategoryStates,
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
              Historical Returns (AY 2023-2024 to 2025-2026)
            </h2>
            <er-status-badge label="Synthetic Demo Data" variant="warning" />
            <er-status-badge label="Read-Only" variant="neutral" />
          </div>
          <span class="small text-secondary">
            {{ summaryCountsLabel() }}
          </span>
        </div>

        <div class="p-3 p-md-4">
          @if (storageError(); as err) {
            <div class="alert alert-warning small mb-3" role="alert">{{ err }}</div>
          }

          <div class="er-hist-provenance small text-secondary mb-3" data-er-hist-provenance>
            <i class="bi bi-info-circle me-1" aria-hidden="true"></i>
            These three frozen historical snapshots belong exclusively to the designated individual demo account ({{ demoAccountLabel() }}). They are synthetic local demonstration records — not actual NBR filings, official prior-year statutory rates, payments, or refunds — and are never recalculated using Finance Act 2026 rules.
          </div>

          <!-- AY 2026-2027 Explicit User-Confirmed Autofill Banner -->
          <div class="er-hist-autofill mb-3" data-er-hist-new-year-panel>
            <div class="d-flex flex-column flex-lg-row align-items-start align-items-lg-center justify-content-between gap-3">
              <div class="min-w-0">
                <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                  <span class="fw-semibold text-dark">AY 2026-2027 New Assessment Year</span>
                  <er-status-badge label="Empty · Credits ৳ 0" variant="info" />
                  @if (autofillConfirmation(); as conf) {
                    <er-status-badge label="Net Wealth Autofilled" variant="success" />
                  }
                </div>
                <div class="small text-secondary">
                  No prior-year income or tax credits are carried into AY 2026-2027
                  (Source tax ৳ 0 · AIT ৳ 0 · Prior refund adjustment ৳ 0 · Paid with return ৳ 0).
                  @if (autofillConfirmation(); as conf) {
                    <span class="d-block mt-1 text-success fw-medium" data-er-hist-autofill-confirmed>
                      Previous net wealth {{ formatBdt(conf.previousNetWealth) }} confirmed from {{ conf.sourceReturnId }} ({{ conf.confirmedAtIso.slice(0, 10) }}). Credits carried: ৳ 0.
                    </span>
                  } @else {
                    <span class="d-block mt-1">
                      Closing net wealth {{ formatBdt(newYearCfg.previousNetWealthAvailableForExplicitAutofill) }} from {{ newYearCfg.previousNetWealthAutofillSource }} is available only with your explicit confirmation.
                    </span>
                  }
                </div>
              </div>
              <div class="flex-shrink-0">
                <er-button
                  [label]="autofillConfirmation() ? 'Re-confirm net wealth autofill' : 'Autofill previous net wealth'"
                  icon="bi-shield-check"
                  [variant]="autofillConfirmation() ? 'secondary' : 'primary'"
                  size="md"
                  data-er-hist-autofill-btn
                  (clicked)="confirmDialogOpen.set(true)"
                />
              </div>
            </div>
          </div>

          <!-- 3-Year Frozen Snapshots Grid -->
          <div class="row g-3 mb-3">
            @for (snap of snapshots(); track snap.assessmentYear) {
              <div class="col-12 col-xl-4">
                <article
                  class="er-hist-year-card h-100 d-flex flex-column"
                  [class.er-hist-year-card--active]="selectedYear() === snap.assessmentYear"
                  [attr.data-er-hist-year-card]="snap.assessmentYear"
                >
                  <div class="mb-2">
                    <div class="d-flex align-items-center justify-content-between gap-2 mb-1">
                      <div class="fw-semibold text-dark">AY {{ snap.assessmentYear }}</div>
                      <er-status-badge class="flex-shrink-0" label="Simulated" variant="warning" />
                    </div>
                    <div class="small text-secondary">{{ snap.returnId }} · {{ snap.submissionDate }}</div>
                  </div>

                  <dl class="er-hist-metrics mb-3">
                    <div>
                      <dt>Gross Income</dt>
                      <dd class="text-nowrap">{{ formatBdt(snap.incomeSummary.grossIncome) }}</dd>
                    </div>
                    <div>
                      <dt>Taxable Income</dt>
                      <dd class="text-nowrap">{{ formatBdt(snap.incomeSummary.taxableIncome) }}</dd>
                    </div>
                    <div>
                      <dt>Net Tax Liability</dt>
                      <dd>{{ formatBdt(snap.taxSummary.netTaxLiability) }}</dd>
                    </div>
                    <div>
                      <dt>Credits (TDS + AIT{{ snap.taxSummary.priorRefundAdjustment > 0 ? ' + Adj' : '' }})</dt>
                      <dd>{{ formatBdt(snap.taxSummary.creditsBeforeSettlement) }}</dd>
                    </div>
                    <div>
                      <dt>Paid / Refund</dt>
                      <dd>
                        @if (snap.taxSummary.refundAtSubmission > 0) {
                          <span class="text-success">Refund {{ formatBdt(snap.taxSummary.refundAtSubmission) }}</span>
                        } @else {
                          {{ formatBdt(snap.taxSummary.taxPaidWithReturn) }} paid
                        }
                      </dd>
                    </div>
                    <div>
                      <dt>Closing Net Wealth</dt>
                      <dd class="fw-semibold text-dark">{{ formatBdt(snap.wealthSnapshot.netWealth) }}</dd>
                    </div>
                    <div>
                      <dt>Reconciliation Diff</dt>
                      <dd>{{ formatBdt(snap.wealthSnapshot.reconciliationDifference) }}</dd>
                    </div>
                  </dl>

                  <div class="mt-auto d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top">
                    <span class="small text-secondary">
                      {{ snap.incomeSources.length }} sources · {{ snap.ledgerTransactions.length }} ledger rows
                    </span>
                    <er-button
                      [label]="selectedYear() === snap.assessmentYear ? 'Viewing details' : 'View snapshot'"
                      [icon]="selectedYear() === snap.assessmentYear ? 'bi-chevron-up' : 'bi-chevron-down'"
                      [variant]="selectedYear() === snap.assessmentYear ? 'primary' : 'secondary'"
                      size="md"
                      [attr.data-er-hist-toggle]="snap.assessmentYear"
                      (clicked)="toggleYear(snap.assessmentYear)"
                    />
                  </div>
                </article>
              </div>
            }
          </div>

          <!-- Selected Year Read-Only Details -->
          @if (activeSnapshot(); as snap) {
            <div class="er-hist-detail mb-3" [attr.data-er-hist-detail]="snap.assessmentYear">
              <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                <div>
                  <h3 class="h6 fw-semibold mb-0">
                    AY {{ snap.assessmentYear }} Frozen Snapshot · {{ snap.returnId }}
                  </h3>
                  <div class="small text-secondary">
                    Income period {{ snap.incomePeriod.from }} to {{ snap.incomePeriod.to }} · {{ snap.recordStatus }}
                  </div>
                  <div class="small text-secondary mt-1" data-er-hist-assessment-meta>
                    {{ snap.assessment.taxpayerType }} · {{ snap.assessment.residency }} · {{ snap.filingType }} · Heads: {{ snap.assessment.incomeHeads.join(', ') }} · {{ snap.assessment.source }}
                  </div>
                </div>
                <div class="d-flex flex-wrap gap-1" role="tablist" aria-label="Historical snapshot sections">
                  <button
                    type="button"
                    class="er-hist-tab"
                    [class.active]="detailTab() === 'sources'"
                    role="tab"
                    [attr.aria-selected]="detailTab() === 'sources'"
                    (click)="detailTab.set('sources')"
                  >
                    Income Sources ({{ snap.incomeSources.length }})
                  </button>
                  <button
                    type="button"
                    class="er-hist-tab"
                    [class.active]="detailTab() === 'ledger'"
                    role="tab"
                    [attr.aria-selected]="detailTab() === 'ledger'"
                    (click)="detailTab.set('ledger')"
                  >
                    Payment &amp; Transaction History ({{ snap.ledgerTransactions.length }})
                  </button>
                  <button
                    type="button"
                    class="er-hist-tab"
                    [class.active]="detailTab() === 'wealth'"
                    role="tab"
                    [attr.aria-selected]="detailTab() === 'wealth'"
                    (click)="detailTab.set('wealth')"
                  >
                    Wealth Continuity
                  </button>
                  <button
                    type="button"
                    class="er-hist-tab"
                    [class.active]="detailTab() === 'docs'"
                    role="tab"
                    [attr.aria-selected]="detailTab() === 'docs'"
                    (click)="detailTab.set('docs')"
                  >
                    Simulated Documents ({{ snap.documents.length }})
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
                        <th>Description &amp; Linked Details</th>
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
                          <td class="text-end text-nowrap">{{ formatBdt(src.grossIncome) }}</td>
                          <td class="text-end text-nowrap">{{ formatBdt(src.exemptIncome) }}</td>
                          <td class="text-end text-nowrap">{{ formatBdt(src.taxableIncome) }}</td>
                          <td class="text-end text-nowrap">{{ formatBdt(src.sourceTaxDeducted) }}</td>
                        </tr>
                      }
                    </tbody>
                    <tfoot class="table-light fw-semibold">
                      <tr>
                        <td colspan="3">Total ({{ snap.assessmentYear }})</td>
                        <td class="text-end text-nowrap">{{ formatBdt(snap.incomeSummary.grossIncome) }}</td>
                        <td class="text-end text-nowrap">{{ formatBdt(snap.incomeSummary.exemptIncome) }}</td>
                        <td class="text-end text-nowrap">{{ formatBdt(snap.incomeSummary.taxableIncome) }}</td>
                        <td class="text-end text-nowrap">{{ formatBdt(snap.taxSummary.sourceTaxCredit) }}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              } @else if (detailTab() === 'ledger') {
                <div class="d-flex flex-wrap gap-2 mb-3">
                  @for (grp of ledgerGroupsFor(snap); track grp.group) {
                    <div class="er-hist-group-tile">
                      <div class="small text-secondary">{{ grp.group }}</div>
                      <div class="fw-semibold text-dark">{{ formatBdt(grp.includedTotal) }}</div>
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
                        <th>Group / Category &amp; Authority</th>
                        <th>Doc Type / Reference</th>
                        <th class="text-end">Available / Doc</th>
                        <th class="text-end">Claimed / Included</th>
                        <th>Status &amp; Source</th>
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
                          <td class="text-end text-nowrap">
                            <div>{{ formatBdt(txn.availableAmount) }}</div>
                            <div class="text-secondary">Doc: {{ formatBdt(txn.documentAmount) }}</div>
                          </td>
                          <td class="text-end text-nowrap">
                            <div>Claim: {{ formatBdt(txn.claimedAmount) }}</div>
                            <div class="fw-medium">Incl: {{ formatBdt(txn.includedAmount) }}</div>
                          </td>
                          <td>
                            <div>{{ txn.status }}</div>
                            <div class="text-secondary">{{ txn.source }}</div>
                            @if (txn.details['adjustmentTransactionId']) {
                              <div class="text-primary fw-medium">
                                Linked → {{ txn.details['adjustmentTransactionId'] }} ({{ txn.details['adjustedInAssessmentYear'] }})
                              </div>
                            }
                            @if (txn.details['originRefundTransactionId']) {
                              <div class="text-primary fw-medium">
                                Origin ← {{ txn.details['originRefundTransactionId'] }} ({{ txn.details['originAssessmentYear'] }})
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
                      <div class="fw-semibold text-dark mb-2">Net Wealth &amp; Assets</div>
                      <dl class="er-hist-metrics mb-0">
                        <div>
                          <dt>Previous Net Wealth</dt>
                          <dd>{{ formatBdt(snap.wealthSnapshot.previousNetWealth) }}</dd>
                        </div>
                        @for (item of objectMoneyEntries(snap.wealthSnapshot.assets); track item.key) {
                          <div>
                            <dt>{{ humanizeKey(item.key) }}</dt>
                            <dd>{{ formatBdt(item.value) }}</dd>
                          </div>
                        }
                        <div>
                          <dt class="fw-medium text-dark">Gross Assets</dt>
                          <dd class="fw-semibold text-dark">{{ formatBdt(snap.wealthSnapshot.grossAssets) }}</dd>
                        </div>
                        @for (item of objectMoneyEntries(snap.wealthSnapshot.liabilities); track item.key) {
                          <div>
                            <dt>Liability: {{ humanizeKey(item.key) }}</dt>
                            <dd>{{ formatBdt(item.value) }}</dd>
                          </div>
                        }
                        <div>
                          <dt class="fw-medium text-dark">Closing Net Wealth</dt>
                          <dd class="fw-semibold text-dark">{{ formatBdt(snap.wealthSnapshot.netWealth) }}</dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                  <div class="col-12 col-lg-4">
                    <div class="p-3 bg-light rounded-3 border h-100">
                      <div class="fw-semibold text-dark mb-2">Fund Flow Reconciliation</div>
                      <dl class="er-hist-metrics mb-0">
                        <div>
                          <dt>Net Wealth Increase</dt>
                          <dd>{{ formatBdt(snap.wealthSnapshot.netWealthIncrease) }}</dd>
                        </div>
                        <div>
                          <dt>Cash Source of Fund</dt>
                          <dd>{{ formatBdt(snap.wealthSnapshot.cashSourceOfFund) }}</dd>
                        </div>
                        <div>
                          <dt>Net Non-Cash Benefits</dt>
                          <dd>{{ formatBdt(snap.incomeSummary.netNonCashBenefits) }}</dd>
                        </div>
                        <div>
                          <dt>Living &amp; Other Expenses</dt>
                          <dd>{{ formatBdt(snap.wealthSnapshot.expenditure.livingAndOtherExpenses) }}</dd>
                        </div>
                        <div>
                          <dt>Tax Paid &amp; Withheld</dt>
                          <dd>{{ formatBdt(snap.wealthSnapshot.expenditure.taxPaidAndWithheld) }}</dd>
                        </div>
                        <div>
                          <dt>Total Expenditure</dt>
                          <dd>{{ formatBdt(snap.wealthSnapshot.expenditure.total) }}</dd>
                        </div>
                        <div>
                          <dt>Reconciliation Difference</dt>
                          <dd class="text-success fw-semibold">{{ formatBdt(snap.wealthSnapshot.reconciliationDifference) }}</dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                  <div class="col-12 col-lg-4">
                    <div class="p-3 bg-light rounded-3 border h-100">
                      <div class="fw-semibold text-dark mb-2">Frozen Tax Summary</div>
                      <dl class="er-hist-metrics mb-2">
                        <div>
                          <dt>Gross Assessed Tax</dt>
                          <dd>{{ formatBdt(snap.taxSummary.grossAssessedTax) }}</dd>
                        </div>
                        <div>
                          <dt>Investment Rebate</dt>
                          <dd>{{ formatBdt(snap.taxSummary.investmentRebate) }}</dd>
                        </div>
                        <div>
                          <dt>Other Liabilities / Surcharges</dt>
                          <dd>{{ formatBdt(snap.taxSummary.otherLiabilities + snap.taxSummary.surcharges) }}</dd>
                        </div>
                        <div>
                          <dt class="fw-medium text-dark">Net Tax Liability</dt>
                          <dd class="fw-semibold text-dark">{{ formatBdt(snap.taxSummary.netTaxLiability) }}</dd>
                        </div>
                        <div>
                          <dt>Source Tax Credit (TDS)</dt>
                          <dd>{{ formatBdt(snap.taxSummary.sourceTaxCredit) }}</dd>
                        </div>
                        <div>
                          <dt>Advance Tax Credit (AIT)</dt>
                          <dd>{{ formatBdt(snap.taxSummary.advanceTaxCredit) }}</dd>
                        </div>
                        <div>
                          <dt>Prior Refund Adjustment</dt>
                          <dd>{{ formatBdt(snap.taxSummary.priorRefundAdjustment) }}</dd>
                        </div>
                        <div>
                          <dt>Credits Before Settlement</dt>
                          <dd>{{ formatBdt(snap.taxSummary.creditsBeforeSettlement) }}</dd>
                        </div>
                        <div>
                          <dt>Net Before Settlement</dt>
                          <dd>{{ formatBdt(snap.taxSummary.netBeforeSettlement) }}</dd>
                        </div>
                        <div>
                          <dt>Tax Paid With Return</dt>
                          <dd>{{ formatBdt(snap.taxSummary.taxPaidWithReturn) }}</dd>
                        </div>
                        <div>
                          <dt>Total Recognized Credits</dt>
                          <dd>{{ formatBdt(snap.taxSummary.totalRecognizedCredits) }}</dd>
                        </div>
                        <div>
                          <dt>Refund (Submission / Disbursed)</dt>
                          <dd>{{ formatBdt(snap.taxSummary.refundAtSubmission) }} / {{ formatBdt(snap.taxSummary.refundDisbursed) }}</dd>
                        </div>
                        <div>
                          <dt>Outstanding After Settlement</dt>
                          <dd class="text-success fw-semibold">{{ formatBdt(snap.taxSummary.outstandingAfterSettlement) }}</dd>
                        </div>
                      </dl>
                      <div class="text-secondary" style="font-size: 0.72rem;">
                        {{ snap.taxSummary.calculationEvidence }}
                      </div>
                    </div>
                  </div>
                </div>
              } @else {
                <div class="d-flex flex-wrap gap-2">
                  @for (doc of docsFor(snap); track doc.reference) {
                    <er-button
                      [label]="doc.type + ' (' + doc.reference + ')'"
                      icon="bi-download"
                      variant="secondary"
                      size="md"
                      [attr.data-er-hist-doc-btn]="doc.reference"
                      (clicked)="downloadDoc(doc)"
                    />
                  }
                </div>
                <p class="small text-secondary mt-2 mb-0">
                  All historical downloads are generated locally as read-only HTML snapshots labeled synthetic/simulated.
                </p>
              }
            </div>
          }

          <!-- Cross-Year Refund Link & Empty Category States -->
          <div class="row g-3">
            <div class="col-12 col-md-5">
              <div class="p-3 rounded-3 border bg-light h-100 small" data-er-hist-refund-link>
                <div class="fw-semibold text-dark mb-1">Cross-Year Refund Linkage</div>
                @for (link of refundLinks(); track link.originTransactionId) {
                  <div class="text-secondary">
                    <strong class="text-dark">{{ link.originTransactionId }}</strong>
                    ({{ link.originAssessmentYear }}, {{ formatBdt(link.originAmount) }}, disbursed {{ formatBdt(link.originDisbursedAmount) }})
                    → adjusted once as
                    <strong class="text-dark">{{ link.targetTransactionId }}</strong>
                    ({{ link.targetAssessmentYear }}, {{ formatBdt(link.targetIncludedAmount) }}).
                    Not carried into AY 2026-2027.
                  </div>
                }
              </div>
            </div>
            <div class="col-12 col-md-7">
              <div class="p-3 rounded-3 border bg-light h-100 small" data-er-hist-empty-states>
                <div class="fw-semibold text-dark mb-1">Empty Category States (No Sample Records)</div>
                <div class="d-flex flex-wrap gap-2 mt-2">
                  @for (state of emptyCategoryStates; track state) {
                    <span class="er-hist-empty-chip">{{ state }}</span>
                  }
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <er-confirm-dialog
        [open]="confirmDialogOpen()"
        [centered]="true"
        title="Confirm Previous Net Wealth Autofill"
        [message]="'Apply closing net wealth ' + formatBdt(newYearCfg.previousNetWealthAvailableForExplicitAutofill) + ' from ' + newYearCfg.previousNetWealthAutofillSource + ' (AY 2025-2026) as previous net wealth for AY 2026-2027? No prior-year income, TDS, AIT, or refund credits will be carried over.'"
        confirmLabel="Confirm Autofill (৳ 36,00,000)"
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
        padding: 10px 12px;
        color: #78350f !important;
      }

      .er-hist-autofill {
        background: #f0f9ff;
        border: 1px solid #bae6fd;
        border-radius: 12px;
        padding: 14px 16px;
      }

      .er-hist-year-card {
        border: 1px solid var(--er-border);
        border-radius: 12px;
        padding: 14px 16px;
        background: var(--er-bg-surface);
        transition: border-color 0.15s ease, box-shadow 0.15s ease;
      }

      .er-hist-year-card--active {
        border-color: var(--er-primary, #0b4f8a);
        box-shadow: 0 0 0 2px rgba(11, 79, 138, 0.12);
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
        background: #0b4f8a;
        border-color: #0b4f8a;
        color: #fff;
      }

      .er-hist-group-tile {
        border: 1px solid var(--er-border);
        border-radius: 10px;
        padding: 8px 12px;
        background: var(--er-bg-subtle);
        min-width: 145px;
      }

      .er-hist-empty-chip {
        display: inline-block;
        padding: 4px 10px;
        border-radius: 8px;
        border: 1px solid var(--er-border);
        background: #fff;
        color: var(--er-ink-secondary);
        font-size: 0.78rem;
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
  protected readonly selectedYear = signal<string | null>('2025-2026');
  protected readonly detailTab = signal<'sources' | 'ledger' | 'wealth' | 'docs'>('sources');
  protected readonly confirmDialogOpen = signal<boolean>(false);

  protected readonly newYearCfg = getNewAssessmentYearFixtureConfig();
  protected readonly emptyCategoryStates = getEmptyCategoryStates();

  protected readonly isEligibleDemo = computed(() =>
    isDesignatedIndividualDemoAccount(this.accountSession.session()),
  );

  protected readonly demoAccountLabel = computed(() => {
    const demo = getDesignatedIndividualDemoAccount();
    return `${demo.displayName} · TIN ${demo.tin}`;
  });

  protected readonly snapshots = computed(() =>
    getHistoricalSnapshotsOrdered(this.envelopeState()),
  );

  protected readonly activeSnapshot = computed(() => {
    const yr = this.selectedYear();
    if (!yr) return null;
    return this.snapshots().find((s) => s.assessmentYear === yr) ?? null;
  });

  protected readonly refundLinks = computed(() =>
    getHistoricalRefundLinkage(this.snapshots()),
  );

  protected readonly autofillConfirmation = computed(
    () => this.envelopeState()?.newAssessmentYearAutofill ?? null,
  );

  protected readonly summaryCountsLabel = computed(() => {
    const list = this.snapshots();
    const sources = list.reduce((sum, s) => sum + s.incomeSources.length, 0);
    const txns = list.reduce((sum, s) => sum + s.ledgerTransactions.length, 0);
    const included = list.reduce(
      (sum, s) => sum + s.ledgerTransactions.filter((t) => t.includedAmount > 0).length,
      0,
    );
    return `${list.length} frozen years · ${sources} sources · ${txns} txns (${included} included)`;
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
        this.storageError.set(res.error ?? 'Unable to load historical demo snapshots.');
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
      .filter(([k, v]) => v !== null && v !== undefined && v !== '' && k !== 'originRefundTransactionId' && k !== 'originAssessmentYear' && k !== 'adjustmentTransactionId' && k !== 'adjustedInAssessmentYear')
      .map(([k, v]) => ({
        key: this.humanizeKey(k),
        value: typeof v === 'boolean' ? (v ? 'Yes' : 'No') : typeof v === 'number' ? v.toLocaleString('en-IN') : String(v),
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
    this.toast.show(`Downloaded ${doc.type} (${doc.reference})`, 'success', 'Synthetic local HTML preview.');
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
      `Applied ৳ 36,00,000 from SIM-2025-RETURN to AY 2026-2027 (credits carried: ৳ 0).`,
    );
  }
}
