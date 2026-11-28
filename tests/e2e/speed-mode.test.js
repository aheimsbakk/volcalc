/**
 * End-to-end coverage for speed mode: blueprint acceptance criteria 3, 4,
 * and 7 (BLUEPRINT.md section 13).
 */

import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

import {
  chooseMode,
  feedRateText,
  fieldValue,
  fillField,
  isFieldEditable,
  isFieldVisible,
  openApp,
  primaryLabel,
  primaryText,
  primaryUnit,
} from '../helpers/app-page.mjs';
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

test('criterion 3: speed mode with defaults shows 50.0 mm/s and 1.83 mm/s feed', async () => {
  const { context, page } = await openApp(browser, server.url);
  await chooseMode(page, 'speed');
  assert.equal(await primaryLabel(page), 'Print speed');
  assert.equal(await primaryText(page), '50.0');
  assert.equal(await primaryUnit(page), 'mm/s');
  assert.equal(await feedRateText(page), '1.83');
  await context.close();
});

test('each mode hides the unused flow-related field entirely', async () => {
  const { context, page } = await openApp(browser, server.url);
  assert.equal(await isFieldEditable(page, 'print-speed'), true);
  assert.equal(await isFieldVisible(page, 'target-flow'), false);
  await chooseMode(page, 'speed');
  assert.equal(await isFieldVisible(page, 'print-speed'), false);
  assert.equal(await isFieldEditable(page, 'target-flow'), true);
  // The hidden field keeps its stored value inside the hidden input.
  assert.equal(await fieldValue(page, 'print-speed'), '50.0');
  await context.close();
});

test('criterion 4: speed -> flow -> speed keeps the entered values', async () => {
  const { context, page } = await openApp(browser, server.url);
  await chooseMode(page, 'speed');
  await fillField(page, 'target-flow', '14');
  await fillField(page, 'layer-height', '0.3');
  await chooseMode(page, 'flow');
  // Seamless flip: flow mode reproduces the 14 mm³/s target flow.
  assert.equal(await primaryText(page), '14.00');
  await chooseMode(page, 'speed');
  assert.equal(await fieldValue(page, 'target-flow'), '14.00');
  assert.equal(await fieldValue(page, 'layer-height'), '0.3');
  assert.equal(await primaryText(page), (14 / (0.3 * 0.44)).toFixed(1));
  await context.close();
});

test('criterion 7: in speed mode the entered target flow drives the feed rate', async () => {
  const { context, page } = await openApp(browser, server.url);
  await chooseMode(page, 'speed');
  await fillField(page, 'target-flow', '20');
  const area = Math.PI * (1.75 / 2) ** 2;
  assert.equal(await primaryText(page), '227.3');
  assert.equal(await feedRateText(page), (20 / area).toFixed(2));
  await context.close();
});
