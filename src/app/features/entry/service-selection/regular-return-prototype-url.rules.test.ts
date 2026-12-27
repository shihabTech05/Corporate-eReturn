import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { buildRegularReturnPrototypeUrl } from './regular-return-prototype-url.rules';

test('regular return prototype stays inside the configured Pages base path', () => {
  assert.equal(
    buildRegularReturnPrototypeUrl('https://example.test/Corporate-eReturn/'),
    'https://example.test/Corporate-eReturn/corporate-ereturn-interactive-prototype-rev10.html#/regular',
  );
});

test('regular return route replaces the incoming hash with the prototype start page', () => {
  assert.equal(
    buildRegularReturnPrototypeUrl('https://example.test/Corporate-eReturn/#/home'),
    'https://example.test/Corporate-eReturn/corporate-ereturn-interactive-prototype-rev10.html#/regular',
  );
});
