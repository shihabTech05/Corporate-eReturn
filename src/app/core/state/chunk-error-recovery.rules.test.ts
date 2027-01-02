import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHUNK_RELOAD_COOLDOWN_MS,
  SessionStorageLike,
  attemptChunkErrorReload,
  createChunkRecoveryCoordinator,
  isDynamicImportChunkError,
  resolveChunkRecoveryUrl,
} from './chunk-error-recovery.rules';

function createMemorySessionStorage(): SessionStorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => (map.has(k) ? map.get(k)! : null),
    setItem: (k, v) => {
      map.set(k, v);
    },
  };
}

test('isDynamicImportChunkError detects stale lazy chunk fetch failures including nested rejections', () => {
  assert.equal(
    isDynamicImportChunkError(
      new TypeError('Failed to fetch dynamically imported module: https://example.test/chunk-HDJNCJBC.js'),
    ),
    true,
  );
  assert.equal(
    isDynamicImportChunkError({
      rejection: new TypeError('Importing a module script failed.'),
    }),
    true,
  );
  assert.equal(
    isDynamicImportChunkError({ name: 'ChunkLoadError', message: 'Loading chunk 12 failed.' }),
    true,
  );
  assert.equal(isDynamicImportChunkError(new Error('Ordinary validation failure')), false);
  assert.equal(isDynamicImportChunkError(null), false);
});

test('attemptChunkErrorReload reloads once and blocks immediate repeat loops within cooldown', () => {
  const storage = createMemorySessionStorage();
  const reloads: string[] = [];

  const first = attemptChunkErrorReload({
    targetUrl: '/income-computation',
    storage,
    navigateOrReload: (url) => reloads.push(url),
    nowMs: 1_000,
  });
  assert.equal(first, true);
  assert.deepEqual(reloads, ['/income-computation']);

  const second = attemptChunkErrorReload({
    targetUrl: '/income-computation',
    storage,
    navigateOrReload: (url) => reloads.push(url),
    nowMs: 5_000,
  });
  assert.equal(second, false);
  assert.deepEqual(reloads, ['/income-computation']);

  const afterCooldown = attemptChunkErrorReload({
    targetUrl: '/income-computation',
    storage,
    navigateOrReload: (url) => reloads.push(url),
    nowMs: 1_000 + CHUNK_RELOAD_COOLDOWN_MS + 1,
  });
  assert.equal(afterCooldown, true);
  assert.deepEqual(reloads, ['/income-computation', '/income-computation']);
});

test('attemptChunkErrorReload avoids infinite reload loops when sessionStorage throws', () => {
  const brokenStorage: SessionStorageLike = {
    getItem: () => {
      throw new Error('SecurityError');
    },
    setItem: () => {
      throw new Error('SecurityError');
    },
  };
  let called = false;
  const didReload = attemptChunkErrorReload({
    targetUrl: '/tax-record/return',
    storage: brokenStorage,
    navigateOrReload: () => {
      called = true;
    },
  });
  assert.equal(didReload, false);
  assert.equal(called, false);
});

test('resolveChunkRecoveryUrl handles root and subpath base href without double prefixing', () => {
  assert.equal(resolveChunkRecoveryUrl('/', '/businesses'), '/businesses');
  assert.equal(resolveChunkRecoveryUrl('/', 'businesses'), '/businesses');
  assert.equal(resolveChunkRecoveryUrl('/Corporate-eReturn/', '/home'), '/Corporate-eReturn/home');
  assert.equal(
    resolveChunkRecoveryUrl('/Corporate-eReturn/', '/Corporate-eReturn/home'),
    '/Corporate-eReturn/home',
  );
  assert.equal(
    resolveChunkRecoveryUrl('/Corporate-eReturn/', 'https://example.test/home'),
    'https://example.test/home',
  );
});

test('createChunkRecoveryCoordinator suppresses duplicate chunk errors while reload is in flight', () => {
  const storage = createMemorySessionStorage();
  const actions: string[] = [];
  const coordinator = createChunkRecoveryCoordinator({
    getStorage: () => storage,
    getFallbackUrl: () => '/home',
    getBaseHref: () => '/',
    reload: () => actions.push('reload'),
    assign: (url) => actions.push(`assign:${url}`),
    nowMs: () => 2_000,
  });

  const chunkErr = new TypeError(
    'Failed to fetch dynamically imported module: https://example.test/chunk-HCYQQ7CC.js',
  );

  // Router navigation error triggers assign('/businesses')
  assert.equal(coordinator.recover(chunkErr, '/businesses'), true);
  assert.equal(coordinator.isReloadInFlight(), true);
  assert.deepEqual(actions, ['assign:/businesses']);

  // Subsequent ErrorHandler call with no targetPath must NOT trigger a conflicting reload('/home')
  assert.equal(coordinator.recover(chunkErr), true);
  assert.deepEqual(actions, ['assign:/businesses']);

  // Ordinary non-chunk errors still propagate normally
  assert.equal(coordinator.recover(new Error('Validation error')), false);
});

