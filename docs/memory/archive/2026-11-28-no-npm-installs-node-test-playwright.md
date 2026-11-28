---
topic: "No npm installs; node --test plus environment Playwright"
importance: high
category: decision
tags: [tooling, testing, zero-dependency, playwright]
created: 2026-11-28T16:30:45Z
model: kompis/qwen3.8-flash-next-unsloth-ud-iq4_xs
---

This project ships zero third-party files and adds no npm packages. Unit tests
run on `node --test`; end-to-end tests import the environment-installed
Playwright library through `tests/helpers/toolchain.mjs`. A root `package.json`
with `"type": "module"` and no dependencies exists only so Node can import the
same `.js` files the browser loads. Lint and format use the preinstalled
`biome`.
