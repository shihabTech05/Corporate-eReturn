import test from 'node:test';
import assert from 'node:assert/strict';
import { isBottomRowService, orderServicesForLayout, type PortalServiceId } from './portal-layout';

const SAMPLE_SERVICES: readonly { id: PortalServiceId }[] = [
  { id: 'ereturn' },
  { id: 'etin' },
  { id: 'psr' },
  { id: 'trms' },
  { id: 'etds' },
  { id: 'etaxservice' },
];

test('bento layout preserves default desktop service sequence', () => {
  assert.deepEqual(
    orderServicesForLayout(SAMPLE_SERVICES, 'bento').map((service) => service.id),
    ['ereturn', 'etin', 'psr', 'trms', 'etds', 'etaxservice'],
  );
});

test('stacked layout places eTIN, eTDS, ReturnVerify beside eReturn and TRMS, eTaxService on bottom row', () => {
  assert.deepEqual(
    orderServicesForLayout(SAMPLE_SERVICES, 'stacked').map((service) => service.id),
    ['ereturn', 'etin', 'etds', 'psr', 'trms', 'etaxservice'],
  );
});

test('equal layout preserves Bangla 3x2 grid sequence', () => {
  assert.deepEqual(
    orderServicesForLayout(SAMPLE_SERVICES, 'equal').map((service) => service.id),
    ['etin', 'ereturn', 'psr', 'trms', 'etds', 'etaxservice'],
  );
});

test('isBottomRowService identifies bottom-row cards per layout', () => {
  assert.equal(isBottomRowService('etds', 'bento'), true);
  assert.equal(isBottomRowService('etaxservice', 'bento'), true);
  assert.equal(isBottomRowService('trms', 'bento'), false);

  assert.equal(isBottomRowService('trms', 'stacked'), true);
  assert.equal(isBottomRowService('etaxservice', 'stacked'), true);
  assert.equal(isBottomRowService('etds', 'stacked'), false);

  assert.equal(isBottomRowService('etaxservice', 'equal'), false);
});
