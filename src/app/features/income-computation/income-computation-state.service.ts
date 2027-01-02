import { computed, inject, Injectable, signal } from '@angular/core';
import { AccountSessionService } from '../../core/state/account-session.service';
import { ShellStateService } from '../../core/state/shell-state.service';
import { SimulatedPaymentService } from '../../core/state/simulated-payment.service';
import { StorageService, StorageWriteResult } from '../../core/state/storage.service';
import { ToastService } from '../../core/state/toast.service';
import {
  makeWorkspaceSliceKey,
  resolveWorkspaceSlice,
} from '../../core/state/workspace-slice.rules';
import { StatementManageFieldOption } from '../audited-accounts/shared/statement-line.models';
import { BusinessStateService } from '../business/business-state.service';
import { IncomeStatementStateService } from '../income-statement/income-statement-state.service';
import { resolveLiveTurnover } from '../income-statement/income-statement.rules';
import { createComputationWorkspaceData } from './income-computation.mock-data';
import {
  evaluateIndividualComputationLinkStatus,
  IndividualBusinessLinkageSummary,
  IndividualComputationLinkStatus,
  resolveIndividualBusinessLinkage,
} from './individual-business-linkage.rules';
import {
  ComputationGroup,
  ComputationGroupId,
  ComputationLineItem,
  ComputationProfessionalInfo,
  ComputationTotalsSummary,
  IncomeComputationWorkspaceData,
} from './income-computation.models';
import {
  calculateIncomeComputationTotals,
  isLockedNegativeComputationLine,
} from './income-computation.rules';

@Injectable({ providedIn: 'root' })
export class IncomeComputationStateService {
  private readonly accountSession = inject(AccountSessionService);
  private readonly businessState = inject(BusinessStateService);
  private readonly incomeStatementState = inject(IncomeStatementStateService);
  private readonly shell = inject(ShellStateService);
  private readonly simulatedPayment = inject(SimulatedPaymentService);
  private readonly storage = inject(StorageService);
  private readonly toast = inject(ToastService);

  private readonly store = signal<Readonly<Record<string, IncomeComputationWorkspaceData>>>({});
  private readonly syncRevision = signal<number>(0);

  constructor() {
    if (typeof window !== 'undefined') {
      const bump = () => this.syncRevision.update((v) => v + 1);
      window.addEventListener('storage', bump);
      window.addEventListener('focus', bump);
    }
  }

  private activeEntityId(): string | null {
    if (this.accountSession.isIndividual()) {
      const tin = this.accountSession.activeIndividualTin();
      return `ind-${tin || 'session'}`;
    }
    return this.businessState.selectedBusiness()?.id ?? null;
  }

  private isValidWorkspaceShape(candidate: unknown): candidate is IncomeComputationWorkspaceData {
    if (!candidate || typeof candidate !== 'object') {
      return false;
    }
    const obj = candidate as Partial<IncomeComputationWorkspaceData>;
    return Array.isArray(obj.groups) && !!obj.professional;
  }

  private sliceKeyFor(entityId: string): string {
    return makeWorkspaceSliceKey(entityId, this.shell.selectedAssessmentYear());
  }

  private storageKeyFor(entityId: string): string {
    return this.storage.makeKey('income_comp', entityId, this.shell.selectedAssessmentYear());
  }

  readonly liveIncomeStatementLink = computed<{
    readonly turnover: number;
    readonly netProfitBeforeTax: number;
  }>(() => {
    const isData = this.incomeStatementState.activeData();
    const isTotals = this.incomeStatementState.totals();
    if (!isData || !isTotals) {
      return { turnover: 0, netProfitBeforeTax: 0 };
    }
    return {
      turnover: resolveLiveTurnover(isData.blocks, this.incomeStatementState.nestedNoteTotals()),
      netProfitBeforeTax: isTotals.profitBeforeTax.current,
    };
  });

  readonly individualBusinessLinkage = computed<IndividualBusinessLinkageSummary | null>(() => {
    this.syncRevision();
    if (!this.accountSession.isIndividual()) {
      return null;
    }
    const tin = this.accountSession.activeIndividualTin();
    const ay = this.shell.selectedAssessmentYear();
    const submittedOriginal = tin ? this.simulatedPayment.getSubmittedOriginal(ay, tin) : null;
    const browserStorage = typeof window !== 'undefined' ? window.localStorage : null;
    return resolveIndividualBusinessLinkage({
      storage: browserStorage,
      activeTin: tin,
      assessmentYear: ay,
      submittedOriginal,
      submittedRecords: this.simulatedPayment.listAllRecords(),
    });
  });

