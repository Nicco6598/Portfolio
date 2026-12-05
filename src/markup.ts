import { cases, caseHref, type Case } from './content.ts';
import { escapeHtml as esc, picture } from './core/media.ts';

/**
 * Build-time markup, shared by Vite (home) and scripts/build-cases.ts (case pages).
 * Plain strings, no DOM: pages are complete HTML before any script runs.
 */

export const HEAD_SCRIPT = `<script>
      try {
        var r = document.documentElement;
        r.dataset.js = '';
        var theme = localStorage.getItem('nicco:theme:v4');
        r.dataset.theme = theme === 'light' ? 'light' : 'dark';
      } catch (e) {}
    </script>`;

export const DOT_MARK = `<svg class="dot-mark" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
  <circle cx="12" cy="4" r="2.2" />
  <circle cx="19" cy="8.5" r="1.6" />
  <circle cx="19" cy="15.5" r="2.2" />
  <circle cx="12" cy="20" r="1.6" />
  <circle cx="5" cy="15.5" r="2.2" />
  <circle cx="5" cy="8.5" r="1.6" />
  <circle cx="12" cy="12" r="2.6" />
</svg>`;

const ICON = {
  rail: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3v18M17 3v18M7 8h10M7 14h10M5 21h14"/></svg>`,
  signal: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12h4l3-7 6 14 3-7h4"/></svg>`,
  layers: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`,
  code: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
  spark: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4"/></svg>`,
};

interface TopbarOptions {
  page: 'home' | 'case';
  backHref?: string;
  crumb?: string;
}

export const topbar = ({ page, backHref, crumb }: TopbarOptions) => `
    <div class="scroll-progress" aria-hidden="true"></div>
    <header class="topbar">
      <div class="topbar__inner">
        <div class="topbar__left">
          ${backHref ? `<a class="topbar__back" href="${backHref}" aria-label="Back to Work">← <span>Work</span></a>` : ''}
          <a class="topbar__brand" href="/">${DOT_MARK}<span>Marco Niccolini</span></a>
          ${crumb ? `<span class="topbar__crumb">${esc(crumb)}</span>` : ''}
        </div>
        ${
          page === 'home'
            ? `<nav class="nav-dock" aria-label="Primary">
          <a href="#work">Work</a>
          <a href="#semantics">Semantics</a>
          <a href="#experience">Experience</a>
          <a href="#contact">Contact</a>
        </nav>`
            : ''
        }
        <div class="topbar__utils">
          <span class="topbar__time">Milano <time data-clock></time></span>
          <button class="theme-toggle" type="button" data-act="theme" aria-label="Toggle theme"><span class="theme-toggle__dot" aria-hidden="true"></span><span data-label="theme"></span></button>
        </div>
      </div>
    </header>`;

export function fillHome(html: string) {
  return html
    .replace('<!--@head-->', HEAD_SCRIPT)
    .replace('<!--@topbar-->', topbar({ page: 'home' }))
    .replace('<!--@home-->', homeContent());
}

// Home -------------------------------------------------------------------------

function featuredWork(entry: Case) {
  const { project } = entry;
  return `
          <a class="work-hero" href="${caseHref(entry.slug)}" data-reveal>
            <div class="parallax-layer" data-parallax="0.11">
              ${picture({ media: entry.media, alt: project.imageAlt ?? project.name, sizes: '(max-width: 900px) 100vw, 90vw', focus: entry.focus, eager: true })}
            </div>
            <div class="work-hero__overlay">
              <div class="work-hero__text">
                <p class="work-hero__tag"><span class="accent-dot" aria-hidden="true"></span>Semantics · 4 railway sites</p>
                <h3 class="work-hero__title">${esc(project.name)}</h3>
                <p class="work-hero__sub">Operations OS for railway infrastructure.</p>
              </div>
              <span class="pill pill--light">Open case study</span>
            </div>
          </a>`;
}

function workCard(entry: Case, index: number) {
  const { project } = entry;
  return `
          <a class="work-tile" href="${caseHref(entry.slug)}" data-reveal${index === 1 ? ' data-drift="22"' : ''} style="--d:${index * 70}ms">
            <div class="work-tile__media">
              <div class="parallax-layer" data-parallax="0.10">
                ${picture({ media: entry.media, alt: project.imageAlt ?? project.name, sizes: '(max-width: 720px) 100vw, 33vw', focus: entry.focus })}
              </div>
            </div>
            <div class="work-tile__top">
              <span class="mono">${esc(project.date)}</span>
              <span class="work-tile__status">${esc(entry.status)}</span>
            </div>
            <div class="work-tile__bottom">
              <div class="work-tile__text">
                <h3>${esc(project.name)}</h3>
                <p class="work-tile__tagline">${esc(project.tagline)}</p>
              </div>
              <span class="work-tile__arrow" aria-hidden="true">↗</span>
            </div>
          </a>`;
}

