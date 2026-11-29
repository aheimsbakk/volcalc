/**
 * End-to-end coverage for flow mode: blueprint acceptance criteria 1, 2, 4,
 * 7, 10, and 13 (BLUEPRINT.md section 13).
 */

import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

import {
  chooseMode,
  chooseNozzle,
  feedRateText,
  fieldValue,
  fillField,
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

test('criterion 1: defaults show flow mode with 4.40 mm3/s and 1.83 mm/s feed', async () => {
  const { context, page } = await openApp(browser, server.url);
  assert.equal(await primaryLabel(page), 'Volumetric flow');
  assert.equal(await primaryText(page), '4.40');
  assert.equal(await primaryUnit(page), 'mm³/s');
  assert.equal(await feedRateText(page), '1.83');
  await context.close();
});

test('criterion 2: nozzle 0.60 re-derives width and updates both readouts', async () => {
  const { context, page } = await openApp(browser, server.url);
  await chooseNozzle(page, 0.6);
  assert.equal(await fieldValue(page, 'extrusion-width'), '0.66');
  assert.equal(await primaryText(page), '6.60');
  assert.equal(await feedRateText(page), '2.74');
  await context.close();
});

test('criterion 4: flow -> speed -> flow keeps displayed values unchanged', async () => {
  const { context, page } = await openApp(browser, server.url);
  const before = {
    primary: await primaryText(page),
    feed: await feedRateText(page),
    nozzle: await fieldValue(page, 'nozzle-diameter'),
    width: await fieldValue(page, 'extrusion-width'),
    layer: await fieldValue(page, 'layer-height'),
    speed: await fieldValue(page, 'print-speed'),
    target: await fieldValue(page, 'target-flow'),
    filament: await fieldValue(page, 'filament-diameter'),
  };
  await chooseMode(page, 'speed');
  await chooseMode(page, 'flow');
  const after = {
    primary: await primaryText(page),
    feed: await feedRateText(page),
    nozzle: await fieldValue(page, 'nozzle-diameter'),
    width: await fieldValue(page, 'extrusion-width'),
    layer: await fieldValue(page, 'layer-height'),
    speed: await fieldValue(page, 'print-speed'),
    target: await fieldValue(page, 'target-flow'),
    filament: await fieldValue(page, 'filament-diameter'),
  };
  assert.deepEqual(after, before);
  await context.close();
});

test('criterion 10: print speed 77 flips to speed mode seamlessly', async () => {
  const { context, page } = await openApp(browser, server.url);
  await fillField(page, 'print-speed', '77');
  assert.equal(await primaryText(page), '6.78');
  await chooseMode(page, 'speed');
  assert.equal(await primaryText(page), '77.0');
  assert.equal(await fieldValue(page, 'target-flow'), '6.78');
  assert.equal(await feedRateText(page), '2.82');
  await context.close();
});

test('criterion 7: feed rate equals active flow divided by filament area', async () => {
  const { context, page } = await openApp(browser, server.url);
  await fillField(page, 'print-speed', '100');
  const flow = 0.2 * 0.44 * 100;
  const area = Math.PI * (1.75 / 2) ** 2;
  assert.equal(await primaryText(page), '8.80');
  assert.equal(await feedRateText(page), (flow / area).toFixed(2));
  await context.close();
});

test('criterion 13: the page intro notes the slicer name for volumetric flow', async () => {
  const { context, page } = await openApp(browser, server.url);
  const intro = (await page.locator('.site-tagline').textContent()).trim();
  assert.equal(
    intro,
    'Enter the geometry and speed you know. Read the missing value and the ' +
      'filament feed rate. Note that slicers often call volumetric flow ' +
      '"Max volumetric speed".',
  );
  await context.close();
});

test('the primary label shows the flow icon in flow mode and the speed icon in speed mode', async () => {
  const { context, page } = await openApp(browser, server.url);
  const flowIcon = page.locator('#primary-icon-flow');
  const speedIcon = page.locator('#primary-icon-speed');
  assert.ok(await flowIcon.isVisible());
  assert.ok(await speedIcon.isHidden());
  await chooseMode(page, 'speed');
  assert.ok(await flowIcon.isHidden());
  assert.ok(await speedIcon.isVisible());
  await context.close();
});
