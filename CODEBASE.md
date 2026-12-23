# CODEBASE — Physical mapping

Maps `BLUEPRINT.md` components to files in this repository. Paths are relative
to the repository root.

Status: implemented. The `src/` tree, unit tests, and end-to-end tests exist
and pass on this machine.

## 1. Target stack

| Item                 | Choice                                                                                                   |
| -------------------- | -------------------------------------------------------------------------------------------------------- |
| Markup               | HTML5, single document                                                                                   |
| Styling              | CSS3, custom properties, no preprocessor                                                                 |
| Logic                | ECMAScript 2022 modules, browser native                                                                  |
| Build step           | None. No bundler, no transpiler                                                                          |
| Runtime dependencies | None, zero third-party files shipped                                                                     |
| Package manager      | Not used at runtime. `package.json` exists only to declare module type and scripts, with no dependencies |
| Local server         | `python3 -m http.server` (operator command, stdlib)                                                      |
| Unit test runner     | `node --test` (Node 26 built-in; takes glob patterns or directory paths)                                 |
| End-to-end runner    | `node --test` driving the environment-installed Playwright library                                       |
| Lint and format      | `biome check` (environment-installed, Biome 2.x schema)                                                  |
| Browser              | Evergreen Chromium, Firefox, Safari. No pinned versions                                                  |

## 2. Directory tree

```
/work
├── README.md                        User documentation: what the page does
├── CONTRIBUTING.md                  Developer setup, commands, script usage
├── BLUEPRINT.md                     Architecture specification
├── CODEBASE.md                      This mapping
├── CHANGELOG.md                     Release notes, newest version first
├── AGENTS.md                        Repository working rules
├── VERSION                          Release version, one X.Y.Z string
├── package.json                     Module type and script shortcuts, no deps
├── biome.json                       Lint and format rules for src, tests, scripts
├── todo.txt                         Session task list, gitignored
├── .gitignore                       Excludes tmp/, todo.txt, node_modules/
├── .github/
│   └── workflows/
│       └── deploy-pages.yml         Publishes src/ to GitHub Pages on push to main
├── scripts/
│   ├── bump-version.sh              Raises VERSION by patch, minor, or major
│   ├── validate-changelog.sh        Checks CHANGELOG.md against VERSION
│   └── verify-codebase-sync.sh      Checks every path listed here exists
├── docs/
│   └── memory/
│       ├── INDEX.md                 Lookup table for archived notes
│       └── archive/                 One file per decision, preference, warning
├── src/
│   ├── index.html                   Document entry, page shell, panel order
│   ├── css/
│   │   ├── tokens.css               Colour tokens, the single source of truth
│   │   ├── base.css                 Box model, typography, focus, sr-only
│   │   ├── app.css                  Header, panel frame, layout, footer
│   │   ├── controls.css             Mode selector and field styling
│   │   ├── readouts.css             Primary value, feed rate, sticky strip
│   │   └── decor.css                Watermarks, inner depth, motion
│   └── js/
│       ├── main.js                  Composition root: store + view wiring
│       ├── fields.js                Field catalogue, blueprint 7.1
│       ├── calc.js                  Calculation engine, blueprint 4.2
│       ├── state.js                 State store, validation, notifications
│       └── view.js                  DOM render and event binding (binder)
└── tests/
    ├── helpers/
    │   ├── toolchain.mjs            Locates Playwright and Chromium binaries
    │   ├── server.mjs               Starts and stops the static test server
    │   └── app-page.mjs             Shared page actions and read helpers
    ├── unit/
    │   ├── calc.test.js             Relations, rounding, parse rules
    │   ├── fields.test.js           Catalogue defaults, steps, visibility
    │   └── state.test.js            Transitions, invariants, error mapping
    └── e2e/
        ├── flow-mode.test.js        Blueprint criteria 1, 2, 4, 7, 10, 13
        ├── speed-mode.test.js       Blueprint criteria 3, 4, 7
        ├── validation.test.js       Blueprint criteria 5, 6
        ├── keyboard.test.js         Blueprint criterion 8
        ├── responsive.test.js       Blueprint criterion 9, four viewports
        └── footer.test.js           Blueprint criterion 12, footer links
```

## 3. Component to file mapping

| Blueprint component        | Physical file                                                       | Notes                                                            |
| -------------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Application shell          | `src/index.html`, `src/css/tokens.css`, `base.css`, `app.css`       | Tokens, base rules, layout, no logic                             |
| Mode selector              | `src/index.html` markup, `src/css/controls.css`, `src/js/view.js`   | Radio pair semantics live in markup, state change in binder      |
| Parameter controls         | `src/index.html` markup, `src/css/controls.css`, `src/js/fields.js` | Catalogue drives labels, units, steps, error slots               |
| Result display             | `src/index.html` markup, `src/css/readouts.css`, `src/js/view.js`   | Heading, live region, primary value, mode label icon, foot rule  |
| Formula reference          | `src/index.html` markup, `src/js/fields.js`                         | Two fixed text blocks, one per mode                              |
| Footer credit              | `src/index.html` markup, `src/css/app.css`                          | Author line and two external links, no logic                     |
| Decorative layer           | `src/css/decor.css`, inline SVG in `src/index.html`                 | Watermarks, inner depth, ticks, motion; carries no meaning       |
| Binder                     | `src/js/view.js`                                                    | Only file that reads controls and writes the document            |
| State store                | `src/js/state.js`                                                   | Sole owner of the state record; flow-pair sync per blueprint 4.2 |
| Calculation engine         | `src/js/calc.js`                                                    | Pure, no `document`, no `window`                                 |
| Field definition catalogue | `src/js/fields.js`                                                  | One entry per parameter, blueprint 7.1                           |
| Entry point, page load     | `src/js/main.js`                                                    | Loads defaults, renders once                                     |

