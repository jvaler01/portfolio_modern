# Home ↔ Technologies transition
Same integration as Experience for the Technologies chip, reusing one shared section mount. Branch `codex/portfolio-estelar` (base `fd25df3`), local work units, ask-on-risk, no publishing.
Checks: `bun run build` then `bun test`; real-Chrome recordings of `/home` → `/technologies` and back (desktop, mobile); reduced/paused; back/forward-cache probe; horizontal-overflow probe; captures of the settled page.

## Specs
- S1 — “quita el scroll horizontal y vamos con la de tecnologias”. The horizontal scroll was the menu's edge-link orbits on phones (fixed in `fd25df3`); then Technologies gets the treatment Experience got.
- S2 — The galaxy is Technologies' ground too: same disk behind the page, dim, placed so it does not compete with the chip; the chip's own night plate and stars go and it draws on the sky.
- S3 — The menu frame's stars build the chip: the lower (violet) current forms the chip's body rings, the upper (blue) current runs along its circuit tracks while the chip plays its own formation; going back, the chip dissolves into the frame's dust and the menu settles.
- S4 — Atrás, Pausar and Repetir entrada speak the menu's language (word of light, orbit on hover/focus), shared with Experience instead of copied. The technology inventory (families and items) does not change.
- S5 — Assumption from prior accepted work: other edges, history, pause and reduced motion keep their behavior; no horizontal scroll at any width.

## Tasks
- T1 · S2/S4/S5 · inline · complete · `772f8f5` (shared mount, Experience unchanged) + `1c134c7` — shared section mount (ground, viewport-wide scene canvas, arrival, carriers) extracted from Experience and reused; galaxy crossing to `/technologies`; chip plate/stars removed; controls style shared via `.galaxy-section`.
- T2 · S3/S5 · inline · complete · `1c134c7` — chip `arrive()` / `carriers()` and the transit lift generalized to every menu ↔ section galaxy edge.

## Log
- L1 (2026-12-03): “quita el scroll horizontal y vamos con la de tecnologias”. Overflow measured on every page at 7 widths, headless and headed, and along the navigation flow: only `/home` on phones (1 px at 390, 6 px at 360) from the right-column links' `::after` orbits. Fixed (`fd25df3`): tighter phone orbits and `overflow: clip` on the menu; re-measured 0 everywhere.
- L2: Technologies analysis: generic orbit ellipse; the galaxy vanishes into a `#080d1a` panel with the chip's own stars; the chip arrives already built (intro skipped when an orbit packet lands); boxed controls. The chip's intro already flies ~1100 grains into its tracks and rings, which the crossing stars can feed.
- L3: Tests first (Technologies crossing edge and pose; chip seam frame equals the crossing stars; chip carriers body-then-circuit) RED → GREEN; the test harness's fake document now lasts through async tests. Shared mount committed alone first (50 pass, Experience re-recorded unchanged), then Technologies (52 pass after build). Recorded `/home` ↔ `/technologies` on desktop and mobile; back/forward-cache probe clean on both section edges; reduced and paused navigate natively with no leftovers; overflow 0 on every page at 7 widths; inventory still drives the chip and receives clicks. Risk: item 3 (crossing contract extended, lift generalized to every menu ↔ section edge, Experience moved onto the shared mount); independent verification launched.
