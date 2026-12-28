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
    if (message.type() === 'error') entryErrors.push(`console: ${message.text()}`);
  });
  entryPage.on('requestfailed', (request) => {
    if (request.url().startsWith(base)) {
      entryErrors.push(`request failed: ${request.url()} (${request.failure()?.errorText ?? 'unknown'})`);
    }
  });
  await entryPage.goto(base);
  await entryPage.getByRole('heading', { name: 'Taxpayer Services', exact: true }).waitFor();
  assert.equal(await entryPage.locator('er-app-shell').count(), 0);
  assert.match(await entryPage.locator('.tp-hero-image').getAttribute('src'), /parliament_hero_banner_1798392643278\.jpg$/);
  assert.deepEqual(
    await entryPage.locator('.tp-service-title').allTextContents().then((titles) => titles.map((title) => title.trim())),
    ['eReturn', 'ReturnVerify / PSR', 'eTIN', 'TRMS', 'eTaxPayment (eTDS)', 'eTaxService'],
  );
  await entryPage.getByRole('button', { name: 'Switch language to Bengali' }).click();
  assert.deepEqual(
    await entryPage.locator('.tp-service-title').allTextContents().then((titles) => titles.map((title) => title.trim())),
    ['ই-রিটার্ন', 'রিটার্ন যাচাই / পিএসআর', 'ই-টিআইএন', 'টিআরএমএস', 'ই-ট্যাক্স পেমেন্ট (ই-টিডিএস)', 'ই-ট্যাক্স সার্ভিস'],
  );
  await entryPage.getByRole('button', { name: 'Switch language to English' }).click();
  await entryPage.locator('.tp-service--lead').click();
  await entryPage.getByRole('dialog', { name: 'Are you registered in eReturn System?' }).waitFor();
  await entryPage.getByRole('button', { name: 'I am already registered' }).click();
  await entryPage.getByRole('heading', { name: 'Welcome back', exact: true }).waitFor();
  assert.equal(await entryPage.locator('.tp-showcase').isVisible(), true);
  assert.equal(await entryPage.locator('.tp-showcase-points').count(), 0);
  assert.equal(await entryPage.getByRole('button', { name: 'Previous slide' }).count(), 0);
  assert.equal(await entryPage.locator('.tp-carousel-dot').count(), 3);
  assert.equal(await entryPage.locator('.tp-back-link').count(), 0);
  assert.deepEqual(
    await entryPage.locator('.tp-showcase').evaluate((panel) => {
      const rect = panel.getBoundingClientRect();
      return [Math.round(rect.width), Math.round(rect.height)];
    }),
    [576, 657],
  );
  assert.equal(await entryPage.locator('.tp-auth-nbr-mark').evaluate((button) => button.tagName), 'BUTTON');
  assert.equal(await entryPage.locator('#signin-tin').getAttribute('placeholder'), ' ');
  assert.equal(await entryPage.locator('#signin-tin').evaluate((input) => getComputedStyle(input).height), '54px');
  await entryPage.locator('.tp-auth-nbr-mark').click();
  await entryPage.getByRole('heading', { name: 'Taxpayer Services', exact: true }).waitFor();
  await entryPage.locator('.tp-service--lead').click();
  await entryPage.getByRole('dialog', { name: 'Are you registered in eReturn System?' }).waitFor();
  await entryPage.getByRole('button', { name: 'I am already registered' }).click();
  await entryPage.getByRole('heading', { name: 'Welcome back', exact: true }).waitFor();
  await entryPage.getByRole('button', { name: 'Sign in', exact: true }).click();
  await entryPage.waitForURL(/\/home$/);
  await entryPage.locator('er-app-shell').waitFor();
  await entryPage.locator('.er-dashboard').waitFor();
  assert.deepEqual(entryErrors, []);

  await entryPage.goto(base);
  await entryPage.locator('.tp-service--lead').click();
  await entryPage.getByRole('button', { name: 'I am not yet registered' }).click();
  await entryPage.getByRole('heading', { name: 'Sign Up', exact: true }).waitFor();
  await entryPage.getByRole('dialog').getByRole('button', { name: 'Close notice' }).click();
  await entryPage.locator('#signup-tin').fill('123456789012');
  await entryPage.locator('#signup-mobile').fill('1712345678');
  await entryPage.getByRole('button', { name: 'Verify', exact: true }).click();
  await entryPage.locator('.tp-otp-notice').getByText('Enter the 6-digit OTP sent to +880 1712345678.', { exact: true }).waitFor();
  assert.equal(await entryPage.locator('.tp-prototype-note').count(), 0);
  await entryPage.locator('#signup-otp').fill('123456');
  await entryPage.getByRole('button', { name: 'Confirm Registration', exact: true }).click();
  await entryPage.getByRole('button', { name: 'Continue to dashboard', exact: true }).click();
  await entryPage.waitForURL(/\/home$/);
  await entryPage.locator('.er-dashboard').waitFor();
  const registrationStorage = await entryPage.evaluate(() => Object.values(localStorage).join('\n'));
  assert.equal(registrationStorage.includes('123456789012'), false);
  assert.equal(registrationStorage.includes('1712345678'), false);
  assert.deepEqual(entryErrors, []);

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
  await entryPage.getByRole('tab', { name: 'Company' }).click();
  await entryPage.locator('#signup-company-tin').fill('123456789012');
  await entryPage.locator('#signup-director-tin').fill('210987654321');
  await entryPage.locator('#signup-mobile').fill('1812345678');
  await entryPage.getByRole('button', { name: 'Verify', exact: true }).click();
  await entryPage.locator('#signup-otp').fill('654321');
  await entryPage.getByRole('button', { name: 'Confirm Registration', exact: true }).click();
  await entryPage.getByRole('button', { name: 'Continue to dashboard', exact: true }).click();
  await entryPage.waitForURL(/\/home$/);
  await entryPage.locator('.er-dashboard').waitFor();
  const companyRegistrationStorage = await entryPage.evaluate(() => Object.values(localStorage).join('\n'));
  assert.equal(companyRegistrationStorage.includes('210987654321'), false);
  assert.equal(companyRegistrationStorage.includes('1812345678'), false);
  assert.deepEqual(entryErrors, []);
  await entryContext.close();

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
  await cashAfterReload.waitFor({ state: 'visible' });
  assert.match(await cashAfterReload.innerText(), /100/);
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
  await auditPage.getByRole('button', { name: "Back to Auditor's Report", exact: true }).waitFor();
  assert.deepEqual(auditErrors, []);
  await auditContext.close();

  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mobilePage = await mobile.newPage();
  await mobilePage.goto(base + 'audited-accounts?tab=notes');
  await mobilePage.getByRole('heading', { name: 'Assessment information', exact: true }).waitFor();
  await mobilePage.getByRole('button', { name: 'Cancel', exact: true }).click();
  await mobilePage.goto(base + 'corporate-ereturn-interactive-prototype-rev10.html#/regular');
  await mobilePage.getByRole('heading', { name: 'Assessment information', exact: true }).waitFor();
  const mobileRev10HeadHeight = await mobilePage.locator('.r-workspace .work-head-inner').evaluate((el) => el.getBoundingClientRect().height);
  assert.equal(mobileRev10HeadHeight > 0 && mobileRev10HeadHeight <= 80, true, `Rev10 mobile header should remain compact (got ${mobileRev10HeadHeight}px)`);
  assert.equal(await mobilePage.getByText('Step 1 of 7', { exact: true }).count(), 1);
  assert.equal(await mobilePage.locator('.r-steps [data-act="r-step"]').count(), 7);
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

  console.log('Browser acceptance passed for desktop and mobile.');
} finally {
  await browser?.close();
  server.close();
}
