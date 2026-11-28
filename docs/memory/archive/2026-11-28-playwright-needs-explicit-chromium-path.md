---
topic: "Playwright needs an explicit Chromium executable path here"
importance: high
category: warning
tags: [playwright, e2e, environment, chromium]
created: 2026-11-28T16:30:45Z
model: kompis/qwen3.8-flash-next-unsloth-ud-iq4_xs
---

Installed Playwright (1.66 alpha) requests browser revision 1255, but this
machine caches 1232 and 1247, so `chromium.launch()` and `playwright-cli open`
both fail with "Executable doesn't exist". Passing `executablePath` pointing at
`~/.cache/ms-playwright/chromium-1247/chrome-linux-arm64/chrome` works. Never
run `npx playwright install`: no packages may be added to this project.
