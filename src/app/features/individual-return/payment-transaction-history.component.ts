import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AccountSessionService } from '../../core/state/account-session.service';
import { LanguageService } from '../../core/state/language.service';
import { ShellStateService } from '../../core/state/shell-state.service';
import { SimulatedPaymentService } from '../../core/state/simulated-payment.service';
import { AppButtonComponent } from '../../shared/components/app-button/app-button.component';
import { PageFrameComponent } from '../../shared/components/page-frame/page-frame.component';
import { RecordRegisterComponent } from '../../shared/components/record-register/record-register.component';
import {
  RegisterColumnDef,
  RegisterRowItem,
  RegisterTabOption,
  filterRegisterRows,
  formatMoreLabel,
  formatRegisterCsv,
  triggerCsvDownload,
} from '../../shared/components/record-register/record-register.rules';
import {
  HistoricalFixtureEnvelope,
  getHistoricalSnapshotsOrdered,
  isDesignatedIndividualDemoAccount,
  seedIndividualHistoricalFixtureForDemo,
} from './individual-historical-fixture.rules';
import {
  UnifiedLedgerRow,
  buildSourceEditUrl,
  buildUnifiedIndividualLedgerRows,
  summarizeUnifiedLedger,
} from './payment-transaction-history.rules';

const HISTORY_COLUMNS: readonly RegisterColumnDef[] = [
  { key: 'event', label: 'Tax head / Source', kind: 'primary', width: 'minmax(220px, 1.75fr)' },
  { key: 'date', label: 'AY & date', kind: 'meta', width: 'minmax(125px, 0.9fr)' },
  { key: 'authority', label: 'Authority', kind: 'text', width: 'minmax(140px, 1fr)', hideBelowLg: true },
  { key: 'document', label: 'Document / Ref', kind: 'text', width: 'minmax(135px, 0.95fr)', hideBelowLg: true },
  { key: 'status', label: 'Status', kind: 'status', width: 'minmax(150px, 1fr)' },
  { key: 'amount', label: 'Included (৳)', kind: 'amount', width: 'minmax(130px, 0.9fr)' },
];

