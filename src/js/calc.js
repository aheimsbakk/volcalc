/**
 * Calculation engine. Implements the relations and rounding rules from
 * BLUEPRINT.md sections 4.2 and 4.1. Pure module: no `document`, no `window`,
 * no timers, so Node can import it directly (CODEBASE.md section 6.2).
 */

/**
 * Accepted input grammar (BLUEPRINT.md section 8.1): digits with at most one
 * decimal point and digits after it. Signs, exponents, leading decimal
 * points, thousands separators, and blank text are rejected.
 */
const DECIMAL_GRAMMAR = /^\d+(?:\.\d+)?$/;

/** Validation error codes shared with the store and the view (blueprint 7.4). */
export const PARSE_ERROR = Object.freeze({
  empty: 'empty',
  notNumber: 'not-a-number',
  notPositive: 'not-positive',
});

/**
 * Parse one operator-entered value against the grammar and the positivity
 * rule shared by all six parameters.
 * @param {string} text Raw control text.
 * @returns {{ ok: true, value: number } | { ok: false, code: string }}
 */
export function parseDecimalText(text) {
  if (typeof text !== 'string' || text.trim() === '') {
    return { ok: false, code: PARSE_ERROR.empty };
  }
  if (!DECIMAL_GRAMMAR.test(text)) {
    return { ok: false, code: PARSE_ERROR.notNumber };
  }
  const value = Number(text);
  if (!Number.isFinite(value)) {
    // Grammar blocks exponent text, so this only guards absurdly long input.
    return { ok: false, code: PARSE_ERROR.notNumber };
  }
  if (value <= 0) {
    return { ok: false, code: PARSE_ERROR.notPositive };
  }
  return { ok: true, value };
}

/**
 * Round half up to a fixed number of decimals (blueprint 4.1). The decimal
 * exponent shift avoids the float artifact of `Math.round(value * 100) / 100`
 * where 1.005 stores as 1.00499999999999989.
 * @param {number} value Value to round.
 * @param {number} decimals Number of decimal places to keep.
 * @returns {number} Rounded value, or the input when shifting is impossible.
 */
export function roundHalfUp(value, decimals) {
  if (!Number.isFinite(value)) {
    return value;
  }
  const shifted = Number(`${value}e${decimals}`);
  if (!Number.isFinite(shifted)) {
    return value;
  }
  const rounded = Number(`${Math.round(shifted)}e-${decimals}`);
  return Number.isFinite(rounded) ? rounded : value;
}

/** Display precision in decimals: flow 2, speed 1, feed rate 2 (blueprint 4.1). */
export const DISPLAY_PRECISION = Object.freeze({
  volumetricFlow: 2,
  printSpeed: 1,
  feedRate: 2,
});

/**
 * flow = layer height x extrusion width x print speed.
 * @param {{ layerHeight: number, extrusionWidth: number, printSpeed: number }} inputs Validated values in millimetre units.
 * @returns {number} Volumetric flow in mm^3/s, full precision.
 */
export function solveVolumetricFlow({ layerHeight, extrusionWidth, printSpeed }) {
  return layerHeight * extrusionWidth * printSpeed;
}

/**
 * speed = flow / (layer height x extrusion width).
 * Division by zero is unreachable: callers pass validated positive values.
 * @param {{ targetFlow: number, layerHeight: number, extrusionWidth: number }} inputs Validated values in millimetre units.
 * @returns {number} Print speed in mm/s, full precision.
 */
export function solvePrintSpeed({ targetFlow, layerHeight, extrusionWidth }) {
  return targetFlow / (layerHeight * extrusionWidth);
}

/**
 * Circular cross-section area of the filament.
 * @param {number} filamentDiameter Diameter in mm, greater than zero.
 * @returns {number} Area in mm^2.
 */
export function filamentCrossSectionArea(filamentDiameter) {
  const radius = filamentDiameter / 2;
  return Math.PI * radius * radius;
}

/**
 * feed rate = active flow / filament cross-section area.
 * @param {{ activeFlow: number, filamentDiameter: number }} inputs Validated values.
 * @returns {number} Filament feed rate in mm/s, full precision.
 */
export function filamentFeedRate({ activeFlow, filamentDiameter }) {
  return activeFlow / filamentCrossSectionArea(filamentDiameter);
}
