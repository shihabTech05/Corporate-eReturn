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
async function completeCorporateAssessmentModal(page, businessTypePattern = /^Service/, { verifyGating = false } = {}) {
  const modal = page.locator('er-tax-assessment [role="dialog"]');
  await modal.waitFor();
  const primaryBtn = modal.locator('[data-er-assess-primary] button');
  if (verifyGating) {
    assert.equal(await primaryBtn.isDisabled(), true, 'Step 1 CTA disabled until Financial year selected');
  }
  await modal.locator('[data-er-corp-period="july-june"]').check();
  await modal.locator('[data-er-assess-dates]').waitFor();
  await primaryBtn.click();

  await modal.locator('[data-er-assess-step="2"]').waitFor();
  if (verifyGating) {
    assert.equal(await primaryBtn.isDisabled(), true, 'Step 2 CTA disabled until Status, Location, Business type selected');
  }
  await modal.locator('#er-ap-status').selectOption('Company');
  await modal.locator('#er-ap-company-type').selectOption('private');
  await modal.locator('[data-er-corp-location="City Corporation"]').check();
  const types = modal.getByRole('group', { name: 'Business type' });
  await types.waitFor();
  if (verifyGating) {
    assert.equal(await primaryBtn.isDisabled(), true, 'Step 2 CTA disabled before Business type selected');
  }
  await types.getByRole('radio', { name: businessTypePattern }).check();
  await primaryBtn.click();

  await modal.locator('[data-er-assess-step="3"]').waitFor();
  if (verifyGating) {
    assert.equal(await primaryBtn.isDisabled(), true, 'Step 3 CTA disabled until Heads, Exempt, CSR answered');
  }
  await modal.locator('[data-er-corp-taxable="no"]').check();
  await modal.locator('[data-er-corp-exempt="no"]').check();
  await modal.locator('[data-er-corp-csr="no"]').check();
  await primaryBtn.click();

  await modal.locator('[data-er-assess-step="4"]').waitFor();
  await modal.getByRole('heading', { name: 'Review Tax Assessment', exact: true }).waitFor();
  await modal.getByRole('button', { name: 'Save & Start Tax Assessment', exact: true }).click();
}
async function completeIndividualAssessmentModal(page) {
  const modal = page.locator('er-tax-assessment[mode="individual"] [role="dialog"]');
  await modal.waitFor();
  const primaryBtn = modal.locator('[data-er-assess-primary] button');
  await modal.locator('[data-er-ind-period="July-June"]').check();
  await modal.locator('[data-er-assess-dates]').waitFor();
  await primaryBtn.click();

  await modal.locator('[data-er-assess-step="2"]').waitFor();
  await modal.locator('#er-ind-resident').selectOption('Resident');
  await modal.locator('[data-er-ind-location="Dhaka North City Corporation"]').check();
  await primaryBtn.click();

  await modal.locator('[data-er-assess-step="3"]').waitFor();
  await modal.locator('[data-er-ind-taxable="Yes"]').check();
  await modal.locator('[data-er-ind-head="employment"]').check();
  await modal.locator('[data-er-ind-exempt="No"]').check();
  await modal.locator('[data-er-ind-rebate="No"]').check();
  await modal.locator('[data-er-ind-donation6="No"]').check();
  await primaryBtn.click();

  await modal.locator('[data-er-assess-step="4"]').waitFor();
  await modal.getByRole('button', { name: 'Save & Start Regular eReturn', exact: true }).click();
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
  await entryPage.getByRole('heading', { name: 'Login to eReturn', exact: true }).waitFor();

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
  await entryPage.locator('.tp-auth-modal[role="dialog"]').getByRole('button', { name: 'Back to Login', exact: true }).click();
  await entryPage.getByRole('heading', { name: 'Login to eReturn', exact: true }).waitFor();
  await entryPage.getByRole('button', { name: 'Special Registration for NRB' }).click();
  await entryPage.getByRole('heading', { name: 'Special Registration for NRB' }).waitFor();
  await entryPage.locator('.tp-auth-card .tp-card-back-btn').click();
  await entryPage.getByRole('button', { name: 'Register', exact: true }).click();
  await entryPage.getByRole('dialog').getByRole('button', { name: 'Close notice' }).click();
  await entryPage.getByRole('heading', { name: 'Create an eReturn account' }).waitFor();
  await entryPage.getByRole('button', { name: 'Login', exact: true }).click();

  for (const [width, illustrationVisible] of [[1024, true], [768, false]]) {
    await entryPage.setViewportSize({ width, height: 900 });
    assert.equal(await entryPage.locator('.tp-showcase').isVisible(), illustrationVisible);
    assert.equal(await entryPage.locator('html').evaluate((html) => html.scrollWidth <= window.innerWidth), true);
  }
  await entryPage.setViewportSize({ width: 1440, height: 900 });
  // Sign In must not render the full Account type toggle block; clicking TIN opens the 2-account dropdown
  assert.equal(await entryPage.locator('[data-er-signin-account-type]').count(), 0, 'Sign In removes full Account type toggle block');
  await entryPage.locator('#signin-tin').click();
  await entryPage.locator('[data-er-signin-tin-dropdown]').waitFor();
  assert.equal(await entryPage.locator('[data-er-signin-account-option]').count(), 2, 'TIN dropdown lists exactly 2 account types');
  // Select Company account from TIN dropdown and verify Company dashboard + clean sidebar utility card
  await entryPage.locator('[data-er-signin-account-option="company"]').click();
  await entryPage.getByRole('button', { name: 'Login', exact: true }).click();
  await entryPage.waitForURL(/\/home$/);
  await entryPage.locator('er-app-shell').waitFor();
  await entryPage.locator('.er-dashboard').waitFor();
  assert.equal(await entryPage.locator('[data-er-shell-account-indicator]').count(), 0, 'sidebar utility card has nothing above Profile');
  assert.match(await entryPage.locator('.er-utility-card > :first-child').innerText(), /Profile/i, 'sidebar utility card starts directly with Profile');
  assert.match(await entryPage.locator('[data-er-company-tin]').innerText(), /819203746512/, 'Company selection persists Company TIN');
  assert.match(await entryPage.locator('[data-er-director-tin]').innerText(), /482910374652/, 'Company selection persists Director TIN');
  assert.ok((await entryPage.locator('[data-er-corporate-hero]').count()) === 1, 'Company selection opens corporate Audited Accounts dashboard');

  // Switch back to Sign In and select Individual account from the TIN dropdown
  await entryPage.locator('[data-er-switch-account]').click();
  await entryPage.locator('#signin-tin').waitFor();
  await entryPage.locator('#signin-tin').click();
  await entryPage.locator('[data-er-signin-tin-dropdown]').waitFor();
  await entryPage.locator('[data-er-signin-account-option="individual"]').click();
  if (process.env.LOGIN_PARITY_ARTIFACTS) {
    await entryPage.screenshot({ path: join(process.env.LOGIN_PARITY_ARTIFACTS, 'login-desktop.png') });
  }
  await entryPage.getByRole('button', { name: 'Login', exact: true }).click();
  await entryPage.waitForURL(/\/home$/);
  await entryPage.locator('er-app-shell').waitFor();
  await entryPage.locator('.er-dashboard').waitFor();
  assert.equal(await entryPage.locator('[data-er-corporate-hero]').count(), 0, 'Individual selection hides corporate Audited Accounts hero');
  assert.equal(await entryPage.locator('[data-er-individual-tin-bar]').count(), 0, 'Individual dropdown selection signs in with confirmed 12-digit TIN');
  assert.equal(await entryPage.locator('[data-er-shell-account-indicator]').count(), 0, 'Individual sidebar utility card has nothing above Profile');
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
  const registrationSession = await entryPage.evaluate(() =>
    JSON.parse(localStorage.getItem('ereturn-account-session-v1') || 'null'),
  );
  assert.equal(registrationSession?.accountType, 'individual');
  assert.equal(registrationSession?.taxpayerTin, '123456789012');
  const registrationStorage = await entryPage.evaluate(() => Object.values(localStorage).join('\n'));
  assert.equal(registrationStorage.includes('1712345678'), false);
  assert.deepEqual(entryErrors, []);

  for (const width of [390, 320]) {
    await entryPage.setViewportSize({ width, height: 844 });
    await entryPage.goto(base + '#/sign-in');
    await entryPage.getByRole('heading', { name: 'Login to eReturn', exact: true }).waitFor();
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
  const companyRegistrationSession = await entryPage.evaluate(() =>
    JSON.parse(localStorage.getItem('ereturn-account-session-v1') || 'null'),
  );
  assert.equal(companyRegistrationSession?.accountType, 'company');
  assert.equal(companyRegistrationSession?.companyTin, '123456789012');
  assert.equal(companyRegistrationSession?.directorTin, '210987654321');
  const companyRegistrationStorage = await entryPage.evaluate(() => Object.values(localStorage).join('\n'));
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
  await compactLoginPage.getByRole('heading', { name: 'Login to eReturn', exact: true }).waitFor();
  await compactLoginPage.waitForTimeout(300);
  assert.deepEqual(compactIllustrationRequests, [], 'hidden desktop illustrations should not download on mobile');
  await compactLoginContext.close();

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(base + 'audited-accounts?tab=notes');
  await page.getByRole('heading', { name: 'Tax Assessment', exact: true }).waitFor();
  assert.match(page.url(), /regular-return/);
  await completeCorporateAssessmentModal(page, /^Service/, { verifyGating: true });
  await page.getByRole('heading', { name: 'Create audit report to get started' }).waitFor();
  await page.getByRole('button', { name: 'View supplied auditor’s report' }).click();
  await page.getByRole('button', { name: 'Use supplied report' }).click();
  await page.getByRole('button', { name: /Next: Balance sheet/i }).click();
  await page.locator('er-balance-sheet-view').waitFor();
  await page.locator('header').getByRole('button', { name: 'Return to Dashboard', exact: true }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.locator('er-balance-sheet-view').waitFor();

  await page.goto(base + 'income-computation?tab=appendix-10');
  await page.locator('er-appendix-10-certificate').waitFor();
  await page.locator('header').getByRole('button', { name: 'Return to Dashboard', exact: true }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.locator('er-balance-sheet-view').waitFor();

  await page.goto(base + 'audited-accounts?tab=auditor-report-view');
  await page.getByRole('heading', { name: "Independent Auditor's Report", exact: true }).waitFor();
  await page.getByRole('heading', { name: 'Statement of Financial Position (Balance Sheet)', exact: true }).waitFor();
  await page.getByText('Padma Textiles Ltd.', { exact: true }).first().waitFor();
  await page.getByRole('button', { name: 'Edit', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Print report', exact: true }).waitFor();
  await page.getByRole('button', { name: /Next: Income computation sheet/i }).click();
  await page.getByRole('button', { name: /Next: Appendix 10/i }).click();
  await page.locator('header').getByRole('button', { name: 'Return to Dashboard', exact: true }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.locator('er-appendix-10-certificate').waitFor();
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
  await auditPage.getByRole('button', { name: 'Extended view', exact: true }).click();
  const currentAssetGroup = auditPage.locator('.er-stmt-group-toggle').filter({ hasText: /^Current Asset$/ }).first();
  const ensureCurrentAssetGroupOpen = async () => {
    await auditPage.getByRole('button', { name: 'Extended view', exact: true }).click();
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
  await auditPage.getByRole('button', { name: 'Summary view', exact: true }).click();
  await auditPage.getByRole('button', { name: 'Manage Fields', exact: true }).waitFor({ state: 'hidden' });
  assert.equal(await auditPage.locator('.er-eq-grand-bar').count(), 0);
  assert.equal(await auditPage.getByRole('button', { name: 'Manage Fields', exact: true }).count(), 0);
  await auditPage.getByRole('button', { name: 'Extended view', exact: true }).click();
  await auditPage.getByRole('button', { name: 'Manage Fields', exact: true }).waitFor({ state: 'visible' });
  assert.equal(await auditPage.getByRole('button', { name: 'Manage Fields', exact: true }).count(), 1);
  await auditPage.getByRole('tab', { name: "Auditor's report view", exact: true }).click();
  await auditPage.getByRole('heading', { name: 'Statement of Financial Position (Balance Sheet)', exact: true }).waitFor();
  const fullBsText = await auditPage.locator('#section-balance-sheet').innerText();
  assert.match(fullBsText, /Cash in hand[\s\S]*?90[\s\S]*?40[\s\S]*?5/, 'Full Report Balance Sheet shows rolled-up Note 90 values (40 / 5)');
  const fullNote90Text = await auditPage.locator('#section-note-90').innerText();
  assert.match(fullNote90Text, /40/, 'Full Report Note 90 summary shows rolled-up 40');
  assert.match(fullNote90Text, /5/, 'Full Report Note 90 summary shows rolled-up 5');
  await auditPage.getByRole('button', { name: 'Print report', exact: true }).waitFor();
  assert.deepEqual(auditErrors, []);
  await auditContext.close();

  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mobilePage = await mobile.newPage();
  await mobilePage.goto(base + 'audited-accounts?tab=notes');
  await mobilePage.getByRole('heading', { name: 'Tax Assessment', exact: true }).waitFor();
  await mobilePage.getByRole('button', { name: 'Close tax assessment', exact: true }).click();
  await mobilePage.goto(base + 'corporate-ereturn-interactive-prototype-rev10.html#/regular');
  await mobilePage.getByRole('heading', { name: 'Assessment information', exact: true }).waitFor();
  const mobileRev10HeadHeight = await mobilePage.locator('.r-workspace .work-head-inner').evaluate((el) => el.getBoundingClientRect().height);
  assert.equal(mobileRev10HeadHeight > 0 && mobileRev10HeadHeight <= 80, true, `Rev10 mobile header should remain compact (got ${mobileRev10HeadHeight}px)`);
  assert.equal(await mobilePage.getByText('Step 1 of 8', { exact: true }).count(), 0, 'redundant Step 1 of 8 pill removed on mobile');
  assert.equal(await mobilePage.getByRole('heading', { name: 'Assessment information', exact: true }).count(), 1);
  assert.equal(await mobilePage.locator('.r-steps [data-act="r-step"]').count(), 8);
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
  await handoffPage.getByRole('heading', { name: 'Tax Assessment', exact: true }).waitFor();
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
  assert.equal(await handoffPage.locator('.r-steps [data-act="r-step"]').count(), 8);
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="assessment"]').click();
  assert.equal(await handoffPage.locator('.r-workspace .main-pane > .page-heading h1').innerText(), 'Assessment');
  assert.equal(await handoffPage.getByText('Step 1 of 8', { exact: true }).count(), 0, 'redundant Step 1 of 8 pill removed on desktop');
  assert.equal(await handoffPage.getByRole('heading', { name: 'Assessment information', exact: true }).count(), 1);
  const rev10Journey = [
    ['income', 'Income declarations'],
    ['rebate', 'Tax rebate and investment'],
    ['expenditure', 'Annual expenditure'],
    ['assets', 'Assets, liabilities and sources of fund'],
    ['payment', 'Tax and payment'],
    ['ledger', 'Payment & Transaction History'],
    ['return', 'Regular eReturn · Return View'],
  ];
  assert.equal(await handoffPage.locator('.r-steps [data-act="r-step"]').count(), 8);
  for (const [step, heading] of rev10Journey) {
    await handoffPage.locator(`[data-act="r-step"][data-id="${step}"]`).click();
    await handoffPage.getByRole('heading', { name: heading, exact: true }).first().waitFor();
  }
  await handoffPage.locator('[data-act="r-step"][data-id="ledger"]').click();
  assert.equal(await handoffPage.locator('.ledger-table').count(), 1, 'Consolidated read-only Ledger table must render');
  assert.equal(await handoffPage.locator('.ledger-table [data-act^="ext-"], .ledger-table [data-act="r-save-claim"]').count(), 0, 'Ledger table must remain read-only');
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
  await handoffPage.getByLabel('Tax Deducted/Collected at Source', { exact: true }).fill('60');
  await handoffPage.getByRole('button', { name: 'Save draft', exact: true }).click();
  await handoffPage.reload();
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="income"]').click();
  await handoffPage.locator('[data-act="r-income"][data-id="capitalGain"]').click();
  assert.equal(await handoffPage.getByLabel('Total Capital Gain', { exact: true }).inputValue(), '50');
  assert.equal(await handoffPage.getByLabel('Bank Name', { exact: true }).inputValue(), 'AB Bank PLC');
  assert.equal(await handoffPage.getByLabel('Bank Branch', { exact: true }).inputValue(), 'Test branch');
  assert.equal(await handoffPage.getByLabel('Tax Deducted/Collected at Source', { exact: true }).inputValue(), '60');
  await handoffPage.getByLabel('Excess Amount Received Over Deed Value', { exact: true }).fill('0');
  assert.equal(await handoffPage.getByLabel('Total Capital Gain', { exact: true }).inputValue(), '-200');
  assert.equal(await handoffPage.getByLabel('Bank Branch', { exact: true }).getAttribute('readonly'), '');
  // House/apartment transfer shares the gain logic and has a separate building area.
  await addCapitalGainEntry(handoffPage, 'Transfer of property (House/Apartment)');
  const house = handoffPage.locator('.r-entry').first();
  assert.equal(await house.getByLabel('Area unit', { exact: true }).inputValue(), 'Decimal');
  assert.equal(await house.getByLabel('Flat/Building area unit', { exact: true }).inputValue(), 'Square Feet');
  await house.getByLabel('Land Area', { exact: true }).fill('2');
  await house.getByLabel('Flat/Building Area', { exact: true }).fill('1000');
  await house.getByLabel('Sale Deed Value', { exact: true }).fill('1000');
  await house.getByLabel('Cost of Acquisition', { exact: true }).fill('400');
  await house.getByLabel('Excess Amount Received Over Deed Value', { exact: true }).fill('250');
  assert.equal(await house.getByLabel('Capital Gain (Based On Sale Deed)', { exact: true }).inputValue(), '600');
  assert.equal(await house.getByLabel('Total Capital Gain', { exact: true }).inputValue(), '850');
  await house.getByLabel('Cost of Acquisition', { exact: true }).fill('1200');
  assert.equal(await house.getByLabel('Total Capital Gain', { exact: true }).inputValue(), '50');
  await house.getByLabel('Bank Name', { exact: true }).selectOption({ label: 'AB Bank PLC' });
  await house.getByLabel('Bank Branch', { exact: true }).fill('House test branch');
  await house.getByLabel('Tax Deducted/Collected at Source', { exact: true }).fill('75');
  await handoffPage.getByRole('button', { name: 'Save draft', exact: true }).click();
  await handoffPage.reload();
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="income"]').click();
  await handoffPage.locator('[data-act="r-income"][data-id="capitalGain"]').click();
  await handoffPage.locator('[data-act="r-gain-group"][data-id="1"]').click();
  const restoredHouse = handoffPage.locator('.r-entry').first();
  assert.equal(await restoredHouse.getByLabel('Flat/Building Area', { exact: true }).inputValue(), '1000');
  assert.equal(await restoredHouse.getByLabel('Total Capital Gain', { exact: true }).inputValue(), '50');
  assert.equal(await restoredHouse.getByLabel('Bank Branch', { exact: true }).inputValue(), 'House test branch');
  assert.equal(await restoredHouse.getByLabel('Tax Deducted/Collected at Source', { exact: true }).inputValue(), '75');
  await handoffPage.locator('[data-act="r-gain-group"][data-id="0"]').click();
  assert.equal(await handoffPage.locator('.r-entry').first().getByLabel('Total Capital Gain', { exact: true }).inputValue(), '-200');
  // Compensation uses the observed signed net calculation and retains its draft.
  await addCapitalGainEntry(handoffPage, 'Compensation against property acquisition');
  const compensation = handoffPage.locator('.r-entry').first();
  assert.equal(await compensation.getByLabel('Area unit', { exact: true }).inputValue(), 'Decimal');
  await compensation.getByLabel('Purchase Cost', { exact: true }).fill('400');
  await compensation.getByLabel('Compensation Amount', { exact: true }).fill('1000');
  assert.equal(await compensation.getByLabel('Net Amount', { exact: true }).inputValue(), '600');
  await compensation.getByLabel('Purchase Cost', { exact: true }).fill('1200');
  assert.equal(await compensation.getByLabel('Net Amount', { exact: true }).inputValue(), '-200');
  await compensation.getByLabel('Acquisition Authority', { exact: true }).fill('Test authority');
  await compensation.getByLabel('Tax Deducted/Collected at Source', { exact: true }).fill('50');
  await handoffPage.getByRole('button', { name: 'Save draft', exact: true }).click();
  await handoffPage.reload();
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="income"]').click();
  await handoffPage.locator('[data-act="r-income"][data-id="capitalGain"]').click();
  await handoffPage.locator('[data-act="r-gain-group"][data-id="4"]').click();
  const restoredCompensation = handoffPage.locator('.r-entry').first();
  assert.equal(await restoredCompensation.getByLabel('Net Amount', { exact: true }).inputValue(), '-200');
  assert.equal(await restoredCompensation.getByLabel('Acquisition Authority', { exact: true }).inputValue(), 'Test authority');
  assert.equal(await restoredCompensation.getByLabel('Tax Deducted/Collected at Source', { exact: true }).inputValue(), '50');
  // Entries of the same gain type are independently selectable and persist.
  await handoffPage.locator('[data-act="r-gain-group"][data-id="0"]').click();
  await handoffPage.getByRole('button', { name: 'Add entry', exact: true }).click();
  await handoffPage.getByLabel('Description of the Property', { exact: true }).fill('Second land entry');
  await handoffPage.locator('[data-act="r-gain-entry"][data-id="0"]').click();
  assert.equal(await handoffPage.getByLabel('Total Capital Gain', { exact: true }).inputValue(), '-200');
  await handoffPage.locator('[data-act="r-gain-entry"][data-id="3"]').click();
  assert.equal(await handoffPage.getByLabel('Description of the Property', { exact: true }).inputValue(), 'Second land entry');
  await handoffPage.getByRole('button', { name: 'Save draft', exact: true }).click();
  await handoffPage.reload();
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="income"]').click();
  await handoffPage.locator('[data-act="r-income"][data-id="capitalGain"]').click();
  await handoffPage.locator('[data-act="r-gain-entry"][data-id="3"]').click();
  assert.equal(await handoffPage.getByLabel('Description of the Property', { exact: true }).inputValue(), 'Second land entry');
  // Listed-company individual share gains retain the observed signed calculation.
  await addCapitalGainEntry(handoffPage, 'Transfer of share of listed Company (Individual)');
  // Values from the previous generic form remain accessible when switching types.
  await handoffPage.getByLabel('Capital gain type', { exact: true }).selectOption({ label: 'Signing Money/Other benefits from the Developer' });
  await handoffPage.getByLabel('Description of the Property', { exact: true }).fill('Previously entered detail');
  await handoffPage.getByLabel('Tax Deducted/Collected at Source', { exact: true }).fill('67');
  await handoffPage.getByLabel('Capital gain type', { exact: true }).selectOption({ label: 'Transfer of share of listed Company (Individual)' });
  await handoffPage.getByText('Previously entered details', { exact: true }).click();
  assert.equal(await handoffPage.getByLabel('Asset / property description', { exact: true }).inputValue(), 'Previously entered detail');
  assert.equal(await handoffPage.getByLabel('Tax deducted at source (TDS)', { exact: true }).inputValue(), '67');
  await handoffPage.getByLabel('BO ID No.', { exact: true }).fill('AUDIT-SHARE-ONLY');
  await handoffPage.getByLabel('Gross Realized Gain/Loss', { exact: true }).fill('1000');
  await handoffPage.getByLabel('Related Expenses', { exact: true }).fill('100');
  assert.equal(await handoffPage.getByLabel('Net Realized Gain', { exact: true }).inputValue(), '900');
  assert.equal(await handoffPage.getByLabel('Net Realized Gain', { exact: true }).getAttribute('readonly'), '');
  await handoffPage.getByLabel('Related Expenses', { exact: true }).fill('1200');
  assert.equal(await handoffPage.getByLabel('Net Realized Gain', { exact: true }).inputValue(), '-200');
  await handoffPage.getByRole('button', { name: 'Save draft', exact: true }).click();
  await handoffPage.reload();
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="income"]').click();
  await handoffPage.locator('[data-act="r-income"][data-id="capitalGain"]').click();
  await handoffPage.locator('[data-act="r-gain-group"][data-id="5"]').click();
  assert.equal(await handoffPage.getByLabel('Net Realized Gain', { exact: true }).inputValue(), '-200');
  assert.equal(await handoffPage.getByLabel('BO ID No.', { exact: true }).inputValue(), 'AUDIT-SHARE-ONLY');
  await handoffPage.getByText('Previously entered details', { exact: true }).click();
  assert.equal(await handoffPage.getByLabel('Tax deducted at source (TDS)', { exact: true }).inputValue(), '67');
  for (const type of ['Transfer of share of listed Company (Director/Sponsor/Placement Shareholder)', 'Transfer of share of not-listed Company/Private Limited Company']) {
    await addCapitalGainEntry(handoffPage, type);
    await handoffPage.getByLabel('Name of the Company', { exact: true }).fill('AUDIT SHARE COMPANY');
    await handoffPage.getByLabel('Sale Value of Share', { exact: true }).fill('1000');
    await handoffPage.getByLabel('Cost Value of Share', { exact: true }).fill('400');
    await handoffPage.getByLabel('Related Expenses', { exact: true }).fill('100');
    assert.equal(await handoffPage.getByLabel('Realized Gain', { exact: true }).inputValue(), '500');
    assert.equal(await handoffPage.getByLabel('Realized Gain', { exact: true }).getAttribute('readonly'), '');
    await handoffPage.getByLabel('Cost Value of Share', { exact: true }).fill('1200');
    assert.equal(await handoffPage.getByLabel('Realized Gain', { exact: true }).inputValue(), '-300');
    await handoffPage.getByLabel('Tax Deducted/Collected at Source', { exact: true }).fill('75');
  }
  await handoffPage.getByRole('button', { name: 'Save draft', exact: true }).click();
  await handoffPage.reload();
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="income"]').click();
  await handoffPage.locator('[data-act="r-income"][data-id="capitalGain"]').click();
  await handoffPage.locator('[data-act="r-gain-group"][data-id="7"]').click();
  assert.equal(await handoffPage.getByLabel('Realized Gain', { exact: true }).inputValue(), '-300');
  assert.equal(await handoffPage.getByLabel('Tax Deducted/Collected at Source', { exact: true }).inputValue(), '75');
  for (const type of ['Transfer of business or undertaking', 'Transfer of personal effects (Gold, Silver, Gems, Diamond, Coin, Metal, Ornament)', 'Transfer of valuable assets (Painting, Antiques, Club Membership)', 'Other capital gain']) {
    await addCapitalGainEntry(handoffPage, type);
    await handoffPage.getByLabel(type === 'Transfer of business or undertaking' ? 'Description of Business' : 'Description of the Asset', { exact: true }).fill('AUDIT ASSET');
    await handoffPage.getByLabel('Sales Value/Fair Market Value', { exact: true }).fill('1000');
    await handoffPage.getByLabel('Cost of Acquisition', { exact: true }).fill('400');
    await handoffPage.getByLabel('Transfer Related Expenses', { exact: true }).fill('100');
    assert.equal(await handoffPage.getByLabel('Capital Gain', { exact: true }).inputValue(), '500');
    assert.equal(await handoffPage.getByLabel('Capital Gain', { exact: true }).getAttribute('readonly'), '');
  }
  await handoffPage.getByRole('button', { name: 'Save draft', exact: true }).click();
  await handoffPage.reload();
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="income"]').click();
  await handoffPage.locator('[data-act="r-income"][data-id="capitalGain"]').click();
  await handoffPage.locator('[data-act="r-gain-group"][data-id="11"]').click();
  assert.equal(await handoffPage.getByLabel('Capital Gain', { exact: true }).inputValue(), '500');
  assert.equal(await handoffPage.getByLabel('Description of the Asset', { exact: true }).inputValue(), 'AUDIT ASSET');
  await addCapitalGainEntry(handoffPage, 'Gain subject to reduced tax rate');
  await handoffPage.getByLabel('Sales Value/Fair Market Value', { exact: true }).fill('1000');
  await handoffPage.getByLabel('Cost of Acquisition', { exact: true }).fill('400');
  await handoffPage.getByLabel('Transfer Related Expenses', { exact: true }).fill('100');
  assert.equal(await handoffPage.getByLabel('Capital Gain', { exact: true }).inputValue(), '500');
  await handoffPage.getByLabel('Income Exempted from Tax', { exact: true }).fill('100');
  assert.equal(await handoffPage.getByLabel('Taxable Income', { exact: true }).inputValue(), '400');
  await handoffPage.getByLabel('Income Exempted from Tax', { exact: true }).fill('500');
  assert.equal(await handoffPage.getByLabel('Taxable Income', { exact: true }).inputValue(), '0');
  await handoffPage.getByLabel('Income Exempted from Tax', { exact: true }).fill('600');
  assert.equal(await handoffPage.getByLabel('Income Exempted from Tax', { exact: true }).inputValue(), '0');
  assert.equal(await handoffPage.getByLabel('Taxable Income', { exact: true }).inputValue(), '500');
  await handoffPage.getByLabel('Applicable Tax as per SRO', { exact: true }).fill('25');
  await handoffPage.getByRole('button', { name: 'Save draft', exact: true }).click();
  await handoffPage.reload();
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="income"]').click();
  await handoffPage.locator('[data-act="r-income"][data-id="capitalGain"]').click();
  await handoffPage.locator('[data-act="r-gain-group"][data-id="12"]').click();
  assert.equal(await handoffPage.getByLabel('Taxable Income', { exact: true }).inputValue(), '500');
  assert.equal(await handoffPage.getByLabel('Applicable Tax as per SRO', { exact: true }).inputValue(), '25');
  await addCapitalGainEntry(handoffPage, 'Value of Flat/Apartment/Floor Space/Any other non-cash benefits etc.');
  assert.equal(await handoffPage.getByRole('group', { name: 'Do you want to allocate tax in 3 years?' }).getByLabel('No', { exact: true }).isChecked(), true);
  await handoffPage.getByLabel('Value of flat/building/floor space received from developer', { exact: true }).fill('1000');
  await handoffPage.getByLabel('Cost of acquisition of the property handed over to developer', { exact: true }).fill('400');
  assert.equal(await handoffPage.getByLabel('Capital gain on account of specific contract', { exact: true }).inputValue(), '600');
  await handoffPage.getByRole('group', { name: 'Do you want to allocate tax in 3 years?' }).getByLabel('Yes', { exact: true }).check();
  await handoffPage.getByRole('button', { name: 'Save draft', exact: true }).click();
  await handoffPage.reload();
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="income"]').click();
  await handoffPage.locator('[data-act="r-income"][data-id="capitalGain"]').click();
  await handoffPage.locator('[data-act="r-gain-group"][data-id="2"]').click();
  assert.equal(await handoffPage.getByLabel('Capital gain on account of specific contract', { exact: true }).inputValue(), '600');
  assert.equal(await handoffPage.getByRole('group', { name: 'Do you want to allocate tax in 3 years?' }).getByLabel('Yes', { exact: true }).isChecked(), true);
  const sourceCreditBeforeSigningClaim = await sourceCredit();
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="income"]').click();
  await handoffPage.locator('[data-act="r-income"][data-id="capitalGain"]').click();
  await handoffPage.locator('[data-act="r-gain-group"][data-id="2"]').click();
  // Signing money: staging-observed fields and gross-income propagation.
  await addCapitalGainEntry(handoffPage, 'Signing Money/Other benefits from the Developer');
  assert.equal(await handoffPage.getByRole('group', { name: 'Do you want to allocate tax in 3 years?' }).count(), 0);
  await handoffPage.getByLabel('Description of the Property', { exact: true }).fill('AUDIT SIGNING TEST');
  await handoffPage.getByLabel('Date of Acquisition / Purchase', { exact: true }).fill('2025-06-15');
  await handoffPage.getByLabel('Total Area', { exact: true }).fill('1');
  await handoffPage.getByLabel('Name of Real Estate Developer', { exact: true }).fill('AUDIT DEVELOPER');
  await handoffPage.getByLabel('Agreement No', { exact: true }).fill('AUDIT-AGREEMENT');
  await handoffPage.getByLabel('Agreement Date', { exact: true }).fill('2025-06-15');
  await handoffPage.getByLabel('Signing Money/Other benefits Receive Date', { exact: true }).fill('2025-06-15');
  await handoffPage.getByLabel('Gross Amount', { exact: true }).fill('1000');
  await handoffPage.getByLabel('Tax Deducted/Collected at Source', { exact: true }).fill('75');
  assert.match(await handoffPage.locator('.r-inline-total').innerText(), /1,000/);
  await handoffPage.getByRole('button', { name: 'Save draft', exact: true }).click();
  await handoffPage.reload();
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="income"]').click();
  await handoffPage.locator('[data-act="r-income"][data-id="capitalGain"]').click();
  await handoffPage.locator('[data-act="r-gain-group"][data-id="3"]').click();
  assert.equal(await handoffPage.getByLabel('Gross Amount', { exact: true }).inputValue(), '1000');
  assert.equal(await handoffPage.getByLabel('Agreement No', { exact: true }).inputValue(), 'AUDIT-AGREEMENT');
  assert.equal(await handoffPage.getByLabel('Tax Deducted/Collected at Source', { exact: true }).inputValue(), '75');
  await handoffPage.getByLabel('Depositing Authority / Person / Company', { exact: true }).fill('AUDIT DEVELOPER');
  await handoffPage.getByLabel('Payment Document Type', { exact: true }).selectOption('Certificate');
  await handoffPage.getByLabel('Challan/ Certificate Reference No.', { exact: true }).fill('AUDIT-SIGNING-CERT');
  await handoffPage.getByLabel('Challan/ Certificate Date', { exact: true }).fill('2025-12-01');
  await handoffPage.getByLabel('Challan/ Certificate Amount', { exact: true }).fill('75');
  await handoffPage.getByLabel('Claimed Amount', { exact: true }).fill('75');
  await handoffPage.getByRole('button', { name: 'Save source tax claim', exact: true }).click();
  await handoffPage.getByLabel('Tax Deducted/Collected at Source', { exact: true }).fill('30');
  await handoffPage.reload();
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="income"]').click();
  await handoffPage.locator('[data-act="r-income"][data-id="capitalGain"]').click();
  await handoffPage.locator('[data-act="r-gain-group"][data-id="3"]').click();
  assert.equal(await handoffPage.getByLabel('Tax Deducted/Collected at Source', { exact: true }).inputValue(), '30');
  assert.match(await handoffPage.locator('.r-entry').innerText(), /Saved claim:.*75/);
  await handoffPage.locator('.r-steps [data-act="r-step"][data-id="payment"]').click();
  assert.equal(
    Number(await handoffPage.getByLabel('Source tax credit included in this draft', { exact: true }).inputValue()),
    sourceCreditBeforeSigningClaim + 75,
    'the saved signing-money claim increases the existing source-tax credit total',
  );
  await handoff.close();

  // --- Unified Design System & Component Library Regression Suite ---
  const dsContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const dsPage = await dsContext.newPage();
  const dsErrors = [];
  dsPage.on('pageerror', (error) => dsErrors.push(error.message));
  dsPage.on('console', (message) => {
    if (message.type() === 'error') dsErrors.push(`console: ${message.text()}`);
  });
  dsPage.on('requestfailed', (request) => {
    if (request.url().startsWith(base)) {
      dsErrors.push(`request failed: ${request.url()} (${request.failure()?.errorText ?? 'unknown'})`);
    }
  });

  // 1. All 6 landing cards preserve exact computed --service-* palettes
  await dsPage.goto(base);
  const dsFaviconCheck = await dsPage.evaluate(async (url) => {
    const res = await fetch(url);
    return { status: res.status, contentType: res.headers.get('content-type') ?? '', body: await res.text() };
  }, base + 'favicon.svg');
  assert.equal(dsFaviconCheck.status, 200, 'favicon.svg serves HTTP 200');
  assert.match(dsFaviconCheck.contentType, /image\/svg\+xml/i, 'favicon.svg serves image/svg+xml');
  assert.match(dsFaviconCheck.body, /<svg\b/i, 'favicon.svg returns valid SVG markup');
  await dsPage.getByRole('heading', { name: 'Taxpayer Services', exact: true }).waitFor();
  const expectedCardPalettes = [
    { cls: '.tp-service--blue', name: 'eReturn', bg: '#f1f6fc', border: '#d3e1f2', accent: '#1a5fb4' },
    { cls: '.tp-service--slate', name: 'eTIN', bg: '#f2f5f8', border: '#d3dce5', accent: '#2b506e' },
    { cls: '.tp-service--violet', name: 'ReturnVerify / PSR', bg: '#f4f4fa', border: '#dcddec', accent: '#3b4296' },
    { cls: '.tp-service--gold', name: 'TRMS', bg: '#f9f6f0', border: '#e4ddd0', accent: '#8c5a16' },
    { cls: '.tp-service--teal', name: 'eTaxPayment (eTDS)', bg: '#f1f7f8', border: '#d2e3e6', accent: '#0d6472' },
    { cls: '.tp-service--taupe', name: 'eTaxService', bg: '#f5f3f0', border: '#ddd8d1', accent: '#5c5349' },
  ];
  for (const card of expectedCardPalettes) {
    const vars = await dsPage.locator(card.cls).first().evaluate((el) => {
      const s = getComputedStyle(el);
      return {
        bg: s.getPropertyValue('--service-bg').trim().toLowerCase(),
        border: s.getPropertyValue('--service-border').trim().toLowerCase(),
        accent: s.getPropertyValue('--service-accent').trim().toLowerCase(),
      };
    });
    assert.deepEqual(vars, { bg: card.bg, border: card.border, accent: card.accent }, `${card.name} palette drifted`);
  }

  // 2. Portal auth choice dialog Tab/Shift+Tab trap & Escape restoration
  const leadCard = dsPage.locator('.tp-service--lead');
  await leadCard.focus();
  await leadCard.click();
  const choiceDialog = dsPage.locator('.tp-modal[role="dialog"]');
  await choiceDialog.waitFor();
  assert.equal(await choiceDialog.evaluate((el) => el.contains(document.activeElement)), true, 'choice dialog receives initial focus');
  await dsPage.keyboard.press('Shift+Tab');
  assert.equal(await choiceDialog.evaluate((el) => el.contains(document.activeElement)), true, 'Shift+Tab stays trapped in choice dialog');
  await dsPage.keyboard.press('Tab');
  assert.equal(await choiceDialog.evaluate((el) => el.contains(document.activeElement)), true, 'Tab stays trapped in choice dialog');
  await dsPage.keyboard.press('Escape');
  await choiceDialog.waitFor({ state: 'detached' });
  assert.equal(await leadCard.evaluate((el) => document.activeElement === el), true, 'Escape on choice dialog restores focus to eReturn card');

  // 3. Biometric notice: Escape, Close notice, and OK all restore focus to Step 1 primary choice #signup-type-individual
  for (const dismissMethod of ['escape', 'close', 'ok']) {
    await dsPage.goto(base);
    await dsPage.locator('.tp-service--lead').click();
    await dsPage.getByRole('button', { name: 'I am not yet registered' }).click();
    const notice = dsPage.locator('.tp-modal--notice[role="dialog"]');
    await notice.waitFor();
    await dsPage.keyboard.press('Shift+Tab');
    assert.equal(await notice.evaluate((el) => el.contains(document.activeElement)), true, 'Shift+Tab stays trapped in biometric notice');
    if (dismissMethod === 'escape') {
      await dsPage.keyboard.press('Escape');
    } else if (dismissMethod === 'close') {
      await notice.getByRole('button', { name: 'Close notice' }).click();
    } else {
      await notice.locator('button.tp-notice-ok').click();
    }
    await notice.waitFor({ state: 'detached' });
    await dsPage.waitForTimeout(40);
    assert.equal(await dsPage.evaluate(() => document.activeElement?.id), 'signup-type-individual', `biometric notice (${dismissMethod}) restores focus to #signup-type-individual`);
  }

  // Advance to Step 2 and check phone prefix + Step 3 OTP typography (Poppins + tabular numerals, no monospace)
  await dsPage.getByRole('button', { name: 'Continue', exact: true }).click();
  await dsPage.locator('#signup-tin').waitFor();
  const phonePrefixStyle = await dsPage.locator('.tp-phone-input span').first().evaluate((el) => {
    const s = getComputedStyle(el);
    return { fontFamily: s.fontFamily, fontVariantNumeric: s.fontVariantNumeric };
  });
  assert.match(phonePrefixStyle.fontFamily, /Poppins/i);
  assert.doesNotMatch(phonePrefixStyle.fontFamily, /monospace/i);
  assert.match(phonePrefixStyle.fontVariantNumeric, /tabular-nums/i);

  await dsPage.locator('#signup-tin').fill('123456789012');
  await dsPage.locator('#signup-mobile').fill('1712345678');
  await dsPage.getByRole('button', { name: 'Verify', exact: true }).click();
  const otpInput = dsPage.locator('#signup-otp');
  await otpInput.waitFor();
  const otpStyle = await otpInput.evaluate((el) => {
    const s = getComputedStyle(el);
    return { fontFamily: s.fontFamily, fontVariantNumeric: s.fontVariantNumeric };
  });
  assert.match(otpStyle.fontFamily, /Poppins/i);
  assert.doesNotMatch(otpStyle.fontFamily, /monospace/i);
  assert.match(otpStyle.fontVariantNumeric, /tabular-nums/i);

  // 5. EN / BN language persistence across reload, /home, and return to portal
  await dsPage.goto(base);
  await dsPage.locator('.tp-service-grid').waitFor();
  await dsPage.locator('.tp-language').click();
  await dsPage.waitForFunction(() => document.documentElement.lang === 'bn');
  // The document language is updated synchronously; Angular may render the
  // translated page on the following turn. Wait for user-visible content too.
  await dsPage.getByRole('button', { name: /ই-রিটার্ন.*আয়কর রিটার্ন দাখিল করুন/ }).waitFor();
  assert.match(await dsPage.locator('body').innerText(), /অনলাইন কর সেবা/);
  await dsPage.reload();
  await dsPage.waitForFunction(() => document.documentElement.lang === 'bn');
  await dsPage.getByRole('button', { name: /ই-রিটার্ন.*আয়কর রিটার্ন দাখিল করুন/ }).waitFor();
  assert.equal(await dsPage.locator('.tp-service-grid--equal').count(), 1, 'BN reload keeps equal layout');
  await dsPage.goto(base + 'home');
  await dsPage.locator('.er-dashboard').waitFor();
  assert.equal(await dsPage.evaluate(() => document.documentElement.lang), 'bn', '/home preserves BN language');
  await dsPage.goto(base);
  await dsPage.waitForFunction(() => document.documentElement.lang === 'bn');
  await dsPage.getByRole('button', { name: /ই-রিটার্ন.*আয়কর রিটার্ন দাখিল করুন/ }).waitFor();
  await dsPage.locator('.tp-language').click();
  await dsPage.waitForFunction(() => document.documentElement.lang === 'en');
  await dsPage.getByRole('button', { name: /eReturn.*File your tax return/ }).waitFor();

  // 6. Showcase swatch parity, ProgressModal focus trap, and TaxAssessment panel modes
  await dsPage.goto(base + 'design-system');
  await dsPage.locator('.er-showcase .er-preserved-card').first().waitFor();
  const swatchCards = await dsPage.locator('.er-preserved-card').evaluateAll((els) =>
    els.map((el) => ({
      name: el.querySelector('.er-swatch-name')?.textContent?.trim(),
      code: el.querySelector('.er-swatch-code')?.textContent?.trim(),
      role: el.querySelector('.er-swatch-role')?.textContent?.trim().toLowerCase(),
    })),
  );
  assert.equal(swatchCards.length, 6, 'showcase displays all 6 preserved landing palettes');
  for (const expected of expectedCardPalettes) {
    const match = swatchCards.find((s) => s.code === expected.cls);
    assert.ok(match, `showcase missing ${expected.cls}`);
    assert.equal(match.name, expected.name);
    assert.match(match.role ?? '', new RegExp(expected.accent));
  }

  const pmTrigger = dsPage.getByRole('button', { name: 'Modal with Progress Bar', exact: true });
  await pmTrigger.focus();
  await pmTrigger.click();
  const pmDialog = dsPage.locator('.er-pm-dialog[role="dialog"]');
  await pmDialog.waitFor();
  await dsPage.waitForTimeout(40);
  assert.equal(await pmDialog.evaluate((el) => el.contains(document.activeElement)), true, 'progress modal receives initial focus');
  await dsPage.keyboard.press('Shift+Tab');
  assert.equal(await pmDialog.evaluate((el) => el.contains(document.activeElement)), true, 'Shift+Tab trapped inside progress modal');
  await dsPage.keyboard.press('Escape');
  await pmDialog.waitFor({ state: 'detached' });
  await dsPage.waitForTimeout(40);
  assert.equal(await pmTrigger.evaluate((el) => document.activeElement === el), true, 'Escape restores focus to progress modal trigger');

  const assessTrigger = dsPage.getByRole('button', { name: 'Tax Assessment Panel', exact: true });
  await assessTrigger.click();
  const desktopAssessPanel = dsPage.locator('er-tax-assessment [role="dialog"]');
  await desktopAssessPanel.waitFor();
  assert.equal(await desktopAssessPanel.getAttribute('aria-modal'), 'true', 'desktop tax assessment modal is blocking dialog');
  await dsPage.setViewportSize({ width: 390, height: 844 });
  const phoneAssessPanel = dsPage.locator('er-tax-assessment [role="dialog"]');
  await phoneAssessPanel.waitFor();
  assert.equal(await phoneAssessPanel.getAttribute('aria-modal'), 'true', 'phone tax assessment modal is blocking dialog');
  await dsPage.keyboard.press('Escape');
  await phoneAssessPanel.waitFor({ state: 'detached' });
  await dsPage.setViewportSize({ width: 1440, height: 900 });

  // 7. Business form aria-invalid / aria-describedby including #er-biz-fy-end
  await dsPage.goto(base + 'businesses');
  await dsPage.getByRole('button', { name: 'Add Business', exact: true }).first().click();
  await dsPage.locator('#er-biz-fy-end').waitFor();
  await dsPage.locator('#er-biz-fy-end').fill('');
  await dsPage.getByRole('button', { name: 'Save Business', exact: true }).click();
  await dsPage.locator('#er-biz-name-error').waitFor();
  await dsPage.locator('#er-biz-fy-end-error').waitFor();
  for (const fieldId of ['er-biz-name', 'er-biz-fy-end']) {
    const field = dsPage.locator(`#${fieldId}`);
    assert.equal(await field.getAttribute('aria-invalid'), 'true', `${fieldId} should be aria-invalid`);
    const descId = await field.getAttribute('aria-describedby');
    assert.equal(descId, `${fieldId}-error`, `${fieldId} should point aria-describedby to error`);
    assert.equal(await dsPage.locator(`#${descId}`).isVisible(), true, `${descId} must be visible`);
  }
  await dsPage.keyboard.press('Escape');
  await dsPage.locator('er-business-form er-detail-drawer aside').waitFor({ state: 'detached' });

  // 8. Balance Sheet Manage Fields computed typography, custom-name error, nested top-layer-only Escape
  await dsPage.goto(base + 'audited-accounts?tab=balance-sheet');
  await completeCorporateAssessmentModal(dsPage, /^Service/);
  await dsPage.waitForURL(/audited-accounts/);
  await dsPage.getByRole('tab', { name: 'Balance sheet', exact: true }).click();
  await dsPage.locator('er-balance-sheet-view').waitFor();
  await dsPage.getByRole('button', { name: 'Manage Fields' }).first().click();
  const createToggle = dsPage.locator('.er-mf-create-toggle').first();
  await createToggle.waitFor();
  const createToggleStyle = await createToggle.evaluate((el) => {
    const span = el.querySelector('span') || el;
    const s = getComputedStyle(span);
    return {
      fontSize: s.fontSize,
      rootFontSize: getComputedStyle(document.documentElement).fontSize,
      fontWeight: s.fontWeight,
      color: s.color,
      fontFamily: s.fontFamily,
    };
  });
  assert.equal(createToggleStyle.fontSize, createToggleStyle.rootFontSize, 'Manage Fields Create New uses fluid 1rem (--er-fs-base) token');
  assert.equal(createToggleStyle.fontWeight, '600', 'Manage Fields Create New uses 600 weight');
  assert.equal(createToggleStyle.color, 'rgb(20, 93, 160)', 'Manage Fields Create New uses #145DA0');
  assert.match(createToggleStyle.fontFamily, /Poppins/i);

  await dsPage.getByRole('button', { name: 'Create', exact: true }).click();
  await dsPage.locator('#er-mf-custom-name-error').waitFor();
  const customInput = dsPage.locator('#er-mf-custom-name');
  assert.equal(await customInput.getAttribute('aria-invalid'), 'true');
  assert.equal(await customInput.getAttribute('aria-describedby'), 'er-mf-custom-name-error');
  assert.equal(await dsPage.locator('#er-mf-custom-name-error').isVisible(), true);

  // Dirty Manage Fields drawer -> Escape opens discard confirm -> Escape closes ONLY confirm
  const firstUnlockedCheckbox = dsPage.locator('.er-mf-list input[type="checkbox"]:not([disabled])').first();
  await firstUnlockedCheckbox.click();
  await dsPage.keyboard.press('Escape');
  const discardConfirm = dsPage.locator('er-confirm-dialog [role="alertdialog"]');
  await discardConfirm.waitFor();
  assert.equal(await dsPage.locator('er-manage-fields-modal er-detail-drawer aside').isVisible(), true, 'Manage Fields stays open behind confirm');
  await dsPage.keyboard.press('Escape');
  await discardConfirm.waitFor({ state: 'detached' });
  assert.equal(await dsPage.locator('er-manage-fields-modal er-detail-drawer aside').isVisible(), true, 'top-layer-only Escape leaves Manage Fields open');
  await dsPage.getByRole('button', { name: 'Close Manage Fields dialog' }).click();
  await discardConfirm.waitFor();
  await discardConfirm.getByRole('button', { name: 'Discard Changes', exact: true }).click();
  await dsPage.locator('er-manage-fields-modal er-detail-drawer aside').waitFor({ state: 'detached' });

  // 9. Auditor Report 12px + custom text color + highlight save -> reload -> preview & print
  await dsPage.goto(base + 'audited-accounts?tab=auditor-report');
  await dsPage.getByRole('button', { name: 'Create new auditor’s report', exact: true }).first().click();
  await dsPage.locator('#er-tb-size').selectOption('12px');
  await dsPage.locator('input.er-tb-color-input').evaluate((el) => {
    el.value = '#0f487d';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await dsPage.getByRole('button', { name: 'Toggle text highlight', exact: true }).click();
  await dsPage.locator('#er-rep-opinion-intro').fill('Audited financial statements test introduction.');
  await dsPage.locator('#er-rep-opinion-conclusion').fill('In our opinion the statements present a true and fair view.');
  await dsPage.locator('#er-rep-basis').fill('Conducted in accordance with International Standards on Auditing.');
  await dsPage.getByRole('button', { name: 'Go to Next Step', exact: true }).click();
  await dsPage.locator('#er-sig-tin-0').fill('100000000003');
  await dsPage.getByRole('button', { name: 'Lookup signatory 1', exact: true }).click();
  await dsPage.getByRole('button', { name: 'Go to Next Step', exact: true }).click();
  const editorPreviewStyle = await dsPage.locator('er-auditor-report-editor-modal .er-report-prose').evaluate((el) => {
    const s = getComputedStyle(el);
    return { fontSize: s.fontSize, color: s.color, backgroundColor: s.backgroundColor };
  });
  assert.deepEqual(editorPreviewStyle, { fontSize: '12px', color: 'rgb(15, 72, 125)', backgroundColor: 'rgb(255, 251, 235)' });
  await dsPage.getByRole('button', { name: 'Save Report', exact: true }).click();
  await dsPage.getByRole('button', { name: "Auditor's Report View", exact: true }).waitFor();
  await dsPage.reload();
  await dsPage.getByRole('button', { name: "Auditor's Report View", exact: true }).click();
  await dsPage.locator('#section-auditors-report .er-report-prose').waitFor();
  const fullViewStyle = await dsPage.locator('#section-auditors-report .er-report-prose').evaluate((el) => {
    const s = getComputedStyle(el);
    return { fontSize: s.fontSize, color: s.color, backgroundColor: s.backgroundColor };
  });
  assert.deepEqual(fullViewStyle, { fontSize: '12px', color: 'rgb(15, 72, 125)', backgroundColor: 'rgb(255, 251, 235)' }, '12px + custom color + highlight survive reload & preview');
  await dsPage.emulateMedia({ media: 'print' });
  const printStyle = await dsPage.locator('#section-auditors-report .er-report-prose').evaluate((el) => {
    const s = getComputedStyle(el);
    const hideEl = document.querySelector('.er-print-hide');
    return {
      fontSize: s.fontSize,
      color: s.color,
      backgroundColor: s.backgroundColor,
      printHideDisplay: hideEl ? getComputedStyle(hideEl).display : 'none',
    };
  });
  assert.equal(printStyle.fontSize, '12px', 'print media preserves 12px report prose');
  assert.equal(printStyle.color, 'rgb(15, 72, 125)', 'print media preserves custom text color');
  assert.equal(printStyle.backgroundColor, 'rgb(255, 251, 235)', 'print media preserves highlight');
  assert.equal(printStyle.printHideDisplay, 'none', 'print media hides print-hide controls');
  await dsPage.emulateMedia({ media: 'screen' });

  // 10. Rev10 Capital Gain panel desktop nonblocking, resize across 1024px, tablet/phone blocking & Escape
  await dsPage.goto(base + 'corporate-ereturn-interactive-prototype-rev10.html#/regular');
  await dsPage.locator('.r-steps [data-act="r-step"][data-id="assessment"]').waitFor();
  await dsPage.locator('[data-rhead="capitalGain"]').check();
  await dsPage.locator('.r-steps [data-act="r-step"][data-id="income"]').click();
  await dsPage.locator('[data-act="r-income"][data-id="capitalGain"]').click();
  const revAddBtn = dsPage.locator('.r-income-card-actions [data-act="r-gain-add"]');
  await revAddBtn.click();
  const revBackdrop = dsPage.locator('#r-gain-modal-backdrop');
  const revDialog = dsPage.locator('#r-gain-modal-backdrop .r-gain-modal');
  await revBackdrop.waitFor();
  assert.equal(await revDialog.getAttribute('aria-modal'), 'false', 'Rev10 desktop panel is nonblocking');
  assert.equal(await dsPage.locator('.r-workspace.has-r-gain-panel').count(), 1, 'workspace reserves right dock width');
  const hitOutsidePanel = await dsPage.evaluate(() => {
    const el = document.elementFromPoint(180, 300);
    const backdrop = document.getElementById('r-gain-modal-backdrop');
    return Boolean(el && backdrop && !backdrop.contains(el));
  });
  assert.equal(hitOutsidePanel, true, 'desktop workspace outside Rev10 panel is clickable');
  await dsPage.locator('#r-gain-modal-type').fill('Transfer of property (Land Only)');
  await dsPage.locator('.r-steps [data-act="r-step"][data-id="assessment"]').focus();
  assert.equal(
    await dsPage.evaluate(() => document.activeElement?.getAttribute('data-id')),
    'assessment',
    'keyboard focus can leave nonblocking Rev10 desktop panel',
  );
  // Resize across 1024px: 1440 -> 768 -> 390 -> 1440 retaining draft text
  await dsPage.setViewportSize({ width: 768, height: 1024 });
  await dsPage.waitForTimeout(50);
  assert.equal(await revDialog.getAttribute('aria-modal'), 'true', 'Rev10 tablet panel is blocking');
  assert.equal(await dsPage.locator('#r-gain-modal-type').inputValue(), 'Transfer of property (Land Only)');
  await dsPage.locator('#r-gain-modal-type').focus();
  await dsPage.keyboard.press('Shift+Tab');
  assert.equal(await revDialog.evaluate((el) => el.contains(document.activeElement)), true, 'Shift+Tab trapped on tablet');
  await dsPage.setViewportSize({ width: 390, height: 844 });
  await dsPage.waitForTimeout(50);
  assert.equal(await revDialog.getAttribute('aria-modal'), 'true', 'Rev10 phone panel is blocking');
  const phonePanelWidth = await revDialog.evaluate((el) => Math.round(el.getBoundingClientRect().width));
  assert.equal(phonePanelWidth, 390, 'Rev10 phone panel is full width');
  assert.equal(await dsPage.locator('#r-gain-modal-type').inputValue(), 'Transfer of property (Land Only)');
  await dsPage.setViewportSize({ width: 1440, height: 900 });
  await dsPage.waitForTimeout(50);
  assert.equal(await revDialog.getAttribute('aria-modal'), 'false', 'Rev10 resizing back to desktop restores nonblocking mode');
  assert.equal(await dsPage.locator('#r-gain-modal-type').inputValue(), 'Transfer of property (Land Only)');
  await dsPage.keyboard.press('Escape');
  await revBackdrop.waitFor({ state: 'detached' });
  await dsPage.waitForTimeout(40);
  assert.equal(await revAddBtn.evaluate((el) => document.activeElement === el), true, 'Rev10 Escape restores focus to Add button');

  // 11. 5-breakpoint overflow matrix across key real screens
  const overflowRoutes = [
    base,
    base + 'home',
    base + 'design-system',
    base + 'audited-accounts?tab=balance-sheet',
    base + 'corporate-ereturn-interactive-prototype-rev10.html#/regular',
  ];
  const overflowViewports = [
    { width: 320, height: 740 },
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1024, height: 768 },
    { width: 1440, height: 900 },
  ];
  for (const vp of overflowViewports) {
    await dsPage.setViewportSize(vp);
    for (const url of overflowRoutes) {
      await dsPage.goto(url, { waitUntil: 'networkidle' });
      await dsPage.waitForTimeout(120);
      const overflow = await dsPage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert.equal(overflow <= 1, true, `overflow ${overflow}px at ${vp.width}x${vp.height} on ${url}`);
    }
  }
  assert.deepEqual(dsErrors, []);
  await dsContext.close();

  // 12. 200% zoom equivalent (720x450 logical viewport @ deviceScaleFactor: 2)
  const zoomContext = await browser.newContext({ viewport: { width: 720, height: 450 }, deviceScaleFactor: 2 });
  const zoomPage = await zoomContext.newPage();
  const zoomErrors = [];
  zoomPage.on('pageerror', (error) => zoomErrors.push(error.message));
  for (const url of [base, base + 'home', base + 'design-system', base + 'corporate-ereturn-interactive-prototype-rev10.html#/regular']) {
    await zoomPage.goto(url);
    await zoomPage.waitForTimeout(120);
    const overflow = await zoomPage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.equal(overflow <= 1, true, `200%-zoom equivalent overflow ${overflow}px on ${url}`);
  }
  assert.deepEqual(zoomErrors, []);
  await zoomContext.close();

  // 13. Offline external Google Fonts fallback (app-origin errors must stay empty)
  const offlineContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const offlinePage = await offlineContext.newPage();
  const offlineAppErrors = [];
  await offlinePage.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
  offlinePage.on('pageerror', (error) => offlineAppErrors.push(error.message));
  offlinePage.on('requestfailed', (request) => {
    if (request.url().startsWith(base)) {
      offlineAppErrors.push(`app request failed: ${request.url()} (${request.failure()?.errorText ?? 'unknown'})`);
    }
  });
  await offlinePage.goto(base);
  const offlineFaviconCheck = await offlinePage.evaluate(async (url) => {
    const res = await fetch(url);
    return { status: res.status, contentType: res.headers.get('content-type') ?? '', body: await res.text() };
  }, base + 'favicon.svg');
  assert.equal(offlineFaviconCheck.status, 200, 'favicon.svg serves HTTP 200 offline');
  assert.match(offlineFaviconCheck.contentType, /image\/svg\+xml/i, 'favicon.svg serves image/svg+xml offline');
  assert.match(offlineFaviconCheck.body, /<svg\b/i, 'favicon.svg returns valid SVG markup offline');
  await offlinePage.getByRole('heading', { name: 'Taxpayer Services', exact: true }).waitFor();
  const offlineFont = await offlinePage.evaluate(async () => {
    await document.fonts.ready;
    return getComputedStyle(document.querySelector('.tp-app') || document.body).fontFamily;
  });
  assert.match(offlineFont, /Poppins/i, 'bundled Poppins remains active with external fonts blocked');
  await offlinePage.waitForLoadState('networkidle');
  await offlinePage.goto(base + 'home');
  await offlinePage.locator('.er-dashboard').waitFor();
  await offlinePage.waitForLoadState('networkidle');
  assert.deepEqual(offlineAppErrors, []);
  await offlineContext.close();

  // 14. Journey A — Individual Regular eReturn (7 heads incl. Employment, full stage 1-6 validation, readiness & invalidation)
  const indRegContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const indRegPage = await indRegContext.newPage();
  const indRegErrors = [];
  indRegPage.on('pageerror', (error) => indRegErrors.push(error.message));

  await indRegPage.goto(base + 'home');
  await indRegPage.locator('.er-dashboard').waitFor();
  const indCorpShellBefore = await indRegPage.evaluate(() => localStorage.getItem('er_v13_shell'));
  // Corporate dashboard sidebar must NOT expose Revised Return
  const corpSidebarText = await indRegPage.locator('.er-v13-sidebar').innerText();
  assert.equal(/revised return/i.test(corpSidebarText), false, 'corporate sidebar must not expose Revised Return');

  await indRegPage.locator('[data-er-desktop-primary-1]').click();
  await completeIndividualAssessmentModal(indRegPage);
  await indRegPage.waitForURL(/corporate-ereturn-interactive-prototype-rev10\.html\?context=individual(&year=\d{4}-\d{4})?(&step=income)?#\/regular/);
  await indRegPage.locator('[data-act="r-step"][data-id="assessment"]').click();
  await indRegPage.getByRole('heading', { name: /Assessment/i }).first().waitFor();

  // Verify 7 individual heads incl. Employment & corporate fields (businessType, bankListed, CSR, SIT) hidden
  assert.equal(await indRegPage.locator('input[data-rhead="employment"]').count(), 1, 'individual assessment exposes Employment head');
  assert.equal(await indRegPage.locator('[data-rbind="assessment.businessType"]').count(), 0, 'individual context hides corporate businessType');
  assert.equal(await indRegPage.locator('[data-rbind="assessment.bankListed"]').count(), 0, 'individual context hides corporate bankListed');
  assert.equal(await indRegPage.locator('[data-rbind="assessment.csr"]').count(), 0, 'individual context hides company-only CSR question');
  assert.equal(await indRegPage.locator('[data-rbind="assessment.sit"]').count(), 0, 'individual context hides company-only SIT question');

  // Verify forward gating blocks jumping ahead when Assessment is incomplete
  await indRegPage.locator('select[data-rbind="assessment.scheme"]').selectOption('');
  await indRegPage.locator('[data-act="r-step"][data-id="return"]').click();
  await indRegPage.waitForTimeout(80);
  assert.equal(await indRegPage.locator('.r-return-banner').count(), 0, 'cannot jump to Return View with incomplete Assessment');

  // Verify Non-Resident -> Country -> Resident resets stale country & foreign values and hides Location + foreign checkbox
  await indRegPage.locator('input[data-rbind="assessment.taxable"][value="Yes"]').check();
  await indRegPage.locator('input[data-rbool="foreign"]').check();
  assert.equal(await indRegPage.locator('input[data-rbool="foreign"]').isChecked(), true, 'foreign checked while Resident');
  await indRegPage.locator('select[data-rbind="assessment.resident"]').selectOption('Non Resident');
  await indRegPage.locator('select[data-rbind="assessment.country"]').waitFor();
  assert.equal(await indRegPage.locator('select[data-rbind="assessment.location"]').count(), 0, 'Non Resident hides Location selector');
  assert.equal(await indRegPage.locator('input[data-rbool="foreign"]').count(), 0, 'Non Resident hides outside-Bangladesh checkbox');
  await indRegPage.locator('select[data-rbind="assessment.country"]').selectOption({ index: 1 });
  assert.notEqual(await indRegPage.locator('select[data-rbind="assessment.country"]').inputValue(), '', 'non-resident country selected');
  await indRegPage.locator('select[data-rbind="assessment.resident"]').selectOption('Resident');
  await indRegPage.waitForTimeout(40);
  assert.equal(await indRegPage.locator('select[data-rbind="assessment.country"]').count(), 0, 'Resident hides Country of Residence');
  assert.equal(await indRegPage.locator('input[data-rbool="foreign"]').isChecked(), false, 'switching to Non Resident cleared stale foreign flag');
  await indRegPage.locator('select[data-rbind="assessment.resident"]').selectOption('Non Resident');
  assert.equal(await indRegPage.locator('select[data-rbind="assessment.country"]').inputValue(), '', 'switching back to Resident cleared stale country');

  // Complete Assessment with Employment + Partner of a Firm + 3-state IT-10B prompts + Investment Rebate Claim; verify optional TIN validation
  await indRegPage.locator('select[data-rbind="assessment.scheme"]').selectOption('Self');
  await indRegPage.locator('select[data-rbind="assessment.period"]').selectOption('July-June');
  await indRegPage.locator('select[data-rbind="assessment.resident"]').selectOption('Resident');
  await indRegPage.locator('select[data-rbind="assessment.location"]').selectOption('Dhaka North City Corporation');
  await indRegPage.locator('input[data-rbind="assessment.tin"]').fill('12345');
  await indRegPage.locator('input[data-rbind="assessment.taxable"][value="Yes"]').check();
  await indRegPage.locator('input[data-rhead="employment"]').check();
  await indRegPage.locator('input[data-rhead="rent"]').check();
  await indRegPage.locator('input[data-rhead="agriculture"]').check();
  await indRegPage.locator('input[data-rhead="business"]').check();
  await indRegPage.locator('input[data-rhead="capitalGain"]').check();
  await indRegPage.locator('input[data-rhead="financialAssets"]').check();
  await indRegPage.locator('input[data-rhead="otherSources"]').check();
  await indRegPage.locator('input[data-rbool="foreign"]').check();
  await indRegPage.locator('input[data-rbool="firm"]').check();
  await indRegPage.locator('input[data-rbool="foreign"]').check();
  await indRegPage.locator('input[data-rbool="voluntary"]').check();
  await indRegPage.locator('input[data-it10b="it10bMotorCar"][value="Yes"]').check();
  await indRegPage.locator('input[data-it10b="it10bHouseProperty"][value="No"]').check();
  await indRegPage.locator('input[data-rbind="assessment.investmentRebateClaim"][value="Yes"]').check();
  await indRegPage.locator('input[data-rbind="assessment.donation6"][value="Yes"]').check();
  await indRegPage.locator('input[data-rbind="assessment.exempt"][value="Yes"]').check();
  await indRegPage.locator('[data-act="r-next"]').first().click();
  await indRegPage.waitForTimeout(80);
  assert.equal(await indRegPage.locator('[data-act="r-income"][data-id="employment"]').count(), 0, 'invalid 5-digit optional TIN blocks advancing from Assessment');
  await indRegPage.locator('input[data-rbind="assessment.tin"]').fill('123456789012');
  await indRegPage.locator('[data-act="r-next"]').first().click();
  await indRegPage.waitForTimeout(100);

  // Foreign-income details persist without treating foreign tax paid as TDS.
  await indRegPage.locator('[data-act="r-income"][data-id="foreign"]').click();
  await indRegPage.locator('[data-act="r-add-entry"][data-id="foreign"]').first().click();
  await indRegPage.locator('select[data-rbind="entries.foreign.0.country"]').selectOption('Canada');
  await indRegPage.locator('input[data-rbind="entries.foreign.0.source"]').fill('Consulting');
  await indRegPage.locator('input[data-rbind="entries.foreign.0.foreignEmployer"]').fill('Example Company');
  await indRegPage.locator('input[data-rbind="entries.foreign.0.foreignTaxPaid"]').fill('-1');
  await indRegPage.locator('[data-act="r-next"]').first().click();
  assert.equal(await indRegPage.locator('.r-rebate-list').count(), 0, 'negative foreign tax blocks advancing');
  await indRegPage.locator('input[data-rbind="entries.foreign.0.foreignTaxPaid"]').fill('45');
  assert.equal(await indRegPage.locator('.r-totals > div').filter({ hasText: 'Source-tax credit included' }).locator('strong').innerText(), '0', 'foreign tax paid is not treated as a local TDS credit');
  await indRegPage.reload();
  await indRegPage.locator('[data-act="r-income"][data-id="foreign"]').click();
  assert.equal(await indRegPage.locator('input[data-rbind="entries.foreign.0.foreignEmployer"]').inputValue(), 'Example Company', 'foreign employer survives reload');
  assert.equal(await indRegPage.locator('input[data-rbind="entries.foreign.0.foreignTaxPaid"]').inputValue(), '45', 'foreign tax paid survives reload');
  await indRegPage.evaluate(() => {
    const key = 'corporate-ereturn-regular-v2';
    const envelope = JSON.parse(localStorage.getItem(key));
    const contextKey = Object.keys(envelope.contexts).find((item) => item.startsWith('individual|'));
    envelope.contexts[contextKey].entries.foreign.push({
      id: 'legacy-foreign-check', country: 'Previously entered region', employer: 'Earlier Employer', grossForeignIncome: 0,
    });
    localStorage.setItem(key, JSON.stringify(envelope));
  });
  await indRegPage.reload();
  await indRegPage.locator('[data-act="r-income"][data-id="foreign"]').click();
  await indRegPage.locator('[data-act="r-workspace-entry"][data-id="foreign|1"]').click();
  assert.equal(await indRegPage.locator('select[data-rbind="entries.foreign.1.country"]').inputValue(), 'Previously entered region', 'older free-text country remains selectable');
  assert.equal(await indRegPage.locator('input[data-rbind="entries.foreign.1.foreignEmployer"]').inputValue(), 'Earlier Employer', 'older employer key remains visible');
  await indRegPage.locator('input[data-rbind="entries.foreign.1.foreignEmployer"]').fill('');
  await indRegPage.reload();
  await indRegPage.locator('[data-act="r-income"][data-id="foreign"]').click();
  await indRegPage.locator('[data-act="r-workspace-entry"][data-id="foreign|1"]').click();
  assert.equal(await indRegPage.locator('input[data-rbind="entries.foreign.1.foreignEmployer"]').inputValue(), '', 'clearing a migrated employer stays cleared after reload');

  // Add Employment entry, Add More allowance, Non-Cash Vehicle facility
  await indRegPage.locator('[data-act="r-income"][data-id="employment"]').click();
  await indRegPage.locator('[data-act="r-add-entry"][data-id="employment"]').first().click();
  await indRegPage.waitForTimeout(80);
  await indRegPage.locator('[data-act="r-emp-add-allowance"]').first().click();
  await indRegPage.locator('input[data-rbind="entries.employment.0.nonCashVehicle"]').check();
  await indRegPage.locator('input[data-rbind="entries.employment.0.vehicleMonths"]').fill('14');
  await indRegPage.locator('[data-act="r-next"]').first().click();
  await indRegPage.waitForTimeout(80);
  assert.equal(await indRegPage.locator('.r-rebate-list').count(), 0, 'invalid vehicleMonths > 12 blocks advancing from Income');

  // Direct jump to Return View also blocked while Income is invalid
  await indRegPage.locator('[data-act="r-step"][data-id="return"]').click();
  await indRegPage.waitForTimeout(80);
  assert.equal(await indRegPage.locator('.r-return-banner').count(), 0, 'direct jump to Return View blocked while Income invalid');

  // Fix vehicleMonths to 6, then verify Rent Other Property description vs area & soleOwner reset + validation (ER5 F033-F041)
  await indRegPage.locator('input[data-rbind="entries.employment.0.vehicleMonths"]').fill('6');
  await indRegPage.locator('[data-act="r-income"][data-id="rent"]').click();
  await indRegPage.locator('[data-act="r-add-entry"][data-id="rent"]').first().click();
  await indRegPage.waitForTimeout(80);
  await indRegPage.locator('select[data-rbind="entries.rent.0.propertyType"]').selectOption('Other Property');
  await indRegPage.waitForTimeout(60);
  assert.equal(await indRegPage.locator('input[data-rbind="entries.rent.0.personalArea"]').count(), 0, 'Other Property hides personalArea');
  await indRegPage.locator('select[data-rbind="entries.rent.0.propertyCategory"]').selectOption('Machineries');
  await indRegPage.waitForTimeout(60);
  assert.equal(await indRegPage.locator('input[data-rbind="entries.rent.0.propertyDescription"]').count(), 1, 'Machineries reveals Property description');
  assert.equal(await indRegPage.locator('input[data-rbind="entries.rent.0.totalArea"]').count(), 0, 'Machineries hides totalArea');
  await indRegPage.locator('input[data-rbind="entries.rent.0.soleOwner"][value="No"]').check();
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('input[data-rbind="entries.rent.0.ownershipShare"]').fill('120');
  await indRegPage.locator('[data-act="r-next"]').first().click();
  await indRegPage.waitForTimeout(80);
  assert.equal(await indRegPage.locator('.r-rebate-list').count(), 0, 'Rent ownershipShare > 100 blocks advancing from Income');
  await indRegPage.locator('input[data-rbind="entries.rent.0.soleOwner"][value="Yes"]').check();
  await indRegPage.waitForTimeout(60);
  assert.equal(await indRegPage.locator('input[data-rbind="entries.rent.0.ownershipShare"]').count(), 0, 'soleOwner = Yes hides and resets ownershipShare');
  // Provide an explicit 0 nil rent amount so R13-02 treats this row as intentionally completed rather than blank
  await indRegPage.locator('input[data-rbind="entries.rent.0.netTotalRent"]').fill('0');

  // Verify Mixed-Use House Property simultaneous Residential + Commercial calculation and 0..12 rental period gating (Rev 21)
  await indRegPage.locator('.r-income-card-actions [data-act="r-add-entry"][data-id="rent"]').click();
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('input[data-rbind="entries.rent.1.personalArea"]').fill('50');
  await indRegPage.locator('input[data-rbind="entries.rent.1.residentialAreaRentedOut"]').fill('100');
  await indRegPage.locator('input[data-rbind="entries.rent.1.residentialRentalMonths"]').fill('13');
  await indRegPage.locator('[data-act="r-next"]').first().click();
  await indRegPage.waitForTimeout(80);
  assert.equal(await indRegPage.locator('.r-rebate-list').count(), 0, 'Rent residentialRentalMonths > 12 blocks advancing from Income');
  await indRegPage.locator('input[data-rbind="entries.rent.1.residentialRentalMonths"]').fill('10');
  await indRegPage.locator('input[data-rbind="entries.rent.1.residentialRentReceived"]').fill('1000');
  await indRegPage.locator('input[data-rbind="entries.rent.1.residentialChargePaidByTenant"]').fill('100');
  await indRegPage.locator('input[data-rbind="entries.rent.1.commercialAreaRentedOut"]').fill('200');
  await indRegPage.locator('input[data-rbind="entries.rent.1.commercialRentalMonths"]').fill('10');
  await indRegPage.locator('input[data-rbind="entries.rent.1.commercialRentReceived"]').fill('2000');
  await indRegPage.locator('input[data-rbind="entries.rent.1.commercialChargePaidByTenant"]').fill('200');
  assert.equal(await indRegPage.locator('#r-entries-rent-1-residentialTotalRent').inputValue(), '1100', 'House Property residential total rent = 1000 + 100 = 1100');
  assert.equal(await indRegPage.locator('#r-entries-rent-1-commercialTotalRent').inputValue(), '2200', 'House Property commercial total rent = 2000 + 200 = 2200');
  assert.equal(await indRegPage.locator('#r-entries-rent-1-totalArea').inputValue(), '350', 'House Property total area = 50 + 100 + 200 = 350');
  assert.equal(await indRegPage.locator('#r-entries-rent-1-netTotalRent').inputValue(), '3300', 'House Property net total rent = 1100 + 2200 = 3300');
  await indRegPage.locator('input[data-rbind="entries.rent.1.residentialAnnualRent"]').fill('1200');
  await indRegPage.locator('input[data-rbind="entries.rent.1.residentialVacancyAllowance"]').fill('200');
  await indRegPage.locator('input[data-rbind="entries.rent.1.commercialAnnualRent"]').fill('1500');
  await indRegPage.locator('input[data-rbind="entries.rent.1.commercialVacancyAllowance"]').fill('100');
  assert.equal(await indRegPage.locator('#r-entries-rent-1-residentialTotalRent').inputValue(), '1100', 'higher annual rent plus charge less vacancy is used');
  assert.equal(await indRegPage.locator('#r-entries-rent-1-commercialTotalRent').inputValue(), '2100', 'higher received rent plus charge less vacancy is used');
  assert.equal(await indRegPage.locator('#r-entries-rent-1-netTotalRent').inputValue(), '3200', 'combined rent updates after both vacancy amounts');
  // Older individual drafts must retain their saved aggregate and must not
  // silently assign a property to residential when no use was chosen.
  await indRegPage.evaluate(() => {
    const key = 'corporate-ereturn-regular-v2';
    const envelope = JSON.parse(localStorage.getItem(key));
    const contextKey = Object.keys(envelope.contexts).find((item) => item.startsWith('individual|'));
    envelope.contexts[contextKey].entries.rent.push(
      { id: 'legacy-assigned', propertyType: 'House Property', useType: 'Residential', annualRent: '700', rentReceived: '600', netTotalRent: '550' },
      { id: 'legacy-unassigned', propertyType: 'House Property', useType: '', areaRentedOut: '25', netTotalRent: '30' },
    );
    localStorage.setItem(key, JSON.stringify(envelope));
  });
  await indRegPage.reload();
  await indRegPage.locator('[data-act="r-income"][data-id="rent"]').click();
  await indRegPage.locator('.r-form-group-button').filter({ hasText: 'House Property' }).click();
  await indRegPage.locator('[data-act="r-workspace-entry"][data-id="rent|2"]').click();
  assert.equal(await indRegPage.locator('input[data-rbind="entries.rent.2.residentialAnnualRent"]').inputValue(), '700', 'legacy rent stays assigned to its recorded use');
  assert.equal(await indRegPage.locator('#r-entries-rent-2-netTotalRent').inputValue(), '550', 'legacy aggregate is not silently recalculated');
  await indRegPage.locator('[data-act="r-workspace-entry"][data-id="rent|3"]').click();
  assert.equal(await indRegPage.locator('input[data-rbind="entries.rent.3.areaRentedOut"]').inputValue(), '25', 'unassigned legacy values remain visible');
  await indRegPage.locator('select[data-rbind="entries.rent.3.useType"]').selectOption('Commercial');
  assert.equal(await indRegPage.locator('input[data-rbind="entries.rent.3.commercialAreaRentedOut"]').inputValue(), '25', 'user assigns legacy values to commercial use');
  assert.equal(await indRegPage.locator('#r-entries-rent-3-netTotalRent').inputValue(), '30', 'unassigned legacy aggregate is retained');

  assert.equal(await indRegPage.locator('#r-sit-section').count(), 0, 'SIT section stays hidden while assessment.sit is No');

  // Verify Agriculture conditional fields & observed staging calculations (ER5 F042-F051)
  await indRegPage.locator('[data-act="r-income"][data-id="agriculture"]').click();
  await indRegPage.locator('[data-act="r-add-entry"][data-id="agriculture"]').first().click();
  await indRegPage.waitForTimeout(80);
  assert.equal(await indRegPage.locator('input[data-rbind="entries.agriculture.0.otherAllowableDeduction"]').getAttribute('readonly'), '', 'Cultivation otherAllowableDeduction is readonly when maintainBooks != Yes');
  await indRegPage.locator('input[data-rbind="entries.agriculture.0.salesProceed"]').fill('1000');
  await indRegPage.locator('input[data-rbind="entries.agriculture.0.costOfProduction"]').fill('400');
  assert.equal(await indRegPage.locator('#r-entries-agriculture-0-netIncome').inputValue(), '600', 'Cultivation books No computes net 600');
  await indRegPage.locator('input[data-rbind="entries.agriculture.0.maintainBooks"][value="Yes"]').check();
  await indRegPage.waitForTimeout(60);
  assert.equal(await indRegPage.locator('input[data-rbind="entries.agriculture.0.otherAllowableDeduction"]').getAttribute('readonly'), null, 'maintainBooks = Yes unlocks otherAllowableDeduction');
  await indRegPage.locator('input[data-rbind="entries.agriculture.0.otherAllowableDeduction"]').fill('100');
  assert.equal(await indRegPage.locator('#r-entries-agriculture-0-netIncome').inputValue(), '500', 'Cultivation books Yes deducts 100 -> net 500');

  // Tea/Rubber 60% / 40% split (1000 - 400 = 600 -> 360 agri / 240 biz)
  await indRegPage.locator('.r-income-card-actions [data-act="r-add-entry"][data-id="agriculture"]').click();
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('select[data-rbind="entries.agriculture.1.type"]').selectOption('Production of Tea or Rubber');
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('input[data-rbind="entries.agriculture.1.salesProceed"]').fill('1000');
  await indRegPage.locator('input[data-rbind="entries.agriculture.1.costOfProduction"]').fill('400');
  assert.equal(await indRegPage.locator('#r-entries-agriculture-1-netIncome').inputValue(), '600', 'Tea/Rubber net = 600');
  assert.equal(await indRegPage.locator('#r-entries-agriculture-1-agriculturalIncome').inputValue(), '360', 'Tea/Rubber 60% agricultural income = 360');
  assert.equal(await indRegPage.locator('#r-entries-agriculture-1-businessIncome').inputValue(), '240', 'Tea/Rubber 40% business income = 240');

  // Special Agricultural Income: Sale of Capital Asset (1000 / 600 / 400 -> 200 agri / 400 cap gain; disposal < WDV -> negative loss)
  await indRegPage.locator('.r-income-card-actions [data-act="r-add-entry"][data-id="agriculture"]').click();
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('select[data-rbind="entries.agriculture.2.type"]').selectOption('Special Agricultural Income');
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('select[data-rbind="entries.agriculture.2.specialType"]').selectOption('Sale of Capital Asset');
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('input[data-rbind="entries.agriculture.2.salesProceed"]').fill('300');
  await indRegPage.locator('input[data-rbind="entries.agriculture.2.costOfAcquisition"]').fill('600');
  await indRegPage.locator('input[data-rbind="entries.agriculture.2.writtenDownValue"]').fill('700');
  assert.equal(await indRegPage.locator('#r-entries-agriculture-2-agriculturalIncome').inputValue(), '-400', 'Special Sale disposal below WDV preserves -400 agricultural loss');
  await indRegPage.locator('input[data-rbind="entries.agriculture.2.salesProceed"]').fill('1000');
  await indRegPage.locator('input[data-rbind="entries.agriculture.2.costOfAcquisition"]').fill('600');
  await indRegPage.locator('input[data-rbind="entries.agriculture.2.writtenDownValue"]').fill('400');
  assert.equal(await indRegPage.locator('#r-entries-agriculture-2-agriculturalIncome').inputValue(), '200', 'Special Sale agricultural income = 200');
  assert.equal(await indRegPage.locator('#r-entries-agriculture-2-capitalGain').inputValue(), '400', 'Special Sale capital gain = 400');

  // Special Agricultural Income: U/S 41(6) rounding (TDS 101 -> 50% = 51, Total Payable = 152, NOT a source-tax credit)
  await indRegPage.locator('.r-income-card-actions [data-act="r-add-entry"][data-id="agriculture"]').click();
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('select[data-rbind="entries.agriculture.3.type"]').selectOption('Special Agricultural Income');
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('select[data-rbind="entries.agriculture.3.specialType"]').selectOption('Failure of deduction, collection or Payment of Source Tax [U/S 41(6)]');
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('input[data-rbind="entries.agriculture.3.expenseHead"]').fill('AUDIT SECTION 41 TEST');
  await indRegPage.locator('input[data-rbind="entries.agriculture.3.expenseAmount"]').fill('1000');
  await indRegPage.locator('input[data-rbind="entries.agriculture.3.tdsApplicableAmount"]').fill('101');
  assert.equal(await indRegPage.locator('#r-entries-agriculture-3-halfTds').inputValue(), '51', 'U/S 41(6) 50% of 101 rounds to 51');
  assert.equal(await indRegPage.locator('#r-entries-agriculture-3-totalPayable').inputValue(), '152', 'U/S 41(6) total payable = 152');
  assert.equal(await indRegPage.locator('.r-totals > div').filter({ hasText: 'Source-tax credit included' }).locator('strong').innerText(), '0', 'U/S 41(6) failure liability is never counted as a source-tax credit');

  // Verify Business live Gross Profit & Net Profit calculations (Audit v119)
  await indRegPage.locator('[data-act="r-income"][data-id="business"]').click();
  await indRegPage.locator('[data-act="r-add-entry"][data-id="business"]').first().click();
  await indRegPage.waitForTimeout(80);
  const bizTdsOptions = await indRegPage
    .locator('select[data-rbind="entries.business.0.tdsCategory"] option')
    .evaluateAll((opts) => opts.map((o) => o.textContent?.trim()));
  for (const expectedTds of [
    'C & F Agency (TDS U/S 122)',
    'Export (TDS U/S 123)',
    'Foreign Income Agent Services (TDS U/S 124)',
    'Real State or Land Development Business (TDS U/S 126)',
    'Shipping Business (TDS U/S 132)',
    'Any other Business / Service / Profession (with TDS)',
    'Commercial Motor Vehicle U/S 130',
    'Inland Shipping U/S 139',
  ]) {
    assert.ok(bizTdsOptions.includes(expectedTds), `Business TDS select includes "${expectedTds}"`);
  }
  await indRegPage.locator('input[data-rbind="entries.business.0.turnover"]').fill('1000');
  await indRegPage.locator('input[data-rbind="entries.business.0.costOfGoodsSold"]').fill('400');
  assert.equal(await indRegPage.locator('#r-entries-business-0-grossProfit').inputValue(), '600', 'Business gross profit = 1000 - 400 = 600');
  assert.equal(await indRegPage.locator('#r-entries-business-0-netIncome').inputValue(), '600', 'Business net profit before expenses = 600');
  await indRegPage.locator('input[data-rbind="entries.business.0.depreciation"]').fill('150');
  await indRegPage.locator('input[data-rbind="entries.business.0.amortization"]').fill('50');
  assert.equal(await indRegPage.locator('#r-entries-business-0-netIncome').inputValue(), '400', 'Business net profit after dep 150 + amort 50 = 400');
  await indRegPage.locator('input[data-rbind="entries.business.0.tds"]').fill('75');
  assert.equal(await indRegPage.locator('#r-entries-business-0-netIncome').inputValue(), '400', 'Business TDS 75 preserves net profit 400');

  // Verify Business category-specific sub-fields (Agro sub-type & Reduced Tax Rate taxableIncome)
  await indRegPage.locator('.r-income-card-actions [data-act="r-add-entry"][data-id="business"]').click();
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('select[data-rbind="entries.business.1.businessCategory"]').selectOption('Certain Sources of Agro-Business Income');
  await indRegPage.waitForTimeout(60);
  assert.equal(await indRegPage.locator('select[data-rbind="entries.business.1.agroSubType"]').count(), 1, 'Agro-Business category reveals agroSubType select');
  await indRegPage.locator('select[data-rbind="entries.business.1.businessCategory"]').selectOption('Income Subject to Reduced Tax Rate');
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('input[data-rbind="entries.business.1.turnover"]').fill('1000');
  await indRegPage.locator('input[data-rbind="entries.business.1.costOfGoodsSold"]').fill('400');
  await indRegPage.locator('input[data-rbind="entries.business.1.exemptIncome"]').fill('100');
  assert.equal(await indRegPage.locator('#r-entries-business-1-taxableIncome').inputValue(), '500', 'Reduced-rate Business taxableIncome = 600 - 100 = 500');
  assert.equal(await indRegPage.evaluate(() => rComputeIndividualTax(regularState).hasMissingSroTax), true, 'reduced-rate income without applicable SRO tax is not ready for settlement');
  await indRegPage.locator('input[data-rbind="entries.business.1.applicableTax"]').fill('50');

  // Verify Financial Assets Bank/FI net & Reduced-Rate net/taxable calculations (Audit v119)
  await indRegPage.locator('[data-act="r-income"][data-id="financialAssets"]').click();
  await indRegPage.locator('[data-act="r-add-entry"][data-id="financialAssets"]').first().click();
  await indRegPage.waitForTimeout(80);
  await indRegPage.locator('select[data-rbind="entries.financialAssets.0.type"]').selectOption('Interest/Profit (Bank/FI)');
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('input[data-rbind="entries.financialAssets.0.grossInterest"]').fill('1000');
  await indRegPage.locator('input[data-rbind="entries.financialAssets.0.relatedFeesCharges"]').fill('150');
  assert.equal(await indRegPage.locator('.r-entry .r-inline-total strong').first().innerText(), '850', 'Bank/FI gross 1000 - fees 150 = 850');
  await indRegPage.locator('.r-income-card-actions [data-act="r-add-entry"][data-id="financialAssets"]').click();
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('select[data-rbind="entries.financialAssets.1.type"]').selectOption('Income Subject to Reduced Tax Rate');
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('input[data-rbind="entries.financialAssets.1.grossAmountReceived"]').fill('1000');
  await indRegPage.locator('input[data-rbind="entries.financialAssets.1.relatedExpenses"]').fill('150');
  await indRegPage.locator('input[data-rbind="entries.financialAssets.1.exemptIncome"]').fill('100');
  assert.equal(await indRegPage.locator('#r-entries-financialAssets-1-netIncome').inputValue(), '850', 'Reduced-rate Financial Asset net = 850');
  assert.equal(await indRegPage.locator('#r-entries-financialAssets-1-taxableIncome').inputValue(), '750', 'Reduced-rate Financial Asset taxable = 750');
  await indRegPage.locator('input[data-rbind="entries.financialAssets.1.applicableTax"]').fill('75');
  assert.equal(await indRegPage.evaluate(() => rComputeIndividualTax(regularState).hasMissingSroTax), false, 'all active reduced-rate entries have explicit fixture tax');

  // Verify Other Sources Royalty live net calculation & Joint Venture/Profit Share (Audit v119)
  await indRegPage.locator('[data-act="r-income"][data-id="otherSources"]').click();
  await indRegPage.locator('[data-act="r-add-entry"][data-id="otherSources"]').first().click();
  await indRegPage.waitForTimeout(80);
  await indRegPage.locator('input[data-rbind="entries.otherSources.0.grossAmountReceived"]').fill('1000');
  await indRegPage.locator('input[data-rbind="entries.otherSources.0.relatedExpenses"]').fill('150');
  assert.equal(await indRegPage.locator('input[data-rbind="entries.otherSources.0.netIncome"]').inputValue(), '850', 'Royalty gross 1000 - expense 150 auto-computes net 850');
  await indRegPage.locator('.r-income-card-actions [data-act="r-add-entry"][data-id="otherSources"]').click();
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('select[data-rbind="entries.otherSources.1.type"]').selectOption('Joint Venture/Profit Share');
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('input[data-rbind="entries.otherSources.1.shareOfProfit"]').fill('420');
  assert.equal(await indRegPage.locator('.r-entry .r-inline-total strong').first().innerText(), '420', 'Joint Venture shareOfProfit updates entry total to 420');

  // Verify Tax-Exempt Income 11 branches (Universal Pension live net & 6th Schedule Paragraph 15 firm fields)
  await indRegPage.locator('[data-act="r-income"][data-id="exempt"]').click();
  await indRegPage.locator('[data-act="r-add-entry"][data-id="exempt"]').first().click();
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('select[data-rbind="entries.exempt.0.type"]').selectOption('Universal Pension Scheme');
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('input[data-rbind="entries.exempt.0.grossInterest"]').fill('1000');
  await indRegPage.locator('input[data-rbind="entries.exempt.0.relatedExpenses"]').fill('150');
  assert.equal(await indRegPage.locator('#r-entries-exempt-0-amount').inputValue(), '850', 'Universal Pension Scheme computes net 1000 - 150 = 850');
  await indRegPage.locator('.r-income-card-actions [data-act="r-add-entry"][data-id="exempt"]').click();
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('select[data-rbind="entries.exempt.1.type"]').selectOption('Other Exemption under 6th Schedule Part 1');
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('select[data-rbind="entries.exempt.1.paragraph"]').selectOption('Paragraph 15');
  await indRegPage.waitForTimeout(60);
  assert.equal(await indRegPage.locator('input[data-rbind="entries.exempt.1.firmName"]').count(), 1, '6th Schedule Paragraph 15 reveals Firm name field');
  assert.equal(await indRegPage.locator('input[data-rbind="entries.exempt.1.firmTin"]').count(), 1, '6th Schedule Paragraph 15 reveals Firm TIN field');
  // Provide explicit 0 on the test-only exempt row so R13-02 recognizes it as a complete nil declaration
  await indRegPage.locator('input[data-rbind="entries.exempt.1.grossIncome"]').fill('0');

  // Reuse the foreign entry above to check the later source-backed fields.
  await indRegPage.locator('[data-act="r-income"][data-id="foreign"]').click();
  await indRegPage.locator('[data-act="r-workspace-entry"][data-id="foreign|0"]').click();
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('select[data-rbind="entries.foreign.0.country"]').selectOption('United Kingdom');
  await indRegPage.locator('input[data-rbind="entries.foreign.0.grossForeignIncome"]').fill('5000');
  await indRegPage.locator('input[data-rbind="entries.foreign.0.foreignTaxPaid"]').fill('500');
  assert.equal(await indRegPage.locator('#r-entries-foreign-0-foreignIncome').inputValue(), '5000', 'Foreign Income readonly field mirrors grossForeignIncome = 5000');
  await indRegPage.locator('input[data-rbind="entries.foreign.0.foreignTaxPaid"]').fill('800');
  assert.equal(await indRegPage.locator('#r-entries-foreign-0-foreignIncome').inputValue(), '5000', 'Foreign Income readonly field remains 5000 when foreignTaxPaid changes to 800');
  assert.equal(await indRegPage.locator('[data-r-exempt-total]').innerText(), '1,050', 'Tax-exempt income subtotal displays 1,050 separately (850 general exempt + 100 reduced-rate business + 100 reduced-rate financial)');
  assert.notEqual(
    await indRegPage.locator('[data-r-taxable-total]').innerText(),
    await indRegPage.locator('[data-r-declared-total]').innerText(),
    'Taxable income subtotal is distinguished from total declared income when tax-exempt income is present',
  );
  await indRegPage.locator('[data-act="r-income"][data-id="voluntary"]').click();
  await indRegPage.locator('[data-act="r-add-entry"][data-id="voluntary"]').first().click();
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('select[data-rbind="entries.voluntary.0.sourceHead"]').selectOption('Business or Profession');
  await indRegPage.locator('input[data-rbind="entries.voluntary.0.amountDisclosed"]').fill('10000');
  await indRegPage.locator('[data-act="r-next"]').first().click();
  await indRegPage.waitForTimeout(80);
  assert.equal(await indRegPage.locator('.r-rebate-list').count(), 0, 'Voluntary Disclosure without lawfulDeclaration blocks advancing from Income');
  await indRegPage.locator('input[data-rbind="entries.voluntary.0.lawfulDeclaration"]').check();
  await indRegPage.waitForTimeout(60);

  // Verify destructive Assessment change confirmation guard preserves populated head on Cancel (SIT remains absent in Individual)
  await indRegPage.locator('[data-act="r-step"][data-id="assessment"]').click();
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('input[data-rhead="business"]').click();
  await indRegPage.locator('#r-confirm-modal-backdrop [role="dialog"][aria-modal="true"]').waitFor();
  await indRegPage.locator('[data-act="r-confirm-cancel"]').first().click();
  await indRegPage.waitForTimeout(60);
  assert.equal(await indRegPage.locator('input[data-rhead="business"]').isChecked(), true, 'cancelling destructive uncheck keeps populated Business head checked');
  await indRegPage.locator('[data-act="r-step"][data-id="income"]').click();
  await indRegPage.waitForTimeout(60);
  assert.match(await indRegPage.locator('[data-act="r-income"][data-id="business"]').innerText(), /2/, 'cancelling destructive uncheck preserves both Business declarations');
  assert.equal(await indRegPage.locator('#r-sit-section').count(), 0, 'individual Income stage never renders corporate SIT card');

  // Populate the checked Capital Gain head with an explicit 0 declaration so P1 readiness validation passes
  await indRegPage.locator('[data-act="r-income"][data-id="capitalGain"]').click();
  await addCapitalGainEntry(indRegPage, 'Transfer of property (Land Only)');
  await indRegPage.waitForTimeout(80);
  await indRegPage.locator('input[data-rbind="entries.capitalGain.0.saleProceeds"]').fill('0');

  // Verify Partner of a Firm share > 100% blocks advancing until corrected
  await indRegPage.locator('[data-act="r-income"][data-id="firm"]').click();
  await indRegPage.locator('[data-act="r-add-entry"][data-id="firm"]').first().click();
  await indRegPage.waitForTimeout(80);
  await indRegPage.locator('input[data-rbind="entries.firm.0.sharePercent"]').fill('150');
  await indRegPage.locator('[data-act="r-next"]').first().click();
  await indRegPage.waitForTimeout(80);
  assert.equal(await indRegPage.locator('.r-rebate-list').count(), 0, 'Firm sharePercent > 100 blocks advancing from Income');
  await indRegPage.locator('input[data-rbind="entries.firm.0.sharePercent"]').fill('50');
  await indRegPage.locator('input[data-rbind="entries.firm.0.shareOfIncome"]').fill('90000');
  await indRegPage.locator('[data-act="r-next"]').first().click();
  await indRegPage.waitForTimeout(80);
  assert.equal(await indRegPage.locator('.r-rebate-list').count(), 1, 'valid Income allows advancing to Rebate');

  // Stage 3 (Rebate & Donation): enable first rebate category, verify negative investment blocks advancing, then enter valid 50,000 + test Sixth Schedule Part 2 Donation (As-Sunnah lock/clear + live total)
  const firstRebateCheck = indRegPage.locator('input[data-rrebate]').first();
  const firstRebateName = await firstRebateCheck.getAttribute('data-rrebate');
  await firstRebateCheck.check();
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('[data-act="r-add-rebate"]').first().click();
  await indRegPage.waitForTimeout(60);
  const firstRebateNumInput = indRegPage.locator('.r-rebate-entry input[type="number"]').first();
  await firstRebateNumInput.fill('-500');
  await indRegPage.locator('[data-act="r-next"]').first().click();
  await indRegPage.waitForTimeout(80);
  assert.equal(await indRegPage.locator('input[data-rbind="expenditure.essentials.0.amount"]').count(), 0, 'negative rebate amount blocks advancing to Expenditure');
  await firstRebateNumInput.fill('50000');

  // Donation Sixth Schedule Part 2: As-Sunnah auto-populate & lock -> switch away clears & unlocks -> live sum
  await indRegPage.locator('[data-act="r-add-donation"]').click();
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('select[data-rbind="donations.0.category"]').selectOption('As-Sunnah Foundation');
  await indRegPage.waitForTimeout(60);
  assert.equal(await indRegPage.locator('input[data-rbind="donations.0.institute"]').inputValue(), 'As-Sunnah Foundation', 'As-Sunnah Foundation auto-populates institute');
  assert.equal(await indRegPage.locator('input[data-rbind="donations.0.institute"]').getAttribute('readonly'), '', 'As-Sunnah Foundation locks institute input readonly');
  await indRegPage.locator('select[data-rbind="donations.0.category"]').selectOption('Girls’ school/college');
  await indRegPage.waitForTimeout(60);
  assert.equal(await indRegPage.locator('input[data-rbind="donations.0.institute"]').inputValue(), '', 'switching away from As-Sunnah Foundation clears auto-populated institute');
  assert.equal(await indRegPage.locator('input[data-rbind="donations.0.institute"]').getAttribute('readonly'), null, 'switching away unlocks institute input');
  await indRegPage.locator('input[data-rbind="donations.0.institute"]').fill('Demo Girls College');
  await indRegPage.locator('input[data-rbind="donations.0.amount"]').fill('100');
  await indRegPage.locator('[data-act="r-add-donation"]').click();
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('select[data-rbind="donations.1.category"]').selectOption('As-Sunnah Foundation');
  await indRegPage.waitForTimeout(60);
  await indRegPage.locator('input[data-rbind="donations.1.amount"]').fill('200');
  assert.equal(await indRegPage.locator('[data-r-donation-total]').innerText(), '300', 'live donation total equals 100 + 200 = 300');

  // Donation account-number validation (Audit v119: 6-digit rejected, 13-digit accepted)
  await indRegPage.locator('input[data-rbind="donations.0.assesseeAccount"]').fill('123456');
  await indRegPage.locator('[data-act="r-next"]').first().click();
  await indRegPage.waitForTimeout(80);
  assert.equal(await indRegPage.locator('input[data-rbind="expenditure.essentials.0.amount"]').count(), 0, '6-digit donation account number blocks advancing to Expenditure');
  await indRegPage.locator('input[data-rbind="donations.0.assesseeAccount"]').fill('1234567890123');
  await indRegPage.locator('[data-act="r-next"]').first().click();
  await indRegPage.waitForTimeout(80);
  await indRegPage.locator('input[data-rbind="expenditure.essentials.0.amount"]').waitFor();

  // Stage 4 (Expenditure): verify negative expense blocks advancing, then enter valid 120,000
  await indRegPage.locator('input[data-rbind="expenditure.essentials.0.amount"]').fill('-200');
  await indRegPage.locator('[data-act="r-next"]').first().click();
  await indRegPage.waitForTimeout(80);
  assert.equal(await indRegPage.locator('input[data-rbind="previousNetWealth"]').count(), 0, 'negative expenditure blocks advancing to Assets & liabilities');
  await indRegPage.locator('input[data-rbind="expenditure.essentials.0.amount"]').fill('120000');
  await indRegPage.locator('[data-act="r-next"]').first().click();
  await indRegPage.waitForTimeout(80);
  await indRegPage.locator('input[data-rbind="previousNetWealth"]').waitFor();

  // Stage 5 (Asset & liabilities): open Cash section, add record, verify negative amount blocks advancing, then fix + set previous net wealth
  const cashDetails = indRegPage.locator('details.r-rebate', { hasText: 'Cash' }).first();
  await cashDetails.locator('summary').click();
  await cashDetails.locator('[data-act="r-add-asset"][data-id="cash"]').click();
  await indRegPage.waitForTimeout(60);
  const cashOpenDetails = indRegPage.locator('details.r-rebate', { hasText: 'Cash' }).first();
  await cashOpenDetails.locator('summary').click();
  await indRegPage.locator('input[data-rbind="assets.cash.0.cashInHand"]').fill('-1000');
  await indRegPage.locator('[data-act="r-next"]').first().click();
  await indRegPage.waitForTimeout(80);
  assert.equal(await indRegPage.locator('input[data-rbind="payment.taxRegular"]').count(), 0, 'negative asset value blocks advancing to Payment');
  await indRegPage.locator('input[data-rbind="assets.cash.0.cashInHand"]').fill('250000');
  await indRegPage.locator('input[data-rbind="previousNetWealth"]').fill('900000');
  await indRegPage.locator('[data-act="r-next"]').first().click();
  await indRegPage.waitForTimeout(80);
  await indRegPage.locator('input[data-rbind="payment.taxRegular"]').waitFor();

  // Stage 6 (Payment): verify U/S 41(6) liability = 152 & SRO tax rollup = 125, negative payment blocks advancing, fix to 12,000, and advance to Stage 7
  assert.equal(await indRegPage.locator('#r-agri-u41-liability').inputValue(), '152', 'Payment displays U/S 41(6) failure-of-deduction draft reference (152)');
  assert.equal(await indRegPage.evaluate(() => rPaymentTotals().effTaxSro), 125, 'Payment rolls up reduced-rate SRO tax (50 + 75 = 125)');
  await indRegPage.locator('input[data-rbind="payment.taxRegular"]').fill('-500');
  await indRegPage.locator('[data-act="r-next"]').first().click();
  await indRegPage.waitForTimeout(80);
  assert.equal(await indRegPage.locator('.ledger-table').count(), 0, 'negative payment blocks advancing to Ledger');
  await indRegPage.locator('input[data-rbind="payment.taxRegular"]').fill('12000');
  await indRegPage.locator('[data-act="r-next"]').first().click();
  await indRegPage.waitForTimeout(80);
  await indRegPage.locator('.ledger-table').waitFor();
  await indRegPage.locator('[data-act="r-next"]').first().click();
  await indRegPage.waitForTimeout(100);

  // Stage 8 (Return View): readiness panel shows 6 / 6 passed, reflects all stages (3-state IT-10B, TIN, Rebate, Expenditure, Assets), and allows Confirm local review
  await indRegPage.locator('.r-readiness-card').waitFor();
  assert.match(await indRegPage.locator('.r-readiness-card').innerText(), /6\s*\/\s*6\s*passed/i, 'all 6 stages pass in readiness panel');
  const returnGridText = await indRegPage.locator('.r-return-grid').innerText();
  assert.match(returnGridText, /Own motor car\s+Yes/i, 'Return View reflects Yes IT-10B prompt');
  assert.match(returnGridText, /Have any house property\s+No/i, 'Return View reflects explicit No IT-10B prompt');
  assert.match(returnGridText, /Gross wealth over 50,00,000\s+Not answered/i, 'Return View reflects unanswered IT-10B prompt');
  assert.match(returnGridText, /Taxpayer TIN[\s\S]*123456789012/, 'Return View reflects entered individual TIN');
  assert.ok(firstRebateName && returnGridText.includes(firstRebateName), 'Return View reflects selected rebate category');
  assert.match(returnGridText, /Total expense relating to lifestyle[\s\S]*(120,000|1,20,000)/, 'Return View reflects entered lifestyle expenditure total');
  assert.match(returnGridText, /Total amount of expense and tax[\s\S]*(120,000|1,20,000)/, 'Return View reflects entered total expense and tax');
  assert.match(returnGridText, /Records entered[\s\S]*1/, 'Return View reflects entered asset record count');
  assert.match(returnGridText, /Previous-year net wealth[\s\S]*(900,000|9,00,000|900000)/, 'Return View reflects previous-year net wealth');
  assert.match(returnGridText, /Tax-exempt income subtotal[\s\S]*1,050/, 'Return View distinguishes Tax-exempt income subtotal');
  assert.equal(/Statement of International Transactions/i.test(returnGridText), false, 'Individual Return View never shows corporate SIT summary');
  await indRegPage.locator('[data-act="r-confirm-local"]').click();
  await indRegPage.waitForTimeout(80);
  assert.match(await indRegPage.locator('[data-act="r-confirm-local"]').innerText(), /Review confirmed/i, 'review confirmed');

  // Reload and assert confirmation persisted in isolated individual storage key
  await indRegPage.reload();
  await indRegPage.locator('.r-readiness-card').waitFor();
  assert.match(await indRegPage.locator('[data-act="r-confirm-local"]').innerText(), /Review confirmed/i, 'review confirmation persists across reload');

  // Editing an amount invalidates localConfirmed cleanly
  await indRegPage.locator('[data-act="r-step"][data-id="payment"]').first().click();
  await indRegPage.waitForTimeout(80);
  await indRegPage.locator('input[data-rbind="payment.taxRegular"]').fill('15000');
  await indRegPage.locator('[data-act="r-step"][data-id="return"]').first().click();
  await indRegPage.waitForTimeout(80);
  assert.match(await indRegPage.locator('[data-act="r-confirm-local"]').innerText(), /^Confirm review$/i, 'editing a field resets review confirmation');

  // Verify isolated individual storage context & zero corporate er_v13_shell mutation
  const indStorageCheck = await indRegPage.evaluate(() => {
    const reg = JSON.parse(localStorage.getItem('corporate-ereturn-regular-v2') || '{}');
    return {
      contextKeys: Object.keys(reg.contexts || {}),
      shellAfter: localStorage.getItem('er_v13_shell'),
    };
  });
  assert.equal(indStorageCheck.contextKeys.some((k) => k.startsWith('individual|')), true, `expected individual|* context key in corporate-ereturn-regular-v2, got ${indStorageCheck.contextKeys.join(',')}`);
  assert.equal(indStorageCheck.shellAfter, indCorpShellBefore, 'individual flow does not mutate corporate er_v13_shell state');
  for (const vp of [{ width: 390, height: 844 }, { width: 320, height: 740 }]) {
    await indRegPage.setViewportSize(vp);
    await indRegPage.waitForTimeout(100);
    const indRegOverflow = await indRegPage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.equal(indRegOverflow <= 1, true, `Individual Return View ${vp.width}x${vp.height} overflow ${indRegOverflow}px`);
  }
  assert.deepEqual(indRegErrors, []);
  await indRegContext.close();

  // 14b. Verify Corporate Regular context (?context=padma) preserves CSR, SIT PART-I/PART-II & Return View SIT card
  const corpSitContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const corpSitPage = await corpSitContext.newPage();
  const corpSitErrors = [];
  corpSitPage.on('pageerror', (error) => corpSitErrors.push(error.message));
  await corpSitPage.goto(base + 'corporate-ereturn-interactive-prototype-rev10.html?context=padma#/regular');
  await corpSitPage.locator('input[data-rbind="assessment.csr"][value="No"]').waitFor();
  await corpSitPage.locator('input[data-rbind="assessment.sit"][value="Yes"]').check();
  await corpSitPage.locator('[data-act="r-step"][data-id="income"]').click();
  await corpSitPage.locator('#r-sit-section').waitFor();
  await corpSitPage.locator('input[data-rbind="sit.part1.tangible.expense"]').fill('120');
  await corpSitPage.locator('input[data-rbind="sit.part1.tangible.revenue"]').fill('450');
  assert.equal(await corpSitPage.locator('[data-r-sit-p1-expense]').innerText(), '120', 'Corporate SIT PART-I total expense = 120');
  assert.equal(await corpSitPage.locator('[data-r-sit-p1-revenue]').innerText(), '450', 'Corporate SIT PART-I total revenue = 450');
  await corpSitPage.locator('input[data-rbind="sit.part2.ibOwedBy.opening"]').fill('1000');
  await corpSitPage.locator('input[data-rbind="sit.part2.ibOwedBy.increase"]').fill('200');
  await corpSitPage.locator('input[data-rbind="sit.part2.ibOwedBy.decrease"]').fill('50');
  assert.equal(await corpSitPage.locator('#r-sit-p2-ibOwedBy-closing').inputValue(), '1150', 'Corporate SIT PART-II closing = 1150');
  await corpSitPage.locator('[data-act="r-step"][data-id="payment"]').click();
  await corpSitPage.locator('input[data-rbind="payment.taxRegular"]').fill('0');
  await corpSitPage.locator('[data-act="r-step"][data-id="return"]').click();
  await corpSitPage.locator('.r-return-grid').waitFor();
  const corpReturnText = await corpSitPage.locator('.r-return-grid').innerText();
  assert.match(corpReturnText, /Statement of International Transactions/i, 'Corporate Return View renders SIT summary card');
  assert.match(corpReturnText, /1,150|1150/, 'Corporate Return View reflects SIT PART-II closing 1150');
  assert.deepEqual(corpSitErrors, []);
  await corpSitContext.close();

  // 15. Journey B — Corporate nested Level 3 notes (BS Note 11 + IS Note 17) -> BS / IS / Cash Flow D & G -> Auditor Report Full View -> Income Computation
  const chainContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await chainContext.addInitScript(() => {
    if (localStorage.getItem('er_v13_shell')) return;
    const now = new Date().toISOString();
    localStorage.setItem('er_v13_shell', JSON.stringify({
      version: 1, savedAt: now,
      data: {
        selectedAssessmentYear: '2025-2026',
        selectedBusinessId: 'biz-padma',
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
  const chainPage = await chainContext.newPage();
  const chainErrors = [];
  chainPage.on('pageerror', (error) => chainErrors.push(error.message));

  await chainPage.goto(base + 'audited-accounts?tab=income-statement');
  await chainPage.getByRole('tab', { name: 'Income statement', exact: true }).click();
  await chainPage.locator('er-income-statement-view').waitFor();
  // Seed nested standalone Level 2 (with stale scalar) + Level 3 under both IS Revenue (id: is-revenue, note 17) and BS Inventories (id: ca-inventories, note 11)
  await chainPage.evaluate(() => {
    const key = 'er_v13_notes::biz-padma::2025-2026';
    const existingEnvelope = JSON.parse(localStorage.getItem(key) || 'null');
    const existingData = existingEnvelope?.data || {
      businessId: 'biz-padma',
      currentPeriodLabel: '30 JUN 2026',
      priorPeriodLabel: '01 JUL 2025',
      notes: [],
    };
    const filtered = (existingData.notes || []).filter(
      (n) => !String(n.id).startsWith('e2e-n-17') && !String(n.id).startsWith('e2e-n-11'),
    );
    filtered.push(
      { id: 'e2e-n-17-1', noteNumber: '17.1', title: 'Gross Sales Group', parentId: 'is-revenue', description: 'Parent with stale scalar to verify zero double counting.', currentAmount: 999999, priorAmount: 888888, generalRows: [] },
      { id: 'e2e-n-17-1-1', noteNumber: '17.1.1', title: 'Domestic Sales', parentId: 'e2e-n-17-1', description: '', currentAmount: 125000, priorAmount: 95000, generalRows: [] },
      { id: 'e2e-n-17-1-2', noteNumber: '17.1.2', title: 'Sales Returns', parentId: 'e2e-n-17-1', description: '', currentAmount: -25000, priorAmount: -15000, generalRows: [] },
      { id: 'e2e-n-11-1', noteNumber: '11.1', title: 'Stock Valuation Group', parentId: 'ca-inventories', description: 'Parent with stale scalar to verify zero BS double counting.', currentAmount: 777777, priorAmount: 666666, generalRows: [] },
      { id: 'e2e-n-11-1-1', noteNumber: '11.1.1', title: 'Raw Cotton Stock', parentId: 'e2e-n-11-1', description: '', currentAmount: 350000, priorAmount: 240000, generalRows: [] },
      { id: 'e2e-n-11-1-2', noteNumber: '11.1.2', title: 'Obsolescence Provision', parentId: 'e2e-n-11-1', description: '', currentAmount: -50000, priorAmount: -40000, generalRows: [] },
    );
    localStorage.setItem(key, JSON.stringify({
      version: 1,
      savedAt: new Date().toISOString(),
      data: { ...existingData, notes: filtered },
    }));
  });

  // Verify Balance Sheet reflects rolled-up Inventories net 300,000 / 200,000 without stale scalar 777,777
  await chainPage.reload();
  await chainPage.getByRole('tab', { name: 'Balance sheet', exact: true }).click();
  await chainPage.locator('er-balance-sheet-view').waitFor();
  const bsText = await chainPage.locator('er-balance-sheet-view').innerText();
  assert.match(bsText, /300,000|3,00,000/, 'Balance Sheet Inventories row rolls up signed nested Level 3 total (300,000)');
  assert.match(bsText, /200,000|2,00,000/, 'Balance Sheet Inventories row rolls up prior nested Level 3 total (200,000)');
  assert.equal(/777,777|7,77,777/.test(bsText), false, 'stale BS parent scalar 777,777 is never double-counted in Balance Sheet');

  // Verify Income Statement reflects rolled-up net 100,000 / 80,000
  await chainPage.getByRole('tab', { name: 'Income statement', exact: true }).click();
  await chainPage.locator('er-income-statement-view').waitFor();
  const isText = await chainPage.locator('er-income-statement-view').innerText();
  assert.match(isText, /100,000|1,00,000/, `Income Statement Revenue row rolls up signed nested Level 3 total (100,000), got snippet: ${isText.slice(0, 400)}`);
  assert.match(isText, /80,000/, 'Income Statement Revenue row rolls up prior nested Level 3 total (80,000)');
  assert.equal(/999,999|9,99,999/.test(isText), false, 'stale parent scalar 999,999 is never double-counted in Income Statement');

  // Verify Cash Flow Statement live D = A + B + C and G = D + E + F arithmetic & BS cash reconciliation
  await chainPage.getByRole('tab', { name: 'Cash flow statement', exact: true }).click();
  await chainPage.locator('er-cash-flow-view').waitFor();
  const cfText = await chainPage.locator('er-cash-flow-view').innerText();
  assert.match(cfText, /D\. Net increase\/\(decrease\) in cash \(A\+B\+C\)[\s\S]*(10,00,000|1,000,000)/, 'Cash Flow computes D = A + B + C = 1,000,000');
  assert.match(cfText, /G\. Closing cash and cash equivalents \(D\+E\+F\)[\s\S]*(50,00,000|5,000,000)/, 'Cash Flow computes G = D + E + F = 5,000,000');
  assert.doesNotMatch(cfText, /Closing cash differs from Balance Sheet/i, 'Cash Flow Closing Cash (G) reconciles cleanly with Balance Sheet cash (no mismatch warning)');

  // Verify Auditor's Report Full View reflects exact BS Note 11 + IS Note 17 rolled-up totals
  await chainPage.getByRole('tab', { name: "Auditor's report view", exact: true }).click();
  await chainPage.locator('er-auditor-report-full-view').waitFor();
  const fullViewBsText = await chainPage.locator('#section-balance-sheet').innerText();
  assert.match(fullViewBsText, /300,000|3,00,000/, 'Full Report BS section shows rolled-up Inventories 300,000');
  assert.equal(/777,777|7,77,777/.test(fullViewBsText), false, 'Full Report BS section excludes stale parent scalar');
  const fullViewIsText = await chainPage.locator('#section-income-statement').innerText();
  assert.match(fullViewIsText, /100,000|1,00,000/, 'Full Report IS section shows rolled-up 100,000');
  assert.match(fullViewIsText, /80,000/, 'Full Report IS section shows rolled-up 80,000');
  const fullViewNote17Text = await chainPage.locator('#section-note-17').innerText();
  assert.match(fullViewNote17Text, /100,000|1,00,000/, 'Full Report Note 17 summary shows rolled-up 100,000');
  assert.match(fullViewNote17Text, /80,000/, 'Full Report Note 17 summary shows rolled-up 80,000');
  assert.equal(/999,999|9,99,999/.test(fullViewNote17Text), false, 'Full Report Note 17 excludes stale parent scalar');

  // Verify standalone Income Computation route reflects live rolled-up turnover 100,000
  await chainPage.goto(base + 'income-computation');
  await chainPage.locator('er-income-computation-view').waitFor();
  const icText = await chainPage.locator('er-income-computation-view').innerText();
  assert.match(icText, /100,000|1,00,000/, 'Income Computation receives live rolled-up turnover (100,000)');
  assert.equal(/999,999|9,99,999/.test(icText), false, 'Income Computation excludes stale parent scalar');
  assert.deepEqual(chainErrors, []);
  await chainContext.close();

  // 16. Journey C — Individual Revised Return (/revised-return) standalone lifecycle, isolation, legacy corporate preservation, print media, EN/BN, mobile
  const revContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const revPage = await revContext.newPage();
  const revErrors = [];
  revPage.on('pageerror', (error) => revErrors.push(error.message));

  await revPage.goto(base + 'home');
  await revPage.locator('.er-dashboard').waitFor();
  // Seed legacy corporate revisionDrafts inside er_v13_shell to prove zero exposure AND byte-identical preservation
  let corpShellBefore = await revPage.evaluate(() => {
    const raw = localStorage.getItem('er_v13_shell');
    const parsed = raw ? JSON.parse(raw) : { version: 1, savedAt: new Date().toISOString(), data: {} };
    parsed.data = parsed.data || {};
    parsed.data.revisionDrafts = {
      'biz-padma::2026-2027': {
        id: 'legacy-corp-rev-01',
        reason: 'Legacy corporate draft sentinel must stay hidden and untouched',
      },
    };
    const serialized = JSON.stringify(parsed);
    localStorage.setItem('er_v13_shell', serialized);
    return serialized;
  });

  // Seed local individual regular draft alongside a corporate draft to verify reconciled prefill & strict corporate exclusion
  await revPage.evaluate(() => {
    localStorage.setItem('corporate-ereturn-regular-v2', JSON.stringify({
      version: 2,
      contexts: {
        'padma|2026-2027': {
          assessment: { year: '2026-2027', taxpayerName: 'Padma Corporate', tin: '999999999999' },
          entries: { employment: [{ basicSalary: 999999 }] },
        },
        'individual|2026-2027': {
          assessment: { year: '2026-2027', taxpayerName: 'Nadia Hasan', tin: '222233334444' },
          entries: {
            employment: [{ basicSalary: 520000, tds: 11000 }],
            capitalGain: [{ type: 'Transfer of property (Land Only)', saleProceeds: 150000, acquisitionCost: 100000, excessAmount: 25000 }],
          },
          rebates: { '0': [{ depositAmount: 85000 }] },
          expenditure: { personal: { food: { amount: 210000 } } },
          assets: {
            directorShares: [{ companyName: 'Local Co', shareValue: 400000 }],
            nonInstitutionalLiabilities: [{ lenderName: 'Family Loan', liabilityAmount: 50000 }],
          },
        },
      },
    }));
  });
  // Verify Dashboard two-primary-button rule & revision-gating lifecycle while locked
  assert.equal(await revPage.locator('[data-er-desktop-primary-1]').count(), 1, 'dashboard exposes primary journey button 1');
  assert.equal(await revPage.locator('[data-er-desktop-primary-2]').count(), 1, 'dashboard exposes primary journey button 2');
  assert.match(await revPage.locator('[data-er-desktop-primary-1]').innerText(), /Regular eReturn/, 'button 1 starts as Regular eReturn while locked');
  assert.match(await revPage.locator('[data-er-desktop-primary-2]').innerText(), /Audited Accounts/, 'button 2 is Audited Accounts');

  // Premature direct navigation to /revised-return redirects to /home when locked
  await revPage.goto(base + 'revised-return');
  await revPage.waitForURL(/\/home/);

  // Failed, cancelled, and paid-not-submitted records must keep revision locked
  for (const stateCase of [
    { outcome: 'failed', submissionStatus: 'draft', fp: null, snap: null },
    { outcome: 'cancelled', submissionStatus: 'draft', fp: null, snap: null },
    { outcome: 'success', submissionStatus: 'paid-not-submitted', fp: 'BDT:5000.00', snap: null },
  ]) {
    await revPage.evaluate((sc) => {
      const key = 'individual-regular::222233334444::2026-2027::default';
      localStorage.setItem('ereturn-simulated-payment-v1', JSON.stringify({
        version: 1,
        records: {
          [key]: {
            key,
            context: 'individual-regular',
            entityId: '222233334444',
            entityName: 'Nadia Hasan',
            assessmentYear: '2026-2027',
            returnId: 'default',
            currency: 'BDT',
            amountDue: 5000,
            settledAmount: sc.outcome === 'success' ? 5000 : 0,
            method: 'Internet Banking',
            transactionId: sc.outcome === 'success' ? 'SIM-PAY-LOCKTEST' : null,
            paymentOutcome: sc.outcome,
            paymentAtIso: new Date().toISOString(),
            settledAmountFingerprint: sc.fp,
            submissionStatus: sc.submissionStatus,
            submissionRef: null,
            submittedAtIso: null,
            immutableOriginalSnapshot: sc.snap,
            attempts: [],
            updatedAtIso: new Date().toISOString(),
          },
        },
      }));
    }, stateCase);
    await revPage.goto(base + 'revised-return');
    await revPage.waitForURL(/\/home/);
    assert.match(await revPage.locator('[data-er-desktop-primary-1]').innerText(), /Regular eReturn/, `state ${stateCase.outcome}/${stateCase.submissionStatus} must keep revision locked`);
  }

  // Completing simulated payment + explicit simulated local submission WITH immutable snapshot unlocks Apply for Revised Return.
  // Seed TWO submitted immutable originals (A with negative business loss -25,000, and B) plus ONE legacy summary-only draft for recovery testing.
  await revPage.evaluate(() => {
    const keyA = 'individual-regular::222233334444::2026-2027::orig-a';
    const keyB = 'individual-regular::222233334444::2026-2027::orig-b';
    const nowIso = new Date().toISOString();
    localStorage.setItem('ereturn-simulated-payment-v1', JSON.stringify({
      version: 1,
      records: {
        [keyA]: {
          key: keyA,
          context: 'individual-regular',
          entityId: '222233334444',
          entityName: 'Ayesha Rahman',
          assessmentYear: '2026-2027',
          returnId: 'orig-a',
          currency: 'BDT',
          amountDue: 5000,
          settledAmount: 5000,
          method: 'Internet Banking',
          transactionId: 'SIM-PAY-20261230-A',
          paymentOutcome: 'success',
          paymentAtIso: nowIso,
          settledAmountFingerprint: 'BDT:5000.00',
          submissionStatus: 'submitted',
          submissionRef: 'SIM-SUB-ORIG-A',
          submittedAtIso: nowIso,
          immutableOriginalSnapshot: {
            assessment: { year: '2026-2027', taxpayerName: 'Ayesha Rahman', tin: '222233334444', taxable: 'Yes', heads: ['employment', 'rent', 'business'] },
            entries: {
              employment: [{ employerName: 'Rahman Textiles Ltd.', basicSalary: 600000, tds: 20000 }],
              rent: [{ propertyType: 'House Property', residentialRentReceived: 150000 }],
              business: [{ turnover: 100000, costOfGoodsSold: 125000 }],
            },
            payment: { grossTaxBeforeRebate: 25000 },
          },
          attempts: [],
          updatedAtIso: nowIso,
        },
        [keyB]: {
          key: keyB,
          context: 'individual-regular',
          entityId: '222233334444',
          entityName: 'Ayesha Rahman',
          assessmentYear: '2026-2027',
          returnId: 'orig-b',
          currency: 'BDT',
          amountDue: 3000,
          settledAmount: 3000,
          method: 'Card',
          transactionId: 'SIM-PAY-20261230-B',
          paymentOutcome: 'success',
          paymentAtIso: nowIso,
          settledAmountFingerprint: 'BDT:3000.00',
          submissionStatus: 'submitted',
          submissionRef: 'SIM-SUB-ORIG-B',
          submittedAtIso: nowIso,
          immutableOriginalSnapshot: {
            assessment: { year: '2026-2027', taxpayerName: 'Ayesha Rahman', tin: '222233334444', taxable: 'Yes', heads: ['employment'] },
            entries: { employment: [{ employerName: 'Rahman Advisory Ltd.', basicSalary: 480000, tds: 5000 }] },
            payment: { grossTaxBeforeRebate: 8000 },
          },
          attempts: [],
          updatedAtIso: nowIso,
        },
      },
    }));
    // Pre-existing legacy summary-only draft for recovery check (never presented as submitted or full-detail)
    const legacyKey = 'individual::2026-2027::222233334444::legacy-summary-1';
    localStorage.setItem('ereturn-individual-revised-return-v1', JSON.stringify({
      version: 1,
      drafts: {
        [legacyKey]: {
          key: legacyKey,
          schemaVersion: 1,
          assessmentYear: '2026-2027',
          status: 'draft',
          savedAtIso: nowIso,
          updatedAtLabel: 'Saved earlier',
          reason: 'Legacy recovery note',
          original: {
            id: 'legacy-summary-1',
            assessmentYear: '2026-2027',
            taxpayerName: 'Ayesha Rahman',
            taxpayerTin: '222233334444',
            originalReturnRef: 'LEGACY-SUM-REF-01',
            filedDate: '2026-10-01',
            source: 'user-entered',
            heads: { employment: 400000, rent: 0, agriculture: 0, business: 0, capitalGain: 0, financialAssets: 0, otherSources: 0 },
            sourceTaxTds: 0,
            investmentRebateBase: 0,
            expenditureTotal: 0,
            netAssetsTotal: 0,
          },
          amendedHeads: { employment: 420000, rent: 0, agriculture: 0, business: 0, capitalGain: 0, financialAssets: 0, otherSources: 0 },
          amendedSourceTaxTds: 0,
          amendedInvestmentRebateBase: 0,
          amendedExpenditureTotal: 0,
          amendedNetAssetsTotal: 0,
        },
      },
    }));
  });
  await revPage.goto(base + 'home');
  await revPage.locator('.er-dashboard').waitFor();
  // Unknown account context MUST NOT unlock Individual Revised Return even with a submitted original in storage
  assert.match(await revPage.locator('[data-er-desktop-primary-1]').innerText(), /Regular eReturn/, 'unknown account session must keep revision locked');
  // Company account context MUST NOT unlock Individual Revised Return and MUST block /revised-return
  await revPage.locator('[data-er-choose-company]').click();
  await revPage.waitForTimeout(60);
  assert.match(await revPage.locator('[data-er-desktop-primary-1]').innerText(), /Regular eReturn/, 'company account session must keep revision locked');
  await revPage.goto(base + 'revised-return');
  await revPage.waitForURL(/\/home/);
  // Switch to Individual account with matching 12-digit TIN 222233334444 via Sign In
  await revPage.locator('[data-er-switch-account]').click();
  await revPage.locator('#signin-tin').waitFor();
  await revPage.locator('#signin-tin').fill('222233334444');
  await revPage.getByRole('button', { name: 'Login', exact: true }).click();
  await revPage.waitForURL(/\/home$/);
  await revPage.locator('.er-dashboard').waitFor();
  // Individual mode hides corporate Audited Accounts hero & duplicate Tax Record button, keeping a single blue primary CTA
  assert.equal(await revPage.locator('[data-er-corporate-hero]').count(), 0, 'individual dashboard hides corporate Audited Accounts hero');
  assert.equal(await revPage.locator('[data-er-desktop-primary-2]').count(), 0, 'individual dashboard omits duplicate Tax Record button');
  assert.equal(await revPage.locator('[data-er-desktop-primary-1].btn-primary').count(), 1, 'individual dashboard primary CTA is blue btn-primary');
  assert.deepEqual(await revPage.locator('.er-nav-card [data-er-nav-item]').evaluateAll(items => items.map(i => i.getAttribute('data-er-nav-item'))),
    ['home','tax-record','income-computation','payment-transaction-history']);
  assert.equal(await revPage.locator('.er-nav-card [data-er-nav-item="tax-record"]').getAttribute('aria-expanded'), null);
  assert.match(await revPage.locator('[data-er-individual-primary-return]').innerText(), /Submit Revised Return/);

  assert.match(await revPage.locator('[data-er-desktop-primary-1]').innerText(), /Submit Revised Return/, 'button 1 flips to Apply for Revised Return once submitted locally with snapshot for matching Individual TIN');
  await revPage.reload();
  await revPage.locator('.er-dashboard').waitFor();
  assert.match(await revPage.locator('[data-er-desktop-primary-1]').innerText(), /Submit Revised Return/, 'unlocked Apply for Revised Return persists across reload');

  // Switching AY locks button 1 again for the other assessment year
  await revPage.locator('#er-dash-ay').selectOption('2025-2026');
  await revPage.waitForTimeout(80);
  assert.match(await revPage.locator('[data-er-desktop-primary-1]').innerText(), /Start Regular Return/, 'different AY keeps revision locked');
  assert.match(await revPage.locator('[data-er-individual-primary-return]').innerText(), /Start Regular Return/);
  await revPage.locator('#er-dash-ay').selectOption('2026-2027');
  await revPage.waitForTimeout(80);
  assert.match(await revPage.locator('[data-er-desktop-primary-1]').innerText(), /Submit Revised Return/, 'returning to submitted AY restores Apply for Revised Return');
  corpShellBefore = await revPage.evaluate(() => localStorage.getItem('er_v13_shell'));

  await revPage.locator('[data-er-desktop-primary-1]').click();
  await revPage.waitForURL(/\/revised-return/);
  await revPage.getByRole('heading', { name: /Individual Revised Return/i }).waitFor();
  // Outside corporate shell & zero legacy corporate revision exposure
  assert.equal(await revPage.locator('.er-v13-sidebar').count(), 0, 'revised-return renders outside corporate sidebar shell');
  const revInitialBodyText = await revPage.locator('main').innerText();
  assert.equal(/Legacy corporate draft sentinel/i.test(revInitialBodyText), false, 'legacy corporate revisionDrafts must never render on /revised-return');
  assert.equal(/Padma Corporate/i.test(revInitialBodyText), false, 'corporate regular draft must never render on /revised-return');

  // Gap C: Unsubmitted local drafts and "Use summary-only instead" MUST NOT be offered for NEW revisions
  assert.equal(await revPage.locator('section[aria-labelledby="ind-local-regular-heading"]').count(), 0, 'unsubmitted local regular drafts must not seed new revisions');
  assert.equal(await revPage.getByRole('button', { name: /Use summary-only instead/i }).count(), 0, 'manual summary-only creation loophole must be removed for new revisions');

  // Legacy summary-only draft stays recoverable, clearly labeled, resumable (editable for recovery), and deletable
  const savedSectionInit = revPage.locator('section[aria-labelledby="ind-saved-drafts-heading"]');
  assert.match(await savedSectionInit.innerText(), /Legacy summary-only \(recovery — not submitted\)/i, 'legacy summary-only draft clearly labeled for recovery');
  await savedSectionInit.locator('.list-group-item').filter({ hasText: 'LEGACY-SUM-REF-01' }).getByRole('button', { name: /^Resume$/i }).click();
  await revPage.locator('[data-er-legacy-summary-only-notice]').waitFor();
  assert.equal(
    await revPage.locator('input[aria-label="Income from Employment revised amount"]').evaluate((el) => el.readOnly),
    false,
    'legacy summary-only recovery draft keeps Step 2 summary inputs editable',
  );
  await revPage.getByRole('button', { name: /^Cancel$/i }).click();
  await savedSectionInit.locator('.list-group-item').filter({ hasText: 'LEGACY-SUM-REF-01' }).getByRole('button', { name: /^Delete$/i }).click();
  await revPage.getByRole('button', { name: /Delete Draft/i }).click();
  await revPage.waitForTimeout(80);

  // Submitted Local Originals selector shows both immutable originals for active TIN 222233334444; pick SIM-SUB-ORIG-A
  const subList = revPage.locator('[data-er-submitted-originals-list]');
  await subList.waitFor();
  await subList.locator('[data-er-pick-submitted-orig="individual-regular::222233334444::2026-2027::orig-a"]').click();
  await revPage.waitForTimeout(60);
  assert.equal(await revPage.locator('#ind-orig-name').inputValue(), 'Ayesha Rahman', 'immutable snapshot hydrates taxpayer name');
  assert.equal(await revPage.locator('#ind-orig-tin').inputValue(), '222233334444', 'immutable snapshot hydrates TIN');
  assert.equal(await revPage.locator('#ind-orig-ref').inputValue(), 'SIM-SUB-ORIG-A', 'immutable snapshot hydrates submission ref');
  assert.equal(await revPage.locator('#ind-orig-head-employment').inputValue(), '600000', 'immutable snapshot hydrates Employment total');
  assert.equal(await revPage.locator('#ind-orig-head-rent').inputValue(), '150000', 'immutable snapshot hydrates Rent total');
  assert.equal(await revPage.locator('#ind-orig-head-business').inputValue(), '-25000', 'immutable snapshot preserves negative business loss');
  assert.equal(await revPage.locator('#ind-orig-tds').inputValue(), '20000', 'immutable snapshot hydrates TDS');

  // Immutable original snapshot fields are strictly readOnly (cannot be tampered with before creating revision copy)
  assert.equal(await revPage.locator('#ind-orig-name').evaluate((el) => el.readOnly), true, 'immutable original taxpayer name is readonly');
  assert.equal(await revPage.locator('#ind-orig-tin').evaluate((el) => el.readOnly), true, 'immutable original TIN is readonly');
  assert.equal(await revPage.locator('#ind-orig-ref').evaluate((el) => el.readOnly), true, 'immutable original ref is readonly');

  // Start full immutable-snapshot revision copy (preserving -25,000 business loss)
  await revPage.getByRole('button', { name: /Start Revision Draft/i }).click();
  await revPage.locator('#ind-rev-reason').waitFor();
  assert.equal(
    await revPage.locator('input[aria-label="Income from Business or Profession revised amount"]').inputValue(),
    '-25000',
    'loss-capable business head preserves legitimate negative loss in revision editor',
  );

  // Single authoritative source: linked revision summary inputs & drawer input are strictly readOnly (only Reason is editable on Step 2)
  assert.equal(await revPage.locator('input[aria-label="Income from Employment revised amount"]').evaluate((el) => el.readOnly), true, 'linked copy locks Employment summary input readonly');
  assert.equal(await revPage.locator('input[aria-label="Income from Rent revised amount"]').evaluate((el) => el.readOnly), true, 'linked copy locks Rent summary input readonly');
  assert.equal(await revPage.locator('#ind-am-exempt').evaluate((el) => el.readOnly), true, 'linked copy locks Tax-Exempt summary input readonly');
  assert.equal(await revPage.locator('#ind-am-tds').evaluate((el) => el.readOnly), true, 'linked copy locks TDS summary input readonly');
  assert.equal(await revPage.locator('#ind-rev-reason').evaluate((el) => el.readOnly), false, 'Reason for Revision remains editable on Step 2');
  await revPage.getByRole('button', { name: 'Income from Employment', exact: true }).click();
  await revPage.locator('#ind-drawer-head-amount').waitFor();
  assert.equal(await revPage.locator('#ind-drawer-head-amount').evaluate((el) => el.readOnly), true, 'head detail drawer input is readonly on linked revision copy');
  assert.equal(await revPage.getByRole('button', { name: /Reset to original/i }).count(), 0, 'linked copy drawer removes direct Reset to original button');
  await revPage.locator('er-detail-drawer').getByRole('button', { name: /^Done$/i }).click();

  // Empty reason blocks Review Before / After
  await revPage.getByRole('button', { name: /Review Before \/ After/i }).click();
  await revPage.locator('#ind-rev-reason.is-invalid').waitFor();

  // Enter reason, then amend inside the linked rvr-* full copy (+50,000 employment, -20,000 rent)
  await revPage.locator('#ind-rev-reason').fill('Corrected employment allowance and rental deduction');
  await revPage.getByRole('button', { name: /Edit full revision copy/i }).click();
  await revPage.waitForURL(/corporate-ereturn-interactive-prototype-rev10\.html.*draft=rvr-/);
  await revPage.locator('.r-steps [data-act="r-step"][data-id="income"]').click();
  await revPage.locator('[data-act="r-income"][data-id="employment"]').click();
  await revPage.locator('[data-rbind="entries.employment.0.basicSalary"]').fill('650000');
  await revPage.locator('[data-rbind="entries.employment.0.basicSalary"]').dispatchEvent('change');
  await revPage.locator('[data-act="r-income"][data-id="rent"]').click();
  await revPage.locator('[data-rbind="entries.rent.0.residentialRentReceived"]').fill('130000');
  await revPage.locator('[data-rbind="entries.rent.0.residentialRentReceived"]').dispatchEvent('change');
  await revPage.locator('.r-steps [data-act="r-step"][data-id="return"]').click();
  await revPage.locator('[data-er-sim-rev-copy-panel] [data-act="ct-return-revision"]').click();
  await revPage.waitForURL(/\/Corporate-eReturn\/revised-return\?revision=/);
  await revPage.locator('#ind-rev-reason').waitFor();
  const editTableText = await revPage.locator('table').first().innerText();
  assert.match(editTableText, /\+50,000/, 'live signed positive delta shown from linked copy');
  assert.match(editTableText, /\(20,000\)|-20,000/, 'live signed negative delta shown from linked copy');

  // Save draft, reload (?revision= auto-resumes saved revision draft directly into edit), and verify persistence
  await revPage.getByRole('button', { name: /Save Draft/i }).click();
  await revPage.waitForTimeout(80);
  await revPage.reload();
  await revPage.locator('#ind-rev-reason').waitFor();
  assert.equal(await revPage.locator('#ind-rev-reason').inputValue(), 'Corrected employment allowance and rental deduction', 'saved reason persisted across reload');
  assert.equal(await revPage.locator('input[aria-label="Income from Employment revised amount"]').inputValue(), '650000', 'saved revised employment amount persisted');

  // Verify unsaved edit triggers discard confirmation dialog
  await revPage.locator('#ind-rev-reason').fill('Unsaved edit to test cancel guard');
  await revPage.getByRole('button', { name: /^Cancel$/i }).click();
  await revPage.getByRole('heading', { name: /Discard unsaved revision changes/i }).waitFor();
  await revPage.getByRole('button', { name: /Keep Editing/i }).click();
  await revPage.waitForTimeout(40);
  assert.equal(await revPage.locator('#ind-rev-reason').inputValue(), 'Unsaved edit to test cancel guard', 'Keep Editing preserves unsaved edit');
  await revPage.getByRole('button', { name: /^Cancel$/i }).click();
  await revPage.getByRole('button', { name: /Discard Changes/i }).click();
  await revPage.locator('#ind-saved-drafts-heading').waitFor();

  // Verify Review Before / After -> Confirm Local Review -> reload (auto-resumes confirmed) -> plain /revised-return badge + View + print media formatting
  await revPage.getByRole('button', { name: /Resume/i }).click();
  await revPage.locator('#ind-rev-reason').waitFor();
  await revPage.getByRole('button', { name: /Review Before \/ After/i }).click();
  await revPage.getByRole('heading', { name: /Review Before \/ After Changes/i }).waitFor();
  assert.match(await revPage.locator('main').innerText(), /Changed/, 'Before/After review highlights changed rows');

  // R14-01 Rendered Linked Revised Return Gate: active excess loss blocks Review & disables Settlement, fixing unblocks cleanly
  await revPage.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('corporate-ereturn-regular-v2') || '{"version":2,"contexts":{}}');
    const rvrKey = Object.keys(raw.contexts || {}).find((k) => k.includes('|rvr-'));
    if (rvrKey) {
      raw.contexts[rvrKey].lossSetOff = { business: { broughtForward: 1000, setOffCurrentYear: 999999 } };
      localStorage.setItem('corporate-ereturn-regular-v2', JSON.stringify(raw));
    }
  });
  await revPage.reload();
  await revPage.locator('#ind-rev-reason').waitFor();
  await revPage.getByRole('button', { name: /Review Before \/ After/i }).click();
  await revPage.locator('[data-er-rev-readiness-blocked]').waitFor();
  assert.match(await revPage.locator('[data-er-rev-readiness-blocked]').innerText(), /Set Off of Losses .*cannot exceed available loss/i, 'R14-01: Linked Revised Return Review blocks active excess loss');
  if (await revPage.locator('[data-er-rev-sim-payment-btn]').count() > 0) {
    assert.equal(await revPage.locator('[data-er-rev-sim-payment-btn]').isDisabled(), true, 'R14-01: Linked Revised Return disables Settlement while active loss exceeds cap');
  }
  await revPage.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('corporate-ereturn-regular-v2') || '{"version":2,"contexts":{}}');
    const rvrKey = Object.keys(raw.contexts || {}).find((k) => k.includes('|rvr-'));
    if (rvrKey) {
      raw.contexts[rvrKey].lossSetOff = { business: { broughtForward: 1000, setOffCurrentYear: 1000 } };
      localStorage.setItem('corporate-ereturn-regular-v2', JSON.stringify(raw));
    }
  });
  await revPage.reload();
  await revPage.locator('#ind-rev-reason').waitFor();
  await revPage.getByRole('button', { name: /Review Before \/ After/i }).click();
  await revPage.getByRole('heading', { name: /Review Before \/ After Changes/i }).waitFor();
  assert.equal(await revPage.locator('[data-er-rev-readiness-blocked]').count(), 0, 'R14-01: Valid loss set-off unblocks Linked Revised Return Review');

  await revPage.getByRole('button', { name: /Confirm Review/i }).click();
  await revPage.getByRole('heading', { name: /Revision Review Confirmed/i }).waitFor();
  await revPage.reload();
  await revPage.getByRole('heading', { name: /Revision Review Confirmed/i }).waitFor();
  await revPage.goto(base + 'revised-return');
  await revPage.locator('#ind-saved-drafts-heading').waitFor();
  assert.match(await revPage.locator('main').innerText(), /Review confirmed/i, 'review confirmation badge persists across reload');
  await revPage.getByRole('button', { name: /^View$/i }).click();
  await revPage.getByRole('heading', { name: /Revision Review Confirmed/i }).waitFor();

  // Verify print media hides chrome/steps/boundary banner while keeping summary visible
  await revPage.emulateMedia({ media: 'print' });
  const revPrintCheck = await revPage.evaluate(() => ({
    topbar: getComputedStyle(document.querySelector('.er-ind-rev-topbar')).display,
    steps: getComputedStyle(document.querySelector('.er-ind-steps')).display,
    summaryVisible: Boolean(document.querySelector('main table')),
  }));
  assert.equal(revPrintCheck.topbar, 'none', 'print media hides top navigation bar on /revised-return');
  assert.equal(revPrintCheck.steps, 'none', 'print media hides step indicator on /revised-return');
  assert.equal(revPrintCheck.summaryVisible, true, 'print media keeps Before/After summary table visible');
  await revPage.emulateMedia({ media: 'screen' });

  // Verify re-editing the linked full revision copy resets review-confirmed status back to draft upon review
  await revPage.getByRole('button', { name: /Edit Draft/i }).click();
  await revPage.locator('#ind-rev-reason').waitFor();
  await revPage.getByRole('button', { name: /Edit full revision copy/i }).click();
  await revPage.waitForURL(/corporate-ereturn-interactive-prototype-rev10\.html.*draft=rvr-/);
  await revPage.locator('.r-steps [data-act="r-step"][data-id="income"]').click();
  await revPage.locator('[data-act="r-income"][data-id="employment"]').click();
  await revPage.locator('[data-rbind="entries.employment.0.basicSalary"]').fill('660000');
  await revPage.locator('[data-rbind="entries.employment.0.basicSalary"]').dispatchEvent('change');
  await revPage.locator('.r-steps [data-act="r-step"][data-id="return"]').click();
  await revPage.locator('[data-er-sim-rev-copy-panel] [data-act="ct-return-revision"]').click();
  await revPage.waitForURL(/\/Corporate-eReturn\/revised-return\?revision=/);
  await revPage.locator('#ind-rev-reason').waitFor();
  assert.equal(await revPage.locator('input[aria-label="Income from Employment revised amount"]').inputValue(), '660000', 're-editing linked copy syncs 660,000 cleanly');
  await revPage.getByRole('button', { name: /Review Before \/ After/i }).click();
  await revPage.getByRole('heading', { name: /Review Before \/ After Changes/i }).waitFor();
  await revPage.getByRole('button', { name: /Edit Draft/i }).click();
  await revPage.locator('#ind-rev-reason').waitFor();

  // Verify Back button while dirty opens discard guard and Discard Changes navigates to /home
  await revPage.locator('#ind-rev-reason').fill('Dirty edit before clicking Back');
  await revPage.locator('.er-ind-back-btn').click();
  await revPage.getByRole('heading', { name: /Discard unsaved revision changes/i }).waitFor();
  await revPage.getByRole('button', { name: /Discard Changes/i }).click();
  await revPage.waitForURL(/\/home$/);
  await revPage.locator('.er-dashboard').waitFor();

  // Return to revised-return and delete the draft with scoped confirmation naming taxpayer and AY
  await revPage.goto(base + 'revised-return');
  await revPage.locator('#ind-saved-drafts-heading').waitFor();
  await revPage.getByRole('button', { name: /^Delete$/i }).click();
  await revPage.getByRole('heading', { name: /Delete individual revision draft/i }).waitFor();
  const revDeleteMsg = await revPage.getByRole('alertdialog').innerText();
  assert.match(revDeleteMsg, /Ayesha Rahman/, 'revised-return delete dialog names taxpayer');
  assert.match(revDeleteMsg, /2026-2027/, 'revised-return delete dialog names assessment year');
  await revPage.getByRole('button', { name: /Delete Draft/i }).click();
  await revPage.waitForTimeout(80);
  assert.match(await revPage.locator('main').innerText(), /No individual revision drafts yet/i, 'draft removed after delete confirmation');

  // Separate immutable originals for one taxpayer/year remain independent through reload and deletion.
  for (const [origKey, refLabel] of [
    ['individual-regular::222233334444::2026-2027::orig-a', 'SIM-SUB-ORIG-A'],
    ['individual-regular::222233334444::2026-2027::orig-b', 'SIM-SUB-ORIG-B'],
  ]) {
    await revPage.locator(`[data-er-pick-submitted-orig="${origKey}"]`).click();
    await revPage.waitForTimeout(40);
    await revPage.getByRole('button', { name: /Start Revision Draft/i }).click();
    await revPage.locator('#ind-rev-reason').fill(`Test revision ${refLabel}`);
    await revPage.getByRole('button', { name: /Save Draft/i }).click();
    await revPage.reload();
  }
  const savedRevisions = revPage.locator('section[aria-labelledby="ind-saved-drafts-heading"]');
  assert.equal(await savedRevisions.locator('.list-group-item').count(), 2, 'same taxpayer and year retain both linked revision drafts');
  await savedRevisions.locator('.list-group-item').filter({ hasText: 'SIM-SUB-ORIG-B' }).getByRole('button', { name: /^Delete$/i }).click();
  await revPage.getByRole('button', { name: /Delete Draft/i }).click();
  await revPage.reload();
  assert.equal(await savedRevisions.locator('.list-group-item').count(), 1, 'deletion removes only the selected revision');
  assert.match(await savedRevisions.innerText(), /SIM-SUB-ORIG-A/, 'other revision remains after deletion');
  await savedRevisions.getByRole('button', { name: /^Resume$/i }).click();
  assert.equal(await revPage.locator('#ind-rev-reason').inputValue(), 'Test revision SIM-SUB-ORIG-A', 'remaining revision resumes with its own content');
  await revPage.getByRole('button', { name: /^Cancel$/i }).click();
  await savedRevisions.getByRole('button', { name: /^Delete$/i }).click();
  await revPage.getByRole('button', { name: /Delete Draft/i }).click();

  // EN/BN toggle works cleanly
  await revPage.locator('.er-ind-lang-btn').click();
  await revPage.waitForTimeout(80);
  assert.match(await revPage.locator('h1').innerText(), /ব্যক্তিগত সংশোধিত রিটার্ন/, 'Bangla translation renders on revised-return');

  // Strict corporate storage isolation including byte-identical preservation of legacy corporate revisionDrafts
  const corpShellAfter = await revPage.evaluate(() => localStorage.getItem('er_v13_shell'));
  assert.equal(corpShellAfter, corpShellBefore, 'revised-return preserves corporate er_v13_shell and legacy revisionDrafts byte-for-byte');

  // Mobile 390x844 and 320x740 overflow checks
  for (const vp of [{ width: 390, height: 844 }, { width: 320, height: 740 }]) {
    await revPage.setViewportSize(vp);
    await revPage.waitForTimeout(100);
    const revMobileOverflow = await revPage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.equal(revMobileOverflow <= 1, true, `Revised Return ${vp.width}x${vp.height} overflow ${revMobileOverflow}px`);
  }
  assert.deepEqual(revErrors, []);
  await revContext.close();

  // 17. Section 7E — Individual Regular Return: Loss Set-Off, Prior-Year Asset Import, Wealth Reconciliation, and Tax & Payment (without double-counting)
  const ind7eContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const ind7ePage = await ind7eContext.newPage();
  const ind7eErrors = [];
  ind7ePage.on('pageerror', (error) => ind7eErrors.push(error.message));

  await ind7ePage.goto(base + 'corporate-ereturn-interactive-prototype-rev10.html?context=individual&year=2026-2027&draft=d-7e-test&new=1#/regular');
  await ind7ePage.getByRole('heading', { name: /Assessment/i }).first().waitFor();
  await ind7ePage.locator('select[data-rbind="assessment.scheme"]').selectOption('Self');
  await ind7ePage.locator('select[data-rbind="assessment.period"]').selectOption('July-June');
  await ind7ePage.locator('select[data-rbind="assessment.resident"]').selectOption('Resident');
  await ind7ePage.locator('select[data-rbind="assessment.location"]').selectOption('Dhaka North City Corporation');
  await ind7ePage.locator('input[data-rbind="assessment.taxpayerName"]').fill('Tariq Mahmud');
  await ind7ePage.locator('input[data-rbind="assessment.tin"]').fill('333344445555');
  await ind7ePage.locator('input[data-rbind="assessment.taxable"][value="Yes"]').check();
  await ind7ePage.locator('input[data-rhead="business"]').check();
  await ind7ePage.locator('input[data-rhead="agriculture"]').check();
  await ind7ePage.locator('[data-act="r-next"]').first().click();
  await ind7ePage.locator('#r-loss-setoff-section').waitFor();

  // Loss Set-Off: enter a business loss (-150,000), brought-forward 50,000, set-off 40,000 -> carry-forward 160,000
  await ind7ePage.locator('[data-act="r-income"][data-id="business"]').click();
  await ind7ePage.locator('[data-act="r-add-entry"][data-id="business"]').first().click();
  await ind7ePage.waitForTimeout(60);
  await ind7ePage.locator('input[data-rbind="entries.business.0.turnover"]').fill('200000');
  await ind7ePage.locator('input[data-rbind="entries.business.0.costOfGoodsSold"]').fill('350000');
  await ind7ePage.locator('input[data-rbind="lossSetOff.business.broughtForward"]').fill('50000');
  await ind7ePage.locator('input[data-rbind="lossSetOff.business.setOffCurrentYear"]').fill('40000');
  assert.match(await ind7ePage.locator('#r-loss-net-business').innerText(), /-150,000|\(150,000\)|-1,50,000|\(1,50,000\)/, 'loss table reflects negative business net');
  assert.match(await ind7ePage.locator('#r-loss-cf-business').innerText(), /160,000|1,60,000/, 'carry-forward computes 150k + 50k - 40k = 160k');

  // Negative loss set-off value blocks advancing
  await ind7ePage.locator('input[data-rbind="lossSetOff.business.broughtForward"]').fill('-10');
  await ind7ePage.locator('[data-act="r-next"]').first().click();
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
  for (const unused of ['employment', 'rent', 'agriculture', 'capitalGain', 'financialAssets', 'otherSources']) {
    await indParityPage.locator(`input[data-rhead="${unused}"]`).uncheck();
  }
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
  await indParityPage.locator('[data-act="r-income"][data-id="business"]').click();
  await indParityPage.locator('[data-act="r-add-entry"][data-id="business"]').first().click();
  await indParityPage.locator('input[data-rbind="entries.business.0.turnover"]').fill('0');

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
      const backBtn = document.querySelector('.r-workspace .er-ws-back-btn');
      const centerBtn = document.querySelector('.r-workspace [data-act="r-open-assessment-drawer"]');
      const closeBtn = document.querySelector('.r-workspace [data-act="r-close-dialog"]');
      const box = (el) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { text: el.textContent.trim(), left: r.left, right: r.right, top: r.top, bottom: r.bottom, sw: el.scrollWidth, cw: el.clientWidth };
      };
      return {
        vw,
        headBottom: headRect?.bottom ?? 0,
        back: box(backBtn),
        center: box(centerBtn),
        close: box(closeBtn),
      };
    });
    assert.ok(headCheck.back && headCheck.center && headCheck.close, `Expected unified 3-slot header at ${vp.width}x${vp.height}`);
    for (const b of [headCheck.back, headCheck.center, headCheck.close]) {
      assert.equal(b.left >= -1 && b.right <= headCheck.vw + 1, true, `Header control "${b.text}" clipped horizontally at ${vp.width}px (${b.left}..${b.right})`);
    }
    assert.equal(headCheck.back.right <= headCheck.center.left + 1, true, `Header back button overlaps center trigger at ${vp.width}px`);
    assert.equal(headCheck.center.right <= headCheck.close.left + 1, true, `Header center trigger overlaps close button at ${vp.width}px`);
    const priorAndFootCheck = await indParityPage.evaluate(() => {
      const vw = window.innerWidth;
      const priorBtns = Array.from(document.querySelectorAll('.r-prior-actions .btn')).map((el) => {
        const r = el.getBoundingClientRect();
        const card = el.closest('.r-card')?.getBoundingClientRect();
        return { text: el.textContent.trim(), right: r.right, cardRight: card ? card.right : vw };
      });
      const footBtns = Array.from(document.querySelectorAll('.r-workspace .work-foot button')).map((el) => {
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
  assert.match(await indParityPage.locator('[data-act="r-confirm-local"]').innerText(), /^Confirm review$/i, 'corrupt storage must NOT display false review confirmation');
  assert.equal(await indParityPage.locator('#r-storage-error-banner').isHidden(), false, 'inline storage error alert must be visible');
  assert.match(await indParityPage.locator('#r-storage-error-banner').innerText(), /corrupted/i, 'inline storage error alert must explain corrupted storage');
  assert.equal(await indParityPage.evaluate(() => localStorage.getItem('corporate-ereturn-regular-v2')), '{corrupt-test-payload', 'corrupt storage left untouched');

  // Restore storage -> retry succeeds and clears alert banner
  await indParityPage.evaluate((raw) => localStorage.setItem('corporate-ereturn-regular-v2', raw), savedGoodRaw);
  await indParityPage.locator('[data-act="r-confirm-local"]').click();
  await indParityPage.waitForTimeout(80);
  assert.match(await indParityPage.locator('[data-act="r-confirm-local"]').innerText(), /Review confirmed/i, 'retry after storage recovery confirms review');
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
  await completeCorporateAssessmentModal(s7dPage, /^Manufacturing/);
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

  // Audited Accounts Manage Business drawer Clear & start new: Cancel preserves workspace; Confirm clears Padma 2026-2027 back to Assessment while preserving other AY/business
  await s7dPage.locator('.er-ws-company-trigger').click();
  await s7dPage.locator('[data-er-ws-clear-start-new]').waitFor();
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
  // Test 3-option Close Dialog inside rev10.html (Keep working preserves; Start over clears only this draft)
  await s7dPage.locator('[data-act="r-close-dialog"]').click();
  await s7dPage.locator('#r-close-dialog-backdrop').waitFor();
  await s7dPage.locator('[data-act="r-close-cancel"]').last().click();
  assert.equal(await s7dPage.locator('input[data-rbind="assessment.taxpayerName"]').inputValue(), 'Brand New Draft', 'Keep working preserves current rev10 draft');
  await s7dPage.locator('[data-act="r-close-dialog"]').click();
  await s7dPage.locator('[data-act="r-close-restart"]').click();
  await s7dPage.waitForTimeout(80);
  assert.equal(await s7dPage.locator('input[data-rbind="assessment.taxpayerName"]').inputValue(), '', 'Start over resets current draft cleanly');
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
  await case19Page.getByRole('button', { name: 'Extended view', exact: true }).click();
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

  // 19i. Verify unified Income Computation chrome (no legacy Step 9 of 10) & Corporate simulated payment dialog
  assert.equal(await case19Page.locator('er-workspace-header').count(), 1, 'Income Computation uses shared er-workspace-header');
  assert.equal(await case19Page.locator('er-workspace-footer').count(), 1, 'Income Computation uses shared er-workspace-footer');
  assert.equal(/Step 9 of 10/i.test(await case19Page.locator('body').innerText()), false, 'Income Computation removes legacy Step 9 of 10 footer text');

  // 19j. Mobile 390x844 overflow, Corporate simulated payment dialog & EN/BN toggle on Auditor's Report Full View
  await case19Page.goto(base + 'audited-accounts?tab=auditor-report-view');
  await case19Page.locator('er-auditor-report-full-view').waitFor();
  const corpSimBtn = case19Page.locator('[data-er-corp-sim-payment-btn]');
  await corpSimBtn.waitFor();
  await corpSimBtn.click();
  const simDialog = case19Page.locator('er-simulated-payment-dialog [role="dialog"]');
  await simDialog.waitFor();
  const simDialogText = await simDialog.innerText();
  assert.doesNotMatch(simDialogText, /Local simulation only|Simulated payment/i, 'corporate payment dialog omits simulation disclaimer copy');
  await simDialog.locator('#er-sim-pay-amount').fill('2500');
  await simDialog.getByRole('button', { name: /Payment Failed/i }).click();
  await simDialog.locator('[role="alert"]').waitFor();
  assert.match(await simDialog.locator('[role="alert"]').innerText(), /Payment failed/i, 'corporate failure preserves data and allows retry');
  await simDialog.getByRole('button', { name: /Pay Now/i }).click();
  await simDialog.getByRole('button', { name: /Complete Submission/i }).click();
  await simDialog.getByRole('button', { name: /^Done$/i }).click();
  await case19Page.locator('[data-er-corp-completion-banner]').waitFor();
  assert.match(await case19Page.locator('[data-er-corp-completion-banner]').innerText(), /SIM-SUB-.*SIM-PAY-|SIM-PAY-.*SIM-SUB-/, 'corporate completion banner shows refs');
  await case19Page.reload();
  await case19Page.locator('[data-er-corp-completion-banner]').waitFor();
  assert.match(await case19Page.locator('[data-er-corp-completion-banner]').innerText(), /Submitted:/i, 'corporate completion persists across reload');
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

  // 20. Full end-to-end UI verification of simulated payment, local submission, Private allowances (PDF pp.321-323),
  //     Section 86 dynamic doc label/summary (PDF p.266), corporate rev10 revision guard, and corporate simulated payment completion
  const simCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const simPage = await simCtx.newPage();
  const simErrors = [];
  simPage.on('pageerror', (e) => simErrors.push(e.message));

  // 20a. Corporate rev10 revision view must NOT expose an unconditional Revised Return link
  await simPage.goto(base + 'corporate-ereturn-interactive-prototype-rev10.html#/home');
  await simPage.evaluate(() => { navigate('revision'); });
  await simPage.getByRole('heading', { name: /Revised Return Moved/i }).waitFor();
  assert.equal(await simPage.getByRole('link', { name: /Open Individual Revised Return/i }).count(), 0, 'corporate rev10 revision view hides unconditional Revised Return link');
  assert.equal(await simPage.getByRole('link', { name: /Return to Dashboard/i }).count(), 1, 'corporate rev10 revision view offers Return to Dashboard');

  // 20b. Individual Regular eReturn: real UI draft -> Private employment (14 choices) -> Section 86 claim ->
  //      Ledger read-only check -> Tax & Payment -> simulated failure -> cancel -> success (paid-not-submitted locked)
  //      -> local submit -> Dashboard button flips & persists -> zero-due isolated draft (no fake TX ID)
  await simPage.goto(base + 'corporate-ereturn-interactive-prototype-rev10.html?context=individual&year=2026-2027&draft=e2e-sim-01#/regular');
  await simPage.getByRole('heading', { name: 'Assessment information', exact: true }).waitFor();
  await simPage.locator('[data-rbind="assessment.taxpayerName"]').fill('Tariqul Islam');
  await simPage.locator('[data-rbind="assessment.tin"]').fill('333344445555');
  for (const unused of ['rent', 'agriculture', 'business', 'capitalGain', 'financialAssets', 'otherSources']) {
    await simPage.locator(`input[data-rhead="${unused}"]`).uncheck();
  }
  await simPage.locator('input[data-rhead="employment"]').check();
  await simPage.locator('[data-act="r-step"][data-id="income"]').click();
  await simPage.locator('[data-act="r-income"][data-id="employment"]').click();
  await simPage.locator('[data-act="r-add-entry"][data-id="employment"]').first().click();
  await simPage.locator('select[data-rbind="entries.employment.0.type"]').selectOption('Private/Other than Government Pay Scale');
  await simPage.locator('[data-act="r-emp-add-allowance"][data-id="0"]').click();
  const privOptions = (await simPage.locator('select[data-rbind="entries.employment.0.addMoreAllowances.0.particular"] option').allInnerTexts()).filter((x) => x.trim() && x.trim() !== 'Select');
  assert.equal(privOptions.length, 14, 'Private employment Add More lists exact 14 PDF pp.321-323 items');
  assert.equal(privOptions.includes('Employee Share Schemes (Share Received)'), true, 'includes Employee Share Schemes (Share Received)');
  assert.equal(privOptions.includes('TA/DA/Conveyance (not expended)'), true, 'includes TA/DA/Conveyance (not expended)');
  await simPage.locator('select[data-rbind="entries.employment.0.addMoreAllowances.0.particular"]').selectOption('Other, If Any (Give Detail)');
  await simPage.locator('[data-rbind="entries.employment.0.addMoreAllowances.0.detail"]').waitFor();
  await simPage.locator('[data-rbind="entries.employment.0.addMoreAllowances.0.detail"]').fill('Special project allowance');
  await simPage.locator('[data-rbind="entries.employment.0.addMoreAllowances.0.amount"]').fill('0');

  await simPage.locator('[data-rbind="entries.employment.0.employerName"]').fill('Acme Corp');
  await simPage.locator('[data-rbind="entries.employment.0.designation"]').fill('Engineer');
  await simPage.locator('[data-rbind="entries.employment.0.basicSalary"]').fill('600000');

  // Verify 57-row Employment Summary (incl. Bangla New Year Allowance) renders Regular Income roll-up & SRO Reduced Rate (PDF pp. 327-328, 334: 97,000 + 7,600 = 104,600)
  await simPage.locator('[data-er-employment-summary]').waitFor();
  assert.equal(await simPage.locator('[data-er-employment-summary]').getAttribute('data-er-employment-summary-rows'), '57', 'Employment Summary exposes all 57 particulars including Bangla New Year Allowance');
  assert.equal(await simPage.locator('[data-er-emp-summary-row="banglaNewYearAllowance"]').count(), 1, 'Employment Summary exposes dedicated Bangla New Year Allowance row');
  assert.match(await simPage.locator('[data-er-employment-summary]').innerText(), /Total Regular Income[\s\S]*6,00,000/);
  await simPage.locator('[data-act="r-add-entry"][data-id="employment"]').first().click();
  await simPage.locator('select[data-rbind="entries.employment.1.type"]').selectOption('Salary Subject to Reduced Tax Rate');
  await simPage.locator('[data-rbind="entries.employment.1.shareholderDirector"]').first().waitFor();
  await simPage.locator('[data-rbind="entries.employment.1.employerName"]').fill('SRO Employer Ltd');
  await simPage.locator('[data-rbind="entries.employment.1.exemptIncome"]').fill('7600');
  await simPage.locator('[data-rbind="entries.employment.1.exemptIncome"]').dispatchEvent('change');
  await simPage.locator('[data-rbind="entries.employment.1.taxableIncome"]').fill('97000');
  await simPage.locator('[data-rbind="entries.employment.1.taxableIncome"]').dispatchEvent('change');
  await simPage.locator('[data-rbind="entries.employment.1.applicableTax"]').fill('1200');
  await simPage.locator('[data-act="r-income"][data-id="employment"]').click();
  const empSumText = await simPage.locator('[data-er-employment-summary]').innerText();
  assert.match(empSumText, /Total SRO Income[\s\S]*1,04,600[\s\S]*7,600[\s\S]*97,000/, 'SRO summary reconciles 97,000 + 7,600 = 104,600');
  assert.match(empSumText, /Total Amount[\s\S]*7,04,600/, 'Total Amount sums Regular + SRO');
  const sroSplitCheck = await simPage.evaluate(() => rSummary());
  assert.equal(sroSplitCheck.income, 704600, 'rSummary total income = 704,600');
  assert.equal(sroSplitCheck.taxableIncome, 697000, 'rSummary taxable income splits out 7,600 SRO exempt');
  assert.equal(sroSplitCheck.exemptIncome, 7600, 'rSummary exempt income captures 7,600 SRO exempt');

  // Gap F: Verify Bangla New Year Allowance base field on Govt Pay Scale (iBAS++) sums into declared income & summary row
  await simPage.locator('[data-act="r-add-entry"][data-id="employment"]').first().click();
  await simPage.locator('select[data-rbind="entries.employment.2.type"]').selectOption('Government Pay Scale (Payment through iBAS++)');
  await simPage.locator('[data-rbind="entries.employment.2.banglaNewYearAllowance"]').waitFor();
  await simPage.locator('[data-rbind="entries.employment.2.banglaNewYearAllowance"]').fill('16000');
  await simPage.locator('[data-rbind="entries.employment.2.banglaNewYearAllowance"]').dispatchEvent('change');
  await simPage.locator('[data-act="r-income"][data-id="employment"]').click();
  assert.match(await simPage.locator('[data-er-emp-summary-row="banglaNewYearAllowance"]').innerText(), /16,000/, 'Bangla New Year Allowance rolls into Employment Summary row');
  // Remove temporary 3rd entry so downstream totals remain exact
  await simPage.evaluate(() => { regularState.entries.employment.splice(2, 1); saveRegular(); ui.rEntrySelection.employment = 0; render(false, true); });

  // Switch back to first employment entry to attach Section 86 document
  await simPage.locator('[data-act="r-select-entry"][data-id="employment|0"]').click().catch(() => {});
  if ((await simPage.locator('[data-act="ext-add-source"][data-id="employment|0"]').count()) === 0) {
    await simPage.evaluate(() => { ui.rEntrySelection = ui.rEntrySelection || {}; ui.rEntrySelection.employment = 0; render(false, true); });
  }

  // Add Section 86 Certificate source-tax document and verify dynamic Reference No. label & saved count/total
  await simPage.locator('[data-act="ext-add-source"][data-id="employment|0"]').click();
  await simPage.locator('select[data-rbind="entries.employment.0.ledgerClaims.0.draft.documentType"]').selectOption('Certificate');
  assert.match(await simPage.locator('label[for="r-entries-employment-0-ledgerClaims-0-draft-reference"]').innerText(), /Reference No\. \(Certificate \/ Section 86\)/i, 'Certificate switches label to Reference No.');
  await simPage.locator('[data-rbind="entries.employment.0.ledgerClaims.0.draft.authority"]').fill('Acme Corp');
  await simPage.locator('[data-rbind="entries.employment.0.ledgerClaims.0.draft.reference"]').fill('CERT-S86-01');
  await simPage.locator('[data-rbind="entries.employment.0.ledgerClaims.0.draft.date"]').fill('2026-06-15');
  await simPage.locator('[data-rbind="entries.employment.0.ledgerClaims.0.draft.documentAmount"]').fill('2500');
  await simPage.locator('[data-rbind="entries.employment.0.ledgerClaims.0.draft.amount"]').fill('2500');
  await simPage.locator('[data-act="ext-save-source"][data-id="employment|0|0"]').click();
  await simPage.locator('[data-ext-source-summary]').waitFor();
  assert.match(await simPage.locator('[data-ext-source-summary]').innerText(), /Saved documents:\s*1.*2,500/, 'source-tax summary shows count 1 and total 2,500');

  // Synthetic components: regular 8,800 + SRO 1,200 = gross 10,000; less 2,500 TDS = 7,500.
  await simPage.locator('[data-act="r-step"][data-id="payment"]').click();
  await simPage.locator('[data-rbind="payment.taxRegular"]').fill('8800');
  assert.equal(await simPage.locator('[data-rbind="payment.taxSro"]').inputValue(), '1200');
  assert.equal(await simPage.locator('[data-rbind="payment.grossTaxBeforeRebate"]').inputValue(), '10000');

  // Verify Ledger displays Section 86 claim strictly read-only
  await simPage.locator('[data-act="r-step"][data-id="ledger"]').click();
  const ledgerBody = await simPage.locator('.ledger-table').innerText();
  assert.equal(ledgerBody.includes('CERT-S86-01'), true, 'Ledger displays Section 86 reference');
  assert.equal(ledgerBody.includes('2,500'), true, 'Ledger displays Section 86 claimed amount');
  const ledgerBtnTexts = await simPage.locator('.ledger-table button').allInnerTexts();
  assert.equal(ledgerBtnTexts.some((t) => /\b(add|edit|delete|save|remove)\b/i.test(t)), false, 'Ledger table contains zero Add/Edit/Delete/Save/Remove controls');

  // Walk to Return View and run failure -> cancel -> success -> local submit
  await simPage.locator('[data-act="r-step"][data-id="return"]').click();
  await simPage.locator('[data-er-sim-panel]').waitFor();
  assert.match(await simPage.locator('[data-er-sim-status]').innerText(), /Draft \(not paid\)/);
  await simPage.locator('[data-act="r-sim-pay-fail"]').click();
  assert.match(await simPage.locator('[data-er-sim-status]').innerText(), /Payment failed/);
  await simPage.locator('[data-act="r-sim-pay-cancel"]').click();
  assert.match(await simPage.locator('[data-er-sim-status]').innerText(), /Payment cancelled/);
  await simPage.locator('[data-act="r-sim-pay-success"]').click();
  assert.match(await simPage.locator('[data-er-sim-status]').innerText(), /Paid \(not yet submitted\)/);

  // Confirm paid-not-submitted keeps Dashboard button #1 as Regular eReturn
  await simPage.goto(base + 'home');
  await simPage.locator('[data-er-desktop-primary-1]').waitFor();
  assert.match(await simPage.locator('[data-er-desktop-primary-1]').innerText(), /Regular eReturn/, 'paid-not-submitted keeps revision locked on Dashboard');

  // Return to Return View and explicitly submit
  await simPage.goto(base + 'corporate-ereturn-interactive-prototype-rev10.html?context=individual&year=2026-2027&draft=e2e-sim-01#/regular');
  await simPage.locator('[data-act="r-step"][data-id="return"]').click();
  await simPage.locator('[data-act="r-sim-submit"]').click();
  assert.match(await simPage.locator('[data-er-sim-status]').innerText(), /^Submitted$/);
  const revDeepLink = await simPage.locator('[data-er-sim-open-revision]').getAttribute('href');
  assert.equal(
    revDeepLink,
    './revised-return?year=2026-2027&tin=333344445555&origKey=individual-regular%3A%3A333344445555%3A%3A2026-2027%3A%3Ae2e-sim-01',
    'Return View deep-links Apply for Revised Return with taxpayer TIN, AY, and exact origKey',
  );
  const savedRec = await simPage.evaluate(() => Object.values(JSON.parse(localStorage.getItem('ereturn-simulated-payment-v1') || '{}').records || {}).find((r) => r.returnId === 'e2e-sim-01'));
  assert.equal(savedRec?.amountDue, 7500, 'payment settled exact net payable 7,500');
  assert.ok(savedRec?.transactionId?.startsWith('SIM-PAY-'), 'persisted transaction ID');
  assert.ok(savedRec?.submissionRef?.startsWith('SIM-SUB-'), 'persisted submission ref');
  assert.ok(savedRec?.immutableOriginalSnapshot, 'persisted immutable original snapshot');

  // Gap D: Editing the working regular draft AFTER submission MUST NOT downgrade or alter the submitted original
  await simPage.locator('.r-steps [data-act="r-step"][data-id="payment"]').click();
  await simPage.locator('[data-rbind="payment.taxRegular"]').fill('13800');
  await simPage.locator('.r-steps [data-act="r-step"][data-id="return"]').click();
  assert.match(await simPage.locator('[data-er-sim-status]').innerText(), /^Submitted$/, 'Gap D: editing working draft never downgrades submitted original');
  await simPage.locator('[data-er-sim-original-immutable-note]').waitFor();
  assert.equal(await simPage.locator('[data-er-sim-open-revision]').count(), 1, 'Gap D: Apply for Revised Return remains active on submitted original');
  const savedRecAfterEdit = await simPage.evaluate(() => Object.values(JSON.parse(localStorage.getItem('ereturn-simulated-payment-v1') || '{}').records || {}).find((r) => r.returnId === 'e2e-sim-01'));
  assert.equal(savedRecAfterEdit?.submissionStatus, 'submitted', 'Gap D: persisted submissionStatus stays submitted');
  assert.equal(savedRecAfterEdit?.submissionRef, savedRec?.submissionRef, 'Gap D: persisted submissionRef unchanged');
  assert.equal(savedRecAfterEdit?.settledAmount, 7500, 'Gap D: persisted settledAmount stays 7,500');
  assert.equal(savedRecAfterEdit?.immutableOriginalSnapshot?.payment?.taxRegular, 8800, 'Gap D: immutable snapshot preserves the original regular tax');
  assert.equal(savedRecAfterEdit?.immutableOriginalSnapshot?.payment?.taxSro, 1200, 'Gap D: immutable snapshot preserves the original SRO tax');

  // Stale-payment invalidation check on a separate throwaway draft
  await simPage.goto(base + 'corporate-ereturn-interactive-prototype-rev10.html?context=individual&year=2026-2027&draft=e2e-stale-03#/regular');
  await simPage.locator('[data-rbind="assessment.taxpayerName"]').fill('Stale Test');
  await simPage.locator('[data-rbind="assessment.tin"]').fill('555566667777');
  for (const unused of ['rent', 'agriculture', 'business', 'capitalGain', 'financialAssets', 'otherSources']) {
    await simPage.locator(`input[data-rhead="${unused}"]`).uncheck();
  }
  await simPage.locator('[data-act="r-step"][data-id="income"]').click();
  await simPage.locator('[data-act="r-income"][data-id="employment"]').click();
  await simPage.locator('[data-act="r-add-entry"][data-id="employment"]').first().click();
  await simPage.locator('[data-rbind="entries.employment.0.basicSalary"]').fill('0');
  await simPage.locator('[data-act="r-step"][data-id="payment"]').click();
  await simPage.locator('[data-rbind="payment.taxRegular"]').fill('2000');
  await simPage.locator('[data-act="r-step"][data-id="return"]').click();
  await simPage.locator('[data-act="r-sim-pay-success"]').click();
  assert.match(await simPage.locator('[data-er-sim-status]').innerText(), /Paid \(not yet submitted\)/);
  await simPage.locator('.r-steps [data-act="r-step"][data-id="payment"]').click();
  await simPage.locator('[data-rbind="payment.taxRegular"]').fill('3000');
  await simPage.locator('.r-steps [data-act="r-step"][data-id="return"]').click();
  assert.match(await simPage.locator('[data-er-sim-status]').innerText(), /Draft \(not paid\)/, 'changing net payable invalidates stale simulated payment');

  // Finding 2: Another Individual TIN (999988887777) in the SAME AY stays locked & blocked from /revised-return
  await simPage.goto(base + 'home');
  await simPage.locator('[data-er-account-context-card]').waitFor();
  await simPage.locator('#er-context-individual-tin').fill('999988887777');
  await simPage.locator('[data-er-choose-individual]').click();
  await simPage.waitForTimeout(80);
  assert.match(await simPage.locator('[data-er-desktop-primary-1]').innerText(), /Start Regular Return/, 'different Individual TIN in same AY keeps revision locked');
  assert.match(await simPage.locator('[data-er-individual-primary-return]').innerText(), /Start Regular Return/, 'different Individual TIN sidebar primary CTA stays Start Regular Return');
  await simPage.goto(base + 'revised-return');
  await simPage.waitForURL(/\/home/);

  // Switch to the submitted Individual TIN (333344445555) via Sign In: Dashboard flips primary button #1 to Apply for Revised Return and survives reload
  await simPage.locator('[data-er-switch-account]').click();
  await simPage.locator('#signin-tin').waitFor();
  await simPage.locator('#signin-tin').fill('333344445555');
  await simPage.getByRole('button', { name: 'Login', exact: true }).click();
  await simPage.waitForURL(/\/home$/);
  await simPage.locator('.er-dashboard').waitFor();
  await simPage.locator('[data-er-desktop-primary-1]').waitFor();
  assert.match(await simPage.locator('[data-er-desktop-primary-1]').innerText(), /Submit Revised Return/, 'full UI simulated submit unlocks Revised Return on Dashboard for exact matching TIN');
  await simPage.reload();
  await simPage.locator('[data-er-desktop-primary-1]').waitFor();
  assert.match(await simPage.locator('[data-er-desktop-primary-1]').innerText(), /Submit Revised Return/, 'unlocked state survives reload');

  // Gap B: Cross-taxpayer ?origKey= and tampered ?tin= deep links MUST redirect to /home even when active Individual is unlocked
  await simPage.evaluate(() => {
    const raw = localStorage.getItem('ereturn-simulated-payment-v1');
    const parsed = raw ? JSON.parse(raw) : { version: 1, records: {} };
    const otherKey = 'individual-regular::888877776666::2026-2027::orig-other-b';
    const nowIso = new Date().toISOString();
    parsed.records[otherKey] = {
      key: otherKey,
      context: 'individual-regular',
      entityId: '888877776666',
      entityName: 'Other Taxpayer B',
      assessmentYear: '2026-2027',
      returnId: 'orig-other-b',
      currency: 'BDT',
      amountDue: 4000,
      settledAmount: 4000,
      method: 'Card',
      transactionId: 'SIM-PAY-OTHER-B',
      paymentOutcome: 'success',
      paymentAtIso: nowIso,
      settledAmountFingerprint: 'BDT:4000.00',
      submissionStatus: 'submitted',
      submissionRef: 'SIM-SUB-OTHER-B',
      submittedAtIso: nowIso,
      immutableOriginalSnapshot: { assessment: { year: '2026-2027', taxpayerName: 'Other Taxpayer B', tin: '888877776666' }, entries: {} },
      attempts: [],
      updatedAtIso: nowIso,
    };
    localStorage.setItem('ereturn-simulated-payment-v1', JSON.stringify(parsed));
  });
  await simPage.goto(base + 'revised-return?year=2026-2027&origKey=individual-regular%3A%3A888877776666%3A%3A2026-2027%3A%3Aorig-other-b');
  await simPage.waitForURL(/\/home$/);
  await simPage.goto(base + 'revised-return?year=2026-2027&tin=888877776666&origKey=individual-regular%3A%3A333344445555%3A%3A2026-2027%3A%3Ae2e-sim-01');
  await simPage.waitForURL(/\/home$/);
  await simPage.locator('[data-er-desktop-primary-1]').waitFor();

  // Finding 3: Delete the mutable original draft in corporate-ereturn-regular-v2 BEFORE starting revision;
  // revision MUST still hydrate and copy directly from immutableOriginalSnapshot!
  await simPage.evaluate(() => {
    const raw = localStorage.getItem('corporate-ereturn-regular-v2');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.contexts) {
        delete parsed.contexts['individual|2026-2027|e2e-sim-01'];
        localStorage.setItem('corporate-ereturn-regular-v2', JSON.stringify(parsed));
      }
    }
  });

  // Exercise real Individual Revised Return immutable snapshot hydration & derived settlement (Finding 3 & 4 — NO manual liability estimate!)
  await simPage.locator('[data-er-desktop-primary-1]').click();
  await simPage.waitForURL(/\/revised-return/);
  await simPage.locator('#ind-orig-tin').waitFor();
  assert.equal(await simPage.locator('#ind-orig-tin').inputValue(), '333344445555', 'Revised Return prefills submitted original TIN from immutable snapshot');
  assert.match(await simPage.locator('#ind-orig-ref').inputValue(), /^SIM-SUB-/, 'Revised Return prefills submitted original ref');
  assert.equal(await simPage.locator('[data-er-submitted-originals-list]').count(), 1, 'Submitted Local Originals selector is rendered');
  assert.equal(await simPage.locator('[data-er-immutable-snapshot-banner]').count(), 1, 'Immutable snapshot banner confirms snapshot-backed seeding');
  await simPage.getByRole('button', { name: /Start Revision Draft/i }).click();
  await simPage.locator('#ind-rev-reason').waitFor();

  // Edit linked rvr-* copy -> verify Return View guard on rvr-* copy -> set lower tax (7500 - 2500 TDS = 5000 net payable)
  await simPage.getByRole('button', { name: /Edit full revision copy/i }).click();
  await simPage.waitForURL(/corporate-ereturn-interactive-prototype-rev10\.html.*draft=rvr-/);
  await simPage.locator('[data-act="r-step"][data-id="payment"]').click();
  await simPage.locator('[data-rbind="payment.taxRegular"]').fill('6300');
  assert.equal(await simPage.locator('[data-rbind="payment.grossTaxBeforeRebate"]').inputValue(), '7500');
  await simPage.locator('[data-act="r-step"][data-id="return"]').click();
  await simPage.locator('[data-er-sim-rev-copy-panel]').waitFor();
  assert.equal(await simPage.locator('[data-act="r-sim-pay-success"]').count(), 0, 'rvr-* linked copy never renders individual-regular settlement button');
  await simPage.locator('[data-er-sim-rev-copy-panel] [data-act="ct-return-revision"]').click();
  await simPage.waitForURL(/\/Corporate-eReturn\/revised-return\?revision=/);
  await simPage.locator('#ind-rev-reason').waitFor();
  await simPage.locator('#ind-rev-reason').fill('Updated bonus income after local submission');
  await simPage.locator('#ind-rev-supporting-docs').check();
  await simPage.getByRole('button', { name: /Review Before \/ After/i }).click();
  await simPage.locator('[data-er-rev-settlement-card]').waitFor();
  // Manual #er-rev-liability-est input MUST NOT exist (Finding 4)
  assert.equal(await simPage.locator('#er-rev-liability-est').count(), 0, 'manual revisedLiabilityEstimate override input is removed');
  assert.match(await simPage.locator('[data-er-rev-orig-settled]').innerText(), /7,500/, 'Original settled amount 7,500 displayed on Review');
  assert.match(await simPage.locator('[data-er-rev-derived-liability]').innerText(), /5,000/, 'Derived revised liability 5,000 read directly from amended rvr-* copy');
  assert.match(await simPage.locator('[data-er-rev-additional-due]').innerText(), /0/, 'Lower derived revised liability shows 0 additional payable');
  assert.match(await simPage.locator('[data-er-rev-lower-note]').innerText(), /No additional payment is due/i, 'Lower derived revised liability shows no additional payment due');

  // Amend the linked copy: regular 10,300 + SRO 1,200 - TDS 2,500 = 9,000 net; 1,500 additional.
  await simPage.getByRole('button', { name: /Edit Draft/i }).click();
  await simPage.locator('#ind-rev-reason').waitFor();
  await simPage.getByRole('button', { name: /Edit full revision copy/i }).click();
  await simPage.waitForURL(/corporate-ereturn-interactive-prototype-rev10\.html.*draft=rvr-/);
  await simPage.locator('.r-steps [data-act="r-step"][data-id="payment"]').click();
  await simPage.locator('[data-rbind="payment.taxRegular"]').fill('10300');
  await simPage.locator('[data-rbind="payment.taxRegular"]').dispatchEvent('change');
  await simPage.locator('.r-steps [data-act="r-step"][data-id="return"]').click();
  await simPage.locator('[data-er-sim-rev-copy-panel] [data-act="ct-return-revision"]').click();
  await simPage.waitForURL(/\/Corporate-eReturn\/revised-return\?revision=/);
  await simPage.locator('#ind-rev-reason').waitFor();
  await simPage.getByRole('button', { name: /Review Before \/ After/i }).click();
  await simPage.locator('[data-er-rev-settlement-card]').waitFor();
  assert.match(await simPage.locator('[data-er-rev-derived-liability]').innerText(), /9,000/, 'Derived revised liability updates to 9,000 via Rev10 taxRegular');
  assert.match(await simPage.locator('[data-er-rev-additional-due]').innerText(), /1,500/, 'Higher derived revised liability (9,000 - 7,500) shows 1,500 additional payable');
  await simPage.locator('[data-er-rev-sim-payment-btn]').click();
  const revPayDialog = simPage.locator('er-simulated-payment-dialog [role="dialog"]');
  await revPayDialog.waitFor();
  assert.match(await revPayDialog.innerText(), /1,500/, 'Payment dialog charges exact 1,500 derived additional payable');
  await revPayDialog.getByRole('button', { name: /Pay Now/i }).click();
  await revPayDialog.getByRole('button', { name: /Submit Revised Return/i }).click();
  await simPage.locator('[data-er-rev-settlement-card]').filter({ hasText: /SIM-SUB-/ }).waitFor({ timeout: 5000 });
  assert.match(await simPage.locator('[data-er-rev-settlement-card]').innerText(), /SIM-PAY-/, 'Revised settlement displays payment transaction ID');
  assert.match(await simPage.locator('[data-er-rev-settlement-card]').innerText(), /SIM-SUB-/, 'Revised settlement displays local submission ref');
  const postRevStore = await simPage.evaluate(() => JSON.parse(localStorage.getItem('ereturn-simulated-payment-v1') || '{}'));
  const origStillIntact = Object.values(postRevStore.records || {}).find((r) => r.returnId === 'e2e-sim-01');
  const revStored = Object.values(postRevStore.records || {}).find((r) => r.context === 'individual-revised' && r.entityId === '333344445555');
  assert.equal(origStillIntact?.settledAmount, 7500, 'Original settled record remains untouched at 7,500');
  assert.equal(origStillIntact?.submissionRef, savedRec?.submissionRef, 'Original submissionRef remains unchanged');
  assert.equal(revStored?.amountDue, 1500, 'Revised settlement record persisted exact 1,500 additional payable');
  assert.equal(revStored?.submissionStatus, 'submitted', 'Revised settlement record marked submitted locally');
  // Once the original is submitted, the primary action never falls back to a new original,
  // even when the single-revision limit prevents another amendment.
  await simPage.goto(base + 'home');
  await simPage.locator('[data-er-individual-primary-return]').waitFor();
  assert.match(await simPage.locator('[data-er-individual-primary-return]').innerText(), /Submit Revised Return/);
  await simPage.locator('[data-er-individual-primary-return]').click();
  assert.match(simPage.url(), /\/home$/);
  assert.equal(await simPage.locator('[data-er-start-new-individual]').count(), 0);


  // Route-level account separation: active Individual session cannot enter Corporate-only routes,
  // can access Individual-scoped Income Computation Sheet without corporate data, and sees Individual-only Tax Record
  for (const corpPath of ['businesses', 'audited-accounts']) {
    await simPage.goto(base + corpPath);
    await simPage.waitForURL(/\/home$/);
  }
  await simPage.goto(base + 'income-computation');
  await simPage.locator('er-income-computation-view').waitFor();
  const indIcText = await simPage.locator('er-income-computation-view').innerText();
  assert.doesNotMatch(indIcText, /Padma Manufacturing|Manage Business|Edit Income Statement/i, 'Individual Income Computation hides corporate entity and corporate Income Statement links');
  assert.match(indIcText, /Taxpayer Name:/i, 'Individual Income Computation labels Taxpayer Name');
  await simPage.goto(base + 'tax-record');
  await simPage.locator('[data-er-tax-record-individual-status]').waitFor();
  const indTaxRecordText = await simPage.locator('main').innerText();
  assert.doesNotMatch(indTaxRecordText, /Open Audited Accounts|Start new Audited Accounts|Audited Accounts Workspace|Padma Manufacturing/, 'Individual Tax Record hides corporate entity and corporate workspace links');
  assert.match(indTaxRecordText, /Submitted Return/, 'Individual Tax Record shows submitted Individual return');
  assert.doesNotMatch(indTaxRecordText, /Submitted Return \(Simulated\)|Sample documents/i, 'Individual Tax Record omits simulated/sample meta labels');
  assert.match(indTaxRecordText, /Revision unavailable/, 'Individual Tax Record marks already-revised original unavailable');
  assert.match(indTaxRecordText, /already been submitted/i, 'Individual Tax Record explains u/s 180(2) single-revision limit');
  assert.doesNotMatch(indTaxRecordText, /Open Revised Return/, 'Already-revised original does not advertise Open Revised Return');

  // Finding 5c: Vehicle Facility Provided blocks zero-due completion in Rev10 Return View; unchecking allows zero-due with no fake TX ID
  await simPage.goto(base + 'corporate-ereturn-interactive-prototype-rev10.html?context=individual&year=2026-2027&draft=e2e-zero-02#/regular');
  await simPage.locator('[data-rbind="assessment.taxpayerName"]').fill('Zero Due Person');
  await simPage.locator('[data-rbind="assessment.tin"]').fill('444455556666');
  for (const unused of ['rent', 'agriculture', 'business', 'capitalGain', 'financialAssets', 'otherSources']) {
    await simPage.locator(`input[data-rhead="${unused}"]`).uncheck();
  }
  await simPage.locator('input[data-rhead="employment"]').check();
  await simPage.locator('.r-steps [data-act="r-step"][data-id="income"]').click();
  await simPage.locator('[data-act="r-income"][data-id="employment"]').click();
  await simPage.locator('[data-act="r-add-entry"][data-id="employment"]').first().click();
  await simPage.locator('[data-rbind="entries.employment.0.officeName"]').fill('Zero Due Office');
  await simPage.locator('[data-rbind="entries.employment.0.basicSalary"]').fill('300000');
  await simPage.locator('input[data-rbind="entries.employment.0.nonCashVehicle"]').check();
  await simPage.locator('[data-er-vehicle-unknown-notice]').waitFor();
  await simPage.locator('.r-steps [data-act="r-step"][data-id="payment"]').click();
  await simPage.locator('[data-rbind="payment.taxRegular"]').fill('0');
  await simPage.locator('.r-steps [data-act="r-step"][data-id="return"]').click();
  await simPage.locator('[data-er-sim-unknown-warning]').waitFor();
  assert.equal(await simPage.locator('[data-act="r-sim-pay-zero"]').isDisabled(), true, 'unknown vehicle facility valuation disables Record Zero-Due');
  await simPage.locator('.r-steps [data-act="r-step"][data-id="income"]').click();
  await simPage.locator('input[data-rbind="entries.employment.0.nonCashVehicle"]').uncheck();
  await simPage.locator('.r-steps [data-act="r-step"][data-id="return"]').click();
  await simPage.locator('[data-act="r-sim-pay-zero"]').click();
  assert.match(await simPage.locator('[data-er-sim-status]').innerText(), /Zero-due recorded/);
  await simPage.locator('[data-act="r-sim-submit"]').click();
  const zeroRec = await simPage.evaluate(() => Object.values(JSON.parse(localStorage.getItem('ereturn-simulated-payment-v1') || '{}').records || {}).find((r) => r.returnId === 'e2e-zero-02'));
  assert.equal(zeroRec?.paymentOutcome, 'no-payment-due', 'zero-due outcome recorded');
  assert.equal(zeroRec?.transactionId, null, 'zero-due creates no fictitious payment transaction');

  // Finding 6: Corrupt simulated-payment storage is preserved untouched with explicit Archive & Reset recovery
  await simPage.evaluate(() => {
    localStorage.setItem('ereturn-simulated-payment-v1', '{corrupt-e2e-bytes');
  });
  await simPage.goto(base + 'home');
  await simPage.locator('[data-er-corrupt-payment-banner]').waitFor();
  assert.equal(
    await simPage.evaluate(() => localStorage.getItem('ereturn-simulated-payment-v1')),
    '{corrupt-e2e-bytes',
    'corrupt payment storage bytes preserved untouched on Dashboard load',
  );
  await simPage.locator('[data-er-recover-corrupt-payment]').click();
  await simPage.waitForTimeout(80);
  const backupCheck = await simPage.evaluate(() => {
    const keys = Object.keys(localStorage).filter((k) => k.startsWith('ereturn-simulated-payment-corrupt-backup-'));
    return { count: keys.length, preserved: keys.some((k) => localStorage.getItem(k) === '{corrupt-e2e-bytes') };
  });
  assert.equal(backupCheck.count >= 1 && backupCheck.preserved, true, 'explicit recovery archives exact corrupt bytes to backup key before reset');

  // Gap A: Signup persists Company TIN + Director TIN AND Individual TIN through completion modal, Dashboard, and reload
  await simPage.goto(base);
  await simPage.locator('.tp-service--lead').click();
  await simPage.getByRole('button', { name: 'I am not yet registered' }).click();
  await simPage.getByRole('dialog').getByRole('button', { name: 'Close notice' }).click();
  await simPage.locator('#signup-type-company').click();
  await simPage.getByRole('button', { name: 'Continue', exact: true }).click();
  await simPage.locator('#signup-company-tin').fill('777788889999');
  await simPage.locator('#signup-director-tin').fill('121234345656');
  await simPage.locator('#signup-mobile').fill('1711223344');
  await simPage.getByRole('button', { name: 'Verify', exact: true }).click();
  await simPage.getByPlaceholder('••••••').waitFor();
  await simPage.getByPlaceholder('••••••').fill('123456');
  await simPage.getByRole('button', { name: 'Confirm Registration', exact: true }).click();
  await simPage.locator('.tp-auth-modal[role="dialog"]').waitFor();
  await simPage.locator('.tp-auth-modal[role="dialog"]').getByRole('button', { name: 'Continue to dashboard', exact: true }).click();
  await simPage.waitForURL(/\/home$/);
  await simPage.locator('[data-er-company-tin]').waitFor();
  assert.match(await simPage.locator('[data-er-company-tin]').innerText(), /777788889999/, 'Gap A: Company signup persists Company TIN to Dashboard');
  assert.match(await simPage.locator('[data-er-director-tin]').innerText(), /121234345656/, 'Gap A: Company signup persists Director TIN to Dashboard');
  await simPage.reload();
  await simPage.locator('[data-er-company-tin]').waitFor();
  assert.match(await simPage.locator('[data-er-company-tin]').innerText(), /777788889999/, 'Gap A: Company TIN survives reload');
  assert.match(await simPage.locator('[data-er-director-tin]').innerText(), /121234345656/, 'Gap A: Director TIN survives reload');

  // Switch Account clears active session and Individual signup persists 12-digit Individual TIN through completion modal, Dashboard, and reload
  await simPage.locator('[data-er-switch-account]').click();
  await simPage.waitForURL(/\/sign-in/);
  await simPage.goto(base);
  await simPage.locator('.tp-service--lead').click();
  await simPage.getByRole('button', { name: 'I am not yet registered' }).click();
  await simPage.getByRole('dialog').getByRole('button', { name: 'Close notice' }).click();
  await simPage.locator('#signup-type-individual').click();
  await simPage.getByRole('button', { name: 'Continue', exact: true }).click();
  await simPage.locator('#signup-tin').fill('656543432121');
  await simPage.locator('#signup-mobile').fill('1811223344');
  await simPage.getByRole('button', { name: 'Verify', exact: true }).click();
  await simPage.getByPlaceholder('••••••').waitFor();
  await simPage.getByPlaceholder('••••••').fill('654321');
  await simPage.getByRole('button', { name: 'Confirm Registration', exact: true }).click();
  await simPage.locator('.tp-auth-modal[role="dialog"]').waitFor();
  await simPage.locator('.tp-auth-modal[role="dialog"]').getByRole('button', { name: 'Continue to dashboard', exact: true }).click();
  await simPage.waitForURL(/\/home$/);
  await simPage.locator('.er-dashboard').waitFor();
  const indSignupSession = await simPage.evaluate(() => JSON.parse(localStorage.getItem('ereturn-account-session-v1') || '{}'));
  assert.equal(indSignupSession.accountType, 'individual', 'Gap A: Individual signup persists accountType=individual');
  assert.equal(indSignupSession.taxpayerTin, '656543432121', 'Gap A: Individual signup persists 12-digit taxpayerTin');
  await simPage.reload();
  await simPage.locator('.er-dashboard').waitFor();
  assert.match(await simPage.locator('.er-dashboard').innerText(), /656543432121/, 'Gap A: Individual TIN persists on Dashboard after reload');

  // Non-destructive Individual head/toggle round-trip (Cancel keeps active; Confirm excludes & preserves across reload; re-enable restores)
  await simPage.goto(base + 'corporate-ereturn-interactive-prototype-rev10.html?context=individual&year=2026-2027&draft=e2e-nondestruct-04#/regular');
  await simPage.getByRole('heading', { name: 'Assessment information', exact: true }).waitFor();
  await simPage.locator('[data-rbind="assessment.taxpayerName"]').fill('Preserve Toggle User');
  await simPage.locator('[data-rbind="assessment.tin"]').fill('787865654343');
  await simPage.locator('input[data-rhead="employment"]').check();
  await simPage.locator('input[data-rhead="financialAssets"]').check();
  await simPage.locator('[data-act="r-step"][data-id="income"]').click();
  await simPage.locator('[data-act="r-income"][data-id="employment"]').click();
  await simPage.locator('[data-act="r-add-entry"][data-id="employment"]').first().click();
  await simPage.locator('[data-rbind="entries.employment.0.basicSalary"]').fill('420000');
  await simPage.locator('[data-rbind="entries.employment.0.basicSalary"]').dispatchEvent('change');
  await simPage.locator('[data-act="ext-add-source"][data-id="employment|0"]').click();
  await simPage.locator('[data-rbind="entries.employment.0.ledgerClaims.0.draft.authority"]').fill('Preserve Org');
  await simPage.locator('[data-rbind="entries.employment.0.ledgerClaims.0.draft.documentType"]').selectOption('Certificate');
  await simPage.locator('[data-rbind="entries.employment.0.ledgerClaims.0.draft.reference"]').fill('CERT-KEEP-01');
  await simPage.locator('[data-rbind="entries.employment.0.ledgerClaims.0.draft.date"]').fill('2026-06-15');
  await simPage.locator('[data-rbind="entries.employment.0.ledgerClaims.0.draft.documentAmount"]').fill('3500');
  await simPage.locator('[data-rbind="entries.employment.0.ledgerClaims.0.draft.amount"]').fill('3500');
  await simPage.locator('[data-act="ext-save-source"][data-id="employment|0|0"]').click();
  await simPage.locator('[data-ext-source-summary]').waitFor();
  assert.match(await simPage.locator('[data-ext-source-summary]').innerText(), /Saved documents:\s*1.*3,500/);
  await simPage.locator('[data-act="r-step"][data-id="payment"]').click();
  await simPage.locator('[data-rbind="payment.taxRegular"]').fill('0');

  await simPage.locator('[data-act="r-step"][data-id="assessment"]').click();
  await simPage.locator('input[data-rhead="employment"]').click();
  await simPage.locator('#r-confirm-modal-backdrop').waitFor();
  const toggleDialogText = await simPage.locator('#r-confirm-modal-backdrop').innerText();
  assert.match(toggleDialogText, /exclude and hide/i, 'confirm dialog truthfully states data is excluded & hidden');
  assert.equal(/\b(delete|clear|remove)\b/i.test(toggleDialogText), false, 'confirm dialog does not claim deletion');
  await simPage.locator('#r-confirm-cancel-btn').click();
  assert.equal(await simPage.locator('input[data-rhead="employment"]').isChecked(), true, 'Cancel keeps employment head checked');

  await simPage.locator('input[data-rhead="employment"]').click();
  await simPage.locator('#r-confirm-ok-btn').click();
  await simPage.waitForTimeout(60);
  assert.equal(await simPage.locator('input[data-rhead="employment"]').isChecked(), false, 'Hide & uncheck sets employment unchecked');
  assert.equal(await simPage.evaluate(() => rPaymentTotals().isStale), true, 'changing active income marks previously entered manual tax stale');
  await simPage.locator('[data-act="r-step"][data-id="payment"]').click();
  await simPage.locator('[data-rbind="payment.taxRegular"]').fill('0');

  // Verify Ledger and Return View exclude CERT-KEEP-01 and 420,000 while storage retains them intact
  await simPage.locator('[data-act="r-step"][data-id="ledger"]').click();
  assert.equal((await simPage.locator('.ledger-table').innerText()).includes('CERT-KEEP-01'), false, 'Ledger hides claim of unchecked head');
  await simPage.locator('[data-act="r-step"][data-id="return"]').click();
  assert.equal((await simPage.locator('.main-pane').innerText()).includes('4,20,000'), false, 'Return View excludes unchecked head subtotal');

  // Switch taxable = No (Confirm) -> Yes -> reload -> re-check employment -> verify 420,000 + CERT-KEEP-01 restored 100%
  await simPage.locator('.r-steps [data-act="r-step"][data-id="assessment"]').click();
  await simPage.locator('input[data-rbind="assessment.taxable"][value="No"]').click();
  await simPage.locator('#r-confirm-modal-backdrop').waitFor();
  assert.match(await simPage.locator('#r-confirm-modal-backdrop').innerText(), /exclude and hide/i, 'taxable-no dialog truthfully states exclusion without deletion');
  await simPage.locator('#r-confirm-ok-btn').click();
  await simPage.locator('input[data-rhead="financialAssets"]').waitFor({ state: 'visible' });
  await simPage.locator('input[data-rbind="assessment.taxable"][value="Yes"]').check();
  assert.equal(await simPage.locator('input[data-rhead="financialAssets"]').isChecked(), true, 'taxable No -> Yes preserves financialAssets check state');
  await simPage.reload();
  await simPage.locator('input[data-rhead="employment"]').check();
  assert.equal(await simPage.evaluate(() => rPaymentTotals().isStale), true, 'restoring income marks previously entered manual tax stale again');
  await simPage.locator('[data-act="r-step"][data-id="payment"]').click();
  await simPage.locator('[data-rbind="payment.taxRegular"]').fill('0');
  await simPage.locator('[data-act="r-step"][data-id="ledger"]').click();
  const restoredLedger = await simPage.locator('.ledger-table').innerText();
  assert.equal(restoredLedger.includes('CERT-KEEP-01'), true, 're-checking head restores saved source-tax claim in Ledger after reload');
  assert.equal(restoredLedger.includes('3,500'), true, 're-checking head restores exact claimed TDS amount');
  await simPage.locator('[data-act="r-step"][data-id="return"]').click();
  assert.equal((await simPage.locator('.main-pane').innerText()).includes('4,20,000'), true, 're-checking head restores 4,20,000 declared income in Return View');

  assert.deepEqual(simErrors, [], 'No pageerrors across Suite 20 simulated payment E2E checks');
  await simCtx.close();

  // 21. Individual Revised Return — Supplementary Taxable Sources (Firm 40k -> 80k), Separate Foreign Tax Paid & Tax-Exempt Income
  const supCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const supPage = await supCtx.newPage();
  const supErrors = [];
  supPage.on('pageerror', (error) => supErrors.push(error.message));

  await supPage.addInitScript(() => {
    if (localStorage.getItem('__suite21_seeded') === '1') {
      return;
    }
    localStorage.setItem('__suite21_seeded', '1');
    const nowIso = new Date().toISOString();
    localStorage.setItem('ereturn-account-session-v1', JSON.stringify({
      version: 1,
      accountType: 'individual',
      taxpayerName: 'Kamrul Hasan',
      taxpayerTin: '667788990011',
      updatedAtIso: nowIso,
    }));
    const origKey = 'individual-regular::667788990011::2026-2027::orig-sup-01';
    localStorage.setItem('ereturn-simulated-payment-v1', JSON.stringify({
      version: 1,
      records: {
        [origKey]: {
          key: origKey,
          context: 'individual-regular',
          entityId: '667788990011',
          entityName: 'Kamrul Hasan',
          assessmentYear: '2026-2027',
          returnId: 'orig-sup-01',
          currency: 'BDT',
          amountDue: 10500,
          settledAmount: 10500,
          method: 'Card',
          transactionId: 'SIM-PAY-SUP-ORIG',
          paymentOutcome: 'success',
          paymentAtIso: nowIso,
          settledAmountFingerprint: 'BDT:10500.00',
          submissionStatus: 'submitted',
          submissionRef: 'SIM-SUB-SUP-ORIG',
          submittedAtIso: nowIso,
          immutableOriginalSnapshot: {
            assessment: {
              year: '2026-2027',
              taxpayerName: 'Kamrul Hasan',
              tin: '667788990011',
              resident: 'Resident',
              taxable: 'Yes',
              exempt: 'Yes',
              heads: ['employment'],
              firm: true,
              foreign: true,
            },
            entries: {
              employment: [{ employerName: 'Delta Employer Ltd.', basicSalary: 600000, tds: 1000 }],
              firm: [{ firmName: 'Delta Partners', shareOfIncome: 40000, tds: 500 }],
              foreign: [{ country: 'United Kingdom', grossForeignIncome: 50000, foreignTaxPaid: 6000 }],
              exempt: [{ type: 'Income from Old Home', grossIncome: 25000, relatedExpenses: 5000 }],
            },
            payment: {
              taxRegular: 12000,
            },
          },
          attempts: [],
          updatedAtIso: nowIso,
        },
      },
    }));
  });

  await supPage.goto(base + 'revised-return?year=2026-2027&tin=667788990011&origKey=' + encodeURIComponent('individual-regular::667788990011::2026-2027::orig-sup-01'));
  await supPage.locator('#ind-orig-sup-firm').waitFor();
  assert.equal(await supPage.locator('#ind-orig-sup-firm').inputValue(), '40000', 'Step 1 hydrates original Firm income');
  assert.equal(await supPage.locator('#ind-orig-sup-foreign').inputValue(), '50000', 'Step 1 hydrates original Foreign income');
  assert.equal(await supPage.locator('#ind-orig-exempt').inputValue(), '20000', 'Step 1 hydrates separate Tax-Exempt income');
  assert.equal(await supPage.locator('#ind-orig-foreign-tax').inputValue(), '6000', 'Step 1 hydrates separate Foreign Tax Paid');
  assert.equal(await supPage.locator('#ind-orig-tds').inputValue(), '1500', 'Step 1 keeps domestic TDS separate from Foreign Tax Paid');

  await supPage.getByRole('button', { name: /Start Revision Draft/i }).click();
  await supPage.locator('#ind-rev-reason').waitFor();
  await supPage.locator('#ind-rev-reason').fill('Revised Partner of a Firm share, foreign tax paid, and old-home exempt net income.');
  await supPage.getByRole('button', { name: /Save Draft/i }).click();
  await supPage.waitForTimeout(80);

  // Open linked rvr-* copy and edit Firm (40,000 -> 80,000), Foreign Tax Paid (6,000 -> 8,500), Exempt (25k-5k -> 35k-5k = 30k), taxRegular (12,000 -> 15,000)
  await supPage.getByRole('button', { name: /Edit full revision copy/i }).click();
  await supPage.waitForURL(/corporate-ereturn-interactive-prototype-rev10\.html.*draft=rvr-/);
  await supPage.locator('.r-steps [data-act="r-step"][data-id="income"]').click();
  await supPage.locator('[data-act="r-income"][data-id="firm"]').click();
  await supPage.locator('[data-rbind="entries.firm.0.shareOfIncome"]').fill('80000');
  await supPage.locator('[data-rbind="entries.firm.0.shareOfIncome"]').dispatchEvent('change');
  await supPage.locator('[data-act="r-income"][data-id="foreign"]').click();
  await supPage.locator('[data-rbind="entries.foreign.0.foreignTaxPaid"]').fill('8500');
  await supPage.locator('[data-rbind="entries.foreign.0.foreignTaxPaid"]').dispatchEvent('change');
  await supPage.locator('[data-act="r-income"][data-id="exempt"]').click();
  await supPage.locator('[data-rbind="entries.exempt.0.grossIncome"]').fill('35000');
  await supPage.locator('[data-rbind="entries.exempt.0.grossIncome"]').dispatchEvent('change');
  await supPage.locator('.r-steps [data-act="r-step"][data-id="payment"]').click();
  await supPage.locator('[data-rbind="payment.taxRegular"]').fill('15000');
  await supPage.locator('[data-rbind="payment.taxRegular"]').dispatchEvent('change');
  await supPage.locator('.r-steps [data-act="r-step"][data-id="return"]').click();
  await supPage.locator('[data-er-sim-rev-copy-panel] [data-act="ct-return-revision"]').click();
  await supPage.waitForURL(/\/Corporate-eReturn\/revised-return\?revision=/);

  await supPage.locator('#ind-rev-reason').waitFor();
  assert.equal(await supPage.locator('input[aria-label="Partner of a Firm revised amount"]').inputValue(), '80000', 'Auto-refresh loads updated Firm 80,000');
  assert.equal(await supPage.locator('#ind-am-foreign-tax').inputValue(), '8500', 'Auto-refresh loads updated Foreign Tax Paid 8,500');
  assert.equal(await supPage.locator('#ind-am-exempt').inputValue(), '30000', 'Auto-refresh loads updated Tax-Exempt income 30,000');
  assert.equal(await supPage.locator('#ind-am-tds').inputValue(), '1500', 'Domestic TDS remains unchanged at 1,500');
  await supPage.reload();
  await supPage.locator('#ind-rev-reason').waitFor();
  assert.equal(await supPage.locator('input[aria-label="Partner of a Firm revised amount"]').inputValue(), '80000', 'Updated Firm amount persists across reload');

  await supPage.getByRole('button', { name: /Review Before \/ After/i }).click();
  await supPage.locator('[data-er-rev-taxable-total-row]').waitFor();
  const taxableFooterText = await supPage.locator('[data-er-rev-taxable-total-row]').innerText();
  const exemptFooterText = await supPage.locator('[data-er-rev-exempt-total-row]').innerText();
  assert.match(taxableFooterText, /6,90,000.*7,30,000.*\+.*40,000/, 'Taxable declared total goes 6,90,000 -> 7,30,000 (+40,000) excluding Exempt');
  assert.match(exemptFooterText, /20,000.*30,000.*\+.*10,000/, 'Exempt income stays separate 20k -> 30k (+10k)');
  assert.match(await supPage.locator('[data-er-rev-additional-due]').innerText(), /3,000/, 'Additional payable derives exact 3,000 (13,500 - 10,500)');

  // Settle additional 3,000 -> edit linked copy taxRegular to 16,000 -> verify mutable revision settlement invalidates cleanly while original remains intact
  await supPage.locator('[data-er-rev-sim-payment-btn]').click();
  const supPayDlg = supPage.locator('er-simulated-payment-dialog [role="dialog"]');
  await supPayDlg.waitFor();
  await supPayDlg.getByRole('button', { name: /Pay Now/i }).click();
  await supPayDlg.getByRole('button', { name: /Close/i }).first().click();
  await supPage.getByRole('button', { name: /Edit Draft/i }).click();
  await supPage.getByRole('button', { name: /Edit full revision copy/i }).click();
  await supPage.waitForURL(/corporate-ereturn-interactive-prototype-rev10\.html.*draft=rvr-/);
  await supPage.locator('.r-steps [data-act="r-step"][data-id="payment"]').click();
  await supPage.locator('[data-rbind="payment.taxRegular"]').fill('16000');
  await supPage.locator('[data-rbind="payment.taxRegular"]').dispatchEvent('change');
  await supPage.locator('.r-steps [data-act="r-step"][data-id="return"]').click();
  await supPage.locator('[data-er-sim-rev-copy-panel] [data-act="ct-return-revision"]').click();
  await supPage.waitForURL(/\/Corporate-eReturn\/revised-return\?revision=/);
  await supPage.getByRole('button', { name: /Review Before \/ After/i }).click();
  await supPage.locator('[data-er-rev-settlement-card]').waitFor();
  assert.match(await supPage.locator('[data-er-rev-additional-due]').innerText(), /4,000/, 'Additional payable updates to 4,000 (14,500 - 10,500)');
  const supStoreCheck = await supPage.evaluate(() => JSON.parse(localStorage.getItem('ereturn-simulated-payment-v1') || '{}'));
  const origSupRec = Object.values(supStoreCheck.records || {}).find((r) => r.returnId === 'orig-sup-01');
  const revSupRec = Object.values(supStoreCheck.records || {}).find((r) => r.context === 'individual-revised' && r.entityId === '667788990011');
  assert.equal(origSupRec?.submissionStatus, 'submitted', 'Original submitted status stays intact');
  assert.equal(origSupRec?.settledAmount, 10500, 'Original settled amount stays intact at 10,500');
  assert.equal(revSupRec?.paymentOutcome, 'none', 'Stale mutable revision settlement invalidates to none when due changes');

  assert.deepEqual(supErrors, [], 'No pageerrors across Suite 21 supplementary revised-return E2E checks');
  await supCtx.close();

  // 22. Individual Reduced-Rate Salary (97,000 taxable / 7,600 exempt) -> Linked Revision -> 112,000 / 9,000 + Settlement Lifecycle
  const sroCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const sroPage = await sroCtx.newPage();
  const sroErrors = [];
  sroPage.on('pageerror', (error) => sroErrors.push(error.message));

  await sroPage.addInitScript(() => {
    if (localStorage.getItem('__suite22_seeded') === '1') {
      return;
    }
    localStorage.setItem('__suite22_seeded', '1');
    const nowIso = new Date().toISOString();
    localStorage.setItem('ereturn-account-session-v1', JSON.stringify({
      version: 1,
      accountType: 'individual',
      taxpayerName: 'Tariq Mahmud',
      taxpayerTin: '556677889900',
      updatedAtIso: nowIso,
    }));
    const origKey = 'individual-regular::556677889900::2026-2027::orig-sro-01';
    localStorage.setItem('ereturn-simulated-payment-v1', JSON.stringify({
      version: 1,
      records: {
        [origKey]: {
          key: origKey,
          context: 'individual-regular',
          entityId: '556677889900',
          entityName: 'Tariq Mahmud',
          assessmentYear: '2026-2027',
          returnId: 'orig-sro-01',
          currency: 'BDT',
          amountDue: 800,
          settledAmount: 800,
          method: 'Card',
          transactionId: 'SIM-PAY-SRO-ORIG',
          paymentOutcome: 'success',
          paymentAtIso: nowIso,
          settledAmountFingerprint: 'BDT:800.00',
          submissionStatus: 'submitted',
          submissionRef: 'SIM-SUB-SRO-ORIG',
          submittedAtIso: nowIso,
          immutableOriginalSnapshot: {
            assessment: {
              year: '2026-2027',
              taxpayerName: 'Tariq Mahmud',
              tin: '556677889900',
              resident: 'Resident',
              taxable: 'Yes',
              exempt: 'No',
              heads: ['employment'],
            },
            entries: {
              employment: [
                {
                  type: 'Salary Subject to Reduced Tax Rate',
                  employerName: 'SRO Tech Ltd',
                  taxableIncome: 97000,
                  exemptIncome: 7600,
                  applicableTax: 1200,
                  tds: 400,
                },
              ],
            },
            payment: {
              taxRegular: 0,
              taxSro: 1200,
            },
          },
          attempts: [],
          updatedAtIso: nowIso,
        },
      },
    }));
  });

  await sroPage.goto(
    base +
      'revised-return?year=2026-2027&tin=556677889900&origKey=' +
      encodeURIComponent('individual-regular::556677889900::2026-2027::orig-sro-01'),
  );
  await sroPage.locator('#ind-orig-head-employment').waitFor();
  assert.equal(await sroPage.locator('#ind-orig-head-employment').inputValue(), '97000', 'Step 1 separates 97,000 taxable Employment without mixing 7,600 exempt');
  assert.equal(await sroPage.locator('#ind-orig-exempt').inputValue(), '7600', 'Step 1 rolls 7,600 reduced-rate salary exemption into separate Tax-Exempt field');
  assert.equal(await sroPage.locator('#ind-orig-tds').inputValue(), '400', 'Step 1 hydrates TDS = 400');

  await sroPage.getByRole('button', { name: /Start Revision Draft/i }).click();
  await sroPage.locator('#ind-rev-reason').waitFor();
  assert.equal(await sroPage.locator('input[aria-label="Income from Employment revised amount"]').inputValue(), '97000');
  assert.equal(await sroPage.locator('#ind-am-exempt').inputValue(), '7600');
  assert.equal(await sroPage.locator('input[aria-label="Income from Employment revised amount"]').evaluate((el) => el.readOnly), true);
  assert.equal(await sroPage.locator('#ind-am-exempt').evaluate((el) => el.readOnly), true);

  await sroPage.locator('#ind-rev-reason').fill('Updated SRO reduced-rate salary and exemption schedule.');
  await sroPage.locator('#ind-rev-supporting-docs').check();
  await sroPage.getByRole('button', { name: /Edit full revision copy/i }).click();
  await sroPage.waitForURL(/corporate-ereturn-interactive-prototype-rev10\.html.*draft=rvr-/);
  await sroPage.locator('.r-steps [data-act="r-step"][data-id="income"]').click();
  await sroPage.locator('[data-act="r-income"][data-id="employment"]').click();
  assert.equal(await sroPage.locator('[data-r-exempt-total]').innerText(), '7,600', 'Rev10 shows separate 7,600 exempt subtotal even when assessment.exempt=No');
  assert.equal(await sroPage.locator('[data-r-taxable-total]').innerText(), '97,000', 'Rev10 shows 97,000 taxable subtotal');
  assert.equal(await sroPage.locator('[data-r-declared-total]').innerText(), '1,04,600', 'Rev10 shows 1,04,600 total declared income');

  await sroPage.locator('[data-rbind="entries.employment.0.taxableIncome"]').fill('112000');
  await sroPage.locator('[data-rbind="entries.employment.0.taxableIncome"]').dispatchEvent('change');
  await sroPage.locator('[data-rbind="entries.employment.0.exemptIncome"]').fill('9000');
  await sroPage.locator('[data-rbind="entries.employment.0.exemptIncome"]').dispatchEvent('change');
  await sroPage.locator('[data-rbind="entries.employment.0.applicableTax"]').fill('1700');
  await sroPage.locator('.r-steps [data-act="r-step"][data-id="payment"]').click();
  await sroPage.locator('[data-rbind="payment.taxRegular"]').fill('0');
  await sroPage.locator('[data-rbind="payment.taxSro"]').fill('1700');
  await sroPage.locator('.r-steps [data-act="r-step"][data-id="return"]').click();
  assert.match(await sroPage.locator('.r-return-grid').innerText(), /Tax-exempt income subtotal[\s\S]*9,000/, 'Rev10 Return View shows 9,000 separate exempt subtotal');
  await sroPage.locator('[data-er-sim-rev-copy-panel] [data-act="ct-return-revision"]').click();
  await sroPage.waitForURL(/\/Corporate-eReturn\/revised-return\?revision=/);

  await sroPage.locator('#ind-rev-reason').waitFor();
  assert.equal(await sroPage.locator('input[aria-label="Income from Employment revised amount"]').inputValue(), '112000', 'Step 2 auto-syncs updated 112,000 taxable Employment');
  assert.equal(await sroPage.locator('#ind-am-exempt').inputValue(), '9000', 'Step 2 auto-syncs updated 9,000 separate Exempt');
  await sroPage.getByRole('button', { name: /Review Before \/ After/i }).click();
  await sroPage.locator('[data-er-rev-taxable-total-row]').waitFor();
  assert.match(await sroPage.locator('[data-er-rev-taxable-total-row]').innerText(), /97,000.*1,12,000.*\+.*15,000/, 'Review shows 97,000 -> 1,12,000 (+15,000) taxable without mixing exempt');
  assert.match(await sroPage.locator('[data-er-rev-exempt-total-row]').innerText(), /7,600.*9,000.*\+.*1,400/, 'Review shows 7,600 -> 9,000 (+1,400) exempt separately');
  assert.match(await sroPage.locator('[data-er-rev-additional-due]').innerText(), /500/, 'Additional payable derives exact 500 (1,300 - 800)');

  // Exercise Cancel -> Fail -> Success -> Submit locally, then verify immutable original untouched
  await sroPage.locator('[data-er-rev-sim-payment-btn]').click();
  const sroPayDlg = sroPage.locator('er-simulated-payment-dialog [role="dialog"]');
  await sroPayDlg.waitFor();
  await sroPayDlg.getByRole('button', { name: /Cancel Payment/i }).click();
  await sroPage.locator('[data-er-rev-sim-payment-btn]').click();
  await sroPayDlg.waitFor();
  await sroPayDlg.getByRole('button', { name: /Payment Failed/i }).click();
  await sroPayDlg.getByRole('button', { name: /Pay Now/i }).click();
  await sroPayDlg.getByRole('button', { name: /Submit Revised Return/i }).click();
  await sroPayDlg.getByRole('button', { name: /Close/i }).first().click();
  await sroPage.getByRole('heading', { name: /Revision Review Confirmed/i }).waitFor();

  const finalCheck = await sroPage.evaluate(() => JSON.parse(localStorage.getItem('ereturn-simulated-payment-v1') || '{}'));
  const origFinal = Object.values(finalCheck.records || {}).find((r) => r.returnId === 'orig-sro-01');
  const revFinal = Object.values(finalCheck.records || {}).find((r) => r.context === 'individual-revised' && r.entityId === '556677889900');
  assert.equal(origFinal?.submissionStatus, 'submitted');
  assert.equal(origFinal?.settledAmount, 800);
  assert.equal(origFinal?.immutableOriginalSnapshot?.entries?.employment?.[0]?.taxableIncome, 97000);
  assert.equal(origFinal?.immutableOriginalSnapshot?.entries?.employment?.[0]?.exemptIncome, 7600);
  assert.equal(revFinal?.submissionStatus, 'submitted');
  assert.equal(revFinal?.settledAmount, 500);

  assert.deepEqual(sroErrors, [], 'No pageerrors across Suite 22 reduced-rate salary revised-return E2E checks');
  await sroCtx.close();

  // 23. Unified Workspace Header/Footer, Dedicated Businesses Menu, Audited Accounts Flow,
  // Read-Only Assessment Detail Drawer, and 3-Option Close Dialog
  const s23Ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const s23Page = await s23Ctx.newPage();
  const s23Errors = [];
  s23Page.on('pageerror', (error) => s23Errors.push(error.message));

  // Sign in as Company via TIN-click dropdown
  await s23Page.goto(base + '#/sign-in');
  await s23Page.locator('#signin-tin').click();
  await s23Page.locator('[data-er-signin-tin-dropdown] [role="option"]', { hasText: /Company/i }).click();
  await s23Page.getByRole('button', { name: 'Login', exact: true }).click();
  await s23Page.waitForURL(/\/home/);

  // Dedicated Businesses sidebar menu item is visible for Company accounts
  const bizNavItem = s23Page.locator('aside .er-v13-nav-item', { hasText: /^Businesses$/ });
  await bizNavItem.waitFor();
  await bizNavItem.click();
  await s23Page.waitForURL(/\/businesses$/);
  await s23Page.getByRole('heading', { name: /^Businesses$/ }).waitFor();

  // Add a new business, edit it, and start Audited Accounts directly from the single business card
  await s23Page.getByRole('button', { name: /Add Business/i }).first().click();
  await s23Page.locator('#er-biz-name').fill('Jamuna Agro Processing Ltd.');
  await s23Page.locator('er-business-form').getByRole('checkbox', { name: 'Trading', exact: true }).check();
  await s23Page.locator('er-business-form').getByRole('button', { name: /Save Business/i }).click();
  const jamunaCard = s23Page.locator('.er-biz-card', { hasText: 'Jamuna Agro Processing Ltd.' });
  await jamunaCard.waitFor();
  await jamunaCard.getByRole('button', { name: /^Edit Jamuna Agro Processing Ltd\.$/ }).click();
  await s23Page.locator('#er-biz-name').fill('Jamuna Agro Foods Ltd.');
  await s23Page.locator('er-business-form').getByRole('button', { name: /Save Changes/i }).click();
  const editedCard = s23Page.locator('.er-biz-card', { hasText: 'Jamuna Agro Foods Ltd.' });
  await editedCard.waitFor();
  await editedCard.locator('[data-er-start-audit-for-biz] button').click();
  await s23Page.waitForURL(/\/regular-return\?start=assessment/);

  // Guided Audited Accounts flow: Dashboard Audited Accounts button -> Business selection -> Audit start -> Regular flow
  await s23Page.goto(base + 'home');
  await s23Page.locator('[data-er-desktop-primary-2]').click();
  await s23Page.waitForURL(/\/businesses\?flow=audited-accounts/);
  await s23Page.locator('[data-er-audit-selection-flow]').waitFor();
  const padmaAuditCard = s23Page.locator('.er-biz-card', { hasText: 'Padma Textiles Ltd.' });
  await padmaAuditCard.locator('[data-er-start-audit-for-biz] button').click();
  await s23Page.waitForURL(/\/regular-return/);

  // Complete Audit Start (Assessment) -> lands in Audited Accounts regular flow
  await completeCorporateAssessmentModal(s23Page, /^Manufacturing/);
  await s23Page.waitForURL(/\/audited-accounts/);

  // Verify reusable 3-option Close Dialog on [x] inside Audited Accounts
  await s23Page.locator('er-workspace-header .er-ws-close-btn').click();
  const auditCloseDlg = s23Page.locator('[data-er-workspace-close-dialog]');
  await auditCloseDlg.waitFor();
  await auditCloseDlg.locator('[data-er-close-option="save-and-exit"]').waitFor();
  await auditCloseDlg.locator('[data-er-close-option="exit-without-saving"]').waitFor();
  await auditCloseDlg.locator('[data-er-close-option="restart-work"]').waitFor();
  await auditCloseDlg.locator('[data-er-close-option="cancel"]').click();
  await auditCloseDlg.waitFor({ state: 'detached', timeout: 5000 });
  assert.equal(await auditCloseDlg.count(), 0, 'Keep working closes Audited Accounts close dialog');

  // Sign in as Individual via TIN-click dropdown: Businesses menu must NOT appear in sidebar
  await s23Page.goto(base + '#/sign-in');
  await s23Page.locator('#signin-tin').click();
  await s23Page.locator('[data-er-signin-tin-dropdown] [role="option"]', { hasText: /Individual/i }).click();
  await s23Page.getByRole('button', { name: 'Login', exact: true }).click();
  await s23Page.waitForURL(/\/home/);
  assert.equal(await s23Page.locator('aside .er-v13-nav-item', { hasText: /^Businesses$/ }).count(), 0, 'Individual sidebar hides Businesses menu');

  // Open Individual Regular eReturn via 3-step progressive Tax Assessment Modal -> lands on rev10.html
  await s23Page.locator('[data-er-desktop-primary-1]').click();
  await completeIndividualAssessmentModal(s23Page);
  await s23Page.waitForURL(/corporate-ereturn-interactive-prototype-rev10\.html\?context=individual/);
  await s23Page.locator('.er-ws-unified-head').waitFor();
  assert.equal(await s23Page.locator('.er-ws-unified-head [data-act="r-new-draft"]').count(), 0, 'No Start new clutter in unified header');
  assert.equal(await s23Page.locator('.er-ws-unified-head [data-act="r-clear-start-new"]').count(), 0, 'No Clear & start new clutter in unified header');
  assert.equal(await s23Page.locator('.er-ws-unified-head .er-ws-back-btn').count(), 1, 'Unified header renders Return to Dashboard pill on left');
  assert.equal(await s23Page.locator('.er-ws-unified-head [data-act="r-close-dialog"]').count(), 1, 'Unified header renders single close [x] button on right');
  assert.equal(await s23Page.locator('.er-ws-unified-foot .er-ws-action-btn--save').count(), 1, 'Unified footer renders Save draft pill on left');
  assert.equal(await s23Page.locator('.er-ws-unified-foot .er-ws-foot-btn--next').count(), 1, 'Unified footer renders primary Continue pill on right');

  // Switch back to Assessment step, fill taxpayer name and save draft first, then make an unsaved edit to test Exit without saving rollback
  await s23Page.locator('[data-act="r-step"][data-id="assessment"]').click();
  await s23Page.locator('input[data-rbind="assessment.taxpayerName"]').fill('Nasim Rahman');
  await s23Page.locator('input[data-rbind="assessment.taxpayerName"]').dispatchEvent('change');
  await s23Page.locator('.er-ws-unified-foot [data-act="r-save"]').click();
  await s23Page.waitForTimeout(80);

  // Click middle header section -> Read-Only Assessment Detail Drawer opens with zero editable controls and Edit buttons
  await s23Page.locator('[data-act="r-open-assessment-drawer"]').click();
  const assessDrawer = s23Page.locator('[data-er-assessment-readonly-drawer]');
  await assessDrawer.waitFor();
  assert.equal(await assessDrawer.locator('input, select, textarea').count(), 0, 'Assessment Detail Drawer is strictly read-only');
  assert.match(await assessDrawer.innerText(), /Nasim Rahman/, 'Assessment Detail Drawer displays live taxpayer name');
  assert.match(await assessDrawer.innerText(), /Assessment information/i, 'Assessment Detail Drawer shows title');
  await assessDrawer.locator('[data-act="r-close-assessment-drawer"]').first().click();
  assert.equal(await s23Page.locator('[data-er-assessment-readonly-drawer]').count(), 0, 'Close button dismisses Assessment Detail Drawer');

  // Make an unsaved edit, open [x] Close Dialog, click Exit without saving -> rolls back unsaved edit and returns to Dashboard
  await s23Page.locator('input[data-rbind="assessment.taxpayerName"]').fill('Unsaved Temporary Name');
  await s23Page.locator('input[data-rbind="assessment.taxpayerName"]').dispatchEvent('change');
  await s23Page.locator('[data-act="r-close-dialog"]').click();
  const revCloseDlg = s23Page.locator('#r-close-dialog-backdrop');
  await revCloseDlg.waitFor();
  await revCloseDlg.locator('[data-act="r-close-save-exit"]').waitFor();
  await revCloseDlg.locator('[data-act="r-close-discard-exit"]').waitFor();
  await revCloseDlg.locator('[data-act="r-close-restart"]').waitFor();
  await revCloseDlg.locator('[data-act="r-close-discard-exit"]').click();
  await s23Page.waitForURL(/\/home/);

  // Reopen Individual Regular eReturn and verify unsaved edit was discarded while saved name persisted
  await s23Page.locator('[data-er-desktop-primary-1]').click();
  await completeIndividualAssessmentModal(s23Page);
  await s23Page.waitForURL(/corporate-ereturn-interactive-prototype-rev10\.html\?context=individual/);
  await s23Page.locator('[data-act="r-step"][data-id="assessment"]').click();
  await s23Page.locator('input[data-rbind="assessment.taxpayerName"]').waitFor();
  assert.equal(await s23Page.locator('input[data-rbind="assessment.taxpayerName"]').inputValue(), 'Nasim Rahman', 'Exit without saving restores last saved session baseline');

  assert.deepEqual(s23Errors, [], 'No pageerrors across Suite 23 unified header/footer, Businesses, Assessment drawer, and Close Dialog checks');
  await s23Ctx.close();

  // Suite 24: Rev12 P1–P6 end-to-end browser verification
  const s24Ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const s24Page = await s24Ctx.newPage();
  const s24Errors = [];
  s24Page.on('pageerror', (e) => s24Errors.push(e.message));

  // Sign in as Individual TIN 482910374652
  await s24Page.goto(base + '#/sign-in');
  await s24Page.locator('#signin-tin').waitFor();
  await s24Page.locator('#signin-tin').fill('482910374652');
  await s24Page.getByRole('button', { name: 'Login', exact: true }).click();
  await s24Page.waitForURL(/\/home$/);
  await s24Page.locator('.er-dashboard').waitFor();

  // P6 Lean Individual Home + logo rendered
  assert.equal(await s24Page.locator('[data-er-desktop-primary-2]').count(), 0, 'P6: no duplicate Tax Record button on Individual Home');
  assert.equal(await s24Page.locator('[data-er-desktop-primary-1].btn-primary').count(), 1, 'P6: single blue primary CTA on Individual Home');
  const logoOk = await s24Page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('img')).filter((i) => i.src.includes('ereturn-logo'));
    return imgs.length > 0 && imgs.every((i) => i.complete && i.naturalWidth > 0);
  });
  assert.equal(logoOk, true, 'Tracked ereturn-logo.svg renders with naturalWidth > 0');

  // P2 Individual Profile isolation (zero corporate CFO / Padma Textiles leakage on demo TIN, and zero Nasim Rahman on another Individual TIN)
  await s24Page.goto(base + 'profile');
  await s24Page.locator('er-profile-view').waitFor();
  const indProfText = await s24Page.locator('er-profile-view').innerText();
  assert.doesNotMatch(indProfText, /Chief Financial Officer|padmatextiles|Padma Textiles/i, 'P2: Demo Individual profile has zero corporate CFO/company leakage');
  assert.equal(await s24Page.locator('#prof-designation').count(), 0, 'P2: Individual profile hides corporate designation field');
  // Switch temporarily to another Individual TIN to verify zero Nasim Rahman default leakage
  await s24Page.evaluate(() => {
    const raw = localStorage.getItem('ereturn-account-session-v1');
    localStorage.setItem('__s24_saved_sess', raw || '');
    localStorage.setItem('ereturn-account-session-v1', JSON.stringify({ version: 1, accountType: 'individual', taxpayerTin: '777788889999', updatedAtIso: '2027-01-01T12:00:00.000Z' }));
  });
  await s24Page.reload();
  await s24Page.locator('er-profile-view').waitFor();
  const otherIndProfText = await s24Page.locator('er-profile-view').innerText();
  assert.doesNotMatch(otherIndProfText, /Nasim Rahman|Chief Financial Officer|padmatextiles/i, 'P2: Non-demo Individual profile has zero Nasim Rahman or corporate leakage');
  assert.match(otherIndProfText, /777788889999/, 'P2: Non-demo Individual profile reflects active TIN');
  await s24Page.evaluate(() => {
    localStorage.setItem('ereturn-account-session-v1', localStorage.getItem('__s24_saved_sess') || '');
    localStorage.removeItem('__s24_saved_sess');
  });
  await s24Page.reload();
  await s24Page.locator('er-profile-view').waitFor();

  // P5 Payment & Transaction History keyboard-accessible expand button + aria-expanded + live 600k/5k/4.5k/3.5k proof -> Edit at source
  await s24Page.evaluate(() => {
    localStorage.setItem('corporate-ereturn-regular-v2', JSON.stringify({
      version: 2,
      contexts: {
        'individual|2026-2027|d-s24': {
          assessment: {
            tin: '482910374652',
            taxpayerName: 'Farhana Karim',
            from: '2025-01-01',
            to: '2025-12-31',
            taxable: 'Yes',
            heads: ['employment', 'business'],
          },
          entries: {
            employment: [
              {
                type: 'Private Service',
                employerName: 'Dhaka Tech Ltd',
                basicSalary: 600000,
                tds: 5000,
                ledgerAvailable: 3500,
                ledgerClaims: [
                  {
                    saved: {
                      sourceType: 'Private Service',
                      authority: 'Dhaka Tech Ltd',
                      documentType: 'Certificate',
                      reference: 'CERT-S24-3500',
                      date: '2025-12-15',
                      documentAmount: 4500,
                      amount: 4500,
                    },
                  },
                ],
              },
            ],
            business: [
              {
                businessCategory: 'Regular Business Income',
                businessName: 'Karim Studio',
                turnover: 500000,
                costOfGoodsSold: 500000,
              },
            ],
          },
          updatedAt: '2027-01-01T12:00:00.000Z',
        },
      },
    }));
  });

  // Verify Rev10 Tax & Payment recognizes 3,500 (not 5,000 or 8,500)
  await s24Page.goto(base + 'corporate-ereturn-interactive-prototype-rev10.html?context=individual&year=2026-2027&draft=d-s24#/regular');
  await s24Page.locator('[data-act="r-step"][data-id="payment"]').click();
  await s24Page.locator('.r-workspace').waitFor();
  const rev10PayText = await s24Page.locator('.r-workspace').innerText();
  assert.match(rev10PayText, /3,500/, 'P5: Rev10 Tax & Payment recognizes 3,500 capped certificate credit');

  // Verify standalone Payment & Transaction History shows current draft (3,500 included, 5,000 excluded) + keyboard Enter + Edit at source + historical read-only
  await s24Page.goto(base + 'payment-transaction-history');
  await s24Page.locator('[data-er-payment-history-page]').waitFor();
  // Historical row expanded via keyboard Enter has NO Edit at source link (read-only)
  const histExpandBtn = s24Page.locator('[data-er-register-expand^="hist:"]').first();
  await histExpandBtn.waitFor();
  assert.equal(await histExpandBtn.getAttribute('aria-expanded'), 'false', 'P5: expand button starts collapsed');
  await histExpandBtn.focus();
  await s24Page.keyboard.press('Enter');
  await s24Page.locator('.er-pth-detail').first().waitFor();
  assert.equal(await histExpandBtn.getAttribute('aria-expanded'), 'true', 'P5: Enter key expands row and updates aria-expanded');
  assert.equal(await s24Page.locator('[data-er-pth-edit-source]').count(), 0, 'P5: Historical row is read-only without Edit at source link');

  // Filter to Current draft -> verify 3,500 included, 5,000 excluded, keyboard Enter expand -> Edit at source opens Rev10 Employment draft
  await s24Page.locator('button[aria-label*="Filter"]').click();
  await s24Page.locator('[data-er-pth-status-filter]').selectOption('draft');
  const pthDraftText = await s24Page.locator('[data-er-payment-history-page]').innerText();
  assert.match(pthDraftText, /3,500/, 'P5: Standalone PTH includes 3,500 current draft certificate credit');
  assert.match(pthDraftText, /Replaced by detailed claims/i, 'P5: Standalone PTH marks replaced 5,000 declaration excluded');
  const draftExpandBtn = s24Page.locator('[data-er-register-expand]').first();
  await draftExpandBtn.waitFor();
  await draftExpandBtn.focus();
  await s24Page.keyboard.press('Enter');
  await s24Page.locator('[data-er-pth-edit-source]').first().waitFor();
  const editHref = await s24Page.locator('[data-er-pth-edit-source]').first().getAttribute('href');
  assert.match(editHref || '', /draft=d-s24.*head=employment|head=employment.*draft=d-s24/, 'P5: Edit at source links to exact draft and employment head');
  await s24Page.locator('[data-er-pth-edit-source]').first().click();
  await s24Page.waitForURL(/corporate-ereturn-interactive-prototype-rev10\.html.*draft=d-s24/);

  // P3 & P4 Individual ICS provenance (current -> changed -> re-sync -> changed -> keep manual -> removed -> clear) + Appendix 10 Draft -> Complete
  await s24Page.goto(base + 'income-computation');
  await s24Page.locator('er-income-computation-view').waitFor();
  assert.match(await s24Page.locator('[data-er-ic-taxpayer-name]').innerText(), /FARHANA KARIM/i, 'P3/P4: ICS taxpayer name aligns with active Individual draft');
  await s24Page.locator('[data-er-ic-sync-individual] button').click();
  await s24Page.locator('[data-er-ic-source-status="current"]').waitFor();
  // Mutate underlying draft turnover -> stale warning appears on reload, Re-sync restores current
  await s24Page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('corporate-ereturn-regular-v2'));
    raw.contexts['individual|2026-2027|d-s24'].entries.business[0].turnover = 900000;
    localStorage.setItem('corporate-ereturn-regular-v2', JSON.stringify(raw));
  });
  await s24Page.reload();
  await s24Page.locator('[data-er-ic-source-stale="changed"]').waitFor();
  assert.equal(await s24Page.locator('[data-er-ic-sync-individual]').count(), 0, 'P3: No duplicate top Sync button while stale alert shows Re-sync');
  await s24Page.locator('[data-er-ic-resync-individual]').click();
  await s24Page.locator('[data-er-ic-source-status="current"]').waitFor();
  // Mutate again -> Keep as manual entry -> manual-retained
  await s24Page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('corporate-ereturn-regular-v2'));
    raw.contexts['individual|2026-2027|d-s24'].entries.business[0].turnover = 500000;
    localStorage.setItem('corporate-ereturn-regular-v2', JSON.stringify(raw));
  });
  await s24Page.reload();
  await s24Page.locator('[data-er-ic-source-stale="changed"]').waitFor();
  await s24Page.locator('[data-er-ic-keep-manual]').click();
  await s24Page.locator('[data-er-ic-source-status="manual-retained"]').waitFor();
  // Re-sync cleanly before testing removed source -> Clear synced amounts
  await s24Page.locator('[data-er-ic-sync-individual] button').click();
  await s24Page.locator('[data-er-ic-source-status="current"]').waitFor();
  // Now test removed source -> Clear synced amounts
  await s24Page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('corporate-ereturn-regular-v2'));
    raw.contexts['individual|2026-2027|d-s24'].assessment.heads = ['employment'];
    raw.contexts['individual|2026-2027|d-s24'].entries.business = [];
    localStorage.setItem('corporate-ereturn-regular-v2', JSON.stringify(raw));
  });
  await s24Page.reload();
  await s24Page.locator('[data-er-ic-source-stale="removed"]').waitFor();
  await s24Page.locator('[data-er-ic-clear-synced]').click();
  await s24Page.waitForTimeout(100);
  assert.equal(await s24Page.locator('[data-er-ic-source-stale]').count(), 0, 'P3: Clear synced amounts clears removed stale warning');

  // Restore business head for Appendix 10 checks (Business = 0, Salary = 600,000 -> Total Income = 600,000)
  await s24Page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('corporate-ereturn-regular-v2'));
    raw.contexts['individual|2026-2027|d-s24'].assessment.heads = ['employment', 'business'];
    raw.contexts['individual|2026-2027|d-s24'].entries.business = [
      { businessCategory: 'Regular Business Income', businessName: 'Karim Studio', turnover: 500000, costOfGoodsSold: 500000 },
    ];
    localStorage.setItem('corporate-ereturn-regular-v2', JSON.stringify(raw));
  });
  await s24Page.reload();
  await s24Page.locator('[data-er-ic-sync-individual] button').click();
  await s24Page.locator('[data-er-ic-source-status="current"]').waitFor();

  // P4 Appendix 10 view without professional details -> Draft banner + disabled Print + distinct Total Income 600,000 + Bangla notice
  await s24Page.getByRole('tab', { name: 'Appendix 10 certificate', exact: true }).click();
  await s24Page.locator('[data-er-cert-draft-warning]').waitFor();
  assert.equal(await s24Page.locator('[data-er-cert-print-btn] button').isDisabled(), true, 'P4: Appendix 10 Print disabled until professional details completed');
  assert.match(await s24Page.locator('[data-er-cert-business-income]').innerText(), /0/, 'P4: Business income shows 0');
  assert.match(await s24Page.locator('[data-er-cert-total-income]').innerText(), /6,00,000|600,000/, 'P4: Total income includes non-business salary 600,000');
  await s24Page.getByRole('button', { name: 'Bangla', exact: true }).click();
  await s24Page.locator('er-appendix-10-certificate').getByText(/Bangla certificate unavailable/i).waitFor();
  assert.match(await s24Page.locator('er-appendix-10-certificate').innerText(), /Bangla certificate unavailable/i, 'P4/LUI-042: Bangla tab displays honest unavailable notice');
  await s24Page.getByRole('button', { name: 'English', exact: true }).click();
  await s24Page.locator('[data-er-cert-taxpayer-name]').waitFor();

  // Fill professional details on ICS -> Appendix 10 unlocks Print and removes DRAFT warning
  await s24Page.getByRole('tab', { name: 'Income computation sheet', exact: true }).click();
  await s24Page.locator('#er-ic-prof-name').fill('Md. Rahman FCA');
  await s24Page.locator('#er-ic-prof-designation').selectOption('Chartered Accountant');
  await s24Page.locator('#er-ic-prof-member').fill('CA-12345');
  await s24Page.getByRole('tab', { name: 'Appendix 10 certificate', exact: true }).click();
  await s24Page.locator('[data-er-cert-taxpayer-name]').waitFor();
  await s24Page.locator('[data-er-cert-draft-warning]').waitFor({ state: 'hidden' });
  assert.equal(await s24Page.locator('[data-er-cert-draft-warning]').count(), 0, 'P4: DRAFT warning clears once professional details are complete');
  assert.equal(await s24Page.locator('[data-er-cert-print-btn] button').isDisabled(), false, 'P4: Appendix 10 Print enabled once professional details are complete');

  // EN/BN language check + Mobile 390x844 zero-overflow check on Home & Payment History
  await s24Page.goto(base + 'payment-transaction-history');
  await s24Page.locator('[data-er-payment-history-page]').waitFor();
  await s24Page.locator('button[aria-label="Switch language to Bangla"]').first().click();
  await s24Page.locator('h1', { hasText: /পেমেন্ট ও লেনদেন ইতিহাস/ }).first().waitFor();
  assert.match(await s24Page.locator('h1').first().innerText(), /পেমেন্ট ও লেনদেন ইতিহাস/, 'Section 8: Payment & Transaction History renders Bangla heading');
  await s24Page.locator('button[aria-label="Switch language to English"]').first().click();
  await s24Page.locator('h1', { hasText: /Payment & Transaction History/ }).first().waitFor();
  await s24Page.setViewportSize({ width: 390, height: 844 });
  await s24Page.waitForTimeout(100);
  const pthMobileOverflow = await s24Page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2);
  assert.equal(pthMobileOverflow, true, 'Section 8: Payment & Transaction History has zero horizontal overflow at 390px mobile');
  await s24Page.goto(base + 'home');
  await s24Page.locator('.er-dashboard').waitFor();
  const homeMobileOverflow = await s24Page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2);
  assert.equal(homeMobileOverflow, true, 'Section 8: Individual Home has zero horizontal overflow at 390px mobile');
  await s24Page.setViewportSize({ width: 1440, height: 900 });

  // P1 Negative readiness in Rev10: blank active head fails readiness and Fix jumps directly to offending head
  await s24Page.goto(base + 'corporate-ereturn-interactive-prototype-rev10.html?context=individual&year=2026-2027&draft=d-p1-neg&new=1#/regular');
  await s24Page.locator('[data-act="r-step"][data-id="return"]').click();
  await s24Page.locator('.r-readiness-card').waitFor();
  const retText = await s24Page.locator('.r-readiness-card').innerText();
  assert.match(retText, /NEEDS ATTENTION/i, 'P1: Blank active head fails review readiness instead of 6/6');
  assert.equal(await s24Page.locator('[data-act="r-confirm-local"]').isDisabled(), true, 'P1: Confirm review disabled while stages need attention');
  await s24Page.locator('[data-act="r-fix-stage"][data-id^="income|"]').first().click();
  await s24Page.waitForTimeout(80);
  await s24Page.locator('[data-act="r-income"]').first().waitFor();

  // R14-01 Rendered Loss Set-Off Contract: Rev10 Regular + Linked Revised Return block active excess loss and unblock cleanly on fix
  await s24Page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('corporate-ereturn-regular-v2') || '{"version":2,"contexts":{}}');
    const bizCtx = {
      assessment: {
        scheme: 'Self',
        year: '2026-2027',
        period: 'July-June',
        from: '2025-07-01',
        to: '2026-06-30',
        resident: 'Resident',
        location: 'Dhaka North City Corporation',
        taxable: 'Yes',
        heads: ['business'],
        exempt: 'No',
        investmentRebateClaim: 'No',
        donation6: 'No',
        tin: '482910374652',
        taxpayerName: 'Farhana Karim',
      },
      entries: {
        business: [
          { businessCategory: 'Regular Business Income', businessName: 'Karim Trade', turnover: 800000, costOfGoodsSold: 300000 },
        ],
      },
      lossSetOff: {
        business: { broughtForward: 1000, setOffCurrentYear: 1001 },
      },
      payment: { taxRegular: 10000 },
      updatedAt: '2027-01-01T12:00:00.000Z',
    };
    raw.contexts['individual|2026-2027|d-r14-loss'] = bizCtx;
    localStorage.setItem('corporate-ereturn-regular-v2', JSON.stringify(raw));
  });
  await s24Page.goto(base + 'corporate-ereturn-interactive-prototype-rev10.html?context=individual&year=2026-2027&draft=d-r14-loss#/regular');
  // Stage-navigation gate must block advancing past Income to Return View while active loss set-off exceeds cap
  await s24Page.locator('[data-act="r-step"][data-id="return"]').click();
  await s24Page.waitForTimeout(100);
  assert.equal(await s24Page.locator('.r-readiness-card').count(), 0, 'R14-01: Rev10 blocks advancing to Return View while active loss set-off exceeds available loss');
  await s24Page.locator('[data-act="r-step"][data-id="income"]').click();
  await s24Page.locator('#r-loss-err-business').waitFor();
  assert.match(await s24Page.locator('#r-loss-err-business').innerText(), /exceeds available loss/i, 'R14-01: Income step displays inline excess loss error for active business head');
  assert.equal(await s24Page.locator('[data-rbind="lossSetOff.business.setOffCurrentYear"]').getAttribute('aria-invalid'), 'true', 'R14-01: Excess set-off input sets aria-invalid="true"');
  await s24Page.locator('[data-rbind="lossSetOff.business.setOffCurrentYear"]').fill('1000');
  await s24Page.waitForTimeout(80);
  assert.equal(await s24Page.locator('[data-rbind="lossSetOff.business.setOffCurrentYear"]').getAttribute('aria-invalid'), 'false', 'R14-01: Valid set-off clears aria-invalid');
  await s24Page.locator('[data-act="r-step"][data-id="return"]').click();
  await s24Page.locator('.r-readiness-card').waitFor();
  assert.doesNotMatch(await s24Page.locator('.r-readiness-card').innerText(), /cannot exceed available loss/i, 'R14-01: Fixing business set-off to 1000 unlocks Return View cleanly');

  assert.deepEqual(s24Errors, [], 'No pageerrors across Suite 24 Rev12/Rev14 checks');
  await s24Ctx.close();

  console.log('Browser acceptance passed for desktop and mobile.');
} finally {
  await browser?.close();
  server.close();
}
