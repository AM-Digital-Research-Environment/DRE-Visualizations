/**
 * Browser suite (npm run test:browser): real ECharts, MapLibre and d3 in
 * Chromium against the fixture pages of tests/browser/fixtures.mjs.
 *
 *   - lifecycle: keyboard selection, network error and "Try again", repeated
 *     swaps and type cleanup (Compare); renderer disposal and detached-theme
 *     handling; lazy library loading (dashboards);
 *   - every block's fixture boots on the precompute's golden output with no
 *     page or console error and reaches its ready state;
 *   - the shared interaction contract: no serious or critical axe violation on
 *     any fixture surface in light or dark; a visible focus outline in forced
 *     colours; no horizontal overflow at 320px; fullscreen (a chart panel, a
 *     whole block, the two nested, and the chart toolbar's slot order) and the
 *     translated map controls.
 */
import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { blockingViolations } from './axe.mjs';
import { FIXTURES, FIXTURE_DATA } from './fixtures.mjs';

const GENERATION = '20261005T000000Z-aaaaaaaaaaaa';
const INDEX = [{ id: 1, name: 'Alpha', items: 2 }, { id: 2, name: 'Beta', items: 3 }];
const DASHBOARD = {
  totalItems: 3,
  types: [{ name: 'Book', value: 2 }, { name: 'Article', value: 1 }],
  languages: [{ name: 'English', value: 2 }, { name: 'French', value: 1 }],
  locations: [{ name: 'Bayreuth', lat: 49.94, lon: 11.58, value: 2, itemId: 7 }],
};
// What one side of a comparison loads: one chart's worth of data.
const COMPARE_SIDE = { totalItems: 2, types: [{ name: 'Book', value: 2 }] };
const SEMANTIC = {
  schemaVersion: 1,
  items: Array.from({ length: 24 }, (_, i) => ({
    id: i + 1, x: Math.cos(i) * (1 + i % 5), y: Math.sin(i) * (1 + i % 4),
    type: i % 2 ? 'podcasts' : 'publications', typeLabel: i % 2 ? 'Podcast' : 'Publication',
    cluster: i % 3, lowSignal: i % 11 === 0, title: `Public record ${i + 1}`,
  })),
  // Two clusters share their top two subjects; the third has none.
  clusterLabels: [['Music', 'Ghana', 'Drums'], ['Music', 'Ghana'], []],
};

/**
 * Stub the generated-data endpoint. `respond(path)` returns a JSON body, a
 * number (an HTTP error status), or undefined (404). Returns the request log.
 */
async function stubData(page, respond) {
  const requests = [];
  page.on('request', (request) => requests.push(new URL(request.url()).pathname));
  await page.route('**/s/test/dre-data/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('current.json')) return route.fulfill({ json: { generationId: GENERATION } });
    const body = await respond(path);
    if (typeof body === 'number') return route.fulfill({ status: body, json: {} });
    if (body === undefined) return route.fulfill({ status: 404, json: {} });
    return route.fulfill({ json: body });
  });
  return requests;
}

const fullData = (path) => (path.endsWith('-index.json') ? INDEX
  : path.endsWith('embeddings/map.json') ? SEMANTIC
    : path.endsWith('/test.json') ? DASHBOARD
      : path.includes('item-dashboards/') ? COMPARE_SIDE : undefined);

/**
 * The precompute's own output on the synthetic corpus (tests/golden/, written by
 * tests/integration/GoldenTest.php), served by artifact path.
 */
