# Design — marconiccolini.com

Editorial, dark, typographic. One idea per screen, nothing decorative.
Reference: a black page, a name set enormous, mono labels, one strong photograph, real numbers,
a numbered list of work. Two typefaces, black and white plus one blue.

## Tokens (src/styles/base.css owns them, everyone else only reads them)

| Token | Value | Use |
|---|---|---|
| --bg | #000 | page |
| --ink | #f2f2f0 | text |
| --dim | #8a8a86 | secondary text |
| --faint | #4a4a47 | meta, disabled |
| --line | rgba(255,255,255,.12) | hairlines, 1px only |
| --accent | #2c4bff | ONE primary action per view, focus ring, selection |
| --accent-ink | #fff | text on accent |
| --sans | Geist Variable | display + prose |
| --mono | Geist Mono Variable | labels, meta, buttons, nav |
| --pad | clamp(16px, 3.2vw, 48px) | page gutter |
| --max | 1600px | content width |
| --ease-out | cubic-bezier(0.16, 1, 0.3, 1) | every entrance |
| --ease-io | cubic-bezier(0.65, 0, 0.35, 1) | moves between two states |
| --t-fast | 180ms | hover, press |
| --t-med | 450ms | small reveals |
| --t-slow | 900ms | titles, images |

No light theme, no theme toggle, no shadows, no blur, no gradients, no radius above 2px (pills: 999px).

## Type scale

