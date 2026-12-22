/**
 * Writes one static page per case into work/<slug>/index.html (generated, not committed).
 * Runs before dev and build: pnpm cases. Node strips the types, no build step needed.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_URL, cases, type Case } from '../src/content.ts';
import { escapeHtml, picture } from '../src/core/media.ts';
import { splitWords } from '../src/core/split.ts';
import { HEAD_SCRIPT, ICONS, SHAPE_OF, facts, line, moat, moatIntro, perf, security, siteFooter, stat, topbar } from '../src/markup.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function seo(entry: Case) {
  const { project } = entry;
  const url = `${SITE_URL}/work/${entry.slug}/`;
  const title = `${project.name} — Marco Niccolini`;
  const full = `${project.name}: ${project.tagline}. ${project.impact}`;
  const description = full.length > 200 ? `${full.slice(0, full.lastIndexOf(' ', 196))}…` : full;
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
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Marco Niccolini', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Work', item: `${SITE_URL}/#work` },
          { '@type': 'ListItem', position: 3, name: project.name, item: url },
        ],
      },
      {
        '@type': 'Person',
        '@id': `${SITE_URL}/#person`,
        name: 'Marco Niccolini',
        url: `${SITE_URL}/`,
        jobTitle: 'CEO & Founder, Semantics',
        sameAs: ['https://github.com/Nicco6598', 'https://www.linkedin.com/in/marconiccolini-/', 'https://wearesemantics.com/'],
      },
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

function page(entry: Case, next: Case) {
  const { project, slug } = entry;
  const [first, ...others] = project.description.split(/(?<=[.!?])\s+/);
  const outcomes = project.outcomes ?? [project.impact];
  const list = (items: string[]) =>
    `<ul class="case-list">${items.map((item, i) => `<li data-reveal style="--i:${i}">${escapeHtml(item)}</li>`).join('')}</ul>`;
  const section = (title: string, body: string) => `
        <section class="ed">
          <h2 class="t-m">${title}</h2>
          <div class="ed__body">${body}</div>
        </section>`;
  const actions = [
    project.liveUrl && `<a class="btn btn--signal squircle" href="${project.liveUrl}" target="_blank" rel="noreferrer">Visit ${escapeHtml(project.name)}</a>`,
    project.githubUrl && `<a class="btn btn--line squircle squircle--line" href="${project.githubUrl}" target="_blank" rel="noreferrer">Read the source</a>`,
  ].filter(Boolean);
  const isQuantara = slug === 'quantara';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    ${seo(entry)}
    <meta name="theme-color" content="#0b0c0e" />
    ${HEAD_SCRIPT}
    ${ICONS}
    <link rel="stylesheet" href="/src/style.css" />
    <script type="speculationrules">{"prerender":[{"where":{"or":[{"href_matches":"/work/*"},{"href_matches":"/"}]},"eagerness":"moderate"}]}</script>
  </head>
  <body>
    ${topbar({ page: 'case', backHref: `/#w-${slug}` })}
    <main class="case" id="top" data-slug="${slug}">
      <header class="case-hero tone-night">
        ${line(SHAPE_OF[slug], 'case-hero__line')}
        <div class="wrap over case-hero__in">
          <h1 class="case-title${project.name.length > 9 ? ' case-title--long' : ''}" aria-label="${escapeHtml(project.name)}" data-split data-reveal data-intro>${splitWords(project.name)}</h1>
          <p class="case-tagline t-m" data-reveal data-intro style="--i:2">${escapeHtml(project.tagline)}</p>
          <ul class="case-meta" data-reveal data-intro style="--i:3">
            <li>${escapeHtml(entry.status)}</li><li>${escapeHtml(project.role)}, ${escapeHtml(project.date)}</li><li>${escapeHtml(project.tags.join(', '))}</li>
          </ul>
        </div>
      </header>

      <figure class="case-cover tone-night" data-media style="view-transition-name: media-${slug}; view-transition-class: media">
        ${picture({ media: entry.media, alt: project.imageAlt ?? project.name, sizes: '100vw', focus: entry.focus, eager: true }).replace('<img ', '<img data-parallax ')}
      </figure>

      <div class="tone-day"><div class="case-body wrap over" data-quiet>
        <p class="case-lead t-l" data-reveal>${escapeHtml(project.impact)}</p>${section(
          'Context',
          `<p class="t-m" data-reveal>${escapeHtml(first)}</p>${others.length ? `<p class="t-body" data-reveal>${escapeHtml(others.join(' '))}</p>` : ''}`,
        )}${project.features ? section('How it works', list(project.features)) : ''}${
          isQuantara
            ? section('Measured', `<div class="stats">${perf.map(stat).join('')}</div>`) +
              section('Security', `<p class="t-m" data-reveal>Most business software stops at a password and a cookie. <span class="is-dim">Quantara doesn’t.</span></p>${facts(security)}`) +
              section('Hard to copy', `<p class="t-m" data-reveal>${moatIntro}</p>${facts(moat)}`)
            : ''
        }${section('Outcome', list(outcomes) + (actions.length ? `<p class="case-actions" data-reveal>${actions.join('')}</p>` : ''))}
      </div></div>

      <a class="case-next tone-night" href="/work/${next.slug}/" data-next>
        <figure class="case-next__media" data-media style="view-transition-name: media-${next.slug}; view-transition-class: media">
          ${picture({ media: next.media, alt: '', sizes: '100vw', focus: next.focus })}
        </figure>
        <span class="case-next__in wrap over">
          <span class="t-m">Next case</span>
          <span class="case-title case-next__title${next.project.name.length > 9 ? ' case-title--long' : ''}">${escapeHtml(next.project.name)}</span>
        </span>
      </a>
    </main>
    ${siteFooter()}
    <script type="module" src="/src/case.ts"></script>
  </body>
</html>
`;
}

cases.forEach((entry, i) => {
  const next = cases[(i + 1) % cases.length];
  const dir = join(root, 'work', entry.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), page(entry, next));
  console.log(`work/${entry.slug}/index.html`);
});