  readonly activeData = computed<IncomeComputationWorkspaceData | null>(() => {
    this.syncRevision();
    const ay = this.shell.selectedAssessmentYear();
    if (this.accountSession.isIndividual()) {
      const entityId = this.activeEntityId()!;
      const tin = this.accountSession.activeIndividualTin() ?? '';
      const taxpayerName = this.accountSession.session().taxpayerName?.trim() || 'Individual Taxpayer';
      const sliceKey = makeWorkspaceSliceKey(entityId, ay);
      const storageKey = this.storage.makeKey('income_comp', entityId, ay);
      const base = resolveWorkspaceSlice<IncomeComputationWorkspaceData>({
        sliceKey,
        storageKey,
        memoryStore: this.store(),
        readStorage: (k) => this.storage.read<IncomeComputationWorkspaceData>(k),
        isValidShape: (c): c is IncomeComputationWorkspaceData => this.isValidWorkspaceShape(c),
        createDefault: () => {
          const blank = createComputationWorkspaceData(entityId, taxpayerName, tin);
          return {
            ...blank,
            turnover: 0,
            netProfitBeforeTax: 0,
            netProfitSign: '+',
            allowableEntertainment: 0,
            groups: blank.groups.map((g) => ({
              ...g,
              rows: g.rows.map((r) => ({ ...r, amount: 0 })),
            })),
          };
        },
      });
      return {
        ...base,
        taxpayerName: base.taxpayerName || taxpayerName,
        taxpayerTin: tin || base.taxpayerTin,
      };
    }

    const biz = this.businessState.selectedBusiness();
    if (!biz) {
      return null;
    }
    const sliceKey = makeWorkspaceSliceKey(biz.id, ay);
    const storageKey = this.storage.makeKey('income_comp', biz.id, ay);
    const defaultTin = biz.hasSuppliedFinancialDataset ? '100000000010' : '100000000020';
    const base = resolveWorkspaceSlice<IncomeComputationWorkspaceData>({
      sliceKey,
      storageKey,
      memoryStore: this.store(),
      readStorage: (k) => this.storage.read<IncomeComputationWorkspaceData>(k),
      isValidShape: (c): c is IncomeComputationWorkspaceData => this.isValidWorkspaceShape(c),
      createDefault: () => createComputationWorkspaceData(biz.id, biz.name, defaultTin),
    });
    const linked = this.liveIncomeStatementLink();

    return {
      ...base,
      taxpayerName: biz.name,
      turnover: linked.turnover,
      netProfitBeforeTax: linked.netProfitBeforeTax,
      netProfitSign: linked.netProfitBeforeTax < 0 ? '-' : '+',
    };
  });

  readonly totals = computed<ComputationTotalsSummary | null>(() => {
    const data = this.activeData();
    return data ? calculateIncomeComputationTotals(data) : null;
  });

  readonly individualSourceLinkStatus = computed<IndividualComputationLinkStatus>(() => {
    if (!this.accountSession.isIndividual()) {
      return { status: 'none', message: null };
    }
    return evaluateIndividualComputationLinkStatus(
      this.activeData(),
      this.individualBusinessLinkage(),
    );
  });

  refreshIndividualLinkage(): void {
    this.syncRevision.update((v) => v + 1);
  }

  private updateActiveWorkspace(
    updater: (current: IncomeComputationWorkspaceData) => IncomeComputationWorkspaceData,
  ): StorageWriteResult {
    const entityId = this.activeEntityId();
    const current = this.activeData();
    if (!entityId || !current) {
      return { ok: true };
    }
    const sliceKey = this.sliceKeyFor(entityId);
    const prevStore = this.store();
    const next = updater(current);
    this.store.update((map) => ({
      ...map,
      [sliceKey]: next,
    }));
    const res = this.storage.write(this.storageKeyFor(entityId), next);
    if (!res.ok) {
      this.store.set(prevStore);
    }
    return res;
  }

  persistCurrent(): StorageWriteResult {
    const entityId = this.activeEntityId();
    const current = this.activeData();
    if (!entityId || !current) {
      return { ok: true };
    }
    return this.storage.write(this.storageKeyFor(entityId), current);
  }

  evictWorkspace(businessId: string, assessmentYear: string): void {
    const sliceKey = makeWorkspaceSliceKey(businessId, assessmentYear);
    this.store.update((map) => {
      if (!(sliceKey in map)) {
        return map;
      }
      const next = { ...map };
      delete next[sliceKey];
      return next;
    });
    this.syncRevision.update((v) => v + 1);
  }