- .t-display: Geist 300, clamp(64px, 15.5vw, 280px), line-height .86, letter-spacing -0.055em. Name, case title.
- .t-h1: Geist 300, clamp(40px, 7vw, 120px), lh .92, ls -0.045em. Section titles, next-case title, numbers.
- .t-h2: Geist 350, clamp(26px, 3.4vw, 52px), lh 1.04, ls -0.03em. Leads, statements.
- .t-body: Geist 400, 17px (15px under 640px), lh 1.6, max-width 62ch, color --dim; strong/first sentence in --ink.
- .t-label: Geist Mono 400, 12px, uppercase, ls 0.04em, lh 1.4. Every label, meta, nav link, button.
Paragraphs are NEVER uppercase mono (the reference does it, we don't: unreadable).

## Grid

`.wrap`: max-width var(--max), margin-inline auto, padding-inline var(--pad).
12 columns (`.grid`), gap var(--pad). Sections separated by `border-top: 1px solid var(--line)` and padding-block var(--section) = clamp(64px, 9vw, 140px).

### Four start lines
At >=900px every block, text, image, caption, button and meta item starts on column line 1, 4, 7 or 10 only; spans are 3, 6, 9 or 12. No other starts, no centered blocks, no justify-self hacks. Nested grids (9-col inside cols 4–12, 6-col inside cols 1–6) keep the page lines. Under 900px: one column, every left edge on the gutter.

### Section rail
Every section after the hero: hairline, then a header row. Cols 1–3 hold ONE big index (`.rail__idx`: Geist 300, clamp(64px, 9vw, 160px), line-height .8, color var(--index-ink) = rgba(242,242,240,.14), tabular-nums, aria-hidden), cols 4–12 hold the title (`.t-h1`, split-word reveal). No mono eyebrow above titles. Body in cols 4–12 (imagery 1–12). Heading to body gap 48px (32 on mobile). Home: 01 Work, 03 Experience, 04 Contact (02 is reserved for Semantics, which keeps its own layout). Case pages: 01 Context, 02 System, 03 Outcome, 04 Credits, then Next case and footer continue the count; `.ed` = idx + `h2.ed__title` + `.ed__body` (cols 4–12), features/outcomes are `.case-row` (index col 4, text cols 7–12).
Meta rows (hero meta, case meta, footer bottom row) are 4 items at 1/4/7/10 on one baseline.

### Work grid
Mirrored pairs with equal figure height clamp(320px, 42vw, 720px): Quantara 1–9 + Halion 10–12, Scandellari 1–3 + Bombyx 4–12. Caption: label index + name (Geist 350), then dim "year · up to 3 tags". `[data-media]` is `display: flow-root` so the parallax image's negative margin never collapses out of the figure.

### Spacing scale
Only 8, 16, 24, 32, 48, 64, 96 px and var(--section) (clamp() fluid values interpolate between them). Exceptions: 44px min hit areas, 4px micro-steps inside components. `text-wrap: balance` on headings, `pretty` on paragraphs; never `text-align: justify`.

## Shared markup contract (class names and data attributes, do not rename)

- `.topbar` fixed top, height 56px, bg --bg at 0 opacity (transparent; mix-blend-mode: difference on the inner text is allowed),
  contains `.topbar__brand` (link "/", t-label "Marco Niccolini"), `.topbar__nav` (t-label links: Work, Semantics, Experience, Contact — home only),
  `.topbar__time` ("Milano <time data-clock>"). On case pages `.topbar__back` ("← Index", href "/#work") replaces the nav.
  JS toggles `html.is-scrolled-down` → topbar translates -100% (transform only).
- `.btn` t-label, height 44px, padding 0 16px, display inline-flex, gap 8px, align center, radius 0.
  `.btn--primary` bg --accent color --accent-ink. `.btn--line` 1px --line border, hover border --ink.
- `.pill` t-label, height 32px, padding 0 16px, radius 999px, 1px --line border (meta chips, never clickable).
- `.link-u` underlined t-label link: underline is a ::after scaleX(0→1) from left on hover, transform-origin swap on leave.
- Home order: hero + intro → 01 Selected work (rows: `n / 04` label cols 1–3, text cols 4–6, image 3:2 cols 7–12) → 02 Semantics (full-bleed crimson #b52e27 band, centred: big index, title, lead, 4 products at 1/4/7/10, capabilities, white button) → 03 Engineering (`.stats` four at 1/4/7/10, then `.rows-block` intro + `.rows` title cols 4–6 / text 7–12) → 04 Method (same parts) → 05 Track record → 06 footer. No custom cursor. Figures are real (Quantara measurements); never invent percentages.
- Topbar: brand left, nav right (Work · Semantics · Engineering · Method · Contact), active link underlined by scroll-spy, 1px scroll-progress hairline (scroll timeline). Below 900px the nav becomes a "Menu" toggle opening a full-screen numbered menu (`.menu`, inert while closed). No clock in the bar.
- Case transitions: only the image morphs (`view-transition-class: media`); text never morphs. Old page lifts out, new page settles in, headline words rise. Return lands on `#w-<slug>` (a non-focusable span).
- Quantara case adds "Measured" (shared `.stats`) and "Security" (shared `.rows`) sections, data exported from src/markup.ts.
- `.site-footer#contact` is the ONLY footer and contact block, last element of every page (siteFooter() in src/markup.ts): rail head (big index cols 1–3), accent label + huge `.contact__hello` mono button (cols 4–12, one line via container query units, `data-mail-open data-m`), then a hairline row of 4 items at 1/4/7/10 on one baseline (reply time / links / Milano clock / © + back to top). Home has no separate contact section.

### Motion hooks (implemented in src/core/motion.ts + src/styles/motion.css, markup only places them)

- `data-reveal` on any block: starts opacity 0, translateY(24px); gets `.is-in` once when 12% visible → opacity 1, none, var(--t-slow) var(--ease-out).
  Stagger: inline `style="--i:N"` (delay = N × 70ms, cap 8).
- `data-split` on a heading whose words were produced at build time by `splitWords()` from src/core/split.ts:
  markup `<span class="w"><span class="w__i" style="--i:N">word</span></span>` — .w is overflow:clip inline-block, .w__i translateY(105%) → 0 on `.is-in`.
  The heading gets `data-reveal` too (the observer adds .is-in to it). Display titles above the fold: also `data-intro` (animate on load, not on scroll).
- `data-media` on a figure wrapper: image clip reveal = wrapper overflow:clip; img starts scale(1.12) + opacity 0 → scale(1) opacity 1 on .is-in (var(--t-slow)·1.4).
- `data-parallax` on an img inside an overflow:clip box: CSS scroll-driven `animation-timeline: view()` translate 0 -8% → 0 8%; img is height 120%, margin-top -10%, object-fit cover, no scale, inside @supports (animation-timeline: view()). No JS scroll loops anywhere.
- `data-count="28"` on a number: counts up once on .is-in (rAF, 1.1s, ease-out, tabular-nums, width reserved so nothing shifts).
- Cross-document View Transitions: `@view-transition { navigation: auto; }`.
  The work cover on home and the hero cover on the case page share `style="view-transition-name: media-<slug>"`,
  the titles share `view-transition-name: title-<slug>`. One name per page. Next-case teaser uses the NEXT slug's names so it morphs into that page.
- Everything respects prefers-reduced-motion (no transforms, instant opacity). Hover effects only inside @media (hover: hover) and (pointer: fine).
- Only transform and opacity are animated. No width/height/top/left/clip-path animation, no box-shadow, no filter. No layout read inside scroll handlers.
- Images: width/height attributes always set (no CLS); fonts are preloaded by Fontsource import order.

## Content rules

- Real numbers only: 4 active railway sites (Quantara), 10 products shipped (src/data/projects.ts), Semantics founded 2026.
- English copy, short sentences. The email is never in the HTML: the contact button keeps `data-mail-open data-m="<base64 reversed>"` (handled in src/core/shell.ts).
