# First-visit GPU stalls on section arrival

Objective: remove the first-visit frame stalls when arriving at Experience and Technologies, by drawing their scenes only with GPU pipelines the cover and the home have already compiled.
Branch: `codex/portfolio-estelar`. Delivery: ask-on-risk. Tests: `bun run build` then `bun test`; Chrome probes in the session scratchpad (`rec/pipes.mjs`, `rec/warm.mjs`).

## Specs

- S1 Experience: on a cold browser (cover → home → Experience), the arrival has no frame gaps over 34 ms caused by canvas pipeline compiles. The probe `pipes.mjs` lists no new `RGBA8` (canvas) pipelines on the Experience phase.
- S2 Technologies: the same holds for the chip on arrival at Technologies.
- S3 The dish and the chip keep their look: the same lines, glows, beacons, labels, grains and crossing handoff. Before/after screenshots at the settled state match closely.
- S4 Existing behaviour holds: particle handoff in and out, stage selection, replay, pause, reduced motion, and all existing tests.
- S5 (follow-up, measured) DOM raster pipelines new on Experience (`BGRA8 … w/ msaa load`, gradient text) are identified, and fixed if cheap.

## Tasks

- [x] T1 S1 S3 S4 — dish draws with segment strokes, sprites and additive squares only (inline) — commit `perf(experience): draw the dish only with GPU pipelines…`, evidence L5
- [x] T2 S2 S3 S4 — chip draws the same way (inline) — commit `65d921b perf(technologies): draw the chip only with GPU pipelines…`, evidence L6
- [x] T3 S5 — identify the Experience DOM pipelines (inline) — no code change: the remaining gap is Chrome's tab-title raster, evidence L7

## Log

- L1 (2026-12-04) "Haz un analisis de como podemos optimizar estas animaciones cuando transicionan. Revisa en la web tecnicas que podamos usar"
- L2 (2026-12-04) Analysis: first visits stall 2–3 × 120–160 ms on Experience and 1 × 80–175 ms on Technologies; repeat visits 0. Cause: Skia Graphite pipeline compiles in the GPU process (Dawn/D3D), mostly 4x MSAA passes triggered by multi-segment path strokes, plus additive radial-gradient rects. Proposed option 1: draw sections with the operations the cover/home already compiled.
- L3 (2026-12-04) "Vamos con ello" — option 1, starting with Experience.
- L4 Pipeline map (cold browser): home compiles, for RGBA8 canvases, `AnalyticRRect + SolidColor Plus`, image draws with globalAlpha < 1 (`BlendCompose[… AlphaOnlyPaintColor, SrcIn]`) in Plus and SrcOver, opaque image SrcOver/Src, and pixel-aligned radial-gradient rects SrcOver. Experience adds 12 RGBA8 pipelines (MSAA strokes, AnalyticRRect SrcOver, gradient rects in Plus, image Plus at alpha 1, clear) and 9 BGRA8 DOM pipelines. The menu's frame already avoids MSAA by stroking single segments (round caps → analytic rrects).
- L5 T1 evidence. A cold Experience arrival now creates 0 RGBA8 (canvas) pipelines, down from 12; in total 23 → 1, and that one is a DOM text pipeline.
  - First-arrival frame gaps: 3 stalls of 58–163 ms → 1 gap of 63–79 ms. The trace attributes it to DOM raster (the "Atrás" SVG mask icon's strokes in an MSAA pass) plus 30 ms of module evaluation.
  - Butt caps keep joints from doubling additive light; round caps brightened the feed by about 10%.
  - Settled-frame parity: brightness +0.4% (1440) and +0.7% (390@2x); mean absolute diff 0.36 and 0.72.
  - Main thread per rAF, settled: 0.43 → 0.40 ms (4x CPU: 2.20 → 1.89), thanks to the cached line layer. Intro: 0.46 → 0.49 ms.
  - New test `tests/gpu-vocabulary.test.mjs`: RED on the previous dish, GREEN now. Suite: 54 pass.
- L6 T2 evidence. A cold Technologies arrival now creates 0 RGBA8 (canvas) pipelines, down from 6, and no frame stalls in 5 of 5 cold runs.
  - The chip's decks are painted on a CPU layer (`willReadFrequently`) and laid down as an image; the `ellipse` stroke became a 20-segment ring; the label is a CPU sprite drawn additively and pixel-snapped; the stand-in's carriers paint additively.
  - Settled-frame parity: brightness +0.4% (1440) and +0.8% (390@2x).
  - Main thread per rAF: settled equal or lower; intro at 4x CPU 2.55 → 3.34 ms, after throttling layer repaints to 30 per second (6.0 ms without the throttle, because each repaint uploads the layer).
  - Suite: 56 pass (two new vocabulary tests: the chip and the stand-in).
- L7 T3 finding. The ~65 ms gap left on Experience is not the page: on a fresh profile Chrome rasterizes the long faded tab title (BitmapText + LinearGradient, BGRA8 MSAA). Removing the "Atrás" icon or arriving by `goto` changed nothing; forcing `document.title = "X"` removed it. With the title forced, 5 cold runs: Experience 0–1 gap of 33 ms (one run 33/38/46 ms), Technologies none.
  - Out of scope, pre-existing: the cover → home first arrival still stalls 3 × 110–150 ms in 2–3 of 5 cold runs; the home compiles 39 pipelines.
