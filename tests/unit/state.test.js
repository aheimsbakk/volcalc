/**
 * Unit tests for the state store: transitions, invariants, flow-pair sync,
 * and error mapping (BLUEPRINT.md sections 4.2, 5.3, 8, and 13).
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { filamentCrossSectionArea } from '../../src/js/calc.js';
import { StateStore } from '../../src/js/state.js';

/** Float tolerance for synced round-trips. */
const EPS = 1e-9;

test('defaults produce the blueprint acceptance numbers in flow mode', () => {
  const snapshot = new StateStore().getSnapshot();
  assert.equal(snapshot.mode, 'flow');
  assert.equal(snapshot.primary, 4.4);
  assert.equal(snapshot.primaryPrecision, 2);
  assert.equal(snapshot.feedRate, 1.83);
  assert.deepEqual(snapshot.errors, []);
});

test('the first computation syncs the target flow to the solved flow', () => {
  const store = new StateStore();
  assert.ok(Math.abs(store.getValues()['target-flow'] - 4.4) < EPS);
});

test('editing a field changes it and syncs its flow-pair sibling (invariant 2)', () => {
  const store = new StateStore();
  const before = store.getValues();
  store.setFieldValue('layer-height', '0.3');
  const after = store.getValues();
  assert.equal(after['layer-height'], 0.3);
  for (const key of ['nozzle-diameter', 'extrusion-width', 'print-speed', 'filament-diameter']) {
    assert.equal(after[key], before[key], key);
  }
  // 0.3 x 0.44 x 50 = 6.6, synced into the target flow.
  assert.equal(store.getSnapshot().primary, 6.6);
  assert.ok(Math.abs(after['target-flow'] - 6.6) < EPS);
});

test('a nozzle change stores the choice and re-derives the width', () => {
  const store = new StateStore();
  store.setNozzleDiameter('0.6');
  const values = store.getValues();
  assert.equal(values['nozzle-diameter'], 0.6);
  assert.equal(values['extrusion-width'], 0.66);
  const snapshot = store.getSnapshot();
  assert.equal(snapshot.primary, 6.6);
  assert.equal(snapshot.feedRate, 2.74);
});

test('a manual width survives mode switches but not a nozzle change (invariant 3)', () => {
  const store = new StateStore();
  store.setFieldValue('extrusion-width', '0.9');
  store.setMode('speed');
  store.setMode('flow');
  assert.equal(store.getValues()['extrusion-width'], 0.9);
  store.setNozzleDiameter('0.5');
  assert.equal(store.getValues()['extrusion-width'], 0.55);
});

test('criterion 4: a flow -> speed -> flow round trip does not drift values', () => {
  const store = new StateStore();
  const before = store.getValues();
  const beforeSnapshot = store.getSnapshot();
  store.setMode('speed');
  store.setMode('flow');
  const after = store.getValues();
  for (const [key, value] of Object.entries(before)) {
    assert.ok(Math.abs(after[key] - value) < EPS, `${key}: ${after[key]} vs ${value}`);
  }
  const afterSnapshot = store.getSnapshot();
  assert.equal(afterSnapshot.primary, beforeSnapshot.primary);
  assert.equal(afterSnapshot.feedRate, beforeSnapshot.feedRate);
});

test('criterion 10: speed solved in speed mode is stored as the print speed', () => {
  const store = new StateStore();
  store.setFieldValue('print-speed', '77');
  // Flow becomes 0.2 x 0.44 x 77 = 6.776, displayed 6.78.
  assert.equal(store.getSnapshot().primary, 6.78);
  store.setMode('speed');
  const snapshot = store.getSnapshot();
  assert.equal(snapshot.primary, 77);
  const expectedFeed = 6.776 / filamentCrossSectionArea(1.75);
  assert.equal(snapshot.feedRate, Math.round(expectedFeed * 100) / 100);
  // After the flip, the stored print speed matches the solved value.
  assert.ok(Math.abs(store.getValues()['print-speed'] - 77) < EPS);
});

