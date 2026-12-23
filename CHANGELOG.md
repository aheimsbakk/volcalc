# Changelog

## [0.5.3] - 2026-12-23

- **why:** The agent framework files were updated in place, so the repository records them and the build follows the rules they now state
- **model:** kompis/qwen3.8-flash-next-unsloth-ud-q3_k_xl
- **tags:** agent-rules, naming, references, docs

### Added

- `.opencode/RULES.md` rule 29 Self-Contained References: committed text states its intent in plain language, and a citation to a durable record may add to that statement but never take its place
- Rule 19 now also greps changed files for task-local shorthand markers; rule 20 now also greps the repository for a planning artifact's marker vocabulary before deleting it

### Changed

- `.opencode/RULES.md` resolves conflicts by whole section now: Security, then Workflow & Scoping (I), then Architecture, Development, Documentation
- `AGENTS.md` runs `scripts/verify-codebase-sync.sh` for the sync check, the path the renamed script now provides, and its headings lost the blank lines
- `.opencode/agents/vibe.md` tells the agent to use clear language and names the renamed sync script in the post-implementation phase

## [0.5.2] - 2026-12-23

- **why:** The updated repository rules name the sync check in kebab-case and cap any file at 300 lines, so the script, the stylesheet, and the docs now match them
- **model:** kompis/qwen3.8-flash-next-unsloth-ud-q3_k_xl
- **tags:** rules, naming, css, tooling, docs

### Changed

- `scripts/verify_codebase_sync.sh` became `scripts/verify-codebase-sync.sh`, the kebab-case name `AGENTS.md` asks for
- `src/css/app.css` (323 lines) split by concern: `tokens.css` holds every colour value, `base.css` the box model, typography, focus ring, and `.visually-hidden`, `app.css` the header, panel frame, formula block, footer, and responsive grid, `readouts.css` the solved value, feed rate, and sticky strip. `src/index.html` loads tokens, base, app, controls, readouts, decor
- `src/css/controls.css` writes each base rule before its `:not([hidden])` display rule, which clears both Biome `noDescendingSpecificity` warnings
- `biome.json` pins schema 2.6.11 to match the installed CLI, so the config-mismatch notice is gone
- `CODEBASE.md` and `CONTRIBUTING.md` corrected the stylesheet map, the `.gitignore` contents, and the claim that `node --test` rejects directory paths
- `docs/memory` replaced the note that claimed `node --test` needs glob patterns; it now keeps only the `python3 -m http.server -u` warning

### Fixed

- `tests/helpers/server.mjs` discarded the teardown rejection of `once(child, 'exit')`. The outcome is now named on stderr when the server is still running or reports an error, so a leaked process stops being silent

## [0.5.1] - 2026-11-29

- **why:** The name promised speed while the page solves flow first, and slicers label that value "Max volumetric speed", so the page now says so
- **model:** kompis/qwen3.8-flash-next-iq3_s
- **tags:** naming, copy, slicer

### Changed

- Page title and `<h1>` now read "Volumetric Flow Calculator" (`src/index.html`)
- The intro text ends with: Note that slicers often call volumetric flow "Max volumetric speed" (`src/index.html`)

### Added

- `BLUEPRINT.md` scope item 8 and acceptance criterion 13; intro-text test in `tests/e2e/flow-mode.test.js`

## [0.5.0] - 2026-11-28

- **why:** Help operators tie the solved value to its parameter at a glance
- **model:** kompis/qwen3.8-flash-next-iq3_s
- **tags:** icons, results, footer, e2e

### Added

- Mode icon in front of the primary label in `src/index.html`: the droplet from the Target flow field in flow mode, the gauge from the Print speed field in speed mode, swapped by `src/js/view.js` per render
- Icon-swap test in `tests/e2e/flow-mode.test.js`

### Fixed

- SVG elements ignore the UA `[hidden]` rule and lack the `hidden` IDL property: `view.js` now uses `toggleAttribute('hidden', ...)` and `app.css` adds `.result-icon[hidden] { display: none }`; noted in `docs/memory`
- The long repository URL in the footer caused horizontal scrolling at 320 px (caught by the responsive suite): `overflow-wrap: anywhere` and `min-width: 0` on the footer link

## [0.4.0] - 2026-11-28

- **why:** Credit the author on the page and point readers to the homepage and the source
- **model:** kompis/qwen3.8-flash-next-iq3_s
- **tags:** footer, links, accessibility, author-credit

### Added

- Footer in `src/index.html`: "Created by: Arnulf Heimsbakk", a link to https://sanntid.org, and a link to https://github.com/aheimsbakk/volcalc; only the addresses are links
- `tests/e2e/footer.test.js`: blueprint criterion 12 — author line, both hrefs, and 44 px link targets at 320 px width
- `BLUEPRINT.md` scope item 7, layout rule 12.9, and acceptance criterion 12; `CODEBASE.md` maps the footer credit and the new test

