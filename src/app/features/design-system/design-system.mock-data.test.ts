import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PORTAL_NAV_ITEMS, buildIndividualPortalNavItems } from './design-system.mock-data';

describe('portal navigation structure', () => {
  it('builds four Individual destinations with Ledger children, with direct submission handled by the primary action, without Notifications or Businesses', () => {
    const navItems = buildIndividualPortalNavItems();
    assert.deepEqual(
      navItems.map((item) => item.id),
      ['home', 'tax-record', 'income-computation', 'ledger'],
    );
    assert.ok(navItems.filter(i => i.id !== 'ledger').every(i => !i.children?.length));
    assert.equal(navItems.some((i) => i.id === 'notifications'), false);
    assert.equal(navItems.some((i) => i.id === 'businesses'), false);

    const taxRecord = navItems.find((i) => i.id === 'tax-record');
    assert.equal(taxRecord?.route, '/tax-record/return');
    assert.equal(taxRecord?.children, undefined);

    const ledger = navItems.find((i) => i.id === 'ledger');
    assert.equal(ledger?.shortLabel, 'Ledger');
    assert.equal(ledger?.route, '/ledger/status');
    assert.deepEqual(ledger?.children?.map(i => i.id), [
      'ledger-status','ledger-source-tax','ledger-advance-tax','ledger-return-payment','ledger-environmental-surcharge',
      'ledger-refund-adjustment','ledger-carry-forward','payment-transaction-history',
    ]);
    assert.equal(ledger?.children?.at(-1)?.route, '/payment-transaction-history');
    assert.match(ledger?.icon ?? '', /^fi-rr-/);
    for (const child of ledger?.children ?? []) {
      assert.match(child.icon, /^fi-rr-/, `Ledger child ${child.id} must use Flaticon fi-rr-* icon`);
      assert.doesNotMatch(child.icon, /\bbi-/, `Ledger child ${child.id} must not use Bootstrap icon class`);
    }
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
