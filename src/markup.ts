import { cases, caseHref, type Case } from './content.ts';
import { escapeHtml as esc, picture } from './core/media.ts';
import { seam } from './core/shapes.ts';
import { splitWords } from './core/split.ts';

/**
 * Build-time markup, shared by Vite (home) and scripts/build-cases.ts (case pages).
 * Plain strings, no DOM: pages are complete HTML before any script runs.
 *
 * Layers: backgrounds and photos sit at z 0, the line (canvas) at 1, everything with .over at 2.
 * A section must never create a stacking context of its own, or the line cannot pass between its layers.
 */

export const HEAD_SCRIPT = `<script>document.documentElement.dataset.js = '';</script>
    <link rel="preload" as="font" type="font/woff2" href="/fonts/anybody-1.woff2" crossorigin />
    <link rel="preload" as="font" type="font/woff2" href="/fonts/geist-1.woff2" crossorigin />`;

export const ICONS = `<link rel="icon" href="/favicon.ico" sizes="32x32" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link rel="manifest" href="/site.webmanifest" />`;

/** The mark: an N drawn by one track that enters below and leaves above. */
const MARK_PATH = 'M6.5 32V12.75a4.75 4.75 0 0 1 9.5 0v6.5a4.75 4.75 0 0 0 9.5 0V0';
const SQUIRCLE = 'M32.00 16.00L31.96 21.29L31.85 23.35L31.67 24.88L31.41 26.13L31.07 27.18L30.65 28.09L30.15 28.88L29.57 29.57L28.88 30.15L28.09 30.65L27.18 31.07L26.13 31.41L24.88 31.67L23.35 31.85L21.29 31.96L16.00 32.00L10.71 31.96L8.65 31.85L7.12 31.67L5.87 31.41L4.82 31.07L3.91 30.65L3.12 30.15L2.43 29.57L1.85 28.88L1.35 28.09L0.93 27.18L0.59 26.13L0.33 24.88L0.15 23.35L0.04 21.29L0.00 16.00L0.04 10.71L0.15 8.65L0.33 7.12L0.59 5.87L0.93 4.82L1.35 3.91L1.85 3.12L2.43 2.43L3.12 1.85L3.91 1.35L4.82 0.93L5.87 0.59L7.12 0.33L8.65 0.15L10.71 0.04L16.00 0.00L21.29 0.04L23.35 0.15L24.88 0.33L26.13 0.59L27.18 0.93L28.09 1.35L28.88 1.85L29.57 2.43L30.15 3.12L30.65 3.91L31.07 4.82L31.41 5.87L31.67 7.12L31.85 8.65L31.96 10.71L32.00 16.00Z';
export const mark = `<svg class="mark" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true"><clipPath id="sq"><path d="${SQUIRCLE}" /></clipPath><g clip-path="url(#sq)"><path class="mark__tile" d="M0 0h32v32H0z" /><path d="${MARK_PATH}" /></g></svg>`;

/** Where the line takes a shape. CSS sizes the element, src/core/line.ts draws in it. */
export const line = (shape: string, className: string) => `<i class="line-at ${className}" data-line="${shape}" aria-hidden="true"></i>`;

/** The border between two sections, bent along the red core of the wave that lies on it. */
const seamEdge = `<svg class="seam seam--edge" viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true"><path class="seam__above" d="M0 0H200V76H0Z" /><path class="seam__below" d="M0 101${Array.from({ length: 81 }, (_, i) => `L${i * 2.5} ${(50 - 50 * seam(i / 40 - 1)).toFixed(2)}`).join('')}L200 101Z" /></svg>
        ${line('wave', 'seam')}`;

const NAV = [
  ['work', 'Work'],
  ['semantics', 'Semantics'],
  ['playbook', 'Playbook'],
  ['engineering', 'Engineering'],
  ['method', 'Method'],
];

