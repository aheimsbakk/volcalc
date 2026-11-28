/**
 * End-to-end coverage for validation: blueprint acceptance criteria 5 and 6
 * (BLUEPRINT.md section 13).
 */

import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

import { errorText, feedRateText, fillField, openApp, primaryText } from '../helpers/app-page.mjs';
import { startServer } from '../helpers/server.mjs';
import { launchBrowser } from '../helpers/toolchain.mjs';

const EM_DASH = '\u2014';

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

test('criterion 5: clearing the extrusion width dashes both readouts and names the field', async () => {
  const { context, page } = await openApp(browser, server.url);
  await fillField(page, 'extrusion-width', '');
  assert.equal(await primaryText(page), EM_DASH);
  assert.equal(await feedRateText(page), EM_DASH);
  const message = await errorText(page, 'extrusion-width');
  assert.match(message, /Extrusion width/);
  // Blueprint 8.6: the control keeps the operator's text for correction.
  assert.equal(await page.locator('#extrusion-width-input').inputValue(), '');
  await context.close();
});

test('criterion 6: a zero filament diameter dashes both readouts and names the field', async () => {
  const { context, page } = await openApp(browser, server.url);
  await fillField(page, 'filament-diameter', '0');
  assert.equal(await primaryText(page), EM_DASH);
  assert.equal(await feedRateText(page), EM_DASH);
  const message = await errorText(page, 'filament-diameter');
  assert.match(message, /Filament diameter/);
  assert.match(message, /greater than zero/);
  await context.close();
});

test('a corrected value clears the error and restores the readouts', async () => {
  const { context, page } = await openApp(browser, server.url);
  await fillField(page, 'filament-diameter', '1e5');
  assert.equal(await primaryText(page), EM_DASH);
  assert.match(await errorText(page, 'filament-diameter'), /decimal number/);
  await fillField(page, 'filament-diameter', '1.75');
  assert.equal(await primaryText(page), '4.40');
  assert.equal(await feedRateText(page), '1.83');
  assert.equal(await errorText(page, 'filament-diameter'), '');
  await context.close();
});

test('the rest of the page keeps working while one field is invalid (blueprint 8.4)', async () => {
  const { context, page } = await openApp(browser, server.url);
  await fillField(page, 'extrusion-width', '');
  await fillField(page, 'layer-height', '0.3');
  assert.equal(await page.locator('#layer-height-input').inputValue(), '0.3');
  await fillField(page, 'extrusion-width', '0.5');
  assert.equal(await primaryText(page), '7.50');
  assert.equal(await feedRateText(page), '3.12');
  await context.close();
});
