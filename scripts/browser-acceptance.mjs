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
  '.png': 'image/png', '.ico': 'image/x-icon',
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
const executablePath = [process.env.CHROME_PATH, '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => p && existsSync(p));
if (!executablePath) throw new Error('Set CHROME_PATH to an installed Chrome or Chromium executable.');

let browser;
try {
  browser = await chromium.launch({ executablePath, headless: true });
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
  await page.getByRole('button', { name: /Next: Income computation sheet/i }).click();
  await page.getByRole('button', { name: /Next: Appendix 10/i }).click();
  await page.locator('header').getByRole('button', { name: 'Return to Dashboard', exact: true }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByText('Step 10 of 10', { exact: true }).waitFor();
  assert.deepEqual(errors, []);
  await context.close();

  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mobilePage = await mobile.newPage();
  await mobilePage.goto(base + 'audited-accounts?tab=notes');
  await mobilePage.getByRole('heading', { name: 'Assessment information', exact: true }).waitFor();
  await mobilePage.getByRole('button', { name: 'Cancel', exact: true }).click();
  await mobile.close();
  console.log('Browser acceptance passed for desktop and mobile.');
} finally {
  await browser?.close();
  server.close();
}
