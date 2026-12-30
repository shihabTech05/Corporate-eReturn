export const INDIVIDUAL_REGULAR_STORAGE_KEY = 'corporate-ereturn-regular-v2';
export const SHELL_STORAGE_KEY = 'er_v13_shell';
export const RECENT_HIDDEN_STORAGE_KEY = 'er_v13_recent_hidden';
export const STORAGE_PREFIX = 'er_v13_';
export const STORAGE_SCHEMA_VERSION = 1;

export const CORPORATE_DRAFT_SLICES = [
  'auditor_report',
  'bs',
  'is',
  'cf',
  'cie',
  'notes',
  'income_comp',
] as const;

export type RecentDraftJourney = 'individual-regular' | 'corporate-audited';

export interface RecentDraftBusinessRef {
  readonly id: string;
  readonly name: string;
  readonly hasSuppliedFinancialDataset?: boolean;
}

export interface RecentDraftEntry {
  readonly id: string;
  readonly journey: RecentDraftJourney;
  readonly contextKey: string;
  readonly title: string;
  readonly subtitle: string;
  readonly assessmentYear: string;
  readonly businessId?: string;
  readonly taxpayerTin?: string;
  readonly draftId?: string | null;
  readonly statusLabel: string;
  readonly statusVariant: 'warning' | 'success' | 'info' | 'neutral';
  readonly isConfirmed: boolean;
  readonly updatedAtIso: string | null;
  readonly updatedAtLabel: string;
  readonly lastStepOrTab: string;
  readonly legacy?: boolean;
}

