# Stellar portfolio integration
Integrate five selected screen studies into the existing Astro/Bun portfolio on `codex/portfolio-estelar` (base `9d5c6b3`). Local delivery, ask-on-risk, no push or release.
Checks: Bun focused tests, `bun run build`, `bun test`, local desktop/mobile browser walkthrough. Forecast: about 1,600–2,400 authored changed lines plus recovered art assets, in independently removable work units.

## Specs
- S1 — “Monta este nuevo portfolio en una rama nueva”. Keep the existing five public paths and factual Spanish content; implement in the repo, not as embedded mockups. Branch from the prior modernization.
- S2 — “Vale, ahora sí. Nos quedamos con este para el menú” and “Vamos con ello”: use the latest ice-blue entry around Entrar and the selected foreground Marea frame on the menu. Entrar goes to /home without waiting for formation, the arriving menu is already assembled, all four menu destinations remain native links, and the menu portrait still opens About. References: entrada-galaxia-azul.html, marea-sin-cortes.html.
- S3 — “Nos quedamos con este para el menú y vamos con Experiencia. Hazme una prueba donde las partículas y los neones formen algo que pegue con ese apartado.” Use antena-de-trayectoria.html; selecting the six career stages changes the antenna and shows the real projects and role for that stage.
- S4 — “Pero tienen que estar en la perspectiva del chip y por cierto el logo de angular es el antiguo, busca el nuevo”. Use nucleo-en-perspectiva.html: the current logos and their transition sit on the chip plane, three technology families keep their full inventory.
- S5 — “Mas que el vuelo la construccion de la imagen a pixel estaba bien en la entrada” and “Vale nos quedamos con esta, que nos queda?”. Use sobre-mi-pixel-a-pixel.html: fixed-camera assembly of the original portrait, readable bio, real download and social links.
- S6 — “Monta este nuevo portfolio en una rama nueva”. Integration checks: native deep links, back/forward, usable keyboard and narrow screen, reduced-motion alternative, artwork served locally with no mockup UI or host dependency. No publishing.

## Tasks
- T1 · S1/S6 · inline · complete · `112fab0` — native layout and motion controller; focused RED → 1 pass, 18 assertions.
- T2 · S2 · delegated parallel · complete · `b85cb77` — arriving menu, keyboard entry and real history verified on the built site; 4 focused tests pass.
- T3 · S3 · delegated parallel · complete · `6b1f8c5` — six real stage records and antenna pointing angles; 3 focused tests pass.
- T4 · S4 · delegated parallel · complete · `95e70e5` — projected logo atlas and three complete inventories; 2 focused tests pass.
- T5 · S5 · inline alongside independent workers · complete · `77256e9` — original pixels reconstruct without camera motion; RED → 2 passing tests.
- T6 · S1/S6 · parent integration + independent build/suite · complete · `4205c79` / `57198c4` — production build, viewport and navigation checks, fallback regressions.

## Log
- L1: Monta este nuevo portfolio en una rama nueva
- L2: New local branch from the clean `concept/polish`. Parallel workers have disjoint route and asset surfaces; the parent owns integration, git, and the shared clock. Native navigation provides fresh document lifecycles; anchors and content work without JavaScript. No dependency or CI changes planned.
- L3: The tab remembers explicit pause; offscreen, hidden and reduced-motion scenes have no live clock. Standard links use document navigation.
- L4: Recovered the selected alpha-preserving source and 52×52 occupancy from the design. The static portrait, biography, CV and social links remain visible without JavaScript.
- L5: The entry deadline is independent of requestAnimationFrame; both the ordinary anchor and the already-assembled menu are retained. The gateway unit includes both routes because its arrival state connects them. RDD is globally disabled; no native review started.
- L6: Antenna controls, chronology and static posters are local. Each art unit keeps its scene geometry, assets and tests together; fidelity to the selected studies takes priority over an artificial line cut.
- L7: All three isolated writer scopes matched their handoff. The parent repeated all nine delegated tests together (142 assertions); the five new routes share the same motion controller, with no external renderer or asset service.
- L8: Independent isolated build produced five pages, with 17 tests passing at 4205c79. Its separate headless browser could not launch. The parent instead opened the same built output in the Codex browser and verified all five routes at 320×740 and 1280×800, with no horizontal overflow. Enter via keyboard, browser Back/Forward, formed arrival, manual pause across documents, all six career stations, 26 technology selections and replay of the actual portrait worked. The browser exposed no OS reduced-motion override; the clock and native gate behavior for that preference are covered by deterministic tests.
- L9: The parent removed two unused callback parameters and added two script-independent output regressions (RED on old dist, GREEN on the integrated build). Final local `bun run build` → 5 pages, 0 errors/warnings/hints; `bun test` → 19/19, 203 assertions. Risk: item 4 (entry timeout vs history) covered by simulation and live back/forward. RDD remains off. The reference branches were unchanged; no push, PR or deployment.
