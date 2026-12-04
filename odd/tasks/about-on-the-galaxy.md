# About on the shared galaxy

Objective: bring the About page into the shared galaxy like Experience and Technologies, make the portrait explorable, replace the generic copy with concrete content, and fix the page's errors.
Branch: `codex/portfolio-estelar`. Delivery: ask-on-risk. Tests: `bun run build` then `bun test`; Chrome probes in the session scratchpad (`rec/about-shot.mjs`, `rec/pipes.mjs`).

## Specs

- S1 Errors: "«Sobre mí» aparece dos veces: en la cabecera y como título del texto." and "«Martin» va sin tilde, y en la home es «Martín»." are fixed. The page title ("Desarrollador full stack" here vs "Front-End Developer" on the home) waits on the user's choice.
- S2 "Integrarla en la galaxia, como Experiencia y Tecnologías. El retrato se montaría con las partículas que llegan del menú, sobre el mismo fondo, sin caja." Home ↔ About becomes a galaxy crossing: the menu's stars build the portrait on arrival, the portrait's stars return to the menu on leaving, the page has no boxed hero, and a direct visit still builds the portrait.
- S3 "Un retrato que se pueda explorar." Each zone of the portrait reveals a fact on hover or tap. Needs facts from the user.
- S4 "Contenido concreto en vez de frases de CV." Three short blocks (what you do now, how you work, something personal); figures computed from existing data. Needs content from the user.
- S5 Existing behaviour holds: replay, pause, reduced motion, no-JS fallback image, back navigation (history and BFCache), the other crossings, and all tests.

## Tasks

- [x] T1 S1 — duplicate heading and accent (inline) — commit `fix: spell the name with its accent everywhere`; the heading is in T2's commit. The title choice is still pending on the user.
- [x] T2 S2 S5 — About scene on the galaxy, mounted with `mountSection` (inline) — commit `feat(about): build the portrait on the shared galaxy from the menu's stars`, evidence L4
- [x] T5 S5 — sections no longer flash their finished picture before the scene builds (inline) — commit `fix(transit): keep the sections' finished pictures out of the galaxy crossing`, evidence L6
- [x] T6 S2 — the portrait travels between the menu and About instead of folding into the core (inline) — commit `feat(about): carry the menu's portrait itself into About and back`, evidence L8
- [x] T7 S2 — the menu's wake crosses into About as the portrait's two currents, and back (inline) — commit `feat(about): carry the menu's wake into About as two currents around the portrait`, evidence L10
- [ ] T3 S3 — explorable portrait (inline, waits on user facts)
- [ ] T4 S4 — content blocks (inline, waits on user content)

## Log

