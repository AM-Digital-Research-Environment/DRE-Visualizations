import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../../asset/js/dashboard.js', import.meta.url), 'utf8');
// The data loader's own source file, whole: the served dashboard-core.js is
// generated from asset/js/core/*.js, and this one needs nothing from the others.
const dataSource = readFileSync(new URL('../../asset/js/core/data.js', import.meta.url), 'utf8');
const flush = () => new Promise(resolve => setImmediate(resolve));

// The real shared helpers the orchestrator reads from dashboard-core (escaping,
// lazy mounting), from their source file. With no IntersectionObserver in the
// sandbox, ns.mountWhenVisible renders at once.
const base = (() => {
    const window = { RV: {} };
    vm.runInNewContext(readFileSync(new URL('../../asset/js/core/base.js', import.meta.url), 'utf8'),
        { window, document: { documentElement: { lang: 'en' } }, navigator: {} }, { filename: 'asset/js/core/base.js' });
    return window.RV;
})();

/** core/base.js and core/async.js in one sandbox, as dashboard-core.js joins them. */
function asyncCore() {
    const window = { RV: {} };
    const context = { window, document: { documentElement: { lang: 'en' }, createElement: element }, navigator: {} };
    vm.createContext(context);
    for (const name of ['base.js', 'async.js']) {
        vm.runInContext(readFileSync(new URL(`../../asset/js/core/${name}`, import.meta.url), 'utf8'), context,
            { filename: `asset/js/core/${name}` });
    }
    return window.RV;
}

function element() {
    return {
        dataset: {}, children: [], attributes: {}, innerHTML: '', textContent: '',
        classList: { add() {} },
        setAttribute(key, value) { this.attributes[key] = value; },
        appendChild(child) { this.children.push(child); },
        replaceChildren(...nodes) { this.children = nodes; this.innerHTML = ''; },
        addEventListener(event, callback) { this[event] = callback; },
        querySelector() { return null; },
        querySelectorAll() { return []; },
        closest() { return this; },
    };
}

async function dashboard({ data, libraryError, builderError } = {}) {
    const content = element(), status = element(), host = element();
    host.dataset = { itemId: 'collection-overview', layout: 'collectionOverview', title: 'Collection overview' };
    host.querySelector = selector => ({ '.rv-dashboard-content': content, '.rv-dashboard-status': status })[selector] ?? null;
    const built = [];
    content.querySelector = selector => {
        const key = selector.match(/data-chart="([^"]+)"/)?.[1];
        return key && content.innerHTML.includes(`data-chart="${key}"`) ? element() : null;
    };
    const layout = { order: ['curated', 'second'], wide: [], tall: [] };
    const errors = [];
    let fetches = 0;
    // The real async-state core (core/base.js + core/async.js), under the stubs.
    const ns = Object.assign(asyncCore(), {
        LAYOUTS: { collectionOverview: layout }, DEFAULT_LAYOUT: { ...layout, order: ['generic'] },
        t: (_key, fallback) => fallback,
        ensureLibs: () => libraryError ? Promise.reject(libraryError) : Promise.resolve(),
        fetchDataJson: () => ++fetches && data instanceof Error ? Promise.reject(data) : Promise.resolve(data ?? {
            totalItems: 2, resourceType: 'generic', stats: [1], curated: [1], second: [2], generic: [3],
        }),
        renderStatCards: () => 'DUPLICATE_STATS',
        escapeHtml: base.escapeHtml,
        mountWhenVisible: base.mountWhenVisible,
        buildChart: build => build(),
        attachToolbar() {},
        CHART_MAP: Object.fromEntries(['curated', 'second'].map(key => [key, () => {
            built.push(key);
            if (builderError && key === 'curated') throw builderError;
        }])),
    });
    vm.runInNewContext(source, {
        window: { RV: ns },
        document: { readyState: 'complete', createElement: element,
            querySelectorAll: selector => selector === '.dashboard-async-container' ? [host] : [] },
        console: { warn: (...args) => errors.push(args) },
    });
    await flush();
    return { host, content, status, built, errors, fetches: () => fetches };
}

