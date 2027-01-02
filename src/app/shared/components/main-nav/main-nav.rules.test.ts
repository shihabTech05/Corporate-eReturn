import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ROOT_SCALE_FORMULA,
  TYPOGRAPHY_SCALE,
  WINDOWS_TARGET_RESOLUTIONS,
  computeRootFontSizePx,
  computeScaledTypePx,
  formatGroupedTin,
  isDrawerNavMode,
  isNavItemActive,
  isDockItemActive,
  isLedgerNavActive,
  resolveDockItems,
  resolveNavAccountContext,
  resolveNavCount,
  resolveNavInitials,
  resolveNavLayoutMode,
} from './main-nav.rules.ts';

test('resolveNavLayoutMode switches cleanly between mobile, tablet drawer, and desktop sidebar', () => {
  assert.equal(resolveNavLayoutMode(320), 'mobile');
  assert.equal(resolveNavLayoutMode(390), 'mobile');
  assert.equal(resolveNavLayoutMode(760), 'mobile');
  assert.equal(resolveNavLayoutMode(761), 'tablet');
  assert.equal(resolveNavLayoutMode(768), 'tablet');
  assert.equal(resolveNavLayoutMode(1023), 'tablet');
  assert.equal(resolveNavLayoutMode(1024), 'desktop');
  assert.equal(resolveNavLayoutMode(1366), 'desktop');
  assert.equal(resolveNavLayoutMode(1920), 'desktop');
  assert.equal(resolveNavLayoutMode(2560), 'desktop');

  assert.equal(isDrawerNavMode(390), true);
  assert.equal(isDrawerNavMode(768), true);
  assert.equal(isDrawerNavMode(1024), false);
});

test('typography scale hits exact 16px body, 20px h2, 24px h1 at 1920x1080 with Poppins 400/600 weights', () => {
  assert.equal(TYPOGRAPHY_SCALE.fontFamily, 'Poppins');
  assert.equal(TYPOGRAPHY_SCALE.baseWeight, 400);
  assert.equal(TYPOGRAPHY_SCALE.boldWeight, 600);

  const optimal = computeScaledTypePx(1920);
  assert.equal(optimal.sm, 14);
  assert.equal(optimal.base, 16);
  assert.equal(optimal.h2, 20);
  assert.equal(optimal.h1, 24);
  assert.equal(optimal.display2xl, 32);

  // Mobile and tablet stay at legible 16px base
  assert.equal(computeRootFontSizePx(390), 16);
  assert.equal(computeRootFontSizePx(768), 16);
});

test('all 11 target Windows resolutions scale monotonically within safe bounds', () => {
  const sortedAsc = [...WINDOWS_TARGET_RESOLUTIONS].sort((a, b) => a.width - b.width);
  let prev = 0;
  for (const res of sortedAsc) {
    const fs = computeRootFontSizePx(res.width);
    assert.ok(fs >= ROOT_SCALE_FORMULA.minPx, `${res.label} root font ${fs}px below min`);
    assert.ok(fs <= ROOT_SCALE_FORMULA.maxPx, `${res.label} root font ${fs}px above max`);
    assert.ok(fs >= prev, `${res.label} root font ${fs}px decreased from ${prev}px`);
    prev = fs;
  }
});

test('isNavItemActive, resolveNavCount, and resolveDockItems support both account types', () => {
  const groupItem = {
    id: 'tax-record',
    label: 'Tax Record',
    icon: 'bi-folder2-open',
    children: [{ id: 'tax-record-return', label: 'Return', icon: 'bi-file' }],
  };
  assert.equal(isNavItemActive(groupItem, 'tax-record'), true);
  assert.equal(isNavItemActive(groupItem, 'tax-record-return'), true);
  assert.equal(isNavItemActive(groupItem, 'home'), false);

  assert.equal(resolveNavCount({ id: 'notifications', label: 'Notifications', icon: 'bi-bell' }, 3), 3);
  assert.equal(resolveNavCount({ id: 'notifications', label: 'Notifications', icon: 'bi-bell' }, 0), null);
  assert.equal(resolveNavCount({ id: 'home', label: 'Home', icon: 'bi-house', badgeCount: 2 }, 5), 2);
  assert.equal(resolveNavCount({ id: 'home', label: 'Home', icon: 'bi-house', badgeCount: 0 }, 5), null);

  assert.deepEqual(
    resolveDockItems('individual').map((i) => i.target),
    ['home', 'tax-record', 'ledger'],
  );
  const ledgerDock = resolveDockItems('individual')[2];
  assert.equal(ledgerDock.activeId, 'ledger-status');
  for (const id of ['ledger', 'ledger-status', 'ledger-source-tax', 'ledger-advance-tax', 'ledger-return-payment', 'ledger-environmental-surcharge', 'ledger-refund-adjustment', 'ledger-carry-forward', 'payment-transaction-history']) {
    assert.equal(isLedgerNavActive(id), true);
    assert.equal(isDockItemActive(ledgerDock, id), true);
  }
  assert.equal(isDockItemActive(ledgerDock, 'tax-record'), false);
  assert.equal(isDockItemActive(resolveDockItems('company')[2], 'ledger-status'), false);
  assert.deepEqual(
    resolveDockItems('company').map((i) => i.target),
    ['home', 'tax-record', 'report'],
  );
});