const GOLDEN = join(import.meta.dirname, '..', 'golden');
async function goldenData(path) {
  const relative = path.replace(/^.*\/generations\/[^/]+\//, '');
  if (relative === path || relative.includes('..')) return undefined;
  // Item contexts are kept as one object keyed by file name (GoldenTest's AGGREGATED_GROUPS).
  const grouped = /^item-contexts\/(\d+\.json)$/.exec(relative);
  try {
    if (grouped) return JSON.parse(await readFile(join(GOLDEN, 'item-contexts.json'), 'utf8'))[grouped[1]];
    return JSON.parse(await readFile(join(GOLDEN, relative), 'utf8'));
  } catch { return undefined; }
}

/** The data a fixture is served in the shared contract tests. */
const dataFor = (name) => (FIXTURE_DATA[name] === 'golden' ? goldenData : fullData);

/** Open a fixture and wait until its surface reports a terminal state. */
async function openSurface(page, name, { theme = 'light', i18n, lang } = {}) {
  const query = new URLSearchParams({ theme, ...(lang ? { lang } : {}), ...(i18n ? { i18n: JSON.stringify(i18n) } : {}) });
  await page.goto(`/fixture/${name}?${query}`);
  const container = page.locator('[data-state]').first();
  await expect(container).toHaveAttribute('data-state', /^(ready|empty|error|unavailable|partial)$/);
  await expect(container).toHaveAttribute('aria-busy', 'false');
  return container;
}

async function chooseCompare(combo, name) {
  await combo.fill(name);
  await combo.press('ArrowDown');
  await combo.press('Enter');
}

test.describe('lifecycle', () => {
  test('compare: keyboard selection, network error and retry, swaps, type cleanup', async ({ page }) => {
    let failRight = true;
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await stubData(page, (path) => (path.endsWith('-index.json') ? INDEX
      : path.endsWith('/2.json') && failRight ? 500 : COMPARE_SIDE));
    await openSurface(page, 'compare');
    const combos = page.getByRole('combobox');
    await chooseCompare(combos.nth(0), 'Alpha');
    await chooseCompare(combos.nth(1), 'Beta');
    const retry = page.getByRole('button', { name: 'Try again' });
    await retry.waitFor();
    await expect(page.locator('.compare-content')).toHaveAttribute('aria-busy', 'false');
    await expect(page.locator('.rv-async-status')).toHaveText('The comparison could not be loaded.');
    failRight = false;
    await retry.click();
    await page.waitForFunction(() => window.RV._allCharts.length === 2);
    for (let i = 0; i < 4; i++) {
      await chooseCompare(combos.nth(0), i % 2 ? 'Alpha' : 'Beta');
      await page.waitForFunction(() => window.RV._allCharts.length === 2);
    }
    await page.getByRole('button', { name: 'People', exact: true }).click();
    await page.waitForFunction(() => window.RV._allCharts.length === 0);
    expect(errors).toEqual([]);
  });

  test('compare: switching the type keeps the keyboard on the button pressed', async ({ page }) => {
    await stubData(page, fullData);
    await openSurface(page, 'compare');
    const people = page.getByRole('button', { name: 'People', exact: true });
    await people.focus();
    await page.keyboard.press('Enter');
    await expect(people).toHaveAttribute('aria-pressed', 'true');
    await expect(people).toBeFocused();
    await expect(page.getByRole('combobox').first()).toHaveAttribute('placeholder', 'Search for a person\u2026');
  });

  test('printing builds the charts nobody scrolled to', async ({ page }) => {
    await stubData(page, (path) => (path.endsWith('/test.json')
      ? { ...DASHBOARD, locations: undefined, contributors: DASHBOARD.types, projects: DASHBOARD.types,
        stackedTimeline: { years: [2019, 2020], series: [{ name: 'Book', data: [1, 1] }] } }
      : fullData(path)));
    // A window one line high: every panel but the first is out of reach.
    await page.setViewportSize({ width: 900, height: 40 });
    await openSurface(page, 'dashboard');
    const drawn = () => page.evaluate(() => {
      const charts = [...document.querySelectorAll('[data-chart]')];
      return [charts.length, charts.filter((el) => el.querySelector('canvas')).length];
    });
    const [charts, before] = await drawn();
    expect(before).toBeLessThan(charts);
    // Synchronous: the page is laid out for paper as soon as the event returns.
    const blank = await page.evaluate(() => {
      window.dispatchEvent(new Event('beforeprint'));
      return [...document.querySelectorAll('[data-chart]')].filter((el) => !el.querySelector('canvas')).map((el) => el.dataset.chart);
    });
    expect(blank).toEqual([]);
    // A sheet is narrower than the window the charts were drawn for, and nothing
    // redraws them: measured before a resize observer can.
    await page.emulateMedia({ media: 'print' });
    const cut = await page.evaluate(() => {
      document.body.style.width = '480px';
      const wide = [...document.querySelectorAll('[data-chart]')].filter((el) => [...el.querySelectorAll('canvas')]
        .some((canvas) => canvas.getBoundingClientRect().right > el.getBoundingClientRect().right + 1));
      return wide.map((el) => el.dataset.chart);
    });
    expect(cut).toEqual([]);
  });

  test('a click on a place opens the place, not the line that ends there', async ({ page }) => {
    const places = [{ name: 'Salvador', lat: -12.98, lon: -38.5, value: 2, itemId: 7, items: [{ id: 1, title: 'Drum' }] }];
    const held = [{ name: 'Bayreuth', lat: 49.94, lon: 11.58, value: 2, itemId: 8, items: [{ id: 1, title: 'Drum' }] }];
    await stubData(page, (path) => (path.endsWith('/test.json') ? {
      ...DASHBOARD, locations: places, currentLocations: held,
      geoFlows: { links: [{ from: 'Salvador', fromLat: -12.98, fromLon: -38.5, to: 'Bayreuth', toLat: 49.94, toLon: 11.58, value: 2 }] },
    } : fullData(path)));
    await openSurface(page, 'dashboard');
    const map = page.locator('[data-chart="locations"]');
    await map.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => window.RV._allMaps[0]?.map.getLayer('flow-lines'));
    // A whole pixel near the place where its bubble and the end of the line are
    // both drawn, or null. A click lands on whole pixels, and the line is thin:
    // at the place's own fractional position the click fell just beside it.
    const overlap = (lngLat) => page.evaluate((point) => {
      const { map: m } = window.RV._allMaps[0];
      if (!m.loaded() || m.isMoving()) return null;
      const box = m.getCanvas().getBoundingClientRect();
      const { x, y } = m.project(point);
      const bubbles = ['points', 'cur-points', 'current-dots'].filter((id) => m.getLayer(id));
      const drawn = (at, layers) => m.queryRenderedFeatures(at, { layers }).length > 0;
      for (let dx = -6; dx <= 6; dx++) {
        for (let dy = -6; dy <= 6; dy++) {
          const at = [Math.round(box.left + x) + dx - box.left, Math.round(box.top + y) + dy - box.top];
          if (drawn(at, ['flow-lines']) && drawn(at, bubbles)) return { x: at[0], y: at[1] };
        }
      }
      return null;
    }, lngLat);
    const canvas = map.locator('.maplibregl-canvas');
    const popup = page.locator('.maplibregl-popup');
    for (const [name, lngLat] of [['Salvador', [-38.5, -12.98]], ['Bayreuth', [11.58, 49.94]]]) {
      let position = null;
      await expect.poll(async () => { position = await overlap(lngLat); return position; }, 'the place and the end of the line overlap').not.toBeNull();
      // On the element, not at page coordinates: panels still being built above
      // the map can move it between the reading and the click.
      await canvas.click({ position });
      await expect(popup).toHaveCount(1);
      await expect(popup.locator('strong')).toHaveText(name);
      await page.locator('.maplibregl-popup-close-button').click();
      await expect(popup).toHaveCount(0);
    }
  });

  test('the pager of a map popup names its buttons and keeps the focus', async ({ page }) => {
    const items = Array.from({ length: 17 }, (_, i) => ({ id: i + 1, title: `Item ${i + 1}` }));
    const locations = [{ name: 'Bayreuth', lat: 49.94, lon: 11.58, value: 17, itemId: 7, items }];
    await stubData(page, (path) => (path.endsWith('/test.json')
      ? { ...DASHBOARD, currentLocations: [], geoFlows: [], locations } : fullData(path)));
    await openSurface(page, 'dashboard');
    const map = page.locator('[data-chart="locations"]');
    await map.scrollIntoViewIfNeeded();
    const canvas = map.locator('.maplibregl-canvas');
    const position = () => page.evaluate(() => {
      const m = window.RV._allMaps[0]?.map;
      if (!m || !m.getLayer('points') || !m.loaded() || m.isMoving()) return null;
      const { x, y } = m.project([11.58, 49.94]);
      return m.queryRenderedFeatures([x, y], { layers: ['points'] }).length ? { x, y } : null;
    });
    let at = null;
    await expect.poll(async () => { at = await position(); return at; }).not.toBeNull();
    await canvas.click({ position: at });
    const pager = page.getByRole('group', { name: 'Pages' });
    const [previous, next] = ['Previous page', 'Next page'].map((name) => pager.getByRole('button', { name }));
    await expect(pager).toContainText('1 / 3');
    await expect(previous).toBeDisabled();
    const box = await next.boundingBox();
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
    await next.focus();
    await page.keyboard.press('Enter');
    await expect(pager).toContainText('2 / 3');
    await expect(next).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(pager).toContainText('3 / 3');
    await expect(next).toBeDisabled();
    await expect(previous).toBeFocused();
  });

  test('real ECharts, MapLibre and d3 renderers are disposed, and a detached theme switch is safe', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await stubData(page, fullData);
    await openSurface(page, 'compare');
    const ownership = await page.evaluate(async () => {
      const ns = window.RV;
      // The compare plan loads ECharts on demand, as on the live site.
      await ns.ensureLibs({ echarts: true, maplibre: true, d3: true });
      const root = document.querySelector('#ownership');
      function host() {
        const el = document.createElement('div');
        el.style.cssText = 'width:400px;height:280px';
        root.appendChild(el);
        return el;
      }
      const chart = ns.initChart(host());
      chart.setOption({ xAxis: { data: ['A'] }, yAxis: {}, series: [{ type: 'bar', data: [1] }] });
      let rebuilt = 0, removed = 0;
      const map = new window.maplibregl.Map({ container: host(), style: { version: 8, sources: {}, layers: [] }, attributionControl: false });
      map.on('remove', () => removed++);
      ns.trackMap(map, () => rebuilt++);
      const graph = ns.ForceGraph.create(host(), { nodes: [], categories: [], colorOf: () => '#336699' });
      graph.setGraph({ nodes: [{ id: '1', name: 'A', category: 0 }, { id: '2', name: 'B', category: 0 }], links: [{ source: '1', target: '2' }] });
      ns.disposeWithin(root);
      root.replaceChildren();
      document.body.setAttribute('data-theme', 'dark');
      ns.refresh();
      return { disposed: chart.isDisposed(), removed, rebuilt, maps: ns._allMaps.length, renderers: ns._allRenderers.length };
    });
    expect(ownership).toEqual({ disposed: true, removed: 1, rebuilt: 0, maps: 0, renderers: 0 });
    expect(errors).toEqual([]);
  });

  test('a long map popup stays inside its map, wherever its point is', async ({ page }) => {
    await stubData(page, fullData);
    await openSurface(page, 'compare');
    const overflow = await page.evaluate(async () => {
      const ns = window.RV;
      await ns.ensureLibs({ maplibre: true });
      const el = document.createElement('div');
      el.className = 'resource-vis-block';
      el.style.cssText = 'width:600px;height:380px';
      document.querySelector('#ownership').appendChild(el);
      const map = new window.maplibregl.Map({ container: el, style: { version: 8, sources: {}, layers: [] }, attributionControl: false, center: [0, 0], zoom: 1 });
      await new Promise((resolve) => map.once('load', resolve));
      // ensureLibs() links MapLibre's stylesheet without waiting for it, and
      // without it a popup is not positioned over its map at all.
      while (getComputedStyle(el).position !== 'relative') await new Promise((r) => setTimeout(r, 20));
      const list = '<ul>' + Array.from({ length: 30 }, (_, i) => '<li>Record ' + i + '</li>').join('') + '</ul>';
      const box = el.getBoundingClientRect();
      const out = [];
      // Mid-map (the reported case: too tall for the room above, so MapLibre
      // opens it below), near each edge and near a corner.
      for (const [x, y] of [[300, 150], [300, 230], [20, 190], [580, 190], [30, 30], [570, 360]]) {
        const popup = ns.mapPopup({ offset: 12, maxWidth: '320px', className: 'rv-map-popup' })
          .setLngLat(map.unproject([x, y])).setHTML(list).addTo(map);
        const r = popup.getElement().getBoundingClientRect();
        const spill = Math.max(box.left - r.left, r.right - box.right, box.top - r.top, r.bottom - box.bottom);
        if (spill > 1) out.push({ x, y, spill: Math.round(spill) });
        // MapLibre focuses the popup's first control; that must not scroll
        // the map's clipped container (which shifts the whole map).
        if (el.scrollTop || el.scrollLeft) out.push({ x, y, scrolled: [el.scrollLeft, el.scrollTop] });
        if (!popup.getElement().contains(document.activeElement)) out.push({ x, y, focus: 'lost' });
        popup.remove();
      }
      map.remove();
      return out;
    });
    expect(overflow).toEqual([]);
  });

  // Golden networks are small, so the worker path (graph-force.js from
  // WORKER_MIN_NODES) only runs here: a co-author-sized network lays out off the
  // page, answers the keyboard, and takes its worker with it when disposed; a
  // page that cannot start a worker, or whose worker cannot load d3, still gets
  // the graph, laid out on the page.
  const MODES = {
    worker: ['in a worker', { started: 1, terminated: 1 }],
    blocked: ['on the page when workers are blocked', { started: 0, terminated: 0 }],
    broken: ['on the page when the worker cannot load d3', { started: 1, terminated: 1 }],
  };
  for (const [mode, [title, expected]] of Object.entries(MODES)) {
    const blocked = mode === 'blocked';
    test(`a large co-occurrence network lays out ${title}`, async ({ page }) => {
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.addInitScript((block) => {
        const Real = window.Worker;
        window.__workers = { started: 0, terminated: 0 };
        window.Worker = function (url) {
          if (block) throw new Error('Workers are blocked here');
          window.__workers.started++;
          const worker = new Real(url);
          const terminate = worker.terminate.bind(worker);
          worker.terminate = () => { window.__workers.terminated++; terminate(); };
          return worker;
        };
      }, blocked);
      await stubData(page, fullData);
      await openSurface(page, 'compare');
      await page.evaluate(async (broken) => {
        const ns = window.RV;
        await ns.ensureLibs({ d3: true });
        // The page has d3; the worker is pointed at a script that does not exist.
        if (broken) window.RV_LIBS.d3 = ['/asset/vendor/missing-d3.js'];
        const nodes = [], links = [];
        for (let i = 0; i < 300; i++) {
          nodes.push({ name: `Person ${i}`, value: 1 + (i % 7), community: i % 6, rank: (i % 13) / 13, matched: true });
          if (i % 50) links.push({ source: `Person ${i - 1}`, target: `Person ${i}`, value: 1 + (i % 3), relation: 'coauthor' });
          if (i > 7) links.push({ source: `Person ${i}`, target: `Person ${(i * 7) % i}`, value: 1, relation: 'mixed' });
        }
        const host = document.createElement('div');
        host.style.cssText = 'width:800px;height:520px';
        document.querySelector('#ownership').appendChild(host);
        window.__chart = ns.charts.buildCommunities(host, { nodes, links, communities: [] }, '/s/test');
      }, mode === 'broken');
      const canvas = page.locator('#ownership canvas.rv-graph-canvas');
      await expect(page.locator('#ownership .rv-graph-loading')).toHaveCount(0);
      // Something is drawn: the first organised picture reached the canvas.
      await expect.poll(() => canvas.evaluate((c) => {
        const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        let painted = 0;
        for (let i = 3; i < data.length; i += 4) if (data[i]) painted++;
        return painted;
      })).toBeGreaterThan(1000);
      // The keyboard walk reaches a node, and Enter selects it into the card.
      await canvas.focus();
      await canvas.press('ArrowRight');
      await expect(page.locator('#ownership .rv-graph-status')).toContainText('Person');
      await canvas.press('Enter');
      await expect(page.locator('#ownership .rv-kg-card')).toBeVisible();
      const workers = await page.evaluate(() => {
        window.RV.disposeWithin(document.querySelector('#ownership'));
        return window.__workers;
      });
      expect(workers).toEqual(expected);
      expect(errors).toEqual([]);
    });
  }

  test('an empty dashboard loads no heavy library; a pie chart loads only ECharts', async ({ page }) => {
    let empty = true;
    const requests = await stubData(page, (path) => (path.endsWith('/test.json')
      ? (empty ? { totalItems: 0 } : { totalItems: 2, types: [{ name: 'Book', value: 2 }] }) : undefined));
    const container = await openSurface(page, 'dashboard');
    await expect(container).toHaveAttribute('data-state', 'empty');
    await expect(page.locator('.rv-async-status')).toHaveText('No visualisations are available.');
    expect(requests.some((path) => path.startsWith('/asset/vendor/'))).toBe(false);
    empty = false;
    requests.length = 0;
    await page.reload();
    await expect(page.locator('[data-state]').first()).toHaveAttribute('data-state', 'ready');
    expect([...new Set(requests.filter((path) => path.startsWith('/asset/vendor/')))]).toEqual(['/asset/vendor/echarts.min.js']);
  });

  test('a long bar chart pages twenty bars at a time, and its data table keeps every row', async ({ page }) => {
    const people = Array.from({ length: 45 }, (_, i) => ({ name: `Person ${String(i + 1).padStart(2, '0')}`, value: 45 - i, itemId: 100 + i }));
    await stubData(page, (path) => (path.endsWith('/test.json') ? { totalItems: 45, contributors: people } : undefined));
    await openSurface(page, 'dashboard');
    const panel = page.locator('.chart-panel', { has: page.locator('[data-chart="contributors"]') });
    const status = panel.locator('.rv-bar-pager-status');
    const topBar = () => panel.locator('[data-chart="contributors"]').evaluate((el) => {
      const labels = window.echarts.getInstanceByDom(el).getOption().yAxis[0].data;
      return labels[labels.length - 1];
    });
    await expect(status).toHaveText('1–20 of 45');
    await expect(panel.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    expect(await topBar()).toBe('Person 01');
    await panel.getByRole('button', { name: 'Next page' }).click();
    await expect(status).toHaveText('21–40 of 45');
    expect(await topBar()).toBe('Person 21');
    await panel.getByRole('button', { name: 'Last page' }).click();
    await expect(status).toHaveText('41–45 of 45');
    await expect(panel.getByRole('button', { name: 'Next page' })).toBeDisabled();
    await panel.getByRole('button', { name: 'First page' }).click();
    await expect(status).toHaveText('1–20 of 45');
    await panel.locator('.rv-data-table-toggle').click();
    await expect(panel.locator('.rv-data-table-grid tbody tr')).toHaveCount(45);
  });

  test('a failed dashboard shows "Try again", which reruns the request in place', async ({ page }) => {
    let fail = true;
    await stubData(page, (path) => (path.endsWith('/test.json') ? (fail ? 503 : DASHBOARD) : undefined));
    const container = await openSurface(page, 'dashboard');
    await expect(container).toHaveAttribute('data-state', 'error');
    await expect(page.locator('.rv-async-status')).toHaveText('The visualisation could not be loaded.');
    fail = false;
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(container).toHaveAttribute('data-state', 'ready');
    await expect(container).toHaveAttribute('aria-busy', 'false');
    await expect(page.locator('.chart-panel')).toHaveCount(3);
  });
});

