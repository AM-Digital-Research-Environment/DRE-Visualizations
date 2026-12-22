/**
 * The CSV download and the "Data table" disclosure of a chart come from one
 * source, ns.chartCsvRows (core/toolbar.js). Its generic walk of the ECharts
 * series suits bars and lines; for a chart whose data points are coordinates,
 * epoch times or one level of a hierarchy it wrote rows nobody could read
 * ("0.31 | -2.4", "1609459200000"), so those charts supply their own
 * `chart.csvRows`. These tests read what they supply, through
 * ns.chartCsvRows as the toolbar does.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fakeDocument } from './fake-dom.mjs';

const plain = (value) => JSON.parse(JSON.stringify(value));
const flush = () => new Promise((resolve) => setImmediate(resolve));

/** core/base.js + core/toolbar.js and `file`, with a stub ECharts instance per initChart. */
function load(file, extra = {}) {
  const document = fakeDocument();
  const window = { RV: {}, RV_I18N: {}, document };
  const echarts = { format: { encodeHTML: (s) => String(s) }, getInstanceByDom: () => null };
  const context = { window, document, echarts, navigator: {}, Intl, console, ...extra };
  vm.createContext(context);
  const run = (name) => vm.runInContext(readFileSync(new URL(`../../asset/js/${name}`, import.meta.url), 'utf8'),
    context, { filename: name });
  run('core/base.js');
  run('core/categories.js');
  run('core/toolbar.js');
  const ns = window.RV;
  const charts = [];
  Object.assign(ns, {
    THEME: { fontSize: 12 }, COLORS: ['#0', '#1', '#2'], truncateLabel: (s) => s,
    prefersReducedMotion: () => false, accentRamp: () => [],
    initChart: () => {
      const chart = {
        option: {}, setOption(o) { Object.assign(this.option, o); }, getOption() { return this.option; },
        on() {}, getZr: () => ({ on() {}, setCursorStyle() {} }), dispatchAction() {},
      };
      charts.push(chart);
      return chart;
    },
  });
  run(file);
  return { ns, document, charts, run };
}

test('the Gantt chart lists each project with its start and end days, top to bottom as drawn', () => {
  const { ns } = load('dashboard-charts-gantt.js');
  const chart = ns.charts.buildGantt({}, [
    { name: 'Kinship Across Borders', start: '2021-01-01', end: '2025-12-31', itemId: 303 },
    { name: 'Sound Archives', start: '2019-04-01', end: '2022-03-31', itemId: 304 },
  ]);
  assert.deepEqual(plain(ns.chartCsvRows(chart)), [
    ['Project', 'Start', 'End'],
    ['Kinship Across Borders', '2021-01-01', '2025-12-31'],
    ['Sound Archives', '2019-04-01', '2022-03-31'],
  ]);
});

// Years are text: a number in a data table is grouped, and 2018 read as "2,018".
test('the beeswarm lists each project by section with its start year and items', () => {
  const { ns } = load('dashboard-charts-beeswarm.js');
  const chart = ns.charts.buildBeeswarm({}, [
    { category: 'Affiliations', value: 2021, label: 'B', size: 4, itemId: 2 },
    { category: 'Arts', value: 2019, label: 'C', size: 9, itemId: 3 },
    { category: 'Affiliations', value: 2018, label: 'A', size: 1, itemId: 1 },
  ]);
  assert.deepEqual(plain(ns.chartCsvRows(chart)), [
    ['Section', 'Project', 'Start year', 'Items'],
    ['Affiliations', 'A', '2018', 1],
    ['Affiliations', 'B', '2021', 4],
    ['Arts', 'C', '2019', 9],
  ]);
});

const HIERARCHY = [
  { name: 'Article', children: [
    { name: 'English', value: 5, children: [{ name: 'Music', value: 3 }, { name: 'Dance', value: 2 }] },
    { name: 'French', value: 1 },
  ] },
  { name: 'Book', value: 2 },
];
const HIERARCHY_ROWS = [
  ['Level 1', 'Level 2', 'Level 3', 'Value'],
  ['Article', '', '', 6],
  ['Article', 'English', '', 5],
  ['Article', 'English', 'Music', 3],
  ['Article', 'English', 'Dance', 2],
  ['Article', 'French', '', 1],
  ['Book', '', '', 2],
];

test('the sunburst lists every ring segment with its whole path, a parent counting its children', () => {
  const { ns } = load('dashboard-charts-sunburst.js');
  assert.deepEqual(plain(ns.chartCsvRows(ns.charts.buildSunburst({}, HIERARCHY))), HIERARCHY_ROWS);
});

test('a sunburst of shared-out slices lists whole items, not the size of the slice', () => {
  const { ns } = load('dashboard-charts-sunburst.js');
  const data = [{ name: 'Article', items: 2, value: 2, children: [
    { name: 'English', items: 2, value: 1.5 }, { name: 'French', items: 1, value: 0.5 },
  ] }];
  const chart = ns.charts.buildSunburst({}, data);
  assert.deepEqual(plain(ns.chartCsvRows(chart)).slice(1), [['Article', '', 2], ['Article', 'English', 2], ['Article', 'French', 1]]);
  assert.equal(chart.option.tooltip.formatter({ name: 'French', value: 0.5, data: data[0].children[1] }), 'French: 1 item');
});

