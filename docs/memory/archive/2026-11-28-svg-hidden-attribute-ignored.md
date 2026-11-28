---

topic: "SVG elements ignore the UA [hidden] rule and lack the hidden IDL property"
importance: medium
category: warning
tags: [svg, hidden, css, dom, e2e]
created: 2026-11-28T20:34:36Z
model: kompis/qwen3.8-flash-next-iq3_s
---

Setting `element.hidden = true` on an SVG node is a plain JavaScript expando:
no attribute is written, and the UA `[hidden] { display: none }` rule does not
hide SVG content in Chromium. Toggle with `toggleAttribute('hidden', cond)` and
add an author CSS rule (in `app.css`: `.result-icon[hidden] { display: none }`).
Caught by the Playwright e2e suites; `isVisible()`/`isHidden()` are the check
that surfaces this class of bug.