test.describe('token fallbacks', () => {
  // The fixtures carry no DRE-theme: the module's colours come from
  // css/dre-tokens-fallback.min.css, DRE-theme's table in a cascade layer.
  const surface = (page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

  test('without the theme, the layer supplies light and dark', async ({ page }) => {
    await page.goto('/fixture/compare?theme=light');
    expect(await surface(page)).toBe('rgb(253, 252, 249)');
    await page.goto('/fixture/compare?theme=dark');
    expect(await surface(page)).toBe('rgb(14, 22, 18)');
  });

  test('the theme\'s own tokens beat the layer, on :root and on body', async ({ page }) => {
    await page.goto('/fixture/compare?theme=dark');
    // As DRE-theme declares them: unlayered, on :root and per mode on body.
    await page.addStyleTag({ content: ':root { --surface: rgb(1, 2, 3); } body[data-theme="dark"] { --surface: rgb(4, 5, 6); }' });
    expect(await surface(page)).toBe('rgb(4, 5, 6)');
    await page.addStyleTag({ content: 'body[data-theme="dark"] { --surface: initial; } :root[data-theme="dark"] { --ring-focus: 0 0 0 9px red; }' });
    // A token the theme sets on :root alone reaches body: the layer never declares on body.
    expect(await page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--ring-focus').trim())).toBe('0 0 0 9px red');
  });
});

test.describe('item-page blocks', () => {
  // Both read the item's small context only, and only once a reader nears them.
  const wholeDatasets = (requests) => requests.filter((path) => /embeddings\/similar\.json|item-dashboards\//.test(path));

  test('Similar Items lists the item context\'s neighbours once scrolled near', async ({ page }) => {
    const requests = await stubData(page, goldenData);
    await page.goto('/fixture/similar-items');
    await page.waitForLoadState('load');
    expect(requests.filter((path) => path.includes('item-contexts/'))).toEqual([]);
    await page.locator('.semantic-similar-block').evaluate((block) => block.previousElementSibling.scrollIntoView());
    const links = page.locator('.semantic-similar-link');
    await expect(links).toHaveCount(2);
    await expect(page.locator('.semantic-similar-block')).toBeVisible();
    await expect(links.first()).toHaveAttribute('href', '/s/test/item/2100');
    await expect(links.first()).toContainText('Map title 2100');
    await expect(links.first().locator('.semantic-similar-score')).toHaveText('91%');
    expect(wholeDatasets(requests)).toEqual([]);
  });

  test('the sibling sparkline draws the parent timeline from the item context', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const requests = await stubData(page, goldenData);
    await page.goto('/fixture/sibling-sparkline');
    await page.waitForLoadState('load');
    expect(requests.filter((path) => path.includes('item-contexts/'))).toEqual([]);
    await page.locator('.sibling-sparkline-block').evaluate((block) => block.previousElementSibling.scrollIntoView());
    await expect(page.locator('.sibling-sparkline-block')).toBeVisible();
    await page.waitForFunction(() => window.RV._allCharts.length === 1);
    expect(wholeDatasets(requests)).toEqual([]);
    expect(errors).toEqual([]);
  });
});

test.describe('content map', () => {
  test('a title search selects an article, rings its closest articles and lists them as links', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await openSurface(page, 'content-map');
    await page.waitForFunction(() => window.RV._allCharts.length === 2);
    await expect(page.locator('.photo-content-detail__hint')).toBeVisible();
    // AI-generated group names are announced as such, naming the model.
    await expect(page.locator('.photo-content-ai-note')).toContainText('AI-generated group names');
    await expect(page.locator('.photo-content-ai-note')).toContainText('An AI model');
    await expect(page.locator('.photo-content-method')).toContainText('google/embeddinggemma-2');

    await page.getByLabel('Find an article on the map').fill('article 7 ');
    await page.getByRole('button', { name: 'Article 7 on xylophones' }).click();
    const detail = page.locator('.photo-content-detail');
    await expect(detail.getByRole('link', { name: 'Article 7 on xylophones' })).toHaveAttribute('href', '/s/test/item/7');
    await expect(detail.locator('ol > li')).toHaveCount(5);
    await expect(detail.locator('ol > li').first().getByRole('link')).toHaveAttribute('href', '/s/test/item/10');
    const overlay = await page.evaluate(() => {
      const option = window.RV._allCharts[0].getOption();
      const series = (id) => option.series.find((s) => s.id === id).data.length;
      return [series('rv-content-selected'), series('rv-content-neighbours')];
    });
    expect(overlay).toEqual([1, 5]);

    // Colouring by decade keeps the selection.
    await page.getByRole('button', { name: 'Decade' }).click();
    await expect(page.getByRole('button', { name: 'Decade' })).toHaveAttribute('aria-pressed', 'true');
    await expect(detail.locator('ol > li')).toHaveCount(5);
    // Groups over time: one row per group (the "not in a group" articles left out).
    const rows = await page.evaluate(() => window.RV._allCharts[1].getOption().yAxis[0].data.length);
    expect(rows).toBe(3);
    expect(errors).toEqual([]);
  });

  test('a page opened at #content-<id> starts on the map with that article selected', async ({ page }) => {
    await page.goto('/fixture/content-map#content-12');
    await expect(page.locator('.photo-content-detail').getByRole('link', { name: 'Article 12 on hip hop' })).toBeVisible();
  });

  test('Words compares chips: frequent words add, the combobox suggests, uncounted words are named', async ({ page }) => {
    await openSurface(page, 'content-map');
    await page.getByRole('tab', { name: 'Words' }).click();
    await page.waitForFunction(() => window.RV._allCharts.length === 3);
    const lines = () => page.evaluate(() => window.RV._allCharts[2].getOption().series.map((s) => s.name));
    expect(await lines()).toEqual(['mbira', 'guitar', 'church', 'jazz', 'women']);

    // A chip removes its line; a frequent word adds one in the colour the removed line freed.
    const colourOf = (word) => page.evaluate((w) => window.RV._allCharts[2].getOption().series.find((s) => s.name === w).lineStyle.color, word);
    const jazzColour = await colourOf('jazz');
    await page.getByRole('button', { name: 'Remove jazz', exact: true }).click();
    expect(await lines()).toEqual(['mbira', 'guitar', 'church', 'women']);
    await page.getByRole('button', { name: 'Add music', exact: true }).click();
    expect(await lines()).toEqual(['mbira', 'guitar', 'church', 'women', 'music']);
    expect(await colourOf('music')).toBe(jazzColour);

    // The combobox offers counted words that start with the text, most frequent first.
    const input = page.getByRole('combobox', { name: 'Words to compare' });
    await input.fill('dru');
    await expect(page.getByRole('option').first()).toHaveAttribute('data-word', 'drum');
    await input.press('ArrowDown');
    await expect(input).toHaveAttribute('aria-activedescendant', /-0$/);
    await input.press('Enter');
    expect(await lines()).toEqual(['mbira', 'guitar', 'church', 'women', 'music', 'drum']);

    // Six is the most; a seventh, or a word too rare to be counted, is refused and named.
    await expect(page.getByRole('button', { name: 'Add dance', exact: true })).toBeDisabled();
    await input.fill('zzqq');
    await input.press('Enter');
    await expect(page.locator('.photo-content-words__missing')).toContainText('zzqq');
    // Backspace in the empty field removes the last chip.
    await input.press('Backspace');
    expect(await lines()).toEqual(['mbira', 'guitar', 'church', 'women', 'music']);
  });

  test('Words gets its image and CSV buttons and its year-by-word table once the counts arrive', async ({ page }) => {
    await openSurface(page, 'content-map');
    await page.getByRole('tab', { name: 'Words' }).click();
    await page.waitForFunction(() => window.RV._allCharts.length === 3);
    const panel = page.locator('.photo-content-words .chart-panel');
    await expect(panel.getByRole('button', { name: 'Save this chart as an image' })).toHaveCount(1);
    await expect(panel.getByRole('button', { name: 'Download data (CSV)' })).toHaveCount(1);
    await expect(panel.locator('details.rv-data-table')).toHaveCount(1);
    await panel.locator('details.rv-data-table > summary').click();
    await expect(panel.locator('.rv-data-table-grid thead th')).toHaveText(['Year', 'mbira', 'guitar', 'church', 'jazz', 'women']);
    // The CSV carries the same rows: the year, then one column per word.
    const csv = await page.evaluate(() => window.RV.chartCsvRows(window.RV._allCharts[2]));
    expect(csv[0]).toEqual(['Year', 'mbira', 'guitar', 'church', 'jazz', 'women']);
  });

  test('the view tabs follow the tabs pattern: one tab stop, arrow keys, Home and End', async ({ page }) => {
    await openSurface(page, 'content-map');
    const tabs = page.getByRole('tab');
    const panel = page.getByRole('tabpanel');
    await expect(tabs).toHaveCount(5);
    await expect(panel).toHaveAccessibleName('By content');
    for (let i = 0; i < 5; i++) {
      await expect(tabs.nth(i)).toHaveAttribute('aria-controls', await panel.getAttribute('id'));
      await expect(tabs.nth(i)).toHaveAttribute('tabindex', i === 2 ? '0' : '-1');
    }
    await tabs.nth(2).focus();
    await page.keyboard.press('ArrowRight');
    await expect(tabs.nth(3)).toBeFocused();
    await expect(tabs.nth(3)).toHaveAttribute('aria-selected', 'true');
    await expect(tabs.nth(3)).toHaveAttribute('tabindex', '0');
    await expect(tabs.nth(2)).toHaveAttribute('tabindex', '-1');
    await expect(panel).toHaveAccessibleName('Words');
    await page.keyboard.press('Home');
    await expect(tabs.nth(0)).toBeFocused();
    await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowLeft');
    await expect(tabs.nth(4)).toBeFocused();
    await expect(panel).toHaveAccessibleName('Places');
    await page.keyboard.press('End');
    await expect(tabs.nth(4)).toBeFocused();
  });

  test('Places shades countries on the shared MapLibre map, filters by decade and lists a country\'s articles', async ({ page }) => {
    await openSurface(page, 'content-map');
    await page.getByRole('tab', { name: 'Places' }).click();
    await page.waitForFunction(() => window.RV._allMaps.length === 1
      && window.RV._allMaps[0].map.getSource('content-places'));
    const shaded = () => page.evaluate(async () => (await window.RV._allMaps[0].map.getSource('content-places').getData())
      .features.filter((f) => f.properties.count > 0).map((f) => [f.properties.ADMIN, f.properties.count]).sort());
    expect(await shaded()).toEqual([['Brazil', 10], ['Ghana', 10], ['Uganda', 10]]);
    await expect(page.locator('.photo-content-places .rv-choropleth-legend')).toContainText('Articles per country');
    await page.getByRole('button', { name: '1950s' }).click();
    await expect(page.locator('.photo-content-places .semantic-map-status')).toContainText('3 articles');
    expect(await shaded()).toEqual([['Brazil', 1], ['Ghana', 1], ['Uganda', 1]]);
    await page.locator('.photo-content-places details.semantic-map-list > summary').click();
    await expect(page.getByRole('button', { name: /^Ghana/ })).toHaveText('Ghana (1)');
    // The open list follows the decade buttons, as the map does.
    await page.getByRole('button', { name: 'All', exact: true }).click();
    await expect(page.getByRole('button', { name: /^Ghana/ })).toHaveText('Ghana (10)');
    await page.getByRole('button', { name: '1950s' }).click();
    await page.getByRole('button', { name: /^Ghana/ }).click();
    await expect(page.locator('.photo-content-places .photo-content-detail ol > li')).toHaveCount(1);
  });
});

test.describe('photo gallery', () => {
  test('the grid is read across its rows, and its cards do not overlap', async ({ page }) => {
    // Without it, cards below the fold wait 12 px low for their entrance.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openSurface(page, 'photo-gallery');
    await expect(page.locator('.photo-card-img.is-loaded')).toHaveCount(12);
    const boxes = () => page.locator('.photo-card').evaluateAll((cards) => cards.map((card) => {
      const { left, top, bottom } = card.getBoundingClientRect();
      return { left, top, bottom, title: card.querySelector('.photo-card-title').textContent };
    }));
    // Rounded to the grid's 8 px rows, the gap under each card is its margin.
    await expect.poll(async () => {
      const cards = await boxes();
      const columns = new Set(cards.map((card) => card.left)).size;
      return cards.every((card, i) => i < columns || Math.abs(card.top - cards[i - columns].bottom - 16) < 1);
    }).toBe(true);
    const cards = await boxes();
    const columns = new Set(cards.map((card) => card.left)).size;
    expect(cards.map((card) => card.title)).toEqual(Array.from({ length: 12 }, (_, i) => `Photo ${i + 1}`));
    expect(cards.slice(0, columns).map((card) => card.top)).toEqual(Array(columns).fill(cards[0].top));
  });

  test('a photo shows its thumbnail when the original cannot be shown', async ({ page }) => {
    await openSurface(page, 'photo-gallery');
    const image = page.locator('.photo-lightbox-figure img');
    const width = () => image.evaluate((img) => img.naturalWidth);
    await page.getByRole('button', { name: 'Photo 4' }).click();
    await expect.poll(width).toBe(1500);
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page.locator('.photo-lightbox-title')).toHaveText('Photo 5');
    await expect.poll(width).toBe(300);
  });

  test('photos taken at one place open together from the map', async ({ page }) => {
    await openSurface(page, 'photo-gallery');
    await page.getByRole('tab', { name: 'Map' }).click();
    await page.waitForFunction(() => window.RV._allMaps[0]?.map.getLayer('clusters'));
    const at = await page.evaluate(async () => {
      const { map } = window.RV._allMaps[0];
      map.jumpTo({ center: [-38.5, -12.97], zoom: 11 });
      await new Promise((resolve) => map.once('idle', resolve));
      const box = map.getCanvas().getBoundingClientRect();
      const point = map.project([-38.5, -12.97]);
      return { x: box.left + point.x, y: box.top + point.y };
    });
    await page.mouse.click(at.x, at.y);
    await expect(page.locator('.photo-lightbox')).toBeVisible();
    await expect(page.locator('.photo-lightbox-fields')).toContainText('1 / 3');
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('.photo-lightbox-title')).toHaveText('Photo 3');
  });
});

