import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { AccountSessionService } from '../../core/state/account-session.service';
import { ToastService } from '../../core/state/toast.service';
import { AppButtonComponent } from '../../shared/components/app-button/app-button.component';
import { RecordRegisterComponent } from '../../shared/components/record-register/record-register.component';
import {
  RegisterColumnDef,
  RegisterFilterField,
  RegisterFilterValues,
  RegisterRowItem,
  formatRegisterCsv,
  triggerCsvDownload,
} from '../../shared/components/record-register/record-register.rules';
import {
  HistoricalFixtureEnvelope,
  HistoricalReturnSnapshot,
  buildHistoricalSimulatedDocuments,
  cleanHistoricalDisplayLabel,
  getDesignatedIndividualDemoAccount,
  getHistoricalLedgerGroupSummary,
  getHistoricalSnapshotsOrdered,
  isDesignatedIndividualDemoAccount,
  seedIndividualHistoricalFixtureForDemo,
  triggerHistoricalDocumentDownload,
} from './individual-historical-fixture.rules';

const RETURN_HISTORY_COLUMNS: readonly RegisterColumnDef[] = [
  { key: 'return', label: 'Return / AY', kind: 'primary', width: 'minmax(175px, 1.35fr)' },
  { key: 'date', label: 'Submitted', kind: 'meta', width: 'minmax(115px, 0.9fr)' },
  { key: 'gross', label: 'Gross income', kind: 'text', align: 'end', width: 'minmax(110px, 0.85fr)', tabular: true },
  { key: 'tax', label: 'Net tax', kind: 'text', align: 'end', width: 'minmax(100px, 0.78fr)', tabular: true, hideBelowLg: true },
  { key: 'credits', label: 'Credits', kind: 'text', align: 'end', width: 'minmax(100px, 0.78fr)', tabular: true, hideBelowLg: true },
  { key: 'wealth', label: 'Closing wealth', kind: 'text', align: 'end', width: 'minmax(118px, 0.9fr)', tabular: true },
  { key: 'settlement', label: 'Settlement', kind: 'amount', width: 'minmax(115px, 0.85fr)' },
  { key: 'action', label: 'Action', kind: 'action', align: 'end', width: '96px' },
];