### Changed

- Tab order now ends with the footer links (`BLUEPRINT.md` 10.3)

## [0.3.0] - 2026-11-28

- **why:** Publish the page on GitHub Pages so operators need no self-hosting
- **model:** kompis/qwen3.8-flash-next-iq3_s
- **tags:** deploy, github-pages, ci, docs-sync

### Added

- `.github/workflows/deploy-pages.yml`: uploads `src/` as the Pages artifact and deploys it on push to `main` or manual dispatch, with no build step and pinned actions (`checkout@v7.0.1`, `upload-pages-artifact@v5.0.0`, `deploy-pages@v5.0.1`)
- `CONTRIBUTING.md`: a Deploy section naming the trigger, the Pages source setting, and the site address

### Changed

- `AGENTS.md` CI rule now allows exactly one workflow and keeps lint and tests local
- `BLUEPRINT.md` Delivery row and `CODEBASE.md` tree and entry points record the Pages publication

## [0.2.0] - 2026-11-28

- **why:** Make the page more visually interesting without weakening contrast, touch targets, or the plain readout
- **model:** kompis/qwen3.8-flash-next-unsloth-ud-iq4_xs
- **tags:** styling, accessibility, layout, icons

### Added

- `src/css/decor.css`: ornamental layer — one cropped corner watermark per box, a 1 px inner highlight on cards, inner shading in the mode track and input wells, hover colour changes, and the formula rules
- `src/css/controls.css`: mode selector and field styling, split out of `app.css` so each sheet holds one concern
- Decorative icons on the six field labels and on all three box headings, including a new visible Results heading with its own icon from 720 px
- Tab icon in `src/index.html`: the header gauge as an `image/svg+xml` data URI, so it adds no file and no request

### Changed

- Right column splits 3 to 2 between the results and formula boxes; the two readouts now group together, separated by a 64 px tick, with the solved value at 48 px from 720 px
- Every box uses one padding value on all four sides: 16 px below 720 px and 24 px from there, so headings in the same row line up
- All decorative icons use the accent colour (5.7:1 on the panel surface); the feed rate icon becomes a filament strand with a down arrow, replacing the droplet
- `forced-colors` removes watermarks and inner shading, `prefers-reduced-motion` removes the 140 ms colour transitions, and `BLUEPRINT.md` records both plus the new layout rules

## [0.1.0] - 2026-11-28

- **why:** Build the calculator from the agreed blueprint and keep numbers consistent when flipping solve modes
- **model:** kompis/qwen3.8-flash-next-unsloth-ud-iq4_xs
- **tags:** implementation, testing, layout, state-sync

### Added

- `src/` application: `index.html` shell, `css/app.css` tokens and responsive
  layout, and ES modules `calc.js`, `fields.js`, `state.js`, `view.js`,
  `main.js` (blueprint 4.2, 5, 7.1)
- Flow-pair sync: each solved value is stored in the field the other mode
  edits, so mode flips keep the numbers (blueprint 4.2, criterion 10)
- Unit suite (35 tests) and Playwright end-to-end suite (21 tests) covering
  acceptance criteria 1-11, plus shared helpers under `tests/helpers/`
- `README.md`, `package.json`, `biome.json`, and
  `scripts/verify_codebase_sync.sh`
- Desktop layout: reference block sits under the results in the right column,
  and both right-hand boxes match the controls box height (criterion 11)

### Changed

- `BLUEPRINT.md`: hide the inactive mode's flow-related field instead of
  showing it read-only (5.2, 7.1); criteria 3-4 reworded for flow-pair sync
- `CONTRIBUTING.md`: test commands pass glob patterns, as Node 26 requires

## [0.0.1] - 2026-11-28

- **why:** Agree on the architecture before writing code, so implementation has a fixed target
- **model:** kompis/qwen3.8-flash-next-unsloth-ud-iq4_xs
- **tags:** architecture, specification, release-tooling

### Added

- `BLUEPRINT.md`: domain model with six print parameters, the two solve modes,
  state invariants, payload contracts, validation rules, accessibility
  requirements, and nine acceptance criteria with worked numbers.
- `CODEBASE.md`: component-to-file mapping, entry points, naming conventions,
  and the zero-install toolchain (Node test runner, environment Playwright,
  Biome, `python -m http.server`).
- `scripts/bump-version.sh` and `scripts/validate-changelog.sh`: version and
  changelog upkeep, documented in `CONTRIBUTING.md`.
- `docs/memory/`: decisions, preferences, and the Playwright browser revision
  warning captured during this session.

### Changed

- `.gitignore` now excludes `node_modules/`, as recorded in `CODEBASE.md`.