test.describe('entity network', () => {
  test('the summary follows the filters and keeps the keyboard', async ({ page }) => {
    await stubData(page, goldenData);
    await openSurface(page, 'discursive-communities');
    const search = page.getByRole('combobox', { name: 'Search entities' });
    const sidebar = page.locator('.deg-sidebar');
    await search.fill('university of lagos');
    await search.press('Enter');
    await expect(sidebar.locator('.deg-detail-title')).toContainText('University of Lagos');
    // The list is closed: Enter picks nothing more.
    await search.fill('');
    await search.press('Enter');
    await expect(sidebar.locator('.deg-detail-title')).toContainText('University of Lagos');

    const total = async () => Number(/of (\d+)/.exec(await sidebar.locator('.deg-detail-subhead').textContent())[1]);
    const before = await total();
    await page.getByRole('button', { name: 'Person', exact: true }).click();
    expect(await total()).toBeLessThan(before);
    await page.getByLabel('Shared items').selectOption({ index: 1 });
    const strong = await sidebar.locator('.deg-neighbor-w').allTextContents();
    expect(strong.every((count) => Number(count) >= 3)).toBe(true);

    await sidebar.locator('.deg-neighbor').first().press('Enter');
    await expect(sidebar.locator('.deg-detail-title')).toBeFocused();
    // Subjects and tags share a colour, so tags are outlined.
    await expect(page.getByRole('button', { name: 'Tag', exact: true }).locator('.deg-swatch--ring')).toHaveCount(1);
  });

  test('the wheel scrolls the page past the map and zooms it in fullscreen', async ({ page }) => {
    await stubData(page, goldenData);
    await openSurface(page, 'discursive-communities');
    const canvas = page.locator('.deg-canvas');
    await expect(canvas).toHaveClass(/maplibregl-map/);
    await canvas.hover();
    await page.mouse.wheel(0, 200);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    await expect(page.locator('.maplibregl-cooperative-gesture-screen')).toHaveCount(1);
    await page.getByRole('button', { name: 'Fullscreen', exact: true }).click();
    await expect(page.locator('.maplibregl-cooperative-gesture-screen')).toHaveCount(0);
  });
});