@Component({
  selector: 'er-payment-transaction-history',
  standalone: true,
  imports: [CommonModule, AppButtonComponent, PageFrameComponent, RecordRegisterComponent],
  template: `
    <div class="er-pth" data-er-payment-history-page>
      <er-page-frame
        [title]="i18n.lang() === 'bn' ? 'পেমেন্ট ও লেনদেন ইতিহাস' : 'Payment & Transaction History'"
        [subtitle]="headerSubtitle()"
        [tabs]="accountSession.isCompany() ? [] : bucketTabs()"
        tabsAriaLabel="Filter transactions by group"
        [activeTabId]="bucketTab()"
        tabsMobileSelectId="er-pth-tab-select"
        (tabChange)="bucketTab.set($event)"
      >
        @if (!accountSession.isCompany()) {
          <!-- Compact grouped summary strip (reconciled recognized credits vs liabilities) -->
          <section page-summary class="er-pth-summary" aria-label="Grouped payment and credit totals" data-er-pth-groups>
            <div class="er-pth-stat">
              <span class="er-pth-stat-label">Source tax (TDS)</span>
              <span class="er-pth-stat-val tabular-nums">{{ formatBdt(summary().sourceTaxCredits) }}</span>
            </div>
            <div class="er-pth-stat">
              <span class="er-pth-stat-label">Advance tax (AIT)</span>
              <span class="er-pth-stat-val tabular-nums">{{ formatBdt(summary().advanceTaxCredits) }}</span>
            </div>
            <div class="er-pth-stat">
              <span class="er-pth-stat-label">Tax paid with return</span>
              <span class="er-pth-stat-val tabular-nums">{{ formatBdt(summary().taxPaidWithReturn) }}</span>
            </div>
            <div class="er-pth-stat">
              <span class="er-pth-stat-label">Refund / adjustment</span>
              <span class="er-pth-stat-val tabular-nums">{{ formatBdt(summary().refundAndAdjustments) }}</span>
            </div>
            @if (summary().liabilities > 0) {
              <div class="er-pth-stat is-liability">
                <span class="er-pth-stat-label">Liabilities (not credits)</span>
                <span class="er-pth-stat-val tabular-nums">{{ formatBdt(summary().liabilities) }}</span>
              </div>
            }
          </section>
        }

        @if (accountSession.isCompany()) {
          <section class="er-pth-notice">
            <div>
              <div class="fw-semibold text-dark mb-1">Individual account history</div>
              <p class="small text-secondary mb-0">
                Payment &amp; Transaction History is scoped to Individual eReturn accounts. Company filings remain under Tax Record and Audited Accounts.
              </p>
            </div>
            <er-button
              label="Go to Tax Record"
              icon="bi-folder2-open"
              variant="secondary"
              size="md"
              (clicked)="router.navigate(['/tax-record/return'])"
            />
          </section>
        } @else {
          @if (storageError(); as err) {
            <div class="alert alert-warning small mb-0" role="alert">{{ err }}</div>
          }

          <er-record-register
            title="Transaction register"
            [countLabel]="filteredRegisterRows().length + (filteredRegisterRows().length === 1 ? ' record' : ' records')"
            [columns]="columns"
            [rows]="filteredRegisterRows()"
            [searchable]="true"
            searchPlaceholder="Event, issuer, or reference"
            searchAriaLabel="Search transactions"
            [searchQuery]="searchQuery()"
            [showFilterButton]="true"
            [filterButtonActive]="showFilterPanel() || yearFilter() !== 'all' || statusFilter() !== 'all'"
            filterButtonAriaLabel="Filter by year, draft, or status"
            [exportable]="filteredRegisterRows().length > 0"
            exportAriaLabel="Export transaction history CSV"
            [expandedRowId]="expandedId()"
            emptyTitle="No transactions recorded"
            emptyDescription="Add source tax proofs inside your Individual eReturn forms to see them reconciled here."
            emptyIcon="bi-receipt"
            (searchChange)="searchQuery.set($event)"
            (filterClick)="showFilterPanel.set(!showFilterPanel())"
            (exportClick)="exportCsv()"
            (rowClick)="toggleExpand($event.id)"
          >
            @if (showFilterPanel() || yearFilter() !== 'all' || statusFilter() !== 'all') {
              <div register-notice class="er-pth-filters" data-er-pth-filters>
              <div class="d-flex flex-wrap align-items-end gap-3">
                <div>
                  <label for="er-pth-ay" class="small text-secondary d-block mb-1">Assessment year</label>
                  <select
                    id="er-pth-ay"
                    class="form-select form-select-sm er-pth-select"
                    [value]="yearFilter()"
                    (change)="onYearFilterChange($event)"
                    data-er-pth-ay-filter
                  >
                    <option value="all">All years</option>
                    @for (ay of availableYears(); track ay) {
                      <option [value]="ay">AY {{ ay }}</option>
                    }
                  </select>
                </div>

                @if (draftOptions().length > 1) {
                  <div>
                    <label for="er-pth-draft" class="small text-secondary d-block mb-1">Draft scope</label>
                    <select
                      id="er-pth-draft"
                      class="form-select form-select-sm er-pth-select"
                      [value]="selectedDraftKey()"
                      (change)="onDraftFilterChange($event)"
                      data-er-pth-draft-filter
                    >
                      @for (opt of draftOptions(); track opt.key) {
                        <option [value]="opt.key">{{ opt.label }}</option>
                      }
                    </select>
                  </div>
                }

                <div>
                  <label for="er-pth-status" class="small text-secondary d-block mb-1">Origin / status</label>
                  <select
                    id="er-pth-status"
                    class="form-select form-select-sm er-pth-select"
                    [value]="statusFilter()"
                    (change)="onStatusFilterChange($event)"
                    data-er-pth-status-filter
                  >
                    <option value="all">All records</option>
                    <option value="draft">Current draft</option>
                    <option value="submitted">Submitted</option>
                    <option value="historical">Previous years</option>
                    <option value="excluded">Excluded duplicates</option>
                  </select>
                </div>

                @if (yearFilter() !== 'all' || statusFilter() !== 'all' || searchQuery() || bucketTab() !== 'all') {
                  <button type="button" class="er-pth-reset-btn" (click)="resetFilters()">
                    Reset filters
                  </button>
                }
              </div>
            </div>
          }

          <ng-template #rowDetailTemplate let-row>
            @if (rowById(row.id); as item) {
              <div class="er-pth-detail">
                <div class="er-pth-detail-grid">
                  <div>
                    <span class="er-pth-kv-label">Origin</span>
                    <span class="er-pth-kv-value">{{ item.draftLabel }}</span>
                  </div>
                  <div>
                    <span class="er-pth-kv-label">Reference</span>
                    <span class="er-pth-kv-value tabular-nums">{{ item.reference }}</span>
                  </div>
                  <div>
                    <span class="er-pth-kv-label">Declared / claimed</span>
                    <span class="er-pth-kv-value tabular-nums">{{ formatOptionalBdt(item.declaredAmount) }}</span>
                  </div>
                  <div>
                    <span class="er-pth-kv-label">Document amount</span>
                    <span class="er-pth-kv-value tabular-nums">{{ formatOptionalBdt(item.documentAmount) }}</span>
                  </div>
                  <div>
                    <span class="er-pth-kv-label">Available</span>
                    <span class="er-pth-kv-value tabular-nums">{{ formatOptionalBdt(item.availableAmount) }}</span>
                  </div>
                  <div>
                    <span class="er-pth-kv-label">Recognized credit</span>
                    <span class="er-pth-kv-value tabular-nums fw-semibold">{{ formatOptionalBdt(item.includedAmount) }}</span>
                  </div>
                </div>

                @if (detailEntries(item.details).length > 0) {
                  <div class="er-pth-extra">
                    @for (entry of detailEntries(item.details); track entry[0]) {
                      <span><strong>{{ entry[0] }}:</strong> {{ entry[1] }}</span>
                    }
                  </div>
                }

                @if (sourceEditHref(item); as href) {
                  <div class="mt-3 pt-2 border-top d-flex align-items-center justify-content-end">
                    <a class="er-pth-edit-link" [href]="href" [attr.data-er-pth-edit-source]="item.id">
                      <i class="bi bi-pencil" aria-hidden="true"></i>
                      Edit at source
                    </a>
                  </div>
                }
              </div>
            }
          </ng-template>
        </er-record-register>
      }
      </er-page-frame>
    </div>
  `,
  styles: [`
    .er-pth {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }

    .er-pth-notice {
      background: var(--er-bg-surface);
      border: 1px solid var(--er-border);
      border-radius: 16px;
      padding: 18px 20px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
    }

    .er-pth-summary {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
      gap: 10px;
    }

    .er-pth-stat {
      background: var(--er-bg-surface);
      border: 1px solid var(--er-border);
      border-radius: var(--er-radius-md);
      padding: 0.85rem 1.1rem;
      box-shadow: var(--er-shadow-xs);
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
      min-width: 0;

      &.is-liability {
        border-color: var(--er-danger-border, #f5c2c7);
        background: var(--er-danger-bg);
      }
    }

    .er-pth-stat-label {
      font-size: var(--er-fs-sm);
      color: var(--er-ink-muted);
      font-weight: var(--er-fw-regular);
    }

    .er-pth-stat-val {
      font-size: var(--er-fs-base);
      font-weight: var(--er-fw-semibold);
      color: var(--er-ink);
      font-variant-numeric: tabular-nums;
    }

    .er-pth-filters {
      background: var(--er-bg-surface);
      border: 1px solid var(--er-border);
      border-radius: var(--er-radius-md);
      padding: 0.85rem 1.15rem;
      box-shadow: var(--er-shadow-xs);
    }

    .er-pth-select {
      min-width: 170px;
      border-radius: 9px;
      border-color: var(--er-border);
    }

    .er-pth-reset-btn {
      appearance: none;
      border: 0;
      background: transparent;
      color: var(--er-primary);
      font-size: 0.82rem;
      font-weight: var(--er-fw-medium);
      padding: 6px 4px;
      cursor: pointer;

      &:hover {
        text-decoration: underline;
      }
    }

    .er-pth-provenance {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font-size: 0.82rem;
      color: var(--er-ink-muted);
    }

    .er-pth-detail {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .er-pth-detail-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 10px 14px;
    }

    .er-pth-kv-label {
      display: block;
      font-size: 0.74rem;
      color: var(--er-ink-muted);
    }

    .er-pth-kv-value {
      display: block;
      font-size: 0.86rem;
      color: var(--er-ink);
      word-break: break-word;
    }

    .er-pth-extra {
      display: flex;
      flex-wrap: wrap;
      gap: 6px 14px;
      font-size: 0.8rem;
      color: var(--er-ink-secondary);
      padding-top: 8px;
      border-top: 1px solid var(--er-border);
    }

    .er-pth-edit-link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 0.84rem;
      font-weight: var(--er-fw-medium);
      color: var(--er-primary);
      text-decoration: none;

      &:hover {
        text-decoration: underline;
      }
    }
  `],
})
export class PaymentTransactionHistoryComponent {
  protected readonly accountSession = inject(AccountSessionService);
  protected readonly shell = inject(ShellStateService);
  protected readonly i18n = inject(LanguageService);
  protected readonly router = inject(Router);
  private readonly simulatedPayment = inject(SimulatedPaymentService);

