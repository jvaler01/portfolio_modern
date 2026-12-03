# Home ↔ Experience transition
Integrate the Experience scene with the shared galaxy and make the menu's own particles build the dish. Branch `codex/portfolio-estelar` (base `5309942`… current head), local work units, ask-on-risk, no publishing.
Checks: `bun run build` then `bun test`; real-Chrome recordings of `/home` → `/experience` and back (desktop, mobile, reduced); back/forward-cache probe; captures of the settled page.

## Specs
- S1 — “Vale ahora vamos a trabajar en transicionar de esta a la de experiencia, analiza la animacion que tenemos ahi para que quede bien integrado”, then “Vamos a probar si” accepting the proposed plan.
- S2 — The galaxy is the shared ground: on Experience the same disk stays behind the page, full-bleed, dimmer and placed so it does not compete with the dish; the violet panel goes and the dish draws on the sky.
- S3 — The same particles build the dish: the menu frame's lower (violet) current flies into the dish while it plays its own formation, the upper (blue) current traces the stage beacons' arc; going back, the dish dissolves into those currents and the menu settles.
- S4 — The controls (Atrás, Pausar, Repetir entrada) speak the menu's language: a word of light with an orbit on hover/focus. The career records (companies, roles, projects) do not change.
- S5 — Assumption from prior accepted work: other edges, history, pause and reduced motion keep their behavior; reduced motion and pause navigate natively and show settled scenes.

## Tasks
- T1 · S2/S4/S5 · inline · complete · `6e39401` — galaxy ground on Experience (third pose and frame), galaxy crossing extended to `/home` ↔ `/experience`, panel removed, controls restyled (scoped to Experience).
- T2 · S3/S5 · inline · complete · `9b586e4` — particle handoff menu frame → dish formation, and dish → menu frame on the way back.

## Log
- L1 (2026-12-03): analysis of the current edge: generic orbit ellipse of sampled pixels; the galaxy vanishes into a flat page with a violet boxed panel; the dish arrives already formed (its intro is skipped on arrival); boxed instrument controls. Proposal accepted: “Vamos a probar si”.
- L2: Route inline: both units share `transit/index.js` and the Experience init, so they are not independent writers.
- L3: T1 done (`6e39401`). Tests first: pose 2 / crossing edge / packet range (RED → GREEN); view-transition opt-in rule now cover, menu and Experience. 46 pass after build. Recorded `/home` → `/experience` and back (desktop), captured settled desktop/mobile and the Atrás hover; back/forward-cache probe clean on cover/home/about and on the Experience edge. Dead dish sky plate, dust and `normal()` removed. Risk: item 3 (shared crossing contract widened: `isGalaxyCrossing`, pose range 0–2, galaxy found by `canvas[data-galaxy]`); independent verification planned at the feature's end.
- L4: T2 done (`9b586e4`). Contract tests first (menu carriers order/colors/positions, dish seam frame equals the crossing stars, dish carriers) RED → GREEN; 49 pass after build. Found while recording: the overlay layer was hidden for galaxy-shaped crossings, so no stars showed on exit or on the menu landing; fixed with `data-transit-stars`. Recorded both directions on desktop and mobile; reduced and paused navigate natively with no leftover attributes or packets; back/forward-cache probe clean on all edges incl. Experience.
- L5: Independent verification (S1, S3, S4, S5 PASS; checks 1–5 PASS against baseline `2f57d31` with the back/forward cache on; contrast of records ≥ 8.6:1). One blocker on S2: the sky went blank after a window resize while the dish was scrolled away (canvas cleared, no redraw off-screen). Fixed with `experience/ground.js` (`fitGround`: resize only on a real change, repaint at once); regression test RED → GREEN; the verifier's resize probes now keep the sky lit; added reload/history rejection for the `/home` → `/experience` packet. 50 tests pass after build. Non-blocking notes kept: the sky pauses with the dish when scrolled away; leaving Experience while scrolled clamps off-screen stars to the top edge.