## 4. Entry points

| Purpose                  | Exact path or command                                                           |
| ------------------------ | ------------------------------------------------------------------------------- |
| Browser entry            | `src/index.html`                                                                |
| Script entry             | `src/js/main.js`, loaded as a module from `index.html`                          |
| Styles entry             | `src/css/`: tokens, base, app, controls, readouts, decor, in that order         |
| Manual run               | `python3 -m http.server -d src 8000`, open `http://localhost:8000/`             |
| Unit tests               | `node --test "tests/unit/*.test.js"`                                            |
| End-to-end tests         | `node --test "tests/e2e/*.test.js"`                                             |
| All tests                | `node --test --test-reporter=spec "tests/unit/*.test.js" "tests/e2e/*.test.js"` |
| Lint and format check    | `biome check src tests scripts`                                                 |
| Format write             | `biome check --write src tests scripts`                                         |
| Documentation sync check | `scripts/verify-codebase-sync.sh`                                               |
| Pages deploy             | `.github/workflows/deploy-pages.yml`, on push to `main` or manual dispatch      |
| Version bump             | `scripts/bump-version.sh [patch \| minor \| major]`                             |
| Changelog check          | `scripts/validate-changelog.sh`                                                 |

## 5. Naming conventions

| Thing                   | Convention                                             | Example                              |
| ----------------------- | ------------------------------------------------------ | ------------------------------------ |
| Files and directories   | kebab-case                                             | `app-page.mjs`, `flow-mode.test.js`  |
| Variables and functions | camelCase                                              | `solveVolumetricFlow`                |
| Classes                 | PascalCase                                             | `StateStore`                         |
| Constants               | UPPER_SNAKE_CASE                                       | `NOZZLE_CHOICES`                     |
| Field identifiers       | kebab-case, shared by markup, CSS, state, tests        | `extrusion-width`                    |
| HTML ids                | `<field identifier>-input`, `<field identifier>-error` | `layer-height-input`                 |
| CSS custom properties   | `--<role>-<name>`                                      | `--surface-panel`                    |
| CSS classes             | kebab-case, one per component or state                 | `result-value`, `field--invalid`     |
| Test files              | `<subject>.test.js`                                    | `calc.test.js`                       |
| Commit subjects         | Conventional Commits, 50 characters                    | `feat(calc): add feed rate relation` |

## 6. Implementation rationale

1. **Modules without a build.** Browsers load ES modules natively, so `src/js`
   ships as written. A root `package.json` with `"type": "module"` lets
   `node --test` import the same `.js` files. Unit tests therefore exercise
   shipped code instead of a copy. `.mjs` extensions were rejected because the
   operator's own `python -m http.server` workflow must serve the same files
   that tests cover.
2. **Node-testable core.** `calc.js`, `fields.js`, and `state.js` must not
   reference `document`, `window`, or timers. That constraint is what allows
   Node to import them with no browser, no jsdom, and no dependency install.
   Error message wording lives in `view.js`, so the store stays wording-free.
3. **One DOM door.** `view.js` is the only module that queries or mutates the
   document, and `main.js` is the only module that connects store to view.
   Blueprint layer rules become an import check rather than a review opinion.
4. **Single field identifier.** Markup ids, CSS hooks, state keys, error
   objects, and test locators all reuse the kebab-case field identifier from
   `fields.js`, so a renamed field breaks tests instead of drifting silently.
5. **Playwright without an install.** No package may be added to this
   repository. `tests/helpers/toolchain.mjs` resolves the library entry in this
   order: `PLAYWRIGHT_ENTRY`, then a normal `playwright` import, then
   `playwright/index.mjs` under `$HOME/node_modules`,
   `/usr/local/lib/node_modules`, and `npm root -g`. A clear failure message
   names the variable to set.
6. **Chromium path must be explicit.** The installed Playwright build asks for
   browser revision 1255 while this machine caches revision 1247. Launches fail
   unless an executable path is passed. `tests/helpers/toolchain.mjs` therefore
   picks `CHROME_EXECUTABLE` when set, otherwise the newest
   `chromium-*/chrome-linux*/chrome` under
   `${PLAYWRIGHT_BROWSERS_PATH:-$HOME/.cache/ms-playwright}`. Verified working
   on this machine.