test('the treemap lists every box with its whole path', () => {
  const { ns } = load('dashboard-charts-treemap.js');
  assert.deepEqual(plain(ns.chartCsvRows(ns.charts.buildTreemap({}, HIERARCHY))), HIERARCHY_ROWS);
});

/** A chart container: its data key, and enough of an element for the zoom hint. */
const panelFor = (document, key) => {
  const el = document.createElement('div');
  el.setAttribute('data-chart', key);
  return el;
};

const LINKS = [{ source: 'Music', target: 'Dance', value: 3 }, { source: 'Dance', target: 'Ritual', value: 1 }];
const NODES = [{ name: 'Music', value: 3 }, { name: 'Dance', value: 4 }, { name: 'Ritual', value: 1 }];
const LINK_ROWS = [['Source', 'Target', 'Value'], ['Music', 'Dance', 3], ['Dance', 'Ritual', 1]];

test('flows and networks list their connections by the names at each end', () => {
  for (const [file, name] of [
    ['dashboard-charts-sankey.js', 'buildSankey'],
    ['dashboard-charts-chord.js', 'buildChord'],
    ['dashboard-charts-contributor-network.js', 'buildContributorNetwork'],
    ['dashboard-charts-contributor-network.js', 'buildAffiliationNetwork'],
    ['dashboard-collab-network.js', 'buildCollabNetwork'],
  ]) {
    const { ns, document } = load(file);
    Object.assign(ns, { zoomableGraph() {}, networkNodeSize: () => () => 10, entityColor: () => '#e' });
    const chart = ns.charts[name](panelFor(document, 'x'), { nodes: NODES, links: LINKS });
    assert.deepEqual(plain(ns.chartCsvRows(chart)), LINK_ROWS, name);
  }
});

test('the yearly subject network lists every year, and a subject keeps its colour through them', () => {
  const { ns, document } = load('dashboard-charts-chord.js');
  ns.zoomableGraph = () => {};
  vm.runInNewContext(readFileSync(new URL('../../asset/js/dashboard-charts-time-chord.js', import.meta.url), 'utf8'),
    { window: { RV: ns }, echarts: {} });
  const chart = ns.charts.buildTimeChord(panelFor(document, 'timeChord'), { years: [2019, 2020], buckets: [
    { year: 2019, nodes: NODES.slice(0, 2), links: LINKS.slice(0, 1) },
    { year: 2020, nodes: NODES.slice(1), links: LINKS.slice(1) },
  ] });
  assert.deepEqual(plain(ns.chartCsvRows(chart)), [
    ['Year', 'Source', 'Target', 'Value'], ['2019', 'Music', 'Dance', 3], ['2020', 'Dance', 'Ritual', 1],
  ]);
  const colour = (year) => chart.option.options[year].series[0].data.find((n) => n.name === 'Dance').itemStyle.color;
  assert.equal(colour(0), colour(1));
});

test('the box plot lists its five figures, and the profile an axis a row', () => {
  const box = load('dashboard-charts-boxplot.js').ns;
  assert.deepEqual(plain(box.chartCsvRows(box.charts.buildBoxplot({}, [{ name: 'Arts', values: [1, 5, 3, 2, 4] }]))),
    [['Category', 'min', 'Q1', 'median', 'Q3', 'max'], ['Arts', 1, 2, 3, 4, 5]]);
  const radar = load('dashboard-charts-radar.js').ns;
  const indicator = [{ name: 'items', max: 9 }, { name: 'span', max: 9 }];
  const rows = (series) => plain(radar.chartCsvRows(radar.charts.buildRadar({}, { indicator, series })));
  assert.deepEqual(rows([{ value: [4, 2] }]), [['Category', 'Value'], ['Items', 4], ['Year span', 2]]);
  assert.deepEqual(rows([{ name: 'Ada (A)', value: [4, 2] }, { name: 'Bo (B)', value: [1, 3] }]),
    [['Category', 'Ada (A)', 'Bo (B)'], ['Items', 4, 1], ['Year span', 2, 3]]);
});

test('the generic rows name no series the chart does not name, and keep a year as text', () => {
  const { ns } = load('core/base.js');
  const rows = (series) => plain(ns.chartCsvRows({ getOption: () => ({ xAxis: [{ data: [2018, 2019] }], series }) }));
  assert.deepEqual(rows([{ type: 'bar', name: 'series\u00000', data: [4, 5] }]), [['Category', 'Value'], ['2018', 4], ['2019', 5]]);
  assert.deepEqual(rows([{ type: 'line', name: 'French', data: [4, 5] }]),
    [['Series', 'Category', 'Value'], ['French', '2018', 4], ['French', '2019', 5]]);
});

