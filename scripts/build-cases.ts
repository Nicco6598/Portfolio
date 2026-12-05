/**
 * Writes one static page per case into work/<slug>/index.html (generated, not committed).
 * Runs before dev and build: pnpm cases. Node strips the types, no build step needed.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_URL, cases, type Case } from '../src/content.ts';
import { escapeHtml, picture } from '../src/core/media.ts';
import { DOT_MARK, HEAD_SCRIPT, topbar } from '../src/markup.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function seo(entry: Case) {
  const { project } = entry;
  const url = `${SITE_URL}/work/${entry.slug}/`;
  const title = `${project.name} — Marco Niccolini`;
  const description = `${project.name}: ${project.tagline}. ${project.impact}`;
  const image = `${SITE_URL}/media/${entry.media}-1448.jpg`;
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CreativeWork',
        '@id': `${url}#work`,
        url,
        name: project.name,
        headline: project.tagline,
        description: project.description,
        image,
        dateCreated: project.date,
        keywords: project.tags.join(', '),
        creator: { '@id': `${SITE_URL}/#person` },
        ...(project.liveUrl ? { sameAs: project.liveUrl } : {}),
      },
      { '@type': 'Person', '@id': `${SITE_URL}/#person`, name: 'Marco Niccolini', url: `${SITE_URL}/` },
    ],
  };
  const meta = (attribute: string, keyName: string, value: string) =>
    `<meta ${attribute}="${keyName}" content="${escapeHtml(value)}" />`;
  return `<title>${escapeHtml(title)}</title>
    ${meta('name', 'description', description)}
    <link rel="canonical" href="${url}" />
    ${meta('property', 'og:type', 'article')}
    ${meta('property', 'og:site_name', 'Marco Niccolini')}
    ${meta('property', 'og:url', url)}
    ${meta('property', 'og:title', title)}
    ${meta('property', 'og:description', description)}
    ${meta('property', 'og:image', image)}
    ${meta('property', 'og:image:width', '1448')}
    ${meta('property', 'og:image:height', '1086')}
    ${meta('property', 'og:image:alt', project.imageAlt ?? project.name)}
    ${meta('name', 'twitter:card', 'summary_large_image')}
    ${meta('name', 'twitter:title', title)}
    ${meta('name', 'twitter:description', description)}
    ${meta('name', 'twitter:image', image)}
    <script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>`;
}

function page(entry: Case, previous: Case, next: Case) {
  const { project } = entry;
  const isSemantics = project.tags.includes('Semantics');
  const links = [
    project.liveUrl && `<a class="pill pill--light" href="${project.liveUrl}" target="_blank" rel="noreferrer">Visit ${escapeHtml(project.name)} ↗</a>`,
    project.githubUrl && `<a class="pill pill--outline-light" href="${project.githubUrl}" target="_blank" rel="noreferrer">Source ↗</a>`,
  ].filter(Boolean);
  const darkLinks = [
    project.liveUrl && `<a class="pill pill--light" href="${project.liveUrl}" target="_blank" rel="noreferrer">Visit ${escapeHtml(project.name)} ↗</a>`,
    project.githubUrl && `<a class="pill pill--outline-light" href="${project.githubUrl}" target="_blank" rel="noreferrer">Source ↗</a>`,
  ].filter(Boolean);
  const stack = project.tags.filter((tag) => tag !== 'Semantics').join(' · ');
  const row = (label: string, value: string) => `<div><dt>${label}</dt><dd>${escapeHtml(value)}</dd></div>`;

  const ceoBlock = isSemantics
    ? `<div class="case-founder">
            <p>I founded Semantics and lead it as CEO — ${escapeHtml(project.name)} was shaped on site with railway engineers and built end to end.</p>
            <a class="pill pill--outline-light" href="https://wearesemantics.com/" target="_blank" rel="noreferrer">wearesemantics.com ↗</a>
          </div>`
    : '';

  const features = (project.features ?? [])
    .map(
      (feature, i) => `
          <div class="arch-tile" data-reveal style="--d:${i * 60}ms">
            <span class="arch-tile__num mono">${String(i + 1).padStart(2, '0')}</span>
            <p class="arch-tile__text">${escapeHtml(feature)}</p>
          </div>`,
    )
    .join('');

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    ${seo(entry)}
    <meta name="theme-color" content="#050507" />
    ${HEAD_SCRIPT}
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="stylesheet" href="/src/style.css" />
  </head>
  <body>
    ${topbar({ page: 'case', backHref: '/#work', crumb: project.name })}
    <main class="gallery-wrap case-exp" id="top">
      <section class="case-stage">
        <div class="case-stage__media">
          <div class="parallax-layer" data-parallax="0.11">
            ${picture({ media: entry.media, alt: project.imageAlt ?? project.name, sizes: '100vw', focus: entry.focus, eager: true })}
          </div>
        </div>
        <div class="case-stage__top">
          <span class="case-stage__badge"><span class="accent-dot" aria-hidden="true"></span>${escapeHtml(entry.status)}</span>
          <span class="case-stage__year mono">${escapeHtml(project.date)}</span>
        </div>
        <div class="case-stage__bottom">
          <div>
            <h1 class="case-stage__title">${escapeHtml(project.name)}</h1>
            <p class="case-stage__tagline">${escapeHtml(project.tagline)}</p>
          </div>
          ${links.length ? `<div class="case-stage__actions">${links.join('')}</div>` : ''}
        </div>
      </section>

      <section class="case-posters">
        <div class="case-poster case-poster--brief" data-reveal style="--d:0ms">
          <p class="case-poster__lead">${escapeHtml(project.impact)}</p>
          <p class="case-poster__prose">${escapeHtml(project.description)}</p>
        </div>

        <div class="case-poster ${isSemantics ? 'case-poster--vermilion' : 'case-poster--obsidian'}" data-reveal style="--d:90ms">
          <dl class="case-specs">
            ${row('Year', project.date)}
            ${row('Role', project.role)}
            ${row('Stack', stack)}
            ${row('Status', entry.status)}
          </dl>
          ${ceoBlock}
        </div>
      </section>

      <section class="case-arch" data-reveal>
        <h2 class="section-heading">System architecture</h2>
        <div class="arch-grid">
          ${features}
        </div>
      </section>

      <section class="case-outcomes" data-reveal>
        <h2 class="case-outcomes__heading">Outcome</h2>
        <ul class="outcomes-list">
          ${(project.outcomes ?? [project.impact]).map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
        </ul>
        ${darkLinks.length ? `<div class="case-outcomes__actions">${darkLinks.join('')}</div>` : ''}
      </section>

      <nav class="case-portals" aria-label="Cases" data-reveal>
        <a class="portal" href="/work/${previous.slug}/" data-prev>
          <div class="portal__media">
            <div class="parallax-layer" data-parallax="0.10">
              ${picture({ media: previous.media, alt: previous.project.imageAlt ?? previous.project.name, sizes: '(max-width: 720px) 100vw, 50vw', focus: previous.focus })}
            </div>
          </div>
          <div class="portal__overlay">
            <span class="portal__dir">← Previous</span>
            <strong class="portal__name">${escapeHtml(previous.project.name)}</strong>
          </div>
        </a>
        <a class="portal" href="/work/${next.slug}/" data-next>
          <div class="portal__media">
            <div class="parallax-layer" data-parallax="0.10">
              ${picture({ media: next.media, alt: next.project.imageAlt ?? next.project.name, sizes: '(max-width: 720px) 100vw, 50vw', focus: next.focus })}
            </div>
          </div>
          <div class="portal__overlay">
            <span class="portal__dir">Next →</span>
            <strong class="portal__name">${escapeHtml(next.project.name)}</strong>
          </div>
        </a>
      </nav>

      <footer class="footer-poster footer-poster--compact" data-reveal>
        <div class="footer-poster__bar">
          <span class="footer-poster__brand">${DOT_MARK}<span>Marco Niccolini</span></span>
          <span class="footer-poster__mantra">Complex work. Clear systems.</span>
          <span class="mono">© <span data-year></span> · Milano</span>
        </div>
      </footer>
    </main>
    <script type="module" src="/src/case.ts"></script>
  </body>
</html>
`;
}

cases.forEach((entry, i) => {
  const next = cases[(i + 1) % cases.length];
  const previous = cases[(i - 1 + cases.length) % cases.length];
  const dir = join(root, 'work', entry.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), page(entry, previous, next));
  console.log(`work/${entry.slug}/index.html`);
});
