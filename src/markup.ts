import { cases, caseHref, type Case } from './content.ts';
import { escapeHtml as esc, picture } from './core/media.ts';
import { splitWords } from './core/split.ts';

/**
 * Build-time markup, shared by Vite (home) and scripts/build-cases.ts (case pages).
 * Plain strings, no DOM: pages are complete HTML before any script runs.
 */

export const HEAD_SCRIPT = `<script>document.documentElement.dataset.js = '';</script>`;

/** Full-screen menu for small screens (home only). Big numbered links, same index language as the rails. */
const MENU = `
    <div class="menu" id="menu" data-menu>
      <nav class="menu__nav wrap" aria-label="Menu">
        <a class="menu__link" href="#work" style="--i:0"><span class="menu__n">01</span>Work</a>
        <a class="menu__link" href="#semantics" style="--i:1"><span class="menu__n">02</span>Semantics</a>
        <a class="menu__link" href="#playbook" style="--i:2"><span class="menu__n">03</span>Playbook</a>
        <a class="menu__link" href="#engineering" style="--i:3"><span class="menu__n">04</span>Engineering</a>
        <a class="menu__link" href="#method" style="--i:4"><span class="menu__n">05</span>Method</a>
        <a class="menu__link" href="#contact" style="--i:5"><span class="menu__n">06</span>Contact</a>
      </nav>
      <div class="menu__foot wrap t-label">
        <span>CEO, Semantics · Milano</span>
        <a class="link-u" href="https://wearesemantics.com/" target="_blank" rel="noreferrer">wearesemantics.com ↗</a>
      </div>
    </div>`;

interface TopbarOptions {
  page: 'home' | 'case';
  backHref?: string;
}

export const topbar = ({ page, backHref }: TopbarOptions) => `
    <a class="skip-link t-label" href="#top">Skip to content</a>
    <header class="topbar">
      <div class="topbar__inner">
        <a class="topbar__brand" href="/">Marco Niccolini</a>
        ${
          page === 'home'
            ? `<nav class="topbar__nav" aria-label="Primary">
          <a href="#work">Work</a>
          <a href="#semantics">Semantics</a>
          <a href="#playbook">Playbook</a>
          <a href="#engineering">Engineering</a>
          <a href="#method">Method</a>
          <a href="#contact">Contact</a>
        </nav>
        <button class="topbar__menu" type="button" aria-expanded="false" aria-controls="menu" data-menu-toggle>Menu</button>`
            : `<a class="topbar__back" href="${backHref ?? '/#work'}">← Index</a>`
        }
      </div>
      <span class="topbar__progress" aria-hidden="true"></span>
    </header>${page === 'home' ? MENU : ''}`;

/** Shared rail index label: "01 — Work". Cols 1–3 at >=900px. */
export const railIdx = (n: string) => `<p class="rail__idx" aria-hidden="true" data-n="${n}"></p>`;

export const siteFooter = (index = '04') => `
    <footer class="site-footer" id="contact">
      <div class="wrap">
        <div class="rail__head grid">
          ${railIdx(index)}
          <div class="site-footer__main">
            <p class="t-label is-dim">Still running it on Excel?</p>
            <button class="contact__hello" type="button" data-mail-open data-m="${btoa([...'nicco6598@gmail.com'].reverse().join(''))}">Say hello <span aria-hidden="true">↗</span></button>
            <p class="contact__note t-label" data-mail-note aria-live="polite" hidden></p>
          </div>
        </div>
        <div class="site-footer__cols grid t-label">
          <span>Replies within 72 hours</span>
          <span class="site-footer__links">
            <a class="link-u" href="https://github.com/Nicco6598" target="_blank" rel="noreferrer">GitHub ↗</a>
            <a class="link-u" href="https://www.linkedin.com/in/marconiccolini-/" target="_blank" rel="noreferrer">LinkedIn ↗</a>
            <a class="link-u" href="https://wearesemantics.com/" target="_blank" rel="noreferrer">Semantics ↗</a>
          </span>
          <span>Milano <time data-clock></time></span>
          <span>© <span data-year></span> — <a class="link-u" href="#top">Back to top ↑</a></span>
        </div>
      </div>
    </footer>`;

export function fillHome(html: string) {
  return html
    .replace('<!--@head-->', HEAD_SCRIPT)
    .replace('<!--@topbar-->', topbar({ page: 'home' }))
    .replace('<!--@home-->', homeContent())
    .replace('<!--@footer-->', siteFooter('06'));
}

// Home -------------------------------------------------------------------------

const proof: Record<string, string> = {
  quantara: 'In production on 4 railway sites · 50 ms to save a SAL',
  halion: 'Zero keys stored · wallet noise turned into signals reviewed in minutes',
  scandellari: 'Fifty years of railway engineering, ready for enterprise tenders',
  bombyx: 'Menu changes go live on save · built for patchy venue Wi-Fi',
};

