/**
 * Fixture pages for the browser suite: each block as the module's PHP renders
 * it — the async-surface markup (persistent status node, aria-hidden spinner)
 * around the container its controller hydrates — on a bare page WITHOUT
 * DRE-theme, so every colour comes from the module's own fallbacks, light or
 * dark. The data endpoints are stubbed per test with page.route() (see
 * lifecycle.spec.mjs); this file only builds HTML.
 *
 * Each page loads exactly what its asset plan in config/asset-plans.json loads
 * (the `after` chain first, files de-duplicated as Laminas does, the published
 * library URLs merged first-wins as core/base.js merges them), so a plan that
 * lists a script out of order fails here, not on the live site.
 */
import { readFileSync } from 'node:fs';
import { assetPlans, planScripts } from '../../scripts/lib/frontend-sources.mjs';
import { parsePo } from '../../scripts/lib/po.mjs';

const MANIFEST = assetPlans();

/** A plan and the plans it runs after, in emission order (DashboardAssets::emit). */
function planChain(name, seen = new Set()) {
  if (seen.has(name)) return [];
  seen.add(name);
  const plan = MANIFEST.plans[name];
  if (!plan) throw new Error(`Unknown asset plan: ${name}`);
  return [...(plan.after ? planChain(plan.after, seen) : []), name];
}

/** What the head carries for a plan: scripts, library URLs and stylesheets, in link order. */
function assetsFor(planName) {
  const chain = planChain(planName);
  const scripts = [...new Set(chain.flatMap((name) => planScripts(MANIFEST, name)))];
  const libs = {};
  for (const name of chain) {
    for (const key of MANIFEST.plans[name].publish || []) {
      if (key in libs) continue;
      const value = MANIFEST.libs[key];
      libs[key] = Array.isArray(value) ? value.map((path) => `/asset/${path}`) : `/asset/${value}`;
    }
  }
  const styles = [...new Set(chain.flatMap((name) => [
    ...(MANIFEST.plans[name].stylesheet ? [MANIFEST.tokenFallback, MANIFEST.stylesheet] : []),
    ...(MANIFEST.plans[name].styles || []),
  ]))];
  return { scripts, libs, styles };
}

/**
 * JSON that cannot close its <script> element: `<`, `>` and `&` as \u escapes,
 * as DashboardAssets' JSON_HEX_TAG / JSON_HEX_AMP flags write them.
 */
const inertJson = (value) => JSON.stringify(value).replace(/[<>&]/g,
  (c) => String.fromCharCode(92) + 'u' + c.charCodeAt(0).toString(16).padStart(4, '0'));

/**
 * async-surface.phtml as PHP renders it for the test site (base path '', site
 * 'test'): written by tests/AsyncSurfaceTest.php, which fails when it is stale.
 */
const SURFACE = JSON.parse(readFileSync(new URL('./async-surface.json', import.meta.url), 'utf8'));

/** The partial's status node + container + spinner, with the block's own data-* attributes. */
function surface(className, data = {}, { statusInside = false } = {}) {
  const attrs = Object.entries(data).map(([name, value]) => ` data-${name}="${value}"`).join('');
  return SURFACE[statusInside ? 'statusInside' : 'default'].replace('class="{{class}}"', `class="${className}"${attrs}`);
}

/** partials/dashboard-async.phtml for one artifact. */
function dashboardBlock(itemId, extra = {}) {
  // A site-page dashboard (one with an embed slug) reserves a screenful while loading.
  const className = 'dashboard-async-container' + (extra['embed-slug'] ? ' dashboard-async-container--page' : '');
  return `<div class="resource-vis-block dashboard-block">${surface(className, {
    'item-id': itemId,
    ...extra,
    'ready-status': 'Visualisations ready.',
    'empty-status': 'No visualisations are available.',
    'error-status': 'The visualisation could not be loaded.',
  }, { statusInside: true })}</div>`;
}

/**
 * photo-browse.phtml for an issue-grouped collection with a full-text map
 * (FeaturedCollections\ContentMap), opened on its "By content" view: the
 * gallery payload and the map payload the template inlines.
 */