@Component({
  selector: 'er-individual-historical-section',
  standalone: true,
  imports: [
    CommonModule,
    AppButtonComponent,
    RecordRegisterComponent,
  ],
  template: `
    @if (isEligibleDemo()) {
      <div class="er-hist-stack" data-er-historical-demo-section>
        @if (storageError(); as err) {
          <div class="alert alert-warning small mb-0" role="alert">{{ err }}</div>
        }

        <!-- Return History Register with inline AY 2026-2027 wealth autofill & expandable return breakdown -->
        <er-record-register
          title="Return history"
          [countLabel]="filteredSnapshots().length + (filteredSnapshots().length === 1 ? ' return' : ' returns')"
          [columns]="returnColumns"
          [rows]="returnHistoryRows()"
          [searchable]="true"
          searchPlaceholder="Search year, filing type, or ID"
          searchAriaLabel="Search return history"
          [searchQuery]="searchQuery()"
          [filters]="historyFilterFields()"
          [filterValues]="historyFilterValues()"
          filterButtonAriaLabel="Filter return history by year or settlement"
          filterPanelTestId="historical-filters"
          [expandedRowId]="selectedYear()"
          [exportable]="true"
          exportAriaLabel="Export return history CSV"
          emptyTitle="No historical returns match"
          emptyDescription="Try clearing your search or selecting All years."
          emptyIcon="fi-rr-folder"
          (searchChange)="searchQuery.set($event)"
          (filtersApply)="onFiltersApply($event)"
          (filtersReset)="resetFilters()"
          (exportClick)="exportReturnsCsv()"
          (rowAction)="toggleYear($event.id)"
          (rowClick)="toggleYear($event.id)"
        >

          <ng-template #rowDetailTemplate let-row>
            @if (snapshotByYear(row.id); as snap) {
              <div class="er-hist-detail" [attr.data-er-hist-detail]="snap.assessmentYear">
                <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                  <div>
                    <h3 class="er-hist-detail-title mb-0">
                      Return details · AY {{ snap.assessmentYear }}
                    </h3>
                    <div class="small text-secondary" data-er-hist-assessment-meta>
                      {{ snap.returnId }} · {{ snap.incomePeriod.from }} to {{ snap.incomePeriod.to }} · {{ snap.filingType }} · {{ snap.assessment.residency }}
                    </div>
                  </div>
                  <div class="er-hist-subtabs" role="tablist" aria-label="Return detail sections">
                    <button
                      type="button"
                      class="er-hist-subtab"
                      [class.active]="detailTab() === 'sources'"
                      role="tab"
                      [attr.aria-selected]="detailTab() === 'sources'"
                      (click)="detailTab.set('sources')"
                    >
                      Income sources ({{ snap.incomeSources.length }})
                    </button>
                    <button
                      type="button"
                      class="er-hist-subtab"
                      [class.active]="detailTab() === 'ledger'"
                      role="tab"
                      [attr.aria-selected]="detailTab() === 'ledger'"
                      (click)="detailTab.set('ledger')"
                    >
                      Transactions ({{ snap.ledgerTransactions.length }})
                    </button>
                    <button
                      type="button"
                      class="er-hist-subtab"
                      [class.active]="detailTab() === 'wealth'"
                      role="tab"
                      [attr.aria-selected]="detailTab() === 'wealth'"
                      (click)="detailTab.set('wealth')"
                    >
                      Wealth &amp; tax
                    </button>
                    <button
                      type="button"
                      class="er-hist-subtab"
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
                  <div class="table-responsive er-hist-inner-table-wrap">
                    <table class="table table-sm align-middle mb-0 small er-hist-inner-table">
                      <thead>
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
                            <td class="text-nowrap fw-medium tabular-nums">{{ src.sourceId }}</td>
                            <td>{{ src.head }}</td>
                            <td>
                              <div class="fw-medium text-dark">{{ cleanLabel(src.label) }}</div>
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
                      <tfoot>
                        <tr class="fw-semibold">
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
                  <div class="er-hist-group-strip mb-3">
                    @for (grp of ledgerGroupsFor(snap); track grp.group) {
                      <div class="er-hist-group-item">
                        <div class="small text-secondary">{{ grp.group }}</div>
                        <div class="fw-semibold text-dark tabular-nums">{{ formatBdt(grp.includedTotal) }}</div>
                        <div class="small text-secondary">{{ grp.includedCount }}/{{ grp.count }} included</div>
                      </div>
                    }
                  </div>

                  <div class="table-responsive er-hist-inner-table-wrap">
                    <table class="table table-sm align-middle mb-0 small er-hist-inner-table">
                      <thead>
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
                            <td class="text-nowrap fw-medium tabular-nums">{{ txn.transactionId }}</td>
                            <td class="text-nowrap tabular-nums">{{ txn.transactionDate }}</td>
                            <td>
                              <div class="fw-medium text-dark">{{ cleanLabel(txn.category) }}</div>
                              <div class="text-secondary">{{ cleanLabel(txn.group) }} · {{ cleanLabel(txn.authority) }}</div>
                              @if (detailPairs(txn.details).length > 0) {
                                <div class="text-secondary mt-1">{{ detailSummaryText(txn.details) }}</div>
                              }
                            </td>
                            <td>
                              <div>{{ cleanLabel(txn.documentType) }}</div>
                              <div class="text-secondary text-nowrap tabular-nums">{{ txn.reference }}</div>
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
                              <div>{{ cleanLabel(txn.status) }}</div>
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
                  <div class="er-hist-wealth-grid small">
                    <div class="er-hist-wealth-col">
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
                    <div class="er-hist-wealth-col">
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
                    <div class="er-hist-wealth-col">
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
                } @else {
                  <div class="d-flex flex-wrap gap-2">
                    @for (doc of docsFor(snap); track doc.reference) {
                      <er-button
                        [label]="doc.type"
                        icon="fi-rr-download"
                        variant="secondary"
                        size="md"
                        [attr.data-er-hist-doc-btn]="doc.reference"
                        (clicked)="downloadDoc(doc)"
                      />
                    }
                  </div>
                }
              </div>
            }
          </ng-template>
        </er-record-register>
      </div>
    } @else {
      <er-record-register
        title="Return history"
        countLabel="0 returns"
        [columns]="returnColumns"
        [rows]="[]"
        emptyTitle="No filed returns yet"
        emptyIcon="fi-rr-folder"
      />
    }
  `,
  styles: [
    `
      .er-hist-stack {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }

      .er-hist-provenance {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        font-size: 0.82rem;
        color: var(--er-ink-muted);

        .fi {
          color: var(--er-primary);
          font-size: 0.9rem;
        }
      }

      .er-hist-select {
        width: auto;
        min-width: 132px;
        border-radius: 8px;
        border-color: var(--er-border);
      }

      .tabular-nums {
        font-variant-numeric: tabular-nums;
      }

      .er-hist-detail-title {
        font-size: 0.96rem;
        font-weight: var(--er-fw-semibold);
        color: var(--er-ink);
      }

      .er-hist-subtabs {
        display: inline-flex;
        flex-wrap: wrap;
        gap: 4px;
        padding: 3px;
        border-radius: 10px;
        background: var(--er-bg-surface);
        border: 1px solid var(--er-border);
      }

      .er-hist-subtab {
        appearance: none;
        border: 0;
        background: transparent;
        color: var(--er-ink-secondary);
        font-size: 0.78rem;
        font-weight: var(--er-fw-medium);
        padding: 6px 11px;
        border-radius: 7px;
        cursor: pointer;
        transition: background-color 0.14s ease, color 0.14s ease;

        &:hover:not(.active) {
          background: var(--er-bg-subtle);
          color: var(--er-ink);
        }

        &.active {
          background: var(--er-primary-soft);
          color: var(--er-primary-dark);
          font-weight: var(--er-fw-semibold);
        }
      }

      .er-hist-inner-table-wrap {
        background: var(--er-bg-surface);
        border: 1px solid var(--er-border);
        border-radius: 10px;
        overflow-x: auto;
      }

      .er-hist-inner-table {
        thead th {
          background: var(--er-bg-subtle);
          color: var(--er-ink-muted);
          font-weight: var(--er-fw-medium);
          border-bottom: 1px solid var(--er-border);
          padding: 9px 12px;
          white-space: nowrap;
        }

        tbody td {
          padding: 10px 12px;
          border-color: var(--er-border);
        }

        tbody tr:last-child td {
          border-bottom: 0;
        }

        tfoot td {
          background: var(--er-bg-subtle);
          border-top: 1px solid var(--er-border);
          border-bottom: 0;
          padding: 9px 12px;
        }
      }

      .er-hist-group-strip {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        gap: 8px;
      }

      .er-hist-group-item {
        background: var(--er-bg-surface);
        border: 1px solid var(--er-border);
        border-radius: 10px;
        padding: 10px 12px;
      }

      .er-hist-wealth-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 16px;
        background: var(--er-bg-surface);
        border: 1px solid var(--er-border);
        border-radius: 12px;
        padding: 16px;
      }

      .er-hist-wealth-col + .er-hist-wealth-col {
        border-left: 1px solid var(--er-border);
        padding-left: 16px;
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

      @media (max-width: 1024px) {
        .er-hist-wealth-grid {
          grid-template-columns: 1fr;
          gap: 14px;
        }

        .er-hist-wealth-col + .er-hist-wealth-col {
          border-left: 0;
          border-top: 1px solid var(--er-border);
          padding-left: 0;
          padding-top: 14px;
        }
      }

      @media (max-width: 760px) {
        .er-hist-subtabs {
          width: 100%;
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        .er-hist-subtab {
          text-align: center;
          min-height: 38px;
        }
      }
    `,
  ],
})
export class IndividualHistoricalSectionComponent {
  private readonly accountSession = inject(AccountSessionService);
  private readonly toast = inject(ToastService);

