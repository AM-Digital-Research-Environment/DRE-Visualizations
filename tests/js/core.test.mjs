import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fakeDocument } from './fake-dom.mjs';

// The shared core's own sources (asset/js/core/*.js), each run in a sandbox:
// the served dashboard-core.js is their concatenation.
const read = (name) => readFileSync(new URL(`../../asset/js/core/${name}`, import.meta.url), 'utf8');
const BASE = read('base.js');
const LIBS = read('libs.js');
/** A sandbox value as a plain object: objects made in a vm context have that context's prototypes. */
const plain = (value) => JSON.parse(JSON.stringify(value));

/** base.js in a page whose head carries `payloads` as rv-config JSON elements. */
function loadBase({ lang = 'en', payloads = [], window: extra = {} } = {}) {
  const nodes = payloads.map((payload, i) => ({ id: `rv-config-${i + 1}`, textContent: typeof payload === 'string' ? payload : JSON.stringify(payload) }));
  const window = { RV: {}, ...extra };
  const document = {
    documentElement: { lang },
    querySelectorAll: (selector) => (selector.includes('rv-config-') ? nodes : []),
  };
  vm.runInNewContext(BASE, { window, document, navigator: {}, Intl }, { filename: 'asset/js/core/base.js' });
  return window;
}

test('page configuration: payloads merge in document order, the first value for a key winning', () => {
  const window = loadBase({
    payloads: [
      { dataBase: '/s/a/dre-data/', i18n: { hello: 'Bonjour' }, mapConfig: { lightStyle: '/light' } },
      { libs: { echarts: '/e1.js' } },
      'not json',
      { dataBase: '/s/b/dre-data/', libs: { echarts: '/e2.js', d3: ['/q.js', '/f.js'] }, i18n: { hello: 'Hi', bye: 'Ciao' } },
    ],
  });
  assert.equal(window.RV_DATA_BASE, '/s/a/dre-data/');
  assert.deepEqual(plain(window.RV_LIBS), { echarts: '/e1.js', d3: ['/q.js', '/f.js'] });
  assert.deepEqual(plain(window.RV_I18N), { hello: 'Bonjour', bye: 'Ciao' });
  assert.deepEqual(plain(window.RV_MAP_CONFIG), { lightStyle: '/light' });
  assert.equal(window.RV.t('hello', 'Hello'), 'Bonjour');
  assert.equal(window.RV.t('missing', 'Fallback'), 'Fallback');
});

test('page configuration: globals another script set first are kept (DRE Search, item-set photo views)', () => {
  const window = loadBase({ payloads: [{ libs: { maplibre: '/ours.js' } }], window: { RV_LIBS: { maplibre: '/theirs.js' } } });
  assert.equal(window.RV_LIBS.maplibre, '/theirs.js');
});

test('fill replaces known placeholders and leaves unknown ones for the reader to see', () => {
  const { RV } = loadBase();
  assert.equal(RV.fill('in {country}, {year}', { country: 'Benin', year: 2020 }), 'in Benin, 2020');
  assert.equal(RV.fill('{a} and {b}', { a: 1 }), '1 and {b}');
});

test('plural picks the translated form for the page locale and formats the count', () => {
  const en = loadBase({ payloads: [{ i18n: { memberOne: 'member', memberOther: 'members' } }] }).RV;
  assert.equal(en.plural(1, 'member', 'Member', 'Members', true), '1 member');
  assert.equal(en.plural(1234, 'member', 'Member', 'Members', true), '1,234 members');
  assert.equal(en.plural(0, 'member', 'Member', 'Members', false), 'members');
  // French is singular at zero; the English fallback follows the same rule.
  assert.equal(loadBase({ lang: 'fr' }).RV.plural(0, 'item', 'élément', 'éléments', false), 'élément');
});

test('numbers follow the page language, never the browser', () => {
  assert.equal(loadBase({ lang: 'de' }).RV.formatNumber(1234567), '1.234.567');
  assert.equal(loadBase({ lang: 'en' }).RV.formatNumber(1234567), '1,234,567');
  assert.equal(loadBase().RV.formatNumber('n/a'), 'n/a');
});

test('escapeHtml neutralises markup, truncateLabel and fold behave', () => {
  const { RV } = loadBase();
  assert.equal(RV.escapeHtml('<img src=x onerror="a()">&\''), '&lt;img src=x onerror=&quot;a()&quot;&gt;&amp;&#39;');
  assert.equal(RV.escapeHtml(null), '');
  assert.equal(RV.truncateLabel('Université Joseph Ki-Zerbo', 10), 'Université…');
  assert.equal(RV.truncateLabel('', 5), '');
  assert.equal(RV.fold('Côte d’Ivoire LAÏCITÉ'), 'cote d’ivoire laicite');
});