export const topbar = ({ page, backHref }: { page: 'home' | 'case'; backHref?: string }) => {
  const base = page === 'home' ? '' : '/';
  return `
    <a class="skip-link squircle" href="#top">Skip to content</a>
    <header class="topbar">
      <div class="topbar__bar squircle">
        <a class="topbar__brand" href="${page === 'home' ? '#top' : '/'}">${mark}<span>Marco Niccolini</span></a>
        ${
          page === 'home'
            ? `<nav class="topbar__nav" aria-label="Primary">
          ${NAV.map(([id, label]) => `<a href="#${id}">${label}</a>`).join('\n          ')}
        </nav>`
            : `<a class="topbar__back" href="${backHref ?? '/#work'}"><span aria-hidden="true">←</span> All work</a>`
        }
        <a class="topbar__cta squircle" href="#contact">Say hello</a>
        <button class="topbar__menu squircle" type="button" aria-expanded="false" aria-controls="menu" data-menu-toggle>Menu</button>
      </div>
    </header>
    <div class="menu" id="menu" data-menu>
      <nav class="menu__nav" aria-label="Menu">
        ${[...NAV, ['contact', 'Contact']].map(([id, label], i) => `<a class="menu__link" href="${id === 'contact' ? '' : base}#${id}" style="--i:${i}">${label}</a>`).join('\n        ')}
      </nav>
      <p class="menu__foot">CEO, Semantics. Milano. <a class="link" href="https://wearesemantics.com/" target="_blank" rel="noreferrer">wearesemantics.com</a></p>
    </div>`;
};

export const siteFooter = () => `
    <footer class="end tone-sky" id="contact">
      ${line('mark', 'end__line')}
      <div class="wrap over end__in">
        <p class="end__ask t-m" data-quiet>Still running it on Excel?</p>
        <button class="end__hello" type="button" data-quiet data-mail-open data-m="${btoa([...'nicco6598@gmail.com'].reverse().join(''))}"><span>Say</span> <span>hello</span></button>
        <p class="end__note" data-mail-note aria-live="polite">I reply within 72 hours.</p>
        <div class="end__foot" data-quiet>
          <span>Milano, <time data-clock>now</time></span>
          <span class="end__links">
            <a class="link" href="https://github.com/Nicco6598" target="_blank" rel="noreferrer">GitHub</a>
            <a class="link" href="https://www.linkedin.com/in/marconiccolini-/" target="_blank" rel="noreferrer">LinkedIn</a>
            <a class="link" href="https://wearesemantics.com/" target="_blank" rel="noreferrer">Semantics</a>
          </span>
          <span>© <span data-year>2026</span> Marco Niccolini</span>
        </div>
      </div>
    </footer>`;

export function fillHome(html: string) {
  return html
    .replace('<!--@head-->', `${HEAD_SCRIPT}\n    ${ICONS}`)
    .replace('<!--@topbar-->', topbar({ page: 'home' }))
    .replace('<!--@home-->', homeContent())
    .replace('<!--@footer-->', siteFooter());
}

// Home -------------------------------------------------------------------------

/** What each project does to the line. */
export const SHAPE_OF: Record<string, string> = { quantara: 'junction', halion: 'orbits', scandellari: 'gantry', bombyx: 'coupe' };

const proof: Record<string, string> = {
  quantara: 'In production on 4 railway sites. Saving a SAL takes 50 ms.',
  halion: 'Zero keys stored. Wallet noise becomes a short list of decisions.',
  scandellari: 'Fifty years of railway engineering, ready for enterprise tenders.',
  bombyx: 'Menu changes go live on save, even on patchy venue Wi-Fi.',
};

const job = (entry: Case, i: number) => {
  const { project, slug } = entry;
  return `
        <article class="job${i % 2 ? ' job--flip' : ''}" id="w-${slug}">
          <a class="work" href="${caseHref(slug)}">
            <figure class="work__fig" data-media data-vt="media-${slug}">
              ${picture({ media: entry.media, alt: project.imageAlt ?? project.name, sizes: '(max-width: 900px) 100vw, 66vw', focus: entry.focus }).replace('<img ', '<img data-parallax ')}
            </figure>
            ${line(SHAPE_OF[slug], 'job__line')}
            <h3 class="job__name over"><span>${esc(project.name.replace(' Menu', ''))}</span></h3>
            <div class="job__copy over" data-quiet>
              <p class="t-m">${esc(project.tagline)}</p>
              <p class="t-body">${esc(proof[slug])}</p>
              <p class="job__go"><span>Open the case</span> <span aria-hidden="true">→</span></p>
            </div>
          </a>
        </article>`;
};

const experience = [
  {
    period: '2026 — Now',
    org: 'Semantics',
    role: 'CEO & Founder',
    items: [
      'Quantara live across 4 active railway sites',
      'Kora and Sygil in development, alongside client software',
      'Product, sales and engineering, from the first call to go-live',
    ],
  },
  {
    period: '2024 — 2026',
    org: 'Independent',
    role: 'Principal Product Engineer',
    items: [
      `<a href="${caseHref('halion')}">Halion</a> — zero-custody institutional Web3 treasury`,
      `<a href="${caseHref('scandellari')}">Scandellari</a> — digital flagship for 50 years of railway engineering`,
      `<a href="${caseHref('bombyx')}">Bombyx</a> — peak-hour hospitality software`,
    ],
  },
  {
    period: 'Until 2024',
    org: 'Capgemini Engineering',
    role: 'Software Engineer',
    items: [
      'Blockchain ticketing turning redeemed tickets into permanent digital artworks',
      'Full-stack Web3 and low-latency web architectures at enterprise scale',
      'Production delivery for regulated, high-traffic environments',
    ],
  },
];

