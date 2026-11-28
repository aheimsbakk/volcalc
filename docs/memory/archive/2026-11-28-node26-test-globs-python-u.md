---

topic: "Node 26 --test needs globs; python http.server needs -u in pipes"
importance: medium
category: warning
tags: [testing, node, python, toolchain]
created: 2026-11-28T17:28:19Z
model: kompis/qwen3.8-flash-next-unsloth-ud-iq4_xs
---

On Node 26, `node --test tests/unit/` fails: positional arguments resolve as
modules, so pass glob patterns like `"tests/unit/*.test.js"`. Spawning
`python3 -m http.server` from a test harness requires the `-u` flag; without
it, Python block-buffers stdout on a pipe and the startup line carrying the
bound port never arrives, hanging any port-detection logic.
