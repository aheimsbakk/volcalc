/**
 * End-to-end coverage for the responsive layout and touch targets:
 * blueprint acceptance criteria 9 and 11, and BLUEPRINT.md section 12.
 */

import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

import { openApp } from '../helpers/app-page.mjs';
import { startServer } from '../helpers/server.mjs';
import { launchBrowser } from '../helpers/toolchain.mjs';

const VIEWPORTS = [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
];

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

async function openAt(viewport) {
  const opened = await openApp(browser, server.url);
  await opened.page.setViewportSize(viewport);
  return opened;
}

for (const viewport of VIEWPORTS) {
  test(`no horizontal scrolling at ${viewport.width}px`, async () => {
    const { context, page } = await openAt(viewport);
    const overflow = await page.evaluate(() => {
      const root = document.documentElement;
      return root.scrollWidth - root.clientWidth;
    });
    assert.ok(overflow <= 1, `horizontal overflow of ${overflow}px at ${viewport.width}px`);
    await context.close();
  });
}

test('criterion 9: at 320px every interactive target is at least 44px and the strip stays visible', async () => {
  const { context, page } = await openAt({ width: 320, height: 640 });

  const tooSmall = await page.evaluate(() => {
    const selectors = ['.mode-option', '.field-input'];
    const failures = [];
    for (const selector of selectors) {
      for (const node of document.querySelectorAll(selector)) {
        const box = node.getBoundingClientRect();
        if (box.width === 0 && box.height === 0) {
          continue; // Hidden by the mode swap; not an interactive target.
        }
        if (box.width < 44 || box.height < 44) {
          failures.push(`${selector} ${node.id}: ${box.width}x${box.height}`);
        }
      }
    }
    return failures;
  });
  assert.deepEqual(tooSmall, []);

  // Scrolling the controls keeps the sticky primary strip on screen.
  await page.locator('#filament-diameter-input').scrollIntoViewIfNeeded();
  await page.locator('.reference-panel').scrollIntoViewIfNeeded();
  const strip = await page.locator('#results').boundingBox();
  assert.ok(strip, 'results panel visible');
  assert.ok(strip.y >= 0 && strip.y < 300, `strip detached at y=${strip.y}`);

  // The solved value is readable text, not an image (blueprint 10.9).
  assert.equal(await page.locator('#primary-value').textContent(), '4.40');
  await context.close();
});

test('desktop puts the reference under results and matches the column heights (criterion 11)', async () => {
  const { context, page } = await openAt({ width: 1024, height: 900 });
  const box = (selector) =>
    page.evaluate((cssSelector) => {
      const rect = document.querySelector(cssSelector).getBoundingClientRect();
      return { x: rect.x, y: rect.y, bottom: rect.bottom };
    }, selector);
  const controls = await box('.controls-panel');
  const results = await box('.results-panel');
  const reference = await box('.reference-panel');
  assert.ok(results.x > controls.x, 'results sit to the right of controls');
  assert.ok(reference.x > controls.x, 'reference sits in the right column');
  assert.ok(reference.y >= results.bottom, 'reference sits below results');
  assert.ok(
    Math.abs(controls.bottom - reference.bottom) <= 2,
    `right column ends at ${reference.bottom}, controls at ${controls.bottom}`,
  );
  await context.close();
});
