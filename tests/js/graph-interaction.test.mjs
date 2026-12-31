/**
 * How the graphs and the point maps answer a reader: the force graph's pointer,
 * wheel and category toggles (graph-force.js), the Entity Network's search box
 * and press target (entity-graph-ui.js), and what the similarity maps open on
 * and search (point-map.js, point-map-controls.js). Each file runs in a node:vm sandbox on the fake DOM.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fakeDocument } from './fake-dom.mjs';

const read = (file) => readFileSync(new URL(`../../asset/${file}`, import.meta.url), 'utf8');
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function sandbox(files, stubs = {}) {
  const document = fakeDocument();
  const window = { RV: {}, RV_I18N: {}, document, addEventListener() {}, removeEventListener() {},
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) };
  const context = vm.createContext({
    window, document, console, Intl, performance, setTimeout, clearTimeout, setInterval, clearInterval,
    navigator: { platform: 'Win32' },
    requestAnimationFrame: (callback) => setTimeout(callback, 0), cancelAnimationFrame() {},
    ResizeObserver: class { observe() {} disconnect() {} },
  });
  vm.runInContext(read('js/core/base.js'), context, { filename: 'base.js' });
  Object.assign(window.RV, stubs);
  for (const file of files) vm.runInContext(read(`js/${file}`), context, { filename: file });
  return { ns: window.RV, window, document, context };
}

/* ------------------------------------------------------------------ */
/*  Force graph                                                        */
/* ------------------------------------------------------------------ */

/** A graph of three nodes, one per category, a – b and a – c linked. */
async function forceGraph() {
  const view = { x: 0, y: 0, k: 1 };
  const factors = [];
  let scene = null;
  const { ns, context, document } = sandbox([], {
    COLORS: [], THEME: {}, prefersReducedMotion: () => true, trackRenderer: () => () => {}, ensureLibs: () => Promise.resolve(),
    graphStep: () => null,
    GraphCanvas: {
      create: () => ({
        view, resize: () => true, width: () => 600, height: () => 400, isUserAdjusted: () => false, fit() {},
        paint: (next) => { scene = next; }, nodeAt: () => null, linkAt: () => null, toWorld: (x, y) => ({ x, y }),
        zoomAt: (x, y, factor) => { factors.push(factor); return true; },
      }),
    },
  });
  ns.loadingIndicator = () => ns.el('div');
  for (const lib of ['quadtree', 'dispatch', 'timer', 'force']) {
    vm.runInContext(`(function (self) { ${read(`vendor/d3-${lib}.min.js`)} }).call(globalThis, globalThis);`, context);
  }
  context.window.d3 = context.d3;
  vm.runInContext(read('js/graph-force.js'), context, { filename: 'graph-force.js' });
  const container = document.body.appendChild(document.createElement('div'));
  const graph = ns.ForceGraph.create(container, {
    nodes: [{ id: 'a', name: 'A', category: 0, isCenter: true }, { id: 'b', name: 'B', category: 1 }, { id: 'c', name: 'C', category: 2 }],
    categories: [{ name: 'x' }, { name: 'y' }, { name: 'z' }], colorOf: () => '#000',
  });
  graph.setGraph({ nodes: [{ id: 'a' }, { id: 'b' }, { id: 'c' }], links: [{ source: 'a', target: 'b' }, { source: 'a', target: 'c' }] });
  await wait(30);
  const canvas = container.querySelector('canvas');
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0 });
  canvas.setPointerCapture = () => {};
  return { graph, canvas, factors, scene: () => scene, container };
}

test('hiding the selected node\'s type drops the selection and closes its card', async () => {
  const { graph } = await forceGraph();
  const shown = [];
  graph.onSelect((node) => shown.push(node && node.id));
  graph.select('b');
  graph.toggleCategory(2, false);
  assert.equal(graph.selected().id, 'b', 'hiding another type leaves it');
  graph.toggleCategory(1, false);
  assert.equal(graph.selected(), null);
  assert.deepEqual(shown, ['b', null], 'the card is told');
  graph.destroy();
});

test('the wheel zooms by the distance scrolled: a mouse notch 12%, a trackpad a little at a time', async () => {
  const { graph, canvas, factors } = await forceGraph();
  const wheel = (deltaY, deltaMode = 0) => {
    canvas.dispatch('wheel', { ctrlKey: true, deltaY, deltaMode, clientX: 0, clientY: 0 });
    return factors.at(-1);
  };
  assert.equal(wheel(-100), 1.12);
  assert.equal(wheel(100), 1 / 1.12);
  assert.equal(wheel(-3, 1), 1.12, 'a notch counted in lines');
  assert.ok(wheel(-1) > 1 && wheel(-1) < 1.02, 'one pixel of a pinch');
  graph.destroy();
});

test('only the primary button presses the graph', async () => {
  const { graph, canvas } = await forceGraph();
  let focused = 0;
  canvas.focus = () => { focused++; };
  canvas.dispatch('pointerdown', { button: 2, pointerId: 1, clientX: 5, clientY: 5 });
  canvas.dispatch('pointerdown', { button: 1, pointerId: 1, clientX: 5, clientY: 5 });
  assert.equal(focused, 0);
  canvas.dispatch('pointerdown', { button: 0, pointerId: 1, clientX: 5, clientY: 5 });
  assert.equal(focused, 1);
  graph.destroy();
});