/** libs.js against a fake head whose scripts load when `settle(src)` says so. */
function loadLibs(libs, window = {}) {
  const appended = [];
  const head = {
    querySelector: () => null,
    appendChild(node) { appended.push(node); node.parentNode = head; },
    removeChild(node) { appended.splice(appended.indexOf(node), 1); },
  };
  const document = {
    head,
    readyState: 'complete',
    createElement: (tag) => ({ tag, dataset: {}, set src(value) { this._src = value; }, get src() { return this._src; } }),
  };
  const win = { RV: {}, RV_LIBS: libs, ...window };
  vm.runInNewContext(LIBS, { window: win, document }, { filename: 'asset/js/core/libs.js' });
  return { ns: win.RV, appended, win };
}
const tick = () => new Promise((resolve) => setImmediate(resolve));

test('ensureLibs runs the d3 stack in order, one file after the other', async () => {
  const d3 = ['/d3-quadtree.js', '/d3-dispatch.js', '/d3-timer.js', '/d3-force.js'];
  const { ns, appended } = loadLibs({ d3 });
  const done = ns.ensureLibs({ d3: true });
  for (let i = 0; i < d3.length; i++) {
    await tick();
    assert.deepEqual(plain(appended.map((s) => s.src)), d3.slice(0, i + 1), 'the next file waits for the previous one');
    appended[i].onload();
  }
  await done;
});

test('ensureLibs resolves at once for a library already on the page, and loads the word cloud after ECharts', async () => {
  const { ns, appended } = loadLibs({ echarts: '/echarts.js', wordcloud: '/wordcloud.js' }, { echarts: {} });
  const done = ns.ensureLibs({ wordcloud: true });
  await tick();
  assert.deepEqual(plain(appended.map((s) => s.src)), ['/wordcloud.js']);
  appended[0].onload();
  await done;
  assert.equal(ns._wordcloudLoaded, true);
});

test('a failed library is forgotten, so "Try again" fetches it afresh', async () => {
  const { ns, appended } = loadLibs({ echarts: '/echarts.js' });
  const first = ns.ensureLibs({ echarts: true });
  await tick();
  appended[0].onerror(new Error('offline'));
  await assert.rejects(first);
  assert.equal(appended.length, 0, 'the dead tag is removed');
  const second = ns.ensureLibs({ echarts: true });
  await tick();
  assert.equal(appended.length, 1, 'a new tag is injected');
  appended[0].onload();
  await second;
});

test('a rebuilt chart is named again, not left to ECharts’ generic summary', () => {
  const window = { RV: {} };
  vm.runInNewContext(read('charts.js'), { window, document: {}, requestAnimationFrame: () => {} },
    { filename: 'asset/js/core/charts.js' });
  const ns = window.RV;
  const attrs = { 'aria-label': 'Items by year: one bar per year' };
  const el = { removeAttribute: (name) => { delete attrs[name]; } };
  const seen = [];
  const build = () => {
    seen.push(attrs['aria-label']);
    let disposed = false;
    return { setOption() {}, getDom: () => el, isDisposed: () => disposed, dispose() { disposed = true; } };
  };
  ns.buildChart(build)._rvRebuild();
  assert.deepEqual(seen, ['Items by year: one bar per year', undefined],
    'the rebuild meets an unnamed container, so ns.labelChart names it and sets the description');
});

test('charts resizing in the same frame are all resized, not only the first callback\'s', () => {
  let observer = null;
  const frames = [];
  const window = {
    RV: {},
    ResizeObserver: class { constructor(callback) { observer = callback; } observe() {} unobserve() {} },
  };
  const resized = [];
  const echarts = {
    getInstanceByDom: (el) => ({ isDisposed: () => false, resize: () => resized.push(el.name) }),
  };
  window.echarts = echarts;
  vm.runInNewContext(read('charts.js'), { window, echarts, document: {}, requestAnimationFrame: (fn) => frames.push(fn) },
    { filename: 'asset/js/core/charts.js' });
  const [a, b, c] = ['a', 'b', 'c'].map((name) => ({ name }));
  [a, b, c].forEach((el) => window.RV.observeResize(el));
  observer([{ target: a }]);
  observer([{ target: b }, { target: a }]);
  observer([{ target: c }]);
  assert.equal(frames.length, 1, 'one frame for every callback before it runs');
  frames.shift()();
  assert.deepEqual(resized, ['a', 'b', 'c'], 'each chart once');
  observer([{ target: b }]);
  assert.equal(frames.length, 1, 'a later change queues a new frame');
  frames.shift()();
  assert.deepEqual(resized, ['a', 'b', 'c', 'b']);
});