function contentMapBlock() {
  const photos = Array.from({ length: 30 }, (_, i) => ({
    id: i + 1, title: `Article ${i + 1} on ${['xylophones', 'church music', 'hip hop'][i % 3]}`,
    url: `/s/test/item/${i + 1}`, thumb: '', full: '', year: 1955 + i * 2, date: null, place: null,
    lat: null, lon: null, volume: 1 + Math.floor(i / 6), issue: 1 + (i % 4), pages: null,
  }));
  const content = {
    items: photos.map((photo, i) => [photo.id, (i % 3) + Math.cos(i) * 0.3, Math.floor(i / 3) % 4 + Math.sin(i) * 0.3, i % 7 === 0 ? 0 : (i % 3) + 1]),
    neighbours: Object.fromEntries(photos.map((photo, i) => [String(photo.id),
      [1, 2, 3, 4, 5].map((step) => ((i + step * 3) % 30) + 1)])),
    groups: 3,
    excluded: { sharedText: 4, furniture: 6, short: 2 },
    model: 'google/embeddinggemma-2',
    labels: { 1: 'Xylophone music', 2: 'Church music' },
    labelledBy: 'An AI model',
    places: Object.fromEntries(photos.map((photo, i) => [String(photo.id), [[['Ghana', 'Uganda', 'Brazil'][i % 3], 3 + (i % 4)]]])),
    placesMinMentions: 3,
  };
  const views = ['masonry', 'timeline', 'similarity', 'words', 'places'];
  const labels = { masonry: 'Grid', timeline: 'Timeline', similarity: 'By content', words: 'Words', places: 'Places' };
  const buttons = views.map((view) => `<button type="button" role="tab" class="photo-view-btn${view === 'similarity' ? ' is-active' : ''}" data-view="${view}" aria-selected="${view === 'similarity'}">${labels[view]}</button>`).join('');
  return `<div class="resource-vis-block photo-browse-block"><div class="photo-browse-container" data-default-view="similarity" data-grouping="issue" data-content-words="/asset/data/fulltext/international-library-of-african-music-ilam-words.json">`
    + `<div class="photo-browse-toolbar"><div class="photo-view-toggle" role="tablist" aria-label="View as">${buttons}</div>`
    + `<span class="photo-browse-count">8 issues · 30 articles</span></div>`
    + surface('photo-browse-stage')
    + `<script type="application/json" class="photo-data">${inertJson(photos)}</script>`
    + `<script type="application/json" class="photo-content-map">${inertJson(content)}</script></div></div>`;
}

/**
 * photo-browse.phtml for a plain gallery: photos of different shapes, three of
 * them at one place, one whose original no browser can show.
 */
function photoGalleryBlock() {
  const image = (width, height) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="gray"/></svg>`)}`;
  const photos = Array.from({ length: 12 }, (_, i) => ({
    id: i + 1, title: `Photo ${i + 1}`, url: `/s/test/item/${i + 1}`,
    thumb: image(300, [200, 420, 300][i % 3]), full: i === 4 ? '/asset/no-such-original.tif' : image(1500, 1000),
    year: 1970 + i, date: null, place: i < 3 ? 'Salvador' : 'Elsewhere',
    lat: i < 3 ? -12.97 : 10 + i, lon: i < 3 ? -38.5 : i * 3,
  }));
  const tab = (view, label, on) => `<button type="button" role="tab" class="photo-view-btn${on ? ' is-active' : ''}" data-view="${view}" aria-selected="${on}">${label}</button>`;
  return `<div class="resource-vis-block photo-browse-block"><h2 class="photo-browse-heading">Photos</h2><div class="photo-browse-container" data-default-view="masonry" data-grouping="photo">`
    + `<div class="photo-browse-toolbar"><div class="photo-view-toggle" role="tablist" aria-label="View as">${tab('masonry', 'Grid', true)}${tab('map', 'Map', false)}</div>`
    + `<span class="photo-browse-count">12 images</span></div>${surface('photo-browse-stage')}`
    + `<script type="application/json" class="photo-data">${inertJson(photos)}</script></div></div>`;
}

/**
 * The whole Africa Re:Membered block as its own render() writes it, its data
 * inline: written by tests/AfricaRememberedTest.php, which fails when it is stale.
 */
const REMEMBERED = readFileSync(new URL('./africa-remembered.html', import.meta.url), 'utf8');

/** An item-page block for research item 1000, a screen and more below the fold. */
function itemBlock(blockClass, containerClass) {
  return '<div style="height: 2400px">Above the fold</div>'
    + `<section class="resource-vis-block ${blockClass}" hidden><h2>Item block</h2>`
    + `<div class="${containerClass}" data-item-id="1000" data-base-path="" data-site-base="/s/test"></div></section>`;
}

/**
 * name → { plan, body, data }. `data` says which generated data the suite
 * serves: 'synthetic' (small hand-made answers in lifecycle.spec.mjs),
 * 'golden' (tests/golden/, the precompute's output on the synthetic corpus; a
 * block whose PHP writes its data into the page asks for none of it) or
 * 'item' (golden too, for an item-page block that has no async surface: it
 * stays hidden until it has something to show).
 */