test('Spatial Exploration: a popup leaves with its view, and clearing a choice keeps focus', async ({ page }) => {
  await stubData(page, goldenData);
  await openSurface(page, 'spatial-exploration');
  await page.waitForFunction(() => window.RV._allMaps[0]?.map.getLayer('rv-spatial-labels'));
  await page.locator('.rv-spatial-top .rv-spatial-item').first().click();
  await expect(page.locator('.maplibregl-popup')).toHaveCount(1);
  const entry = page.locator('.rv-spatial-list .rv-spatial-item').first();
  await entry.click();
  await expect(page.locator('.maplibregl-popup')).toHaveCount(0);
  await page.locator('.rv-spatial-chip').click();
  await expect(entry).toBeFocused();
  // With both kinds of bubble off, no name is left behind.
  await page.getByRole('button', { name: 'Comes from here' }).click();
  await page.getByRole('button', { name: 'Held here today' }).click();
  const labels = () => page.evaluate(() => window.RV._allMaps[0].map.queryRenderedFeatures({ layers: ['rv-spatial-labels'] }).length);
  // MapLibre throws when its labels are read while the map's data is being
  // swapped; expect.poll() would stop there, toPass() asks again.
  await expect(async () => expect(await labels()).toBe(0)).toPass({ timeout: 15_000 });
});

