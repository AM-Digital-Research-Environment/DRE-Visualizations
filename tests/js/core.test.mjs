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

test('a chart built after the fill patterns were switched on starts with them', () => {
  const window = { RV: {} };
  vm.runInNewContext(read('charts.js'), { window, document: {}, requestAnimationFrame: () => {} });
  const ns = window.RV;
  const built = (flags) => {
    const options = [];
    ns.buildChart(() => ({ setOption: (o) => options.push(plain(o)), ...flags }));
    return options;
  };
  assert.deepEqual(built(), []);
  ns._decalEnabled = true;
  assert.deepEqual(built(), [{ aria: { enabled: true, decal: { show: true } } }]);
  assert.deepEqual(built({ _noDecal: true }), [], 'a network opts out');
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
function embedCore(clipboard = { writeText: () => Promise.resolve() }) {
  const document = fakeDocument();
  const timers = [];
  const window = { RV: {}, location: { origin: 'https://example.test' } };
  const context = {
    window, document, Intl, navigator: { clipboard },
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

test('a refused copy says so instead of "Copied"', async () => {
  const { ns, document } = embedCore({ writeText: () => Promise.reject(new Error('denied')) });
  const said = [];
  ns.announce = (message) => said.push(message);
  const create = document.createElement.bind(document);
  document.createElement = (tag) => Object.assign(create(tag), { select() {} });
  document.execCommand = () => false;
  const button = ns.makeEmbedButton({ src: '/e', title: 'Map', label: 'Embed this' });
  button.click();
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(said, ['The code could not be copied.']);
  assert.equal(button.querySelector('.rv-embed-label').textContent, 'Embed this');
  document.execCommand = () => true;
  await ns.copyToClipboard('x');   // the fallback worked: resolves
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

const FRENCH = {
  'No type': 'Aucun type', 'publications': 'publications', 'videos': 'vidéos', 'YouTube videos': 'Vidéos YouTube',
  'The {sources} have no language.': 'Sans langue\u00a0: {sources}.', '{n} counted.': '{n} comptées.', '{sources} count once.': '{sources} comptent une fois.',
};

test('a snapshot text is translated by its English, and stays English without a translation', () => {
  const { RV } = loadBase({ lang: 'fr', payloads: [{ snapshotText: FRENCH }] });
  assert.equal(RV.snapshotText('No type'), 'Aucun type');
  assert.equal(RV.snapshotText('Lagos'), 'Lagos');
  assert.equal(RV.snapshotText('constructor'), 'constructor', 'only the dictionary\'s own entries');
  assert.equal(RV.snapshotText(undefined), undefined);
  assert.equal(loadBase().RV.snapshotText('No type'), 'No type');
});

test('a composed description is rebuilt from its translated sentences, or left whole in English', () => {
  const { RV } = loadBase({ lang: 'fr', payloads: [{ snapshotText: FRENCH }] });
  const parts = [
    { text: '{sources} count once.', params: { sources: ['videos', 'publications'] } },
    { text: '{n} counted.', params: { n: 12000 } },
  ];
  assert.equal(RV.snapshotSentence([{ text: 'The {sources} have no language.', params: { sources: ['publications', 'YouTube videos'] } }], ''),
    'Sans langue\u00a0: publications et vidéos YouTube.', 'a name loses its capital inside a sentence');
  assert.equal(RV.snapshotSentence(parts, 'English'), `Vidéos et publications comptent une fois. ${new Intl.NumberFormat('fr').format(12000)} comptées.`);
  assert.equal(RV.snapshotSentence([...parts, { text: 'Unknown.' }], 'English'), 'English', 'never half translated');
  assert.equal(RV.snapshotSentence(undefined, 'No type'), 'Aucun type', 'a fixed description has no parts');
  assert.equal(loadBase().RV.snapshotSentence(parts, 'English'), 'English');
});

test('a dashboard\'s own names are translated in place; its records keep theirs', () => {
  const fresh = () => ({
    types: [{ name: 'No type', value: 2 }, { name: 'No type', value: 1, itemId: 7 }],
    sunburst: [{ name: 'Lagos', children: [{ name: 'No type', value: 1 }] }],
    stackedTimeline: { years: [2020], series: [{ name: 'No type', data: [1] }] },
    heatmap: { rows: ['No type', 'Text'], cols: ['No type'], data: [] },
    beeswarm: [{ category: 'No type', name: 'No type' }],
    contributorNetwork: { nodes: [{ name: 'No type' }], links: [{ source: 'No type' }] },
  });
  const load = (snapshotText) => {
    const window = loadBase({ lang: 'fr', payloads: [{ snapshotText }] });
    vm.runInNewContext(read('data.js'), { window, document: {}, Promise, AbortController }, { filename: 'asset/js/core/data.js' });
    return plain(window.RV.translateDashboard(fresh()));
  };
  assert.deepEqual(load({}), fresh(), 'untouched without translations');
  const data = load(FRENCH);
  assert.deepEqual(data.types.map((row) => row.name), ['Aucun type', 'No type']);
  assert.equal(data.sunburst[0].children[0].name, 'Aucun type');
  assert.equal(data.stackedTimeline.series[0].name, 'Aucun type');
  assert.deepEqual(data.heatmap, { rows: ['Aucun type', 'Text'], cols: ['No type'], data: [] });
  assert.deepEqual(data.beeswarm, [{ category: 'Aucun type', name: 'No type' }]);
  assert.deepEqual(data.contributorNetwork, fresh().contributorNetwork, 'names that links refer to are left alone');
});

test('ECharts writes months in the page language, and an English chart takes no options', () => {
  const optionsFor = (lang) => {
    const window = loadBase({ lang });
    let seen = null;
    const echarts = { init: (...args) => { seen = args; return { setOption() {} }; } };
    window.echarts = echarts;
    vm.runInNewContext(read('charts.js'), { window, echarts, document: {}, requestAnimationFrame: () => {} }, { filename: 'asset/js/core/charts.js' });
    Object.assign(window.RV, { _echartsTheme: {}, prefersReducedMotion: () => false, labelChart: () => '', observeResize() {} });
    window.RV.initChart({});
    return seen[2];
  };
  assert.equal(optionsFor('en'), undefined);
  assert.equal(optionsFor('en-GB'), undefined);
  const { time } = optionsFor('fr').locale;
  assert.equal(time.month[1], 'février');
  assert.equal(time.monthAbbr[7], 'août');
  assert.equal(time.dayOfWeek[0], 'dimanche');
  assert.deepEqual([time.month.length, time.dayOfWeekAbbr.length], [12, 7]);
});

test('percentages and labels take the page language\'s punctuation; English is as it was', () => {
  const english = loadBase().RV;
  assert.equal(english.formatPercent(12.5), '12.5%');
  assert.equal(english.COLON, ': ');
  assert.equal(loadBase({ lang: 'fr' }).RV.formatPercent(12.5), '12,5\u202f%'.replace('\u202f', new Intl.NumberFormat('fr', { style: 'percent' }).format(0.1).at(-2)));
});
