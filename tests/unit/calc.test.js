/**
 * Unit tests for the calculation engine: relations, rounding, and the
 * input grammar (BLUEPRINT.md sections 4.1, 4.2, and 8).
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  DISPLAY_PRECISION,
  filamentCrossSectionArea,
  filamentFeedRate,
  PARSE_ERROR,
  parseDecimalText,
  roundHalfUp,
  solvePrintSpeed,
  solveVolumetricFlow,
} from '../../src/js/calc.js';

test('parseDecimalText accepts the documented grammar', () => {
  assert.deepEqual(parseDecimalText('0.4'), { ok: true, value: 0.4 });
  assert.deepEqual(parseDecimalText('50'), { ok: true, value: 50 });
  assert.deepEqual(parseDecimalText('1.75'), { ok: true, value: 1.75 });
  // Leading zeros are permitted.
  assert.deepEqual(parseDecimalText('007.50'), { ok: true, value: 7.5 });
});

test('parseDecimalText rejects blank text with the empty code', () => {
  assert.deepEqual(parseDecimalText(''), { ok: false, code: PARSE_ERROR.empty });
  assert.deepEqual(parseDecimalText('   '), { ok: false, code: PARSE_ERROR.empty });
  assert.deepEqual(parseDecimalText(undefined), { ok: false, code: PARSE_ERROR.empty });
});

test('parseDecimalText rejects signs, exponents, and separators', () => {
  for (const bad of ['-5', '+2', '1e3', '1,5', '.5', '12.', '0x10', 'abc', '1 5', '½']) {
    assert.deepEqual(parseDecimalText(bad), { ok: false, code: PARSE_ERROR.notNumber }, bad);
  }
});

test('parseDecimalText rejects zero and values that parse to zero', () => {
  assert.deepEqual(parseDecimalText('0'), { ok: false, code: PARSE_ERROR.notPositive });
  assert.deepEqual(parseDecimalText('0.00'), { ok: false, code: PARSE_ERROR.notPositive });
  assert.deepEqual(parseDecimalText('00'), { ok: false, code: PARSE_ERROR.notPositive });
});

test('roundHalfUp rounds halves away from zero at the given precision', () => {
  assert.equal(roundHalfUp(1.005, 2), 1.01);
  assert.equal(roundHalfUp(2.345, 2), 2.35);
  assert.equal(roundHalfUp(0.25, 1), 0.3);
  assert.equal(roundHalfUp(4.3999999999999995, 2), 4.4);
  assert.equal(roundHalfUp(4.4, 2), 4.4);
});

test('display precision matches the blueprint: flow 2, speed 1, feed 2', () => {
  assert.equal(DISPLAY_PRECISION.volumetricFlow, 2);
  assert.equal(DISPLAY_PRECISION.printSpeed, 1);
  assert.equal(DISPLAY_PRECISION.feedRate, 2);
});

test('solveVolumetricFlow multiplies the three geometry terms', () => {
  const flow = solveVolumetricFlow({ layerHeight: 0.2, extrusionWidth: 0.44, printSpeed: 50 });
  assert.equal(roundHalfUp(flow, 2), 4.4);
});

test('solvePrintSpeed divides flow by the cross-section area of the bead', () => {
  const speed = solvePrintSpeed({ targetFlow: 10, layerHeight: 0.2, extrusionWidth: 0.44 });
  assert.equal(roundHalfUp(speed, 1), 113.6);
});

test('filamentCrossSectionArea uses the circle formula', () => {
  const area = filamentCrossSectionArea(1.75);
  assert.ok(Math.abs(area - Math.PI * 0.765625) < 1e-12);
});

test('filamentFeedRate divides the active flow by the filament area', () => {
  // Blueprint acceptance values for the 1.75 mm defaults.
  assert.equal(roundHalfUp(filamentFeedRate({ activeFlow: 4.4, filamentDiameter: 1.75 }), 2), 1.83);
  assert.equal(roundHalfUp(filamentFeedRate({ activeFlow: 6.6, filamentDiameter: 1.75 }), 2), 2.74);
  assert.equal(roundHalfUp(filamentFeedRate({ activeFlow: 10, filamentDiameter: 1.75 }), 2), 4.16);
});
