---
target: Portfolio home and supporting views
total_score: 20
max_score: 32
na_heuristics: 9,10
p0_count: 0
p1_count: 2
target_identity: "file:A:\\dev\\portfolio_modern\\src\\pages\\home.astro"
target_fingerprint: "sha256:75a94b28499fd0b559b0f22720faa83e7b104c1024aa74d0517721f67af9bca3"
target_path: "A:\\dev\\portfolio_modern\\src\\pages\\home.astro"
timestamp: 2026-12-02T16-10-38Z
slug: src-pages-home-astro
---
Method: dual-agent (A: impeccable_design · B: impeccable_evidence)

# Portfolio UI and motion critique

The pixel-art portrait and orbital silhouette are recognizable. Their strongest reason to exist is already in the content: work on the ESA Gaia Archive and telescope scheduling. Bring one real contribution into the first viewport before adding another effect.

## Design health

| # | Heuristic | Score | Evidence |
|---|---|---:|---|
| 1 | Visibility of system status | 3/4 | Page headings establish arrival; the paired entry/exit animation originally drew attention to the wrong change. |
| 2 | Match with the real world | 3/4 | Section labels are concrete; the exit label returns to the splash rather than leaving the site. |
| 3 | User control and freedom | 3/4 | Back links work; the splash adds one decision before seeing work. |
| 4 | Consistency and standards | 2/4 | Back appears in the header on Technologies and at the bottom right on About and Experience. |
| 5 | Error prevention | 2/4 | At review time, neutral space in the profile disk could trigger the link underneath; corrected after assessment. |
| 6 | Recognition rather than recall | 3/4 | Section labels help; the CV and contact path must be inferred. |
| 7 | Flexibility and efficiency | 2/4 | No direct path to a featured work item or CV from entry. |
| 8 | Aesthetic and minimalist design | 2/4 | Recognizable portrait; animated stars and a full quadrant for the exit compete with content. |
| 9 | Error recovery | n/a | No form or user-correctable error state in this journey. |
| 10 | Help and documentation | n/a | The surface does not require instructions. |
| | Total (assessed candidate d715a5e) | **20/32** | Acceptable; reduced-motion behavior and performance were not profiled. |

Detector: Impeccable reported no source-pattern findings on the assessed candidate. This is not a visual or accessibility pass. Browser inspection confirmed the named main navigation and three readable technology lists, as well as two unnamed social links in About. The follow-up e6ac054 was narrowly verified: the circle heading no longer hits a link, tile centers are reachable, and the entry-to-exit shared transition is gone while the avatar transition remains. The rubric was not rescored.

## Priority issues

1. **P1 — Show work earlier** (medium effort; shape). Replace the required entry with a home that names the role, shows one existing project and its concrete contribution, and exposes contact/CV. The current intro creates curiosity, but the menu delays the payoff. Keep the pixel avatar and avoid inventing claims, screenshots, or metrics.
2. **P1 — Name the social links** (small effort; harden). LinkedIn and GitHub render as icons but expose unnamed links. Use descriptive accessible names and make the PDF download explicit. Place the Back action consistently on inner pages.
3. **P2 — Give motion one job** (small to medium effort; animate). Eight continuously rotating layers on inner pages compete with reading. Use one authored moment near the featured work, keep content visible immediately, and use an intentional still state with reduced motion.

## Reader journeys

- A recruiter follows the entry and menu before seeing a project, then scrolls past several roles to the astronomy work. The desired project and CV should be recognizable on the first screen.
- A keyboard or screen-reader visitor can now enter and choose a section. Two home links share the About destination, and the social destinations lack names.

Minor editorial issue: the first Experience item uses a transposed company name and a misspelled opening word. Verify the professional copy before featuring it.

## Variants to weigh

- **Quiet editorial:** Replace the gate with a project-first home and one static star map. Keep modest CSS feedback. Lowest implementation and mobile testing cost.
- **Gaia orbit:** Keep the same editorial structure and prototype one short particle arc beside the avatar or Gaia case. The [GPT-6 Astra launch](https://openai.com/index/gpt-6-astra/) provides the compositional idea of particles resolving into a single silhouette; do not copy the numeral or assets. [Toolcraft's controls](https://toolcraft.sh/components) suggest tuning density, trail length, and speed in a private playground, not adding editor controls to the portfolio. Try a bounded Canvas 2D layer only if it improves the compared designs, with a static reduced-motion/no-script fallback and no offscreen loop. Measure mobile frame time before shipping.

Design decision: choose the editorial version alone or prototype a contained Gaia orbit as a progressive enhancement. Neither variant was implemented in this pass.
