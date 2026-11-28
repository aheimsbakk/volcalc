/**
 * Composition root. Creates the one state store, connects the view, and
 * renders the defaults once (BLUEPRINT.md section 7.5). This is the only
 * module that knows both the store and the view.
 */

import { StateStore } from './state.js';
import { bindView } from './view.js';

const store = new StateStore();

/** Dispose handle for teardown; the page lives until reload. */
export const dispose = bindView(store);
