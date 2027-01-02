import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { chromium } from 'playwright-core';

const root = resolve('dist');
const prefix = '/Corporate-eReturn/';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };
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
const base = 'http://127.0.0.1:' + server.address().port + prefix;
const executablePath = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => p && existsSync(p));
let browser;
try {
  if (!executablePath) throw new Error('Set CHROME_PATH to an installed Chrome or Chromium executable.');
  browser = await chromium.launch({ executablePath, headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(base + '#/sign-in');
  await page.locator('#signin-tin').fill('482910374652');
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await page.waitForURL(/\/home$/);
  const storage = 'corporate-ereturn-regular-v2';
  await page.evaluate((storage) => {
    localStorage.setItem(storage, JSON.stringify({
      version: 2,
      contexts: {
        'individual|2026-2027|d-language-test': {
          assessment: { tin: '482910374652', taxpayerName: 'Localization Test Taxpayer', year: '2026-2027' },
          lastStep: 'income', updatedAt: '2027-01-01T06:30:00.000Z', updatedAtLabel: 'Saved at 12:30 PM',
        },
        'individual|2026-2027|d-other-taxpayer': {
          assessment: { tin: '777788889999', taxpayerName: 'Other Taxpayer', year: '2026-2027' },
          lastStep: 'rebate',
        },
      },
    }));
  }, storage);
  const raw = await page.evaluate((storage) => localStorage.getItem(storage), storage);
  await page.reload();
  const card = page.locator('[data-er-recent-work]');
  const row = card.locator('[data-er-recent-item]');
  await row.waitFor();
  assert.equal(await row.count(), 1, 'Only the active TIN draft is visible');
  assert.match(await row.innerText(), /Localization Test Taxpayer/);
  assert.match(await row.innerText(), /Stage: Income/);
  await page.getByRole('button', { name: 'Switch language to Bangla' }).first().click();
  await card.getByRole('heading', { name: 'সংরক্ষিত খসড়া' }).waitFor();
  assert.match(await row.innerText(), /ধাপ: আয়/);
  assert.match(await row.innerText(), /টিআইএন 482910374652/);
  assert.match(await row.innerText(), /খসড়া/);
  assert.match(await row.innerText(), /হালনাগাদ/);
  assert.doesNotMatch(await card.innerText(), /Stage: Income|Other Taxpayer|Clear recent list|Delete draft|Clear & start new|\bResume\b/);
  await row.getByRole('button', { name: 'খসড়া মুছুন', exact: true }).click();
  const dialog = page.getByRole('alertdialog');
  await dialog.waitFor();
  assert.match(await dialog.innerText(), /খসড়া মুছুন.*Localization Test Taxpayer/s);
  assert.match(await dialog.innerText(), /অন্য ব্যক্তিগত খসড়া/);
  await dialog.getByRole('button', { name: 'বাতিল', exact: true }).click();
  await dialog.waitFor({ state: 'detached' });
  await row.getByRole('button', { name: 'মুছে নতুন করে শুরু করুন', exact: true }).click();
  await dialog.waitFor();
  await dialog.getByRole('button', { name: 'বাতিল', exact: true }).click();
  await dialog.waitFor({ state: 'detached' });
  await card.getByRole('button', { name: 'সাম্প্রতিক তালিকা পরিষ্কার করুন', exact: true }).click();
  await card.locator('[data-er-recent-hidden-empty]').waitFor();
  assert.equal(await row.count(), 0, 'Hiding is not deletion');
  await card.getByRole('button', { name: 'সংরক্ষিত খসড়া দেখুন (1)', exact: true }).click();
  await row.waitFor();
  assert.equal(await page.evaluate((storage) => localStorage.getItem(storage), storage), raw);
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), 'Bangla draft list fits mobile');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole('button', { name: 'Switch language to English' }).first().click();
  await card.getByRole('heading', { name: 'Saved drafts', exact: true }).waitFor();
  assert.match(await row.innerText(), /Stage: Income/);
  assert.equal(await page.evaluate((storage) => localStorage.getItem(storage), storage), raw);
  assert.deepEqual(errors, []);
  await context.close();
  console.log('Individual draft localization acceptance PASS: EN/BN, scoped draft metadata, confirmation cancellation, hide/restore without data mutation, mobile overflow.');
} finally {
  if (browser) await browser.close();
  await new Promise((done) => server.close(done));
}
