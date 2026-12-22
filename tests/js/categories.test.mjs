/**
 * One colour per category name (core/categories.js) and the year and item-list
 * helpers of core/base.js, through the builders that use them: a category must
 * keep its colour from one chart of a page to the next and from one side of a
 * comparison to the other, whatever order each chart sorts it in.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fakeDocument } from './fake-dom.mjs';

const plain = (value) => JSON.parse(JSON.stringify(value));
const PALETTE = Array.from({ length: 12 }, (_, i) => `#${i}`);
const MUTED = '#muted';

/** The core helpers and the categorical builders, on a stub ECharts that keeps its option. */
function load() {
  const document = fakeDocument();
  const window = { RV: {}, document, echarts: {} };
  const context = { window, document, echarts: { graphic: { LinearGradient: function LinearGradient() {} } }, navigator: {}, Intl };
  vm.createContext(context);
  const run = (file) => vm.runInContext(readFileSync(new URL(`../../asset/js/${file}`, import.meta.url), 'utf8'), context, { filename: file });
  run('core/base.js');
  run('core/categories.js');
  run('core/toolbar.js');
  const ns = window.RV;
  Object.assign(ns, {
    THEME: { fontSize: 12, muted: MUTED }, COLORS: PALETTE.slice(), addClickHandler() {}, buildDataZoom: () => [],
    initChart: () => ({ option: {}, setOption(o) { Object.assign(this.option, o); }, isDisposed: () => false }),
  });
  for (const name of ['pie', 'bar', 'stacked-timeline', 'stacked-area', 'timeline']) run(`dashboard-charts-${name}.js`);
  const build = (builder, key, dashboard, data = dashboard[key]) => {
    const el = document.createElement('div');
    el.setAttribute('data-chart', key);
    return ns.charts[builder](el, data, '', dashboard);
  };
  return { ns, build };
}

const colours = (list) => Object.fromEntries(list.map((entry) => [entry.name, entry.itemStyle.color]));
const pieColours = (chart) => colours(chart.option.series[0].data);
const stackColours = (chart) => colours(chart.option.series);
const barColours = (chart) => Object.fromEntries(chart.option.yAxis.data.map((name, i) => [name, chart.option.series[0].data[i].itemStyle.color]));

test('a type has one colour in the pie, the bars and the stacked years of a page', () => {
  const { build } = load();
  const dashboard = {
    types: [{ name: 'Article', value: 9 }, { name: 'Book chapter', value: 5 }, { name: 'Thesis', value: 2 }],
    // Alphabetical and short of one type, as the precompute writes it.
    stackedTimeline: { years: [2020, 2021], series: [{ name: 'Thesis', data: [2, 0] }, { name: 'Book chapter', data: [1, 4] }] },
  };
  const pie = pieColours(build('buildPieChart', 'types', dashboard));
  assert.deepEqual(pie, { Article: '#0', 'Book chapter': '#1', Thesis: '#2' });
  assert.deepEqual(stackColours(build('buildStackedTimeline', 'stackedTimeline', dashboard)), { 'Book chapter': '#1', Thesis: '#2' });
  assert.deepEqual(barColours(build('buildBarChart', 'types', dashboard)), pie);
});

test('A and B of a comparison colour a category alike, however each side ranks it', () => {
  const { ns, build } = load();
  const a = { languages: [{ name: 'French', value: 900 }, { name: 'English', value: 100 }] };
  const b = { languages: [{ name: 'Yoruba', value: 6 }, { name: 'English', value: 3 }, { name: 'French', value: 1 }] };
  const shared = ns.comparedCategories(a, b, ['languages', 'types']);
  for (const [builder, read] of [['buildBarChart', barColours], ['buildPieChart', pieColours]]) {
    const left = read(build(builder, 'languages', shared, a.languages));
    const right = read(build(builder, 'languages', shared, b.languages));
    assert.equal(left.French, right.French);
    assert.equal(left.English, right.English);
    assert.equal(new Set(Object.values(right)).size, 3);
  }
});

