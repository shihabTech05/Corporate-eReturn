export const ACCOUNT_SESSION_STORAGE_KEY = 'ereturn-account-session-v1';
export const ACCOUNT_SESSION_BACKUP_PREFIX = 'ereturn-account-session-corrupt-backup-';

export type PortalAccountType = 'individual' | 'company' | 'unknown';

export interface AccountSession {
  readonly version: 1;
  readonly accountType: PortalAccountType;
  readonly taxpayerTin: string;
  readonly taxpayerName: string;
  readonly companyTin?: string;
  readonly directorTin?: string;
  readonly companyId?: string;
  readonly updatedAtIso: string;
}

export interface AccountSessionInput {
  readonly accountType: 'individual' | 'company';
  readonly taxpayerTin?: string;
  readonly taxpayerName?: string;
  readonly companyTin?: string;
  readonly directorTin?: string;
  readonly companyId?: string;
}

export type AccountSessionReadResult =
  | { readonly ok: true; readonly session: AccountSession | null }
  | { readonly ok: false; readonly corrupt: true; readonly raw: string; readonly error: string };

export type AccountSessionWriteResult =
  | { readonly ok: true; readonly session: AccountSession }
  | { readonly ok: false; readonly corrupt?: boolean; readonly error: string };

export function normalizeSessionTin(raw: unknown): string {
  return String(raw ?? '').replace(/\D/g, '');
}

export function isValidTwelveDigitTin(raw: unknown): boolean {
  return /^\d{12}$/.test(normalizeSessionTin(raw));
}

export function createUnknownAccountSession(): AccountSession {
  return {
    version: 1,
    accountType: 'unknown',
    taxpayerTin: '',
    taxpayerName: '',
    updatedAtIso: '',
  };
}

function isValidAccountType(value: unknown): value is PortalAccountType {
  return value === 'individual' || value === 'company' || value === 'unknown';
}

/**
 * Reads the persisted active account session without silently swallowing or overwriting
 * corrupted/unrecognized bytes.
 */
export function readAccountSession(
  storage: Pick<Storage, 'getItem'> | null | undefined,
): AccountSessionReadResult {
  if (!storage) {
    return { ok: true, session: null };
  }
  let raw: string | null = null;
  try {
    raw = storage.getItem(ACCOUNT_SESSION_STORAGE_KEY);
  } catch {
    return {
      ok: false,
      corrupt: true,
      raw: '',
      error: 'Browser storage could not be read for the active account session.',
    };
  }
  if (raw === null || raw === '') {
    return { ok: true, session: null };
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        ok: false,
        corrupt: true,
        raw,
        error: 'Saved account session data is corrupted and was preserved untouched.',
      };
    }
    const obj = parsed as Record<string, unknown>;
    if (obj['version'] !== 1 || !isValidAccountType(obj['accountType'])) {
      return {
        ok: false,
        corrupt: true,
        raw,
        error: 'Saved account session format is unrecognized and was preserved untouched.',
      };
    }
    const accountType = obj['accountType'];
    const taxpayerTin = normalizeSessionTin(obj['taxpayerTin']);
    const taxpayerName = typeof obj['taxpayerName'] === 'string' ? obj['taxpayerName'].trim() : '';
    const companyTin = typeof obj['companyTin'] === 'string' ? normalizeSessionTin(obj['companyTin']) : undefined;
    const directorTin = typeof obj['directorTin'] === 'string' ? normalizeSessionTin(obj['directorTin']) : undefined;
    const companyId = typeof obj['companyId'] === 'string' && obj['companyId'].trim() ? obj['companyId'].trim() : undefined;
    const updatedAtIso = typeof obj['updatedAtIso'] === 'string' ? obj['updatedAtIso'] : '';

    return {
      ok: true,
      session: {
        version: 1,
        accountType,
        taxpayerTin,
        taxpayerName,
        ...(companyTin ? { companyTin } : {}),
        ...(directorTin ? { directorTin } : {}),
        ...(companyId ? { companyId } : {}),
        updatedAtIso,
      },
    };
  } catch {
    return {
      ok: false,
      corrupt: true,
      raw,
      error: 'Saved account session JSON is malformed and was preserved untouched.',
    };
  }
}

/**
 * Persists a validated account session. Refuses to overwrite corrupted/unrecognized bytes
 * so existing browser data is never silently destroyed.
 */
