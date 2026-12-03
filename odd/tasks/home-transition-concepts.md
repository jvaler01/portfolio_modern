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
- T1 · S1/S2/S5 · delegated parallel (writer trigger a: three independent units, disjoint worktrees) · in progress · branch `concept/transition-persist`
- T2 · S1/S3/S5 · delegated parallel · in progress · branch `concept/transition-dive`
- T3 · S1/S4/S5 · delegated parallel · in progress · branch `concept/transition-warp`

## Log
- L1 (2026-12-03): “No queda muy bien y si bucamos una animacion para la home que quede bien transicionando de la portada a home y al reves?” → three directions proposed; user: “Hazme las tres versiones para probar”.
- L2: The swarm crossing (`41ecd30`) works only forward and freezes while the next document loads; each concept replaces it for the `/` ↔ `/home` edge only.