test('a small side keeps its own colours beside one a hundred times larger', () => {
  const { ns, build } = load();
  const large = { types: Array.from({ length: 12 }, (_, i) => ({ name: `Large ${i}`, value: 100 })) };
  const small = { types: [{ name: 'Small', value: 3 }] };
  const chart = build('buildPieChart', 'types', ns.comparedCategories(large, small, ['types']), small.types);
  assert.deepEqual(pieColours(chart), { Small: '#0' });
});

test('categories past the end of the palette share one muted "Other", and the table still names them', () => {
  const { build } = load();
  const types = Array.from({ length: 15 }, (_, i) => ({ name: `Type ${String(i).padStart(2, '0')}`, value: 30 - i }));
  const dashboard = { types, stackedTimeline: { years: [2020], series: types.map((t) => ({ name: t.name, data: [t.value] })) } };
  const pie = build('buildPieChart', 'types', dashboard);
  const slices = plain(pie.option.series[0].data);
  assert.equal(slices.length, 13);
  assert.equal(new Set(slices.map((s) => s.itemStyle.color)).size, 13, 'no colour is used twice');
  assert.deepEqual(slices.at(-1), { name: 'Other', value: 18 + 17 + 16, itemStyle: { color: MUTED } });
  assert.equal(pie.csvRows().length, 16);
  const stack = build('buildStackedTimeline', 'stackedTimeline', dashboard);
  assert.deepEqual([stack.option.series.length, plain(stack.option.series.at(-1)).data], [13, [51]]);
  assert.equal(stack.csvRows()[0].length, 16);
});

test('a single category past the palette keeps its name', () => {
  const { build } = load();
  const types = Array.from({ length: 13 }, (_, i) => ({ name: `Type ${i}`, value: 30 - i }));
  const last = build('buildPieChart', 'types', { types }).option.series[0].data.at(-1);
  assert.deepEqual([last.name, last.itemStyle.color], ['Type 12', MUTED]);
});

test('a year without records is a gap in every time chart', () => {
  const { build } = load();
  const bars = build('buildTimeline', 'timeline', { timeline: { 1998: 3, 2001: 1 } });
  assert.deepEqual(plain(bars.option.xAxis.data), ['1998', '1999', '2000', '2001']);
  assert.deepEqual(plain(bars.option.series[0].data), [3, 0, 0, 1]);
  assert.deepEqual(plain(bars.csvRows()).slice(0, 2), [['Year', 'Items'], ['1998', 3]]);
  const data = { years: [2019, 2022], series: [{ name: 'French', data: [2, 5] }] };
  for (const [builder, key] of [['buildStackedTimeline', 'stackedTimeline'], ['buildLanguageTimeline', 'languageTimeline'], ['buildSubjectTrends', 'subjectTrends']]) {
    const chart = build(builder, key, { [key]: data });
    assert.deepEqual(plain(chart.option.xAxis.data), ['2019', '2020', '2021', '2022'], key);
    assert.deepEqual(plain(chart.option.series[0].data), [2, 0, 0, 5], key);
  }
});

test('fillYears leaves a gap of centuries closed, and other keys alone', () => {
  const { ns } = load();
  assert.deepEqual(plain(ns.fillYears(['2003', '2001', '2001'])), ['2001', '2002', '2003']);
  assert.deepEqual(plain(ns.fillYears([1200, 1999, 2001])), ['1200', '1999', '2000', '2001']);
  assert.deepEqual(plain(ns.fillYears(['1990s', '2010s'])), ['1990s', '2010s']);
  assert.deepEqual(plain(ns.fillYears([])), []);
});

test('a place\'s items come from their ids and the dashboard\'s titles, or from an older snapshot\'s list', () => {
  const { ns } = load();
  assert.deepEqual(plain(ns.rowItems({ itemIds: [7, 8] }, { itemTitles: { 7: 'Drum' } })), [{ id: 7, title: 'Drum' }, { id: 8, title: '#8' }]);
  assert.deepEqual(plain(ns.rowItems({ items: [{ id: 7, title: 'Drum' }] }, {})), [{ id: 7, title: 'Drum' }]);
  assert.deepEqual(plain(ns.rowItems(undefined, {})), []);
});
