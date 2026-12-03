# Orbital continuity
Connect the five existing portfolio scenes and refine their controls on `codex/portfolio-estelar` (base `77c1404`). Local delivery, ask-on-risk, no publish.
Checks: Bun focused and full tests, Astro production build, real browser motion and controls on desktop/mobile. Forecast: 650–1,000 authored changed lines in coherent work units.

## Specs
- S1 — “Las animaciones tienen que ir de una a otra cuando navegamos.” A transition carries a recognizable set of particles from the outgoing illustration to the incoming one; it is not two isolated intros, a loading screen, or a generic page fade. Cover all existing directions, including Salir, Atrás, and the clickable portrait.
- S2 — “Lo que implica que el diseño tiene que fluir en general entre pantallas.” Retain the five chosen subjects, colors and content. Use a consistent placement and treatment for interacting with them; the visual handoff respects the actual source/destination composition and reverses the journey when returning.
- S3 — “Tenemos que darle algo de cariño a los diseños de botones y demas elementos”. Refine the primary entry, compass links, back, playback, timeline, family/item selectors and profile actions as an intentional family. Current/hover/focus/press states should be distinguishable on keyboard and touch, with no dependency on hover.
- S4 — Existing behavior to preserve: native routes and anchors, modified clicks, readable static HTML and local fallback media, CV/social actions, pause, reduced motion, browser history and direct visits/reloads. Verify correct restoration and no stuck veil/duplicate navigation.

## Tasks
- T1 · S1/S2/S4 · delegated parallel · in progress · route-aware particle handoff, safe navigation and scene settlement; own focused tests. Risk: item 4 (native history/visibility/animation ordering).
- T2 · S2/S3/S4 · delegated parallel · in progress · the instrument controls and consistent section framing, responsive and accessible. Risk: none.
- T3 · S1–S4 · inline + independent verifier · in progress · shared layout and motion preference contract, production integration, browser audit. Risk: item 4 verified for the feature.

## Log
- L1: Esta bien pero tenemos que mejorar varias cosas. Las animaciones tienen que ir de una a otra cuando navegamos. Lo que implica que el diseño tiene que fluir en general entre pantallas. Tenemos que darle algo de cariño a los diseños de botones y demas elementos
- L2: Current base is clean. The gate alone animates its exit; other links navigate between separately mounted canvases. Transport controls are underlined text, pills or filled buttons depending on the page. Focal moment: recognizably the same field of particles leaves one shape and lands on the next; UI feedback is smaller and quicker. Use local native navigation and one short-lived overlay, not a second router. Preserve all factual content, static fallbacks and the manually paused path. T1 and T2 are independent, disjoint units; the parent owns the shared seam, verification and git.