const PAGES = {
  'similar-items': {
    plan: 'similarItems',
    data: 'item',
    body: itemBlock('semantic-similar-block', 'semantic-similar-container'),
  },
  'sibling-sparkline': {
    plan: 'siblingSparkline',
    data: 'item',
    body: itemBlock('sibling-sparkline-block', 'sibling-sparkline-container'),
  },
  compare: {
    plan: 'compare',
    data: 'synthetic',
    body: `<div class="resource-vis-block compare-block">${surface('compare-container')}</div><div id="ownership"></div>`,
  },
  dashboard: {
    plan: 'dashboard',
    data: 'synthetic',
    body: dashboardBlock('test'),
  },
  semantic: {
    plan: 'semanticMap',
    data: 'synthetic',
    body: `<div class="resource-vis-block semantic-map-block">${surface('semantic-map-container', { 'embed-slug': 'semantic-map' })}</div>`,
  },
  'collection-overview': {
    plan: 'dashboard',
    data: 'golden',
    body: dashboardBlock('collection-overview', { layout: 'collectionOverview', 'embed-slug': 'collection-overview' }),
  },
  publications: {
    plan: 'dashboard',
    data: 'golden',
    body: dashboardBlock('publications', { 'embed-slug': 'publications' }),
  },
  'network-explorer': {
    plan: 'network',
    data: 'golden',
    body: `<div class="resource-vis-block network-explorer-block">${surface('network-explorer-container', { 'embed-slug': 'network-explorer' })}</div>`,
  },
  'whats-new': {
    plan: 'whatsNew',
    data: 'golden',
    body: `<div class="resource-vis-block whats-new-block">${surface('whats-new-container', { 'embed-slug': 'whats-new' })}</div>`,
  },
  'project-explorer': {
    plan: 'explorer',
    data: 'golden',
    body: `<div class="resource-vis-block explorer-block">${surface('dashboard-explorer-container', { 'embed-slug': 'project-explorer' })}</div>`,
  },
  'discursive-communities': {
    plan: 'entityGraph',
    data: 'golden',
    body: `<div class="resource-vis-block communities-block">${surface('dre-entity-graph', { 'embed-slug': 'discursive-communities', fullscreen: 'own' })}</div>`,
  },
  'content-map': {
    plan: 'photoBrowse',
    data: 'synthetic',
    body: contentMapBlock(),
  },
  'photo-gallery': {
    plan: 'photoBrowse',
    data: 'synthetic',
    body: photoGalleryBlock(),
  },
  'spatial-exploration': {
    plan: 'spatial',
    data: 'golden',
    body: `<div class="resource-vis-block spatial-exploration-block">${surface('dre-spatial-exploration', { 'embed-slug': 'spatial-exploration' })}</div>`,
  },
  'africa-remembered': {
    plan: 'remembered',
    data: 'golden',
    body: REMEMBERED,
  },
};

export const FIXTURES = Object.keys(PAGES);

/** Which generated data a fixture is served: 'synthetic' or 'golden'. */
export const FIXTURE_DATA = Object.fromEntries(Object.entries(PAGES).map(([name, page]) => [name, page.data]));

/**
 * What DashboardAssets sends a page in `lang`, from language/<lang>.po: the
 * interface strings by key, and the snapshot's texts whose translation differs
 * (Module::clientTranslations(), snapshotTranslations()).
 */
function translatedConfig(lang) {
  const source = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
  const { strings, snapshot } = JSON.parse(source('config/client-strings.json'));
  const catalogue = new Map(parsePo(source(`language/${lang}.po`)).map((entry) => [entry.msgid, entry.msgstr[0]]));
  const translate = (english) => catalogue.get(english) || english;
  return {
    i18n: Object.fromEntries(Object.entries(strings).map(([key, english]) => [key, translate(english)])),
    snapshotText: Object.fromEntries([...snapshot.module, ...snapshot.core]
      .map((english) => [english, translate(english)]).filter(([english, translated]) => translated !== english)),
  };
}

/**
 * One fixture page. `theme` writes data-theme on <html> and <body>, as
 * DRE-theme does; `i18n` seeds the translated strings (window.RV_I18N), and a
 * `lang` other than English all of its catalogue.
 */
export function fixturePage(name, { theme = 'light', i18n = {}, lang = 'en' } = {}) {
  const page = PAGES[name];
  if (!page) return null;
  const { scripts, libs, styles } = assetsFor(page.plan);
  const tags = scripts.map((path) => `<script defer src="/asset/${path}"></script>`).join('');
  const css = styles.map((path) => `<link rel="stylesheet" href="/asset/${path}">`).join('');
  return `<!doctype html>
<html lang="${lang}" data-theme="${theme}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>DRE Visualizations fixture: ${name}</title>
<link rel="icon" href="data:,">
${css}
<style>
  body { margin: 0; padding: 1rem; background: var(--rv-bg); color: var(--rv-text-strong);
         font-family: system-ui, sans-serif; }
  main { max-width: 76rem; margin: 0 auto; }
</style>
<script type="application/json" id="rv-config-1">${inertJson({ dataBase: '/s/test/dre-data/', i18n, ...(lang === 'en' ? {} : translatedConfig(lang)) })}</script>
<script type="application/json" id="rv-config-2">${inertJson({ libs })}</script>
${tags}
</head>
<body data-theme="${theme}"><main><h1>Fixture: ${name}</h1>${page.body}</main></body>
</html>`;
}