test.describe('semantic map', () => {
  // Two records far from the other 200.
  const FAR = {
    ...SEMANTIC,
    items: [...Array.from({ length: 200 }, (_, i) => ({ ...SEMANTIC.items[i % 24], id: i + 1, title: `Record ${i + 1}` })),
      { ...SEMANTIC.items[0], id: 900, x: 90, y: 0, title: 'Émigré letters' }, { ...SEMANTIC.items[0], id: 901, x: 0, y: -90, title: 'Another' }],
  };
  const window100 = (page) => page.locator('.semantic-map-chart').evaluate((el) => window.echarts.getInstanceByDom(el).getOption().dataZoom.map((zoom) => Math.round(zoom.end - zoom.start)));

  test('it opens on the bulk of its records, and the search reaches the others', async ({ page }) => {
    await stubData(page, (path) => (path.endsWith('embeddings/map.json') ? FAR : undefined));
    await openSurface(page, 'semantic');
    expect((await window100(page)).every((share) => share < 30)).toBe(true);
    await expect(page.locator('.semantic-map-note')).toContainText('Show everything again');
    // Colouring by group keeps the window.
    const before = await window100(page);
    await page.getByRole('button', { name: 'Group of similar records' }).click();
    expect(await window100(page)).toEqual(before);

    const search = page.getByLabel('Find a record on the map');
    await search.fill('emigre');
    await page.getByRole('button', { name: 'Émigré letters' }).click();
    await expect(search).toBeFocused();
    await expect(page.locator('.semantic-map-found').getByRole('link', { name: 'Émigré letters' })).toHaveAttribute('href', '/s/test/item/900');
    await expect.poll(() => window100(page)).toEqual([100, 100]);
    await search.fill('record');
    await expect(page.locator('.semantic-map-search__results')).toBeVisible();
    await page.locator('h1').click();
    await expect(page.locator('.semantic-map-search__results')).toBeHidden();
  });

  test('on a phone one finger scrolls the page past it', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await stubData(page, (path) => (path.endsWith('embeddings/map.json') ? FAR : undefined));
    await openSurface(page, 'semantic');
    const chart = page.locator('.semantic-map-chart');
    await chart.scrollIntoViewIfNeeded();
    const box = await chart.boundingBox();
    const cdp = await context.newCDPSession(page);
    const start = await page.evaluate(() => window.scrollY);
    const before = await window100(page);
    const finger = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y === undefined ? [] : [{ x: box.x + 150, y }] });
    await finger('touchStart', box.y + 220);
    for (let up = 15; up <= 180; up += 15) await finger('touchMove', box.y + 220 - up);
    await finger('touchEnd');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(start + 100);
    expect(await window100(page)).toEqual(before);
    await context.close();
  });
});

test.describe('a French page', () => {
  for (const name of FIXTURES.filter((fixture) => FIXTURE_DATA[fixture] === 'golden')) {
    test(`${name}: renders the English snapshot in French with no error`, async ({ page }) => {
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
      await stubData(page, goldenData);
      const container = await openSurface(page, name, { lang: 'fr' });
      await expect(container).toHaveAttribute('data-state', 'ready');
      expect(errors).toEqual([]);
    });
  }

  test('titles, composed descriptions and fallback names of the snapshot are translated', async ({ page }) => {
    await stubData(page, goldenData);
    await openSurface(page, 'collection-overview', { lang: 'fr' });
    const languages = page.locator('.chart-panel', { has: page.getByRole('heading', { name: 'Langues', exact: true }) });
    await expect(languages.locator('.chart-description')).toHaveText(
      'Les langues enregistrées pour ces contenus\u00a0: documents de recherche, publications, vidéos YouTube et épisodes de podcast.');
    await expect(page.locator('.chart-description', { hasText: /\b(the|and)\b/ })).toHaveCount(0);
  });
});

