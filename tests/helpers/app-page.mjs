/**
 * Shared page actions and read helpers for the end-to-end suites.
 * Locators reuse the kebab-case field identifiers (CODEBASE.md section 6.4).
 */

/**
 * Open the app in a fresh browser context.
 * @param {object} browser Running Playwright browser.
 * @param {string} url Test server root URL.
 * @returns {Promise<{ context: object, page: object }>}
 */
export async function openApp(browser, url) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForSelector('#primary-value');
  return { context, page };
}

/**
 * @param {object} page Playwright page.
 * @returns {Promise<string>} Visible primary readout text.
 */
export function primaryText(page) {
  return page.locator('#primary-value').textContent();
}

/**
 * @param {object} page Playwright page.
 * @returns {Promise<string>} Primary readout label.
 */
export function primaryLabel(page) {
  return page.locator('#primary-label').textContent();
}

/**
 * @param {object} page Playwright page.
 * @returns {Promise<string>} Primary readout unit text.
 */
export function primaryUnit(page) {
  return page.locator('#primary-unit').textContent();
}

/**
 * @param {object} page Playwright page.
 * @returns {Promise<string>} Feed rate readout text.
 */
export function feedRateText(page) {
  return page.locator('#feed-rate-value').textContent();
}

/**
 * @param {object} page Playwright page.
 * @param {string} fieldId Kebab-case field identifier.
 * @returns {Promise<string>} Current input value of the field.
 */
export function fieldValue(page, fieldId) {
  return page.locator(`#${fieldId}-input`).inputValue();
}

/**
 * Replace the text of a decimal field, firing input events like typing.
 * @param {object} page Playwright page.
 * @param {string} fieldId Kebab-case field identifier.
 * @param {string} value New control text; use '' to clear.
 */
export async function fillField(page, fieldId, value) {
  await page.locator(`#${fieldId}-input`).fill(String(value));
}

/**
 * Pick a nozzle diameter from the select control.
 * @param {object} page Playwright page.
 * @param {number|string} value Choice value, for example 0.6.
 */
export async function chooseNozzle(page, value) {
  await page.selectOption('#nozzle-diameter-input', String(value));
}

/**
 * Select a solve mode by its radio control.
 * @param {object} page Playwright page.
 * @param {'flow' | 'speed'} mode Mode to activate.
 */
export async function chooseMode(page, mode) {
  await page.check(`#mode-${mode}`);
}

/**
 * Visible error message for one field, or an empty string when valid.
 * @param {object} page Playwright page.
 * @param {string} fieldId Kebab-case field identifier.
 * @returns {Promise<string>}
 */
export async function errorText(page, fieldId) {
  const slot = page.locator(`#${fieldId}-error`);
  if (await slot.isHidden()) {
    return '';
  }
  return (await slot.textContent()).trim();
}

/**
 * Whether the editable control of a field is currently shown.
 * @param {object} page Playwright page.
 * @param {string} fieldId Kebab-case field identifier.
 * @returns {Promise<boolean>}
 */
export function isFieldEditable(page, fieldId) {
  return page.locator(`#${fieldId}-input`).isVisible();
}

/**
 * Whether the field wrapper is currently shown in the active mode.
 * @param {object} page Playwright page.
 * @param {string} fieldId Kebab-case field identifier.
 * @returns {Promise<boolean>}
 */
export function isFieldVisible(page, fieldId) {
  return page.locator(`[data-field="${fieldId}"]`).isVisible();
}
