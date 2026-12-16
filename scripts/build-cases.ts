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
import { HEAD_SCRIPT, moat, moatIntro, perf, row, security, siteFooter, stat, topbar } from '../src/markup.ts';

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

function page(entry: Case, previous: Case, next: Case, index: number) {
  const { project } = entry;
  const slug = entry.slug;
  const isSemantics = project.tags.includes('Semantics');
  const stackTags = project.tags.filter((tag) => tag !== 'Semantics');
  const num = (n: number) => String(n).padStart(2, '0');
  const hasDot = entry.status === 'In service' || entry.status === 'Live';
  const outcomes = project.outcomes ?? [project.impact];
  const [firstSentence, ...restSentences] = project.description.split(/(?<=[.!?])\s+/);
  const rest = restSentences.join(' ');

  const features = (project.features ?? [])
    .map(
      (feature, i) => `
            <li class="case-row" data-reveal style="--i:${Math.min(i, 8)}">
              <span class="case-row__idx t-label">${num(i + 1)}</span>
              <p class="case-row__text">${escapeHtml(feature)}</p>
            </li>`,
    )
    .join('');

  const outcomeItems = outcomes
    .map(
      (item, i) => `
            <li class="case-row" data-reveal style="--i:${Math.min(i, 8)}">
              <span class="case-row__idx t-label">${num(i + 1)}</span>
              <p class="case-row__text">${escapeHtml(item)}</p>
            </li>`,
    )
    .join('');

  const founder = isSemantics
    ? `
            <p class="case-founder t-body" data-reveal style="--i:2">I founded Semantics and lead it as CEO. ${escapeHtml(project.name)} was shaped on site with railway engineers and built end to end. <a class="link-u t-label" href="https://wearesemantics.com/" target="_blank" rel="noreferrer">wearesemantics.com ↗</a></p>`
    : '';

  const actions = [
    project.liveUrl && `<a class="btn btn--primary" href="${project.liveUrl}" target="_blank" rel="noreferrer">Visit ${escapeHtml(project.name)} ↗</a>`,
    project.githubUrl && `<a class="btn btn--line" href="${project.githubUrl}" target="_blank" rel="noreferrer">Source ↗</a>`,
  ].filter(Boolean);

  const credit = (...pairs: [string, string][]) =>
    `<div class="case-credit">${pairs.map(([label, value]) => `<dt class="t-label">${label}</dt><dd class="t-body">${escapeHtml(value)}</dd>`).join('')}</div>`;
  // Section numbers follow what is actually on the page: Context, [System], Outcome, Credits, Next, Contact.
  let sec = 0;
  const nextNum = () => num(++sec);

  const edHead = (n: string, title: string) =>
    `<p class="rail__idx ed__idx" aria-hidden="true" data-n="${n}"></p><h2 class="ed__title t-h1">${title}</h2>`;

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    ${seo(entry)}
    <meta name="theme-color" content="#000" />
    ${HEAD_SCRIPT}
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="stylesheet" href="/src/style.css" />
    <script type="speculationrules">{"prerender":[{"where":{"or":[{"href_matches":"/work/*"},{"href_matches":"/"}]},"eagerness":"moderate"}]}</script>
  </head>
  <body>
    ${topbar({ page: 'case', backHref: `/#w-${slug}` })}
    <main class="case" id="top" data-slug="${slug}">
      <header class="case-hero wrap">
        <div class="case-meta grid t-label" data-reveal data-intro>
          <span>Case ${num(index + 1)} / ${num(cases.length)}</span>
          <span>${escapeHtml(project.date)}</span>
          <span class="case-meta__status">${hasDot ? '<i class="case-dot" aria-hidden="true"></i>' : ''}${escapeHtml(entry.status)}</span>
          <span>${escapeHtml(project.role)}</span>
        </div>
        <h1 class="case-title t-display" data-split data-reveal data-intro aria-label="${escapeHtml(project.name)}">${splitWords(project.name)}</h1>
        <div class="case-hero__row grid">
          <p class="case-tagline t-h2" data-reveal data-intro style="--i:2">${escapeHtml(project.tagline)}</p>
          <ul class="case-pills" data-reveal data-intro style="--i:3">
            ${stackTags.map((tag) => `<li class="pill">${escapeHtml(tag)}</li>`).join('\n            ')}          </ul>
        </div>
      </header>

      <figure class="case-cover" data-media style="view-transition-name: media-${slug}; view-transition-class: media">
        ${picture({ media: entry.media, alt: project.imageAlt ?? project.name, sizes: '100vw', focus: entry.focus, eager: true }).replace('<img ', '<img data-parallax ')}
      </figure>

      <section class="case-lead wrap grid">
        <p class="case-lead__text t-h2" data-reveal>${escapeHtml(project.impact)}</p>
      </section>

      <div class="case-body wrap">
        <section class="ed">
          ${edHead(nextNum(), 'Context')}
          <div class="ed__body case-context-body">
            <p class="case-context__lead t-h2" data-reveal>${escapeHtml(firstSentence)}</p>
            <div class="case-context__copy">
              ${rest ? `<p class="t-body case-context" data-reveal>${escapeHtml(rest)}</p>` : ''}${founder}
            </div>
          </div>
        </section>

        ${features ? `<section class="ed">
          ${edHead(nextNum(), 'System')}
          <div class="ed__body">
            <ol class="case-features">${features}
            </ol>
          </div>
        </section>` : ''}

        ${slug === 'quantara' ? `<section class="ed">
          ${edHead(nextNum(), 'Measured')}
          <div class="stats grid case-stats">${perf.map(stat).join('')}
          </div>
        </section>

        <section class="ed">
          ${edHead(nextNum(), 'Security')}
          <div class="ed__body">
            <p class="case-context__lead t-h2" data-reveal>Most business software stops at a password and a cookie. <span class="is-dim">Quantara doesn’t.</span></p>
            <ul class="rows case-rows">${security.map(row).join('')}
            </ul>
          </div>
        </section>

        <section class="ed">
          ${edHead(nextNum(), 'Hard to copy')}
          <div class="ed__body">
            <p class="case-context__lead t-h2" data-reveal>${moatIntro}</p>
            <ul class="rows case-rows">${moat.map(row).join('')}
            </ul>
          </div>
        </section>` : ''}

        <section class="ed">
          ${edHead(nextNum(), 'Outcome')}
          <div class="ed__body">
            <ul class="case-outcomes">${outcomeItems}
            </ul>
          </div>
        </section>

        <section class="ed">
          ${edHead(nextNum(), 'Credits')}
          <div class="ed__body">
            <dl class="case-credits" data-reveal>
              ${credit(['Role', project.role])}
              ${credit(['Year', project.date])}
              ${credit(['Stack', stackTags.join(', ')])}
            </dl>
            ${actions.length ? `<div class="case-actions" data-reveal style="--i:1">${actions.join('')}</div>` : ''}
          </div>
        </section>
      </div>

      <nav class="case-nav" aria-label="More cases">
        <div class="case-nav__bar">
          <div class="wrap case-nav__row grid t-label">
            <a class="link-u" href="/work/${previous.slug}/" data-prev>← Previous: ${escapeHtml(previous.project.name)}</a>
            <a class="link-u" href="/#work">All work</a>
            <a class="link-u" href="/work/${next.slug}/">Next: ${escapeHtml(next.project.name)} →</a>
          </div>
        </div>
        <section class="case-next-sec">
          <a class="case-next wrap" href="/work/${next.slug}/" data-next>
            <span class="case-next__head rail__head grid">
              <span class="rail__idx case-next__label" aria-hidden="true" data-n="${nextNum()}"></span>
              <span class="rail__title case-next__title t-h1"><span class="sr-only">Next case: </span>${escapeHtml(next.project.name)}</span>
            </span>
            <figure class="case-next__media" data-media style="view-transition-name: media-${next.slug}; view-transition-class: media">
              ${picture({ media: next.media, alt: '', sizes: '100vw', focus: next.focus })}
            </figure>
          </a>
        </section>
      </nav>
    </main>
    ${siteFooter(nextNum())}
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
  writeFileSync(join(dir, 'index.html'), page(entry, previous, next, i));
  console.log(`work/${entry.slug}/index.html`);
});
