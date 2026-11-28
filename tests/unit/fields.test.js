/**
 * Unit tests for the field catalogue: defaults, steps, roles, and the
 * derived extrusion width (BLUEPRINT.md sections 4.1 and 7.1).
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  deriveExtrusionWidth,
  FIELD_DEFS,
  FIELD_IDS,
  fieldById,
  NOZZLE_CHOICES,
} from '../../src/js/fields.js';

test('the catalogue holds exactly the six print parameters', () => {
  assert.deepEqual(FIELD_IDS, [
    'nozzle-diameter',
    'extrusion-width',
    'layer-height',
    'print-speed',
    'target-flow',
    'filament-diameter',
  ]);
});

test('every definition carries the blueprint 7.1 slots', () => {
  for (const def of FIELD_DEFS) {
    assert.match(def.id, /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/, def.id);
    assert.ok(def.label.length > 0, def.id);
    assert.ok(def.unit.length > 0, def.id);
    assert.ok(['choice', 'decimal'].includes(def.kind), def.id);
    assert.equal(typeof def.default, 'number', def.id);
    assert.equal(def.min, 0, def.id);
    assert.ok(def.step > 0, def.id);
    for (const role of Object.values(def.roles)) {
      assert.ok(['input', 'hidden'].includes(role), `${def.id}: ${role}`);
    }
  }
});

test('defaults match blueprint section 13', () => {
  assert.equal(fieldById('nozzle-diameter').default, 0.4);
  assert.equal(fieldById('extrusion-width').default, 0.44);
  assert.equal(fieldById('layer-height').default, 0.2);
  assert.equal(fieldById('print-speed').default, 50);
  assert.equal(fieldById('target-flow').default, 10);
  assert.equal(fieldById('filament-diameter').default, 1.75);
});

test('nozzle choices are ascending and contain the default', () => {
  assert.deepEqual([...NOZZLE_CHOICES], [0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.8]);
  assert.ok(NOZZLE_CHOICES.includes(fieldById('nozzle-diameter').default));
});

test('deriveExtrusionWidth multiplies by 1.10 and rounds to two decimals', () => {
  assert.equal(deriveExtrusionWidth(0.2), 0.22);
  assert.equal(deriveExtrusionWidth(0.25), 0.28);
  assert.equal(deriveExtrusionWidth(0.3), 0.33);
  assert.equal(deriveExtrusionWidth(0.4), 0.44);
  assert.equal(deriveExtrusionWidth(0.5), 0.55);
  assert.equal(deriveExtrusionWidth(0.6), 0.66);
  assert.equal(deriveExtrusionWidth(0.8), 0.88);
});

test('the flow-related fields swap between input and hidden with the mode', () => {
  assert.equal(fieldById('print-speed').roles.flow, 'input');
  assert.equal(fieldById('print-speed').roles.speed, 'hidden');
  assert.equal(fieldById('target-flow').roles.flow, 'hidden');
  assert.equal(fieldById('target-flow').roles.speed, 'input');
});

test('the other four fields stay editable in both modes', () => {
  for (const id of ['nozzle-diameter', 'extrusion-width', 'layer-height', 'filament-diameter']) {
    const def = fieldById(id);
    assert.equal(def.roles.flow, 'input', id);
    assert.equal(def.roles.speed, 'input', id);
  }
});

test('fieldById returns null for unknown identifiers', () => {
  assert.equal(fieldById('retraction-speed'), null);
});
