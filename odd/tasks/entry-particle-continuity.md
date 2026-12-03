# Entry particles carried into home
Branch: `codex/portfolio-estelar`, base `e6009ac`. Local work units, ask-on-risk, no publishing. Forecast: about 600 authored changed lines.
Checks: `bun test`, `bun run build`, Impeccable motion captures (normal + reduced) on desktop and mobile.

## Specs
- S1 — “Quiero que mejores la calidad de esa animacion de particulas.” Entry galaxy only: smoother playback, a luminous core behind the gate, dust lanes, depth, and tapered streaks instead of scratch lines. Keep the gate, the formation intro, pause, reduced motion and static fallback.
- S2 — “la transicion a la home sean esas mismas particulas las que hacen la siguiente animacion”. Forward Entrar → /home only: 620 real galaxy stars cross the document; on home they split and build the pixel portrait (inner stars) and the frame threads (outer stars), then hand off to the live scene. Other directions, history, pause and reduced motion keep their current behavior.
- S3 — “el fondo de la home quiero que sea algo mas parecido al de la pagina de entrada mas oscuro todo mas cohesionado”. Remove the halftone sky and colored washes; the home ground becomes the entry night (#080d18) with a dim remnant of the same galaxy gas and field stars.

## Tasks
- T1 · S1 · inline · complete · `3deb476` — `population.js` model, 60 fps option, core/dust lanes/depth/sprites/comets.
- T2 · S2 · inline · complete · see next commit — `leaveGalaxy` / `enterSwarm`, parser-time paint of the same stars.
- T3 · S3 · inline · complete · see next commit — `paintNebula` replaces the halftone sky; plain night ground.

## Log
- L1 (2026-12-03): “Vale tenemos que partir de la pagina de entrada. Quiero que mejores la calidad de esa animacion de particulas. y luego que la transicion a la home sean esas mismas particulas las que hacen la siguiente animacion, ademas el fondo de la home quiero que sea algo mas parecido al de la pagina de entrada mas oscuro todo mas cohesionado”
- L2: Route inline: one shared seam (galaxy population ↔ transit ↔ tide), so the three units are not independent writers. Motion thesis: the galaxy spins up on exit; on arrival the same stars keep swirling, inner ones condense into the portrait pixels, outer ones lay the frame threads.
- L3: First real-Chrome pass showed dark portrait pixels flying as a black bar, a portrait dim during the crossfade, and grid-regular frame dust. Fixed: portrait grains take their pixel colour only in the last 10% of flight; live portrait/threads resolve under the overlay (70–86%) before it fades; seeded jitter on frame slots.
- L4: Evidence — `bun test` 39 pass / 0 fail (new swarm, first-paint, landing and fps tests; three deliberate mutations each failed their test, then restored); `bun run build` 0 errors; Impeccable detector `[]`; real Chrome 1280×800, 390×844 and reduced motion recorded with no console errors; the home sampler for other directions reads only portrait cells and the frame canvas, so they are unchanged. Risk: none (packet format and other edges unchanged; `fps` is an optional new option).
- L5: Motion review round 1 (fix): disputed the 'phantom portrait shape' with a clip-path check (0 of 1,034 targets outside the SVG clip); fixed the bright-to-black inversion (luminance-scaled starlight), the start-jump (arrival clock starts on the first painted frame, max 50 ms per frame), and the mid-flight ground pop (remnant fades in after landing); cached the population and per-grain colour steps. Headless desktop long frames (~300 ms, unattributed raster) also exist on base `e6009ac`.
- L6: Motion review round 2 (fix): dispute accepted; inversion and start-jump resolved. New regression (face clear → washed → clear) fixed by painting landed portrait pixels after in-flight grains (RED without the fix, GREEN with it); the reduced-motion ground now eases in over 400 ms. Final real-Chrome captures confirm both. Review ceiling reached (two rounds). Known limitation, not fixed: stars hold still while the next document loads (network + module start); animating them would require scene geometry before the DOM exists. Craft note left: the mic-cable pixels sweep in as a short diagonal for ~70 ms before resolving.
- L7: Final checks: `bun test` 40 pass / 0 fail; `bun run build` complete; detector `[]`.