test('a downloaded title cannot run as a spreadsheet formula, and numbers stay numbers', async () => {
  let saved = null;
  const { ns, document } = load('core/base.js', {
    Blob: class { constructor(parts) { saved = parts.join(''); } },
    URL: { createObjectURL: () => 'blob:', revokeObjectURL() {} }, setTimeout() {},
  });
  const create = document.createElement.bind(document);
  document.createElement = (tag) => Object.assign(create(tag), { click() {} });
  ns.downloadChartCsv({ csvRows: () => [['Title', 'Value'],
    ['=HYPERLINK("http://x")', 1], ['+33 songs', -2], ['-3.5', 4], ['@home', 5], ['Plain', 6]] }, 'x');
  assert.deepEqual(saved.replace('\ufeff', '').split('\r\n'), [
    '"Title","Value"', `"'=HYPERLINK(""http://x"")","1"`, `"'+33 songs","-2"`, '"-3.5","4"', `"'@home","5"`, '"Plain","6"',
  ]);
});

test('a tabbed panel saves under the tab that is open when it is saved', () => {
  const { ns, document } = load('core/base.js');
  const panel = document.createElement('div');
  panel.appendChild(ns.el('h3', null, 'Journals and publishers'));
  const tabs = ['Journals', 'Publishers'].map((label, i) => {
    const tab = panel.appendChild(ns.el('button', 'rv-chart-tab', `${label} (12)`));
    tab.setAttribute('data-label', label);
    tab.setAttribute('aria-pressed', String(i === 0));
    return tab;
  });
  assert.equal(ns.panelName(panel), 'Journals and publishers – Journals');
  tabs[0].setAttribute('aria-pressed', 'false');
  tabs[1].setAttribute('aria-pressed', 'true');
  assert.equal(ns.panelName(panel), 'Journals and publishers – Publishers');
});

test('the semantic map lists its records by type and group, not their coordinates', async () => {
  const { ns, document, charts, run } = load('core/async.js');
  run('point-map.js');
  run('point-map-controls.js');
  Object.assign(ns, {
    mountWhenVisible: (el, mount) => mount(),
    asyncState: () => ({ loading() {}, ready() {}, error() {}, unavailable() {} }),
    ensureLibs: () => Promise.resolve(),
    fetchDataJson: () => Promise.resolve({
      schemaVersion: 1,
      clusterLabels: [['Music', 'Dance', 'Ritual']],
      items: [
        { id: 2, x: 0.3, y: -2.4, title: 'Drums of Ghana', type: 'item', typeLabel: 'Research item', cluster: 0 },
        { id: 1, x: 1.1, y: 0.2, title: 'Archive talk', type: 'video', typeLabel: 'Video', cluster: 1, lowSignal: true },
        { id: 3, x: 0.9, y: 0.7, title: 'A survey', type: 'item', typeLabel: 'Research item', cluster: 0 },
      ],
    }),
    attachToolbar() {}, setupBlockEmbedButtons() {}, confirmOpen: () => false,
  });
  const container = document.body.appendChild(document.createElement('div'));
  container.className = 'semantic-map-container';
  vm.runInContext(readFileSync(new URL('../../asset/js/semantic-map.js', import.meta.url), 'utf8'),
    vm.createContext({ window: { RV: ns }, document, echarts: { format: { encodeHTML: String } }, console }));
  await flush();
  assert.deepEqual(plain(ns.chartCsvRows(charts[0])), [
    ['Resource type', 'Group', 'Title', 'Little description'],
    ['Research item', 'Music · Dance', 'A survey', ''],
    ['Research item', 'Music · Dance', 'Drums of Ghana', ''],
    ['Video', 'Group 2', 'Archive talk', 'Yes'],
  ]);
});

test('the content map lists its articles by group, title and year, an AI-named group marked', async () => {
  const { ns, document, charts, run } = load('core/async.js');
  run('point-map.js');
  run('point-map-controls.js');
  run('item-set-content-map.js');
  Object.assign(ns, {
    ensureLibs: () => Promise.resolve(),
    attachToolbar() {}, announce() {}, itemUrl: (base, id) => `${base}/item/${id}`,
    THEME: { fontSize: 12, muted: '#m', textMuted: '#t', text: '#x', heading: '#h', accent: '#a', surface: '#s' },
    ICONS: new Proxy({}, { get: () => '' }),
  });
  const stage = document.body.appendChild(document.createElement('div'));
  const photos = [
    { id: 1, title: 'Xylophones', year: 1954 },
    { id: 2, title: 'Church music', year: 1962 },
    { id: 3, title: 'A note', year: 1971 },
  ];
  ns.buildContentMap({}, photos, {
    items: [[1, 0.1, 0.2, 1], [2, 0.3, 0.4, 2], [3, 0.5, 0.6, 0]],
    labels: { 1: 'Xylophone music' }, labelledBy: 'An AI model', groups: 2,
  }, stage, null);
  await flush();
  assert.deepEqual(plain(ns.chartCsvRows(charts[0])), [
    ['Group', 'Title', 'Year'],
    ['Group 1, named by AI: Xylophone music', 'Xylophones', '1954'],
    ['Group 2', 'Church music', '1962'],
    ['Not in a group', 'A note', '1971'],
  ]);
});
