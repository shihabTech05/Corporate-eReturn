import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { buildIndividualRegularLandingUrl } from './individual-assessment-modal/individual-assessment-modal.rules';
import { REGULAR_RETURN_PROTOTYPE_FILE } from '../entry/service-selection/regular-return-prototype-url.rules';
import { ADVANCE_TAX_CATEGORIES, LEDGER_SECTIONS, SOURCE_TAX_CATEGORIES, ledgerCategoryOptions, ledgerSectionLabel, matchesLedgerSection, resolveLedgerSection, scopeLedgerSectionRows } from './ledger-navigation.rules';
import type { LedgerSection } from './ledger-navigation.rules';
import { AccountSessionService } from '../../core/state/account-session.service';
import { LanguageService } from '../../core/state/language.service';
import { ShellStateService } from '../../core/state/shell-state.service';
import { SimulatedPaymentService } from '../../core/state/simulated-payment.service';
import { AppButtonComponent } from '../../shared/components/app-button/app-button.component';
import { PageFrameComponent } from '../../shared/components/page-frame/page-frame.component';
import { RecordRegisterComponent } from '../../shared/components/record-register/record-register.component';
import {
  RegisterColumnDef,
  RegisterFilterField,
  RegisterFilterValues,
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
  imports: [CommonModule, FormsModule, AppButtonComponent, PageFrameComponent, RecordRegisterComponent, RouterLink],
  template: `
    <div class="er-pth" data-er-payment-history-page>
      <er-page-frame
        [title]="sectionTitle()"
        [subtitle]="headerSubtitle()"
        [tabs]="!accountSession.isCompany() && isHistory() ? bucketTabs() : []"
        tabsAriaLabel="Filter transactions by group"
        [activeTabId]="bucketTab()"
        tabsMobileSelectId="er-pth-tab-select"
        (tabChange)="bucketTab.set($event)"
      >

        @if (!accountSession.isCompany() && isHistory()) {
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
            icon="fi-rr-folder-open"
            variant="secondary"
            size="md"
            (clicked)="router.navigate(['/tax-record/return'])"
          />
        </section>
      } @else {
        @if (storageError(); as err) {
          <div class="alert alert-warning small mb-3" role="alert">{{ err }}</div>
        }

        @if (!isHistory()) {
          @if (section() === 'status') {
            <div data-er-ledger-scope>
              <er-record-register
                [title]="text('Tax payment status', 'কর পরিশোধের অবস্থা')"
                [countLabel]="filteredStatusLines().length + (i18n.isBangla() ? ' টি লাইন' : filteredStatusLines().length === 1 ? ' line' : ' lines')"
                [searchable]="true"
                [searchPlaceholder]="text('Search tax head', 'কর খাত খুঁজুন')"
                [searchAriaLabel]="text('Search status lines', 'স্ট্যাটাস লাইন খুঁজুন')"
                [searchQuery]="searchQuery()"
                [filters]="activeFilterFields()"
                [filterValues]="activeFilterValues()"
                [filterButtonAriaLabel]="text('Filter by year, draft, or category', 'করবর্ষ, খসড়া বা ধরন অনুযায়ী ফিল্টার করুন')"
                [applyFilterLabel]="text('Apply filters', 'ফিল্টার প্রয়োগ করুন')"
                [resetFilterLabel]="text('Reset', 'রিসেট')"
                [clearSearchAriaLabel]="text('Clear search', 'অনুসন্ধান মুছুন')"
                [isBangla]="i18n.isBangla()"
                filterPanelTestId="ledger-status-filters"
                [customBody]="true"
                (searchChange)="searchQuery.set($event)"
                (filtersApply)="onFiltersApply($event)"
                (filtersReset)="resetFilters()"
              >
                <section register-body class="er-pth-status-card" aria-label="Tax Payment Status" data-er-ledger-status>
                  <div class="table-responsive">
                    <table class="table align-middle mb-0">
                      <thead><tr>
                        <th>{{ text('Tax / adjustment', 'কর / সমন্বয়') }}</th>
                        <th class="text-end text-nowrap">{{ text('Recognized (৳)', 'স্বীকৃত (৳)') }}</th>
                        <th><span class="visually-hidden">{{ text('Details', 'বিবরণ') }}</span></th>
                      </tr></thead>
                      <tbody>
                        @for (line of filteredStatusLines(); track line.id) {
                          <tr>
                            <td [class.fw-semibold]="!line.category" [class.ps-4]="!!line.category">{{ line.label }}</td>
                            <td class="text-end tabular-nums">{{ line.liability ? formatBdt(line.liability) : formatBdt(line.credit) }}
                              @if (line.section === 'environmental-surcharge') { <span class="d-block small text-secondary">{{ text('Liability only', 'শুধু দায়') }}</span> }
                            </td>
                            <td class="text-end"><a class="er-pth-edit-link" [routerLink]="['/ledger', line.section]" [queryParams]="line.category ? { category: line.category, ay: scopeYear(), draft: selectedDraftKey() } : { ay: scopeYear(), draft: selectedDraftKey() }">{{ text('Details', 'বিবরণ') }}</a></td>
                          </tr>
                        }
                      </tbody>
                      <tfoot><tr class="fw-semibold"><td>{{ text('Total recognized credits', 'মোট স্বীকৃত কর ক্রেডিট') }}</td><td data-er-ledger-status-total class="text-end tabular-nums">{{ formatBdt(summary().totalRecognizedCredits) }}</td><td></td></tr></tfoot>
                    </table>
                  </div>
                </section>
                @if (editorHref('payment'); as href) {
                  <div register-footer class="d-flex justify-content-end pt-1">
                    <a [href]="href" class="btn btn-er-secondary er-btn--md d-inline-flex align-items-center justify-content-center gap-2 text-decoration-none">{{ text('Open Tax & Payment', 'কর ও পরিশোধ খুলুন') }}</a>
                  </div>
                }
              </er-record-register>
            </div>
          } @else {
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <div class="er-pth-stat">
                <span class="er-pth-stat-label">{{ text('Recognized credit', 'স্বীকৃত কর ক্রেডিট') }}</span>
                <span class="er-pth-stat-val">{{ formatBdt(summary().totalRecognizedCredits) }}</span>
              </div>
              @if (summary().liabilities > 0) {
                <div class="er-pth-stat is-liability">
                  <span class="er-pth-stat-label">{{ text('Liability, not credit', 'দায়, ক্রেডিট নয়') }}</span>
                  <span class="er-pth-stat-val">{{ formatBdt(summary().liabilities) }}</span>
                </div>
              }
              <div class="d-flex flex-wrap gap-2">
                @if (showIncomeEditor() && editorHref('income'); as href) {
                  <a class="btn btn-er-secondary er-btn--md d-inline-flex align-items-center justify-content-center gap-2 text-decoration-none" [href]="href" data-er-ledger-income-editor>{{ text('Open income declarations', 'আয়ের বিবরণ খুলুন') }}</a>
                }
                @if (showPaymentEditor() && editorHref('payment'); as href) {
                  <a class="btn btn-er-secondary er-btn--md d-inline-flex align-items-center justify-content-center gap-2 text-decoration-none" [href]="href" data-er-ledger-payment-editor>{{ text('Open Tax & Payment', 'কর ও পরিশোধ খুলুন') }}</a>
                }
                @if (!selectedDraft() && !contextFilteredRows().length) {
                  <a routerLink="/home" class="btn btn-er-secondary er-btn--md d-inline-flex align-items-center justify-content-center gap-2 text-decoration-none">{{ text('Go to Home', 'হোমে যান') }}</a>
                }
              </div>
            </div>
          }
        }
        @if (section() !== 'status') {
        <er-record-register
          [title]="text('Transaction register', 'লেনদেন তালিকা')"
          [countLabel]="filteredRegisterRows().length + (i18n.isBangla() ? ' টি রেকর্ড' : filteredRegisterRows().length === 1 ? ' record' : ' records')"
          [columns]="columns()"
          [rows]="filteredRegisterRows()"
          [searchable]="true"
          [searchPlaceholder]="text('Event, issuer, or reference', 'লেনদেন, প্রদানকারী বা রেফারেন্স')"
          [searchAriaLabel]="text('Search transactions', 'লেনদেন খুঁজুন')"
          [searchQuery]="searchQuery()"
          [filters]="activeFilterFields()"
          [filterValues]="activeFilterValues()"
          [filterButtonAriaLabel]="isHistory() ? text('Filter by year, draft, or status', 'করবর্ষ, খসড়া বা অবস্থা অনুযায়ী ফিল্টার করুন') : text('Filter by year, draft, or category', 'করবর্ষ, খসড়া বা ধরন অনুযায়ী ফিল্টার করুন')"
          [applyFilterLabel]="text('Apply filters', 'ফিল্টার প্রয়োগ করুন')"
          [resetFilterLabel]="text('Reset', 'রিসেট')"
          [clearSearchAriaLabel]="text('Clear search', 'অনুসন্ধান মুছুন')"
          [isBangla]="i18n.isBangla()"
          filterPanelTestId="pth-filters"
          [exportable]="filteredRegisterRows().length > 0"
          [exportAriaLabel]="text('Export transaction history CSV', 'লেনদেন তালিকা CSV রপ্তানি করুন')"
          [expandedRowId]="expandedId()"
          [emptyTitle]="text('No transactions recorded', 'কোনো লেনদেন নেই')"
          [emptyDescription]="isHistory() ? text('Add source tax proofs inside your Individual eReturn forms to see them reconciled here.', 'রিটার্নের ফর্মে উৎসে করের প্রমাণ যোগ করুন।') : text('Records entered in your return appear here.', 'রিটার্নে দেওয়া রেকর্ড এখানে দেখানো হয়।')"
          emptyIcon="fi-rr-receipt"
          (searchChange)="searchQuery.set($event)"
          (filtersApply)="onFiltersApply($event)"
          (filtersReset)="resetFilters()"
          (exportClick)="exportCsv()"
          (rowClick)="toggleExpand($event.id)"
        >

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
                      <i class="fi fi-rr-pencil" aria-hidden="true"></i>
                      {{ text('Edit at source', 'উৎসে সম্পাদনা করুন') }}
                    </a>
                  </div>
                }
              </div>
            }
          </ng-template>
        </er-record-register>
        }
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

    [data-er-ledger-scope] select { max-width: 100%; }
    [data-er-ledger-scope] > div > div { min-width: 0; max-width: 100%; }
    [data-er-ledger-status] .table { font-size: var(--er-fs-sm); }
    [data-er-ledger-status] a { white-space: nowrap; }

    .er-pth-status-card {
      background: var(--er-bg-surface);
      border: 1px solid var(--er-border);
      border-radius: var(--er-radius-md);
      padding: 0;
      box-shadow: var(--er-shadow-xs);
      overflow: hidden;
    }

    .er-pth-status-card .table {
      margin-bottom: 0;
    }

    .er-pth-status-card th,
    .er-pth-status-card td {
      padding-inline: 1rem;
    }

    .er-pth-status-card th:first-child,
    .er-pth-status-card td:first-child {
      padding-inline-start: 1.25rem;
    }

    .er-pth-status-card th:last-child,
    .er-pth-status-card td:last-child {
      padding-inline-end: 1.25rem;
    }

    .er-pth-status-card thead th {
      background: var(--er-bg-subtle);
      color: var(--er-ink-muted);
      font-weight: var(--er-fw-regular);
      border-bottom: 1px solid var(--er-border);
      padding-block: 0.72rem;
    }

    .er-pth-status-card tbody td {
      border-bottom-color: var(--er-border);
      padding-block: 0.65rem;
    }

    .er-pth-status-card tfoot td {
      border-bottom: 0;
      border-top: 1px solid var(--er-border);
      padding-block: 0.85rem;
      background: var(--er-bg-surface);
    }

    @media (max-width: 600px) {
      .er-pth-status-card th,
      .er-pth-status-card td {
        padding-inline: 0.5rem;
      }

      .er-pth-status-card th:first-child,
      .er-pth-status-card td:first-child {
        padding-inline-start: 0.9rem;
      }

      .er-pth-status-card th:last-child,
      .er-pth-status-card td:last-child {
        padding-inline-end: 0.9rem;
      }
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
        border-color: var(--er-danger-border);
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
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.paramMap, { initialValue: this.route.snapshot.paramMap });
  private readonly query = toSignal(this.route.queryParamMap, { initialValue: this.route.snapshot.queryParamMap });
  protected readonly section = computed<LedgerSection>(() => this.params().has('section') ? resolveLedgerSection(this.params().get('section')) : 'history');
  protected readonly isHistory = computed(() => this.section() === 'history');
  protected readonly sectionTitle = computed(() => ledgerSectionLabel(this.section(), this.i18n.isBangla()));
  protected readonly categoryFilter = signal('all');
  protected readonly categoryOptions = computed(() => ledgerCategoryOptions(this.section()));
  protected readonly scopeYear = computed(() => this.yearFilter() === 'all' ? this.shell.selectedAssessmentYear() : this.yearFilter());
  private readonly simulatedPayment = inject(SimulatedPaymentService);

  protected readonly columns = computed<readonly RegisterColumnDef[]>(() => {
    if (!this.i18n.isBangla()) return HISTORY_COLUMNS;
    const labels: Record<string,string> = {event:'কর খাত / উৎস', date:'করবর্ষ ও তারিখ', authority:'কর্তৃপক্ষ', document:'নথি / রেফারেন্স', status:'অবস্থা', amount:'স্বীকৃত (৳)'};
    return HISTORY_COLUMNS.map(c => ({ ...c, label: labels[c.key] || c.label }));
  });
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
      const section = this.section();
      const query = this.query();
      const defaultYear = this.shell.selectedAssessmentYear();
      const ay = query.get('ay');
      this.yearFilter.set(section === 'history' ? 'all' : ay && /^\d{4}-\d{4}$/.test(ay) ? ay : defaultYear);
      const category = query.get('category') ?? 'all';
      this.categoryFilter.set(ledgerCategoryOptions(section).some(c => c.id === category) ? category : 'all');
      this.selectedDraftKey.set(query.get('draft') ?? 'all');
      this.bucketTab.set('all');
      this.statusFilter.set('all');
      this.searchQuery.set('');
      this.expandedId.set(null);
      this.showFilterPanel.set(false);
    });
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
      ? (this.isHistory() ? `Tax payment and credit ledger · TIN ${tin}` : this.text('TIN ', 'টিআইএন ') + tin)
      : this.text('Tax payment and credit ledger', 'কর পরিশোধ ও কর ক্রেডিট লেজার');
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
    const years = new Set<string>([this.shell.selectedAssessmentYear(), this.scopeYear()]);
    for (const d of this.draftOptions()) years.add(d.assessmentYear);
    for (const r of this.allUnifiedRows()) {
      years.add(r.assessmentYear);
    }
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  });

  protected readonly yearDraftOptions = computed(() => this.draftOptions().filter(d => d.assessmentYear === this.scopeYear()));
  protected readonly selectedDraft = computed(() => {
    const options = this.yearDraftOptions();
    return (this.selectedDraftKey() === 'all' ? options[0] : options.find(d => d.key === this.selectedDraftKey())) ?? null;
  });
  private readonly scopedSectionRows = computed(() => scopeLedgerSectionRows(this.allUnifiedRows(), this.draftOptions(), this.scopeYear(), this.selectedDraftKey()));
  protected readonly selectedContextLabel = computed(() => this.selectedDraft()?.label ??
    (this.scopedSectionRows().some(r => r.origin === 'submitted') ? this.text('Submitted return', 'দাখিলকৃত রিটার্ন') :
      this.scopedSectionRows().some(r => r.origin === 'historical') ? this.text('Historical return', 'আগের রিটার্ন') : ''));
  protected readonly showIncomeEditor = computed(() => this.section() === 'source-tax' &&
    !['import', 'vehicle'].includes(this.categoryFilter()));
  protected readonly showPaymentEditor = computed(() => this.section() !== 'status' &&
    (this.section() !== 'source-tax' || ['all', 'import', 'vehicle', 'other'].includes(this.categoryFilter())));

  protected editorHref(step: 'income' | 'payment'): string | null {
    const draft = this.selectedDraft();
    const tin = this.accountSession.activeIndividualTin();
    if (!draft || !tin || !this.accountSession.isIndividual() || typeof document === 'undefined') return null;
    const url = new URL(buildIndividualRegularLandingUrl(document.baseURI, REGULAR_RETURN_PROTOTYPE_FILE,
      draft.assessmentYear, tin, step === 'payment' ? 'return' : 'income', draft.key));
    if (step === 'payment') url.searchParams.set('step', 'payment');
    return url.toString();
  }
  protected text(en: string, bn: string): string { return this.i18n.isBangla() ? bn : en; }
  protected setCategoryFilter(value: string): void {
    this.categoryFilter.set(value);
    this.expandedId.set(null);
    this.searchQuery.set('');
  }

  private readonly contextFilteredRows = computed<readonly UnifiedLedgerRow[]>(() => {
    if (!this.isHistory()) return this.scopedSectionRows().filter(r => matchesLedgerSection(r, this.section(), this.categoryFilter()));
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
  protected readonly statusLines = computed(() => {
    const rows = this.scopedSectionRows();
    const groups = LEDGER_SECTIONS.filter(s => s.id !== 'status');
    return groups.flatMap(s => {
      const line = (section: LedgerSection, label: string, category?: string) => {
        const sum = summarizeUnifiedLedger(rows.filter(r => matchesLedgerSection(r, section, category)));
        return { id: section + (category || ''), section, category, label,
          credit: sum.totalRecognizedCredits, liability: sum.liabilities };
      };
      const categories = s.id === 'source-tax' ? SOURCE_TAX_CATEGORIES : s.id === 'advance-tax' ? ADVANCE_TAX_CATEGORIES : [];
      return [line(s.id, this.i18n.isBangla() ? s.bn : s.label),
        ...categories.map(c => line(s.id, this.i18n.isBangla() ? c.bn : c.label, c.id))];
    });
  });
  protected readonly filteredStatusLines = computed(() => {
    const needle = this.searchQuery().trim().toLowerCase();
    const lines = this.statusLines();
    if (!needle) return lines;
    return lines.filter((line) => line.label.toLowerCase().includes(needle));
  });
  protected readonly hasSampleRows = computed(() => this.contextFilteredRows().some((r) => r.isSample));

  protected readonly activeFilterFields = computed<readonly RegisterFilterField[]>(() => {
    if (this.isHistory()) {
      const fields: RegisterFilterField[] = [
        {
          id: 'year',
          label: this.text('Assessment year', 'করবর্ষ'),
          testId: 'pth-ay-filter',
          defaultValue: 'all',
          options: [
            { value: 'all', label: this.text('All years', 'সব করবর্ষ') },
            ...this.availableYears().map((ay) => ({ value: ay, label: `AY ${ay}` })),
          ],
        },
      ];
      if (this.draftOptions().length > 1) {
        const draftChoices = this.draftOptions().map((opt) => ({ value: opt.key, label: opt.label }));
        fields.push({
          id: 'draft',
          label: this.text('Draft scope', 'রিটার্ন খসড়া'),
          testId: 'pth-draft-filter',
          defaultValue: 'all',
          options: draftChoices.some((opt) => opt.value === 'all')
            ? draftChoices
            : [{ value: 'all', label: this.text('All drafts', 'সব খসড়া') }, ...draftChoices],
        });
      }
      fields.push({
        id: 'status',
        label: this.text('Origin / status', 'উৎস / অবস্থা'),
        testId: 'pth-status-filter',
        defaultValue: 'all',
        options: [
          { value: 'all', label: this.text('All records', 'সব রেকর্ড') },
          { value: 'draft', label: this.text('Current draft', 'চলমান খসড়া') },
          { value: 'submitted', label: this.text('Submitted', 'দাখিলকৃত') },
          { value: 'historical', label: this.text('Previous years', 'আগের বছর') },
          { value: 'excluded', label: this.text('Excluded duplicates', 'বাদ পড়া ডুপ্লিকেট') },
        ],
      });
      return fields;
    }

    const defaultAy = this.shell.selectedAssessmentYear();
    const fields: RegisterFilterField[] = [
      {
        id: 'year',
        label: this.text('Assessment year', 'করবর্ষ'),
        testId: 'ledger-ay-filter',
        defaultValue: defaultAy,
        options: this.availableYears().map((ay) => ({ value: ay, label: `AY ${ay}` })),
      },
    ];
    if (this.yearDraftOptions().length > 1) {
      fields.push({
        id: 'draft',
        label: this.text('Return draft', 'রিটার্ন খসড়া'),
        testId: 'ledger-draft-filter',
        defaultValue: 'all',
        options: [
          { value: 'all', label: this.text('Default draft', 'ডিফল্ট খসড়া') },
          ...this.yearDraftOptions().map((opt) => ({ value: opt.key, label: opt.label })),
        ],
      });
    }
    if (this.categoryOptions().length > 0) {
      fields.push({
        id: 'category',
        label: this.text('Tax category', 'করের ধরন'),
        testId: 'ledger-category-filter',
        defaultValue: 'all',
        options: [
          { value: 'all', label: this.text('All categories', 'সব ধরন') },
          ...this.categoryOptions().map((cat) => ({
            value: cat.id,
            label: this.i18n.isBangla() ? cat.bn : cat.label,
          })),
        ],
      });
    }
    return fields;
  });

  protected readonly activeFilterValues = computed<RegisterFilterValues>(() => {
    if (this.isHistory()) {
      const historyValues: RegisterFilterValues = {
        year: this.yearFilter(),
        draft: this.selectedDraftKey(),
        status: this.statusFilter(),
      };
      return historyValues;
    }
    const ledgerValues: RegisterFilterValues = {
      year: this.scopeYear(),
      draft: this.selectedDraftKey(),
      category: this.categoryFilter(),
    };
    return ledgerValues;
  });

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
    filterRegisterRows(this.registerRows(), this.isHistory() ? this.bucketTab() : 'all', this.searchQuery()),
  );

  protected rowById(id: string): UnifiedLedgerRow | null {
    return this.allUnifiedRows().find((r) => r.id === id) ?? null;
  }

  protected toggleExpand(id: string): void {
    this.expandedId.set(this.expandedId() === id ? null : id);
  }

  protected onFiltersApply(values: Record<string, string>): void {
    const nextYear = values['year'];
    if (this.isHistory()) {
      this.yearFilter.set(nextYear || 'all');
      this.selectedDraftKey.set(values['draft'] || 'all');
      this.statusFilter.set(values['status'] || 'all');
    } else {
      const prevYear = this.scopeYear();
      const targetYear = nextYear && nextYear !== 'all' ? nextYear : this.shell.selectedAssessmentYear();
      this.yearFilter.set(targetYear);
      this.selectedDraftKey.set(targetYear !== prevYear ? 'all' : (values['draft'] || 'all'));
      this.categoryFilter.set(values['category'] || 'all');
    }
    this.expandedId.set(null);
  }

  protected resetFilters(): void {
    this.yearFilter.set(this.isHistory() ? 'all' : this.shell.selectedAssessmentYear());
    this.selectedDraftKey.set('all');
    this.statusFilter.set('all');
    this.categoryFilter.set('all');
    this.bucketTab.set('all');
    this.searchQuery.set('');
    this.expandedId.set(null);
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
    const csv = formatRegisterCsv(this.columns(), this.filteredRegisterRows());
    triggerCsvDownload('payment-transaction-history.csv', csv);
  }
}
