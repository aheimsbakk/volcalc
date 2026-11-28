/**
 * State store. Sole owner of the state record: mode, the six parameter
 * values, and one validation result per field (BLUEPRINT.md section 5).
 * All changes pass through this module's methods. No DOM access.
 */

import {
  DISPLAY_PRECISION,
  filamentFeedRate,
  parseDecimalText,
  roundHalfUp,
  solvePrintSpeed,
  solveVolumetricFlow,
} from './calc.js';
import { deriveExtrusionWidth, FIELD_DEFS, FIELD_IDS, MODES } from './fields.js';

/**
 * Store holding the single state record and notifying subscribers after
 * every accepted transition (blueprint 5.3).
 */
export class StateStore {
  /** @type {{ mode: string, values: Record<string, number>, errors: Record<string, { field: string, code: string }> }} */
  #state;
  /** @type {Set<(snapshot: object) => void>} */
  #listeners = new Set();

  constructor() {
    const values = {};
    for (const def of FIELD_DEFS) {
      values[def.id] = def.default;
    }
    this.#state = { mode: 'flow', values, errors: {} };
    this.#syncFlowPair();
  }

  /**
   * Current mode.
   * @returns {'flow' | 'speed'}
   */
  getMode() {
    return this.#state.mode;
  }

  /**
   * Copy of the six validated parameter values.
   * @returns {Record<string, number>}
   */
  getValues() {
    return { ...this.#state.values };
  }

  /**
   * Copy of the active field errors, keyed by field identifier.
   * @returns {Record<string, { field: string, code: string }>}
   */
  getErrors() {
    return { ...this.#state.errors };
  }

  /**
   * Subscribe to state changes. Listeners receive a fresh snapshot after
   * every transition; the store itself never mutates the page.
   * @param {(snapshot: object) => void} listener Called with each snapshot.
   * @returns {() => void} Unsubscribe function for teardown.
   */
  subscribe(listener) {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  /**
   * Switch the solve mode. Stored values are untouched, so switching modes
   * never discards numbers (blueprint 5.2).
   * @param {string} mode 'flow' or 'speed'.
   */
  setMode(mode) {
    if (!MODES.includes(mode)) {
      throw new Error(`Unknown solve mode: ${mode}`);
    }
    if (mode === this.#state.mode) {
      return;
    }
    this.#state.mode = mode;
    this.#syncFlowPair();
    this.#notify();
  }

  /**
   * Store a nozzle choice and re-derive the extrusion width from it. A
   * nozzle change is the only event that overwrites a manual width
   * (blueprint 5.3).
   * @param {string} rawText Selected choice rendered as text, for example '0.6'.
   */
  setNozzleDiameter(rawText) {
    const parsed = parseDecimalText(String(rawText));
    const field = 'nozzle-diameter';
    if (!parsed.ok || !FIELD_DEFS.find((def) => def.id === field).choices.includes(parsed.value)) {
      this.#state.errors[field] = { field, code: parsed.ok ? 'not-a-number' : parsed.code };
      this.#notify();
      return;
    }
    this.#state.values[field] = parsed.value;
    delete this.#state.errors[field];
    this.#state.values['extrusion-width'] = deriveExtrusionWidth(parsed.value);
    delete this.#state.errors['extrusion-width'];
    this.#syncFlowPair();
    this.#notify();
  }

  /**
   * Parse and validate one edited decimal field, store it when valid, and
   * keep the previous valid value when not (blueprint 5.3 and 8.6).
   * @param {string} fieldId Kebab-case field identifier.
   * @param {string} rawText Control text to validate.
   */
  setFieldValue(fieldId, rawText) {
    if (!FIELD_IDS.includes(fieldId)) {
      throw new Error(`Unknown field identifier: ${fieldId}`);
    }
    if (fieldId === 'nozzle-diameter') {
      this.setNozzleDiameter(rawText);
      return;
    }
    const parsed = parseDecimalText(String(rawText));
    if (parsed.ok) {
      this.#state.values[fieldId] = parsed.value;
      delete this.#state.errors[fieldId];
    } else {
      this.#state.errors[fieldId] = { field: fieldId, code: parsed.code };
    }
    this.#syncFlowPair();
    this.#notify();
  }

  /**
   * Flow-pair sync (blueprint 4.2): store the primary value of the active
   * mode into the editable field of the other mode, so a mode flip shows
   * values that already agree and no rounding drift appears. Full precision
   * is stored; only rendering rounds. Skipped while any field holds an
   * error, because the readouts are unavailable then.
   */
  #syncFlowPair() {
    if (Object.keys(this.#state.errors).length > 0) {
      return;
    }
    const values = this.#state.values;
    if (this.#state.mode === 'flow') {
      values['target-flow'] = solveVolumetricFlow({
        layerHeight: values['layer-height'],
        extrusionWidth: values['extrusion-width'],
        printSpeed: values['print-speed'],
      });
    } else {
      values['print-speed'] = solvePrintSpeed({
        targetFlow: values['target-flow'],
        layerHeight: values['layer-height'],
        extrusionWidth: values['extrusion-width'],
      });
    }
  }

  /**
   * Full snapshot for rendering: state plus the display result. Computing
   * never fails because it consumes only validated values (invariant 4).
   * When any field carries an error, both readouts are absent and the view
   * shows an em dash (blueprint 8.4).
   * @returns {object} Frozen-by-convention snapshot.
   */
  getSnapshot() {
    const values = this.#state.values;
    const mode = this.#state.mode;
    const flow = solveVolumetricFlow({
      layerHeight: values['layer-height'],
      extrusionWidth: values['extrusion-width'],
      printSpeed: values['print-speed'],
    });
    const activeFlow = mode === 'flow' ? flow : values['target-flow'];
    const primaryRaw =
      mode === 'flow'
        ? flow
        : solvePrintSpeed({
            targetFlow: values['target-flow'],
            layerHeight: values['layer-height'],
            extrusionWidth: values['extrusion-width'],
          });
    const primaryPrecision =
      mode === 'flow' ? DISPLAY_PRECISION.volumetricFlow : DISPLAY_PRECISION.printSpeed;
    const feedRaw = filamentFeedRate({
      activeFlow,
      filamentDiameter: values['filament-diameter'],
    });
    const hidden = Object.keys(this.#state.errors).length > 0;
    return {
      mode,
      values: { ...values },
      errors: Object.values(this.#state.errors),
      primary: hidden ? null : roundHalfUp(primaryRaw, primaryPrecision),
      primaryPrecision,
      feedRate: hidden ? null : roundHalfUp(feedRaw, DISPLAY_PRECISION.feedRate),
      feedRatePrecision: DISPLAY_PRECISION.feedRate,
    };
  }

  #notify() {
    const snapshot = this.getSnapshot();
    for (const listener of [...this.#listeners]) {
      listener(snapshot);
    }
  }
}