  private readonly envelopeState = signal<HistoricalFixtureEnvelope | null>(null);
  protected readonly storageError = signal<string | null>(null);
  protected readonly searchQuery = signal<string>('');
  protected readonly yearFilter = signal<string>('all');
  protected readonly settlementFilter = signal<'all' | 'refund' | 'paid'>('all');
  protected readonly selectedYear = signal<string | null>(null);
  protected readonly detailTab = signal<'sources' | 'ledger' | 'wealth' | 'docs'>('sources');

  protected readonly returnColumns = RETURN_HISTORY_COLUMNS;

  protected readonly isEligibleDemo = computed(() =>
    isDesignatedIndividualDemoAccount(this.accountSession.session()),
  );

  protected readonly snapshots = computed(() =>
    getHistoricalSnapshotsOrdered(this.envelopeState()),
  );

  protected readonly historyFilterFields = computed<readonly RegisterFilterField[]>(() => [
    {
      id: 'year',
      label: 'Assessment year',
      testId: 'hist-ay-filter',
      options: [
        { value: 'all', label: 'All years' },
        ...this.snapshots().map((snap) => ({
          value: snap.assessmentYear,
          label: `AY ${snap.assessmentYear}`,
        })),
      ],
    },
    {
      id: 'settlement',
      label: 'Settlement',
      testId: 'hist-settlement-filter',
      options: [
        { value: 'all', label: 'All outcomes' },
        { value: 'refund', label: 'Refund' },
        { value: 'paid', label: 'Tax paid' },
      ],
    },
  ]);

