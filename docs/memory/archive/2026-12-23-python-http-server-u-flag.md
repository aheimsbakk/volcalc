---

topic: "python http.server needs -u when spawned with pipes"
importance: medium
category: warning
tags: [testing, node, python, toolchain]
created: 2026-12-23T15:50:39Z
model: kompis/qwen3.8-flash-next-unsloth-ud-q3_k_xl
---

Spawning `python3 -m http.server` from a test harness requires the `-u` flag:
without it Python block-buffers stdout on a pipe, so the startup line carrying
the bound port never arrives and port detection hangs. `node --test` on
Node 26.11.1 accepts directory paths as well as glob patterns — verified with
`node --test tests/unit` (35 tests) and `node --test tests/e2e` (25 tests) — so
the earlier note that only globs work is dropped.