test('a failed countries download is forgotten, so "Try again" fetches it afresh', async () => {
  const window = { RV: { moduleAsset: (path) => '/modules/DreVisualizations/asset/' + path } };
  const answers = [() => Promise.reject(new Error('offline')), () => Promise.resolve({ ok: true, json: () => ({ type: 'FeatureCollection' }) })];
  let fetches = 0;
  vm.runInNewContext(read('maps.js'), { window, document: { addEventListener() {} }, fetch: () => answers[fetches++]() },
    { filename: 'asset/js/core/maps.js' });
  const shading = window.RV.countryShading;
  await assert.rejects(shading.load(), /offline/);
  const data = await shading.load();
  assert.equal(data.type, 'FeatureCollection');
  assert.equal(fetches, 2);
  await shading.load();
  assert.equal(fetches, 2, 'a success stays cached');
});

/** core/base.js and core/embed.js on a fake DOM, with timers held for the test to run. */
function embedCore() {
  const document = fakeDocument();
  const timers = [];
  const window = { RV: {}, location: { origin: 'https://example.test' } };
  const context = {
    window, document, Intl, navigator: { clipboard: { writeText: () => Promise.resolve() } },
    setTimeout: (fn) => timers.push(fn), clearTimeout() {},
  };
  vm.createContext(context);
  for (const name of ['base.js', 'embed.js']) vm.runInContext(read(name), context, { filename: `asset/js/core/${name}` });
  const ns = window.RV;
  ns.ICONS = { embed: '<path/>', check: '<path/>' };
  ns.announce = () => {};
  return { ns, document, timers };
}

test('after "Copied", a labelled embed button keeps its visible text as its name', async () => {
  const { ns, timers } = embedCore();
  const labelled = ns.makeEmbedButton({ src: '/e', title: 'Map', label: 'Embed this' });
  const iconOnly = ns.makeEmbedButton({ src: '/e', title: 'Map' });
  for (const button of [labelled, iconOnly]) button.click();
  await tick();
  assert.equal(labelled.querySelector('.rv-embed-label').textContent, 'Copied');
  timers.splice(0).forEach((run) => run());
  assert.equal(labelled.hasAttribute('aria-label'), false, 'no aria-label overrides the visible "Embed this"');
  assert.equal(labelled.querySelector('.rv-embed-label').textContent, 'Embed this');
  assert.equal(iconOnly.getAttribute('aria-label'), 'Copy the code to put this on another website');
});

test('links join onto any site base the router gives: /s/<slug>, a host root, another host', () => {
  const { ns } = embedCore();
  assert.equal(ns.itemUrl('/s/amira', 5), '/s/amira/item/5');
  assert.equal(ns.itemUrl('/', 5), '/item/5', 'a site at the root of its host is "/", never "//item/5"');
  assert.equal(ns.itemUrl('https://wm2w.example/', 5), 'https://wm2w.example/item/5');
  assert.equal(ns.siteUrl('/omeka/amira', '/page/about'), '/omeka/amira/page/about');
  assert.equal(ns.embedUrl('/s/amira', 'semantic-map'), 'https://example.test/s/amira/dre-embed/semantic-map');
  assert.equal(ns.embedUrl('/', 'dashboard', 'map'), 'https://example.test/dre-embed/dashboard/map');
  assert.equal(ns.embedUrl('https://wm2w.example/', 'dashboard'), 'https://wm2w.example/dre-embed/dashboard',
    'an absolute base keeps its own origin');
});

test('the block actions are a named toolbar', () => {
  const { ns, document } = embedCore();
  ns.fullscreenButton = () => document.createElement('button');
  const wrap = document.body.appendChild(document.createElement('div'));
  wrap.className = 'resource-vis-block';
  const host = wrap.appendChild(document.createElement('div'));
  host.setAttribute('data-embed-slug', 'semantic-map');
  document.querySelectorAll = () => [host];
  ns.setupBlockEmbedButtons();
  const bar = wrap.querySelector('.rv-embed-block-toolbar');
  assert.equal(bar.getAttribute('role'), 'toolbar');
  assert.equal(bar.getAttribute('aria-label'), 'Visualisation actions');
});