export interface StorageLike {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface StorageMutationOp {
  readonly key: string;
  readonly action: 'set' | 'remove';
  readonly value?: string;
}

export interface AtomicMutationResult {
  readonly ok: boolean;
  readonly error?: string;
  readonly rolledBack?: boolean;
}

export interface ParsedIndividualContextKey {
  readonly assessmentYear: string;
  readonly draftId: string | null;
  readonly legacy: boolean;
}

export interface RecentDraftsSnapshot {
  readonly drafts: readonly RecentDraftEntry[];
  readonly hiddenIds: readonly string[];
  readonly error: string | null;
}

const INDIVIDUAL_STEP_LABELS: Readonly<Record<string, string>> = {
  assessment: 'Assessment',
  income: 'Income',
  rebate: 'Rebate',
  expenditure: 'Expenditure',
  assets: 'Asset & liabilities',
  payment: 'Tax & payment',
  return: 'Return view',
};

const CORPORATE_TAB_LABELS: Readonly<Record<string, string>> = {
  assessment: 'Tax assessment',
  'auditor-report': "Auditor's report",
  'balance-sheet': 'Balance sheet',
  'income-statement': 'Income statement',
  cashflow: 'Cash flow statement',
  'changes-in-equity': 'Changes in equity',
  notes: 'Notes',
  'auditor-report-view': "Auditor's report view",
  'income-computation': 'Income computation',
  'appendix-10': 'Appendix 10',
};

export function makeCorporateSliceStorageKey(
  slice: string,
  businessId: string,
  assessmentYear: string,
): string {
  return `${STORAGE_PREFIX}${slice}::${encodeURIComponent(businessId)}::${encodeURIComponent(assessmentYear)}`;
}

export function isValidAssessmentYearFormat(value: string): boolean {
  if (!/^\d{4}-\d{4}$/.test(value)) {
    return false;
  }
  return Number(value.slice(5)) === Number(value.slice(0, 4)) + 1;
}

/**
 * Parses individual regular context keys:
 * - Legacy single-draft key: `individual|2026-2027`
 * - Discriminated multi-draft key: `individual|2026-2027|<draftId>`
 * Strictly rejects corporate keys (`padma|2026-2027`, etc.).
 */
export function parseIndividualRegularContextKey(
  contextKey: string,
): ParsedIndividualContextKey | null {
  if (!contextKey.startsWith('individual|')) {
    return null;
  }
  const parts = contextKey.split('|');
  if (parts.length < 2 || parts.length > 3) {
    return null;
  }
  const ay = parts[1] ?? '';
  if (!isValidAssessmentYearFormat(ay)) {
    return null;
  }
  if (parts.length === 2) {
    return { assessmentYear: ay, draftId: null, legacy: true };
  }
  const draftId = (parts[2] ?? '').trim();
  if (!draftId || !/^[a-zA-Z0-9_-]{1,64}$/.test(draftId)) {
    return null;
  }
  return { assessmentYear: ay, draftId, legacy: false };
}

export function makeIndividualRegularContextKey(
  assessmentYear: string,
  draftId?: string | null,
): string {
  const cleanId = draftId?.trim();
  return cleanId ? `individual|${assessmentYear}|${cleanId}` : `individual|${assessmentYear}`;
}

export function generateUniqueIndividualDraftId(
  existingKeys: ReadonlySet<string> | readonly string[],
  assessmentYear: string,
  now = new Date(),
  randomSuffix?: string,
): string {
  const keySet = existingKeys instanceof Set ? existingKeys : new Set(existingKeys);
  const baseStamp = now.getTime().toString(36);
  for (let attempt = 0; attempt < 20; attempt++) {
    const suffix =
      attempt === 0 && randomSuffix
        ? randomSuffix
        : Math.random().toString(36).slice(2, 6) + (attempt > 0 ? String(attempt) : '');
    const candidate = `d-${baseStamp}-${suffix}`;
    if (!keySet.has(makeIndividualRegularContextKey(assessmentYear, candidate))) {
      return candidate;
    }
  }
  return `d-${baseStamp}-${Date.now().toString(36)}`;
}

/**
 * Executes a set of targeted storage writes/removals atomically.
 * Captures exact prior values before mutating; rolls back every touched key on any failure.
 * NEVER calls `storage.clear()` and NEVER touches keys outside `ops`.
 */
export function executeAtomicStorageMutations(
  storage: Pick<StorageLike, 'getItem' | 'setItem' | 'removeItem'> | null | undefined,
  ops: readonly StorageMutationOp[],
): AtomicMutationResult {
  if (!storage) {
    return { ok: false, error: 'Browser storage is unavailable in this session.' };
  }
  for (const op of ops) {
    if (!op.key || typeof op.key !== 'string') {
      return { ok: false, error: 'Invalid storage mutation plan.' };
    }
    if (op.action === 'set' && typeof op.value !== 'string') {
      return { ok: false, error: `Invalid payload for key "${op.key}".` };
    }
  }

  const priorValues = new Map<string, string | null>();
  try {
    for (const op of ops) {
      if (!priorValues.has(op.key)) {
        priorValues.set(op.key, storage.getItem(op.key));
      }
    }
  } catch {
    return { ok: false, error: 'Unable to read browser storage before updating drafts.' };
  }

  const appliedKeys: string[] = [];
  try {
    for (const op of ops) {
      if (op.action === 'set') {
        storage.setItem(op.key, op.value!);
      } else {
        storage.removeItem(op.key);
      }
      if (!appliedKeys.includes(op.key)) {
        appliedKeys.push(op.key);
      }
    }
    return { ok: true };
  } catch (err) {
    let rollbackFailed = false;
    for (let i = appliedKeys.length - 1; i >= 0; i--) {
      const k = appliedKeys[i];
      const prev = priorValues.get(k);
      try {
        if (prev === null || prev === undefined) {
          storage.removeItem(k);
        } else {
          storage.setItem(k, prev);
        }
      } catch {
        rollbackFailed = true;
      }
    }
    const isQuota =
      typeof DOMException !== 'undefined' &&
      err instanceof DOMException &&
      err.name === 'QuotaExceededError';
    const message = isQuota
      ? 'Browser storage is full (QuotaExceededError). Previous draft state was preserved.'
      : rollbackFailed
        ? 'Browser storage write failed and partial rollback encountered an error. Reload to verify state.'
        : 'Unable to update browser storage. Previous draft state was restored.';
    return { ok: false, error: message, rolledBack: !rollbackFailed };
  }
}

export function loadHiddenRecentDraftIds(
  storage: Pick<StorageLike, 'getItem'> | null | undefined,
): readonly string[] {
  if (!storage) {
    return [];
  }
  try {
    const raw = storage.getItem(RECENT_HIDDEN_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as { version?: number; hiddenIds?: unknown };
    if (parsed?.version !== 1 || !Array.isArray(parsed.hiddenIds)) {
      return [];
    }
    return parsed.hiddenIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0);
  } catch {
    return [];
  }
}

export function saveHiddenRecentDraftIds(
  storage: Pick<StorageLike, 'getItem' | 'setItem' | 'removeItem'> | null | undefined,
  hiddenIds: readonly string[],
): AtomicMutationResult {
  const unique = Array.from(new Set(hiddenIds.filter((id) => typeof id === 'string' && id.trim().length > 0)));
  if (unique.length === 0) {
    return executeAtomicStorageMutations(storage, [
      { key: RECENT_HIDDEN_STORAGE_KEY, action: 'remove' },
    ]);
  }
  return executeAtomicStorageMutations(storage, [
    {
      key: RECENT_HIDDEN_STORAGE_KEY,
      action: 'set',
      value: JSON.stringify({ version: 1, hiddenIds: unique }),
    },
  ]);
}

function formatUpdatedLabel(iso: string | null, fallbackLabel?: string): string {
  if (fallbackLabel && fallbackLabel.trim()) {
    return fallbackLabel.trim();
  }
  if (!iso) {
    return 'Saved in this browser';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return 'Saved in this browser';
  }
  return `Updated ${date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

interface RawRegularStore {
  version?: number;
  contexts?: Record<string, RawIndividualContext>;
}

interface RawIndividualContext {
  lastStep?: string;
  updatedAt?: string;
  updatedAtLabel?: string;
  localConfirmed?: boolean;
  localConfirmedAt?: string;
  assessment?: {
    year?: string;
    taxpayerName?: string;
    tin?: string;
  };
  entries?: Record<string, unknown[]>;
}

export function enumerateIndividualRegularDrafts(
  storage: Pick<StorageLike, 'getItem'> | null | undefined,
): { readonly drafts: readonly RecentDraftEntry[]; readonly error: string | null } {
  if (!storage) {
    return { drafts: [], error: 'Browser storage is unavailable in this session.' };
  }
  let raw: string | null = null;
  try {
    raw = storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY);
  } catch {
    return { drafts: [], error: 'Unable to read saved individual drafts from browser storage.' };
  }
  if (!raw) {
    return { drafts: [], error: null };
  }

  let parsed: RawRegularStore;
  try {
    parsed = JSON.parse(raw) as RawRegularStore;
  } catch {
    return {
      drafts: [],
      error: 'Saved individual draft storage appears corrupted and could not be parsed.',
    };
  }
  if (parsed?.version !== 2 || !parsed.contexts || typeof parsed.contexts !== 'object') {
    return {
      drafts: [],
      error: 'Saved individual draft storage has an unrecognized format.',
    };
  }

  const drafts: RecentDraftEntry[] = [];
  for (const [contextKey, ctx] of Object.entries(parsed.contexts)) {
    const keyMeta = parseIndividualRegularContextKey(contextKey);
    if (!keyMeta || !ctx || typeof ctx !== 'object') {
      continue;
    }
    const ay =
      typeof ctx.assessment?.year === 'string' && isValidAssessmentYearFormat(ctx.assessment.year)
        ? ctx.assessment.year
        : keyMeta.assessmentYear;
    const taxpayerName =
      typeof ctx.assessment?.taxpayerName === 'string' && ctx.assessment.taxpayerName.trim()
        ? ctx.assessment.taxpayerName.trim()
        : 'Individual Taxpayer';
    const cleanTin =
      typeof ctx.assessment?.tin === 'string' ? ctx.assessment.tin.replace(/\D/g, '') : '';
    const lastStepKey = typeof ctx.lastStep === 'string' ? ctx.lastStep : 'assessment';
    const lastStepLabel = INDIVIDUAL_STEP_LABELS[lastStepKey] ?? 'Assessment';
    const isConfirmed = Boolean(ctx.localConfirmed);
    const updatedAtIso =
      typeof ctx.updatedAt === 'string' && ctx.updatedAt.trim() ? ctx.updatedAt : null;
    const updatedAtLabel = isConfirmed && ctx.localConfirmedAt
      ? `Confirmed ${ctx.localConfirmedAt}`
      : formatUpdatedLabel(updatedAtIso, ctx.updatedAtLabel);

    const subtitleParts = [
      cleanTin ? `TIN ${cleanTin}` : null,
      keyMeta.draftId ? `Draft ${keyMeta.draftId.slice(0, 10)}` : null,
      `Stage: ${lastStepLabel}`,
    ].filter(Boolean);

    drafts.push({
      id: `ind::${contextKey}`,
      journey: 'individual-regular',
      contextKey,
      title: taxpayerName,
      subtitle: subtitleParts.join(' · '),
      assessmentYear: ay,
      taxpayerTin: cleanTin || undefined,
      draftId: keyMeta.draftId,
      statusLabel: isConfirmed ? 'Local review confirmed' : 'Draft',
      statusVariant: isConfirmed ? 'success' : 'warning',
      isConfirmed,
      updatedAtIso,
      updatedAtLabel,
      lastStepOrTab: lastStepLabel,
      legacy: keyMeta.legacy,
    });
  }

  drafts.sort((a, b) => {
    const timeA = a.updatedAtIso ? Date.parse(a.updatedAtIso) : 0;
    const timeB = b.updatedAtIso ? Date.parse(b.updatedAtIso) : 0;
    if (timeB !== timeA) {
      return timeB - timeA;
    }
    return b.assessmentYear.localeCompare(a.assessmentYear);
  });

  return { drafts, error: null };
}

interface RawShellData {
  selectedAssessmentYear?: string;
  lastAuditedTabByBusiness?: Record<string, string>;
  journeyPositionByWorkspace?: Record<string, string>;
  revisionDrafts?: Record<string, unknown>;
  assessmentDrafts?: Record<
    string,
    {
      businessId?: string;
      assessmentYear?: string;
      completed?: boolean;
      lastCompletedStep?: number;
      updatedAtLabel?: string;
    }
  >;
  clearedWorkspaces?: Record<string, boolean>;
  lastDraftSavedAt?: string | null;
}

interface RawStorageEnvelope<T> {
  version?: number;
  savedAt?: string;
  data?: T;
}

function parseCorporateSliceKey(
  storageKey: string,
): { slice: string; businessId: string; assessmentYear: string } | null {
  for (const slice of CORPORATE_DRAFT_SLICES) {
    const prefix = `${STORAGE_PREFIX}${slice}::`;
    if (storageKey.startsWith(prefix)) {
      const rest = storageKey.slice(prefix.length);
      const sepIdx = rest.indexOf('::');
      if (sepIdx <= 0) {
        return null;
      }
      try {
        const businessId = decodeURIComponent(rest.slice(0, sepIdx));
        const assessmentYear = decodeURIComponent(rest.slice(sepIdx + 2));
        if (businessId && isValidAssessmentYearFormat(assessmentYear)) {
          return { slice, businessId, assessmentYear };
        }
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function enumerateCorporateAuditedDrafts(
  storage: Pick<StorageLike, 'length' | 'key' | 'getItem'> | null | undefined,
  businesses: readonly RecentDraftBusinessRef[],
): { readonly drafts: readonly RecentDraftEntry[]; readonly error: string | null } {
  if (!storage) {
    return { drafts: [], error: 'Browser storage is unavailable in this session.' };
  }

  let shellRaw: string | null = null;
  try {
    shellRaw = storage.getItem(SHELL_STORAGE_KEY);
  } catch {
    return { drafts: [], error: 'Unable to read saved audited-account drafts from browser storage.' };
  }

  let shellData: RawShellData = {};
  let shellSavedAt: string | null = null;
  if (shellRaw) {
    try {
      const env = JSON.parse(shellRaw) as RawStorageEnvelope<RawShellData>;
      if (env?.version === STORAGE_SCHEMA_VERSION && env.data && typeof env.data === 'object') {
        shellData = env.data;
        shellSavedAt = typeof env.savedAt === 'string' ? env.savedAt : null;
      } else {
        return {
          drafts: [],
          error: 'Saved workspace shell metadata has an unrecognized format.',
        };
      }
    } catch {
      return {
        drafts: [],
        error: 'Saved workspace shell metadata appears corrupted and could not be parsed.',
      };
    }
  }

  const businessById = new Map<string, RecentDraftBusinessRef>(businesses.map((b) => [b.id, b]));
  const workspaces = new Map<
    string,
    {
      businessId: string;
      assessmentYear: string;
      latestSavedAt: string | null;
      sliceCount: number;
      hasAssessmentDraft: boolean;
      assessmentCompleted: boolean;
      assessmentStep: number;
      updatedAtLabel: string;
      position: string;
    }
  >();

  const ensureWorkspace = (businessId: string, assessmentYear: string) => {
    const key = `${businessId}::${assessmentYear}`;
    let entry = workspaces.get(key);
    if (!entry) {
      entry = {
        businessId,
        assessmentYear,
        latestSavedAt: null,
        sliceCount: 0,
        hasAssessmentDraft: false,
        assessmentCompleted: false,
        assessmentStep: 1,
        updatedAtLabel: '',
        position: 'assessment',
      };
      workspaces.set(key, entry);
    }
    return entry;
  };

  // 1. Collect assessment drafts from shell
  if (shellData.assessmentDrafts && typeof shellData.assessmentDrafts === 'object') {
    for (const [key, draft] of Object.entries(shellData.assessmentDrafts)) {
      if (!draft || typeof draft !== 'object') {
        continue;
      }
      const [fallbackBiz, fallbackAy] = key.split('::');
      const businessId = draft.businessId || fallbackBiz;
      const assessmentYear = draft.assessmentYear || fallbackAy;
      if (!businessId || !assessmentYear || !isValidAssessmentYearFormat(assessmentYear)) {
        continue;
      }
      const ws = ensureWorkspace(businessId, assessmentYear);
      ws.hasAssessmentDraft = true;
      ws.assessmentCompleted = Boolean(draft.completed);
      ws.assessmentStep = typeof draft.lastCompletedStep === 'number' ? draft.lastCompletedStep : 1;
      ws.updatedAtLabel = draft.updatedAtLabel || ws.updatedAtLabel;
      if (shellSavedAt && (!ws.latestSavedAt || shellSavedAt > ws.latestSavedAt)) {
        ws.latestSavedAt = shellSavedAt;
      }
    }
  }

  // 2. Scan persisted corporate slice keys in storage
  try {
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (!k) {
        continue;
      }
      const parsed = parseCorporateSliceKey(k);
      if (!parsed) {
        continue;
      }
      const ws = ensureWorkspace(parsed.businessId, parsed.assessmentYear);
      ws.sliceCount += 1;
      try {
        const rawSlice = storage.getItem(k);
        if (rawSlice) {
          const env = JSON.parse(rawSlice) as RawStorageEnvelope<unknown>;
          if (typeof env?.savedAt === 'string' && (!ws.latestSavedAt || env.savedAt > ws.latestSavedAt)) {
            ws.latestSavedAt = env.savedAt;
          }
        }
      } catch {
        // Keep slice listed even if its savedAt metadata couldn't be parsed
      }
    }
  } catch {
    return { drafts: [], error: 'Unable to inspect saved corporate slices in browser storage.' };
  }

  // 3. Apply journey position / last audited tab labels
  const journeyMap = shellData.journeyPositionByWorkspace ?? {};
  const tabMap = shellData.lastAuditedTabByBusiness ?? {};

  const drafts: RecentDraftEntry[] = [];
  for (const [sliceKey, ws] of workspaces.entries()) {
    const biz = businessById.get(ws.businessId);
    const title = biz?.name ?? ws.businessId;
    const rawPos =
      journeyMap[sliceKey] ??
      tabMap[sliceKey] ??
      (ws.assessmentCompleted ? 'auditor-report' : 'assessment');
    const posLabel = CORPORATE_TAB_LABELS[rawPos] ?? "Auditor's report";

    const statusLabel = ws.assessmentCompleted
      ? 'In progress'
      : ws.hasAssessmentDraft
        ? `Assessment draft · Step ${ws.assessmentStep}/3`
        : 'Working draft';
    const statusVariant: RecentDraftEntry['statusVariant'] = ws.assessmentCompleted
      ? 'info'
      : 'warning';

    const subtitleParts = [
      `At: ${posLabel}`,
      ws.sliceCount > 0 ? `${ws.sliceCount} saved module${ws.sliceCount === 1 ? '' : 's'}` : null,
    ].filter(Boolean);

    drafts.push({
      id: `corp::${sliceKey}`,
      journey: 'corporate-audited',
      contextKey: sliceKey,
      businessId: ws.businessId,
      title,
      subtitle: subtitleParts.join(' · '),
      assessmentYear: ws.assessmentYear,
      statusLabel,
      statusVariant,
      isConfirmed: false,
      updatedAtIso: ws.latestSavedAt,
      updatedAtLabel: formatUpdatedLabel(ws.latestSavedAt, ws.updatedAtLabel || undefined),
      lastStepOrTab: posLabel,
    });
  }

  drafts.sort((a, b) => {
    const timeA = a.updatedAtIso ? Date.parse(a.updatedAtIso) : 0;
    const timeB = b.updatedAtIso ? Date.parse(b.updatedAtIso) : 0;
    if (timeB !== timeA) {
      return timeB - timeA;
    }
    return b.assessmentYear.localeCompare(a.assessmentYear);
  });

  return { drafts, error: null };
}

export function enumerateAllRecentDrafts(
  storage: StorageLike | null | undefined,
  businesses: readonly RecentDraftBusinessRef[],
): RecentDraftsSnapshot {
  const ind = enumerateIndividualRegularDrafts(storage);
  const corp = enumerateCorporateAuditedDrafts(storage, businesses);
  const hiddenIds = loadHiddenRecentDraftIds(storage);
  const combined = [...ind.drafts, ...corp.drafts].sort((a, b) => {
    const timeA = a.updatedAtIso ? Date.parse(a.updatedAtIso) : 0;
    const timeB = b.updatedAtIso ? Date.parse(b.updatedAtIso) : 0;
    if (timeB !== timeA) {
      return timeB - timeA;
    }
    return b.assessmentYear.localeCompare(a.assessmentYear);
  });
  const errors = [ind.error, corp.error].filter((e): e is string => Boolean(e));
  return {
    drafts: combined,
    hiddenIds,
    error: errors.length ? errors.join(' ') : null,
  };
}

/**
 * Deletes ONLY one selected individual regular draft from `corporate-ereturn-regular-v2`,
 * leaving all other individual drafts, corporate regular contexts, confirmed records,
 * and revision drafts untouched. Executes atomically with rollback on storage failure.
 */
export function deleteIndividualRegularDraftScoped(
  storage: Pick<StorageLike, 'getItem' | 'setItem' | 'removeItem'> | null | undefined,
  contextKey: string,
): AtomicMutationResult {
  if (!parseIndividualRegularContextKey(contextKey)) {
    return {
      ok: false,
      error: 'Only individual regular-return drafts can be removed with this action.',
    };
  }
  if (!storage) {
    return { ok: false, error: 'Browser storage is unavailable in this session.' };
  }

  let raw: string | null = null;
  try {
    raw = storage.getItem(INDIVIDUAL_REGULAR_STORAGE_KEY);
  } catch {
    return { ok: false, error: 'Unable to read individual drafts from browser storage.' };
  }
  if (!raw) {
    return { ok: true };
  }

  let parsed: RawRegularStore;
  try {
    parsed = JSON.parse(raw) as RawRegularStore;
  } catch {
    return {
      ok: false,
      error: 'Individual draft storage is malformed; deletion aborted to avoid data loss.',
    };
  }
  if (parsed?.version !== 2 || !parsed.contexts || typeof parsed.contexts !== 'object') {
    return {
      ok: false,
      error: 'Individual draft storage format is unrecognized; deletion aborted.',
    };
  }

  const nextContexts: Record<string, RawIndividualContext> = { ...parsed.contexts };
  delete nextContexts[contextKey];

  const ops: StorageMutationOp[] = [
    {
      key: INDIVIDUAL_REGULAR_STORAGE_KEY,
      action: 'set',
      value: JSON.stringify({ ...parsed, version: 2, contexts: nextContexts }),
    },
  ];

  // Also clean up any hidden-recent shortcut entry for this deleted draft
  const hiddenIds = loadHiddenRecentDraftIds(storage);
  const entryId = `ind::${contextKey}`;
  if (hiddenIds.includes(entryId)) {
    const remainingHidden = hiddenIds.filter((id) => id !== entryId);
    ops.push(
      remainingHidden.length > 0
        ? {
            key: RECENT_HIDDEN_STORAGE_KEY,
            action: 'set',
            value: JSON.stringify({ version: 1, hiddenIds: remainingHidden }),
          }
        : { key: RECENT_HIDDEN_STORAGE_KEY, action: 'remove' },
    );
  }

  return executeAtomicStorageMutations(storage, ops);
}

/**
 * Deletes/resets ONLY the selected corporate audited-accounts workspace (`businessId::assessmentYear`):
 * - Removes only the 7 audited-account slice keys for `(businessId, assessmentYear)`.
 * - Removes only that workspace's `assessmentDrafts`, `lastAuditedTabByBusiness`, and `journeyPositionByWorkspace` entries from `er_v13_shell`.
 * - Marks `clearedWorkspaces[sliceKey] = true` so sample company datasets NEVER resurrect on reload or reopen.
 * - Preserves ALL other businesses, other assessment years, `businesses` profile list, `revisionDrafts` (legacy corporate revision drafts), language, notifications, profile, and all individual drafts.
 */
export function resetCorporateWorkspaceScoped(
  storage: Pick<StorageLike, 'getItem' | 'setItem' | 'removeItem'> | null | undefined,
  businessId: string,
  assessmentYear: string,
  now = new Date(),
): AtomicMutationResult {
  if (!businessId?.trim() || !isValidAssessmentYearFormat(assessmentYear)) {
    return { ok: false, error: 'Invalid business or assessment year scope.' };
  }
  if (!storage) {
    return { ok: false, error: 'Browser storage is unavailable in this session.' };
  }

  const sliceKey = `${businessId}::${assessmentYear}`;
  let shellRaw: string | null = null;
  try {
    shellRaw = storage.getItem(SHELL_STORAGE_KEY);
  } catch {
    return { ok: false, error: 'Unable to read workspace metadata from browser storage.' };
  }

  let existingShell: RawShellData = {};
  if (shellRaw) {
    try {
      const env = JSON.parse(shellRaw) as RawStorageEnvelope<RawShellData>;
      if (env?.version !== STORAGE_SCHEMA_VERSION || !env.data || typeof env.data !== 'object') {
        return {
          ok: false,
          error: 'Workspace metadata format is unrecognized; reset aborted to protect other drafts.',
        };
      }
      existingShell = env.data;
    } catch {
      return {
        ok: false,
        error: 'Workspace metadata is malformed; reset aborted to protect other drafts.',
      };
    }
  }

  const nextAssessmentDrafts = { ...(existingShell.assessmentDrafts ?? {}) };
  delete nextAssessmentDrafts[sliceKey];

  const nextLastTab = { ...(existingShell.lastAuditedTabByBusiness ?? {}) };
  delete nextLastTab[sliceKey];
  // Never delete bare legacy `businessId` key if other years might still reference it,
  // unless we only remove the scoped `businessId::assessmentYear` key.

  const nextJourneyPos = { ...(existingShell.journeyPositionByWorkspace ?? {}) };
  delete nextJourneyPos[sliceKey];

  const nextClearedWorkspaces = {
    ...(existingShell.clearedWorkspaces ?? {}),
    [sliceKey]: true,
  };

  const nextShellEnvelope = {
    version: STORAGE_SCHEMA_VERSION,
    savedAt: now.toISOString(),
    data: {
      ...existingShell,
      selectedAssessmentYear: existingShell.selectedAssessmentYear ?? assessmentYear,
      lastAuditedTabByBusiness: nextLastTab,
      journeyPositionByWorkspace: nextJourneyPos,
      revisionDrafts: { ...(existingShell.revisionDrafts ?? {}) },
      assessmentDrafts: nextAssessmentDrafts,
      clearedWorkspaces: nextClearedWorkspaces,
      lastDraftSavedAt: existingShell.lastDraftSavedAt ?? null,
    },
  };

  const ops: StorageMutationOp[] = [
    // Write shell FIRST so if quota fails, nothing is partially deleted
    {
      key: SHELL_STORAGE_KEY,
      action: 'set',
      value: JSON.stringify(nextShellEnvelope),
    },
  ];

  for (const slice of CORPORATE_DRAFT_SLICES) {
    ops.push({
      key: makeCorporateSliceStorageKey(slice, businessId, assessmentYear),
      action: 'remove',
    });
  }

  // Also clean up any hidden-recent shortcut for this workspace
  const hiddenIds = loadHiddenRecentDraftIds(storage);
  const entryId = `corp::${sliceKey}`;
  if (hiddenIds.includes(entryId)) {
    const remainingHidden = hiddenIds.filter((id) => id !== entryId);
    ops.push(
      remainingHidden.length > 0
        ? {
            key: RECENT_HIDDEN_STORAGE_KEY,
            action: 'set',
            value: JSON.stringify({ version: 1, hiddenIds: remainingHidden }),
          }
        : { key: RECENT_HIDDEN_STORAGE_KEY, action: 'remove' },
    );
  }

  return executeAtomicStorageMutations(storage, ops);
}

/**
 * Checks whether a corporate workspace already has any saved user draft data
 * (assessment draft or any persisted audited-account slice in storage).
 */
export function hasSavedCorporateWorkspaceDraft(
  storage: Pick<StorageLike, 'length' | 'key' | 'getItem'> | null | undefined,
  businessId: string,
  assessmentYear: string,
): boolean {
  if (!storage || !businessId || !isValidAssessmentYearFormat(assessmentYear)) {
    return false;
  }
  const { drafts } = enumerateCorporateAuditedDrafts(storage, [{ id: businessId, name: businessId }]);
  const targetId = `corp::${businessId}::${assessmentYear}`;
  return drafts.some((d) => d.id === targetId);
}