test('the detail card keeps its type in ink, beside a swatch that follows the theme', () => {
  const { ns, document } = sandbox(['graph-chrome.js'], { ICONS: {}, iconButton: () => document.createElement('button') });
  let themed = null;
  let selected = 'x';
  let colour = '#light';
  const card = ns.graphChrome.buildDetailCard(
    { adjacency: () => [], onTheme: (callback) => { themed = callback; }, select: (node) => { selected = node; card.show(null); } },
    { typeLabel: () => 'Person', typeColor: () => colour, metaRows: () => [], url: () => null, openLabel: 'Open' });
  const stage = document.body.appendChild(ns.el('div'));
  const canvas = stage.appendChild(ns.el('canvas'));
  stage.appendChild(card.el);
  card.show({ name: 'Ama', data: {} });
  const type = card.el.querySelector('.rv-kg-card-type');
  const swatch = type.querySelector('.rv-kg-legend-swatch');
  assert.equal(type.style.color, undefined);
  assert.equal(swatch.style.background, '#light');
  colour = '#dark';
  themed();
  assert.equal(swatch.style.background, '#dark');
  card.el.querySelector('.rv-kg-card-close').click();
  assert.equal(selected, null);
  assert.equal(document.activeElement, canvas, 'closing hands focus back to the graph');
});

/* ------------------------------------------------------------------ */
/*  Entity Network                                                     */
/* ------------------------------------------------------------------ */

test('a closed result list ignores Enter, and an arrow key opens it again', () => {
  const { ns } = sandbox(['entity-graph-ui.js'], { ICONS: {} });
  const wrap = ns.el('div');
  const input = wrap.appendChild(ns.el('input'));
  const results = wrap.appendChild(ns.el('div'));
  const hits = ['one', 'two'].map((name) => results.appendChild(ns.el('div', 'hit', name)));
  const picked = [];
  let keys = null;
  keys = ns.egUI.wireSearchKeys(input, results, {
    hits: () => hits,
    onPick: (hit) => picked.push(hit.textContent),
    onOpen: () => { results.hidden = false; keys.sync(); },
    onClose: () => { results.hidden = true; },
  });
  keys.sync();
  input.dispatch('keydown', { key: 'Escape' });
  assert.equal(input.getAttribute('aria-expanded'), 'false');
  assert.equal(input.dispatch('keydown', { key: 'Enter' }).defaultPrevented, false);
  assert.deepEqual(picked, []);

  input.dispatch('keydown', { key: 'ArrowDown' });
  assert.equal(input.getAttribute('aria-expanded'), 'true');
  assert.equal(hits[0].getAttribute('aria-selected'), 'true');
  input.dispatch('keydown', { key: 'Enter' });
  assert.deepEqual(picked, ['one']);

  keys.sync();
  input.dispatch('keydown', { key: 'ArrowUp' });
  assert.equal(hits[1].getAttribute('aria-selected'), 'true', 'up from the box starts at the last hit');
});

test('a press takes the node nearest to it, within reach', () => {
  const { ns } = sandbox(['entity-graph-ui.js'], { ICONS: {} });
  const nodes = [{ i: 4, x: 10, y: 10, r: 3 }, { i: 7, x: 30, y: 10, r: 8 }];
  const nearest = (x, reach) => ns.egUI.nearestNode({ x, y: 10 }, nodes, reach);
  assert.equal(nearest(10, 3), 4);
  assert.equal(nearest(18, 14), 7, 'measured from the edge: 5 px from one, 4 from the other');
  assert.equal(nearest(-3, 3), null, 'out of reach of a mouse');
  assert.equal(nearest(-3, 14), 4, 'but not of a finger');
});

test('an item location map that cannot load says so and offers another try', async () => {
  const said = [];
  let attempts = 0;
  const { ns, document } = sandbox(['core/async.js', 'item-location-map.js'], { COLORS: ['#0', '#1', '#2'], THEME: { accent: '#a' } });
  Object.assign(ns, {
    announce: (message) => said.push(message), attachPanelFullscreen() {},
    ensureLibs: () => { attempts++; return Promise.reject(new Error('offline')); },
  });
  const host = document.body.appendChild(document.createElement('div'));
  const quiet = console.error;
  console.error = () => {};
  try {
    ns.itemLocationMap.mount(host, { origins: [{ name: 'Kumasi', lat: 6.7, lon: -1.6, itemId: 1 }] }, '/s/test');
    await wait(5);
    assert.deepEqual(said, ['The map could not be loaded.']);
    host.querySelector('.rv-retry-btn').click();
    await wait(5);
    assert.equal(attempts, 2);
  } finally {
    console.error = quiet;
  }
});

/* ------------------------------------------------------------------ */
/*  Similarity maps                                                    */
/* ------------------------------------------------------------------ */