test.describe('every block boots', () => {
  for (const name of FIXTURES.filter((fixture) => FIXTURE_DATA[fixture] === 'golden')) {
    test(`${name}: renders golden data with no page or console error`, async ({ page }) => {
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
      await stubData(page, goldenData);
      const container = await openSurface(page, name);
      await expect(container).toHaveAttribute('data-state', 'ready');
      expect(errors).toEqual([]);
      // Chart headings and their toolbars (core/toolbar.js): the toolbar is a
      // named role="toolbar" BESIDE the heading in .rv-chart-heading, never
      // inside it (a button in an h3 joins the heading's accessible name), and
      // every icon-only control has a name of its own.
      expect(await chartHeadingFindings(page)).toEqual([]);
    });
  }

  test('a dashboard\'s charts carry their toolbars beside their headings', async ({ page }) => {
    await stubData(page, goldenData);
    await openSurface(page, 'collection-overview');
    await expect(page.locator('.rv-chart-heading > [role="toolbar"]').first()).toBeAttached();
    expect(await chartHeadingFindings(page)).toEqual([]);
  });

  test('the fill-pattern toggle keeps its name and reports its state', async ({ page }) => {
    await stubData(page, goldenData);
    await openSurface(page, 'collection-overview');
    const name = 'Tell the colours apart with fill patterns';
    const toggles = page.locator('.rv-chart-toolbar [data-action="decal"]');
    const first = toggles.first();
    await expect(first).toHaveAccessibleName(name);
    await expect(first).toHaveAttribute('aria-pressed', 'false');
    await first.click();
    // One switch drives every chart, so every toggle on the page follows it.
    for (const toggle of await toggles.all()) {
      await expect(toggle).toHaveAttribute('aria-pressed', 'true');
      await expect(toggle).toHaveAccessibleName(name);
    }
    await expect(first).toHaveAttribute('title', 'Hide the fill patterns');
    await first.click();
    await expect(first).toHaveAttribute('aria-pressed', 'false');
  });

  test('the semantic map names its clusters by their subjects', async ({ page }) => {
    await stubData(page, fullData);
    await openSurface(page, 'semantic');
    await page.getByRole('button', { name: 'Group of similar records' }).click();
    const names = () => page.locator('.semantic-map-chart').evaluate((el) => [...new Set(
      window.echarts.getInstanceByDom(el).getOption().series
        .filter((series) => series.id !== 'rv-semantic-selected').map((series) => series.name))]);
    // Two subjects in the legend; a repeated name gets its group number; a
    // cluster with no subject keeps the numbered fallback.
    await expect.poll(names).toEqual(['Music · Ghana', 'Music · Ghana (Group 2)', 'Group 3']);
  });

  test('journals, publishers and book series share one panel with a switch', async ({ page }) => {
    await stubData(page, goldenData);
    await openSurface(page, 'publications');
    const panel = page.locator('.rv-chart-panel-tabbed');
    await expect(panel).toHaveCount(1);
    await expect(panel).toHaveClass(/chart-panel-wide/);
    const tabs = panel.getByRole('group', { name: 'Where they were published' }).getByRole('button');
    await expect(tabs).toHaveText(['Journals (5)', 'Publishers (8)', 'Book series (2)']);
    await expect(tabs.first()).toHaveAttribute('aria-pressed', 'true');
    // The other two no longer get panels of their own.
    await expect(page.locator('[data-chart="topPublishers"], [data-chart="topSeries"]')).toHaveCount(0);

    // The panel may still be below the fold, built only as it nears the viewport.
    await panel.scrollIntoViewIfNeeded();
    const chart = panel.locator('.chart-container');
    await expect(chart).toHaveAttribute('data-chart', 'topJournals');
    const categories = () => chart.evaluate((el) => window.echarts.getInstanceByDom(el)?.getOption().yAxis[0].data.length);
    await expect.poll(categories).toBe(5);

    await tabs.nth(1).click();
    await expect(tabs.nth(1)).toHaveAttribute('aria-pressed', 'true');
    await expect(tabs.first()).toHaveAttribute('aria-pressed', 'false');
    await expect(chart).toHaveAttribute('data-chart', 'topPublishers');
    await expect(panel.locator('.chart-description')).toHaveText('The publishers that issued the most of these publications.');
    await expect.poll(categories).toBe(8);
    // The chart is named after the tab it shows, and the data table lists it.
    await expect(chart).toHaveAttribute('aria-label', /publishers that issued/);
    await panel.locator('.rv-data-table-toggle').click();
    await expect(panel.locator('.rv-data-table tbody tr')).toHaveCount(8);
  });
});

/** Every chart heading or toolbar on the page that breaks the contract above. */
function chartHeadingFindings(page) {
  return page.evaluate(() => {
    const findings = [];
    const describe = (node) => node.closest('[data-chart]')?.dataset.chart || node.className;
    for (const bar of document.querySelectorAll('.rv-chart-toolbar')) {
      if (bar.getAttribute('role') !== 'toolbar' || !(bar.getAttribute('aria-label') || '').trim()) findings.push(`${describe(bar)}: unnamed or role-less toolbar`);
      if (!bar.parentElement?.classList.contains('rv-chart-heading')) findings.push(`${describe(bar)}: toolbar outside .rv-chart-heading`);
      if (bar.closest('h1, h2, h3, h4, h5, h6')) findings.push(`${describe(bar)}: toolbar inside a heading`);
      for (const button of bar.querySelectorAll('button')) {
        if (!(button.getAttribute('aria-label') || button.textContent).trim()) findings.push(`${describe(bar)}: unnamed toolbar button`);
      }
    }
    for (const heading of document.querySelectorAll('.dashboard-block .chart-panel h3')) {
      if (!heading.parentElement?.classList.contains('rv-chart-heading')) findings.push(`${describe(heading)}: chart title outside .rv-chart-heading`);
    }
    return findings;
  });
}