  protected readonly columns = HISTORY_COLUMNS;
  private readonly envelopeState = signal<HistoricalFixtureEnvelope | null>(null);
  protected readonly storageError = signal<string | null>(null);

  protected readonly bucketTab = signal<string>('all');
  protected readonly searchQuery = signal<string>('');
  protected readonly yearFilter = signal<string>('all');
  protected readonly statusFilter = signal<string>('all');
  protected readonly selectedDraftKey = signal<string>('all');
  protected readonly showFilterPanel = signal<boolean>(false);
  protected readonly expandedId = signal<string | null>(null);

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
        this.storageError.set(res.error ?? 'Unable to load historical transaction records.');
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

  protected readonly headerSubtitle = computed(() => {
    const tin = this.accountSession.activeIndividualTin();
    return tin
      ? `Tax payment and credit ledger · TIN ${tin}`
      : 'Tax payment and credit ledger';
  });

  private readonly historicalSnapshots = computed(() => {
    const env = this.envelopeState();
    return env ? getHistoricalSnapshotsOrdered(env) : [];
  });

  private readonly unifiedResult = computed(() =>
    buildUnifiedIndividualLedgerRows({
      storage: this.getStorage(),
      activeTin: this.accountSession.activeIndividualTin(),
      historicalSnapshots: this.historicalSnapshots(),
      submittedRecords: this.simulatedPayment.listAllRecords(),
      selectedDraftKey: this.selectedDraftKey(),
      selectedAssessmentYear: this.yearFilter() === 'all' ? this.shell.selectedAssessmentYear() : this.yearFilter(),
    }),
  );

