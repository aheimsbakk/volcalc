# Changelog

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