const products: { name: string; status: string; stage: 0 | 1 | 2; desc: string }[] = [
  { name: 'Quantara', stage: 2, status: 'Live · 4 railway sites', desc: 'Cost and document control for railway contractors.' },
  { name: 'Kora', stage: 1, status: 'In development', desc: 'Condominium life: assembly votes by millesimi, water readings, fire-safety registers.' },
  { name: 'Kora Desk', stage: 1, status: 'In development', desc: 'The administrator’s desktop: buildings, units and budgets, offline.' },
  { name: 'Sygil', stage: 0, status: 'Prototype', desc: 'A passport for AI agents: your preferences, signed skills, permissions per agent.' },
];

interface Stat { n: string; unit?: string; cap: string; note: string }
export const perf: Stat[] = [
  { n: '759', unit: 'ms', cap: 'Cold start', note: 'From double-click to a usable app.' },
  { n: '50', unit: 'ms', cap: 'SAL save', note: 'Against a 150 ms budget.' },
  { n: '17', unit: 'ms', cap: 'Search', note: 'Across 30,000 tariff items.' },
  { n: '8×', cap: 'Release checks', note: 'Faster: from 195 s to 23 s.' },
];
export const stat = (s: Stat, i: number) => `
            <div class="stat" data-reveal style="--i:${i}">
              <p class="stat__n">${s.n}${s.unit ? `<span>${s.unit}</span>` : ''}</p>
              <p><strong>${s.cap}</strong><br /><span class="is-dim">${s.note}</span></p>
            </div>`;

export const security: [string, string][] = [
  ['Sign-in bound to the machine', 'The login key is generated inside the PC’s security chip and never leaves it. A stolen password, on its own, opens nothing.'],
  ['Post-quantum, already', 'Connections negotiate hybrid X25519 + ML-KEM-768 key exchange. Every licence carries two signatures, Ed25519 and ML-DSA-65: forging one means breaking both. Years ahead of the 2030 NIST deadline.'],
  ['History you cannot rewrite', 'The audit log is locked at the database: no edits, no deletes. Every SAL takes an exclusive lock. No silent merges, no last-write-wins.'],
  ['Encrypted, in Europe, under your control', 'Data is encrypted and hosted only in the EU, each company isolated from the next, legal acceptances signed by the device. It keeps working for three days on a site with no signal.'],
];
export const moatIntro = 'Code can be copied in a weekend. <span class="is-dim">Eight months on railway sites can’t.</span>';
export const moat: [string, string][] = [
  ['Numbers anyone can check', 'Every exported SAL can be checked against the engine that produced it. If a single cent is off, it says so. Nobody has to trust the total.'],
  ['The price lists, already done', 'The railway price lists are already in, checked to the cent. Anyone else starts from the PDFs.'],
  ['Rules you only learn on site', 'The billing rules nobody writes down, learned from the people who apply them and pinned down as tests. None of it shows up in a demo.'],
  ['A history worth keeping', 'Every SAL, every price change and the reason behind it, backed up and ready to import. The longer a company works on Quantara, the more its own history is worth.'],
];
const playbook: [string, string][] = [
  ['Someone from the trade', 'Every product starts with a person who has done the job for years. We know where it hurts, and who signs, before we write a line of code.'],
  ['Design partners, not beta testers', 'The first three to five companies run it on their real data, at a locked price, with a review every two weeks. They shape the product. We earn the right to publish their numbers.'],
  ['The migration is the onboarding', 'Most firms run on Excel and an ERP older than their interns. We clean the data, move it across and connect the systems they already pay for. Nobody is left alone with an empty screen.'],
  ['Automations around the core', 'Once inside, you see the work nobody bought software for: the same email forty times, PDFs retyped by hand, the Friday report. Small AI agents take it over. The core still does the maths.'],
  ['Adoption is the metric', 'Software rarely gets cancelled because it fails. It gets cancelled because people drift back to the spreadsheet. We train the team on their own files until they stop.'],
];
const principles: [string, string][] = [
  ['Field first', 'I sit with project managers and site accountants before I draw a screen. The product speaks their words.'],
  ['End to end', 'Strategy, interface, Rust core, cloud. One head, no hand-offs, no lost context.'],
  ['Deterministic where it matters', 'Code does the maths. AI reads, drafts and explains; it does not decide.'],
  ['Gates over trust', 'Types, tests, design-system and UI audits run on every change, mine or an agent’s. Red means it does not ship.'],
];