export function saveAccountSession(
  storage: Pick<Storage, 'getItem' | 'setItem'> | null | undefined,
  input: AccountSessionInput,
  now = new Date(),
): AccountSessionWriteResult {
  if (!storage) {
    return { ok: false, error: 'Browser storage is unavailable.' };
  }
  const existing = readAccountSession(storage);
  if (!existing.ok) {
    return {
      ok: false,
      corrupt: true,
      error: existing.error,
    };
  }

  const cleanTin = normalizeSessionTin(input.taxpayerTin);
  const cleanCompanyTin = normalizeSessionTin(input.companyTin ?? (input.accountType === 'company' ? input.taxpayerTin : ''));
  const cleanDirectorTin = normalizeSessionTin(input.directorTin);
  const resolvedTin = input.accountType === 'company' ? cleanCompanyTin : cleanTin;

  const session: AccountSession = {
    version: 1,
    accountType: input.accountType,
    taxpayerTin: resolvedTin,
    taxpayerName: String(input.taxpayerName ?? '').trim(),
    ...(input.accountType === 'company' && cleanCompanyTin ? { companyTin: cleanCompanyTin } : {}),
    ...(input.accountType === 'company' && cleanDirectorTin ? { directorTin: cleanDirectorTin } : {}),
    ...(input.accountType === 'company' && input.companyId?.trim() ? { companyId: input.companyId.trim() } : {}),
    updatedAtIso: now.toISOString(),
  };

  try {
    storage.setItem(ACCOUNT_SESSION_STORAGE_KEY, JSON.stringify(session));
    return { ok: true, session };
  } catch {
    return {
      ok: false,
      error: 'Browser storage could not save the active account session. Existing data was preserved.',
    };
  }
}

/**
 * Clears the active account session (for Sign Out / Switch Account) without touching
 * any saved return drafts. Refuses to delete corrupt bytes silently.
 */
export function clearAccountSession(
  storage: Pick<Storage, 'getItem' | 'removeItem'> | null | undefined,
): { readonly ok: boolean; readonly corrupt?: boolean; readonly error?: string } {
  if (!storage) {
    return { ok: false, error: 'Browser storage is unavailable.' };
  }
  const existing = readAccountSession(storage);
  if (!existing.ok) {
    return { ok: false, corrupt: true, error: existing.error };
  }
  try {
    storage.removeItem(ACCOUNT_SESSION_STORAGE_KEY);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Browser storage could not clear the active account session.' };
  }
}

/**
 * Explicit user-initiated recovery for corrupted account session bytes: copies raw bytes
 * to a timestamped backup key first, then clears the primary key.
 */
export function archiveAndResetCorruptAccountSession(
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null | undefined,
  now = new Date(),
): { readonly ok: true; readonly backupKey: string | null } | { readonly ok: false; readonly error: string } {
  if (!storage) {
    return { ok: false, error: 'Browser storage is unavailable.' };
  }
  let raw: string | null = null;
  try {
    raw = storage.getItem(ACCOUNT_SESSION_STORAGE_KEY);
  } catch {
    return { ok: false, error: 'Could not read account session storage for recovery.' };
  }
  let backupKey: string | null = null;
  try {
    if (raw) {
      backupKey = `${ACCOUNT_SESSION_BACKUP_PREFIX}${now.toISOString().replace(/[-:TZ.]/g, '').slice(0, 14)}`;
      storage.setItem(backupKey, raw);
    }
    storage.removeItem(ACCOUNT_SESSION_STORAGE_KEY);
    return { ok: true, backupKey };
  } catch {
    return {
      ok: false,
      error: 'Could not archive corrupted account session data. Existing storage was preserved.',
    };
  }
}

/**
 * Checks whether the active account session is permitted to access an individual revision
 * draft belonging to `draftTaxpayerTin`.
 * - Company accounts: strictly blocked.
 * - Unknown / unauthenticated sessions: strictly blocked (must choose/sign in as matching individual).
 * - Individual accounts: requires a valid 12-digit active TIN matching the draft's 12-digit TIN.
 */
export function canAccessIndividualRevisionForTin(
  session: AccountSession | null | undefined,
  draftTaxpayerTin: string | null | undefined,
): boolean {
  if (!session || session.accountType !== 'individual') {
    return false;
  }
  const activeTin = normalizeSessionTin(session.taxpayerTin);
  const targetTin = normalizeSessionTin(draftTaxpayerTin);
  if (!isValidTwelveDigitTin(activeTin) || !isValidTwelveDigitTin(targetTin)) {
    return false;
  }
  return activeTin === targetTin;
}
