import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

function inlineScript(path: string): string {
  const html = readFileSync(path, 'utf8');
  const match = /<script>([\s\S]*?)<\/script>/.exec(html);
  assert.ok(match, 'Expected an inline routing script in ' + path);
  return match[1];
}

test('Pages fallback preserves a known route, query and fragment', () => {
  let destination = '';
  runInNewContext(inlineScript('public/404.html'), {
    location: {
      pathname: '/Corporate-eReturn/audited-accounts',
      search: '?tab=income-statement',
      hash: '#details',
      replace: (value: string) => { destination = value; },
    },
    encodeURIComponent,
  });
  assert.equal(destination, '/Corporate-eReturn/?__er_route=%2Faudited-accounts%3Ftab%3Dincome-statement%23details');
});

test('Pages fallback leaves missing assets and unknown routes alone', () => {
  let destination = '';
  runInNewContext(inlineScript('public/404.html'), {
    location: {
      pathname: '/Corporate-eReturn/missing.js',
      search: '',
      hash: '',
      replace: (value: string) => { destination = value; },
    },
    encodeURIComponent,
  });
  assert.equal(destination, '');
});

test('entry restores allowed routes and rejects external destinations', () => {
  for (const [target, expected] of [
    ['/audited-accounts?tab=notes#section', '/Corporate-eReturn/audited-accounts?tab=notes#section'],
    ['/tax-record/return', '/Corporate-eReturn/tax-record/return'],
    ['/payment-transaction-history', '/Corporate-eReturn/payment-transaction-history'],
    ['/notifications', '/Corporate-eReturn/notifications'],
    ['/profile', '/Corporate-eReturn/profile'],
    ['//example.org', ''],
    ['https://example.org', ''],
    ['/unknown', ''],
  ]) {
    let destination = '';
    runInNewContext(inlineScript('index.html'), {
      URLSearchParams,
      location: { search: '?__er_route=' + encodeURIComponent(target) },
      document: { querySelector: () => ({ getAttribute: () => '/Corporate-eReturn/' }) },
      history: { replaceState: (_a: unknown, _b: unknown, value: string) => { destination = value; } },
    });
    assert.equal(destination, expected);
  }
});
