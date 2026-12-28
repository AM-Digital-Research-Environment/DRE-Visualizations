/**
 * A live light/dark switch repaints every visualisation (DRE-theme's
 * contract): ns.refresh() re-reads the tokens IN PLACE (ns.THEME, ns.COLORS)
 * and then rebuilds each map, re-runs each chart builder registered through
 * ns.buildChart and calls each renderer's redraw. These tests switch the
 * palette the same way and check that what a surface painted outside that
 * path — a legend, a key, a colour computed once — follows.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fakeDocument } from './fake-dom.mjs';

const flush = () => new Promise((resolve) => setImmediate(resolve));
const LIGHT = ['#l0', '#l1', '#l2', '#l3', '#l4', '#l5', '#l6', '#l7', '#l8', '#l9'];
const DARK = ['#d0', '#d1', '#d2', '#d3', '#d4', '#d5', '#d6', '#d7', '#d8', '#d9'];

/** core/base.js plus `files` in one sandbox, with a light palette and theme. */
function sandbox(globals = {}) {
  const document = fakeDocument();
  const window = { RV: {}, RV_I18N: {}, document };
  const context = { window, document, navigator: {}, Intl, console, setTimeout, clearTimeout, ...globals };
  vm.createContext(context);
  const run = (file) => vm.runInContext(readFileSync(new URL(`../../asset/js/${file}`, import.meta.url), 'utf8'),
    context, { filename: file });
  run('core/base.js');
  const ns = window.RV;
  ns.COLORS = LIGHT.slice();
  ns.THEME = { accent: '#accent-light', muted: '#muted', text: '#text', fontSize: 12 };
  ns.HALO = [];
  return { ns, document, context, run };
}

/** What ns.readTheme() does to the palette and the accent on a switch to dark. */
function switchToDark(ns) {
  ns.COLORS.length = 0;
  ns.COLORS.push(...DARK);
  ns.THEME.accent = '#accent-dark';
}

class Marker {
  setLngLat() { return this; }
  addTo() { return this; }
  setPopup() { return this; }
  remove() {}
}

