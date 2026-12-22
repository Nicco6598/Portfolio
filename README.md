# marconiccolini.com

Portfolio of Marco Niccolini, designer and engineer, CEO and founder of Semantics.

Concept: **a line that never stops.** A bundle of steel filaments runs through the page and takes the shape
of every project it reaches. The full system is in [DESIGN.md](DESIGN.md).

## Stack

- Vite, TypeScript, no UI framework, no animation library: CSS transitions, CSS scroll-driven
  animations and cross-document View Transitions, with a few lines of TypeScript to trigger them.
- Static multi-page output, deployed as Cloudflare Workers static assets (`wrangler.jsonc`).
- Zero runtime dependencies. The 3D line is raw WebGL2 (`src/core/render.ts`), a few KB of code.
- Two self-hosted variable fonts in `public/fonts`, subset from Anybody and Geist (both OFL). To add characters,
  re-subset the Fontsource files with `pyftsubset --flavor=woff2` and bump the number in the file name.

## Commands

```bash
pnpm dev          # generates the case pages, then starts Vite
pnpm build        # case pages, type check, production build into dist/
pnpm preview      # serves dist/ on the local network, for testing on a phone
pnpm lint
```

## How it works

- **Markup at build time.** The home is filled from `src/markup.ts` by a Vite plugin, the case
  pages are written by `scripts/build-cases.ts` into `work/<slug>/`. Every page is complete
  HTML before any script runs, so everything is crawlable and nothing re-renders on load.
- **Content in one place.** Projects live in `src/data/projects.ts`; `src/content.ts` picks
  the curated cases and their cover crops.
- **The line** (`src/core/line.ts`, `render.ts`, `shapes.ts`). Shapes are functions sampled once into a texture and morphed on
  the GPU. Any element with `data-line="<shape>"` is a slot: CSS places it, the engine draws in it. Edges are antialiased
  in the shader, so no multisampling. It stops drawing when nothing is on screen, lowers its own resolution if frames
  run late, and starts only after the first paint. Without WebGL2 the site is complete without it.
  It runs in a worker (`line.worker.ts`), so starting WebGL never blocks the page: Lighthouse mobile went from 79 to 100.
  Where a worker has no WebGL2 the same `render.ts` runs on the main thread.
- **Motion** (`src/core/motion.ts`, `src/styles/motion.css`). CSS transitions and scroll-driven animations; covers morph
  between index and case with cross-document View Transitions, on mouse devices only.
- **Email** is never in the HTML: the contact button carries it encoded and opens the mail client.
- Keyboard on a case page: `Esc`/`←` back to the index, `N`/`→` next case.

## Where things live

| Path | What |
|---|---|
| `DESIGN.md` | Concept, rules, tokens, type, squircles |
| `src/markup.ts` | Topbar, footer and home markup |
| `scripts/build-cases.ts` | Case study pages and their SEO |
| `src/styles/` | `base` (tokens, tones, type, shared), `squircle`, `motion`, `home`, `case` |
| `src/core/` | `line` (page side), `line.worker`, `render` and `shapes` (WebGL), `shell` (clock, menu, mail), `motion`, `split`, `media` |
| `public/media/` | Optimised covers (AVIF + JPEG) and Marco's cut-out portrait (AVIF + WebP) |
| `source-media/` | Original images |
| `public/_redirects` | 301s from the previous site's `/projects/*` URLs |

## Adding a case

1. Write the project in `src/data/projects.ts`.
2. Add it to `CURATED` in `src/content.ts` with its media name and focal point.
3. Export the cover into `public/media/<name>-800|1448.(avif|jpg)`.
4. Give it a shape in `src/core/shapes.ts` and map it in `SHAPE_OF` (`src/markup.ts`).
5. Add the URL to `public/sitemap.xml`.
