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
    const payment = { environmentalSurcharge:17, advanceTax:999, refundAdjustment:999,
      ledgerItems:[['importSource',60],['vehicleSource',70],['otherSource',80],['aitCar',11],['ait154',12],['aitImport',13],['returnPayment',14],['refund',15],['carry',16],['environment',99]]
        .map(([kind,amount])=>({kind,saved:{reference:'TEST-'+kind,date:'2026-06-30',amount,documentAmount:amount}})) };
    localStorage.setItem(storage,JSON.stringify({version:2,contexts:{
      'individual|2026-2027|d-ledger-menu':{
        assessment:{tin:'482910374652',taxpayerName:'Ledger Test',year:'2026-2027',taxable:'Yes',heads:['employment','financialAssets','otherSources']},
        entries:{
          employment:[{type:'Government Pay Scale (Payment through iBAS++)',tds:10},{type:'Government Pay Scale (Payment not through iBAS++)',tds:100}],
          financialAssets:[{type:'Interest/Profit (Bank/FI)',tds:20},{type:'Dividend (Any kind)',tds:30,claim:{claimedAmount:30,documentAmount:30,reference:'DIV-30'}},{type:'Interest From Sanchayapatra',tds:50}],
          otherSources:[{type:'Fees for Technical Services',tds:40,claim:{claimedAmount:40,documentAmount:40,reference:'SERVICE-40'}}],
        },payment,
      },
      'individual|2026-2027|d-other-tin': {assessment:{tin:'777788889999',year:'2026-2027'},payment:{advanceTax:999999}},
    }}));
  }, storage);
  const raw = await page.evaluate((storage)=>localStorage.getItem(storage),storage);
  await page.reload();
  const nav = page.locator('.er-nav-card');
  assert.deepEqual(await nav.locator('[data-er-nav-item]').evaluateAll(items=>items.map(i=>i.getAttribute('data-er-nav-item'))),['home','tax-record','income-computation','ledger']);
  await nav.locator('[data-er-nav-item="ledger"]').click();
  await page.waitForURL(/ledger\/status$/);
  await page.locator('[data-er-ledger-status]').waitFor();
  assert.equal(await nav.locator('[data-er-nav-child]').count(),8);
  assert.match(await page.locator('[data-er-ledger-status-total]').innerText(),/541/);
  const status = page.locator('[data-er-ledger-status]');
  const bankLine = status.getByRole('row',{name:/Bank\/FI Interest\/Profit/});
  await bankLine.getByRole('link',{name:'Details',exact:true}).click();
  await page.waitForURL(/ledger\/source-tax\?/);
  // The router can update the URL before the prior status register is destroyed.
  // Wait for the destination and its actual scoped row, then use its own toolbar.
  await page.getByRole('heading',{name:'Claim Source Tax',exact:true}).waitFor();
  await page.locator('[data-er-ledger-status]').waitFor({state:'detached'});
  await page.waitForFunction(() => {
    const rows = document.querySelectorAll('[data-er-register-row]');
    return rows.length === 1 && /Bank\/FI/.test(rows[0].textContent ?? '');
  });
  const openFilterPanel = async () => {
    const status = await page.locator('[data-er-ledger-status]').isVisible();
    const panel = page.locator(`[data-er-register-filter-panel="${status?'ledger-status-filters':'pth-filters'}"]`);
    if (!(await panel.isVisible())) {
      await page.locator('[data-er-register-filter-toggle]').click();
      await panel.waitFor({ state: 'visible' });
    }
  };
  const applyFilter = async (testId, value) => {
    await openFilterPanel();
    await page.locator(`[data-er-filter-field="${testId}"]`).selectOption(value);
    await page.locator('[data-er-register-filter-apply]').click();
  };
  await openFilterPanel();
  await page.waitForFunction(() => document.querySelector('[data-er-filter-field="ledger-category-filter"]')?.value === 'bank');
  assert.equal(await page.locator('[data-er-filter-field="ledger-category-filter"]').inputValue(),'bank');
  assert.equal(await page.locator('[data-er-register-row]').count(),1);
  assert.match(await page.locator('[data-er-register-row]').first().innerText(), /Bank\/FI/);
  assert.equal(await page.locator('[data-er-filter-field="ledger-category-filter"] option').count(),10);
  const expectedCategoryText = {
    'salary-ibas': 'Payment through iBAS++', 'salary-other': 'Payment not through iBAS++',
    bank: 'Bank/FI', dividend: 'Dividend', service: 'Fees for Technical Services',
    savings: 'Sanchayapatra', import: 'Import', vehicle: 'Commercial Vehicle', other: 'Other'
  };
  for (const [category, expected] of Object.entries(expectedCategoryText)) {
    await applyFilter('ledger-category-filter', category);
    await page.waitForFunction(expected => {
      const rows = document.querySelectorAll('[data-er-register-row]');
      return rows.length === 1 && rows[0].textContent?.toLowerCase().includes(expected.toLowerCase());
    }, expected);
    assert.equal(await page.locator('[data-er-register-row]').count(),1,category+' shows its canonical row only');
  }
  await applyFilter('ledger-category-filter', 'salary-other');
  await page.waitForFunction(() => document.querySelector('[data-er-register-row]')?.textContent?.includes('Payment not through iBAS++'));
  const salary = page.locator('[data-er-register-row]').first();
  await salary.locator('[data-er-register-expand]').first().click();
  const url=await page.locator('[data-er-pth-edit-source]').getAttribute('href');
  assert.match(url,/draft=d-ledger-menu/);
  assert.match(url,/source-head=employment/);
  assert.match(url,/source-index=1/);
  const sections=[['ledger-advance-tax','Claim AIT',4,36],['ledger-return-payment','Tax Paid With Return',1,14],['ledger-environmental-surcharge','Environmental Surcharge',2,0],['ledger-refund-adjustment','Adjustment of Tax Refund',2,15],['ledger-carry-forward','Carry-forward Tax u/s 163',1,16]];
  for(const [id,title,count,recognized] of sections) {
    await nav.locator('[data-er-nav-child="'+id+'"]').click();
    await page.waitForURL(new RegExp('/ledger/'+id.slice(7)+'$'));
    await page.getByRole('heading',{name:title,exact:true}).waitFor();
    await page.locator('[data-er-ledger-payment-editor]').waitFor({state:'visible'});
    assert.equal(await page.locator('[data-er-ledger-payment-editor]').count(),1);
    assert.match(await page.locator('[data-er-ledger-payment-editor]').getAttribute('href'),/step=payment/);
    await page.waitForFunction(n=>document.querySelectorAll('[data-er-register-row]').length===n,count);
    assert.equal(await page.locator('[data-er-register-row]').count(),count,id);
    assert.match(await page.locator('.er-pth-stat-val').first().innerText(), new RegExp('\\b'+recognized+'\\b'), id+' recognized total');
  }
  await nav.locator('[data-er-nav-child="payment-transaction-history"]').click();
  await page.waitForURL(/payment-transaction-history$/);
  await page.getByRole('heading',{name:'Payment & Transaction History',exact:true}).waitFor();
  assert.ok(await page.locator('[data-er-register-row]').count()>28,'Historic and current records remain in history');
  await nav.locator('[data-er-nav-child="ledger-status"]').click();
  await page.locator('[data-er-ledger-status]').waitFor();
  // Verify filtered count tracks search query on Tax Payment Status
  await page.locator('.er-reg-search-input').fill('Bank/FI');
  await page.waitForFunction(() => document.querySelector('[data-er-ledger-status] tbody')?.querySelectorAll('tr').length === 1);
  assert.match(await page.locator('[data-er-ledger-scope]').innerText(), /\b1 line\b/);
  await page.locator('.er-reg-search-input').fill('');
  await applyFilter('ledger-ay-filter', '2025-2026');
  await page.waitForFunction(() => !document.querySelector('[data-er-ledger-status-total]')?.textContent?.includes('541'));
  assert.doesNotMatch(await page.locator('[data-er-ledger-status-total]').innerText(),/541/);
  await applyFilter('ledger-ay-filter', '2026-2027');
  await page.waitForFunction(() => document.querySelector('[data-er-ledger-status-total]')?.textContent?.includes('541'));
  assert.match(await page.locator('[data-er-ledger-status-total]').innerText(),/541/);
  await page.reload();
  await page.locator('[data-er-ledger-status]').waitFor();
  assert.equal(await nav.locator('[data-er-nav-child]').count(),8,'Deep link and reload expand Ledger');
  await page.getByRole('button',{name:'Switch language to Bangla',exact:true}).first().click();
  await page.getByRole('heading',{name:'কর পরিশোধের অবস্থা',exact:true}).waitFor();
  await page.setViewportSize({width:390,height:844});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Mobile Ledger status has no horizontal overflow');
  await page.getByRole('button',{name:'লেজার',exact:true}).last().click();
  await page.locator('[data-er-ledger-status]').waitFor();
  await page.getByRole('button',{name:'নেভিগেশন মেনু খুলুন',exact:true}).click();
  const mobileNav = page.locator('.er-mobile-nav');
  await mobileNav.waitFor();
  assert.equal(await mobileNav.locator('[data-er-nav-child]').count(),8);
  await mobileNav.locator('[data-er-nav-child="ledger-source-tax"]').click();
  await page.waitForURL(/ledger\/source-tax$/);
  await page.getByRole('heading',{name:'উৎসে কর দাবি',exact:true}).waitFor();
  await mobileNav.waitFor({state:'hidden'});
  assert.equal(await page.evaluate((storage)=>localStorage.getItem(storage),storage),raw,'Ledger views do not mutate declarations');
  assert.deepEqual(errors,[]);
  await context.close();
  console.log('Integrated Ledger navigation acceptance PASS: eight destinations, all nine source categories, scoped status, links to existing editors, historical transactions, EN/BN mobile, no duplicate storage.');
} finally {
  if (browser) await browser.close();
  await new Promise((done) => server.close(done));
}