- L1 (2026-12-04) "vamos a mirar la pantalla sobre mi a ver que le podemos poner, dame ideas. usa impeccable si es necesario"
- L2 (2026-12-04) Proposed: fix errors; 1 put About on the galaxy; 2 explorable portrait; 3 concrete content; 4 closing call to action; 5 demote the scene controls. Recommended 1 + 2 + 3 plus the errors.
- L3 (2026-12-04) "Vamos con tu recomendacion"
- L4 T2 evidence.
  - Home ↔ About is now a galaxy crossing (`galaxyPages`, `POSES["/about"] = 2`, `frames.about` with the core behind the portrait). The portrait implements the section scene interface: each tile leaves from one of the menu's crossing stars, the stars fade out over 0.5 s, and on leaving the portrait hands back COUNT stars in its own blue and violet. A direct visit still builds it from the two banks of dust; `deferredScene` holds the stars while the image decodes.
  - The page has no boxed hero: the old sky canvas, its gradients and the side fade are gone, and the scene canvas spans the first screen as in the other sections. The visible duplicate "Sobre mí" heading is now visually hidden (the section keeps its accessible name).
  - Tests: `galaxy-crossing` now pins Home ↔ About as a galaxy crossing and About's pose (RED 2 failures on the previous code, GREEN after); `static-scenes` now expects About to opt into view transitions. Suite: 56 pass.
  - Browser checks (desktop 1440 and mobile 390@2x): the crossing in (stars → flying tiles → settled portrait on the galaxy), back to the menu (the portrait's stars land on the frame), browser back and forward, reduced motion (settled, and the half-built study), and no JavaScript (static portrait). No page errors; the "ViewTransition opt-in disabled" console message also appears on the Experience crossing, so it predates this change.
  - Cold crossing to About: a 141–150 ms stall in 4 of 5 runs came from the static fallback image's gradient mask being rasterized under the hold. During the galaxy crossing that image is now `display: none` until the portrait is painted: 0 stalls over 100 ms in 6 runs (two runs had a 62–100 ms gap).
- L5 (2026-12-04) "Vale la ida a sobre mi queda rara porque la foto y la animacion de home se van al fondo pero luego la de sobre mi si se genera como desde la de la home. y por otro lado las de experiencia y tecnologia a veces no se hace la animacion de transicion y se ve la foto final y luego la animacion"
- L6 T5 evidence. Reproduced: on arrival at Experience the hold ended one frame before the scene mounted in 2 of 5 runs, showing the finished antenna picture at full opacity (`rec/section-poster.mjs`); Technologies showed its chip picture the same way in 1 of 7. During the galaxy crossing the poster (until `data-ready`) and the chip picture (while its canvas is hidden) are now `display: none`: 0 flashes in 12 runs, and 0 in 9 more with the click at 300, 900 and 1800 ms into the home's intro. Suite: 56 pass.
- L7 (2026-12-04) The user chose "El retrato viaja (Recomendado)": "Al ir a «Sobre mí», el retrato de la home no se pliega: se deshace en estrellas desde sus propios píxeles, y esas estrellas lo vuelven a montar en su sitio en «Sobre mí». Al volver, ocurre lo contrario."
- L8 T6 evidence.
  - Toward About the menu's `carriers(toward)` returns one star per portrait pixel (620 of its 1034 cells, evenly), in About's tints; every other destination keeps the frame's dust. The transit passes the destination when lifting stars and the source route (`arrivalSource`) when landing them back, and marks `data-transit-to`; leaving toward About the portrait comes apart in place in 140 ms instead of folding into the core.
  - Arriving, each About tile leaves from the star at the same height of the picture, and every tile sets off within 0.47 s, so the picture reads as travelling. Back on the menu, About's stars land on the portrait's pixels while it lights up.
  - New test in `particle-handoff`: toward About every star sits on a portrait pixel, one per pixel, spread over the portrait, in About's tints, and other destinations still get the frame's dust (RED before, GREEN after). Suite: 57 pass.
  - Contact sheets of both crossings confirmed the motion. Cold About arrivals: 8 traced runs with no gap over 50 ms; 2 of 10 untraced runs had isolated 150–217 ms stalls, one of them on the menu before leaving, which this change does not touch; not reproduced under tracing.
- L9 (2026-12-04) "Esta guay pero nos falta algo que hacer con la estela de la home en esta pantalla no? igual que en las otras"
- L10 T7 evidence.
  - Toward About, the menu now hands over half its stars on the portrait's pixels (SPLIT) and the other half from its frame's dust: the lower violet current and the upper blue one, the same flecks it sends to the other sections. Arriving, the portrait's stars build it as before, and the dust settles in 0.9 s into two currents beside the portrait, violet to the right and blue to the left, in the inks it arrived with. Leaving, About hands back both: tile points and the currents' motes where they are, which land on the menu's portrait and frame.
  - The currents' resting alpha averaged about 0.08 and vanished on the galaxy; it now rests near 0.2 and brightens while the portrait builds.
  - Tests in `particle-handoff`: toward About the menu's carriers are portrait pixels followed by its two frame currents; arriving, About's first SPLIT stars release the portrait and the rest become the wake, which it hands back unchanged at the seam (violet right of center, blue left). RED before, GREEN after. Suite: 58 pass.
  - Browser checks (1440 desktop, 390@2x mobile): the dust lifts along the frame and settles beside the portrait; on return it lands on the frame.
  - Cold About arrivals first stalled 117–208 ms in 7 of 20 untraced runs (1 of 6 on the code before the wake). Each landing mote read the canvas's layout box every frame; reading it once per frame brought this to 0 of 8 runs over 100 ms (longest gap 38 ms).
