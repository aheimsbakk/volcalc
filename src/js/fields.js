/**
 * Field definition catalogue, one entry per print parameter
 * (BLUEPRINT.md section 7.1). Markup ids, CSS hooks, state keys, and test
 * locators all reuse these kebab-case identifiers (CODEBASE.md section 6.4).
 */

import { roundHalfUp } from './calc.js';

/** Allowed nozzle diameters in mm, ascending (blueprint 4.1). */
export const NOZZLE_CHOICES = Object.freeze([0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.8]);

/** Extrusion width as a multiple of the nozzle diameter (blueprint 4.1). */
export const WIDTH_FACTOR = 1.1;

const DEFAULT_NOZZLE_DIAMETER = 0.4;

/**
 * Derived extrusion width: 1.10 x nozzle diameter, rounded to two decimals.
 * Only a nozzle change calls this; a manual width survives everything else.
 * @param {number} nozzleDiameter Chosen nozzle diameter in mm.
 * @returns {number} Extrusion width in mm.
 */
export function deriveExtrusionWidth(nozzleDiameter) {
  return roundHalfUp(WIDTH_FACTOR * nozzleDiameter, 2);
}

/** The two solve modes (blueprint 5.2). */
export const MODES = Object.freeze(['flow', 'speed']);

/**
 * Catalogue of the six parameters. `min: 0` is exclusive: every parameter
 * must be greater than zero (blueprint 4.1).
 */
export const FIELD_DEFS = Object.freeze([
  Object.freeze({
    id: 'nozzle-diameter',
    label: 'Nozzle diameter',
    unit: 'mm',
    kind: 'choice',
    choices: NOZZLE_CHOICES,
    default: DEFAULT_NOZZLE_DIAMETER,
    min: 0,
    step: 0.05,
    roles: Object.freeze({ flow: 'input', speed: 'input' }),
  }),
  Object.freeze({
    id: 'extrusion-width',
    label: 'Extrusion width',
    unit: 'mm',
    kind: 'decimal',
    default: deriveExtrusionWidth(DEFAULT_NOZZLE_DIAMETER),
    min: 0,
    step: 0.01,
    roles: Object.freeze({ flow: 'input', speed: 'input' }),
  }),
  Object.freeze({
    id: 'layer-height',
    label: 'Layer height',
    unit: 'mm',
    kind: 'decimal',
    default: 0.2,
    min: 0,
    step: 0.01,
    roles: Object.freeze({ flow: 'input', speed: 'input' }),
  }),
  Object.freeze({
    id: 'print-speed',
    label: 'Print speed',
    unit: 'mm/s',
    kind: 'decimal',
    default: 50,
    min: 0,
    step: 1,
    roles: Object.freeze({ flow: 'input', speed: 'hidden' }),
  }),
  Object.freeze({
    id: 'target-flow',
    label: 'Target volumetric flow',
    unit: 'mm\u00B3/s',
    kind: 'decimal',
    default: 10,
    min: 0,
    step: 0.1,
    roles: Object.freeze({ flow: 'hidden', speed: 'input' }),
  }),
  Object.freeze({
    id: 'filament-diameter',
    label: 'Filament diameter',
    unit: 'mm',
    kind: 'decimal',
    default: 1.75,
    min: 0,
    step: 0.01,
    roles: Object.freeze({ flow: 'input', speed: 'input' }),
  }),
]);

/** All field identifiers in display order. */
export const FIELD_IDS = Object.freeze(FIELD_DEFS.map((def) => def.id));

/**
 * Look up one field definition by identifier.
 * @param {string} id Kebab-case field identifier.
 * @returns {object | null} The definition, or null when unknown.
 */
export function fieldById(id) {
  return FIELD_DEFS.find((def) => def.id === id) ?? null;
}

/** Primary readout label per mode (blueprint 5.2). */
export const PRIMARY_LABEL = Object.freeze({
  flow: 'Volumetric flow',
  speed: 'Print speed',
});

/** Primary readout unit per mode. */
export const PRIMARY_UNIT = Object.freeze({
  flow: 'mm\u00B3/s',
  speed: 'mm/s',
});

/** Mode-dependent formula reference, one fixed block per mode. */
export const FORMULA_TEXT = Object.freeze({
  flow: 'Volumetric flow = layer height \u00D7 extrusion width \u00D7 print speed',
  speed: 'Print speed = volumetric flow \u00F7 (layer height \u00D7 extrusion width)',
});

/** Feed rate formula shown in both modes. */
export const FEED_RATE_FORMULA_TEXT =
  'Filament feed rate = volumetric flow \u00F7 (\u03C0 \u00D7 (filament diameter \u00F7 2)\u00B2)';
