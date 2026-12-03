# Home transition concepts
Three testable versions of the cover ↔ home transition, one branch each from `41ecd30`: `concept/transition-persist`, `concept/transition-dive`, `concept/transition-warp`. Local only, ask-on-risk, no publishing.
Checks per branch: `bun test`, `bun run build`, real-Chrome recordings of `/` → `/home` (Entrar) and `/home` → `/` (Salir), desktop 1280×800, mobile 390×844, reduced motion.

## Specs
- S1 — “Hazme las tres versiones para probar”, after “No queda muy bien y si bucamos una animacion para la home que quede bien transicionando de la portada a home y al reves?”. Each version must look right in BOTH directions: Entrar (`/` → `/home`) and Salir (`/home` → `/`).
- S2 — Persist (“Una galaxia, dos estados”): the galaxy is the living ground of both pages. Entering, it turns face-on and dims while the portrait and menu appear in its core; leaving is the exact reverse.
- S3 — Dive (“Inmersión en el núcleo”): Entrar dives the camera into the core; the galaxy grows past the edges while the home emerges from the center. Salir: the home recedes into the core and the camera pulls back to the whole galaxy.
- S4 — Warp (“Salto warp”): stars stretch into radial streaks and the home appears when they stop; Salir runs the same jump in reverse (streaks inward).
- S5 — Shared constraints (assumption, from prior accepted work): keep the improved entry galaxy, the home ground, native links, other scenes' transitions, history, pause and reduced motion (no spatial motion, native navigation).

## Tasks
- T1 · S1/S2/S5 · delegated parallel (writer trigger a: three independent units, disjoint worktrees) · complete · `f5b7139` on `concept/transition-persist` — 42 tests pass, build ok, both directions recorded (desktop/mobile/reduced/600 ms delay)
- T2 · S1/S3/S5 · delegated parallel · complete · `d0ef79a` on `concept/transition-dive` — 41 tests pass, build ok, both directions recorded
- T3 · S1/S4/S5 · delegated parallel · complete · `5830593` on `concept/transition-warp` — 43 tests pass, build ok, both directions recorded

## Log
- L1 (2026-12-03): “No queda muy bien y si bucamos una animacion para la home que quede bien transicionando de la portada a home y al reves?” → three directions proposed; user: “Hazme las tres versiones para probar”.
- L2: The swarm crossing (`41ecd30`) works only forward and freezes while the next document loads; each concept replaces it for the `/` ↔ `/home` edge only.
- L3: All three concepts delivered; parent re-ran tests and build in each worktree, checked every diff stays inside the declared edit surfaces, and reviewed desktop recordings in both directions. Each concept widens a shared helper (risk item 3: `bindNavigation` start() may return an exit length; warp also passes the destination to the history snapshot; dive renames `entrySpirals`→`entryCameras`, persist refactors handoff store/take). Independent verification is deferred to the concept the user picks, before it is merged. Headless software-GPU Chrome shows 200–650 ms first-raster holds on /home in all three (also on the base build); real-GPU smoothness on a physical phone is unverified.
- L4 (2026-12-03): “Cambiame en las tres la animacion de la home por el mismo tipo de estalas que la de entrada porque aqui son lineas y creo que chocan los estilos un poco”. Interpreted as the home frame (the two currents around the portrait). One commit, cherry-picked onto all three branches (import-only conflicts resolved per branch): persist `5637f1e`, dive `7c9759a`, warp `cf704c3`. The 22 ruled lane lines and dash flecks become gas along each current, twinkling star dust with blooming sparks, and one tapered comet per lane (the entry galaxy's materials); the intro knot and growth are kept, led by brighter comets. New test `tests/menu-frame.test.mjs` (RED on the old frame, GREEN now). Tests: persist 43, dive 42, warp 44 pass; builds ok; both directions re-recorded on desktop with correct URLs and no console errors.
