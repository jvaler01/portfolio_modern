# Jorge Valero Portfolio

A five-screen, space-inspired portfolio built with Astro and Bun. Start at `/` and enter the compass menu at `/home`, or open a section directly:

| Route | Scene |
| --- | --- |
| `/about` | The original pixel portrait assembles beside the biography, CV and social links. |
| `/experience` | A radio dish follows six career stages and their projects. |
| `/technologies` | Technology logos are etched onto an isometric chip. |

All artwork is served locally. Follow a compass link and particles leave the current illustration, travel along an orbit and settle into the next one. Opening a route directly plays that scene's own entrance. The portfolio still uses native pages, not a client-side router.

Pause or enable reduced motion to navigate immediately without a crossing. The pause key remembers the choice for this tab. The CV, social links and opening a link in a new tab retain their standard browser behavior. Without JavaScript, the artwork, navigation and portfolio content are still available.

## Run locally

Use Node.js 24 LTS (CI pins 24.22.3) and Bun 1.4.5.

```sh
bun install --frozen-lockfile
bun run dev
```

## Verify

```sh
bun run build
bun test
```

Build before testing: the smoke tests read the generated HTML in `dist/`. The suite also checks the motion clock, entry navigation, portrait assembly, antenna and logo projection.

## Deploy

Pull requests run the same checks without deploying. A successful build and smoke test on `main` trigger the existing GitHub Pages repository workflow.
