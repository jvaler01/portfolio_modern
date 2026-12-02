# Jorge Valero Portfolio

A static Astro portfolio with pages for experience, technologies, and contact.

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

The build checks Astro types and writes the static site to `dist/`. The smoke tests inspect that output for navigation, the CV link, technology lists, and text contrast.

## Deploy

Pull requests run the same checks without deploying. A successful build and smoke test on `main` trigger the existing GitHub Pages repository workflow.
