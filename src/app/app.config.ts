import {
  ApplicationConfig,
  ErrorHandler,
  Injectable,
  provideEnvironmentInitializer,
  provideZoneChangeDetection,
} from '@angular/core';
import { provideRouter, withNavigationErrorHandler } from '@angular/router';
import { APP_ROUTES } from './app.routes';
import { createChunkRecoveryCoordinator } from './core/state/chunk-error-recovery.rules';

const chunkRecovery = createChunkRecoveryCoordinator({
  getStorage: () => {
    try {
      return typeof window !== 'undefined' ? window.sessionStorage : null;
    } catch {
      return null;
    }
  },
  getFallbackUrl: () =>
    typeof window !== 'undefined'
      ? `${window.location.pathname}${window.location.search}${window.location.hash}`
      : '/',
  getBaseHref: () =>
    typeof document !== 'undefined'
      ? document.querySelector('base')?.getAttribute('href') || '/'
      : '/',
  reload: () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  },
  assign: (url) => {
    if (typeof window !== 'undefined') {
      window.location.assign(url);
    }
  },
});

function recoverFromStaleChunkError(err: unknown, targetPath?: string): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  return chunkRecovery.recover(err, targetPath);
}

let chunkListenersRegistered = false;

function registerWindowChunkErrorListeners(): void {
  if (typeof window === 'undefined' || chunkListenersRegistered) {
    return;
  }
  chunkListenersRegistered = true;

  window.addEventListener('vite:preloadError', (event) => {
    const payload = (event as Event & { payload?: unknown }).payload ?? event;
    if (recoverFromStaleChunkError(payload)) {
      event.preventDefault();
    }
  });

  window.addEventListener('unhandledrejection', (event) => {
    if (recoverFromStaleChunkError(event.reason)) {
      event.preventDefault();
    }
  });
}

@Injectable()
class ChunkSafeErrorHandler extends ErrorHandler {
  override handleError(error: unknown): void {
    if (recoverFromStaleChunkError(error)) {
      return;
    }
    super.handleError(error);
  }
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideEnvironmentInitializer(() => {
      registerWindowChunkErrorListeners();
    }),
    provideRouter(
      APP_ROUTES,
      withNavigationErrorHandler((navigationError) => {
        recoverFromStaleChunkError(navigationError.error, navigationError.url);
      }),
    ),
    { provide: ErrorHandler, useClass: ChunkSafeErrorHandler },
  ],
};
