---

topic: "Playwright screenshots catch mid-transition paint"
importance: medium
category: warning
tags: [playwright, e2e, screenshots, css-transitions]
created: 2026-11-28T18:59:38Z
model: kompis/qwen3.8-flash-next-unsloth-ud-iq4_xs
---

A Playwright screenshot or `getComputedStyle` read taken immediately after a
click reports the pre-change colours while a CSS colour transition is running,
which looks like a state-sync bug. Wait about 400 ms after the last interaction
before capturing or asserting computed styles. Verified on this machine with the
mode selector: at 0 ms the old accent border was reported, at 600 ms the new one.
