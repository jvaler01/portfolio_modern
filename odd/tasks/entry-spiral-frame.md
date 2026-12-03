# Entry spiral to menu frame
Branch: `codex/portfolio-estelar`, base `809f9b7`. Local work unit, ask-on-risk, no publishing. Forecast: about 300 authored changed lines.
Checks: Bun geometry/navigation tests, Astro production build, real desktop/mobile Chrome playback.

## Specs
- S1 — “la espirar que tenemos en la pantalla de entrar hay que animar esa espiral de tal forma que pase a ser el marco de la home”. Only the forward Enter link: unwind the live arms into the two existing open currents around the portrait. Preserve normal links, history, pause and reduced motion.
- S2 — “oscurece el fondo de la home para que sea mas parecido al de entrar”. Match the entry's night ground without dimming the portrait, frame or controls.

## Tasks
- T1 · S1–S2 · Complete · inline (one visual seam; the palette change is small). Commit: `a9515ea`.

## Log
- L1: “No, vamos a empezar por la primera, la espirar que tenemos en la pantalla de entrar hay que animar esa espiral de tal forma que pase a ser el marco de la home y oscurece el fondo de la home para que sea mas parecido al de entrar”
- L2: The general crossing samples unordered pixels and an ellipse; the new forward crossing needs ordered geometry and a matching frame on either side of native navigation. Other crossings are not being redesigned. Risk: item 3 (shared transit controller also serves existing scene links). Independent navigation check after the work unit.
- L3: Each real galaxy layer uses its live projection to unwind. The single-use handoff carries 620 ordered positions in 22 open threads; they meet the moving upper/lower Marea curves, not the face. The home ground and footer match the entry's #080d18, with the original sky tint at .105 opacity.
- L4: RED: Bun could not resolve the missing spiral geometry. Real cold Chrome also exposed a static portrait/frame flash before menu modules. A parser-time preview now draws the saved strands on the same canvas; it does not consume navigation state and expires if enhancement fails.
- L5: GREEN: `bun run build` — five pages, zero diagnostics. `bun test` — 36 passing, 633 assertions. Real Chrome at 1280×800 and 390×844: forward morph, no overlay left behind, no overflow or script errors; reverse stays generic, reduced motion stays native. The independent geometry/navigation probes and first-paint recheck passed (including the static timeout). RDD explicitly off globally. Local reviewable unit: 436 authored changed lines including its first-paint coverage and regression tests; not published.