test('the cluster map recolours its markers and legend when the theme rebuilds it', () => {
  const { ns, document, run } = sandbox({ maplibregl: { Marker } });
  run('dashboard-charts-cluster-map.js');
  const tracked = [];
  Object.assign(ns, {
    initMap: () => ({ resize() {} }),
    trackMap: (map, rebuild) => tracked.push(rebuild),
    mapPopup: () => ({ setHTML() { return this; } }),
    fitToPoints() {},
  });
  const panel = document.body.appendChild(document.createElement('section'));
  panel.className = 'chart-panel';
  const el = panel.appendChild(document.createElement('div'));
  ns.charts.buildClusterMap(el, {
    categories: [{ key: 'amrc', label: 'AMRC' }, { key: 'partner', label: 'Partner' }],
    points: [{ category: 'amrc', latitude: 1, longitude: 2, label: 'Bayreuth' }],
  });
  const dots = () => panel.querySelectorAll('.rv-cluster-legend__item').map((btn) => btn.innerHTML.match(/background:([^"]+)"/)[1]);
  // The markers the rebuild below creates.
  const markers = [];
  document.createElement = ((create) => (tag) => {
    const node = create(tag);
    markers.push(node);
    return node;
  })(document.createElement);
  assert.deepEqual(dots(), ['#l0', '#l3']);

  switchToDark(ns);
  tracked.at(-1)();
  assert.equal(panel.querySelectorAll('.rv-cluster-legend').length, 1, 'the stale legend is replaced');
  assert.deepEqual(dots(), ['#d0', '#d3']);
  const marker = markers.find((node) => node.classList.contains('rv-cluster-marker'));
  assert.equal(marker.style['--rv-marker-color'], '#d0', 'the rebuilt markers take the new colour too');
});

test('the item location map repaints its legend dots with the markers', async () => {
  const { ns, document, run } = sandbox({ maplibregl: { Marker } });
  run('item-location-map.js');
  const tracked = [];
  const named = [];
  Object.assign(ns, {
    createMap: () => ({ addControl() {}, on(event, cb) { if (event === 'load') cb(); } }),
    navControl: () => ({}),
    getBasemapStyle: () => ({}),
    getMapAttributionOptions: () => ({}),
    mapPopup: () => ({ setHTML() { return this; } }),
    itemUrl: (base, id) => `${base}/item/${id}`,
    fitToPoints() {},
    nameMarker: (marker, label) => { named.push(label); return marker; },
    trackMap: (map, rebuild) => tracked.push(rebuild),
    attachPanelFullscreen() {},
    loadingIndicator: () => document.createElement('div'),
    ensureLibs: () => Promise.resolve(),
  });
  const host = document.body.appendChild(document.createElement('div'));
  ns.itemLocationMap.mount(host, {
    origins: [{ name: 'Kumasi', lat: 6.7, lon: -1.6, itemId: 1 }],
    current: [{ name: 'Bayreuth', lat: 49.9, lon: 11.6, itemId: 2 }],
  }, '/s/test');
  await flush();
  const dots = () => host.querySelectorAll('.rv-legend-dot').map((dot) => dot.style.background);
  assert.deepEqual(dots(), ['#accent-light', '#l2']);
  assert.deepEqual(named, ['Kumasi', 'Bayreuth'], 'each origin and current-location marker is named for screen readers');

  switchToDark(ns);
  tracked.at(-1)();
  assert.deepEqual(dots(), ['#accent-dark', '#d2']);
});

test('the co-authorship network updates its edge colours before ForceGraph paints synchronously', () => {
  const paints = [];
  const rafCalls = [];
  const tracked = [];
  const sim = {
    randomSource() { return this; },
    velocityDecay() { return this; },
    alphaDecay() { return this; },
    force() { return this; },
    stop() { return this; },
    on() { return this; },
    tick() { return this; },
    alpha() { return this; },
    restart() { return this; },
  };
  const d3 = {
    forceSimulation: () => sim,
    forceLink: () => ({ id() { return this; }, distance() { return this; }, strength() { return this; } }),
    forceManyBody: () => ({ strength() { return this; }, distanceMax() { return this; } }),
    forceCollide: () => ({ radius() { return this; }, strength() { return this; }, iterations() { return this; } }),
    forceX: () => ({ strength() { return this; } }),
    forceY: () => ({ strength() { return this; } }),
  };
  const { ns, document, context, run } = sandbox({
    d3,
    requestAnimationFrame: (cb) => { rafCalls.push(cb); return rafCalls.length; },
    cancelAnimationFrame() {},
  });
  context.window.addEventListener = () => {};
  context.window.removeEventListener = () => {};
  ns.trackRenderer = (el, redraw) => { tracked.push(redraw); return () => {}; };
  ns.GraphCanvas = {
    create: () => ({
      resize() {},
      fit() {},
      width: () => 400,
      height: () => 300,
      isUserAdjusted: () => false,
      paint(scene) {
        paints.push([
          scene.linkColorOf({ data: { relation: 'coauthor' } }),
          scene.linkColorOf({ data: { relation: 'coeditor' } }),
        ]);
      },
      reset() {},
      zoomAt() {},
      toWorld: () => ({ x: 0, y: 0 }),
      hitNode: () => null,
      hitLink: () => null,
      exportPng: () => '',
    }),
  };
  const lines = [];
  ns.graphChrome = {
    buildDetailCard: () => ({ el: document.createElement('div'), show() {} }),
    buildLegend: () => ({ el: document.createElement('div'), recolour() {} }),
    buildLineLegend: (rows) => {
      const wrap = document.createElement('div');
      rows.forEach((row) => {
        const line = wrap.appendChild(document.createElement('span'));
        line.className = 'rv-map-legend-line';
        line.style.background = row.color;
        lines.push(line);
      });
      return wrap;
    },
    buildHint: () => document.createElement('p'),
    mountBelow() {},
  };
  run('graph-force.js');
  run('dashboard-charts-communities.js');
  const container = document.body.appendChild(document.createElement('div'));
  ns.charts.buildCommunities(container, {
    nodes: [{ name: 'A', community: 0, rank: 1 }, { name: 'B', community: 0, rank: 1 }, { name: 'C', community: 0, rank: 1 }],
    links: [{ source: 'A', target: 'B', value: 1, relation: 'coauthor' }, { source: 'B', target: 'C', value: 1, relation: 'coeditor' }],
  });
  assert.deepEqual(lines.map((line) => line.style.background), ['#l4', '#l9']);

  paints.length = 0;
  rafCalls.length = 0;
  switchToDark(ns);
  tracked.at(-1)();
  assert.deepEqual(lines.map((line) => line.style.background), ['#d4', '#d9']);
  assert.deepEqual(paints, [['#d4', '#d9']], 'the synchronous redraw paints the new edge colours on the first pass (needed for beforeprint)');
  assert.equal(rafCalls.length, 0, 'no second requestAnimationFrame repaint is scheduled');
});

test('the sibling sparkline rebuilds on a theme switch and is named for a screen reader', async () => {
  const options = [];
  const instances = [];
  const echarts = {
    init: (dom) => {
      let disposed = false;
      const chart = {
        setOption: (option) => options.push(option), getDom: () => dom, on() {},
        isDisposed: () => disposed, dispose: () => { disposed = true; },
      };
      instances.push(chart);
      return chart;
    },
    getInstanceByDom: () => null,
  };
  const { ns, document, context, run } = sandbox({ requestAnimationFrame() {}, echarts });
  context.window.echarts = echarts;
  run('core/charts.js');
  Object.assign(ns, {
    _echartsTheme: {},
    prefersReducedMotion: () => false,
    cssColor: (token, fallback) => fallback,
    ensureLibs: () => Promise.resolve(),
    mountWhenVisible: (el, mount) => mount(),
    fetchDataJson: () => Promise.resolve({ year: 2021, parents: [{ id: 7, name: 'Kinship', timeline: { 2020: 2, 2021: 5 } }] }),
  });
  const block = document.body.appendChild(document.createElement('div'));
  block.className = 'sibling-sparkline-block';
  const container = block.appendChild(document.createElement('div'));
  container.className = 'sibling-sparkline-container';
  container.dataset.itemId = '42';
  run('sibling-sparkline.js');
  for (let i = 0; i < 4; i++) await flush();

  const chartEl = container.querySelector('.sibling-sparkline-chart');
  assert.ok(chartEl, 'the sparkline is drawn');
  const name = 'Kinship: items per year. This item: 2021';
  assert.equal(chartEl.getAttribute('role'), 'img');
  assert.equal(chartEl.getAttribute('aria-label'), name);
  const first = options.find((option) => option.series);
  assert.equal(first.aria.enabled, true);
  assert.equal(first.aria.label.description, name, 'ECharts does not replace the name with its generic summary');
  assert.equal(first.series[0].lineStyle.color, '#accent-light');

  assert.equal(typeof instances[0]._rvRebuild, 'function', 'built through ns.buildChart');
  switchToDark(ns);
  instances[0]._rvRebuild();
  assert.ok(instances[0].isDisposed(), 'the old instance is disposed');
  assert.equal(options.filter((option) => option.series).at(-1).series[0].lineStyle.color, '#accent-dark');
  assert.equal(chartEl.getAttribute('aria-label'), name, 'named again after the rebuild');
});
