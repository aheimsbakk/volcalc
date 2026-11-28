# Changelog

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
