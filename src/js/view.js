/**
 * Binder and renderer. The only module that reads controls and writes the
 * document (CODEBASE.md section 3). Translates control events into store
 * calls and store snapshots into control updates. Holds no formulas.
 */

import { DISPLAY_PRECISION, roundHalfUp } from './calc.js';
import { FIELD_DEFS, FORMULA_TEXT, PRIMARY_LABEL, PRIMARY_UNIT } from './fields.js';

/** Live-region throttle: announce after a half-second pause in editing. */
const ANNOUNCE_DELAY_MS = 500;

/** Em dash shown in place of a readout when any field has an error. */
const NO_VALUE_TEXT = '\u2014';

/**
 * Plain-language error messages (BLUEPRINT.md 7.4 and 8): each names the
 * field and states the fix. Kept here so the store stays wording-free.
 */
const ERROR_MESSAGES = Object.freeze({
  empty: (label) => `${label} is required. Enter a decimal number.`,
  'not-a-number': (label) => `${label} must be a decimal number, for example 0.4.`,
  'not-positive': (label) => `${label} must be greater than zero.`,
});

const DECIMAL_FIELDS = FIELD_DEFS.filter((def) => def.kind === 'decimal');

/**
 * Inputs that receive flow-pair sync write-back (blueprint 4.2) render at
 * their display precision so a mode flip shows clean, agreeing numbers.
 */
const INPUT_DECIMALS = Object.freeze({
  'print-speed': DISPLAY_PRECISION.printSpeed,
  'target-flow': DISPLAY_PRECISION.volumetricFlow,
});

/**
 * Text for an input that is not focused.
 * @param {string} fieldId Kebab-case field identifier.
 * @param {number} value Stored value.
 * @returns {string} Raw text, or display-precision text for synced fields.
 */
function formatFieldValue(fieldId, value) {
  const decimals = INPUT_DECIMALS[fieldId];
  if (decimals === undefined) {
    return String(value);
  }
  return roundHalfUp(value, decimals).toFixed(decimals);
}

function element(id) {
  const node = document.getElementById(id);
  if (!node) {
    throw new Error(`Required element missing from the page: #${id}`);
  }
  return node;
}

/**
 * Collect every DOM reference once so render does no repeated queries.
 */
function collectElements() {
  const inputs = {};
  const errorSlots = {};
  const wrappers = {};
  for (const def of FIELD_DEFS) {
    wrappers[def.id] = document.querySelector(`[data-field="${def.id}"]`);
    errorSlots[def.id] = element(`${def.id}-error`);
    if (def.kind === 'decimal') {
      inputs[def.id] = element(`${def.id}-input`);
    }
  }
  return {
    modeRadios: [...document.querySelectorAll('input[name="solve-mode"]')],
    nozzle: element('nozzle-diameter-input'),
    inputs,
    errorSlots,
    wrappers,
    primaryLabel: element('primary-label'),
    primaryIcons: {
      flow: element('primary-icon-flow'),
      speed: element('primary-icon-speed'),
    },
    primaryValue: element('primary-value'),
    primaryUnit: element('primary-unit'),
    feedValue: element('feed-rate-value'),
    formulaText: element('formula-text'),
    live: element('result-live'),
  };
}

/**
 * Connect the store to the page and render the defaults once.
 * @param {import('./state.js').StateStore} store Owning state store.
 * @returns {() => void} Dispose function that detaches listeners and timers.
 */
export function bindView(store) {
  const els = collectElements();
  const cleanups = [];
  let announceTimer = null;

  /**
   * Throttled polite announcement of the primary readout. The visible text
   * updates immediately; the live region sees one update per half-second
   * pause (blueprint 10.5).
   */
  function announce(snapshot) {
    if (announceTimer !== null) {
      clearTimeout(announceTimer);
    }
    announceTimer = setTimeout(() => {
      announceTimer = null;
      const value =
        snapshot.primary === null
          ? 'not available'
          : `${snapshot.primary.toFixed(snapshot.primaryPrecision)} ${PRIMARY_UNIT[snapshot.mode]}`;
      els.live.textContent = `${PRIMARY_LABEL[snapshot.mode]}: ${value}`;
    }, ANNOUNCE_DELAY_MS);
  }

  function renderFieldState(snapshot) {
    for (const def of FIELD_DEFS) {
      const error = snapshot.errors.find((entry) => entry.field === def.id);
      const control = def.kind === 'choice' ? els.nozzle : els.inputs[def.id];
      const slot = els.errorSlots[def.id];
      const isActive = error !== undefined;
      slot.hidden = !isActive;
      els.wrappers[def.id]?.classList.toggle('field--invalid', isActive);
      if (isActive) {
        slot.querySelector('span').textContent = ERROR_MESSAGES[error.code](def.label);
        control.setAttribute('aria-invalid', 'true');
      } else {
        control.removeAttribute('aria-invalid');
      }
    }
  }

  function render(snapshot) {
    for (const radio of els.modeRadios) {
      radio.checked = radio.value === snapshot.mode;
    }
    els.nozzle.value = String(snapshot.values['nozzle-diameter']);
    for (const def of DECIMAL_FIELDS) {
      const input = els.inputs[def.id];
      // Skip the focused control so an invalid edit keeps its text for
      // correction (blueprint 8.6).
      if (document.activeElement !== input) {
        input.value = formatFieldValue(def.id, snapshot.values[def.id]);
      }
      // The flow-related field a mode does not use is hidden entirely: its
      // value stays in the store, only the control leaves the view
      // (blueprint 5.2).
      const visible = def.roles[snapshot.mode] === 'input';
      if (els.wrappers[def.id]) {
        els.wrappers[def.id].hidden = !visible;
      }
    }
    renderFieldState(snapshot);
    els.primaryLabel.textContent = PRIMARY_LABEL[snapshot.mode];
    // The label icon reuses the parameter-box drawing for the same quantity:
    // droplet for volumetric flow, gauge for print speed. Decorative only.
    // SVG elements have no `hidden` IDL property, so toggle the attribute
    // itself; app.css hides `[hidden]` result icons explicitly.
    els.primaryIcons.flow.toggleAttribute('hidden', snapshot.mode !== 'flow');
    els.primaryIcons.speed.toggleAttribute('hidden', snapshot.mode !== 'speed');
    els.primaryUnit.textContent = PRIMARY_UNIT[snapshot.mode];
    els.primaryValue.textContent =
      snapshot.primary === null
        ? NO_VALUE_TEXT
        : snapshot.primary.toFixed(snapshot.primaryPrecision);
    els.feedValue.textContent =
      snapshot.feedRate === null
        ? NO_VALUE_TEXT
        : snapshot.feedRate.toFixed(snapshot.feedRatePrecision);
    els.formulaText.textContent = FORMULA_TEXT[snapshot.mode];
    announce(snapshot);
  }

  function listen(target, type, handler) {
    target.addEventListener(type, handler);
    cleanups.push(() => target.removeEventListener(type, handler));
  }

  for (const radio of els.modeRadios) {
    listen(radio, 'change', () => store.setMode(radio.value));
  }
  listen(els.nozzle, 'change', () => store.setNozzleDiameter(els.nozzle.value));
  for (const def of DECIMAL_FIELDS) {
    const input = els.inputs[def.id];
    listen(input, 'input', () => store.setFieldValue(def.id, input.value));
  }

  const unsubscribe = store.subscribe(render);
  render(store.getSnapshot());

  return function dispose() {
    if (announceTimer !== null) {
      clearTimeout(announceTimer);
      announceTimer = null;
    }
    unsubscribe();
    for (const cleanup of cleanups) {
      cleanup();
    }
  };
}