  protected readonly historyFilterValues = computed<RegisterFilterValues>(() => ({
    year: this.yearFilter(),
    settlement: this.settlementFilter(),
  }));

  protected readonly filteredSnapshots = computed(() => {
    const filter = this.yearFilter();
    const settlement = this.settlementFilter();
    const needle = this.searchQuery().trim().toLowerCase();
    return this.snapshots().filter((s) => {
      if (filter !== 'all' && s.assessmentYear !== filter) return false;
      const isRefund = s.taxSummary.refundAtSubmission > 0;
      if (settlement === 'refund' && !isRefund) return false;
      if (settlement === 'paid' && isRefund) return false;
      if (!needle) return true;
      const text = `${s.assessmentYear} ${s.returnId} ${s.filingType} ${s.assessment.residency}`.toLowerCase();
      return text.includes(needle);
    });
  });


  protected readonly returnHistoryRows = computed<readonly RegisterRowItem[]>(() =>
    this.filteredSnapshots().map((snap) => {
      const isExpanded = this.selectedYear() === snap.assessmentYear;
      const isRefund = snap.taxSummary.refundAtSubmission > 0;
      return {
        id: snap.assessmentYear,
        active: isExpanded,
        testId: snap.assessmentYear,
        cells: {
          return: {
            title: `AY ${snap.assessmentYear}`,
            subtitle: `${snap.filingType} · ${snap.assessment.residency}`,
            meta: snap.returnId,
          },
          date: {
            title: this.formatShortDate(snap.submissionDate),
            subtitle: `${snap.incomePeriod.from.slice(0, 4)}–${snap.incomePeriod.to.slice(0, 4)}`,
          },
          gross: { title: this.formatBdt(snap.incomeSummary.grossIncome) },
          tax: { title: this.formatBdt(snap.taxSummary.netTaxLiability) },
          credits: { title: this.formatBdt(snap.taxSummary.creditsBeforeSettlement) },
          wealth: { title: this.formatBdt(snap.wealthSnapshot.netWealth) },
          settlement: {
            title: isRefund
              ? this.formatBdt(snap.taxSummary.refundAtSubmission)
              : this.formatBdt(snap.taxSummary.taxPaidWithReturn),
            qualifier: isRefund ? 'Refund' : 'Paid',
            tone: isRefund ? 'success' : undefined,
          },
          action: {
            actionLabel: isExpanded ? 'Hide' : 'Details',
            actionActive: isExpanded,
            actionTestId: snap.assessmentYear,
          },
        },
      };
    }),
  );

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

  protected formatShortDate(iso: string): string {
    if (!iso) return '—';
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
    if (!match) return iso;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'];
    const month = months[Number(match[2]) - 1] ?? match[2];
    return `${Number(match[3])} ${month} ${match[1]}`;
  }

  protected onFiltersApply(values: Record<string, string>): void {
    const nextYear = values['year'] || 'all';
    const nextSettlement = (values['settlement'] || 'all') as 'all' | 'refund' | 'paid';
    this.yearFilter.set(nextYear);
    this.settlementFilter.set(nextSettlement);
    if (nextYear !== 'all') {
      this.selectedYear.set(nextYear);
    } else {
      this.selectedYear.set(null);
    }
  }

  protected resetFilters(): void {
    this.yearFilter.set('all');
    this.settlementFilter.set('all');
    this.searchQuery.set('');
    this.selectedYear.set(null);
  }

  protected snapshotByYear(year: string): HistoricalReturnSnapshot | undefined {
    return this.filteredSnapshots().find((s) => s.assessmentYear === year);
  }

  protected exportReturnsCsv(): void {
    const csv = formatRegisterCsv(this.returnColumns, this.returnHistoryRows());
    triggerCsvDownload(`return-history-${this.yearFilter()}.csv`, csv);
    this.toast.show('Exported return history CSV', 'success');
  }

  protected formatBdt(value: number): string {
    const safe = Number.isFinite(value) ? Math.round(value) : 0;
    return `৳ ${safe.toLocaleString('en-IN')}`;
  }

  protected cleanLabel(value: string | null | undefined): string {
    return cleanHistoricalDisplayLabel(value);
  }

  protected humanizeKey(key: string): string {
    return cleanHistoricalDisplayLabel(
      key
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/[_-]+/g, ' ')
        .replace(/^./, (c) => c.toUpperCase()),
    );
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
              : cleanHistoricalDisplayLabel(String(v)),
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
    this.toast.show(`Downloaded ${doc.type}`, 'success', 'Document downloaded.');
  }
}