export function homeContent() {
  const [quantara, ...others] = cases;
  const mail = btoa([...'nicco6598@gmail.com'].reverse().join(''));

  return `
      <section class="gallery-wrap hero-posters">
        <div class="poster poster--white">
          <div class="poster__top">
            <h1 class="poster__headline">Complex work.<br />Clear systems.</h1>
            <p class="poster__copy">Designer, engineer, and CEO of Semantics. Turning messy, critical operations into software people rely on.</p>
          </div>

          <dl class="hero-specs">
            <div><dt>Role</dt><dd>CEO &amp; Founder, Semantics</dd></div>
            <div><dt>Flagship</dt><dd>Quantara · 4 active railway sites</dd></div>
            <div><dt>Base</dt><dd>Milano, Italy</dd></div>
          </dl>

          <div class="poster__actions">
            <a class="pill pill--solid" href="#work">Selected work</a>
            <a class="pill pill--outline" href="https://wearesemantics.com/" target="_blank" rel="noreferrer">wearesemantics.com ↗</a>
          </div>
        </div>

        <figure class="poster poster--vermilion">
          <div class="parallax-layer" data-parallax="0.11">
            <img src="/media/portrait-1024.jpg" alt="Marco Niccolini" width="1024" height="1536" decoding="async" fetchpriority="high" style="object-position:50% 24%" />
          </div>
          <figcaption class="poster__sig">
            ${DOT_MARK}
            <span>Marco Niccolini</span>
          </figcaption>
        </figure>
      </section>

      <section class="gallery-wrap work-section" id="work" aria-labelledby="work-heading">
        <h2 class="section-heading" id="work-heading" data-reveal>Selected work</h2>
        ${featuredWork(quantara)}
        <div class="work-tiles">
          ${others.map((entry, i) => workCard(entry, i)).join('\n          ')}
        </div>
      </section>

      <section class="gallery-wrap semantics-posters" id="semantics" aria-labelledby="semantics-heading">
        <div class="poster poster--luminous" data-reveal style="--d:0ms">
          <h2 class="poster__display" id="semantics-heading">Software for<br />work that<br />cannot stop.</h2>
          <div class="poster__bottom">
            <div class="poster__bl">
              <p class="poster__sub">Semantics · Milano.<br />Strategy, design, and engineering.</p>
              <a class="pill pill--outline" href="https://wearesemantics.com/" target="_blank" rel="noreferrer">wearesemantics.com</a>
            </div>
            <div class="poster__mark-br">${DOT_MARK}</div>
          </div>
        </div>

        <div class="poster poster--obsidian" data-reveal data-drift="18" style="--d:90ms">
          <div class="obsidian-head">
            <span>Semantics Studio</span>
            <span class="mono">Products &amp; Practice</span>
          </div>

          <ul class="cap-list">
            <li>
              <a class="cap-item cap-item--accent" href="${caseHref('quantara')}">
                <span class="cap-icon">${ICON.rail}</span>
                <span class="cap-text"><strong>Quantara</strong><small>Operations OS for railway contractors</small></span>
                <span class="cap-meta mono">4 railway sites ↗</span>
              </a>
            </li>
            <li>
              <div class="cap-item">
                <span class="cap-icon">${ICON.signal}</span>
                <span class="cap-text"><strong>Kora</strong><small>Offline-first field operations without signal</small></span>
                <span class="cap-meta mono">Exploration</span>
              </div>
            </li>
            <li>
              <div class="cap-item">
                <span class="cap-icon">${ICON.layers}</span>
                <span class="cap-text"><strong>Product Strategy</strong><small>From field discovery to production release</small></span>
                <span class="cap-meta mono">Discovery → Ship</span>
              </div>
            </li>
            <li>
              <div class="cap-item">
                <span class="cap-icon">${ICON.code}</span>
                <span class="cap-text"><strong>Custom Software</strong><small>Web applications, dashboards &amp; APIs</small></span>
                <span class="cap-meta mono">Full-stack</span>
              </div>
            </li>
            <li>
              <div class="cap-item">
                <span class="cap-icon">${ICON.spark}</span>
                <span class="cap-text"><strong>Pragmatic AI</strong><small>Targeted automation with measurable ROI</small></span>
                <span class="cap-meta mono">Workflows</span>
              </div>
            </li>
          </ul>

          <div class="obsidian-foot">
            <p>Commission software and proprietary SaaS under one roof.</p>
            <a class="pill pill--outline-light" href="${caseHref('quantara')}">Explore Quantara ↗</a>
          </div>
        </div>
      </section>

      <section class="gallery-wrap exp-section" id="experience" aria-labelledby="experience-heading">
        <div class="track-poster" data-reveal>
          <h2 class="section-heading" id="experience-heading">Track record</h2>

          <div class="track-list">
            <article class="track-band" data-reveal style="--d:0ms">
              <span class="track-band__period mono">2026 — Now</span>
              <div class="track-band__org">
                <h3>Semantics</h3>
                <p class="track-band__role">CEO &amp; Founder</p>
                <a class="track-band__link" href="https://wearesemantics.com/" target="_blank" rel="noreferrer">wearesemantics.com ↗</a>
              </div>
              <div class="track-band__body">
                <p class="track-band__lead">Mission-critical operational software.</p>
                <ul class="track-band__items">
                  <li>Quantara live across 4 active railway sites</li>
                  <li>Kora offline-first field operations in exploration</li>
                  <li>Strategy, UI/UX, and full-stack engineering under one roof</li>
                </ul>
              </div>
            </article>

            <article class="track-band" data-reveal style="--d:70ms">
              <span class="track-band__period mono">2024 — 2026</span>
              <div class="track-band__org">
                <h3>Independent</h3>
                <p class="track-band__role">Principal Product Engineer</p>
              </div>
              <div class="track-band__body">
                <p class="track-band__lead">Zero-to-one products shipped end to end.</p>
                <ul class="track-band__items">
                  <li><a href="${caseHref('halion')}">Halion</a> — zero-custody institutional Web3 treasury</li>
                  <li><a href="${caseHref('scandellari')}">Scandellari</a> — digital flagship for 50 years of railway engineering</li>
                  <li><a href="${caseHref('bombyx')}">Bombyx</a> — peak-hour hospitality software</li>
                </ul>
              </div>
            </article>

            <article class="track-band" data-reveal style="--d:140ms">
              <span class="track-band__period mono">Until 2024</span>
              <div class="track-band__org">
                <h3>Capgemini Engineering</h3>
                <p class="track-band__role">Software Engineer</p>
              </div>
              <div class="track-band__body">
                <p class="track-band__lead">Enterprise blockchain and high-performance web.</p>
                <ul class="track-band__items">
                  <li>Blockchain ticketing turning redeemed tickets into permanent digital artworks</li>
                  <li>Full-stack Web3 and low-latency web architectures at enterprise scale</li>
                  <li>Production delivery for regulated, high-traffic environments</li>
                </ul>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section class="gallery-wrap contact-section" id="contact" aria-labelledby="contact-heading">
        <footer class="footer-poster" data-reveal>
          <div class="footer-poster__top">
            <div class="footer-poster__lead">
              <h2 class="footer-poster__title" id="contact-heading">Let’s build something that lasts.</h2>
              <div class="contact__actions">
                <button class="pill pill--light" type="button" data-mail-open data-m="${mail}">Send an email ↗</button>
              </div>
              <p class="contact__note" data-mail-note aria-live="polite" hidden></p>
            </div>

            <dl class="kv kv--dark">
              <div><dt>Replies</dt><dd>Within 72 hours</dd></div>
              <div><dt>Based in</dt><dd>Milano · <time data-clock></time></dd></div>
              <div>
                <dt>Links</dt>
                <dd class="contact__links">
                  <a href="https://github.com/Nicco6598" target="_blank" rel="noreferrer">GitHub ↗</a>
                  <a href="https://www.linkedin.com/in/marconiccolini-/" target="_blank" rel="noreferrer">LinkedIn ↗</a>
                  <a href="https://wearesemantics.com/" target="_blank" rel="noreferrer">Semantics ↗</a>
                </dd>
              </div>
            </dl>
          </div>

          <div class="footer-poster__bar">
            <span class="footer-poster__brand">${DOT_MARK}<span>Marco Niccolini</span></span>
            <span class="footer-poster__mantra">Complex work. Clear systems.</span>
            <span class="mono">© <span data-year></span> · Milano</span>
          </div>
        </footer>
      </section>`;
}