test('nav account context formats grouped TIN, initials, and bilingual portal labels', () => {
  assert.equal(formatGroupedTin('482910374652'), '4829 1037 4652');
  assert.equal(formatGroupedTin('12345'), '12345');

  assert.equal(resolveNavInitials('Nasim Rahman', 'individual'), 'NR');
  assert.equal(resolveNavInitials('Padma Textiles Ltd.', 'company'), 'PT');
  assert.equal(resolveNavInitials('', 'company'), 'CO');

  const indCtx = resolveNavAccountContext({
    accountType: 'individual',
    taxpayerName: 'Nasim Rahman',
    tin: '482910374652',
    lang: 'en',
  });
  assert.equal(indCtx.accountLabel, 'Individual Portal');
  assert.equal(indCtx.entityName, 'Nasim Rahman');
  assert.equal(indCtx.tinDisplay, 'TIN 4829 1037 4652');
  assert.equal(indCtx.initials, 'NR');

  const compBnCtx = resolveNavAccountContext({
    accountType: 'company',
    taxpayerName: 'Padma Textiles Ltd.',
    tin: '819203746512',
    lang: 'bn',
  });
  assert.equal(compBnCtx.accountLabel, 'কোম্পানি পোর্টাল');
  assert.equal(compBnCtx.tinDisplay, 'TIN 8192 0374 6512');
  assert.equal(compBnCtx.initials, 'PT');
});

test('tokens, shared CSS, and AppShell stay wired to the fluid scale and reusable nav components', () => {
  const tokensScss = readFileSync('src/app/shared/styles/tokens.scss', 'utf8');
  const sharedCss = readFileSync('public/assets/er-shared-tokens.css', 'utf8');
  const appShellHtml = readFileSync('src/app/shared/components/app-shell/app-shell.component.html', 'utf8');
  const appShellScss = readFileSync('src/app/shared/components/app-shell/app-shell.component.scss', 'utf8');
  const navListTs = readFileSync('src/app/shared/components/main-nav/portal-nav-list.component.ts', 'utf8');
  const bootstrapScss = readFileSync('src/app/shared/styles/bootstrap-overrides.scss', 'utf8');

  const expectedFormula = '--er-root-fs-desktop: clamp(14px, calc(10.8px + 0.270833vw), 17.5px);';
  const expectedSidebarWidth = '--er-sidebar-width: clamp(220px, 18vw, 242px);';

  assert.equal(tokensScss.includes(expectedFormula), true);
  assert.equal(sharedCss.includes(expectedFormula), true);
  assert.equal(tokensScss.includes(expectedSidebarWidth), true);
  assert.equal(sharedCss.includes(expectedSidebarWidth), true);
  assert.equal(appShellScss.includes('max-width: var(--er-sidebar-width);'), true);
  assert.equal(navListTs.includes('white-space: nowrap;'), false);
  assert.equal(bootstrapScss.includes('font-size: var(--er-root-fs-desktop);'), true);
  assert.equal(bootstrapScss.includes('font-size: var(--er-fs-xl);'), true);
  assert.equal(bootstrapScss.includes('font-size: var(--er-fs-lg);'), true);

  for (const selector of [
    '<er-portal-nav-rail',
    '<er-portal-nav-brand',
    '<er-portal-return-action',
    '<er-portal-nav-list',
    '<er-portal-utility-card',
    '<er-portal-mobile-dock',
  ]) {
    assert.equal(appShellHtml.includes(selector), true, `AppShell missing reusable component ${selector}`);
  }
});
