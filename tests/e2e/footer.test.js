/**
 * End-to-end coverage for the footer credit: blueprint acceptance
 * criterion 12 (BLUEPRINT.md section 13).
 */

import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

import { openApp } from '../helpers/app-page.mjs';
import { startServer } from '../helpers/server.mjs';
import { launchBrowser } from '../helpers/toolchain.mjs';

let server;
let browser;

before(async () => {
  server = await startServer();
  browser = await launchBrowser();
});

after(async () => {
  await browser?.close();
  await server?.close();
});

test('criterion 12: the footer names the author and links to the homepage and the code', async () => {
  const { context, page } = await openApp(browser, server.url);
  const footer = page.locator('.site-footer');
  assert.ok(await footer.isVisible());
  assert.match((await footer.locator('.footer-line').textContent()) ?? '', /Arnulf Heimsbakk/);
  assert.equal(await page.locator('#footer-homepage').getAttribute('href'), 'https://sanntid.org');
  assert.equal(
    await page.locator('#footer-code').getAttribute('href'),
    'https://github.com/aheimsbakk/volcalc',
  );
  await context.close();
});

test('footer links clear the 44 px touch target floor at 320 px width', async () => {
  const { context, page } = await openApp(browser, server.url);
  await page.setViewportSize({ width: 320, height: 700 });
  for (const locator of [page.locator('#footer-homepage'), page.locator('#footer-code')]) {
    const box = await locator.boundingBox();
    assert.ok(box !== null);
    assert.ok(box.height >= 44, `link target ${box.height} px is below the 44 px floor`);
  }
  await context.close();
});
