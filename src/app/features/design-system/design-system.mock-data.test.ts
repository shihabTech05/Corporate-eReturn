import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PORTAL_NAV_ITEMS, buildIndividualPortalNavItems } from './design-system.mock-data';

describe('portal navigation structure', () => {
  it('builds the five approved Individual destinations with Submission and Tax Record children, without Notifications or Businesses', () => {
    const navItems = buildIndividualPortalNavItems();
    assert.deepEqual(
      navItems.map((item) => item.id),
      ['home', 'submission', 'tax-record', 'income-computation', 'payment-transaction-history'],
    );
    assert.deepEqual(navItems.find(i => i.id === 'submission')?.children?.map(i=>i.id), ['submission-regular']);
    assert.deepEqual(buildIndividualPortalNavItems(true).find(i=>i.id==='submission')?.children?.map(i=>i.id), ['submission-regular','revised-return']);
    assert.equal(navItems.some((i) => i.id === 'notifications'), false);
    assert.equal(navItems.some((i) => i.id === 'businesses'), false);

    const taxRecord = navItems.find((i) => i.id === 'tax-record');
    assert.equal(taxRecord?.route, '/tax-record/return');
    assert.equal(taxRecord?.children?.[0]?.route, '/tax-record/return');

    const ledger = navItems.find((i) => i.id === 'payment-transaction-history');
    assert.equal(ledger?.shortLabel, 'Transactions');
    assert.equal(ledger?.route, '/payment-transaction-history');
  });

  it('preserves Company main navigation including Businesses, Income Computation Sheet, and Notifications with flat Tax Record', () => {
    assert.deepEqual(
      PORTAL_NAV_ITEMS.map((item) => item.id),
      ['home', 'businesses', 'tax-record', 'income-computation', 'notifications'],
    );
    const companyTaxRecord = PORTAL_NAV_ITEMS.find((i) => i.id === 'tax-record');
    assert.equal(companyTaxRecord?.route, '/tax-record');
    assert.equal(companyTaxRecord?.children, undefined);
  });
});