  clearMemoryCache(): void {
    this.store.set({});
    this.syncRevision.update((v) => v + 1);
  }

  updateProfessional(patch: Partial<ComputationProfessionalInfo>): void {
    this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      professional: {
        ...data.professional,
        ...patch,
      },
    }));
  }

  private decoupleSyncedLinkIfNeeded(
    data: IncomeComputationWorkspaceData,
  ): IncomeComputationWorkspaceData['individualSourceLink'] {
    if (this.accountSession.isIndividual() && data.individualSourceLink?.mode === 'synced') {
      return {
        ...data.individualSourceLink,
        mode: 'manual-retained',
      };
    }
    return data.individualSourceLink;
  }

  updateTurnover(amount: number): void {
    this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      turnover: amount,
      individualSourceLink: this.decoupleSyncedLinkIfNeeded(data),
    }));
  }

  updateNetProfitBeforeTax(signedAmount: number): void {
    this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      netProfitBeforeTax: signedAmount,
      netProfitSign: signedAmount < 0 ? '-' : '+',
      individualSourceLink: this.decoupleSyncedLinkIfNeeded(data),
    }));
  }

  toggleNetProfitSign(): void {
    this.updateActiveWorkspace((data) => {
      const nextLink = this.decoupleSyncedLinkIfNeeded(data);
      if (data.netProfitBeforeTax === 0) {
        return {
          ...data,
          isDraft: true,
          netProfitSign: data.netProfitSign === '-' ? '+' : '-',
          individualSourceLink: nextLink,
        };
      }
      const nextAmount = -data.netProfitBeforeTax;
      return {
        ...data,
        isDraft: true,
        netProfitBeforeTax: nextAmount,
        netProfitSign: nextAmount < 0 ? '-' : '+',
        individualSourceLink: nextLink,
      };
    });
  }

  updateLineAmount(groupId: ComputationGroupId, rowId: string, signedAmount: number): void {
    this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      groups: data.groups.map((group) => {
        if (group.id !== groupId) {
          return group;
        }
        return {
          ...group,
          rows: group.rows.map((row) => {
            if (row.id !== rowId) {
              return row;
            }
            const isLockedNeg = isLockedNegativeComputationLine(row);
            const normalized = isLockedNeg
              ? (signedAmount === 0 ? 0 : -Math.abs(signedAmount))
              : signedAmount;
            return {
              ...row,
              amount: normalized,
              defaultSign: isLockedNeg
                ? '-'
                : normalized < 0
                  ? '-'
                  : normalized > 0
                    ? '+'
                    : row.defaultSign,
              signLocked: isLockedNeg ? true : row.signLocked,
            };
          }),
        };
      }),
    }));
  }

  toggleLineSign(groupId: ComputationGroupId, rowId: string): void {
    this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      groups: data.groups.map((group) => {
        if (group.id !== groupId) {
          return group;
        }
        return {
          ...group,
          rows: group.rows.map((row) => {
            if (row.id !== rowId || isLockedNegativeComputationLine(row)) {
              return row;
            }
            if (row.amount === 0) {
              return { ...row, defaultSign: row.defaultSign === '-' ? '+' : '-' };
            }
            const flipped = -row.amount;
            return {
              ...row,
              amount: flipped,
              defaultSign: flipped < 0 ? '-' : '+',
            };
          }),
        };
      }),
    }));
  }

  updateAllowableEntertainment(amount: number): void {
    this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      allowableEntertainment: amount,
    }));
  }

  copyFromIncomeStatement(): StorageWriteResult {
    const isData = this.incomeStatementState.activeData();
    const isTotals = this.incomeStatementState.totals();
    if (!isData || !isTotals) {
      return { ok: true };
    }
    const turnover = resolveLiveTurnover(
      isData.blocks,
      this.incomeStatementState.nestedNoteTotals(),
    );
    const netProfitBeforeTax = isTotals.profitBeforeTax.current;

    const writeRes = this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      turnover,
      netProfitBeforeTax,
      netProfitSign: netProfitBeforeTax < 0 ? '-' : '+',
    }));

    if (writeRes.ok) {
      this.toast.show(
        'Income Statement amounts copied',
        'success',
        'Turnover and Profit Before Tax from the active Income Statement were copied into the computation.',
      );
    } else {
      this.toast.show(
        'Storage warning',
        'warning',
        writeRes.error ?? 'Copied amounts for this session; could not save.',
      );
    }
    return writeRes;
  }

  syncFromIndividualReturn(): StorageWriteResult {
    const link = this.individualBusinessLinkage();
    if (!link || link.origin === 'none' || link.entries.length === 0) {
      return { ok: true };
    }
    const tin = this.accountSession.activeIndividualTin() ?? '';
    const linkOrigin: 'draft' | 'submitted' = link.origin;
    const writeRes = this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      turnover: link.totalTurnover,
      netProfitBeforeTax: link.totalNetProfit,
      netProfitSign: link.totalNetProfit < 0 ? '-' : '+',
      individualSourceLink: {
        tin,
        assessmentYear: link.assessmentYear,
        origin: linkOrigin,
        originLabel: link.originLabel,
        draftId: link.draftId,
        sourceFingerprint: link.sourceFingerprint,
        syncedTurnover: link.totalTurnover,
        syncedNetProfit: link.totalNetProfit,
        syncedAtIso: new Date().toISOString(),
        mode: 'synced',
      },
    }));
    if (writeRes.ok) {
      this.toast.show(
        'Business figures synced',
        'success',
        `Loaded Turnover and Net Profit from ${link.originLabel}.`,
      );
    } else {
      this.toast.show(
        'Storage warning',
        'warning',
        writeRes.error ?? 'Synced figures for this session; could not save.',
      );
    }
    return writeRes;
  }

  keepIndividualComputationManual(): StorageWriteResult {
    const writeRes = this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      individualSourceLink: data.individualSourceLink
        ? { ...data.individualSourceLink, mode: 'manual-retained' }
        : null,
    }));
    if (writeRes.ok) {
      this.toast.show(
        'Manual entry retained',
        'info',
        'Your current turnover and net profit figures were kept as a manual computation.',
      );
    }
    return writeRes;
  }

  clearSyncedIndividualAmounts(): StorageWriteResult {
    const writeRes = this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      turnover: 0,
      netProfitBeforeTax: 0,
      netProfitSign: '+',
      individualSourceLink: null,
    }));
    if (writeRes.ok) {
      this.toast.show(
        'Synced amounts cleared',
        'info',
        'Turnover and net profit were reset to 0 BDT and unlinked from the eReturn source.',
      );
    }
    return writeRes;
  }

  applyManageFields(
    groupId: ComputationGroupId,
    selectedOptions: readonly StatementManageFieldOption[],
  ): StorageWriteResult {
    let groupTitle = '';
    const writeRes = this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      groups: data.groups.map((group) => {
        if (group.id !== groupId) {
          return group;
        }
        groupTitle = group.title;
        const existingById = new Map(group.rows.map((r) => [r.id, r]));
        const nextRows: ComputationLineItem[] = [];

        for (const opt of selectedOptions) {
          if (!opt.checked) {
            continue;
          }
          const existing = existingById.get(opt.id);
          if (existing) {
            nextRows.push(existing);
          } else {
            const lockedNeg = opt.label.trim().toLowerCase() === 'depreciation of assets';
            nextRows.push({
              id: opt.id.startsWith('cat-')
                ? `ic-row-${groupId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
                : opt.id,
              label: opt.label.trim(),
              amount: 0,
              defaultSign: lockedNeg ? '-' : opt.defaultSign,
              hasSignToggle: true,
              signLocked: lockedNeg,
              locked: opt.locked,
            });
          }
        }

        return { ...group, rows: nextRows };
      }),
    }));

    if (groupTitle) {
      if (writeRes.ok) {
        this.toast.show(
          'Computation fields updated',
          'success',
          `Updated fields under "${groupTitle}".`,
        );
      } else {
        this.toast.show(
          'Storage warning',
          'warning',
          writeRes.error ?? `Updated fields under "${groupTitle}" for this session; could not save.`,
        );
      }
    }
    return writeRes;
  }

  saveDraft(): StorageWriteResult {
    const formattedTime = new Date().toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const writeRes = this.updateActiveWorkspace((data) => ({
      ...data,
      isDraft: true,
      lastSavedAt: formattedTime,
    }));
    if (writeRes.ok) {
      this.toast.show(
        'Income Computation draft saved',
        'success',
        `Saved at ${formattedTime}.`,
      );
    } else {
      this.toast.show(
        'Storage warning',
        'warning',
        writeRes.error ?? 'Could not save Income Computation. Changes remain active for this session.',
      );
    }
    return writeRes;
  }

  getGroupById(groupId: ComputationGroupId): ComputationGroup | null {
    return this.activeData()?.groups.find((g) => g.id === groupId) ?? null;
  }
}