test('async wrapper preserves curated layout/title and the persistent live region', async () => {
    const { content, status, host, built } = await dashboard();
    assert.match(content.innerHTML, /<h2>Collection overview<\/h2>/);
    assert.doesNotMatch(content.innerHTML, /DUPLICATE_STATS|data-chart="generic"/);
    assert.deepEqual(built, ['curated', 'second']);
    assert.equal(host.attributes['aria-busy'], 'false');
    assert.equal(host.dataset.state, 'ready');
    assert.equal(status.textContent, 'Visualisations ready.');
});

for (const kind of ['data', 'library']) {
    test(`${kind} failure shows a visible recovery control and clears busy state`, async () => {
        const error = new Error('offline');
        const result = await dashboard(kind === 'data' ? { data: error } : { libraryError: error });
        assert.equal(result.host.dataset.state, 'error');
        assert.equal(result.host.attributes['aria-busy'], 'false');
        const notice = result.content.children[0];
        assert.equal(notice.children[0].textContent, 'The visualisation could not be loaded.');
        assert.equal(notice.children[1].textContent, 'Try again');
        assert.equal(result.errors.length, 1);
        // "Try again" reruns the request in place instead of reloading the page.
        const before = result.fetches();
        notice.children[1].click();
        assert.equal(notice.children[1].disabled, true, 'a second click cannot start a second run');
        await flush();
        assert.equal(result.fetches(), before + 1);
        assert.equal(result.errors.length, 2);
        assert.equal(result.host.dataset.state, 'error');
    });
}

test('empty data shows a visible explanation without a misleading retry', async () => {
    const result = await dashboard({ data: { totalItems: 0 } });
    assert.equal(result.host.dataset.state, 'empty');
    assert.equal(result.host.attributes['aria-busy'], 'false');
    assert.equal(result.content.children.length, 1);
    assert.equal(result.content.children[0].textContent, 'Nothing to show');
    assert.equal(result.content.children[0].children.length, 0, 'no retry button');
    assert.equal(result.status.textContent, 'Nothing to show');
});

test('a dashboard without records still draws the panels it carries', async () => {
    // A research project with no records yet publishes its members' map alone.
    const result = await dashboard({ data: { totalItems: 0, curated: [1] } });
    assert.equal(result.host.dataset.state, 'ready');
    assert.deepEqual(result.built, ['curated']);
});

test('one failing chart does not erase other charts or announce full success', async () => {
    const result = await dashboard({ builderError: new Error('bad chart') });
    assert.deepEqual(result.built, ['curated', 'second']);
    assert.equal(result.host.dataset.state, 'partial');
    assert.equal(result.status.textContent, 'Some visualisations could not be loaded.');
    assert.match(result.content.innerHTML, /data-chart="second"/);
});

// Width packing, run on the real layouts (dashboard-layouts.js).
function plan(data, dataset = {}) {
    const ns = { t: (_key, fallback) => fallback };
    const context = {
        window: { RV: ns },
        document: { readyState: 'complete', createElement: element, querySelectorAll: () => [] },
        console,
    };
    vm.createContext(context);
    vm.runInContext(readFileSync(new URL('../../asset/js/dashboard-layouts.js', import.meta.url), 'utf8'), context);
    vm.runInContext(source, context);
    const result = ns.planDashboard(data, { dataset });
    return Array.from(result.keys, key => (result.wide[key] ? 'wide:' : 'half:') + key);
}

test('a half-width chart left alone on its row widens instead of leaving a gap', () => {
    // A subject authority (item 25332): timeline + types pair, languages is the
    // odd one out before the wide co-subjects, and contributors sits between two
    // wide charts.
    assert.deepEqual(plan({
        resourceType: 'authority', timeline: { 1960: 1 }, types: [1], languages: [1],
        coSubjects: [1], contributors: [1], locations: [1],
    }), ['half:timeline', 'half:types', 'wide:languages', 'wide:coSubjects', 'wide:contributors', 'wide:locations']);
});

