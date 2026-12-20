import { Injectable } from '@angular/core';

export const STORAGE_SCHEMA_VERSION = 1;
const STORAGE_PREFIX = 'er_v13_';

export interface StorageEnvelope<T> {
  readonly version: number;
  readonly savedAt: string;
  readonly data: T;
}

export interface StorageWriteResult {
  readonly ok: boolean;
  readonly error?: string;
}

@Injectable({ providedIn: 'root' })
export class StorageService {
  readonly lastError = { message: null as string | null };
  private readonly failedWrites = new Map<string, string>();

  makeKey(slice: string, businessId?: string | null, assessmentYear?: string | null): string {
    const parts = [STORAGE_PREFIX + slice];
    if (businessId) {
      parts.push(encodeURIComponent(businessId));
    }
    if (assessmentYear) {
      parts.push(encodeURIComponent(assessmentYear));
    }
    return parts.join('::');
  }

  getFailedWriteError(key: string): string | null {
    return this.failedWrites.get(key) ?? null;
  }

  hasFailedWrite(key: string): boolean {
    return this.failedWrites.has(key);
  }

  read<T>(key: string): T | null {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return null;
      }
      const raw = window.localStorage.getItem(key);
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw) as Partial<StorageEnvelope<T>>;
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        parsed.version !== STORAGE_SCHEMA_VERSION ||
        !('data' in parsed)
      ) {
        return null;
      }
      return parsed.data as T;
    } catch {
      // Malformed JSON or inaccessible storage; safely ignore so defaults load cleanly
      return null;
    }
  }

  write<T>(key: string, data: T): StorageWriteResult {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        const message = 'Browser storage is unavailable in this session.';
        this.lastError.message = message;
        this.failedWrites.set(key, message);
        return { ok: false, error: message };
      }
      const envelope: StorageEnvelope<T> = {
        version: STORAGE_SCHEMA_VERSION,
        savedAt: new Date().toISOString(),
        data,
      };
      window.localStorage.setItem(key, JSON.stringify(envelope));
      this.lastError.message = null;
      this.failedWrites.delete(key);
      return { ok: true };
    } catch (err) {
      const message =
        err instanceof DOMException && err.name === 'QuotaExceededError'
          ? 'Browser storage is full (QuotaExceededError). Changes remain in memory for this session.'
          : 'Unable to save to browser storage. Changes remain in memory for this session.';
      this.lastError.message = message;
      this.failedWrites.set(key, message);
      return { ok: false, error: message };
    }
  }

  remove(key: string): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      }
      this.failedWrites.delete(key);
    } catch {
      // Ignore storage removal errors
    }
  }

  clearAllPrototypeData(): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return;
      }
      const toDelete: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith(STORAGE_PREFIX)) {
          toDelete.push(k);
        }
      }
      toDelete.forEach((k) => window.localStorage.removeItem(k));
    } catch {
      // Ignore
    }
  }
}