7. **Test server mirrors the manual one.** `tests/helpers/server.mjs` spawns
   `python3 -u -m http.server --bind 127.0.0.1` on port `0` (OS-assigned, read
   from the unbuffered startup line; the `-u` flag is required because Python
   block-buffers stdout on pipes), waits until the port answers, and
   terminates the process in teardown. Modules need a JavaScript content type,
   which a `file://` open cannot provide, so tests always run over HTTP.
8. **No asset pipeline.** No icon files, no web fonts, no content scripts, no
   service worker, no manifest. Icons are inline and decorative, which keeps
   the page offline by construction and removes registry upkeep. The tab icon
   follows the same rule: a `link rel="icon"` in `index.html` carries the gauge
   as an SVG data URI, so it adds no file and no request. A browser that needs a
   bitmap touch icon, such as iOS Home Screen, shows its own fallback.
9. **Hidden attribute over display rules.** An author `display: flex` or
   `display: grid` rule overrides the UA `[hidden] { display: none }` default
   and leaves hidden fields or stale error slots visible. The two display
   rules in `controls.css` that could collide (`.field`, `.field-error`) are
   therefore scoped to `:not([hidden])` instead of using `!important`.
   Each base rule sits above its scoped display rule so specificity only ever
   ascends, which is also what Biome's `noDescendingSpecificity` check wants.
   Inactive flow-related fields hide their whole wrapper, so no disabled
   boxes or companion text appear. Caught by the test suites.
10. **Seamless flips store raw values.** The flow-pair sync (blueprint 4.2)
    stores the full-precision primary value in the sibling field and never
    the rounded display value; `view.js` formats the two synced inputs with
    `roundHalfUp` at their display precision. Round-tripping a mode flip is
    therefore exact in the store and clean on screen.
11. **Six stylesheets, one concern each.** `app.css` reached 323 lines, past the
    hard limit in `.opencode/RULES.md` 16, so the shell was split by concern:
    `tokens.css` holds every colour value in one place (blueprint 11.1),
    `base.css` the box model, typography, focus ring, and the screen-reader-only
    utility, `app.css` the header, panel frame, formula block, footer, and
    responsive grid, `controls.css` the mode selector and fields, `readouts.css`
    the two readouts and the sticky strip, and `decor.css` the ornamental layer.
    Load order is tokens, base, app, controls, readouts, decor. Cascade order
    survives the split because whole rule groups moved, their 720 px media-query
    parts included: `.results-heading` keeps its `display: none` before the query
    that re-shows it, and `decor.css` stays last so its watermarks and focus
    outlines still win. Deleting the `decor.css` link still leaves a complete,
    readable page (blueprint 10.10).
12. **Watermarks are backgrounds, not elements.** Each panel gets one oversized
    outline drawing as an inline SVG data URI at 13 percent alpha or less,
    pushed into the corner with a negative background position so the panel edge
    crops it. Nothing enters the DOM, so assistive technology, the tab order,
    and the existing locators are untouched, and the page still makes no network
    requests. `prefers-reduced-motion` removes the colour transitions and
    `forced-colors` removes the watermarks and inner shading.
13. **Wide readout fills its own box.** From 720 px the two right-hand boxes
    share the column height 3 to 2 (`minmax(min-content, 3fr)` for the results
    row and `minmax(min-content, 2fr)` for the reference row in `app.css`), the
    heading sits at the top under the shared 24 px box padding, and the two
    readouts stay together as a group centred in the height below it.
    Two traps are handled there: `.result-block` carries `flex: 1 1 160px`,
    which is a width on the mobile strip but a height in the desktop column, so
    the query in `readouts.css` resets it to `0 0 auto` and centres the pair with
    `margin-top: auto` and `margin-bottom: auto`; and the Results heading is
    `display: none` below 720 px to keep the sticky strip short, so the section
    carries `aria-label="Results"` instead of `aria-labelledby`.

## 7. Environment variables for tests

All optional. Defaults suit this machine.

| Variable             | Default                      | Meaning                                                                               |
| -------------------- | ---------------------------- | ------------------------------------------------------------------------------------- |
| `APP_PORT`           | `0` (OS-assigned)            | Port for the test static server; fixed values collide when test files run in parallel |
| `PLAYWRIGHT_ENTRY`   | auto-detected                | Absolute path to the Playwright module entry                                          |
| `CHROME_EXECUTABLE`  | newest cached Chromium       | Browser binary to launch                                                              |
| `BROWSERS_CACHE_DIR` | `$HOME/.cache/ms-playwright` | Browser cache root                                                                    |

## 8. Registry obligations

1. Creating, renaming, or deleting any file requires updating this file and
   `CONTRIBUTING.md` in the same change.
2. `scripts/verify-codebase-sync.sh` parses the paths in sections 2 and 4 and
   fails on any missing path or any source file absent from this document.
3. Adding a field means one entry in `fields.js`, one markup block, one
   acceptance row in `BLUEPRINT.md` section 13, and unit plus end-to-end cases.
4. `tmp/`, `todo.txt`, and `node_modules/` stay out of version control through
   `.gitignore`. `todo.txt` is a session workflow file, so it appears in the
   tree above but never in a commit.