const spread = Array.from({ length: 200 }, (_, i) => i / 20);   // 0 … 9.95

test('a map with a few far outliers opens on the others; any other on everything', () => {
  const { ns } = sandbox(['point-map.js']);
  assert.equal(ns.pointMap.openingRange(spread), null);
  assert.equal(ns.pointMap.openingRange([5]), null);
  const [from, to] = ns.pointMap.openingRange([...spread, 80]);
  assert.ok(from <= 0.2 && to > 9.9 && to < 12, `${from} – ${to}`);

  // The live semantic map: no far outliers, but most points in a small core.
  const crowded = Array.from({ length: 401 }, (_, i) => 10 * ((i - 200) / 200) ** 5);
  const [left, right] = ns.pointMap.openingRange(crowded);
  assert.ok(left > -7 && right < 7, `${left} – ${right}`);

  const points = [...spread, 80].map((x) => ({ x, y: x === 80 ? 5 : x }));
  const fresh = { getOption: () => null };
  const [x, y] = ns.pointMap.dataZoom(points, fresh);
  assert.equal(x.endValue, to);
  assert.equal(y.startValue, undefined);
  assert.equal(x.moveOnMouseMove, true);
  // Whatever redraws the chart keeps the window its reader moved to.
  const moved = { getOption: () => ({ dataZoom: [{ start: 10, end: 30 }, { start: 0, end: 100 }] }) };
  const [kept, whole] = ns.pointMap.dataZoom(points, moved);
  assert.deepEqual([kept.start, kept.end, kept.startValue, whole.start, whole.end], [10, 30, undefined, 0, 100]);
});

test('on a touch screen one finger scrolls the page past the map, except in fullscreen', () => {
  const { ns, window, document } = sandbox(['point-map.js']);
  window.matchMedia = () => ({ matches: true });
  const surface = document.body.appendChild(document.createElement('div'));
  const chart = surface.appendChild(document.createElement('div'));
  const moves = () => {
    const [zoom] = ns.pointMap.dataZoom([], { getOption: () => null, getDom: () => chart });
    // ECharts cancels the touch by the second option, whatever the first says.
    assert.equal(zoom.preventDefaultMouseMove, zoom.moveOnMouseMove);
    return zoom.moveOnMouseMove;
  };
  assert.equal(moves(), false);
  surface.classList.add('rv-fullscreen');
  assert.equal(moves(), true);
});

test('choosing a point outside the window shows everything', () => {
  const { ns } = sandbox(['point-map.js', 'point-map-controls.js']);
  const actions = [];
  const chart = {
    getOption: () => ({ dataZoom: [{ startValue: 0, endValue: 10 }, { startValue: 0, endValue: 10 }] }),
    dispatchAction: (action) => actions.push([action.dataZoomIndex, action.start, action.end]),
  };
  ns.pointMap.reveal(chart, { x: 4, y: 9 });
  assert.deepEqual(actions, []);
  ns.pointMap.reveal(chart, { x: 4, y: 12 });
  assert.deepEqual(actions, [[0, 0, 100], [1, 0, 100]]);
});

test('a map keeps its controls when a dashboard on the same page loads the shared part again', () => {
  const { ns } = sandbox(['point-map.js', 'point-map-controls.js', 'point-map.js']);
  for (const name of ['dataZoom', 'followFullscreen', 'reveal', 'hint', 'search']) assert.equal(typeof ns.pointMap[name], 'function', name);
});

test('the title search ignores accents, says how many match and closes on Escape and on leaving', async () => {
  const said = [];
  const { ns, document } = sandbox(['point-map.js', 'point-map-controls.js'], { announce: (message) => said.push(message), formatNumber: String });
  const items = Array.from({ length: 11 }, (_, i) => ({ title: `Côte d’Ivoire ${i + 1}` }));
  const picked = [];
  const box = ns.pointMap.search({
    label: 'Find', empty: 'None.', items, title: (item) => item.title, meta: () => 'Book', onPick: (item) => picked.push(item.title),
  });
  document.body.appendChild(box);
  box.contains = (node) => node === input || node.tagName === 'BUTTON';
  const input = box.querySelector('input');
  const results = box.querySelector('ul');
  const type = (value) => { input.value = value; input.dispatch('input'); };
  type('cote');
  assert.equal(results.querySelectorAll('button').length, 8);
  assert.equal(results.children.at(-1).textContent, 'Showing 8 of 11. Search to narrow the list.');
  await wait(550);
  assert.deepEqual(said, ['11 results found']);

  let stopped = false;
  box.dispatch('keydown', { key: 'Escape', stopPropagation() { stopped = true; } });
  assert.equal(results.hidden, true);
  assert.ok(stopped, 'fullscreen stays open');
  assert.equal(document.activeElement, input);

  type('cote');
  box.dispatch('focusout', { relatedTarget: null });
  assert.equal(results.hidden, true);

  type('ivoire 2');
  results.querySelector('button').click();
  assert.deepEqual(picked, ['Côte d’Ivoire 2']);
  assert.equal(results.hidden, true);
});
