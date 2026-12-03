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
- T2 · S2 · delegated parallel · in progress · coupled entry/menu route pair and artwork.
- T3 · S3 · delegated parallel · in progress · independent antenna timeline.
- T4 · S4 · delegated parallel · in progress · independent technology chip and real logos.
- T5 · S5 · inline alongside independent workers · in progress · pixel portrait assembly and biography.
- T6 · S1/S6 · inline coordination + independent browser verification where applicable · pending · final integration and documentation.

## Log
- L1: Monta este nuevo portfolio en una rama nueva
- L2: New local branch from the clean `concept/polish`. Parallel workers have disjoint route and asset surfaces; the parent owns integration, git, and the shared clock. Native navigation provides fresh document lifecycles; anchors and content work without JavaScript. No dependency or CI changes planned.
- L3: The tab remembers explicit pause; offscreen, hidden and reduced-motion scenes have no live clock. Standard links use document navigation.
