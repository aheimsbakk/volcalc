# Contributing

Developer guide: setup, commands, scripts, and release steps. User
documentation lives in `README.md`.

## Setup

No package installation. The project ships no third-party runtime files and
installs nothing.

| Tool       | Version on this machine              | Purpose                                         |
| ---------- | ------------------------------------ | ----------------------------------------------- |
| Node.js    | 26.5.0                               | Runs the test runner and the end-to-end harness |
| Python     | 3.13.5                               | Serves `src/` over HTTP                         |
| Biome      | environment install                  | Lint and format                                 |
| Playwright | environment install, no project copy | Drives a browser in end-to-end tests            |

`package.json` holds `"type": "module"` and script shortcuts only. It must stay
free of `dependencies` and `devDependencies`.

## Run the app

Serve the source directory and open the printed address:

```sh
python3 -m http.server -d src 8000
```

Then open `http://localhost:8000/`. Modules need a real HTTP response, so
opening `src/index.html` from the file system does not work.

## Test commands

Run them from the repository root. Node 26's `--test` treats positional
arguments as modules or glob patterns, so pass globs, not directories:

```sh
node --test "tests/unit/*.test.js"   # pure logic, no browser
node --test "tests/e2e/*.test.js"    # starts its own server and Chromium
node --test --test-reporter=spec "tests/unit/*.test.js" "tests/e2e/*.test.js"
```

End-to-end tests read these optional environment variables: `APP_PORT`,
`PLAYWRIGHT_ENTRY`, `CHROME_EXECUTABLE`, `BROWSERS_CACHE_DIR`. See
`CODEBASE.md` section 7 for defaults.

## Lint and format

```sh
biome check src tests scripts          # report problems
biome check --write src tests scripts  # rewrite files
```

## Scripts

### scripts/bump-version.sh

Raises the version in `VERSION` by one level. Run it once per completed task.

```sh
scripts/bump-version.sh patch   # 0.0.1 -> 0.0.2, fixes and refactors
scripts/bump-version.sh minor   # 0.0.1 -> 0.1.0, new features
scripts/bump-version.sh major   # 0.0.1 -> 1.0.0, breaking changes
```

Output: `0.0.0 -> 0.0.1`. The script creates `VERSION` with `0.0.0` when the
file is missing and exits with code 2 on an unknown argument.

### scripts/validate-changelog.sh

Checks that `CHANGELOG.md` has one `# Changelog` heading, a `## [<VERSION>] -
YYYY-MM-DD` section, that this section is the newest, and that it carries the
`why`, `model`, and `tags` bullets. Prints one `FAIL:` line per problem.

```sh
scripts/validate-changelog.sh
```

### scripts/verify_codebase_sync.sh

Validates that every path listed in `CODEBASE.md` exists, that the fenced
directory tree matches the disk, and that no file under `src/`, `tests/`, or
`scripts/` is missing from it. Prints one `FAIL:` line per problem and exits
non-zero on any drift.

```sh
scripts/verify_codebase_sync.sh
```

## Deploy

`.github/workflows/deploy-pages.yml` publishes `src/` to GitHub Pages. It runs
on every push to `main` and on manual dispatch from the Actions tab. There is
no build step: the workflow uploads `src/` as the Pages artifact and deploys
it. Lint and tests do not run in CI; run them locally before pushing. The
repository's Pages source must be set to "GitHub Actions" in its settings.
After a successful run the site is at `https://aheimsbakk.github.io/volcalc/`.

## Release steps

1. Run tests and `biome check`.
2. Run `scripts/bump-version.sh` with the change type.
3. Prepend a version entry to `CHANGELOG.md`.
4. Run `scripts/validate-changelog.sh`.
5. Update `BLUEPRINT.md` and `CODEBASE.md` to match the code.
6. Stage the changed files by name and commit.

## Commit messages

Conventional Commits, 50 characters or fewer, imperative mood:
`feat(calc): add feed rate relation`. Use `docs(sync):` for documentation
synchronisation, and make that commit land before the feature commit it
describes.
