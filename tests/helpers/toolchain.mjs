/**
 * Locates the environment Playwright library and a launchable Chromium
 * binary without installing anything into this repository
 * (CODEBASE.md sections 6.5 and 6.6).
 */

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

async function importFromEntry(file) {
  if (!existsSync(file)) {
    return null;
  }
  try {
    return await import(pathToFileURL(file).href);
  } catch (cause) {
    throw new Error(`Playwright entry found at ${file} but it failed to load.`, { cause });
  }
}

/**
 * Resolve the Playwright module. Order: `PLAYWRIGHT_ENTRY`, a normal
 * `playwright` import, then $HOME/node_modules, /usr/local/lib/node_modules,
 * and `npm root -g`.
 * @returns {Promise<object>} The playwright module namespace.
 */
export async function loadPlaywright() {
  const tried = [];

  const explicit = process.env.PLAYWRIGHT_ENTRY;
  if (explicit) {
    const resolved = path.resolve(explicit);
    const loaded = await importFromEntry(resolved);
    if (loaded) {
      return loaded;
    }
    tried.push(resolved);
  }

  try {
    return await import('playwright');
  } catch {
    // Bare specifier unavailable from this checkout; continue to file lookup.
  }

  const roots = [
    process.env.HOME && path.join(process.env.HOME, 'node_modules'),
    '/usr/local/lib/node_modules',
  ];
  try {
    roots.push(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim());
  } catch {
    // npm is absent; the remaining roots still cover this machine.
  }
  for (const root of roots) {
    if (!root) {
      continue;
    }
    for (const entry of ['playwright/index.mjs', 'playwright/index.js']) {
      const candidate = path.join(root, entry);
      tried.push(candidate);
      const loaded = await importFromEntry(candidate);
      if (loaded) {
        return loaded;
      }
    }
  }

  throw new Error(
    `Playwright is not installed where these tests can find it. ` +
      `Set PLAYWRIGHT_ENTRY to the playwright module entry. Tried: ${tried.join(', ')}.`,
  );
}

/**
 * Resolve a launchable Chromium executable. The installed Playwright build
 * may request a browser revision this machine does not cache, so an explicit
 * executable path is always passed to launch (CODEBASE.md section 6.6).
 * @returns {string} Absolute path to a Chromium binary.
 */
export function resolveChromiumExecutable() {
  const explicit = process.env.CHROME_EXECUTABLE;
  if (explicit) {
    if (existsSync(explicit)) {
      return explicit;
    }
    throw new Error(`CHROME_EXECUTABLE points to a missing file: ${explicit}`);
  }

  const cache =
    process.env.BROWSERS_CACHE_DIR ||
    process.env.PLAYWRIGHT_BROWSERS_PATH ||
    path.join(os.homedir(), '.cache', 'ms-playwright');
  if (!existsSync(cache)) {
    throw new Error(
      `No Playwright browser cache at ${cache}. Set CHROME_EXECUTABLE to a Chromium binary.`,
    );
  }

  const revisions = readdirSync(cache, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name.startsWith('chromium-'))
    .map((entry) => ({ name: entry.name, revision: Number(entry.name.slice('chromium-'.length)) }))
    .filter((entry) => Number.isFinite(entry.revision))
    .sort((a, b) => b.revision - a.revision);

  for (const entry of revisions) {
    const revisionDir = path.join(cache, entry.name);
    for (const browserDir of readdirSync(revisionDir)) {
      if (!browserDir.startsWith('chrome-linux')) {
        continue;
      }
      const chrome = path.join(revisionDir, browserDir, 'chrome');
      if (existsSync(chrome)) {
        return chrome;
      }
    }
  }

  throw new Error(
    `No Chromium binary found under ${cache}. ` +
      `Set CHROME_EXECUTABLE to a Chromium binary or populate the cache.`,
  );
}

/**
 * Launch headless Chromium with the resolved executable path.
 * @returns {Promise<object>} A running Playwright browser instance.
 */
export async function launchBrowser() {
  const { chromium } = await loadPlaywright();
  return chromium.launch({ executablePath: resolveChromiumExecutable() });
}