test('half-width charts whose partner has no data still fill their row', () => {
    // researchItem pairs timeline+types and languages alone; without types,
    // timeline and languages pair instead.
    assert.deepEqual(plan({ resourceType: 'researchItem', timeline: { 2000: 1 }, languages: [1], subjects: [1] }),
        ['half:timeline', 'half:languages', 'wide:subjects']);
    assert.deepEqual(plan({ resourceType: 'researchItem', timeline: { 2000: 1 }, types: [1], languages: [1] }),
        ['half:timeline', 'half:types', 'wide:languages']);
});

test('journals, publishers and book series share one full-width tabbed panel', () => {
    const data = { resourceType: 'publications', types: [1], languages: [1], topJournals: [1],
        topPublishers: [1], topSeries: [1], topAuthors: [1], funders: [1] };
    assert.deepEqual(plan(data), ['half:types', 'half:languages', 'wide:topJournals', 'wide:topAuthors', 'wide:funders']);
    // The panel opens on the first chart with data, and a group left with one
    // chart is an ordinary panel.
    assert.deepEqual(plan({ ...data, topJournals: [] }), ['half:types', 'half:languages', 'wide:topPublishers', 'wide:topAuthors', 'wide:funders']);
    assert.deepEqual(plan({ ...data, topJournals: [], topPublishers: [] }), ['half:types', 'half:languages', 'wide:topSeries', 'wide:topAuthors', 'wide:funders']);
    // A single-chart embed of one of them still draws it alone.
    assert.deepEqual(plan(data, { chartOnly: 'topSeries' }), ['wide:topSeries']);
});

test('a single-chart embed is always full width', () => {
    assert.deepEqual(plan({ resourceType: 'authority', types: [1] }, { chartOnly: 'types' }), ['wide:types']);
});

// The project introduction, run through the real orchestrator and the real
// text helpers (plural, fill, escaping) from core/base.js.
function projectIntro(data, dataset = {}) {
    const ns = { t: (_key, fallback) => fallback, plural: base.plural, fill: base.fill,
        formatNumber: base.formatNumber, escapeHtml: base.escapeHtml };
    vm.runInNewContext(source, {
        window: { RV: ns },
        document: { readyState: 'complete', createElement: element, querySelectorAll: () => [] },
        console,
    });
    return ns.projectIntro(data, { dataset });
}

test('a project dashboard opens with its records, collections and explorer link', () => {
    const html = projectIntro({
        resourceType: 'project', totalItems: 25,
        collections: [{ id: 60001, title: 'Sahel <Sound>', items: 1 }, { id: 60002, title: 'East Africa', items: 19 }],
    }, { explorerUrl: '/s/amira/page/projects?project=300' });
    assert.match(html, /^<div class="rv-dashboard-intro">/);
    assert.match(html, /These charts draw on the 25 records of this research project\./);
    assert.match(html, /Collection: Sahel &lt;Sound&gt; \(1 record\)/);
    assert.match(html, /Collection: East Africa \(19 records\)/);
    assert.doesNotMatch(html, /item-set|item_sets|60001/, 'collections are not linked: their pages redirect to the project');
    assert.match(html, /<a href="\/s\/amira\/page\/projects\?project=300">Compare it with other projects in the Project explorer<\/a>/);
});

test('the project introduction leaves other dashboards and unsafe links alone', () => {
    assert.equal(projectIntro({ resourceType: 'person', totalItems: 4, collections: [{ title: 'X', items: 1 }] },
        { explorerUrl: '/s/amira/page/projects?project=1' }), '');
    const html = projectIntro({ resourceType: 'project', totalItems: 3 }, { explorerUrl: 'javascript:alert(1)' });
    assert.doesNotMatch(html, /<a |Collection:/);
    assert.match(html, /3 records/);
});

test('a project without records names none and does not link to the Project explorer', () => {
    assert.equal(projectIntro({ resourceType: 'project', totalItems: 0, affiliationMap: [{}] },
        { explorerUrl: '/s/amira/page/projects?project=308' }), '');
});