const STAGES = ['Prototype', 'In development', 'Live'];

/** Real durations, drawn to scale and played back in real time (src/home.ts). */
const RACE_MAX = 800;
const race = [
  { ms: 17, label: 'Search 30,000 tariff items' },
  { ms: 50, label: 'Save a SAL' },
  { ms: 150, label: 'The budget we set for that save', muted: true },
  { ms: 759, label: 'Cold start, double-click to usable' },
];

const RELEASES = 146;
const ticks = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => `M${(from + i) * 10 + 5} ${(from + i) % 10 ? 30 : 0}V100`).join('');

const fold = (name: string) => ([title, text]: [string, string], i: number) => `
            <details class="fold" name="${name}"${i ? '' : ' open'}>
              <summary><h4>${title}</h4></summary>
              <p class="t-body">${text}</p>
            </details>`;

export const facts = (items: [string, string][]) => `
            <ul class="facts" data-quiet>${items
              .map(([title, text], i) => `
              <li data-reveal style="--i:${i}"><h3 class="t-s">${title}</h3><p class="t-body">${text}</p></li>`)
              .join('')}
            </ul>`;

const title = (id: string, text: string) => `<h2 class="t-l" id="${id}" data-split data-reveal>${splitWords(text)}</h2>`;

export function homeContent() {
  return `
      <section class="hero tone-sky" aria-label="Introduction">
        <h1 class="hero__name" aria-label="Marco Niccolini"><span class="hero__first" aria-hidden="true"><span>MARCO</span></span><span class="hero__last over" aria-hidden="true"><span>NICCOLINI</span></span></h1>
        <picture class="hero__marco">
          <source type="image/avif" srcset="/media/marco-640.avif 640w, /media/marco-1024.avif 1024w" sizes="(max-width: 760px) 122vw, 76svh" />
          <img src="/media/marco-1024.webp" srcset="/media/marco-640.webp 640w, /media/marco-1024.webp 1024w" sizes="(max-width: 760px) 122vw, 76svh" alt="Marco Niccolini in wraparound sunglasses and a black leather jacket" width="1024" height="1536" fetchpriority="high" data-line-mask />
        </picture>
        ${line('hero', 'hero__line')}
        <div class="hero__copy over">
          <p class="t-m">Software for work that cannot stop.</p>
          <p class="t-body">Founder and CEO of Semantics, Milano. I design it, write the critical code, and stay until it’s used.</p>
          <a class="btn btn--paper squircle" href="#work">See the work</a>
        </div>
      </section>

      <section class="about tone-night" id="about" aria-label="What I do">
        ${line('sheet', 'about__line')}
        <div class="wrap over about__in">
          <p class="t-l" data-split data-reveal data-quiet>${splitWords('I build software for one industry at a time, and I don’t leave until the Excel file is closed.')}</p>
          <div class="about__more" data-reveal data-quiet>
            <p class="t-body">Every product starts with someone who does the job. I design it, write the critical code, move the data out of old ERPs and twelve-tab spreadsheets, and sit with the team until the old file stays shut. Before Semantics, I built enterprise software at Capgemini Engineering.</p>
          </div>
        </div>
      </section>

      <section class="jobs tone-night" id="work" aria-labelledby="work-heading">
        <h2 class="sr-only" id="work-heading">Selected work</h2>${cases.map(job).join('')}
      </section>

      <section class="sem tone-red" id="semantics" aria-labelledby="sem-heading">
        ${seamEdge}
        <div class="wrap over">
          <div class="split" data-quiet>
            ${title('sem-heading', 'One industry. One product. Everything around it.')}
            <p class="t-body" data-reveal>Semantics is the product studio I founded in Milano in 2026. We build software the way Italian companies actually buy it: installed, migrated, wired into what they already run, and in use by Monday.</p>
          </div>
          <div class="map" data-quiet>
            <p class="map__stages" aria-hidden="true">${STAGES.map((s) => `<span>${s}</span>`).join('')}</p>
            <ul>${products
              .map(
                (p, i) => `
              <li class="map__row" data-reveal style="--i:${i}">
                <h3 class="map__name">${p.name}</h3>
                <span class="map__line" data-stage="${p.stage}" aria-hidden="true"><i></i><b></b><b></b><b></b></span>
                <p class="map__desc"><strong>${p.status.replace(' · ', ', ')}.</strong> ${p.desc}</p>
              </li>`,
              )
              .join('')}
            </ul>
          </div>
          <a class="btn btn--paper squircle" href="https://wearesemantics.com/" target="_blank" rel="noreferrer">Visit Semantics</a>
        </div>
      </section>

      <section class="play tone-day" id="playbook" aria-labelledby="play-heading">
        ${seamEdge}
        <div class="wrap over split" data-quiet>
          ${title('play-heading', 'Why not build it yourself?')}
          <div>
            <p class="t-m" data-reveal>With AI, any company can build its own software. For simple tools, it should.</p>
            <p class="t-body" data-reveal>Anyone can buy boots and download the map. On the hard routes, people still hire a guide: not because the map is wrong, but because the guide has walked that ridge a hundred times and is tied to the same rope. When something slips at seven in the morning, we pick up the phone.</p>
          </div>
        </div>
        <div class="wrap play__climb">
          ${line('rope', 'play__line')}
          <ol class="play__steps over" data-quiet>${playbook
            .map(
              ([name, text]) => `
            <li data-reveal><h3 class="t-m">${name}</h3><p class="t-body">${text}</p></li>`,
            )
            .join('')}
          </ol>
        </div>
      </section>

      <section class="eng tone-night" id="engineering" aria-labelledby="eng-heading">
        <div class="wrap over">
          ${title('eng-heading', 'Fast, hard to break, harder to copy.')}
          <div class="race" data-race data-quiet>
            <div class="race__head">
              <p class="t-m">Quantara, at its real speed. <span class="is-dim">Don’t blink.</span></p>
              <p class="race__run"><button class="btn btn--paper squircle" type="button" data-race-run="1">Run it</button><button class="btn btn--line squircle squircle--line" type="button" data-race-run="10">Run it 10× slower</button></p>
            </div>
            <ul>${race
              .map(
                (r) => `
              <li class="race__row${r.muted ? ' race__row--muted' : ''}"><span class="race__label">${r.label}</span><span class="race__track" aria-hidden="true"><i data-ms="${r.ms}" style="width:${((r.ms / RACE_MAX) * 100).toFixed(2)}%"></i></span><span class="race__ms">${r.ms} ms</span></li>`,
              )
              .join('')}
            </ul>
          </div>
          <div class="folds" data-quiet>
            <div>
              <h3 class="t-m">Most business software stops at a password and a cookie. <span class="is-dim">Quantara doesn’t.</span></h3>${security.map(fold('security')).join('')}
            </div>
            <div>
              <h3 class="t-m">${moatIntro}</h3>${moat.map(fold('moat')).join('')}
            </div>
          </div>
        </div>
      </section>

      <section class="method tone-day" id="method" aria-labelledby="method-heading">
        ${seamEdge}
        <div class="wrap over">
          <div class="split" data-quiet>
            ${title('method-heading', 'One founder. A\u00a0fleet of\u00a0agents.')}
            <p class="t-m" data-reveal>I design the system and write the critical code myself: money, sync, security. <span class="is-dim">AI agents I orchestrate build the rest, and nothing ships until it clears the gates.</span></p>
          </div>
          <figure class="pace" data-reveal data-quiet>
            <svg viewBox="0 0 ${RELEASES * 10} 100" preserveAspectRatio="none" role="img" aria-label="${RELEASES} marks, one per release"><path d="${ticks(0, RELEASES - 1)}" /><path class="pace__last" d="${ticks(RELEASES - 1, RELEASES)}" /></svg>
            <figcaption><strong>${RELEASES} releases since April 2026.</strong> One every two days on average, each one through 516 test files.</figcaption>
          </figure>${facts(principles)}
        </div>
      </section>

      <section class="past tone-day" id="experience" aria-labelledby="exp-heading">
        <div class="wrap over">
          <h2 class="t-m" id="exp-heading">Track record</h2>
          ${experience
            .map(
              (item) => `
          <article class="past__row" data-reveal data-quiet>
            <h3 class="t-s">${esc(item.org)}</h3>
            <p>${esc(item.role)}<br /><span class="is-dim">${esc(item.period)}</span></p>
            <ul class="t-body">
              ${item.items.map((text) => `<li>${text}</li>`).join('\n              ')}
            </ul>
          </article>`,
            )
            .join('')}
        </div>
      </section>`;
}
