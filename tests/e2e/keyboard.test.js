/**
 * End-to-end coverage for full keyboard operation: blueprint acceptance
 * criterion 8 and tab order from BLUEPRINT.md section 10.3.
 */

import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

import { openApp, primaryText } from '../helpers/app-page.mjs';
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

async function activeId(page) {
  return page.evaluate(() => document.activeElement?.id ?? '');
}

async function pressTab(page) {
  await page.keyboard.press('Tab');
  return activeId(page);
}

test('criterion 8: the whole calculator is reachable and changeable by keyboard', async () => {
  const { context, page } = await openApp(browser, server.url);

  // Tab reaches the radio group first, on the checked mode control.
  assert.equal(await pressTab(page), 'mode-flow');

  // Arrow keys change the mode selection and the primary readout follows.
  await page.keyboard.press('ArrowRight');
  assert.equal(await activeId(page), 'mode-speed');
  assert.equal(await primaryText(page), '50.0');

  // The tab order continues through the fields (blueprint 10.3).
  assert.equal(await pressTab(page), 'nozzle-diameter-input');
  assert.equal(await pressTab(page), 'extrusion-width-input');
  assert.equal(await pressTab(page), 'layer-height-input');
  // In speed mode the active flow-related field is the target flow entry.
  assert.equal(await pressTab(page), 'target-flow-input');
  assert.equal(await pressTab(page), 'filament-diameter-input');

  // The nozzle select changes with arrow keys and re-derives the width.
  await page.locator('#nozzle-diameter-input').focus();
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.locator('#extrusion-width-input').inputValue(), '0.55');
  assert.equal(await primaryText(page), '40.0');

  // Typing a new width in speed mode re-solves the print speed.
  await page.locator('#extrusion-width-input').focus();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('0');
  await page.keyboard.press('Period');
  await page.keyboard.press('8');
  assert.equal(await primaryText(page), '27.5');
  await context.close();
});

test('the primary readout is announced in a polite live region after a pause', async () => {
  const { context, page } = await openApp(browser, server.url);
  await page.locator('#layer-height-input').focus();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('0');
  await page.keyboard.press('Period');
  await page.keyboard.press('3');
  await page.waitForFunction(
    () => document.getElementById('result-live')?.textContent.includes('6.60') ?? false,
    undefined,
    { timeout: 3_000 },
  );
  const liveText = await page.locator('#result-live').textContent();
  assert.match(liveText, /Volumetric flow: 6\.60 mm³\/s/);
  await context.close();
});