function dataLoader(respond) {
    const calls = [];
    // Execute the production data loader, with HTTP as its only stub; the
    // snapshot endpoint comes from RV_DATA_BASE exactly as the page sets it.
    const window = { RV: {}, RV_DATA_BASE: '/s/test/dre-data/' };
    vm.runInNewContext(dataSource, { window, fetch: async url => {
        calls.push(url);
        return respond(url);
    } }, { filename: 'asset/js/core/data.js' });
    return { ns: window.RV, calls };
}
const response = (status, body) => ({ ok: status === 200, status, json: async () => body, text: async () => JSON.stringify(body) });
const oldId = '20260901T000000Z-aaaaaaaaaaaa';
const newId = '20260907T000000Z-bbbbbbbbbbbb';

test('a pruned generation refreshes its manifest once and retries the new artifact', async () => {
    let manifests = 0;
    const { ns, calls } = dataLoader(url => url.endsWith('current.json')
        ? response(200, { generationId: ++manifests === 1 ? oldId : newId })
        : url.includes(oldId) ? response(404) : response(200, { totalItems: 42 }));
    assert.equal((await ns.fetchDataJson('item-dashboards/test.json')).totalItems, 42);
    assert.equal(manifests, 2);
    assert.equal(calls.length, 4);
});

test('an unchanged manifest does not retry a missing artifact indefinitely', async () => {
    const { ns, calls } = dataLoader(url => url.endsWith('current.json')
        ? response(200, { generationId: oldId }) : response(404));
    await assert.rejects(ns.fetchDataJson('item-dashboards/test.json'), /404/);
    assert.equal(calls.length, 3);
});

test('HTTP 500 does not trigger generation fallback', async () => {
    const { ns, calls } = dataLoader(url => url.endsWith('current.json')
        ? response(200, { generationId: oldId }) : response(500));
    await assert.rejects(ns.fetchDataJson('item-dashboards/test.json'), /500/);
    assert.equal(calls.length, 2);
});

// Revocation must never fall back to a directly readable legacy asset.
test('a withdrawn manifest fails closed without any legacy request', async () => {
    const { ns, calls } = dataLoader(() => response(404));
    await assert.rejects(ns.fetchDataJson('item-dashboards/test.json'), /Snapshot unavailable/);
    assert.deepEqual(calls, ['/s/test/dre-data/current.json']);
});

test('concurrent requests for one artifact share a single download', async () => {
    const { ns, calls } = dataLoader(url => url.endsWith('current.json')
        ? response(200, { generationId: oldId }) : response(200, { totalItems: 7 }));
    const [a, b] = await Promise.all([ns.fetchDataJson('item-dashboards/x.json'), ns.fetchDataJson('item-dashboards/x.json')]);
    assert.equal(calls.filter(url => url.endsWith('x.json')).length, 1);
    assert.notEqual(a, b, 'each caller gets its own parsed objects');
    assert.equal(b.totalItems, 7);
});

test('a body that is not JSON is dropped, so a retry downloads it again', async () => {
    let downloads = 0;
    const { ns } = dataLoader(url => {
        if (url.endsWith('current.json')) return response(200, { generationId: oldId });
        downloads++;
        return downloads === 1
            ? { ok: true, status: 200, text: async () => '{"totalItems": 4' }
            : response(200, { totalItems: 4 });
    });
    await assert.rejects(ns.fetchDataJson('item-dashboards/z.json'), { name: 'SyntaxError' });
    assert.equal((await ns.fetchDataJson('item-dashboards/z.json')).totalItems, 4);
    assert.equal(downloads, 2);
});

test('one caller aborting does not cancel the shared download for another', async () => {
    const { ns } = dataLoader(url => url.endsWith('current.json')
        ? response(200, { generationId: oldId }) : response(200, { totalItems: 9 }));
    const controller = new AbortController();
    const aborted = ns.fetchDataJson('item-dashboards/y.json', { signal: controller.signal });
    const other = ns.fetchDataJson('item-dashboards/y.json');
    controller.abort();
    await assert.rejects(aborted, { name: 'AbortError' });
    assert.equal((await other).totalItems, 9);
});

test('stat cards take balanced columns, at most four, so no row is left with a lone card', () => {
    // The shared icon set lives in dashboard-core; any glyph will do here.
    const ns = { ICONS: new Proxy({}, { get: () => '' }) };
    vm.runInNewContext(readFileSync(new URL('../../asset/js/dashboard-stat-cards.js', import.meta.url), 'utf8'),
        { window: { RV: ns } });
    // 4 → one row; 5 → 3 + 2; 9 → 3 × 3; 10 → 4 + 4 + 2.
    assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(ns.statColumns), [1, 2, 3, 4, 3, 3, 4, 4, 3, 4]);
});

