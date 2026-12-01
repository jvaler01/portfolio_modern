# Modernize portfolio — redesign + Astro upgrade

Objective: modernize the Astro 5 portfolio: upgrade to Astro 7, clean code, and deliver two visual concepts (full redesign vs. style polish) on secondary branches.
Branch: feat/modernize-portfolio (base); concepts: concept/redesign, concept/polish
Test runner: `bun run build` (astro check && astro build); dev: `bun run dev`

## Specs
S1: User wants analysis of the portfolio and modernization of interface/animations plus Astro upgrade to latest version; work with Bun.
S2: Working branch created; two concepts: (a) full redesign, (b) polish of current style; base branch also upgrades Astro and cleans code.
S3: Astro upgrade to latest (7.4.13), @astrojs/sitemap 3.7.6, @astrojs/check 0.9.12; remove stale lockfiles; keep Bun as package manager.
S4: Code cleanup: index.astro hidden-link hack, reduced-motion support, duplicated star background approaches.

## Tasks
T1: feat/modernize-portfolio — Astro 7 upgrade + dep refresh + lockfile cleanup
T2: feat/modernize-portfolio — code cleanup (index.astro, reduced motion)
T3: concept/redesign — full visual redesign branch
T4: concept/polish — polish-of-current-style branch

## Log
L1: User: "analices mi portfolio porque necesito modernizar la interfaz, animaciones etc a parte de actualizar astro a su ultima version. Trabajamos con Bun"
L2: User chose: working branch + two secondary branches (redesign vs polish), with Astro update and cleanup.
