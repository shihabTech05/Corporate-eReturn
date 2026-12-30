Warning: truncated output (original token count: 59982)
Total output lines: 3311

import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { chromium } from 'playwright-core';

const root = resolve('dist');
const prefix = '/Corporate-eReturn/';
const types = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon',
};
const server = createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  const relative = pathname.startsWith(prefix) ? pathname.slice(prefix.length) : '';
  let file = resolve(root, relative || 'index.html');
  if (!file.startsWith(root + sep)) { res.writeHead(403).end(); return; }
  if (!existsSync(file) || !statSync(file).isFile()) {
    if (extname(relative)) { res.writeHead(404).end(); return; }
    file = join(root, 'index.html');
  }
  res.setHeader('Content-Type', types[extname(file)] ?? 'application/octet-stream');
  if (extname(file) && extname(file) !== '.html') {
    res.setHeader('Cache-Control', 'public, max-age=300');
  }
  res.end(readFileSync(file));
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const base = `http://127.0.0.1:${server.address().port}${prefix}`;
async function addCapitalGainEntry(page, type) {
  await page.locator('.r-income-card-actions [data-act="r-gain-add"]').click();
  const dialog = page.getByRole('dialog', { name: 'Add Capital Gain Entry', exact: true });
  await dialog.locator('#r-gain-modal-type').fill(type);
  await dialog.getByRole('button', { name: 'Add Entry', exact: true }).click();
}
const executablePath = [process.env.CHROME_PATH, '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => p && existsSync(p));
if (!executablePath) throw new Error('Set CHROME_PATH to an installed Chrome or Chromium executable.');

let browser;
try {
  browser = await chromium.launch({ executablePath, headless: true });
  const entryContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const entryPage = await entryContext.newPage();
  const entryErrors = [];
  entryPage.on('pageerror', (error) => entryErrors.push(error.message));
  entryPage.on('console', (message) => {
    if (message.type() === 'error') entryErrors.push(`console: ${message.text()} (${message.location().url})`);
  });
  entryPage.on('requestfailed', (request) => {
    if (request.url().startsWith(base)) {
      entryErrors.push(`request failed: ${request.url()} (${request.failure()?.errorText ?? 'unknown'})`);
    }
  });
  await entryPage.goto(base);
  await entryPage.getByRole('heading', { name: 'Taxpayer Services', exact: true }).waitFor();
  // Let the initial favicon and other assets finish before the journey moves
  // between routes, so a navigation cannot abort an in-flight asset request.
  await entryPage.waitForLoadState('networkidle');
  assert.equal(await entryPage.locator('er-app-shell').count(), 0);
  await entryPage.locator('.tp-service--lead').click();
  const regChoiceDialog = entryPage.getByRole('dialog', { name: 'Are you registered in eReturn System?' });
  await regChoiceDialog.waitFor();
  // Verify Tab focus stays trapped inside the registration-choice dialog
  for (let t = 0; t < 6; t++) {
    await entryPage.keyboard.press('Tab');
    const insideDialog = await regChoiceDialog.evaluate((dialog) => dialog.contains(document.activeElement));
    assert.equal(insideDialog, true, 'Tab key focus must remain trapped inside registration-choice dialog');
  }
  await entryPage.getByRole('button', { name: 'I am already registered' }).click();
  await entryPage.getByRole('heading', { name: 'Sign in to eReturn', exact: true }).waitFor();

  // Office-style sign-in layout and its actual controls, with eReturn's own fields retained.
  const showcase = entryPage.locator('.tp-auth-page--signin .tp-showcase');
  const card = entryPage.locator('.tp-auth-page--signin .tp-auth-card');
  assert.equal(await showcase.isVisible(), true);
  const showcaseBox = await showcase.boundingBox();
  const cardBox = await card.boundingBox();
  const illustrationBox = await showcase.locator('.tp-slide-frame').boundingBox();
  assert.ok(showcaseBox.x + showcaseBox.width < cardBox.x);
  assert.equal(illustrationBox.height, 400);
  await entryPage.getByRole('button', { name: 'Pause slides' }).click();
  assert.equal(await entryPage.getByRole('button', { name: 'Play slides' }).getAttribute('aria-pressed'), 'true');
  await entryPage.getByRole('button', { name: 'Go to slide 2' }).click();
  await showcase.locator('.tp-carousel-dot.is-active[aria-label="Go to slide 2"]').waitFor();
  assert.equal(await entryPage.getByRole('button', { name: 'Go to slide 2' }).getAttribute('aria-current'), 'true');
  assert.match(await showcase.locator('img.is-active').getAttribute('src'), /slide_tax_certificate_\d+\.jpg$/);
  await entryPage.getByRole('button', { name: 'Go to slide 1' }).click();
  await entryPage.waitForFunction(() => {
    const image = document.querySelector('.tp-auth-page--signin .tp-slide-frame img.is-active');
    return image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0;
  });

  assert.ok((await entryPage.locator('.tp-auth-card .tp-card-back-btn').count()) === 1);
  assert.ok((await entryPage.locator('.tp-auth-card .tp-utility-icons').count()) === 1);

  const tin = entryPage.getByLabel("Taxpayer's Identification Number (TIN)");
  const password = entryPage.getByLabel('Password', { exact: true });
  await tin.fill('123456789012');
  await password.fill('example-password');
  assert.ok((await tin.boundingBox()).height >= 48);
  await entryPage.getByRole('button', { name: 'Show password' }).click();
  await entryPage.getByRole('button', { name: 'Hide password' }).waitFor();
  assert.equal(await password.getAttribute('type'), 'text');
  assert.equal(await entryPage.getByRole('button', { name: 'Hide password' }).getAttribute('aria-pressed'), 'true');
  await entryPage.getByRole('button', { name: 'Hide password' }).click();
  await entryPage.getByRole('button', { name: 'Show password' }).waitFor();
  assert.equal(await password.getAttribute('type'), 'password');
  await tin.clear();
  await password.clear();

  await entryPage.getByRole('button', { name: 'Help & Guide' }).click();
  await entryPage.getByRole('dialog', { name: 'Help & User Guide' }).waitFor();
  await entryPage.getByRole('dialog', { name: 'Help & User Guide' }).getByRole('button', { name: 'Close dialog' }).click();
  await entryPage.getByRole('button', { name: 'Forgot password?' }).click();
  await entryPage.getByRole('heading', { name: 'Reset Password' }).waitFor();
  assert.equal(await entryPage.locator('.tp-auth-page--signin.tp-auth-page--subview').count(), 1);
  await entryPage.locator('.tp-auth-card .tp-card-back-btn').click();
  await entryPage.getByRole('button', { name: 'Change mobile number' }).click();
  await entryPage.getByRole('heading', { name: 'Change Mobile Number' }).waitFor();
  assert.equal(await entryPage.locator('er-assessment-step-nav').count(), 1);
  assert.match(await entryPage.locator('.tp-slide-frame img.is-active').getAttribute('src'), /banner_change_mobile_\d+\.jpg$/);
  await entryPage.locator('#change-tin').fill('123456789012');
  await entryPage.locator('#change-mobile').fill('1712345678');
  await entryPage.getByRole('button', { name: 'Verify', exact: true }).click();
  await entryPage.locator('#change-otp').waitFor();
  await entryPage.locator('.tp-otp-timer-row').waitFor();
  assert.equal(await entryPage.locator('.tp-resend-btn').isDisabled(), true);
  await entryPage.locator('#change-otp').fill('123456');
  await entryPage.getByRole('button', { name: 'Confirm New Number', exact: true }).click();
  await entryPage.locator('.tp-auth-modal[role="dialog"]').waitFor();
  await entryPage.locator('.tp-auth-modal[role="dialog"]').getByRole('button', { name: 'Back to Sign in', exact: true }).click();
  await entryPage.getByRole('heading', { name: 'Sign in to eReturn', exact: true }).waitFor();
  await entryPage.getByRole('button', { name: 'Special Registration for NRB' }).click();
  await entryPage.getByRole('heading', { name: 'Special Registration for NRB' }).waitFor();
  await entryPage.locator('.tp-auth-card .tp-card-back-btn').click();
  await entryPage.getByRole('button', { name: 'Register', exact: true }).click();
  await entryPage.getByRole('dialog').getByRole('button', { name: 'Close notice' }).click();
  await entryPage.getByRole('heading', { name: 'Create an eReturn account' }).waitFor();
  await entryPage.getByRole('button', { name: 'Sign in', exact: true }).click();

  for (const [width, illustrationVisible] of [[1024, true], [768, false]]) {
    await entryPage.setViewportSize({ width, height: 900 });
    assert.equal(await entryPage.locator('.tp-showcase').isVisible(), illustrationVisible);
    assert.equal(await entryPage.locator('html').evaluate((html) => html.scrollWidth <= window.innerWidth), true);
  }
  await entryPage.setViewportSize({ width: 1440, height: 900 });
  if (process.env.LOGIN_PARITY_ARTIFACTS) {
    await entryPage.screenshot({ path: join(process.env.LOGIN_PARITY_ARTIFACTS, 'login-desktop.png') });
  }
  await entryPage.getByRole('button', { name: 'Sign in', exact: true }).click();
  await entryPage.waitForURL(/\/home$/);
  await entryPage.locator('er-app-shell').waitFor();
  await entryPage.locator('.er-dashboard').waitFor();
  assert.deepEqual(entryErrors, []);

  await entryPage.goto(base);
  await entryPage.waitForLoadState('networkidle');
  await entryPage.locator('.tp-service--lead').click();
  await entryPage.getByRole('button', { name: 'I am not yet registered' }).click();
  await entryPage.getByRole('dialog').getByRole('button', { name: 'Close notice' }).click();
  assert.equal(await entryPage.locator('.tp-auth-page--signin.tp-auth-page--subview').count(), 1);
  assert.equal(await entryPage.locator('er-assessment-step-nav').count(), 1);
  assert.match(await entryPage.locator('.tp-slide-frame img.is-active').getAttribute('src'), /banner_register_individual_\d+\.jpg$/);
  await entryPage.locator('#signup-type-company').click();
  await entryPage.locator('#signup-type-company.is-active').waitFor();
  assert.match(await entryPage.locator('.tp-slide-frame img.is-active').getAttribute('src'), /banner_register_company_\d+\.jpg$/);
  await entryPage.locator('#signup-type-individual').click();
  await entryPage.locator('#signup-type-individual.is-active').waitFor();
  assert.match(await entryPage.locator('.tp-slide-frame img.is-active').getAttribute('src'), /banner_register_individual_\d+\.jpg$/);
  await entryPage.getByRole('button', { name: 'Continue', exact: true }).click();
  await entryPage.locator('#signup-tin').waitFor();
  assert.equal(await entryPage.locator('.tp-auth-card .tp-inline-help').count(), 0);
  await entryPage.locator('#signup-tin').fill('123456789012');
  await entryPage.locator('#signup-mobile').fill('1712345678');
  await entryPage.getByRole('button', { name: 'Verify', exact: true }).click();
  await entryPage.getByPlaceholder('••••••').waitFor();
  await entryPage.locator('.tp-otp-timer-row').waitFor();
  assert.equal(await entryPage.locator('.tp-resend-btn').isDisabled(), true);
  await entryPage.getByPlaceholder('••••••').fill('123456');
  await entryPage.getByRole('button', { name: 'Confirm Registration', exact: true }).click();
  await entryPage.locator('.tp-auth-modal[role="dialog"]').waitFor();
  await entryPage.locator('.tp-auth-modal[role="dialog"]').getByRole('button', { name: 'Continue to dashboard', exact: true }).click();
  await entryPage.waitForURL(/\/home$/);
  await entryPage.locator('.er-dashboard').waitFor();
  const registrationStorage = await entryPage.evaluate(() => Object.values(localStorage).join('\n'));
  assert.equal(registrationStorage.includes('123456789012'), false);
  assert.equal(registrationStorage.includes('1712345678'), false);
  assert.deepEqual(entryErrors, []);

  for (const width of [390, 320]) {
    await entryPage.setViewportSize({ width, height: 844 });
    await entryPage.goto(base + '#/sign-in');
    await entryPage.getByRole('heading', { name: 'Sign in to eReturn', exact: true }).waitFor();
    assert.equal(await entryPage.locator('.tp-showcase').isVisible(), false);
    assert.ok((await entryPage.locator('#signin-tin').boundingBox()).height >= 48);
    assert.equal(await entryPage.locator('html').evaluate((html) => html.scrollWidth <= window.innerWidth), true);
    await entryPage.locator('.tp-auth-card .tp-language').click();
    await entryPage.getByLabel('টিআইএন নম্বর (TIN)').waitFor();
    assert.equal(await entryPage.locator('html').evaluate((html) => html.scrollWidth <= window.innerWidth), true);
    if (width === 390 && process.env.LOGIN_PARITY_ARTIFACTS) {
      await entryPage.screenshot({ path: join(process.env.LOGIN_PARITY_ARTIFACTS, 'login-mobile-bn.png'), fullPage: true });
    }
    await entryPage.locator('.tp-auth-card .tp-language').click();
  }
  await entryPage.setViewportSize({ width: 390, height: 844 });
  await entryPage.goto(base);
  await entryPage.getByRole('heading', { name: 'Taxpayer Services', exact: true }).waitFor();
  assert.equal(
    await entryPage.locator('html').evaluate((html) => html.scrollWidth <= window.innerWidth),
    true,
  );
  await entryPage.locator('.tp-service--lead').click();
  await entryPage.getByRole('button', { name: 'I am not yet registered' }).click();
  await entryPage.getByRole('dialog').getByRole('button', { name: 'Close notice' }).click();
  await entryPage.locator('#signup-type-company').click();
  await entryPage.getByRole('button', { name: 'Continue', exact: true }).click();
  await entryPage.locator('#signup-company-tin').fill('123456789012');
  await entryPage.locator('#signup-director-tin').fill('210987654321');
  await entryPage.locator('#signup-mobile').fill('1812345678');
  await entryPage.getByRole('button', { name: 'Verify', exact: true }).click();
  await entryPage.getByPlaceholder('••••••').fill('654321');
  await entryPage.getByRole('button', { name: 'Confirm Registration', exact: true }).click();
  await entryPage.locator('.tp-auth-modal[role="dialog"]').getByRole('button', { name: 'Continue to dashboard', exact: true }).click();
  await entryPage.waitForURL(/\/home$/);
  await entryPage.locator('.er-dashboard').waitFor();
  const companyRegistrationStorage = await entryPage.evaluate(() => Object.values(localStorage).join('\n'));
  assert.equal(companyRegistrationStorage.includes('210987654321'), false);
  assert.equal(companyRegistrationStorage.includes('1812345678'), false);
  assert.deepEqual(entryErrors, []);
  await entryContext.close();

  const compactLoginContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const compactLoginPage = await compactLoginContext.newPage();
  const compactIllustrationRequests = [];
  compactLoginPage.on('request', (request) => {
    if (/(slide_|banner_).*\.jpg/.test(request.url())) compactIllustrationRequests.push(request.url());
  });
  await compactLoginPage.goto(base + '#/sign-in');
  await compactLoginPage.getByRole('heading', { name: 'Sign in to eReturn', exact: true }).waitFor();
  await compactLoginPage.waitForTimeout(300);
  assert.deepEqual(compactIllustrationRequests, [], 'hidden desktop illustrations should not download on mobile');
  await compactLoginContext.close();

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(base + 'audited-accounts?tab=notes');
  await page.getByRole('heading', { name: 'Assessment information', exact: true }).waitFor();
  assert.match(page.url(), /regular-return/);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  const types = page.getByRole('group', { name: 'Business type' });
  await types.waitFor();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByText('Select a business type.', { exact: true }).waitFor();
  await types.getByRole('radio', { name: /^Service/ }).check();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('button', { name: 'Review assessment', exact: true }).click();
  await page.getByRole('heading', { name: 'Review tax assessment' }).waitFor();
  await page.getByRole('button', { name: 'Save & continue to auditor’s report' }).click();
  await page.getByRole('heading', { name: 'Create audit report to get started' }).waitFor();
  await page.getByRole('button', { name: 'View supplied auditor’s report' }).click();
  await page.getByRole('button', { name: 'Use supplied report' }).click();
  await page.getByRole('button', { name: /Next: Balance sheet/i }).click();
  await page.getByText('Step 3 of 10', { exact: true }).waitFor();
  await page.locator('header').getByRole('button', { name: 'Return to Dashboard', exact: true }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByText('Step 3 of 10', { exact: true }).waitFor();

  await page.goto(base + 'income-computation?tab=appendix-10');
  await page.getByText('Step 10 of 10', { exact: true }).waitFor();
  await page.locator('header').getByRole('button', { name: 'Return to Dashboard', exact: true }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByText('Step 3 of 10', { exact: true }).waitFor();

  await page.goto(base + 'audited-accounts?tab=auditor-report-view');
  await page.getByRole('heading', { name: "Independent Auditor's Report", exact: true }).waitFor();
  await page.getByRole('heading', { name: 'Statement of Financial Position (Balance Sheet)', exact: true }).waitFor();
  await page.getByText('Padma Textiles Ltd.', { exact: true }).first().waitFor();
  await page.getByRole('button', { name: "Back to Auditor's Report", exact: true }).waitFor();
  await page.getByRole('button', { name: 'Print', exact: true }).waitFor();
  await page.getByRole('button', { name: /Next: Income computation sheet/i }).click();
  await page.getByRole('button', { name: /Next: Appendix 10/i }).click();
  await page.locator('header').getByRole('button', { name: 'Return to Dashboard', exact: true }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByText('Step 10 of 10', { exact: true }).waitFor();
  assert.deepEqual(errors, []);
  await context.close();

  const auditContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await auditContext.addInitScript(() => {
    const now = new Date().toISOString();
    localStorage.setItem('er_v13_businesses', JSON.stringify({
      version: 1, savedAt: now,
      data: { businesses: [
        { id: 'biz-padma', name: 'Padma Textiles Ltd.', categories: ['Manufacturing And Trading'], financialYearEnd: '2026-06-30', statementBasis: 'separate', hasSuppliedFinancialDataset: true, updatedAtLabel: 'Acceptance fixture' },
      ], selectedBusinessId: 'biz-padma' },
    }));
    localStorage.setItem('er_v13_shell', JSON.stringify({
      version: 1, savedAt: now,
      data: {
        selectedAssessmentYear: '2025-2026',
        assessmentDrafts: {
          'biz-padma::2025-2026': {
            businessId: 'biz-padma', assessmentYear: '2025-2026', periodPreset: 'july-june',
            incomeFromDate: '2025-07-01', incomeToDate: '2026-06-30', assesseeStatus: 'Company',
            isPublicCompany: false, businessLocation: 'City Corporation',
            businessType: 'Manufacturing And Trading', appliedBusinessType: 'Manufacturing And Trading',
            hasTaxableIncome: 'yes', incomeHeads: ['Income from Business'], incomeSourceFlags: [], incomeSources: '',
            isFullyTaxExempt: 'no', hasCsrDonation: 'no', completed: true, updatedAtLabel: 'Acceptance fixture',
          },
        },
      },
    }));
  });
  const auditPage = await auditContext.newPage();
  const auditErrors = [];
  auditPage.on('pageerror', (error) => auditErrors.push(error.message));
  await auditPage.goto(base + 'audited-accounts?tab=balance-sheet');
  await auditPage.getByRole('tab', { name: 'Balance sheet', exact: true }).click();
  await auditPage.getByRole('button', { name: 'Extended View', exact: true }).click();
  const currentAssetGroup = auditPage.locator('.er-stmt-group-toggle').filter({ hasText: /^Current Asset$/ }).first();
  const ensureCurrentAssetGroupOpen = async () => {
    await auditPage.getByRole('button', { name: 'Extended View', exact: true }).click();
    await auditPage.waitForFunction(() => {
      const group = Array.from(document.querySelectorAll('.er-stmt-group-toggle'))
        .find((button) => button.textContent?.trim() === 'Current Asset');
      return group?.getAttribute('aria-expanded') === 'true';
    });
  };
  await ensureCurrentAssetGroupOpen();
  await auditPage.getByRole('button', { name: 'Add note and breakdown for Cash in hand', exact: true }).click();
  await auditPage.getByLabel('Note Number').fill('90');
  await auditPage.getByLabel('Note Name').fill('Audit cash reconciliation');
  await auditPage.getByRole('button', { name: /Note Description/ }).click();
  await auditPage.getByLabel('Note Description').fill('Synthetic acceptance hierarchy');
  await auditPage.getByRole('switch', { name: 'Want to add Calculation?' }).check();
  await auditPage.getByLabel('Row 1 Particulars', { exact: true }).fill('Cash reconciliation item');
  await auditPage.getByLabel('Row 1 30 JUN 2026 amount', { exact: true }).fill('100');
  await auditPage.getByLabel('Row 1 01 JUL 2025 amount', { exact: true }).fill('80');
  await auditPage.getByRole('button', { name: 'Save & Close', exact: true }).click();
  await ensureCurrentAssetGroupOpen();
  const currentCash = auditPage.getByRole('button', { name: /Cash in hand 30 JUN 2026 computed amount/ }).first();
  const priorCash = auditPage.getByRole('button', { name: /Cash in hand 01 JUL 2025 computed amount/ }).first();
  await currentCash.waitFor({ state: 'visible' });
  await priorCash.waitFor({ state: 'visible' });
  assert.match(await currentCash.innerText(), /100/);
  assert.match(await priorCash.innerText(), /80/);

  await auditPage.getByRole('tab', { name: 'Notes', exact: true }).click();
  const addAuditNote = async (noteNumber, title, parentLabel, current, prior) => {
    await auditPage.getByRole('button', { name: 'Add Note', exact: true }).click();
    await auditPage.getByRole('button', { name: 'Add Custom Field', exact: true }).click();
    await auditPage.getByLabel('Custom Note Title', { exact: true }).fill(title);
    await auditPage.getByRole('button', { name: 'Use Title', exact: true }).click();
    await auditPage.getByRole('button', { name: 'Proceed to Add Note', exact: true }).click();
    await auditPage.getByLabel('Note Number').fill(noteNumber);
    await auditPage.getByLabel('Note Title').fill(title);
    if (parentLabel) {
      await auditPage.getByLabel('Parent Note (Optional)').selectOption({ label: parentLabel });
    }
    if (current !== null) {
      const currentAmount = auditPage.getByLabel('30 JUN 2026 (BDT)', { exact: true });
      await currentAmount.fill(String(current));
      assert.equal(await currentAmount.inputValue(), String(current));
    }
    if (prior !== null) {
      const priorAmount = auditPage.getByLabel('01 JUL 2025 (BDT)', { exact: true });
      await priorAmount.fill(String(prior));
      assert.equal(await priorAmount.inputValue(), String(prior));
    }
    await auditPage.getByRole('button', { name: 'Save Note', exact: true }).click();
  };
  await addAuditNote('90.1', 'Audit level two', '90 Audit cash reconciliation', 0, 0);
  await addAuditNote('90.1.1', 'Audit level three A', '90.1 Audit level two', 17, -9);
  await addAuditNote('90.1.2', 'Audit level three B', '90.1 Audit level two', 23, 14);
  await auditPage.locator('.er-tree-select-btn').filter({ hasText: 'Audit cash reconciliation' }).click();
  const childTotals = await auditPage.locator('.er-note-summary-table:visible tfoot').innerText();
  if (!/40/.test(childTotals) || !/5/.test(childTotals)) {
    const debug = await auditPage.evaluate(() => ({
      noteStorage: Object.fromEntries(Object.entries(localStorage).filter(([key]) => /note/i.test(key))),
      summaries: Array.from(document.querySelectorAll('.er-notes-detail-card')).map((card) => ({ visible: !!card.getClientRects().length, title: card.querySelector('h3')?.innerText ?? '', table: card.querySelector('.er-note-summary-table')?.innerText ?? '' })),
      summaryRows: Array.from(document.querySelectorAll('.er-note-summary-table tbody tr')).map((row) => row.innerText),
      noteTitle: document.querySelector('.er-notes-detail-card h3')?.innerText ?? '',
    }));
    throw new Error('Nested note summary mismatch: ' + childTotals + ' ' + JSON.stringify(debug));
  }
  await auditPage.locator('.er-tree-select-btn').filter({ hasText: 'Audit cash reconciliation' }).click();
  const noteTree = await auditPage.getByRole('navigation', { name: 'Audited accounts notes index', exact: true }).innerText();
  assert.match(noteTree, /Audit level two/);
  assert.match(noteTree, /Audit level three A/);
  assert.match(noteTree, /Audit level three B/);

  await auditPage.reload();
  await auditPage.getByRole('tab', { name: 'Notes', exact: true }).click();
  await auditPage.locator('.er-tree-select-btn').filter({ hasText: 'Audit cash reconciliation' }).click();
  const persistedState = await auditPage.evaluate(() => {
    const shellRaw = localStorage.getItem('er_v13_shell');
    const keys = Object.keys(localStorage).filter((key) => /^er_v13_notes::/.test(key));
    return {
      selectedAssessmentYear: shellRaw ? JSON.parse(shellRaw).data?.selectedAssessmentYear ?? null : null,
      keys,
      notes: keys.flatMap((storageKey) => {
        const parsed = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
        return (parsed.data?.notes ?? []).map((note) => ({
          storageKey,
          id: note.id,
          noteNumber: note.noteNumber,
          parentId: note.parentId,
        }));
      }),
    };
  });
  const persistedFixtureNotes = persistedState.notes
    .filter((note) => note.noteNumber.startsWith('90.'))
    .sort((a, b) => a.noteNumber.localeCompare(b.noteNumber));
  assert.deepEqual(
    persistedFixtureNotes.map((note) => note.noteNumber),
    ['90.1', '90.1.1', '90.1.2'],
    JSON.stringify(persistedState),
  );
  const persistedByNumber = Object.fromEntries(persistedFixtureNotes.map((note) => [note.noteNumber, note]));
  // Note 90 is a balance-sheet-linked assignment saved with the statement slice, not a standalone note row.
  assert.equal(persistedByNumber['90.1'].parentId, 'ca-cash-in-hand');
  assert.equal(persistedByNumber['90.1.1'].parentId, persistedByNumber['90.1'].id);
  assert.equal(persistedByNumber['90.1.2'].parentId, persistedByNumber['90.1'].id);
  const levelTwoToggle = auditPage.getByRole('button', { name: 'Toggle sub-notes for 90.1 Audit level two', exact: true });
  if (await levelTwoToggle.getAttribute('aria-expanded') !== 'true') await levelTwoToggle.click();
  await auditPage.waitForFunction(() => {
    const toggle = document.querySelector('button[aria-label="Toggle sub-notes for 90.1 Audit level two"]');
    return toggle?.getAttribute('aria-expanded') === 'true';
  });
  assert.equal(await levelTwoToggle.getAttribute('aria-expanded'), 'true');
  const persistedTotals = await auditPage.locator('.er-note-summary-table:visible tfoot').innerText();
  assert.match(persistedTotals, /40/);
  assert.match(persistedTotals, /5/);
  const persistedTree = await auditPage.getByRole('navigation', { name: 'Audited accounts notes index', exact: true }).innerText();
  assert.match(persistedTree, /Audit level three A/);
  assert.match(persistedTree, /Audit level three B/);
  await auditPage.getByRole('tab', { name: 'Balance sheet', exact: true }).click();
  await ensureCurrentAssetGroupOpen();
  const cashAfterReload = auditPage.getByRole('button', { name: /Cash in hand 30 JUN 2026 computed amount/ });
  const priorCashAfterReload = auditPage.getByRole('button', { name: /Cash in hand 01 JUL 2025 computed amount/ });
  await cashAfterReload.waitFor({ state: 'visible' });
  assert.match(await cashAfterReload.innerText(), /^40$/, 'Balance Sheet Cash in hand rolls up signed nested Level 3 total (17 + 23 = 40)');
  assert.match(await priorCashAfterReload.innerText(), /^5$/, 'Balance Sheet Cash in hand prior rolls up signed nested Level 3 total (-9 + 14 = 5)');
  await auditPage.getByRole('tab', { name: 'Changes in equity', exact: true }).click();
  await auditPage.getByRole('heading', { name: 'Changes in Equity', exact: true }).waitFor();
  await auditPage.getByRole('button', { name: 'Summary View', exact: true }).click();
  await auditPage.getByRole('button', { name: 'Manage Fields', exact: true }).waitFor({ state: 'hidden' });
  assert.equal(await auditPage.locator('.er-eq-grand-bar').count(), 0);
  assert.equal(await auditPage.getByRole('button', { name: 'Manage Fields', exact: true }).count(), 0);
  await auditPage.getByRole('button', { name: 'Extended View', exact: true }).click();
  await auditPage.getByRole('button', { name: 'Manage Fields', exact: true }).waitFor({ state: 'visible' });
  assert.equal(await auditPage.getByRole('button', { name: 'Manage Fields', exact: true }).count(), 1);
  await auditPage.getByRole('tab', { name: "Auditor's report view", exact: true }).click();
  await auditPage.getByRole('heading', { name: 'Statement of Financial Position (Balance Sheet)', exact: true }).waitFor();
  const fullBsText = await auditPage.locator('#section-balance-sheet').innerText();
  assert.match(fullBsText, /Cash in hand[\s\S]*?90[\s\S]*?40[\s\S]*?5/, 'Full Report Balance Sheet shows rolled-up Note 90 values (40 / 5)');
  const fullNote90Text = await auditPage.locator('#section-note-90').innerText();
  assert.match(fullNote90Text, /40/, 'Full Report Note 90 summary shows rolled-up 40');
  assert.match(fullNote90Text, /5/, 'Full Report Note 90 summary shows rolled-up 5');
  await auditPage.getByRole('button', { name: "Back to Auditor's Report", exact: true }).waitFor();
  assert.deepEqual(auditErrors, []);
  await auditContext.close();

  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mobilePage = await mobile.newPage();
  await mobilePage.goto(base + 'audited-accounts?tab=notes');
  await mobilePage.getByRole('heading', { name: 'Assessment information', exact: true }).waitFor();
  await mobilePage.getByRole('button', { name: 'Close tax assessment panel', exact: true }).click();
  await mobilePage.goto(base + 'corporate-ereturn-interactive-prototype-rev10.html#/regular');
  await mobilePage.getByRole('heading', { name: 'Assessment information', exact: true }).waitFor();
  const mobileRev10HeadHeight = await mobilePage.locator('.r-workspace .work-head-inner').evaluate((el) => el.getBoundingClientRect().height);
  assert.equal(mobileRev10HeadHeight > 0 && mobileRev10HeadHeight <= 80, true, `Rev10 mobile header should remain compact (got ${mobileRev10HeadHeight}px)`);
  assert.equal(await mobilePage.getByText('Step 1 of 8', { exact: true }).count(), 1);
  assert.equal(await mobilePage.locator('.r-steps [data-act="r-step"]').count(), 8);
  await mobilePage.locator('.r-steps [data-act="r-step"][data-id="ledger"]').click();
  await mobilePage.getByRole('heading', { name: 'Ledger', exact: true }).waitFor();
  assert.equal(await mobilePage.locator('table.ledger-table').count(), 1);
  assert.equal(await mobilePage.locator('table.ledger-table input, table.ledger-table select, table.ledger-table textarea').count(), 0);
  await mobilePage.locator('.r-steps [data-act="r-step"][data-id="assessment"]').click();
  await mobilePage.getByRole('heading', { name: 'Assessment information', exact: true }).waitFor();
  await mobilePage.getByRole('button', { name: 'Continue', exact: true }).click();
  for (const category of ['rent', 'agriculture', 'business', 'financialAssets', 'otherSources']) {
    await mobilePage.locator(`[data-act="r-income"][data-id="${category}"]`).click();
    assert.equal(await mobilePage.locator('.r-form-workspace').count(), 1, `shared workspace for ${category}`);
    assert.equal(await mobilePage.locator('.r-form-groups').count(), 1);
    assert.equal(await mobilePage.locator('.r-form-summary').count(), 1);
  }
  await mobilePage.locator('[data-act="r-income"][data-id="capitalGain"]').click();
  const gainDialog = mobilePage.getByRole('dialog', { name: 'Add Capital Gain Entry', exact: true });
  await mobilePage.locator('.r-income-card-actions [data-act="r-gain-add"]').click();
  await gainDialog.locator('#r-gain-modal-type').fill('Transfer of property (Land Only)');
  await gainDialog.locator('#r-gain-modal-type').press('Escape');
  await gainDialog.waitFor({ state: 'hidden' });
  assert.equal(await mobilePage.locator('.r-entry').count(), 0);
  await addCapitalGainEntry(mobilePage, 'Transfer of property (Land Only)');
  await mobilePage.getByText('0 / 4 done', { exact: true }).waitFor();
  assert.equal(await mobilePage.locator('.r-form-summary').evaluate(el => el.getBoundingClientRect().right <= window.innerWidth), true);
  await mobilePage.locator('.r-form-main').getByRole('button', { name: 'Add entry', exact: true }).click();
  assert.equal(await mobilePage.locator('.r-form-entry-tabs button').count(), 2);
  await mobilePage.getByRole('button', { name: 'Entry 1', exact: true }).click();
  await mobilePage.locator('.r-form-summary').getByRole('button', { name: /Sale Deed Value/ }).click();
  assert.equal(await mobilePage.getByLabel('Sale Deed Value', { exact: true }).isVisible(), true);
  await mobile.close();

  const handoff = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await handoff.addInitScript(() => {
    if (localStorage.getItem('er_v13_businesses')) return;
    const now = new Date().toISOString();
    localStorage.setItem('er_v13_businesses', JSON.stringify({
      version: 1,
      savedAt: now,
      data: {
        businesses: [
          { id: 'biz-padma', name: 'Padma Textiles Ltd.', categories: ['Manufacturing And Trading'], financialYearEnd: '2026-06-30', statementBasis: 'separate', hasSuppliedFinancialDataset: true, updatedAtLabel: 'Acceptance fixture' },
          { id: 'biz-shapla', name: 'Shapla Consulting Ltd.', categories: ['Service'], financialYearEnd: '2026-06-30', statementBasis: 'separate', hasSuppliedFinancialDataset: false, updatedAtLabel: 'Acceptance fixture' },
          { id: 'biz-meghna', name: 'Meghna Imports Ltd.', categories: ['Trading'], financialYearEnd: '2026-06-30', statementBasis: 'separate', hasSuppliedFinancialDataset: false, updatedAtLabel: 'Acceptance fixture' },
        ],
        selectedBusinessId: 'biz-shapla',
      },
    }));
    localStorage.setItem('er_v13_shell', JSON.stringify({
      version: 1,
      savedAt: now,
      data: { selectedAssessmentYear: '2025-2026' },
    }));
  });
  const handoffPage = await handoff.newPage();
  await handoffPage.goto(base + 'home');
  // Incomplete assessment "Start assessment" CTA stays inside Angular tax-assessment flow instead of jumping to rev10.html
  await handoffPage.getByRole('button', { name: 'Start assessment', exact: true }).click();
  await handoffPage.waitForURL(/\/regular-return\?start=assessment/);
  await handoffPage.getByRole('heading', { name: 'Assessment information', exact: true }).waitFor();
  await handoffPage.goto(base + 'home');
  await handoffPage.getByRole('button', { name: /Regular eReturn/ }).first().click();
  await handoffPage.waitForURL(/corporate-ereturn-interactive-prototype-rev10\.html#\/regular/);
  await handoffPage.getByText('Shapla Consulting Ltd. · AY 2025-2026', { exact: true }).waitFor();
  const rev10HeadHeight = await handoffPage.locator('.r-workspace .work-head-inner').evaluate((el) => el.getBoundingClientRect().height);
  assert.equal(rev10HeadHeight > 0 && rev10HeadHeight <= 80, true, `Rev10 desktop header should remain single-row (got ${rev10HeadHeight}px)`);
  const unlabelledAssessmentSelects = await handoffPage.locator('select').evaluateAll((selects) =>
    selects.filter((select) => !select.id || !Array.from(select.labels).some((label) => label.control === select))
      .map((select) => select.outerHTML)
  );
  assert.deepEqual(unlabelledAssessmentSelects, []);
  assert.equal(await handoffPage.getByLabel('Return scheme', { exact: true }).count(), 1);
  await handoffPage.locator('[data-act="r-step"][data-id="income"]').click();
  await handoffPage.getByRole('button', { name: /Income from Financial Assets/ }).click();
  await handoffPage.locator('.r-form-empty').getByRole('button', { name: 'Add declaration', exact: true }).click();
  await handoffPage.getByLabel('Financial asset type', { exact: true }).waitFor();
  await handoffPage.getByLabel('TDS', { exact: true }).fill('321');
  await handoffPage.getByRole('button', { name: 'Save draft', exact: true }).click();

  await handoffPage.goto(base + 'home');
  await handoffPage.evaluate(() => {
    const business = JSON.parse(localStorage.getItem('er_v13_businesses'));
    business.data.selectedBusinessId = 'biz-meghna';
    localStorage.setItem('er_v13_businesses', JSON.stringify(business));
    const shell = JSON.parse(localStorage.getItem('er_v13_shell'));
    shell.data.selectedAssessmentYear = '2024-2025';
    localStorage.setItem('er_v13_shell', JSON.stringify(shell));
  });
  await handoffPage.reload();
  await handoffPage.getByRole('button', { name: /Regular eReturn/ }).first().click();
  await handoffPage.waitForURL(/corporate-ereturn-interactive-prototype-rev10\.html#\/regular/);
  await handoffPage.getByText('Meghna Imports Ltd. · AY 2024-2025', { exact: true }).waitFor();
  await handoffPage.locator('[data-act="r-step"][data-id="income"]').click();
  const isolatedEntries = await handoffPage.evaluate(() => {
    const registry = JSON.parse(localStorage.getItem('corporate-ereturn-regular-v2') ?? '{}');
    return registry.contexts?.['meghna|2024-2025']?.entries?.financialAssets ?? null;
  });
  assert.deepEqual(isolatedEntries, []);

  await handoffPage.goto(base + 'home');
  await handoffPage.evaluate(() => {
    const business = JSON.parse(localStorage.getItem('er_v13_businesses'));
    business.data.selectedBusinessId = 'biz-shapla';
    localStorage.setItem('er_v13_businesses', JSON.stringify(business));
    const shell = JSON.parse(localStorage.getItem('er_v13_shell'));
    shell.data.selectedAssessmentYear = '2025-2026';
    localStorage.setItem('er_v13_shell', JSON.stringify(shell));
  });
  await handoffPage.reload();
  await handoffPage.getByRole('button', { name: /Regular eReturn/ }).first().click();
  await handoffPage.waitForURL(/corporate-ereturn-interactive-prototype-rev10\.html#\/regular/);
  await handoffPage.getByText('Shapla Consulting Ltd. · AY 2025-2026', { exact: true }).waitFor();
  await handoffPage.locator('[data-act="r-step"][data-id="income"]').click();
  await handoffPage.getByRole('button', { name: /Income from Financial Assets/ }).click();
  assert.equal(await handoffPage.getByLabel('TDS', { exact: true }).inputValue(), '321');

  await handoffPage.locator('[data-act="r-step"][data-id="assessment"]').click();
  await handoffPage.locator('[data-rbool="foreign"]').check();
  await handoffPage.locator('[data-rbool="voluntary"]').check();
  await handoffPage.getByRole('group', { name: 'Any taxable income in the income year?' })
    .getByRole('radio', { name: 'No', exact: true }).check();
  const clearedControls = await handoffPage.locator('[data-rhead]').evaluateAll((inputs) =>
    inputs.map((input) => ({ checked: input.checked, disabled: input.disabled }))
  );
  assert.equal(clearedControls.length, 6);
  assert.equal(clearedControls.every((input) => !input.checked && input.disabled), true);
  assert.equal(await handoffPage.locator('[data-rbool="foreign"]').isChecked(), false);
  assert.equal(await handoffPage.locator('[data-rbool="voluntary"]').isChecked(), false);

  const retainedDraft = await handoffPage.evaluate(() => {
    const registry = JSON.parse(localStorage.getItem('corporate-ereturn-regular-v2') ?? '{}');
    const context = Object.values(registry.contexts ?? {}).find((entry) =>
      entry?.assessment?.year === '2025-2026' && entry?.entries?.financialAssets?.length
    );
    return context ? {
      heads: context.assessment.heads,
      foreign: context.assessment.foreign,
      voluntary: context.assessment.voluntary,
      financialAssets: context.entries.financialAssets,
    } : null;
  });
  assert.deepEqual(retainedDraft?.heads, []);
  assert.equal(retainedDraft?.foreign, false);
  assert.equal(retainedDraft?.voluntary, false);
  assert.equal(retainedDraft?.financialAssets?.[0]?.tds, 321);

  await handoffPage.locator('[data-act="r-step"][data-id="income"]').click();
  await handoffPage.getByText('No income heads selected', { exact: true }).waitFor();
  const excludedTds = handoffPage.locator('.r-totals > div')
    .filter({ hasText: 'Source-tax credit included' });
  assert.equal(await excludedTds.locator('strong').innerText(), '0');
  await handoffPage.locator('[data-act="r-step"][data-id="payment"]').click();
  assert.equal(
    await handoffPage.getByLabel('Source tax credit included in this draft', { exact: true }).inputValue(),
    '0',
  );

  await handoffPage.locator('[data-act="r-step"][data-id="assessment"]').click();
  await handoffPage.getByRole('group', { name: 'Any taxable income in the income year?' })
    .getByRole('radio', { name: 'Yes', exact: true }).check();
  await handoffPage.locator('[data-rhead="financialAssets"]').check();
  await handoffPage.locator('[data-rhead="otherSources"]').check();
  await handoffPage.locator('[data-act="r-step"][data-id="income"]').click();
  assert.equal(await handoffPage.getByLabel('TDS', { exact: true }).inputValue(), '321');
  const restoredTds = handoffPage.locator('.r-totals > div')
    .filter({ hasText: 'Source-tax credit included' });
  assert.equal(await restoredTds.locator('strong').innerText(), '321');
  await handoffPage.getByRole('button', { name: 'Add declaration', exact: true }).click();
  const dividendSelectors = handoffPage.getByLabel('Financial asset type', { exact: true });
  await dividendSelectors.last().selectOption({ label: 'Dividend (Any kind)' });
  await handoffPage.getByLabel('Name of company', { exact: true }).last().fill('AUDIT DIVIDEND COMPANY');
  await handoffPage.getByLabel('Gross dividend amount', { exact: true }).fill('500');
  await handoffPage.getByLabel('TDS', { exact: true }).last().fill('90');
  await handoffPage.getByRole('button', { name: 'Save draft', exact: true }).click();
  await handoffPage.reload();
  await handoffPage.locator('[data-act="r-step"][data-id="income"]').click();
  await handoffPage.getByRole('button', { name: /Income from Financial Assets/ }).click();
  assert.equal(await handoffPage.locator('.r-totals > div').filter({ hasText: 'Source-tax credit included' }).locator('strong').innerText(), '321');
  await handoffPage.locator('.r-form-group-button').filter({ hasText: 'Dividend (Any kind)' }).click();
  await handoffPage.getByLabel('Depositing Authority / Person / Company', { exact: true }).fill('AUDIT DIVIDEND COMPANY');
  await handoffPage.getByLabel('Payment Document Type', { exact: true }).selectOption('Certificate');
  await handoffPage.getByLabel('Challan/ Certificate Reference No.', { exact: true }).fill('AUDIT-DIVIDEND-INLINE');
  await handoffPage.getByLabel('Challan/ Certificate Date', { exact: true }).fill('2025-12-01');
  await handoffPage.getByLabel('Challan/ Certificate Amount', { exact: true }).fill('75');
  await handoffPage.getByLabel('Claimed Amount', { exact: true }).fill('75');
  await handoffPage.getByRole('button', { name: 'Save source tax claim', exact: true }).last().click();
  assert.equal(await handoffPage.locator('.r-totals > div').filter({ hasText: 'Source-tax credit included' }).locator('strong').innerText(), '396');
  await handoffPage.getByLabel('TDS', { exact: true }).last().fill('30');
  await handoffPage.getByRole('button', { name: 'Save draft', exact: true }).click();
  await handoffPage.reload();
  await handoffPage.locator('[data-act="r-step"][data-id="income"]').click();
  await handoffPage.getByRole('button', { name: /Income from Financial Assets/ }).click();
  await handoffPage.locator('.r-form-group-button').filter({ hasText: 'Dividend (Any kind)' }).click();
  assert.equal(await handoffPage.getByLabel('TDS', { exact: true }).last().inputValue(), '30');
  assert.equal(await handoffPage.locator('.r-totals > div').filter({ hasText: 'Source-tax credit included' }).locator('strong').innerText(), '396');
  assert.match(await handoffPage.locator('.r-entry').last().innerText(), /Saved claim:.*75/);
  await handoffPage.locator('[data-act="r-step"][data-id="payment"]').click();
  assert.equal(await handoffPage.getByLabel('Source tax credit included in this draft', { exact: true }).inputValue(), '396');

  // eLedger-style claims stay beside the source declaration and reconcile once per saved claim.
  const enterInlineClaim = async (category, type, reference, amount, duplicate = false) => {
    await handoffPage.locator('[data-act="r-step"][data-id="income"]').click();
    await handoffPage.locator(`[data-act="r-income"][data-id="${category}"]`).click();
    if (duplicate) await handoffPage.locator('.r-income-card-actions').getByRole('button', { name: 'Add declaration', exact: true }).click();
    else await handoffPage.locator('.r-form-empty').getByRole('button', { name: 'Add declaration', exact: true }).click();
    const typeLabel = category === 'financialAssets' ? 'Financial asset type' : 'Other source type';
    await handoffPage.getByLabel(typeLabel, { exact: true }).last().selectOption({ label: type });
    await handoffPage.getByLabel('TDS', { exact: true }).last().fill(String(amount));
    await handoffPage.getByLabel('Depositing Authority / Person / Company', { exact: true }).last().fill('AUDIT CLAIM TEST');
    await handoffPage.getByLabel('Payment Document Type', { exact: true }).last().selectOption('Certificate');
    await handoffPage.getByLabel('Challan/ Certificate Reference No.', { exact: true }).last().fill(reference);
    await handoffPage.getByLabel('Challan/ Certificate Date', { exact: true }).last().fill('2025-12-01');
    await handoffPage.getByLabel('Challan/ Certificate Amount', { exact: true }).last().fill(String(amount));
    await handoffPage.getByLabel('Claimed Amount', { exact: true }).last().fill(String(amount));
    await handoffPage.getByRole('button', { name: 'Save source tax claim', exact: true }).last().click();
  };
  const sourceCredit = async () => {
    await handoffPage.locator('[data-act="r-step"][data-id="payment"]').click();
    return Number(await handoffPage.getByLabel('Source tax credit included in this draft', { exact: true }).inputValue());
  };
  await enterInlineClaim('otherSources', 'Royalty', 'AUDIT-ROYALTY-INLINE', 75);
  assert.equal(await sourceCredit(), 471);
  await handoffPage.locator('[data-act="r-step"][data-id="income"]').click();
  await handoffPage.locator('[data-act="r-income"][data-id="otherSources"]').click();
  await handoffPage.getByRole('button', { name: 'Add declaration', exact: true }).click();
  await handoffPage.getByLabel('Other source type', { exact: true }).last().selectOption({ label: 'Royalty' });
  await handoffPage.getByLabel('TDS', { exact: true }).last().fill('75');
  await handoffPage.getByLabel('Depositing Authority / Person / Company', { exact: true }).last().fill('AUDIT CLAIM TEST');
  await handoffPage.getByLabel('Payment Document Type', { exact: true }).last().selectOption('Certificate');
  await handoffPage.getByLabel('Challan/ Certificate Reference No.', { exact: true }).last().fill('AUDIT-ROYALTY-INLINE');
  await handoffPage.getByLabel('Challan/ Certificate Date', { exact: true }).last().fill('2025-12-01');
  await handoffPage.getByLabel('Challan/ Certificate Amount', { exact: true }).last().fill('75');
  await handoffPage.getByLabel('Claimed Amount', { exact: true }).last().fill('80');
  await handoffPage.getByRole('button', { name: 'Save source tax claim', exact: true }).last().click();
  assert.match(await handoffPage.locator('#toast').innerText(), /cannot be greater/i);
  await handoffPage.getByLabel('Claimed Amount', { exact: true }).last().fill('75');
  await handoffPage.getByRole('button', { name: 'Save source tax claim', exact: true }).last().click();
  assert.match(await handoffPage.locator('#toast').innerText(), /already claimed/i);
  assert.equal(await sourceCredit(), 471);
  await handoffPage.locator('[data-act="r-step"][data-id="income"]').click();
  await handoffPage.locator('[data-act="r-income"][data-id="otherSources"]').click();
  await handoffPage.locator('.r-entry').last().getByRole('button', { name: 'Remove declaration', exact: true }).click();
  await handoffPage.locator('.r-entry').last().getByRole('button', { name: 'Remove declaration', exact: true }).click();

  await enterInlineClaim('otherSources', 'Fees for Technical Services', 'AUDIT-SERVICE-INLINE', 40);
  assert.equal(await sourceCredit(), 436);
  await handoffPage.locator('[data-act="r-step"][data-id="income"]').click();
  await handoffPage.locator('[data-act="r-income"][data-id="otherSources"]').click();
  await handoffPage.locator('.r-entry').last().getByRole('button', { name: 'Remove declaration', exact: true }).click();
  await enterInlineClaim('financialAssets', 'Interest/Profit (Bank/FI)', 'AUDIT-BANK-INLINE', 60, true);
  assert.equal(await sourceCredit(), 456);
  await handoffPage.locator('[data-act="r-step"][data-id="income"]').click();
  await handoffPage.locator('[data-act="r-income"][data-id="financialAssets"]').click();
  await handoffPage.locator('.r-entry').last().getByRole('button', { name: 'Remove declaration', exact: true }).click();
  assert.equal(await sourceCredit(), 396);

  // Check the visible return-line arithmetic with synthetic values, independently of tax-rate rules.
  for (const [key, value] of Object.entries({
    grossTaxBeforeRebate: 1000, investmentRebate: 100, firmAopRebate: 50, foreignRebate: 25,
    otherRebate: 25, minimumTax: 900, turnoverTax: 700, delayPenaltyOther: 50,
    advanceTax: 40, taxPaidWithReturn: 20, refundAdjustment: 30, carryForward: 10,
  })) await handoffPage.locator(`[data-rbind="payment.${key}"]`).fill(String(value));
  assert.match(await handoffPage.locator('#r-payment-afterRebate').innerText(), /800/);
  assert.match(await handoffPage.locator('#r-payment-taxPayable').innerText(), /900/);
  assert.match(await handoffPage.locator('#r-payment-totalPayable').innerText(), /950/);
  assert.match(await handoffPage.locator('#r-payment-totalPayment').innerText(), /496/);
  assert.match(await handoffPage.locator('#r-payment-net').innerText(), /454/);
  await handoffPage.getByRole('button', { name: 'Save draft', exact: true }).click();
  await handoffPage.reload();
  assert.match(await handoffPage.locator('#r-payment-net').innerText(), /454/);
  await handoffPage.locator('[data-act="r-step"][data-id="return"]').click();
  assert.match(await handoffPage.locator('.r-return-grid').innerText(), /454/);
  const rev10Response = await handoffPage.goto(base + 'corporate-ereturn-interactive-prototype-rev10.html?acceptance=direct#/regular');
  assert.equal(rev10Response?.status(), 200, 'Rev10 prototype must be served from the Pages build');
  await handoffPage.locator('.r-workspace .r-steps').waitFor();
  assert.equal(await handoffPage.locator('.r-steps [data-act="r-step"]').count(), 7);
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="assessment"]').click();
  assert.equal(await handoffPage.locator('.r-workspace .main-pane > .page-heading h1').innerText(), 'Assessment');
  assert.equal(await handoffPage.getByText('Step 1 of 7', { exact: true }).count(), 1);
  const rev10Journey = [
    ['income', 'Income declarations'],
    ['rebate', 'Tax rebate and investment'],
    ['expenditure', 'Annual expenditure'],
    ['assets', 'Assets, liabilities and sources of fund'],
    ['payment', 'Tax and payment'],
    ['return', 'Regular eReturn · Return View'],
  ];
  assert.equal(await handoffPage.locator('.r-steps [data-act="r-step"]').count(), 7);
  for (const [step, heading] of rev10Journey) {
    await handoffPage.locator(`[data-act="r-step"][data-id="${step}"]`).click();
    await handoffPage.getByRole('heading', { name: heading, exact: true }).waitFor();
  }
  // A recorded net income must not have its expenses deducted a second time.
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="assessment"]').click();
  await handoffPage.locator('[data-rhead="otherSources"]').check();
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="income"]').click();
  await handoffPage.locator('[data-act="r-income"][data-id="otherSources"]').click();
  await handoffPage.locator('[data-act="r-add-entry"][data-id="otherSources"]').first().click();
  await handoffPage.locator('[data-rbind="entries.otherSources.0.grossAmountReceived"]').fill('1000');
  await handoffPage.locator('[data-rbind="entries.otherSources.0.relatedExpenses"]').fill('200');
  await handoffPage.locator('[data-rbind="entries.otherSources.0.netIncome"]').fill('800');
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="payment"]').click();
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="income"]').click();
  let otherEntry = handoffPage.locator('.r-entry').first();
  assert.equal(await otherEntry.locator('.r-inline-total strong').first().innerText(), '800');
  await handoffPage.locator('[data-rbind="entries.otherSources.0.netIncome"]').fill('0');
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="payment"]').click();
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="income"]').click();
  otherEntry = handoffPage.locator('.r-entry').first();
  assert.equal(await otherEntry.locator('.r-inline-total strong').first().innerText(), '0');
  // Meeting fee net income and same-page TDS reconcile after draft reload.
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="payment"]').click();
  const meetingCreditBefore = Number(await handoffPage.getByLabel('Source tax credit included in this draft', { exact: true }).inputValue());
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="income"]').click();
  await handoffPage.locator('[data-act="r-income"][data-id="otherSources"]').click();
  const declaredIncomeBeforeMeetingFee = Number(await handoffPage.locator('[data-r-declared-total]').innerText());
  assert.equal(declaredIncomeBeforeMeetingFee, 500, 'the existing dividend remains in the declared-income aggregate');
  await handoffPage.locator('[data-act="r-add-entry"][data-id="otherSources"]').first().click();
  await handoffPage.locator('[data-rbind="entries.otherSources.1.type"]').selectOption({ label: 'Meeting Fee/Honorarium etc. (with TDS)' });
  await handoffPage.locator('[data-rbind="entries.otherSources.1.grossAmountReceived"]').fill('1000');
  await handoffPage.locator('[data-rbind="entries.otherSources.1.relatedExpenses"]').fill('200');
  const meetingNet = handoffPage.locator('#r-entries-otherSources-1-netIncome');
  assert.equal(await meetingNet.inputValue(), '800');
  assert.equal(await meetingNet.getAttribute('readonly'), '');
  const declaredIncomeAfterMeetingFee = (
    await handoffPage.locator('[data-r-declared-total]').innerText()
  ).replaceAll(',', '');
  assert.equal(
    Number(declaredIncomeAfterMeetingFee),
    declaredIncomeBeforeMeetingFee + 800,
    'the meeting-fee net adds 800 without removing prior declared income',
  );
  await handoffPage.locator('[data-rbind="entries.otherSources.1.tds"]').fill('75');
  await handoffPage.getByRole('button', { name: 'Save draft', exact: true }).click();
  await handoffPage.reload();
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="income"]').click();
  await handoffPage.locator('[data-act="r-income"][data-id="otherSources"]').click();
  await handoffPage.locator('.r-form-groups-list .r-form-group-button').filter({ hasText: 'Meeting Fee/Honorarium etc. (with TDS)' }).click();
  assert.equal(await handoffPage.locator('#r-entries-otherSources-1-netIncome').inputValue(), '800');
  assert.equal(await handoffPage.locator('[data-rbind="entries.otherSources.1.tds"]').inputValue(), '75');
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="payment"]').click();
  assert.equal(Number(await handoffPage.getByLabel('Source tax credit included in this draft', { exact: true }).inputValue()), meetingCreditBefore + 75);
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="income"]').click();
  await handoffPage.locator('[data-act="r-income"][data-id="otherSources"]').click();
  // Land-transfer inputs and excess value drive the same-page gain and bank fields.
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="assessment"]').click();
  await handoffPage.locator('[data-rhead="capitalGain"]').check();
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="income"]').click();
  await handoffPage.locator('[data-act="r-income"][data-id="capitalGain"]').click();
  await addCapitalGainEntry(handoffPage, 'Transfer of property (Land Only)');
  assert.equal(await handoffPage.locator('[data-rbind="entries.capitalGain.0.type"]').inputValue(), 'Transfer of property (Land Only)');
  for (const name of ['Property Information', 'Acquisition & Cost', 'Sale Details', 'Tax & Bank Information']) {
    assert.equal(await handoffPage.locator('.r-gain-section').getByText(name, { exact: true }).count(), 1);
  }
  await handoffPage.getByText('0 / 4 done', { exact: true }).waitFor();
  await handoffPage.locator('.r-gain-section').getByText('Sale Details', { exact: true }).click();
  assert.equal(await handoffPage.getByLabel('Sale Deed Value', { exact: true }).isVisible(), false);
  await handoffPage.locator('.r-form-summary').getByRole('button', { name: /Sale Deed Value/ }).click();
  assert.equal(await handoffPage.getByLabel('Sale Deed Value', { exact: true }).isVisible(), true);
  assert.equal(await handoffPage.getByLabel('Sale Deed Value', { exact: true }).evaluate(el => el === document.activeElement), true);
  assert.equal(await handoffPage.getByLabel('Bank Branch', { exact: true }).getAttribute('readonly'), '');
  await handoffPage.getByLabel('Sale Deed Value', { exact: true }).fill('1000');
  await handoffPage.getByLabel('Cost of Acquisition', { exact: true }).fill('1200');
  await handoffPage.getByText('2 / 4 done', { exact: true }).waitFor();
  assert.equal(await handoffPage.getByLabel('Capital Gain (Based On Sale Deed)', { exact: true }).inputValue(), '-200');
  assert.equal(await handoffPage.getByLabel('Total Capital Gain', { exact: true }).inputValue(), '-200');
  await handoffPage.getByLabel('Excess Amount Received Over Deed Value', { exact: true }).fill('250');
  assert.equal(await handoffPage.getByLabel('Capital Gain (Excess Amount Received)', { exact: true }).inputValue(), '250');
  assert.equal(await handoffPage.getByLabel('Total Capital Gain', { exact: true }).inputValue(), '50');
  await handoffPage.getByLabel('Bank Name', { exact: true }).selectOption({ label: 'AB Bank PLC' });
  await handoffPage.getByLabel('Bank Branch', { exact: true }).fill('Test branch');
  await handoffPage.getByLabel('Bank A/C Number', { exact: true }).fill('123');
  await handoffPage.getBy…29982 tokens truncated…ext"]').first().click();
  await ind7ePage.waitForTimeout(80);
  assert.equal(await ind7ePage.locator('.r-rebate-list').count(), 0, 'negative broughtForward loss blocks advancing');
  await ind7ePage.locator('input[data-rbind="lossSetOff.business.broughtForward"]').fill('50000');

  // Add Special Agricultural Income u/s 41(6) row (tdsApplicableAmount = 101 -> payable 152)
  await ind7ePage.locator('[data-act="r-income"][data-id="agriculture"]').click();
  await ind7ePage.locator('[data-act="r-add-entry"][data-id="agriculture"]').first().click();
  await ind7ePage.waitForTimeout(60);
  await ind7ePage.locator('select[data-rbind="entries.agriculture.0.type"]').selectOption('Special Agricultural Income');
  await ind7ePage.waitForTimeout(60);
  await ind7ePage.locator('select[data-rbind="entries.agriculture.0.specialType"]').selectOption('Failure of deduction, collection or Payment of Source Tax [U/S 41(6)]');
  await ind7ePage.waitForTimeout(60);
  await ind7ePage.locator('input[data-rbind="entries.agriculture.0.tdsApplicableAmount"]').fill('101');

  // Reload to verify lossSetOff persistence
  await ind7ePage.reload();
  await ind7ePage.locator('#r-loss-setoff-section').waitFor();
  assert.equal(await ind7ePage.locator('input[data-rbind="lossSetOff.business.broughtForward"]').inputValue(), '50000', 'lossSetOff broughtForward persists across reload');
  assert.equal(await ind7ePage.locator('input[data-rbind="lossSetOff.business.setOffCurrentYear"]').inputValue(), '40000', 'lossSetOff setOffCurrentYear persists across reload');

  // Step through Rebate -> Expenditure (100,000) -> Assets
  await ind7ePage.locator('[data-act="r-step"][data-id="expenditure"]').click();
  await ind7ePage.locator('input[data-rbind="expenditure.essentials.0.amount"]').fill('100000');
  await ind7ePage.locator('[data-act="r-step"][data-id="assets"]').click();
  await ind7ePage.locator('#r-wealth-reconciliation').waitFor();

  // Prior-year import with no prior AY shows truthful message and does NOT open confirm dialog
  await ind7ePage.locator('[data-act="r-assets-import"]').click();
  await ind7ePage.waitForTimeout(60);
  assert.equal(await ind7ePage.locator('#r-confirm-modal-backdrop').count(), 0, 'no prior draft means no import confirm modal');

  // Seed isolated prior AY 2025-2026 individual draft + unrelated corporate padma|2025-2026 draft
  const priorSeeded = await ind7ePage.evaluate(() => {
    const key = 'corporate-ereturn-regular-v2';
    const env = JSON.parse(localStorage.getItem(key) || '{"version":2,"contexts":{}}');
    env.contexts['padma|2025-2026'] = {
      assessment: { year: '2025-2026' },
      assets: { cash: [{ cashInHand: 9999999 }] },
    };
    env.contexts['individual|2025-2026'] = {
      updatedAt: '2026-11-01T10:00:00.000Z',
      assessment: { year: '2025-2026', taxpayerName: 'Tariq Mahmud', tin: '333344445555' },
      assets: {
        directorShares: [{ companyName: 'Delta Textiles', acquisitionType: 'Purchase', shareCount: 1000, shareValue: 200000 }],
        nonAgriculturalProperty: [{ descriptionLocation: 'Plot A, Dhaka', endingCost: 800000 }],
        loansGiven: [{ borrowerName: 'Rafiq', assetValue: 50000 }],
        providentFunds: [{ fundType: 'RPF', institution: 'Employer Trust', assetValue: 150000 }],
        motorVehicle: [{ acquisitionType: 'Purchase', brandModel: 'Sedan', registrationNumber: 'DHK-1234', assetValue: 300000 }],
        outsideBusinessLiabilities: [{ institution: 'Sonali Bank', liabilityAmount: 100000 }],
      },
    };
    localStorage.setItem(key, JSON.stringify(env));
    return JSON.stringify(env.contexts['padma|2025-2026']);
  });

  await ind7ePage.reload();
  await ind7ePage.locator('#r-wealth-reconciliation').waitFor();

  // Click Import -> confirm dialog names AY 2025-2026 -> Cancel preserves empty target
  await ind7ePage.locator('[data-act="r-assets-import"]').click();
  await ind7ePage.locator('#r-confirm-modal-backdrop').waitFor();
  const importModalText = await ind7ePage.locator('#r-confirm-modal-backdrop').innerText();
  assert.match(importModalText, /2025-2026/, 'import confirm names source AY 2025-2026');
  assert.match(importModalText, /2026-2027/, 'import confirm names target AY 2026-2027');
  await ind7ePage.locator('#r-confirm-cancel-btn').click();
  await ind7ePage.waitForTimeout(60);
  assert.equal(await ind7ePage.locator('#r-wealth-grossWealth').innerText(), '0', 'Cancel preserves empty target assets');

  // Click Import -> Confirm -> imports 6 records (gross 1,500,000, liabilities 100,000, net 1,400,000, previousNetWealth = 1,400,000)
  await ind7ePage.locator('[data-act="r-assets-import"]').click();
  await ind7ePage.locator('[data-act="r-confirm-ok"]').click();
  await ind7ePage.waitForTimeout(80);
  assert.match(await ind7ePage.locator('#r-wealth-grossWealth').innerText(), /1,500,000|15,00,000/, 'imported gross wealth = 1,500,000');
  assert.match(await ind7ePage.locator('#r-wealth-totalLiabilities').innerText(), /100,000|1,00,000/, 'imported liabilities = 100,000');
  assert.match(await ind7ePage.locator('#r-wealth-netWealth').innerText(), /1,400,000|14,00,000/, 'imported net wealth = 1,400,000');
  assert.equal(await ind7ePage.locator('input[data-rbind="previousNetWealth"]').inputValue(), '1400000', 'previousNetWealth set from prior net wealth');

  // Verify corporate prior draft untouched and non-institutional liabilities update reconciliation live
  const corpPriorAfter = await ind7ePage.evaluate(() => {
    const env = JSON.parse(localStorage.getItem('corporate-ereturn-regular-v2') || '{}');
    return JSON.stringify(env.contexts?.['padma|2025-2026']);
  });
  assert.equal(corpPriorAfter, priorSeeded, 'corporate prior draft untouched by individual prior-year import');

  const nonInstDetails = ind7ePage.locator('details.r-rebate', { hasText: 'Non-Institutional Liabilities' }).first();
  await nonInstDetails.locator('summary').click();
  await nonInstDetails.locator('[data-act="r-add-asset"][data-id="nonInstitutionalLiabilities"]').click();
  await ind7ePage.waitForTimeout(60);
  await ind7ePage.locator('details.r-rebate', { hasText: 'Non-Institutional Liabilities' }).first().locator('summary').click();
  await ind7ePage.locator('input[data-rbind="assets.nonInstitutionalLiabilities.0.liabilityAmount"]').fill('50000');
  assert.match(await ind7ePage.locator('#r-wealth-totalLiabilities').innerText(), /150,000|1,50,000/, 'adding non-institutional liability updates total liabilities live');
  assert.match(await ind7ePage.locator('#r-wealth-netWealth').innerText(), /1,350,000|13,50,000/, 'net wealth updates live to 1,350,000');
  assert.match(await ind7ePage.locator('#r-wealth-accretion').innerText(), /-50,000|\(50,000\)/, 'accretion updates live to -50,000');

  // Tax & Payment: regular + u/s 163 + SRO auto-sum without double-counting grossTaxBeforeRebate, plus surcharge + env surcharge + u/s 41(6)
  await ind7ePage.locator('[data-act="r-step"][data-id="payment"]').click();
  await ind7ePage.locator('input[data-rbind="payment.taxRegular"]').waitFor();
  await ind7ePage.locator('input[data-rbind="payment.taxRegular"]').fill('10000');
  await ind7ePage.locator('input[data-rbind="payment.tax163"]').fill('2500');
  await ind7ePage.locator('input[data-rbind="payment.taxSro"]').fill('1500');
  assert.equal(await ind7ePage.locator('#r-payment-grossTaxBeforeRebate').evaluate((el) => el.readOnly), true, 'grossTaxBeforeRebate locks readonly when components are entered');
  assert.equal(await ind7ePage.locator('#r-payment-grossTaxBeforeRebate').inputValue(), '14000', 'grossTaxBeforeRebate auto-sums 10000+2500+1500 without double counting');
  assert.match(await ind7ePage.locator('#r-payment-effectiveGross').innerText(), /14,000/, 'effectiveGross displays 14,000');

  await ind7ePage.locator('input[data-rbind="payment.investmentRebate"]').fill('2000');
  await ind7ePage.locator('input[data-rbind="payment.surcharge"]').fill('500');
  await ind7ePage.locator('input[data-rbind="payment.environmentalSurcharge"]').fill('300');
  await ind7ePage.locator('input[data-rbind="payment.delayPenaltyOther"]').fill('200');
  assert.match(await ind7ePage.locator('#r-payment-afterRebate').innerText(), /12,000/, 'afterRebate = 14,000 - 2,000 = 12,000');
  assert.match(await ind7ePage.locator('#r-payment-surchargeTotal').innerText(), /800/, 'surchargeTotal = 500 + 300 = 800');
  assert.match(await ind7ePage.locator('#r-payment-u41Liability').innerText(), /152/, 'u41Liability = 152');
  assert.match(await ind7ePage.locator('#r-payment-totalPayable').innerText(), /13,152/, 'totalPayable = 12,000 + 800 + 200 + 152 = 13,152');

  // Clearing the 3 tax components restores manual grossTaxBeforeRebate entry
  await ind7ePage.locator('input[data-rbind="payment.taxRegular"]').fill('');
  await ind7ePage.locator('input[data-rbind="payment.tax163"]').fill('');
  await ind7ePage.locator('input[data-rbind="payment.taxSro"]').fill('');
  assert.equal(await ind7ePage.locator('#r-payment-grossTaxBeforeRebate').evaluate((el) => el.readOnly), false, 'grossTaxBeforeRebate unlocks when components are cleared');
  await ind7ePage.locator('#r-payment-grossTaxBeforeRebate').fill('20000');
  assert.match(await ind7ePage.locator('#r-payment-effectiveGross').innerText(), /20,000/, 'manual grossTaxBeforeRebate works when components are blank');

  // Return View includes Losses, Wealth Reconciliation, and Payment summary
  await ind7ePage.locator('[data-act="r-step"][data-id="return"]').click();
  await ind7ePage.locator('.r-return-banner').waitFor();
  const ret7eText = await ind7ePage.locator('.r-return-grid').innerText();
  assert.match(ret7eText, /Losses carried forward[\s\S]*(160,000|1,60,000)/, 'Return View shows loss carry-forward summary');
  assert.match(ret7eText, /Gross wealth[\s\S]*(1,500,000|15,00,000)/, 'Return View shows gross wealth');
  assert.match(ret7eText, /u\/s 41\(6\) liability[\s\S]*152/, 'Return View shows u/s 41(6) liability');

  // Return View @media print hides top chrome and action buttons while preserving the Return View summary grid
  await ind7ePage.emulateMedia({ media: 'print' });
  const rev10PrintCheck = await ind7ePage.evaluate(() => {
    const head = document.querySelector('.work-head');
    const actions = document.querySelector('.r-final-actions');
    const grid = document.querySelector('.r-return-grid');
    return {
      headDisplay: head ? getComputedStyle(head).display : 'none',
      actionsDisplay: actions ? getComputedStyle(actions).display : 'none',
      gridDisplay: grid ? getComputedStyle(grid).display : 'none',
    };
  });
  assert.equal(rev10PrintCheck.headDisplay, 'none', 'rev10 print media hides .work-head');
  assert.equal(rev10PrintCheck.actionsDisplay, 'none', 'rev10 print media hides .r-final-actions');
  assert.notEqual(rev10PrintCheck.gridDisplay, 'none', 'rev10 print media preserves .r-return-grid');
  await ind7ePage.emulateMedia({ media: 'screen' });

  assert.deepEqual(ind7eErrors, []);
  await ind7eContext.close();

  // 17B. Individual Regular Return — Strict TIN prior-year import, legacy manual recovery, excess loss block, wealth completeness (blank vs explicit 0), motor vehicle capacity + CC/KW unit, and 320/390px overflow
  const indParityContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const indParityPage = await indParityContext.newPage();
  const indParityErrors = [];
  indParityPage.on('pageerror', (error) => indParityErrors.push(error.message));

  await indParityPage.goto(base + 'corporate-ereturn-interactive-prototype-rev10.html?context=individual&year=2026-2027&draft=d-parity-b&new=1#/regular');
  await indParityPage.getByRole('heading', { name: /Assessment/i }).first().waitFor();
  await indParityPage.locator('select[data-rbind="assessment.scheme"]').selectOption('Self');
  await indParityPage.locator('select[data-rbind="assessment.period"]').selectOption('July-June');
  await indParityPage.locator('select[data-rbind="assessment.resident"]').selectOption('Resident');
  await indParityPage.locator('select[data-rbind="assessment.location"]').selectOption('Dhaka North City Corporation');
  await indParityPage.locator('input[data-rbind="assessment.taxpayerName"]').fill('Sadia Rahman');
  await indParityPage.locator('input[data-rbind="assessment.tin"]').fill('555566667777');
  await indParityPage.locator('input[data-rbind="assessment.taxable"][value="Yes"]').check();
  await indParityPage.locator('input[data-rhead="business"]').check();
  await indParityPage.locator('[data-act="r-next"]').first().click();
  await indParityPage.locator('#r-loss-setoff-section').waitFor();

  // Excess loss set-off with 0 current & 0 brought-forward loss blocks advancing and marks aria-invalid
  await indParityPage.locator('input[data-rbind="lossSetOff.business.setOffCurrentYear"]').fill('100');
  assert.equal(await indParityPage.locator('input[data-rbind="lossSetOff.business.setOffCurrentYear"]').getAttribute('aria-invalid'), 'true', 'excess loss set-off marks input aria-invalid');
  assert.match(await indParityPage.locator('#r-loss-err-business').innerText(), /exceeds available loss/i, 'excess loss set-off displays inline error');
  await indParityPage.locator('[data-act="r-next"]').first().click();
  await indParityPage.waitForTimeout(60);
  assert.equal(await indParityPage.locator('.r-rebate-list').count(), 0, 'excess loss set-off blocks advancing to Rebate');
  await indParityPage.locator('input[data-rbind="lossSetOff.business.setOffCurrentYear"]').fill('');

  // Seed prior-year mismatched TIN (must be excluded) + legacy missing-TIN draft (manual recovery only)
  await indParityPage.evaluate(() => {
    const key = 'corporate-ereturn-regular-v2';
    const env = JSON.parse(localStorage.getItem(key) || '{"version":2,"contexts":{}}');
    env.contexts['individual|2025-2026|p-mismatch'] = {
      updatedAt: '2026-12-01T10:00:00.000Z',
      assessment: { year: '2025-2026', taxpayerName: 'Wrong Taxpayer', tin: '999988887777' },
      assets: { cash: [{ cashInHand: 999999 }] },
    };
    env.contexts['individual|2025-2026|p-legacy'] = {
      updatedAt: '2026-11-15T10:00:00.000Z',
      assessment: { year: '2025-2026', taxpayerName: 'Legacy Draft User', tin: '' },
      assets: { motorVehicle: [{ registrationNumber: 'DHK-999', engineCapacity: '1500 CC to 2000 CC', brandModel: 'Corolla', assetValue: 1800000 }] },
    };
    localStorage.setItem(key, JSON.stringify(env));
  });

  // Assets & liabilities: blank previousNetWealth shows incomplete banner & dashes; explicit 0 completes reconciliation
  await indParityPage.locator('[data-act="r-step"][data-id="assets"]').click();
  await indParityPage.locator('#r-wealth-reconciliation').waitFor();
  assert.equal(await indParityPage.locator('#r-wealth-status-banner').isHidden(), false, 'missing previousNetWealth shows incomplete banner');
  assert.equal(await indParityPage.locator('#r-wealth-totalOutflow').innerText(), '—', 'missing previousNetWealth shows dash for totalOutflow');
  assert.equal(await indParityPage.locator('#r-wealth-reconciliationDiff').innerText(), '—', 'missing previousNetWealth shows dash for reconciliationDiff');

  await indParityPage.locator('input[data-rbind="previousNetWealth"]').fill('0');
  assert.equal(await indParityPage.locator('#r-wealth-status-banner').isHidden(), true, 'explicit 0 hides incomplete banner');
  assert.notEqual(await indParityPage.locator('#r-wealth-totalOutflow').innerText(), '—', 'explicit 0 computes numeric totalOutflow');
  assert.notEqual(await indParityPage.locator('#r-wealth-reconciliationDiff').innerText(), '—', 'explicit 0 computes numeric reconciliationDiff');

  // Strict same-taxpayer import rejects both mismatched TIN and unlinked blank-TIN draft (zero name/wealth leak, no legacy picker button)
  assert.equal(await indParityPage.locator('[data-act="r-assets-import-legacy"]').count(), 0, 'unlinked legacy picker button must not render');
  const assetsPageText = await indParityPage.locator('#mainPane').innerText();
  assert.doesNotMatch(assetsPageText, /Wrong Taxpayer|Legacy Draft User|999,999|1,800,000/, 'unlinked or mismatched prior drafts must never expose name or wealth');
  await indParityPage.locator('[data-act="r-assets-import"]').click();
  await indParityPage.waitForTimeout(60);
  assert.equal(await indParityPage.locator('#r-confirm-modal-backdrop').count(), 0, 'strict import does not offer mismatched or unlinked blank-TIN drafts');

  // Safe legacy recovery: once the user adds their matching 12-digit TIN directly to the legacy draft, it matches cleanly for explicit confirmation
  await indParityPage.evaluate(() => {
    const key = 'corporate-ereturn-regular-v2';
    const env = JSON.parse(localStorage.getItem(key) || '{"version":2,"contexts":{}}');
    env.contexts['individual|2025-2026|p-legacy'].assessment.tin = '555566667777';
    localStorage.setItem(key, JSON.stringify(env));
  });
  await indParityPage.locator('[data-act="r-assets-import"]').click();
  await indParityPage.locator('#r-confirm-modal-backdrop').waitFor();
  const matchedText = await indParityPage.locator('#r-confirm-modal-backdrop').innerText();
  assert.match(matchedText, /Legacy Draft User/, 'matched draft with verified 12-digit TIN is offered after legacy recovery');
  assert.doesNotMatch(matchedText, /Wrong Taxpayer/, 'mismatched 12-digit TIN draft remains excluded');
  await indParityPage.locator('#r-confirm-cancel-btn').click();
  await indParityPage.waitForTimeout(60);
  await indParityPage.locator('[data-act="r-assets-import"]').click();
  await indParityPage.locator('#r-confirm-modal-backdrop').waitFor();
  await indParityPage.locator('#r-confirm-ok-btn').click();
  await indParityPage.waitForTimeout(80);

  // Open Motor Vehicle section -> verify numeric Engine Capacity + Unit (CC/KW) + preserved legacy hint
  const mvDetails = indParityPage.locator('details.r-rebate', { hasText: 'Motor Vehicle' }).first();
  await mvDetails.locator('summary').click();
  assert.match(await mvDetails.innerText(), /1500 CC to 2000 CC/, 'legacy motor vehicle range preserved losslessly');
  assert.equal(await indParityPage.locator('input[data-rbind="assets.motorVehicle.0.engineCapacityValue"]').inputValue(), '', 'range capacity does not fabricate exact numeric value');
  await indParityPage.locator('input[data-rbind="assets.motorVehicle.0.engineCapacityValue"]').fill('1800');
  await indParityPage.locator('select[data-rbind="assets.motorVehicle.0.engineCapacityUnit"]').selectOption('');
  await indParityPage.locator('[data-act="r-next"]').first().click();
  await indParityPage.waitForTimeout(60);
  assert.equal(await indParityPage.locator('input[data-rbind="payment.taxRegular"]').count(), 0, 'missing CC/KW unit blocks advancing');
  await indParityPage.locator('details.r-rebate', { hasText: 'Motor Vehicle' }).first().locator('summary').click();
  await indParityPage.locator('select[data-rbind="assets.motorVehicle.0.engineCapacityUnit"]').selectOption('KW');

  // Verify 320px and 390px mobile viewports have zero horizontal page overflow and unclipped header actions
  for (const vp of [{ width: 320, height: 640 }, { width: 390, height: 844 }]) {
    await indParityPage.setViewportSize(vp);
    await indParityPage.waitForTimeout(80);
    const overflow = await indParityPage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.equal(overflow <= 1, true, `Individual Regular Assets ${vp.width}x${vp.height} overflow ${overflow}px`);
    const headCheck = await indParityPage.evaluate(() => {
      const vw = window.innerWidth;
      const head = document.querySelector('.r-workspace .work-head-inner');
      const headRect = head ? head.getBoundingClientRect() : null;
      const btns = Array.from(document.querySelectorAll('.r-workspace .r-head-draft-btn')).map((el) => {
        const r = el.getBoundingClientRect();
        return { text: el.textContent.trim(), left: r.left, right: r.right, top: r.top, bottom: r.bottom, sw: el.scrollWidth, cw: el.clientWidth };
      });
      const titleEl = document.querySelector('.r-workspace .company strong');
      const tr = titleEl ? titleEl.getBoundingClientRect() : null;
      return { vw, headBottom: headRect?.bottom ?? 0, btns, title: titleEl ? { left: tr.left, right: tr.right, bottom: tr.bottom, sw: titleEl.scrollWidth, cw: titleEl.clientWidth } : null };
    });
    assert.equal(headCheck.btns.length, 2, `Expected 2 header draft buttons at ${vp.width}x${vp.height}`);
    for (const b of headCheck.btns) {
      assert.equal(b.left >= 0 && b.right <= headCheck.vw + 1, true, `Header button "${b.text}" clipped horizontally at ${vp.width}px (${b.left}..${b.right})`);
      assert.equal(b.sw <= b.cw + 1, true, `Header button "${b.text}" text overflowed at ${vp.width}px (${b.sw}>${b.cw})`);
      if (headCheck.title) {
        assert.equal(b.top >= headCheck.title.bottom - 1, true, `Header button "${b.text}" overlaps title vertically at ${vp.width}px`);
      }
    }
    if (headCheck.title) {
      assert.equal(headCheck.title.sw <= headCheck.title.cw + 1, true, `Header title truncated at ${vp.width}px (${headCheck.title.sw}>${headCheck.title.cw})`);
    }
    const priorAndFootCheck = await indParityPage.evaluate(() => {
      const vw = window.innerWidth;
      const priorBtns = Array.from(document.querySelectorAll('.r-prior-actions .btn')).map((el) => {
        const r = el.getBoundingClientRect();
        const card = el.closest('.r-card')?.getBoundingClientRect();
        return { text: el.textContent.trim(), right: r.right, cardRight: card ? card.right : vw };
      });
      const footBtns = Array.from(document.querySelectorAll('.r-workspace .work-foot .btn')).map((el) => {
        const r = el.getBoundingClientRect();
        return { text: el.textContent.trim(), left: r.left, right: r.right, sw: el.scrollWidth, cw: el.clientWidth, vw };
      });
      return { priorBtns, footBtns };
    });
    for (const pb of priorAndFootCheck.priorBtns) {
      assert.equal(pb.right <= pb.cardRight + 1, true, `Prior-year button "${pb.text}" overflows card at ${vp.width}px (${pb.right}>${pb.cardRight})`);
    }
    for (const fb of priorAndFootCheck.footBtns) {
      assert.equal(fb.left >= 0 && fb.right <= fb.vw + 1, true, `Footer button "${fb.text}" clipped at ${vp.width}px (${fb.left}..${fb.right})`);
      assert.equal(fb.sw <= fb.cw + 1, true, `Footer button "${fb.text}" text overflowed at ${vp.width}px (${fb.sw}>${fb.cw})`);
    }
  }

  // Verify live Expenditure lifestyle vs total expense & tax, plus Tax & Payment tobacco surcharge + 1st-quarter incentive + refundable/netPayable
  await indParityPage.setViewportSize({ width: 1440, height: 900 });
  await indParityPage.locator('[data-act="r-step"][data-id="expenditure"]').click();
  await indParityPage.locator('input[data-rbind="expenditure.essentials.0.amount"]').fill('10000');
  await indParityPage.locator('input[data-rbind="expenditure.taxPaid.0.amount"]').fill('2500');
  assert.match(await indParityPage.locator('#r-exp-lifestyle').innerText(), /10,000/, 'live lifestyle expenditure total');
  assert.match(await indParityPage.locator('#r-exp-total').innerText(), /12,500/, 'live total expense and tax');

  await indParityPage.locator('[data-act="r-step"][data-id="payment"]').click();
  await indParityPage.locator('input[data-rbind="payment.taxRegular"]').waitFor();
  await indParityPage.locator('input[data-rbind="payment.taxRegular"]').fill('10000');
  await indParityPage.locator('input[data-rbind="payment.tobaccoSurcharge"]').fill('500');
  await indParityPage.locator('input[data-rbind="payment.incentive"]').fill('1000');
  await indParityPage.locator('input[data-rbind="payment.advanceTax"]').fill('12000');
  assert.match(await indParityPage.locator('#r-payment-surchargeTotal').innerText(), /500/, 'tobacco surcharge included in surchargeTotal');
  assert.match(await indParityPage.locator('#r-payment-out-incentive').innerText(), /1,000/, 'incentive output updates live to 1,000');
  assert.match(await indParityPage.locator('#r-payment-totalAfterIncentive').innerText(), /9,500/, 'totalAfterIncentive = 10,500 - 1,000');
  assert.match(await indParityPage.locator('#r-payment-refundable').innerText(), /2,500/, 'refundable = 12,000 - 9,500');
  assert.match(await indParityPage.locator('#r-payment-netPayable').innerText(), /0/, 'netPayable = 0 when refundable > 0');

  // Verify Defect 2 in real browser: corrupt storage blocks local review confirmation, displays inline role="alert", preserves storage, and retries cleanly once restored
  await indParityPage.locator('[data-act="r-step"][data-id="return"]').click();
  await indParityPage.locator('[data-act="r-confirm-local"]').waitFor();
  const savedGoodRaw = await indParityPage.evaluate(() => {
    const key = 'corporate-ereturn-regular-v2';
    const raw = localStorage.getItem(key) || '';
    localStorage.setItem(key, '{corrupt-test-payload');
    return raw;
  });
  await indParityPage.locator('[data-act="r-confirm-local"]').click();
  await indParityPage.waitForTimeout(80);
  assert.match(await indParityPage.locator('[data-act="r-confirm-local"]').innerText(), /^Confirm local review$/i, 'corrupt storage must NOT display false local confirmation');
  assert.equal(await indParityPage.locator('#r-storage-error-banner').isHidden(), false, 'inline storage error alert must be visible');
  assert.match(await indParityPage.locator('#r-storage-error-banner').innerText(), /corrupted/i, 'inline storage error alert must explain corrupted storage');
  assert.equal(await indParityPage.evaluate(() => localStorage.getItem('corporate-ereturn-regular-v2')), '{corrupt-test-payload', 'corrupt storage left untouched');

  // Restore storage -> retry succeeds and clears alert banner
  await indParityPage.evaluate((raw) => localStorage.setItem('corporate-ereturn-regular-v2', raw), savedGoodRaw);
  await indParityPage.locator('[data-act="r-confirm-local"]').click();
  await indParityPage.waitForTimeout(80);
  assert.match(await indParityPage.locator('[data-act="r-confirm-local"]').innerText(), /Local review confirmed/i, 'retry after storage recovery confirms local review');
  assert.equal(await indParityPage.locator('#r-storage-error-banner').isHidden(), true, 'inline storage error alert clears on successful retry');

  assert.deepEqual(indParityErrors, []);
  await indParityContext.close();

  // 18. Section 7D — Scoped Recent Work, Start New, Delete Draft / Clear & Start New, Clear Recent List, Strict Isolation & Corrupt Storage Resilience
  const s7dContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const s7dPage = await s7dContext.newPage();
  const s7dErrors = [];
  s7dPage.on('pageerror', (error) => s7dErrors.push(error.message));

  await s7dPage.goto(base + 'home');
  await s7dPage.locator('.er-dashboard').waitFor();

  // Seed multi-draft Individual Regular, multi-year/multi-business Corporate Audited Accounts, Individual Revised Return, and legacy Corporate revisionDrafts
  const s7dSeed = await s7dPage.evaluate(() => {
    const now = new Date().toISOString();
    const regularPayload = {
      version: 2,
      contexts: {
        'individual|2026-2027': {
          lastStep: 'return',
          localConfirmed: true,
          localConfirmedAt: '29 Dec 2026',
          updatedAt: '2026-12-29T10:00:00.000Z',
          assessment: { year: '2026-2027', taxpayerName: 'Confirmed Taxpayer', tin: '123456789012' },
          entries: { employment: [{ basicSalary: 600000 }] },
        },
        'individual|2026-2027|d-second': {
          lastStep: 'income',
          updatedAt: '2026-12-29T11:00:00.000Z',
          assessment: { year: '2026-2027', taxpayerName: 'Second Draft User' },
          entries: {},
        },
        'padma|2026-2027': {
          assessment: { year: '2026-2027' },
          entries: { financialAssets: [{ grossInterest: 5000 }] },
        },
      },
    };
    const revPayload = JSON.stringify({
      version: 1,
      drafts: {
        'individual::123456789012::2026-2027': {
          key: 'individual::123456789012::2026-2027',
          assessmentYear: '2026-2027',
          reason: 'Keep individual revised return untouched',
          original: {
            id: 'orig-keep',
            assessmentYear: '2026-2027',
            taxpayerName: 'Confirmed Taxpayer',
            taxpayerTin: '123456789012',
            originalReturnRef: 'IND-KEEP-01',
            filedDate: '2026-11-10',
            source: 'user-entered',
            heads: { employment: 600000, rent: 0, agriculture: 0, business: 0, capitalGain: 0, financialAssets: 0, otherSources: 0 },
            sourceTaxTds: 0,
            investmentRebateBase: 0,
            expenditureTotal: 0,
            netAssetsTotal: 0,
          },
          amendedHeads: { employment: 620000, rent: 0, agriculture: 0, business: 0, capitalGain: 0, financialAssets: 0, otherSources: 0 },
          amendedSourceTaxTds: 0,
          amendedInvestmentRebateBase: 0,
          amendedExpenditureTotal: 0,
          amendedNetAssetsTotal: 0,
          status: 'draft',
          updatedAt: now,
          updatedAtLabel: 'Saved earlier',
        },
      },
    });
    const shellPayload = {
      version: 1,
      savedAt: now,
      data: {
        selectedAssessmentYear: '2026-2027',
        selectedBusinessId: 'biz-padma',
        lastAuditedTabByBusiness: {
          'biz-padma::2026-2027': 'balance-sheet',
          'biz-padma::2025-2026': 'notes',
          'biz-shapla::2026-2027': 'income-statement',
        },
        journeyPositionByWorkspace: {
          'biz-padma::2026-2027': 'balance-sheet',
          'biz-padma::2025-2026': 'notes',
          'biz-shapla::2026-2027': 'income-statement',
        },
        revisionDrafts: {
          'biz-padma::2026-2027': {
            businessId: 'biz-padma',
            assessmentYear: '2026-2027',
            originalReturnRef: 'LEGACY-CORP-KEEP',
            reason: 'Must never be removed by audited reset',
            updatedAtLabel: 'Earlier',
          },
        },
        assessmentDrafts: {
          'biz-padma::2026-2027': {
            businessId: 'biz-padma', assessmentYear: '2026-2027', periodPreset: 'july-june',
            incomeFromDate: '2025-07-01', incomeToDate: '2026-06-30', assesseeStatus: 'Company',
            isPublicCompany: false, businessLocation: 'City Corporation',
            businessType: 'Manufacturing And Trading', appliedBusinessType: 'Manufacturing And Trading',
            hasTaxableIncome: 'yes', incomeHeads: ['Income from Business'], incomeSourceFlags: [], incomeSources: '',
            isFullyTaxExempt: 'no', hasCsrDonation: 'no', completed: true, lastCompletedStep: 3, updatedAtLabel: 'Saved 10:00',
          },
          'biz-padma::2025-2026': {
            businessId: 'biz-padma', assessmentYear: '2025-2026', periodPreset: 'july-june',
            incomeFromDate: '2024-07-01', incomeToDate: '2025-06-30', assesseeStatus: 'Company',
            isPublicCompany: false, businessLocation: 'City Corporation',
            businessType: 'Manufacturing And Trading', appliedBusinessType: 'Manufacturing And Trading',
            hasTaxableIncome: 'yes', incomeHeads: ['Income from Business'], incomeSourceFlags: [], incomeSources: '',
            isFullyTaxExempt: 'no', hasCsrDonation: 'no', completed: true, lastCompletedStep: 3, updatedAtLabel: 'Saved 09:00',
          },
          'biz-shapla::2026-2027': {
            businessId: 'biz-shapla', assessmentYear: '2026-2027', periodPreset: 'july-june',
            incomeFromDate: '2025-07-01', incomeToDate: '2026-06-30', assesseeStatus: 'Company',
            isPublicCompany: false, businessLocation: 'City Corporation',
            businessType: 'Service', appliedBusinessType: 'Service',
            hasTaxableIncome: 'yes', incomeHeads: ['Income from Business'], incomeSourceFlags: [], incomeSources: '',
            isFullyTaxExempt: 'no', hasCsrDonation: 'no', completed: false, lastCompletedStep: 1, updatedAtLabel: 'Saved 08:00',
          },
        },
        clearedWorkspaces: {},
      },
    };
    localStorage.setItem('corporate-ereturn-regular-v2', JSON.stringify(regularPayload));
    localStorage.setItem('er_v13_individual_revised_returns', revPayload);
    localStorage.setItem('er_v13_shell', JSON.stringify(shellPayload));
    localStorage.setItem('er_v13_bs::biz-padma::2026-2027', JSON.stringify({ version: 1, savedAt: now, data: { sentinel: 'padma-2026' } }));
    localStorage.setItem('er_v13_bs::biz-padma::2025-2026', JSON.stringify({ version: 1, savedAt: now, data: { sentinel: 'padma-2025' } }));
    localStorage.setItem('er_v13_bs::biz-shapla::2026-2027', JSON.stringify({ version: 1, savedAt: now, data: { sentinel: 'shapla-2026' } }));
    return { revPayload };
  });

  await s7dPage.reload();
  const recentCard = s7dPage.locator('[data-er-recent-work]');
  await recentCard.waitFor();
  assert.equal(await recentCard.locator('[data-er-recent-item]').count(), 5, 'Recent work lists 2 individual + 3 corporate drafts accurately');

  // Clear recent list hides shortcuts non-destructively and Show hidden restores them
  await recentCard.locator('[data-er-clear-recent-list] button').click();
  await s7dPage.waitForTimeout(80);
  assert.equal(await recentCard.locator('[data-er-recent-item]').count(), 0, 'Clear recent list hides shortcuts');
  await recentCard.locator('[data-er-recent-hidden-empty]').waitFor();
  const regStillIntact = await s7dPage.evaluate(() => Boolean(JSON.parse(localStorage.getItem('corporate-ereturn-regular-v2') || '{}').contexts?.['individual|2026-2027']));
  assert.equal(regStillIntact, true, 'Clear recent list does NOT delete underlying drafts');
  await recentCard.locator('[data-er-restore-recent-list] button').click();
  await s7dPage.waitForTimeout(80);
  assert.equal(await recentCard.locator('[data-er-recent-item]').count(), 5, 'Show hidden restores all 5 shortcuts');

  // Cross-tab sync: deleting a draft in another tab updates Dashboard Recent Work live without reload
  await s7dPage.evaluate(() => {
    const key = 'corporate-ereturn-regular-v2';
    const prevRaw = localStorage.getItem(key);
    const parsed = JSON.parse(prevRaw || '{}');
    const backup = parsed.contexts?.['individual|2026-2027|d-second'];
    delete parsed.contexts['individual|2026-2027|d-second'];
    const nextRaw = JSON.stringify(parsed);
    localStorage.setItem(key, nextRaw);
    window.__s7dCrossTabBackup = backup;
    window.dispatchEvent(new StorageEvent('storage', { key, oldValue: prevRaw, newValue: nextRaw, storageArea: localStorage }));
  });
  await s7dPage.waitForTimeout(80);
  assert.equal(await recentCard.locator('[data-er-recent-item]').count(), 4, 'cross-tab StorageEvent removes deleted draft live');
  await s7dPage.evaluate(() => {
    const key = 'corporate-ereturn-regular-v2';
    const prevRaw = localStorage.getItem(key);
    const parsed = JSON.parse(prevRaw || '{}');
    parsed.contexts['individual|2026-2027|d-second'] = window.__s7dCrossTabBackup;
    delete window.__s7dCrossTabBackup;
    const nextRaw = JSON.stringify(parsed);
    localStorage.setItem(key, nextRaw);
    window.dispatchEvent(new StorageEvent('storage', { key, oldValue: prevRaw, newValue: nextRaw, storageArea: localStorage }));
  });
  await s7dPage.waitForTimeout(80);
  assert.equal(await recentCard.locator('[data-er-recent-item]').count(), 5, 'cross-tab StorageEvent restores draft live');

  // Delete draft on Padma AY 2026-2027: Escape / Cancel preserves draft & restores focus; Confirm removes ONLY Padma AY 2026-2027
  const padmaRowDelete = recentCard.locator('[data-er-recent-delete="corp::biz-padma::2026-2027"] button');
  await padmaRowDelete.focus();
  await padmaRowDelete.click();
  await s7dPage.getByRole('alertdialog').waitFor();
  const deleteDialogText = await s7dPage.getByRole('alertdialog').innerText();
  assert.match(deleteDialogText, /Padma/i, 'delete confirmation names company');
  assert.match(deleteDialogText, /2026-2027/, 'delete confirmation names AY');
  assert.equal(/PIN|second approval|role/i.test(deleteDialogText), false, 'no invented PIN/approval blocker');
  await s7dPage.keyboard.press('Escape');
  await s7dPage.waitForTimeout(60);
  assert.equal(await recentCard.locator('[data-er-recent-item="corp::biz-padma::2026-2027"]').count(), 1, 'Escape preserves Padma 2026-2027 draft');
  assert.equal(
    await padmaRowDelete.evaluate((el) => document.activeElement === el),
    true,
    'Escape on confirm dialog restores focus to opener Delete draft button',
  );

  await padmaRowDelete.click();
  await s7dPage.getByRole('alertdialog').waitFor();
  await s7dPage.getByRole('alertdialog').getByRole('button', { name: /Delete draft/i }).click();
  await s7dPage.waitForTimeout(100);
  assert.equal(await recentCard.locator('[data-er-recent-item="corp::biz-padma::2026-2027"]').count(), 0, 'Padma 2026-2027 removed from Recent work');

  // Verify strict storage isolation after deleting Padma 2026-2027
  const afterPadmaDelete = await s7dPage.evaluate(() => ({
    padma26Bs: localStorage.getItem('er_v13_bs::biz-padma::2026-2027'),
    padma25Bs: localStorage.getItem('er_v13_bs::biz-padma::2025-2026'),
    shapla26Bs: localStorage.getItem('er_v13_bs::biz-shapla::2026-2027'),
    indRev: localStorage.getItem('er_v13_individual_revised_returns'),
    shell: JSON.parse(localStorage.getItem('er_v13_shell') || '{}'),
    regKeys: Object.keys(JSON.parse(localStorage.getItem('corporate-ereturn-regular-v2') || '{}').contexts || {}),
  }));
  assert.equal(afterPadmaDelete.padma26Bs, null, 'Padma 2026-2027 BS slice removed');
  assert.ok(afterPadmaDelete.padma25Bs, 'Padma 2025-2026 BS slice preserved');
  assert.ok(afterPadmaDelete.shapla26Bs, 'Shapla 2026-2027 BS slice preserved');
  assert.equal(afterPadmaDelete.indRev, s7dSeed.revPayload, 'Individual Revised Return preserved byte-for-byte');
  assert.ok(afterPadmaDelete.shell.data?.revisionDrafts?.['biz-padma::2026-2027'], 'legacy corporate revisionDrafts preserved');
  assert.equal(afterPadmaDelete.shell.data?.clearedWorkspaces?.['biz-padma::2026-2027'], true, 'Padma 2026-2027 marked cleared');
  assert.equal(afterPadmaDelete.regKeys.includes('individual|2026-2027'), true, 'Individual confirmed draft preserved');
  assert.equal(afterPadmaDelete.regKeys.includes('individual|2026-2027|d-second'), true, 'Second individual draft preserved');

  // Opening Padma 2026-2027 Balance Sheet MUST NOT resurrect Padma sample dataset (stays genuinely clean even after reload)
  await s7dPage.goto(base + 'audited-accounts?tab=balance-sheet');
  await s7dPage.waitForTimeout(150);
  // Because assessment was cleared, audited-accounts redirects to assessment — confirming it starts cleanly from Step 1!
  assert.match(s7dPage.url(), /regular-return|audited-accounts/, 'cleared corporate workspace starts cleanly without resurrecting old assessment');

  // Complete minimal Assessment for cleared Padma 2026-2027 -> verify Balance Sheet & Income Statement stay blank (ZERO Padma sample figures resurrected, even after reload!)
  await s7dPage.getByRole('button', { name: 'Next', exact: true }).click();
  await s7dPage.getByRole('group', { name: 'Business type' }).getByRole('radio', { name: /^Manufacturing/ }).check();
  await s7dPage.getByRole('button', { name: 'Next', exact: true }).click();
  await s7dPage.getByRole('button', { name: 'Review assessment', exact: true }).click();
  await s7dPage.getByRole('button', { name: 'Save & continue to auditor’s report' }).click();
  await s7dPage.waitForURL(/audited-accounts/);
  await s7dPage.getByRole('tab', { name: 'Balance sheet', exact: true }).click();
  await s7dPage.waitForTimeout(120);
  await s7dPage.reload();
  await s7dPage.waitForTimeout(120);
  const nonZeroBsValues = await s7dPage.evaluate(() =>
    Array.from(document.querySelectorAll('main input, .er-workspace-content input'))
      .map((el) => el.value.trim())
      .filter((v) => v !== '' && v !== '0' && v !== '0.00' && /^-?\d[\d,.]*$/.test(v)),
  );
  assert.deepEqual(nonZeroBsValues, [], 'Padma 2026-2027 Balance Sheet stays genuinely blank after reload without resurrecting sample data');

  await s7dPage.getByRole('tab', { name: 'Income statement', exact: true }).click();
  await s7dPage.waitForTimeout(120);
  const nonZeroIsValues = await s7dPage.evaluate(() =>
    Array.from(document.querySelectorAll('main input, .er-workspace-content input'))
      .map((el) => el.value.trim())
      .filter((v) => v !== '' && v !== '0' && v !== '0.00' && /^-?\d[\d,.]*$/.test(v)),
  );
  assert.deepEqual(nonZeroIsValues, [], 'Padma 2026-2027 Income Statement stays genuinely blank without resurrecting sample data');

  // Audited Accounts header Clear & start new: Cancel preserves workspace; Confirm clears Padma 2026-2027 back to Assessment while preserving other AY/business
  await s7dPage.locator('[data-er-ws-clear-start-new]').click();
  await s7dPage.getByRole('alertdialog').waitFor();
  await s7dPage.getByRole('alertdialog').getByRole('button', { name: /^Cancel$/i }).click();
  await s7dPage.waitForTimeout(60);
  assert.match(s7dPage.url(), /audited-accounts/, 'Cancel on workspace Clear & start new stays in Audited Accounts');
  await s7dPage.locator('[data-er-ws-clear-start-new]').click();
  await s7dPage.getByRole('alertdialog').waitFor();
  await s7dPage.getByRole('alertdialog').getByRole('button', { name: /Clear & start new/i }).click();
  await s7dPage.waitForURL(/regular-return/);
  assert.ok(await s7dPage.evaluate(() => localStorage.getItem('er_v13_bs::biz-padma::2025-2026')), 'workspace Clear & start new preserves Padma 2025-2026');
  assert.ok(await s7dPage.evaluate(() => localStorage.getItem('er_v13_bs::biz-shapla::2026-2027')), 'workspace Clear & start new preserves Shapla 2026-2027');

  // Verify Tax Record Saved Working Drafts stays synchronized with Dashboard Recent Work
  await s7dPage.goto(base + 'tax-record');
  const taxRecordDrafts = s7dPage.locator('[data-er-tax-record-drafts]');
  await taxRecordDrafts.waitFor();
  assert.equal(await taxRecordDrafts.locator('.list-group-item').count(), 4, 'Tax Record shows the exact remaining 4 drafts');

  // Start new Audited Accounts when selected business+AY (Padma 2025-2026) already has a draft -> offers alternate year preserving 2025-2026
  await s7dPage.goto(base + 'home');
  await s7dPage.locator('#er-dash-ay').selectOption('2025-2026');
  await s7dPage.waitForTimeout(80);
  await s7dPage.locator('[data-er-start-new-audited] button').click();
  await s7dPage.getByRole('alertdialog').waitFor();
  await s7dPage.locator('[data-er-alternate-years]').waitFor();
  await s7dPage.locator('[data-er-start-alt-year="2024-2025"] button').click();
  await s7dPage.waitForTimeout(120);
  assert.ok(await s7dPage.evaluate(() => localStorage.getItem('er_v13_bs::biz-padma::2025-2026')), 'choosing alternate AY 2024-2025 preserved Padma 2025-2026 draft');

  // Start new Individual from Dashboard Recent Work opens a clean new draft with unique ID without overwriting existing drafts
  await s7dPage.goto(base + 'home');
  await s7dPage.locator('[data-er-start-new-individual] button').click();
  await s7dPage.waitForURL(/corporate-ereturn-interactive-prototype-rev10\.html\?context=individual.*draft=d-.*new=1#\/regular/);
  await s7dPage.getByRole('heading', { name: /Assessment/i }).first().waitFor();
  await s7dPage.locator('input[data-rbind="assessment.taxpayerName"]').fill('Brand New Draft');
  // Test Clear & start new inside rev10.html (Cancel preserves; Confirm clears only this draft)
  await s7dPage.locator('[data-act="r-clear-start-new"]').click();
  await s7dPage.locator('#r-confirm-modal-backdrop').waitFor();
  await s7dPage.locator('#r-confirm-cancel-btn').click();
  assert.equal(await s7dPage.locator('input[data-rbind="assessment.taxpayerName"]').inputValue(), 'Brand New Draft', 'Cancel preserves current rev10 draft');
  await s7dPage.locator('[data-act="r-clear-start-new"]').click();
  await s7dPage.locator('[data-act="r-confirm-ok"]').click();
  await s7dPage.waitForTimeout(80);
  assert.equal(await s7dPage.locator('input[data-rbind="assessment.taxpayerName"]').inputValue(), '', 'Confirm Clear & start new resets current draft cleanly');
  const retainedAfterRev10Clear = await s7dPage.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('corporate-ereturn-regular-v2') || '{}').contexts || {}));
  assert.equal(retainedAfterRev10Clear.includes('individual|2026-2027'), true, 'clearing new draft keeps retained confirmed individual draft intact');
  assert.equal(retainedAfterRev10Clear.includes('individual|2026-2027|d-second'), true, 'clearing new draft keeps second individual draft intact');

  // Corrupt storage resilience on Dashboard: malformed JSON surfaces warning without crashing
  await s7dPage.goto(base + 'home');
  await s7dPage.evaluate(() => {
    localStorage.setItem('corporate-ereturn-regular-v2', '{corrupt json');
  });
  await s7dPage.reload();
  await s7dPage.locator('[data-er-recent-error]').waitFor();

  // EN / BN toggle on Dashboard with Recent Work renders cleanly
  await s7dPage.getByRole('button', { name: 'Switch language to Bangla' }).click();
  await s7dPage.waitForFunction(() => document.documentElement.lang === 'bn');
  await s7dPage.locator('[data-er-recent-work]').waitFor();
  await s7dPage.getByRole('button', { name: 'Switch language to English' }).click();
  await s7dPage.waitForFunction(() => document.documentElement.lang === 'en');
  await s7dPage.locator('[data-er-recent-error]').waitFor();

  // Tablet 768x1024, Mobile 390x844, and 320x740 overflow checks on Dashboard with Recent Work
  for (const vp of [{ width: 768, height: 1024 }, { width: 390, height: 844 }, { width: 320, height: 740 }]) {
    await s7dPage.setViewportSize(vp);
    await s7dPage.waitForTimeout(100);
    const s7dOverflow = await s7dPage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.equal(s7dOverflow <= 1, true, `Dashboard Recent Work ${vp.width}x${vp.height} overflow ${s7dOverflow}px`);
  }
  assert.deepEqual(s7dErrors, []);
  await s7dContext.close();

  // 19. Corporate Audited Accounts Deep Verification (Calculation-ON Gate, Invalid Input Restoration,
  // Storage Quota Rollback, 3-Level Nested Index, Prior BS Mismatch, PDF Attachment Dirty Check,
  // Entertainment Negative/4% Cap Advisory, Appendix 10, Mobile 390x844, EN/BN)
  const case19Context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await case19Context.addInitScript(() => {
    if (localStorage.getItem('er_v13_shell')) return;
    const now = new Date().toISOString();
    localStorage.setItem('er_v13_shell', JSON.stringify({
      version: 1,
      savedAt: now,
      data: {
        selectedAssessmentYear: '2025-2026',
        selectedBusinessId: 'biz-padma',
        assessmentDrafts: {
          'biz-padma::2025-2026': {
            businessId: 'biz-padma', assessmentYear: '2025-2026', periodPreset: 'july-june',
            incomeFromDate: '2024-07-01', incomeToDate: '2025-06-30', assesseeStatus: 'Company',
            isPublicCompany: false, businessLocation: 'City Corporation',
            businessType: 'Manufacturing And Trading', appliedBusinessType: 'Manufacturing And Trading',
            hasTaxableIncome: 'yes', incomeHeads: ['Income from Business'], incomeSourceFlags: [], incomeSources: '',
            isFullyTaxExempt: 'no', hasCsrDonation: 'no', completed: true, lastCompletedStep: 3, updatedAtLabel: 'Case 19',
          },
        },
      },
    }));
  });
  const case19Page = await case19Context.newPage();
  const case19Errors = [];
  case19Page.on('pageerror', (error) => case19Errors.push(error.message));

  await case19Page.goto(base + 'audited-accounts?tab=balance-sheet');
  await case19Page.locator('er-balance-sheet-view').waitFor();
  await case19Page.getByRole('button', { name: 'Extended View', exact: true }).click();
  await case19Page.waitForTimeout(80);

  // 19a. NotesBreakdownModal Calculation-ON zero-row gate & invalid amount restore
  await case19Page.getByRole('button', { name: 'Edit Note 9 for Intangible assets', exact: true }).click();
  await case19Page.locator('#er-want-calc-switch').waitFor();
  await case19Page.locator('#er-want-calc-switch').click();
  await case19Page.getByRole('button', { name: 'Remove breakdown row 1', exact: true }).click();
  await case19Page.getByRole('button', { name: 'Save & Close', exact: true }).click();
  await case19Page.waitForTimeout(80);
  const calcGateText = await case19Page.locator('er-notes-breakdown-modal').innerText();
  assert.match(calcGateText, /Add at least one breakdown row/i, 'Calculation-ON with 0 rows blocks Save & Close');

  await case19Page.getByRole('button', { name: 'Add breakdown row', exact: true }).click();
  const gbPart = case19Page.locator('er-notes-breakdown-modal input[placeholder="Enter line item particulars"]').first();
  await gbPart.fill('Software License');
  const gbCurAmt = case19Page.locator('er-notes-breakdown-modal input[id^="gb-cur-"]').first();
  await gbCurAmt.fill('abc');
  await gbCurAmt.press('Tab');
  await case19Page.waitForTimeout(80);
  assert.equal(await gbCurAmt.inputValue(), '0', 'invalid non-numeric breakdown amount restores formatted previous value');
  assert.match(await case19Page.locator('.er-toast-stack').innerText(), /Invalid numeric amount/i, 'invalid breakdown amount surfaces warning toast');

  await gbCurAmt.fill('1000000');
  await gbCurAmt.press('Tab');
  await case19Page.waitForTimeout(60);

  // 19b. Simulated QuotaExceededError during Save & Close blocks modal close & shows Storage warning
  await case19Page.evaluate(() => {
    window.__case19OrigSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function () {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    };
  });
  await case19Page.getByRole('button', { name: 'Save & Close', exact: true }).click();
  await case19Page.waitForTimeout(100);
  assert.equal(await case19Page.locator('#er-want-calc-switch').count(), 1, 'Storage failure keeps NotesBreakdownModal open');
  assert.match(
    await case19Page.evaluate(() => document.body.innerText),
    /Storage warning/i,
    'Storage failure surfaces Storage warning toast',
  );
  await case19Page.evaluate(() => {
    if (window.__case19OrigSetItem) {
      Storage.prototype.setItem = window.__case19OrigSetItem;
      delete window.__case19OrigSetItem;
    }
  });
  await case19Page.getByRole('button', { name: 'Cancel', exact: true }).click();
  const discardDialog = case19Page.getByRole('alertdialog');
  if (await discardDialog.count()) {
    await discardDialog.getByRole('button', { name: 'Discard Changes', exact: true }).click();
  }
  await case19Page.waitForTimeout(80);

  // 19c. PPE negative input rejection
  await case19Page.getByRole('button', { name: 'Edit Note 8 for Property, Plant and Equipment', exact: true }).click();
  const ppeOpenInput = case19Page.locator('#ppe-open-padma-ppe-bld');
  await ppeOpenInput.waitFor();
  await ppeOpenInput.fill('-100');
  await ppeOpenInput.press('Tab');
  await case19Page.waitForTimeout(80);
  assert.notEqual(await ppeOpenInput.inputValue(), '-100', 'PPE Opening WDV rejects negative number');
  assert.match(await ppeOpenInput.inputValue(), /70,00,000|7,000,000/, 'PPE Opening WDV restores 7,000,000');
  await case19Page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await case19Page.waitForTimeout(80);

  // 19d. Unbalance Prior Period BS to trigger prior-period alert in Auditor's Report Full View
  const priIntangible = case19Page.locator('#bs-pri-nca-intangible');
  await priIntangible.fill('1000050');
  await priIntangible.press('Tab');
  await case19Page.waitForTimeout(80);

  // 19e. Notes Tab: NoteEditorModal invalid currency + 3-level nested note creation
  await case19Page.getByRole('tab', { name: 'Notes', exact: true }).click();
  await case19Page.locator('er-notes-view').waitFor();

  const createCustomNote = async (title, noteNum, parentMatchText, curText) => {
    await case19Page.getByRole('button', { name: 'Add Note', exact: true }).click();
    await case19Page.getByRole('button', { name: /Add Custom Field/i }).click();
    await case19Page.locator('#er-mn-custom-input').fill(title);
    await case19Page.getByRole('button', { name: 'Use Title', exact: true }).click();
    await case19Page.getByRole('button', { name: 'Proceed to Add Note', exact: true }).click();
    await case19Page.locator('#er-ne-number').fill(noteNum);
    if (parentMatchText) {
      const optVal = await case19Page.locator('#er-ne-parent option', { hasText: parentMatchText }).first().getAttribute('value');
      assert.ok(optVal, `Parent option matching "${parentMatchText}" exists`);
      await case19Page.locator('#er-ne-parent').selectOption(optVal);
    }
    if (curText !== null) {
      await case19Page.locator('#er-ne-cur').fill(curText);
    }
  };

  await createCustomNote('Board Governance Policy', '99', null, 'not-a-number');
  await case19Page.getByRole('button', { name: 'Save Note', exact: true }).click();
  await case19Page.waitForTimeout(80);
  assert.equal(await case19Page.locator('#er-ne-cur').count(), 1, 'Invalid currency keeps NoteEditorModal open');
  assert.match(await case19Page.locator('er-note-editor-modal').innerText(), /Enter a valid numeric amount/i, 'NoteEditorModal surfaces currency validation error');
  await case19Page.locator('#er-ne-cur').fill('50000');
  await case19Page.getByRole('button', { name: 'Save Note', exact: true }).click();
  await case19Page.waitForTimeout(100);

  await createCustomNote('Subsidiary Details', '99.1', '99 Board Governance Policy', '30000');
  await case19Page.getByRole('button', { name: 'Save Note', exact: true }).click();
  await case19Page.waitForTimeout(100);

  await createCustomNote('Joint Venture Split', '99.1.1', '99.1 Subsidiary Details', '10000');
  await case19Page.getByRole('button', { name: 'Save Note', exact: true }).click();
  await case19Page.waitForTimeout(100);

  // 19f. Auditor's Report Full View: multi-level index indentation + prior-period mismatch alert
  await case19Page.getByRole('tab', { name: "Auditor's report view", exact: true }).click();
  await case19Page.locator('er-auditor-report-full-view').waitFor();
  assert.equal(await case19Page.locator('.er-index-btn.is-subitem-2').count() >= 1, true, 'Full View index renders depth-2 indent button');
  assert.equal(await case19Page.locator('.er-index-btn.is-subitem-3').count() >= 1, true, 'Full View index renders depth-3 indent button');
  assert.equal(await case19Page.locator('[data-depth="1"]').count() >= 1, true, 'Full View notes stream renders data-depth="1"');
  assert.equal(await case19Page.locator('[data-depth="2"]').count() >= 1, true, 'Full View notes stream renders data-depth="2"');
  assert.match(await case19Page.locator('#section-balance-sheet').innerText(), /Prior period \(01 JUL 2024\):.*50 BDT/i, 'Full View alerts prior-period BS reconciliation mismatch');

  // 19g. Auditor's Report Editor PDF attachment dirty check
  await case19Page.locator('er-auditor-report-full-view').getByRole('button', { name: /Edit Report|Add Audit Report/i }).first().click();
  const fileInput = case19Page.locator('input[aria-label="Attach PDF or TXT auditor report file"]');
  await fileInput.waitFor({ state: 'attached' });
  await fileInput.setInputFiles({
    name: 'signed.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n'),
  });
  await case19Page.waitForTimeout(80);
  assert.match(await case19Page.locator('er-auditor-report-editor-modal').innerText(), /signed\.pdf/, 'PDF attachment chip displays filename');
  await case19Page.locator('er-auditor-report-editor-modal').getByRole('button', { name: 'Cancel', exact: true }).click();
  const reportDiscard = case19Page.getByRole('alertdialog');
  await reportDiscard.waitFor();
  assert.match(await reportDiscard.innerText(), /Discard unsaved report changes/i, 'PDF attachment triggers unsaved-changes confirm dialog on Cancel');
  await reportDiscard.getByRole('button', { name: 'Discard Changes', exact: true }).click();
  await case19Page.waitForTimeout(80);

  // 19h. Income Computation entertainment + admissible vs separate validation & Registered Chartered Accountant option + Appendix 10
  await case19Page.goto(base + 'income-computation');
  await case19Page.locator('er-income-computation-view').waitFor();
  assert.match(await case19Page.locator('#er-ic-prof-designation').innerText(), /Registered Chartered Accountant/, 'Designation dropdown displays Registered Chartered Accountant');
  const admFirstInput = case19Page.locator('#ic-panel-admissible-expenses input').first();
  await admFirstInput.fill('80');
  await admFirstInput.press('Tab');
  await case19Page.waitForTimeout(80);
  assert.match(
    await case19Page.locator('er-income-computation-view').innerText(),
    /Total Admissible Expenses.*exceeds.*Total Expenses For Separate Consideration/i,
    'Admissible > Separate Expenses displays non-blocking consistency warning',
  );
  await admFirstInput.fill('0');
  await admFirstInput.press('Tab');
  const entInput = case19Page.locator('#er-ic-entertainment');
  await entInput.fill('-50');
  await entInput.press('Tab');
  await case19Page.waitForTimeout(80);
  assert.equal(await entInput.inputValue(), '0', 'Negative entertainment amount rejected and restored to 0');
  await entInput.fill('999999999');
  await entInput.press('Tab');
  await case19Page.waitForTimeout(80);
  assert.match(
    await case19Page.locator('er-income-computation-view').innerText(),
    /exceeds|reported Entertainment Expenses/i,
    'Excess entertainment amount displays non-blocking 4% cap advisory',
  );
  await entInput.fill('0');
  await entInput.press('Tab');
  await case19Page.locator('#er-ic-prof-name').fill('Md. Rahman FCA');
  await case19Page.locator('#er-ic-prof-designation').selectOption('Chartered Accountant');
  await case19Page.locator('#er-ic-prof-member').fill('CA-12345');
  await case19Page.getByRole('button', { name: /Next: Appendix 10/i }).click();
  await case19Page.locator('er-appendix-10-certificate').waitFor();
  const certText = await case19Page.locator('er-appendix-10-certificate').innerText();
  assert.match(certText, /CERTIFICATE OF INCOME COMPUTATION/, 'Appendix 10 Certificate heading renders');
  assert.match(certText, /CA-12345/, 'Appendix 10 renders entered member registration number');

  // 19i. Mobile 390x844 overflow & EN/BN toggle check on Corporate Auditor's Report Full View
  await case19Page.goto(base + 'audited-accounts?tab=auditor-report-view');
  await case19Page.locator('er-auditor-report-full-view').waitFor();
  await case19Page.setViewportSize({ width: 390, height: 844 });
  await case19Page.waitForTimeout(100);
  const case19Overflow = await case19Page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.equal(case19Overflow <= 1, true, `Mobile 390x844 Corporate Full Report View overflow ${case19Overflow}px`);

  await case19Page.setViewportSize({ width: 1440, height: 900 });
  await case19Page.goto(base + 'home');
  await case19Page.locator('.er-dashboard').waitFor();
  await case19Page.getByRole('button', { name: 'Switch language to Bangla' }).click();
  await case19Page.waitForFunction(() => document.documentElement.lang === 'bn');
  await case19Page.getByRole('button', { name: 'Switch language to English' }).click();
  await case19Page.waitForFunction(() => document.documentElement.lang === 'en');

  assert.deepEqual(case19Errors, [], 'No pageerrors across Case 19 corporate deep checks');
  await case19Context.close();

  console.log('Browser acceptance passed for desktop and mobile.');
} finally {
  await browser?.close();
  server.close();
}