  protected readonly draftOptions = computed(() => this.unifiedResult().draftOptions);
  private readonly allUnifiedRows = computed(() => this.unifiedResult().rows);

  protected readonly availableYears = computed(() => {
    const years = new Set<string>([this.shell.selectedAssessmentYear()]);
    for (const r of this.allUnifiedRows()) {
      years.add(r.assessmentYear);
    }
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  });

  private readonly contextFilteredRows = computed<readonly UnifiedLedgerRow[]>(() => {
    const ay = this.yearFilter();
    const st = this.statusFilter();
    return this.allUnifiedRows().filter((row) => {
      if (ay !== 'all' && row.assessmentYear !== ay) return false;
      if (st === 'draft' && row.origin !== 'draft') return false;
      if (st === 'submitted' && row.origin !== 'submitted') return false;
      if (st === 'historical' && row.origin !== 'historical') return false;
      if (st === 'excluded' && !row.isDuplicateExcluded) return false;
      return true;
    });
  });

  protected readonly summary = computed(() => summarizeUnifiedLedger(this.contextFilteredRows()));
  protected readonly hasSampleRows = computed(() => this.contextFilteredRows().some((r) => r.isSample));

  protected readonly bucketTabs = computed<readonly RegisterTabOption[]>(() => {
    const rows = this.contextFilteredRows();
    const count = (fn: (r: UnifiedLedgerRow) => boolean) => rows.filter(fn).length;
    const tabs: RegisterTabOption[] = [
      { id: 'all', label: 'All', count: rows.length },
      { id: 'source', label: 'TDS / withholding', count: count((r) => r.bucket === 'source') },
      { id: 'ait', label: 'Advance tax', count: count((r) => r.bucket === 'ait') },
      { id: 'return', label: 'Payments', count: count((r) => r.bucket === 'return') },
      { id: 'refund-carry', label: 'Refunds & adj.', count: count((r) => r.bucket === 'refund' || r.bucket === 'carry') },
    ];
    const liabCount = count((r) => r.bucket === 'liability' || r.bucket === 'unverified');
    if (liabCount > 0) {
      tabs.push({ id: 'liability', label: 'Liabilities', count: liabCount });
    }
    return tabs;
  });

