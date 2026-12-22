# Design — marconiccolini.com

One idea: **a line that never stops.** Sixty-four steel filaments with a red core run through the site and take
the shape of whatever they reach: the railway junction of Quantara, the orbits of Halion, the gantries of
Scandellari, the coupe of Bombyx, the N of the mark. Everything else stays quiet so the line can speak.

## Rules that are not negotiable

1. **Reading wins.** The line never runs under words at full strength: text blocks carry `data-quiet` and it dissolves there.
2. **Phones do not chase the scroll.** Below 900px, and on any touch device, each shape has its own slot, assembles once and stays put.
   No shapes on top of photos, no text moved by scroll.
3. **Native scroll, always.** No smooth-scroll library, no pinning, no hijacking.
4. **Only `transform`, `opacity` and `clip-path` animate.** Nothing that triggers layout.
5. `prefers-reduced-motion`: shapes are drawn still, text is simply there.

## Tokens (src/styles/base.css)

| Token | Value | Use |
|---|---|---|
| --sky-night / deep / sky / light | #2c3b4c #47607a #7d9fbb #b3d4e6 | the backdrop of Marco's portrait: hero and contact |
| --leather | #0b0c0e | night sections, bar, text on day |
| --paper | #e3ecf2 | day sections |
| --signal | #b4200f | the mark, primary actions |
| --oxide | #8f1a0d | Semantics section, mobile menu |

A section picks a tone (`tone-sky`, `tone-night`, `tone-day`, `tone-red`) and its children use `--ink`, `--dim`, `--rule`.
The line reads the same classes: it turns dark on sky and paper, pale steel on night and red, exactly at the border.
On wide screens three borders are curved: `seamEdge` (markup) and the shader share the curve in `SEAM`, so the red core *is* the border.
On phones shapes use half the filaments at twice the distance (`sparse`): never closer than they are thick.

## Type

- **Anybody 800, uppercase**: names only (Marco, projects, "Say hello"). Its variable width sets each line to the measure.
- **Geist 500**: titles `.t-l`, leads `.t-m`, `.t-s`. **Geist 400**: `.t-body`, 58ch at most, never under 17px.
- No uppercase labels, no monospace, no section numbers.

## Squircles

Every button is `.squircle` with `--fill` (`--edge` for the outlined one) and `--sq` for the corner size. The curve is a superellipse
drawn by SVG masks on `::before`, not `corner-shape`, so Safari, Firefox and Chrome render the same shape. Photos have square corners.

## Layers

Photos and backgrounds z 0, the line z 1, words z 2 (`.over`). A section must not create a stacking context.

## The mark

An N drawn by one track that enters below and leaves above. `public/favicon.svg`; large icons add the second rail.
