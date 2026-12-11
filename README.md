# marconiccolini.com

Portfolio of Marco Niccolini, designer and engineer, CEO and founder of Semantics.

Concept: **editorial, dark, typographic.** A black page, a name set enormous, mono labels,
real photography, real numbers, a numbered index of work and case studies laid out like
a printed feature. Black and white plus one blue. The full system is in [DESIGN.md](DESIGN.md).

## Stack

- Vite, TypeScript, no UI framework, no animation library: CSS transitions, CSS scroll-driven
  animations and cross-document View Transitions, with a few lines of TypeScript to trigger them.
- Static multi-page output, deployed as Cloudflare Workers static assets (`wrangler.jsonc`).
- Two typefaces, self-hosted through Fontsource: Geist (display and prose) and Geist Mono (labels).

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
- **Motion** (`src/core/motion.ts`, `src/styles/motion.css`). Only `transform` and `opacity`
  are animated, so every frame stays on the compositor at 120 Hz:
  - headlines are split into words at build time (`src/core/split.ts`) and slide up line by line;
  - blocks reveal once through a single `IntersectionObserver`;
  - image parallax is a CSS scroll-driven animation (`animation-timeline: view()`), no scroll loop in JS;
  - the cover and title of a case morph between the index and the case page with
    cross-document View Transitions (`view-transition-name: media-<slug>` / `title-<slug>`);
  - `prefers-reduced-motion` turns all of it off; hover effects exist only on fine pointers.
- **Email** is never in the HTML: the contact button carries it encoded and opens the mail client.
- Keyboard on a case page: `Esc`/`←` back to the index, `N`/`→` next case, `P` previous.

## Where things live

| Path | What |
|---|---|
| `DESIGN.md` | Tokens, type scale, grid, shared classes, motion hooks |
| `src/markup.ts` | Topbar, footer and home markup |
| `scripts/build-cases.ts` | Case study pages and their SEO |
| `src/styles/` | `base` (tokens, type, grid, shared), `motion`, `home`, `case` |
| `src/core/` | `shell` (fonts, clock), `motion`, `split`, `media` (responsive pictures) |
| `public/media/` | Optimised covers (AVIF + JPEG, 800 and 1448 px) and portrait |
| `source-media/` | Original images |
| `public/_redirects` | 301s from the previous site's `/projects/*` URLs |

## Adding a case

1. Write the project in `src/data/projects.ts`.
2. Add it to `CURATED` in `src/content.ts` with its media name and focal point.
3. Export the cover into `public/media/<name>-800|1448.(avif|jpg)`.
4. Add the URL to `public/sitemap.xml`.