test.describe('interaction contract', () => {
  for (const name of FIXTURES.filter((fixture) => FIXTURE_DATA[fixture] !== 'item')) {
    for (const theme of ['light', 'dark']) {
      test(`${name} (${theme}): no serious or critical axe violations`, async ({ page }) => {
        // Reduced motion: a card caught halfway through its fade-in measures as
        // low contrast, and one still waiting to fade in is not measured at all.
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await stubData(page, dataFor(name));
        await openSurface(page, name, { theme });
        if (name === 'compare') {
          const combos = page.getByRole('combobox');
          await chooseCompare(combos.nth(0), 'Alpha');
          await chooseCompare(combos.nth(1), 'Beta');
          await page.waitForFunction(() => window.RV._allCharts.length === 2);
        }
        // The disclosures are part of the surface: audit them open.
        for (const summary of await page.locator('details.rv-data-table > summary').all()) await summary.click();
        await page.evaluate(() => { for (const notes of document.querySelectorAll('.rv-ar details:not([name])')) notes.open = true; });
        expect(await blockingViolations(page)).toEqual([]);
      });
    }

    test(`${name}: no horizontal overflow at 320px`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await stubData(page, dataFor(name));
      await openSurface(page, name);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }

  test('focused controls keep a visible outline in forced colours', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await stubData(page, fullData);
    await openSurface(page, 'dashboard');
    await page.locator('.rv-toolbar-btn').first().waitFor();
    const unringed = [];
    const seen = new Set();
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press('Tab');
      const focus = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el || el === document.body) return null;
        const style = getComputedStyle(el);
        return {
          key: el.outerHTML.slice(0, 90),
          visible: style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0,
        };
      });
      if (!focus || seen.has(focus.key)) continue;
      seen.add(focus.key);
      if (!focus.visible) unringed.push(focus.key);
    }
    expect(seen.size).toBeGreaterThan(3);
    expect(unringed).toEqual([]);
  });

  test('a chart panel expands with its legend, frees the map wheel, and Escape leaves', async ({ page }) => {
    await stubData(page, fullData);
    await openSurface(page, 'dashboard');
    const panel = page.locator('.chart-panel', { has: page.locator('.maplibregl-map') });
    const button = panel.locator('.rv-chart-toolbar .rv-fullscreen-btn');
    await button.waitFor();
    // The panel's own toolbar carries it; the map draws no second one.
    await expect(panel.locator('.maplibregl-ctrl .rv-fullscreen-btn')).toHaveCount(0);
    await expect(button).toHaveAttribute('aria-pressed', 'false');
    await expect(button).toHaveAccessibleName('Fullscreen');
    const gestures = () => page.evaluate(() => window.RV._allMaps[0].map.cooperativeGestures.isEnabled());
    expect(await gestures()).toBe(true);
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(button).toHaveAccessibleName('Exit fullscreen');
    await expect(page.locator('.chart-panel.rv-fullscreen')).toHaveCount(1);
    const layer = await page.locator('.chart-panel.rv-fullscreen').evaluate((el) => getComputedStyle(el).zIndex);
    expect(layer).toBe('290'); // --z-stage
    // The page keeps the panel's place while it is lifted out.
    await expect(page.locator('.rv-fullscreen-placeholder')).toHaveCount(1);
    expect(await gestures()).toBe(false);
    // Tab stays in the panel: what lies behind it is out of reach…
    for (let tabs = 0; tabs < 12; tabs++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => document.activeElement === document.body
        || !!document.activeElement.closest('.rv-fullscreen'))).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(button).toHaveAttribute('aria-pressed', 'false');
    // … and only while the panel is up.
    await expect(page.locator('[inert]')).toHaveCount(0);
    await expect(page.locator('.chart-panel.rv-fullscreen')).toHaveCount(0);
    await expect(page.locator('.rv-fullscreen-placeholder')).toHaveCount(0);
    expect(await gestures()).toBe(true);
  });

  test('a fullscreen panel removed from the page gives the page back', async ({ page }) => {
    await stubData(page, fullData);
    await openSurface(page, 'dashboard');
    const panel = page.locator('.chart-panel', { has: page.locator('.rv-chart-toolbar .rv-fullscreen-btn') }).first();
    await panel.locator('.rv-fullscreen-btn').click();
    await expect(page.locator('[inert]').first()).toBeAttached();
    await expect(page.locator('body > [aria-live][inert]')).toHaveCount(0);
    await page.locator('.chart-panel.rv-fullscreen').evaluate((el) => el.remove());
    await expect(page.locator('[inert]')).toHaveCount(0);
  });

  test('chart toolbar controls keep their slots whatever order they arrive in', async ({ page }) => {
    await stubData(page, fullData);
    await openSurface(page, 'dashboard');
    const order = await page.evaluate(() => {
      const ns = window.RV;
      const panel = document.createElement('div');
      panel.className = 'chart-panel';
      panel.innerHTML = '<h3>Late chart</h3><div class="chart-container"></div>';
      document.body.appendChild(panel);
      const button = (name) => { const b = document.createElement('button'); b.textContent = name; return b; };
      // A lazily built panel: embed first, then fullscreen, then the exports.
      ns.addToChartToolbar(panel, 'embed', button('embed'));
      ns.addToChartToolbar(panel, 'fullscreen', button('fullscreen'));
      ns.addToChartToolbar(panel, 'export', [button('save'), button('csv')]);
      const bars = panel.querySelectorAll('.rv-chart-toolbar');
      const names = [...bars[0].children].map((b) => b.textContent);
      panel.remove();
      return { bars: bars.length, names };
    });
    expect(order).toEqual({ bars: 1, names: ['save', 'csv', 'embed', 'fullscreen'] });
  });

  test('a network says how to zoom on a plain scroll and zooms from its toolbar buttons', async ({ page }) => {
    await stubData(page, fullData);
    await openSurface(page, 'compare');
    await page.evaluate(async () => {
      const ns = window.RV;
      await ns.ensureLibs({ d3: true });
      const panel = document.createElement('div');
      panel.className = 'chart-panel';
      panel.id = 'zoom-panel';
      panel.innerHTML = '<h3>Network</h3><div class="chart-container" style="width:400px;height:280px"></div>';
      document.body.prepend(panel);
      const graph = ns.ForceGraph.create(panel.querySelector('.chart-container'), { nodes: [], categories: [], colorOf: () => '#336699' });
      graph.setGraph({ nodes: [{ id: '1', name: 'A', category: 0 }, { id: '2', name: 'B', category: 0 }], links: [{ source: '1', target: '2' }] });
      window.__zoomCalls = [];
      ns.attachToolbar(panel, {
        zoomBy: (f) => { window.__zoomCalls.push(f); graph.zoomBy(f); },
        resetView: () => { window.__zoomCalls.push('reset'); graph.resetView(); },
      }, { fullscreen: false });
    });
    const hint = page.locator('#zoom-panel .rv-graph-wheel-hint');
    const canvas = page.locator('#zoom-panel .rv-graph-canvas');
    await expect(hint).toHaveCSS('opacity', '0');
    await canvas.hover();
    await page.mouse.wheel(0, 120);
    await expect(hint).toHaveClass(/rv-graph-wheel-hint-on/);
    await expect(hint).not.toHaveClass(/rv-graph-wheel-hint-on/, { timeout: 3000 });

    await page.locator('#zoom-panel [data-action="zoom-in"]').click();
    await page.locator('#zoom-panel [data-action="zoom-out"]').click();
    await page.locator('#zoom-panel [data-action="zoom-reset"]').click();
    expect(await page.evaluate(() => window.__zoomCalls)).toEqual([1.5, 1 / 1.5, 'reset']);
  });

  test('an ECharts network leaves a plain scroll to the page and zooms with Ctrl or its buttons', async ({ page }) => {
    const names = ['Music', 'Dance', 'Ritual', 'Radio'];
    await stubData(page, (path) => (path.endsWith('/test.json') ? {
      totalItems: 3,
      chord: { nodes: names.map((name, i) => ({ name, value: 9 - i })), links: names.slice(1).map((name) => ({ source: 'Music', target: name, value: 2 })) },
    } : fullData(path)));
    await openSurface(page, 'dashboard');
    const panel = page.locator('.chart-panel', { has: page.locator('[data-chart="chord"]') });
    await panel.locator('canvas').first().waitFor();
    await page.evaluate(() => { document.body.style.minHeight = '3000px'; });
    const zoom = () => page.evaluate(() => window.echarts.getInstanceByDom(document.querySelector('[data-chart="chord"]')).getOption().series[0].zoom);
    const start = await zoom();
    await panel.locator('[data-chart]').hover();
    await page.mouse.wheel(0, 120);
    await expect(panel.locator('.rv-graph-wheel-hint')).toHaveClass(/rv-graph-wheel-hint-on/);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    expect(await zoom()).toBe(start);
    await panel.locator('[data-action="zoom-in"]').click();
    expect(await zoom()).toBeCloseTo(start * 1.5);
    await panel.locator('[data-action="zoom-reset"]').click();
    expect(await zoom()).toBe(start);
    await panel.locator('[data-chart]').hover();
    await page.keyboard.down('Control');
    await page.mouse.wheel(0, -120);
    await page.keyboard.up('Control');
    expect(await zoom()).toBeGreaterThan(start);
  });

  test('a block expands whole with its controls; Escape leaves the innermost surface first', async ({ page }) => {
    await stubData(page, fullData);
    await openSurface(page, 'semantic');
    const actions = page.locator('.semantic-map-block > .rv-embed-block-toolbar');
    await expect(actions.getByRole('button')).toHaveText(['Embed this', '']);
    const button = actions.locator('.rv-fullscreen-btn');
    await expect(button).toHaveAccessibleName('Fullscreen');
    // The block owns fullscreen: its chart panel does not get a second one.
    await expect(page.locator('.semantic-map-panel .rv-fullscreen-btn')).toHaveCount(0);
    await button.click();
    const block = page.locator('.semantic-map-block.rv-fullscreen');
    await expect(block).toHaveCount(1);
    await expect(block.locator('.semantic-map-toolbar')).toBeVisible();
    await expect(block.locator('.semantic-map-chart')).toBeVisible();
    // A surface opened inside the expanded block (a panel of the project
    // explorer) closes first; a second Escape leaves the block.
    await page.evaluate(() => {
      const panel = document.querySelector('.semantic-map-panel');
      panel.appendChild(window.RV.fullscreenButton(panel)).click();
    });
    await expect(page.locator('.rv-fullscreen')).toHaveCount(2);
    await page.keyboard.press('Escape');
    await expect(page.locator('.rv-fullscreen')).toHaveCount(1);
    await expect(block).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(page.locator('.rv-fullscreen')).toHaveCount(0);
    await expect(button).toHaveAttribute('aria-pressed', 'false');
  });

  test('map controls speak the page language', async ({ page }) => {
    await stubData(page, fullData);
    await openSurface(page, 'dashboard', { i18n: { mapZoomIn: 'Vergrößern', fullscreen: 'Vollbild' } });
    await expect(page.locator('.maplibregl-ctrl-zoom-in')).toHaveAttribute('title', 'Vergrößern');
    await expect(page.locator('.chart-panel .rv-fullscreen-btn').first()).toHaveAccessibleName('Vollbild');
    // One navigation preset everywhere: zoom in / out, no compass.
    await expect(page.locator('.maplibregl-ctrl-compass')).toHaveCount(0);
  });
});