test('speed mode with defaults solves 50.0 mm/s after the load-time sync', () => {
  const store = new StateStore();
  store.setMode('speed');
  const snapshot = store.getSnapshot();
  assert.equal(snapshot.primary, 50);
  assert.equal(snapshot.primaryPrecision, 1);
  assert.equal(snapshot.feedRate, 1.83);
});

test('an invalid edit keeps the last valid value and records an error', () => {
  const store = new StateStore();
  store.setFieldValue('extrusion-width', '');
  const snapshot = store.getSnapshot();
  assert.equal(store.getValues()['extrusion-width'], 0.44);
  assert.deepEqual(snapshot.errors, [{ field: 'extrusion-width', code: 'empty' }]);
  // Blueprint 8.4: both readouts become unavailable.
  assert.equal(snapshot.primary, null);
  assert.equal(snapshot.feedRate, null);
});

test('an invalid edit blocks the flow-pair sync', () => {
  const store = new StateStore();
  store.setFieldValue('layer-height', '0.3'); // valid: syncs the pair
  const syncedTarget = store.getValues()['target-flow'];
  assert.ok(Math.abs(syncedTarget - 6.6) < EPS);
  store.setFieldValue('extrusion-width', '0'); // invalid: no sync
  assert.equal(store.getValues()['target-flow'], syncedTarget);
  assert.equal(store.getValues()['layer-height'], 0.3);
});

test('a zero filament diameter is rejected as not positive (criterion 6)', () => {
  const store = new StateStore();
  store.setFieldValue('filament-diameter', '0');
  const snapshot = store.getSnapshot();
  assert.deepEqual(snapshot.errors, [{ field: 'filament-diameter', code: 'not-positive' }]);
  assert.equal(snapshot.primary, null);
  assert.equal(snapshot.feedRate, null);
});

test('unparseable text is rejected as not a number', () => {
  const store = new StateStore();
  store.setFieldValue('layer-height', '1e3');
  assert.deepEqual(store.getSnapshot().errors, [{ field: 'layer-height', code: 'not-a-number' }]);
});

test('a corrected value clears the error and restores the readouts', () => {
  const store = new StateStore();
  store.setFieldValue('filament-diameter', '0');
  store.setFieldValue('filament-diameter', '1.75');
  const snapshot = store.getSnapshot();
  assert.deepEqual(snapshot.errors, []);
  assert.equal(snapshot.primary, 4.4);
  assert.equal(snapshot.feedRate, 1.83);
});

test('criterion 7: in speed mode the entered target flow drives feed rate and syncs speed', () => {
  const store = new StateStore();
  store.setMode('speed');
  store.setFieldValue('target-flow', '20');
  const snapshot = store.getSnapshot();
  assert.equal(snapshot.primary, 227.3);
  assert.equal(snapshot.feedRate, 8.32);
  assert.ok(Math.abs(store.getValues()['print-speed'] - 20 / (0.2 * 0.44)) < EPS);
});

test('subscribers receive a snapshot per transition and stop after unsubscribe', () => {
  const store = new StateStore();
  const seen = [];
  const unsubscribe = store.subscribe((snapshot) => seen.push(snapshot.mode));
  store.setMode('speed');
  store.setMode('speed');
  unsubscribe();
  store.setMode('flow');
  assert.deepEqual(seen, ['speed']);
});

test('unknown fields and modes are rejected with clear errors', () => {
  const store = new StateStore();
  assert.throws(() => store.setFieldValue('retraction-speed', '1'), /Unknown field identifier/);
  assert.throws(() => store.setMode('pressure'), /Unknown solve mode/);
});

test('nozzle routing through setFieldValue stays a choice operation', () => {
  const store = new StateStore();
  store.setFieldValue('nozzle-diameter', '0.8');
  const values = store.getValues();
  assert.equal(values['nozzle-diameter'], 0.8);
  assert.equal(values['extrusion-width'], 0.88);
});
