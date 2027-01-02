export const CHUNK_RELOAD_GUARD_KEY = 'er_chunk_reload_guard_v1';
export const CHUNK_RELOAD_COOLDOWN_MS = 15_000;

export interface SessionStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const CHUNK_ERROR_PATTERNS: readonly RegExp[] = [
  /Failed to fetch dynamically imported module/i,
  /Importing a module script failed/i,
  /error loading dynamically imported module/i,
  /Loading chunk [\w-]+ failed/i,
  /ChunkLoadError/i,
];

function extractErrorMessage(err: unknown, depth = 0): string {
  if (!err || depth > 3) {
    return '';
  }
  if (typeof err === 'string') {
    return err;
  }
  if (err instanceof Error) {
    const causeMsg = 'cause' in err ? extractErrorMessage((err as { cause?: unknown }).cause, depth + 1) : '';
    return `${err.name}: ${err.message}${causeMsg ? ` ${causeMsg}` : ''}`;
  }
  if (typeof err === 'object') {
    const rec = err as Record<string, unknown>;
    const parts = [
      typeof rec['name'] === 'string' ? rec['name'] : '',
      typeof rec['message'] === 'string' ? rec['message'] : '',
      rec['rejection'] ? extractErrorMessage(rec['rejection'], depth + 1) : '',
      rec['error'] ? extractErrorMessage(rec['error'], depth + 1) : '',
      rec['originalError'] ? extractErrorMessage(rec['originalError'], depth + 1) : '',
    ].filter(Boolean);
    return parts.join(' ');
  }
  return '';
}

export function isDynamicImportChunkError(err: unknown): boolean {
  const text = extractErrorMessage(err);
  if (!text) {
    return false;
  }
  return CHUNK_ERROR_PATTERNS.some((pattern) => pattern.test(text));
}

interface ReloadGuardState {
  readonly target: string;
  readonly timestamp: number;
}

export function attemptChunkErrorReload(options: {
  readonly targetUrl: string;
  readonly storage: SessionStorageLike | null | undefined;
  readonly navigateOrReload: (targetUrl: string) => void;
  readonly nowMs?: number;
}): boolean {
  const { targetUrl, storage, navigateOrReload, nowMs = Date.now() } = options;
  const normalizedTarget = targetUrl.trim() || '/';

  try {
    if (storage) {
      const raw = storage.getItem(CHUNK_RELOAD_GUARD_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ReloadGuardState>;
        if (
          parsed &&
          parsed.target === normalizedTarget &&
          typeof parsed.timestamp === 'number' &&
          nowMs - parsed.timestamp >= 0 &&
          nowMs - parsed.timestamp < CHUNK_RELOAD_COOLDOWN_MS
        ) {
          return false;
        }
      }
      storage.setItem(
        CHUNK_RELOAD_GUARD_KEY,
        JSON.stringify({ target: normalizedTarget, timestamp: nowMs }),
      );
    }
  } catch {
    // If sessionStorage is unavailable, avoid an unguarded reload loop.
    return false;
  }

  navigateOrReload(normalizedTarget);
  return true;
}

export function resolveChunkRecoveryUrl(baseHref: string, targetPath: string): string {
  const rawBase = baseHref.trim() || '/';
  const normalizedBase = rawBase === '/' ? '' : rawBase.replace(/\/+$/, '');
  const trimmedTarget = targetPath.trim() || '/';
  if (/^https?:\/\//i.test(trimmedTarget)) {
    return trimmedTarget;
  }
  const normalizedTarget = trimmedTarget.startsWith('/') ? trimmedTarget : `/${trimmedTarget}`;
  if (
    normalizedBase &&
    (normalizedTarget === normalizedBase || normalizedTarget.startsWith(`${normalizedBase}/`))
  ) {
    return normalizedTarget;
  }
  return `${normalizedBase}${normalizedTarget}`;
}

export function createChunkRecoveryCoordinator(options: {
  readonly getStorage: () => SessionStorageLike | null | undefined;
  readonly getFallbackUrl: () => string;
  readonly getBaseHref: () => string;
  readonly reload: () => void;
  readonly assign: (url: string) => void;
  readonly nowMs?: () => number;
}) {
  let reloadInFlight = false;

  return {
    isReloadInFlight: (): boolean => reloadInFlight,
    recover: (err: unknown, targetPath?: string): boolean => {
      if (!isDynamicImportChunkError(err)) {
        return false;
      }
      if (reloadInFlight) {
        return true;
      }
      const fallbackUrl = options.getFallbackUrl();
      const destination = targetPath
        ? resolveChunkRecoveryUrl(options.getBaseHref(), targetPath)
        : fallbackUrl;
      const triggered = attemptChunkErrorReload({
        targetUrl: destination,
        storage: options.getStorage(),
        nowMs: options.nowMs ? options.nowMs() : undefined,
        navigateOrReload: (url) => {
          reloadInFlight = true;
          if (url === fallbackUrl) {
            options.reload();
          } else {
            options.assign(url);
          }
        },
      });
      return triggered;
    },
  };
}

