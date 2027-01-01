import { ApplicationConfig, ErrorHandler, Injectable, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withNavigationErrorHandler } from '@angular/router';
import { APP_ROUTES } from './app.routes';
import {
  attemptChunkErrorReload,
  isDynamicImportChunkError,
} from './core/state/chunk-error-recovery.rules';

function resolveAbsoluteRouteUrl(targetPath: string): string {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return targetPath;
  }
  const baseHref = document.querySelector('base')?.getAttribute('href') || '/';
  const normalizedBase = baseHref.replace(/\/$/, '');
  const normalizedTarget = targetPath.startsWith('/') ? targetPath : `/${targetPath}`;
  return `${normalizedBase}${normalizedTarget}`;
}

function recoverFromStaleChunkError(err: unknown, targetPath?: string): boolean {
  if (typeof window === 'undefined' || !isDynamicImportChunkError(err)) {
    return false;
  }
  const fallbackPath = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  const destination = targetPath ? resolveAbsoluteRouteUrl(targetPath) : fallbackPath;
  return attemptChunkErrorReload({
    targetUrl: destination,
    storage: window.sessionStorage,
    navigateOrReload: (url) => {
      if (url === fallbackPath) {
        window.location.reload();
      } else {
        window.location.assign(url);
      }
    },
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
    provideRouter(
      APP_ROUTES,
      withNavigationErrorHandler((navigationError) => {
        recoverFromStaleChunkError(navigationError.error, navigationError.url);
      }),
    ),
    { provide: ErrorHandler, useClass: ChunkSafeErrorHandler },
  ],
};