// #41: the snapshot carries label and subtitle keys; the page's language words them.
function statCards(lang, strings) {
    const window = { RV: {}, RV_I18N: strings };
    const context = { window, document: { documentElement: { lang } }, navigator: {}, Intl };
    vm.runInNewContext(readFileSync(new URL('../../asset/js/core/base.js', import.meta.url), 'utf8'), context);
    window.RV.ICONS = new Proxy({}, { get: () => '' });
    window.RV.formatNumber = (n) => new Intl.NumberFormat(lang).format(n);
    vm.runInNewContext(readFileSync(new URL('../../asset/js/dashboard-stat-cards.js', import.meta.url), 'utf8'), context);
    vm.runInNewContext(readFileSync(new URL('../../asset/js/dashboard-charts-radar.js', import.meta.url), 'utf8'), context);
    return window.RV;
}

test('stat-card labels and subtitles are composed in the page language from keys', () => {
    const ns = statCards('fr', {
        'stat.locations': 'Lieux',
        statInCountriesOne: 'dans {n} pays',
        statInCountriesOther: 'dans {n} pays',
        'radarAxis.span': 'Période',
    });
    const html = ns.renderStatCards([{ key: 'locations', label: 'locations', value: 1234, sub: { key: 'inCountries', n: 1200 } }]);
    assert.match(html, /rv-stat-label">Lieux</);
    assert.match(html, /rv-stat-sub">dans 1\u202f200 pays</);
    assert.equal(ns.radarAxisLabel('span'), 'Période');
    // No translation: the English fallback, pluralised for the count.
    const en = statCards('en', {});
    assert.equal(en.statSubtitle({ sub: { key: 'inCountries', n: 1 } }), 'in 1 country');
    assert.equal(en.statSubtitle({ sub: { key: 'minutesPerEpisode', n: 42 } }), '42 minutes per episode on average');
    assert.equal(en.statLabel('publicationCountries'), 'Countries of publication');
});

test('an older snapshot\'s English labels and subtitles still show as they stand', () => {
    const ns = statCards('en', {});
    const html = ns.renderStatCards([{ key: 'locations', label: 'Locations', value: 3, subtitle: 'in 2 countries' }]);
    assert.match(html, /rv-stat-label">Locations</);
    assert.match(html, /rv-stat-sub">in 2 countries</);
    assert.equal(ns.radarAxisLabel('Year span'), 'Year span');
    assert.equal(ns.statLabel('constructor'), 'constructor');
});

/**
 * Run one chart builder on a stub ECharts instance that records its option, with
 * the real ns.t and the real ns.chartCsvRows (core/base.js + core/toolbar.js).
 */
function chartBuilder(file, strings = {}) {
    const window = { RV: {}, RV_I18N: strings };
    const echarts = { format: { encodeHTML: s => String(s) }, graphic: { LinearGradient: function () {} } };
    const context = { window, echarts, document: { documentElement: { lang: 'en' } }, navigator: {} };
    vm.createContext(context);
    for (const name of ['core/base.js', 'core/toolbar.js']) {
        vm.runInContext(readFileSync(new URL(`../../asset/js/${name}`, import.meta.url), 'utf8'), context, { filename: name });
    }
    const ns = window.RV;
    ns.THEME = {};
    ns.COLORS = [];
    ns.accentRamp = () => [];
    ns.truncateLabel = s => s;
    ns.initChart = () => {
        // getOption() returns every component as an array, as ECharts does.
        const wrap = value => value == null || Array.isArray(value) ? value : [value];
        return {
            option: {},
            setOption(o) { Object.assign(this.option, o); },
            getOption() { return { ...this.option, xAxis: wrap(this.option.xAxis), yAxis: wrap(this.option.yAxis) }; },
            on() {},
        };
    };
    vm.runInContext(readFileSync(new URL(`../../asset/js/${file}`, import.meta.url), 'utf8'), context, { filename: file });
    return ns;
}

test('the heatmap\'s table and CSV name each cell by its row and column, as the tooltip does', () => {
    const ns = chartBuilder('dashboard-charts-heatmap.js');
    // Cells are [column, row, count]; the French cell of the second row is 7.
    const chart = ns.charts.buildHeatmap({}, {
        rows: ['Article', 'Book'], cols: ['English', 'French'],
        values: [[1, 1, 7], [0, 0, 3], [0, 1, 1]],
    });
    assert.deepEqual(JSON.parse(JSON.stringify(ns.chartCsvRows(chart))), [
        ['Row', 'Column', 'Value'],
        ['Article', 'English', 3],
        ['Book', 'English', 1],
        ['Book', 'French', 7],
    ]);
});

test('episode-length bands read in the page language, and an older snapshot\'s names as written', () => {
    const ns = chartBuilder('dashboard-charts-histogram.js', { 'duration.under20': 'Moins de 20 min' });
    const chart = ns.charts.buildHistogram({}, [
        { key: 'duration.under20', name: 'Under 20 min', value: 2 },
        { key: 'duration.over60', name: '60 min +', value: 1 },
        { name: 'Legacy band', value: 4 },
    ]);
    assert.deepEqual(JSON.parse(JSON.stringify(chart.option.xAxis.data)), ['Moins de 20 min', '60 min +', 'Legacy band']);
    assert.deepEqual(JSON.parse(JSON.stringify(ns.chartCsvRows(chart).slice(1))),
        [['Moins de 20 min', 2], ['60 min +', 1], ['Legacy band', 4]]);
});

test('a stat card escapes a value that is not a number once, not twice', () => {
    const ns = statCards('en', {});
    const html = ns.renderStatCards([{ key: 'locations', label: 'Locations', value: 'R&D', subtitle: 'A & B' }]);
    assert.match(html, /rv-stat-value">R&amp;D</);
    assert.match(html, /rv-stat-sub">A &amp; B</);
    assert.doesNotMatch(html, /&amp;amp;/);
});

/** chartBuilder() with the extra helpers the network builders read. */
function networkBuilder(file) {
    const ns = chartBuilder(file);
    ns.COLORS.push('#c0', '#c1', '#c2');   // in place: the builders hold the array
    Object.assign(ns.THEME, { accent: '#accent', text: '#text' });
    ns.networkNodeSize = () => () => 10;
    ns.entityColor = name => `#${name}`;
    ns.prefersReducedMotion = () => false;
    ns.zoomableGraph = () => {};
    return ns;
}

test('a collaboration network without the page\'s own institution colours its first node from the palette', () => {
    const ns = networkBuilder('dashboard-collab-network.js');
    const colours = (nodes) => ns.charts.buildCollabNetwork({}, {
        nodes, links: [{ source: nodes[0].name, target: nodes[1].name, value: 1 }],
    }).option.series[0].data.map(node => node.itemStyle.color);
    // Network Explorer's institutions: no node is the page's own.
    assert.deepEqual(colours([{ name: 'A', value: 3 }, { name: 'B', value: 2 }, { name: 'C', value: 1 }]), ['#c0', '#c1', '#c2']);
    // An institution page: its own node takes the accent, the others start at the first colour, as before.
    assert.deepEqual(colours([{ name: 'Self', value: 3, isSelf: true }, { name: 'B', value: 2 }, { name: 'C', value: 1 }]),
        ['#accent', '#c0', '#c1']);
});

test('the affiliation network\'s tooltip names the page\'s own institution', () => {
    const ns = networkBuilder('dashboard-charts-contributor-network.js');
    const chart = ns.charts.buildAffiliationNetwork({}, {
        nodes: [
            { name: 'Bayreuth', value: 4, category: 'institution', isSelf: true },
            { name: 'Ada', value: 1, category: 'person' },
        ],
        links: [{ source: 'Ada', target: 'Bayreuth', value: 1 }],
        categories: ['person', 'institution'],
    });
    const self = chart.option.series[0].data[0];
    const tooltip = chart.option.tooltip.formatter({ dataType: 'node', name: self.name, data: self });
    assert.match(tooltip, /<em>this institution<\/em>/);
});