function workRow(entry: Case, index: number) {
  const { project, slug } = entry;
  const n = String(index + 1).padStart(2, '0');
  const tags = project.tags.filter((t) => t !== 'Semantics').slice(0, 3).join(' · ');
  return `
          <a class="work" href="${caseHref(slug)}" data-reveal>
            <span class="work__idx t-label" id="w-${slug}" aria-hidden="true">${n} / ${String(cases.length).padStart(2, '0')}</span>
            <div class="work__text">
              <h3 class="work__name"><span>${esc(project.name)}</span></h3>
              <p class="work__tag t-body">${esc(project.tagline)}</p>
              <p class="work__proof">${esc(proof[slug] ?? '')}</p>
              <p class="work__meta t-label">${esc(project.date)} · ${esc(tags)}</p>
              <span class="work__go t-label">View case <span aria-hidden="true">→</span></span>
            </div>
            <figure class="work__fig" data-media data-vt="media-${slug}">
              ${picture({ media: entry.media, alt: project.imageAlt ?? project.name, sizes: '(max-width: 900px) 100vw, 50vw', focus: entry.focus, eager: index === 0 }).replace('<img ', '<img data-parallax ')}
            </figure>
          </a>`;
}

/** Section rail header: big index cols 1–3, title cols 4–12. */
const railHead = (n: string, title: string, id: string) => `
          <header class="rail__head grid">
            ${railIdx(n)}
            <h2 class="rail__title t-h1" id="${id}" data-split data-reveal>${splitWords(title)}</h2>
          </header>`;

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

const numbers = [
  { n: '4', count: true, cap: 'Railway sites running Quantara' },
  { n: '8', count: true, cap: 'Months from first commit to production' },
  { n: '2026', count: false, cap: 'Semantics founded' },
];

const capabilities = ['Vertical SaaS', 'Setup & legacy migration', 'AI automations', 'Team adoption'];

const products = [
  { name: 'Quantara', status: 'Live · 4 railway sites', desc: 'Cost and document control for railway contractors.' },
  { name: 'Kora', status: 'In development', desc: 'Condominium life: assembly votes by millesimi, water readings, fire-safety registers.' },
  { name: 'Kora Desk', status: 'In development', desc: 'The administrator’s desktop: buildings, units and budgets, offline.' },
  { name: 'Sygil', status: 'Prototype', desc: 'A passport for AI agents: your preferences, signed skills, permissions per agent.' },
];

interface Stat { n: string; unit?: string; cap: string; note: string }
export const perf: Stat[] = [
  { n: '759', unit: 'ms', cap: 'Cold start', note: 'From double-click to a usable app.' },
  { n: '50', unit: 'ms', cap: 'SAL save', note: 'Against a 150 ms budget.' },
  { n: '17', unit: 'ms', cap: 'Search', note: 'Across 30,000 tariff items.' },
  { n: '8', unit: '×', cap: 'Release checks', note: 'Faster: from 195 s to 23 s.' },
];
const pace: Stat[] = [
  { n: '146', cap: 'Releases', note: 'Since April 2026.' },
  { n: '2', unit: 'days', cap: 'Release cadence', note: 'On average, every one gated.' },
  { n: '516', cap: 'Test files', note: 'Guarding every number.' },
  { n: '1', cap: 'Founder', note: 'Who sits with the site accountants.' },
];