  private readonly registerRows = computed<readonly RegisterRowItem[]>(() =>
    this.contextFilteredRows().map((row) => {
      const filterKey =
        row.bucket === 'refund' || row.bucket === 'carry'
          ? 'refund-carry'
          : row.bucket === 'unverified'
            ? 'liability'
            : row.bucket;
      return {
        id: row.id,
        filterKey,
        testId: row.id,
        searchText: [row.item, row.category, row.authority, row.reference, row.assessmentYear, row.status].join(' '),
        cells: {
          event: {
            title: row.item.replace(/\s*·\s*source-tax document$/i, ' · Source tax document'),
            subtitle: row.category,
            moreLabel: formatMoreLabel(Object.keys(row.details).length) || 'View details',
            meta: row.reference,
            truncateMeta: true,
          },
          date: {
            title: `AY ${row.assessmentYear}`,
            subtitle: row.date || '—',
          },
          authority: { title: row.authority },
          document: {
            title: row.documentType,
            subtitle: row.origin === 'draft' ? 'Current draft' : row.origin === 'submitted' ? 'Submitted' : 'Historical',
          },
          status: {
            title: row.status,
            tone: row.statusTone,
          },
          amount: {
            title: this.formatOptionalBdt(row.bucket === 'liability' ? row.declaredAmount : row.includedAmount),
            qualifier:
              row.bucket === 'liability'
                ? 'Liability'
                : row.bucket === 'refund'
                  ? 'Refund'
                  : row.bucket === 'carry'
                    ? 'Adjustment'
                    : row.isDuplicateExcluded
                      ? 'Excluded'
                      : 'Credit',
            tone: row.bucket === 'liability' ? 'danger' : row.bucket === 'refund' ? 'success' : undefined,
          },
        },
      };
    }),
  );

  protected readonly filteredRegisterRows = computed(() =>
    filterRegisterRows(this.registerRows(), this.bucketTab(), this.searchQuery()),
  );

  protected rowById(id: string): UnifiedLedgerRow | null {
    return this.allUnifiedRows().find((r) => r.id === id) ?? null;
  }

  protected toggleExpand(id: string): void {
    this.expandedId.set(this.expandedId() === id ? null : id);
  }

  protected onYearFilterChange(event: Event): void {
    this.yearFilter.set((event.target as HTMLSelectElement).value);
    this.selectedDraftKey.set('all');
  }

  protected onDraftFilterChange(event: Event): void {
    this.selectedDraftKey.set((event.target as HTMLSelectElement).value);
  }

  protected onStatusFilterChange(event: Event): void {
    this.statusFilter.set((event.target as HTMLSelectElement).value);
  }

  protected resetFilters(): void {
    this.yearFilter.set('all');
    this.statusFilter.set('all');
    this.bucketTab.set('all');
    this.searchQuery.set('');
  }

  protected detailEntries(details: Readonly<Record<string, string>>): readonly [string, string][] {
    return Object.entries(details);
  }

  protected sourceEditHref(row: UnifiedLedgerRow): string | null {
    if (typeof window === 'undefined' || !document?.baseURI) {
      return null;
    }
    return buildSourceEditUrl(document.baseURI, row, this.accountSession.activeIndividualTin());
  }

  protected formatBdt(amount: number): string {
    return `৳ ${Math.round(amount).toLocaleString('en-IN')}`;
  }

  protected formatOptionalBdt(amount: number | null): string {
    return amount === null ? '—' : this.formatBdt(amount);
  }

  protected exportCsv(): void {
    const csv = formatRegisterCsv(this.columns, this.filteredRegisterRows());
    triggerCsvDownload('payment-transaction-history.csv', csv);
  }
}
