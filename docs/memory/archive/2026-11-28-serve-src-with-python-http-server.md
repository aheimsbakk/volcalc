---
topic: "Serve src with python http.server, keep it the only server"
importance: medium
category: preference
tags: [serving, workflow, es-modules, no-build]
created: 2026-11-28T16:30:45Z
model: kompis/qwen3.8-flash-next-unsloth-ud-iq4_xs
---

The operator serves the app manually with `python -m http.server -d src`. Do
not add a Node static server, dev-server dependency, or build step. End-to-end
tests spawn the same `python3 -m http.server` command so the tested path
matches the manual one. ES modules need this: `file://` will not serve them.