export const stat = (s: Stat, i: number) => `
            <div class="stat" data-reveal style="--i:${i}">
              <p class="stat__n"><span data-count="${s.n}">${s.n}</span>${s.unit ? `<span class="stat__u">${s.unit}</span>` : ''}</p>
              <p class="stat__cap t-label">${s.cap}</p>
              <p class="stat__note">${s.note}</p>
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
export const row = ([title, text]: [string, string], i: number) => `
              <li class="row" data-reveal style="--i:${i}">
                <h3 class="row__title">${title}</h3>
                <p class="row__text t-body">${text}</p>
              </li>`;

export function homeContent() {
  return `
      <section class="hero wrap" aria-label="Introduction">
        <h1 class="hero__name t-display" data-split data-reveal data-intro>${splitWords('Marco Niccolini')}</h1>
        <div class="hero__meta grid t-label">
          <span>Founder &amp; product engineer</span>
          <a class="link-u" href="https://wearesemantics.com/" target="_blank" rel="noreferrer">CEO, Semantics ↗</a>
          <span>Milano, Italy</span>
          <a class="link-u" href="#work">Selected work ↓</a>
        </div>
        <div class="intro grid" id="about">
          <div class="intro__text">
            <div class="intro__top" data-reveal>
              <p class="intro__statement t-h2">I build software for one industry at a time, and I don’t leave until the Excel file is closed.</p>
              <p class="t-body">Every product starts with someone who does the job. I design it, write the critical code, move the data out of old ERPs and twelve-tab spreadsheets, and sit with the team until the old file stays shut. Before Semantics, I built enterprise software at Capgemini Engineering.</p>
              <a class="btn btn--primary" href="#contact">Let’s talk</a>
            </div>
            <div class="numbers">
              ${numbers
                .map(
                  (item, i) => `
              <div class="numbers__item" data-reveal style="--i:${i}">
                <span class="numbers__n"${item.count ? ` data-count="${item.n}"` : ''}>${item.n}</span>
                <span class="numbers__cap t-label">${item.cap}</span>
              </div>`,
                )
                .join('')}
            </div>
          </div>
          <figure class="intro__figure" data-media data-reveal>
            <picture><img src="/media/portrait-1024.jpg" alt="Portrait of Marco Niccolini" width="1024" height="1536" decoding="async" fetchpriority="high" data-parallax /></picture>
          </figure>
        </div>
      </section>

      <section class="rail work-sec" id="work" aria-labelledby="work-heading">
        <div class="wrap">${railHead('01', 'Selected work', 'work-heading')}
          <div class="work-list">${cases.map(workRow).join('')}
          </div>
        </div>
      </section>

      <section class="sem" id="semantics" aria-labelledby="sem-heading">
        <div class="wrap sem__in">
          <p class="sem__idx" aria-hidden="true">02</p>
          <h2 class="sem__title t-h1" id="sem-heading" data-split data-reveal>${splitWords('One industry. One product. Everything around it.')}</h2>
          <p class="sem__lead t-body" data-reveal style="--i:2">Semantics is the product studio I founded in Milano in 2026. We build software the way Italian companies actually buy it: installed, migrated, wired into what they already run, and in use by Monday.</p>
          <ul class="sem__products">
            ${products
              .map(
                (p, i) => `
            <li data-reveal style="--i:${i + 3}">
              <span class="sem__status t-label">${p.status}</span>
              <span class="sem__name">${p.name}</span>
              <span class="sem__desc">${p.desc}</span>
            </li>`,
              )
              .join('')}
          </ul>
          <p class="sem__caps t-label">${capabilities.join(' · ')}</p>
          <a class="btn sem__btn" href="https://wearesemantics.com/" target="_blank" rel="noreferrer">wearesemantics.com ↗</a>
        </div>
      </section>

      <section class="rail play" id="playbook" aria-labelledby="play-heading">
        <div class="wrap">${railHead('03', 'Why not build it yourself?', 'play-heading')}
          <div class="rows-block grid">
            <p class="rows-block__intro t-h2" data-reveal>With AI, any company can build its own software. For simple tools, it should. <span class="is-dim">Anyone can buy boots and download the map. On the hard routes, people still hire a guide.</span></p>
            <p class="rows-block__body t-body" data-reveal style="--i:1">Not because the map is wrong. Because the guide has walked that ridge a hundred times, and is tied to the same rope. Easy trails you walk alone. Where a wrong number costs a contract, you want someone who knows the ground and is on the rope with you. Every season on site, that gap gets wider. When something slips at seven in the morning, we pick up the phone.</p>
            <ul class="rows">${playbook.map(row).join('')}
            </ul>
          </div>
        </div>
      </section>

      <section class="rail eng" id="engineering" aria-labelledby="eng-heading">
        <div class="wrap">${railHead('04', 'Fast, hard to break, harder to copy.', 'eng-heading')}
          <div class="stats grid">${perf.map(stat).join('')}
          </div>
          <div class="rows-block grid">
            <p class="rows-block__intro t-h2" data-reveal>Most business software stops at a password and a cookie. <span class="is-dim">Quantara doesn’t.</span></p>
            <ul class="rows">${security.map(row).join('')}
            </ul>
          </div>
          <div class="rows-block grid">
            <p class="rows-block__intro t-h2" data-reveal>${moatIntro}</p>
            <ul class="rows">${moat.map(row).join('')}
            </ul>
          </div>
        </div>
      </section>

      <section class="rail method" id="method" aria-labelledby="method-heading">
        <div class="wrap">${railHead('05', 'One founder. A fleet of agents.', 'method-heading')}
          <div class="rows-block grid">
            <p class="rows-block__intro t-h2" data-reveal>I design the system and write the critical code myself: money, sync, security. <span class="is-dim">AI agents I orchestrate build the rest, and nothing ships until it clears the gates.</span></p>
          </div>
          <div class="stats grid">${pace.map(stat).join('')}
          </div>
          <div class="rows-block grid">
            <ul class="rows">${principles.map(row).join('')}
            </ul>
          </div>
        </div>
      </section>

      <section class="rail exp" id="experience" aria-labelledby="exp-heading">
        <div class="wrap">${railHead('06', 'Track record', 'exp-heading')}
          ${experience
            .map(
              (row, i) => `
          <article class="exp__row grid" data-reveal style="--i:${i}">
            <span class="exp__period t-label">${row.period}</span>
            <div class="exp__org">
              <h3 class="exp__name">${esc(row.org)}</h3>
              <span class="exp__role t-label">${esc(row.role)}</span>
            </div>
            <ul class="exp__list t-body">
              ${row.items.map((item) => `<li>${item}</li>`).join('\n              ')}
            </ul>
          </article>`,
            )
            .join('')}
        </div>
      </section>`;
}
