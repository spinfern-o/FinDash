/* Two tabs on one account: while the dashboard's first save is still on its
   way and a second one waits behind it, another tab saves different figures.
   The dashboard stops and asks which to keep, and never sends the waiting
   save over the top. Uses the real UI and mocked services. */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startSite } from '../support/site.mjs';
import { launchBrowser, openPage, signUp, newEmail, photoFile } from '../support/browser.mjs';
import { readFixture } from '../support/mock-anthropic.mjs';
let site;
let browser;
before(async function () {
  site = await startSite();
  browser = await launchBrowser();
  const invoice = readFixture('invoice-reading.json');
  invoice.lines = [{ ...invoice.lines[2], original: 'Jasmine rice, 50 lb bag', description: '茉莉香米' }];
  invoice.total_printed = 76;
  invoice.subtotal_printed = 76;
  site.anthropic.replies.photoFirstLook = invoice;
});
after(async function () { await browser.close(); await site.stop(); });

test('queued financial edits stop at a conflict so another tab’s invoice needs an explicit choice', async function () {
  const page = await openPage(browser, { ignore: /409/ });
  assert.equal(await signUp(page, site, newEmail('conflict'), 'test password'), 200);
  await page.goto(site.url + '/dashboard', { waitUntil: 'networkidle' });
  let release;
  let entered;
  const held = new Promise(function (resolve) { release = resolve; });
  const waiting = new Promise(function (resolve) { entered = resolve; });
  let writes = 0;
  await page.route('**/api/figures', async function (route) {
    if (route.request().method() === 'PUT') {
      writes += 1;
      if (writes === 1) { entered(); await held; }
    }
    await route.continue();
  });
  await page.setInputFiles('#file', photoFile());
  await page.click('#review-add');
  await waiting;
  await page.locator('#review').waitFor({ state: 'hidden' });
  await page.setInputFiles('#file', photoFile('second.png'));
  await page.click('#review-add');
  await page.locator('#review').waitFor({ state: 'hidden' });
  const email = await page.evaluate(function () { return findash.state.account.email; });
  const invoice = { id: 'other-tab', kind: 'purchase', supplier: 'Another supplier', number: 'OTHER', date: '2026-09-26',
    year: 2026, monthNum: 9, total: 20, lines: [{ description: 'Flour', category: 'cogs', amount: 20 }], addedAt: '2026-09-26T12:00:00Z' };
  // The other tab saves without saying what it last read, so it always lands.
  const otherTab = { v: 2, saved: '2026-09-26T12:00:00Z', from: 'Another tab', months: [], invoices: [invoice] };
  const saved = await page.request.put(site.url + '/api/figures', { headers: { origin: site.url, 'X-FinDash-Owner': email },
    data: { figures: otherTab } });
  assert.equal(saved.status(), 200);
  release();
  await page.locator('#sync-choice:not([hidden])').waitFor();
  await page.waitForLoadState('networkidle');
  assert.equal(writes, 1, 'queued save must not bypass the reconciliation choice');
  assert.deepEqual((await (await page.request.get(site.url + '/api/figures')).json()).figures.invoices.map(function (entry) { return entry.id; }), ['other-tab']);
  await page.click('#keep-account');
  assert.equal(await page.evaluate(function () { return findash.state.account.hasUnsavedChanges; }), false);
  assert.equal(await page.evaluate(function () { return findash.state.data.months[0].lines.cogs; }), 20);
  assert.deepEqual(page.errors, []);
  await page.context().close();
});
