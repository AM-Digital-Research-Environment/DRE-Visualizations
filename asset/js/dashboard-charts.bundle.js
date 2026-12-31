/**
 * Generated chart-builder bundle. Do not edit directly.
 * Source order: config/asset-plans.json chartSources.
 * Rebuild: npm run build
 */
/* ---- js/dashboard-layouts.js ---- */
/**
 * Per-resource-type dashboard layout configurations.
 *
 * Each layout defines:
 *   order — chart keys in render order
 *   wide  — keys that span the full grid width
 *   tall  — keys that use the taller container (420px)
 *   tabs  — optional groups ({ label, keys }) of charts that share one panel,
 *           with a switch between them; the panel sits where the group's
 *           first chart with data would, always full width, and is titled by
 *           the registry label `label`. A group left with one chart is an
 *           ordinary panel.
 *
 * Half-width charts are paired left-to-right; place them consecutively
 * so the 2-column CSS grid fills both columns. Charts without data drop out
 * per record, so the renderer (dashboard.js packWidths) widens any half-width
 * chart left alone on its row rather than leave half of it empty.
 */
(function () {
    'use strict';

    var ns = window.RV = window.RV || {};

    ns.LAYOUTS = {
        // Curated home-page overview (amira homepage parity). Reads the same
        // corpus as the full `section` layout but shows only
        // this trimmed, ordered subset. Summary stat cards render above the grid
        // automatically (data.stats), so they are not listed here.
        // contentSources leads: it is the one chart that shows every source
        // (research items, publications, videos, podcast episodes) side by
        // side, before the section charts that only research items can fill.
        collectionOverview: {
            order: ['contentSources', 'clusterPartners', 'sectionsBar',
                    'sectionUniversity', 'stackedTimeline', 'heatmap',
                    'languages', 'types', 'subjects', 'choropleth'],
            wide:  ['contentSources', 'clusterPartners', 'sectionsBar',
                    'sectionUniversity', 'stackedTimeline', 'heatmap',
                    'subjects', 'choropleth'],
            tall:  ['contentSources', 'clusterPartners', 'sectionUniversity',
                    'subjects', 'choropleth']
        },
        organisation: {
            order: ['selfLocation', 'timeline', 'types', 'templates', 'languages',
                    'roles', 'radar', 'contributors', 'subjects', 'collabNetwork',
                    'affiliationNetwork', 'locations'],
            wide:  ['selfLocation', 'subjects', 'collabNetwork', 'affiliationNetwork', 'locations'],
            tall:  ['selfLocation', 'subjects', 'collabNetwork', 'affiliationNetwork', 'locations']
        },
        person: {
            order: ['timeline', 'types', 'templates', 'languages', 'roles', 'radar',
                    'coAuthors', 'subjects', 'contributorNetwork', 'locations',
                    'affiliationMap'],
            wide:  ['subjects', 'contributorNetwork', 'locations', 'affiliationMap'],
            tall:  ['subjects', 'contributorNetwork', 'locations', 'affiliationMap']
        },
        section: {
            order: ['selfLocation', 'contentSources', 'stackedTimeline', 'languageTimeline',
                    'timeline', 'gantt', 'beeswarm', 'boxplot',
                    'types', 'languages', 'roles', 'heatmap', 'subjects',
                    'subjectTrends', 'sunburst', 'treemap', 'locations',
                    'choropleth', 'chord', 'timeChord', 'contributorNetwork',
                    'contributors', 'projects', 'sankey'],
            wide:  ['selfLocation', 'contentSources', 'stackedTimeline', 'languageTimeline',
                    'gantt', 'beeswarm', 'boxplot', 'heatmap',
                    'sankey', 'sunburst', 'treemap', 'subjects', 'subjectTrends',
                    'locations', 'choropleth', 'chord', 'timeChord',
                    'contributorNetwork', 'projects'],
            tall:  ['selfLocation', 'contentSources', 'gantt', 'beeswarm', 'heatmap', 'sankey',
                    'sunburst', 'treemap', 'subjects', 'subjectTrends',
                    'locations', 'choropleth', 'chord', 'timeChord',
                    'contributorNetwork']
        },
        project: {
            order: ['stackedTimeline', 'languageTimeline', 'timeline',
                    'types', 'languages', 'roles', 'radar', 'heatmap',
                    'subjects', 'subjectTrends', 'sunburst', 'treemap', 'locations',
                    'choropleth', 'chord', 'timeChord', 'contributorNetwork',
                    'contributors', 'sankey', 'affiliationMap'],
            wide:  ['stackedTimeline', 'languageTimeline', 'heatmap',
                    'sankey', 'sunburst', 'treemap', 'subjects', 'subjectTrends',
                    'locations', 'choropleth', 'chord', 'timeChord',
                    'contributorNetwork', 'affiliationMap'],
            tall:  ['heatmap', 'sankey', 'sunburst', 'treemap', 'subjects',
                    'subjectTrends', 'locations', 'choropleth', 'chord',
                    'timeChord', 'contributorNetwork', 'affiliationMap']
        },
        // `publishedHere` is the place's publications (its place of publication,
        // and for a country its journals' origin), by year and type — kept apart
        // from the research-item charts above it.
        location: {
            order: ['selfLocation', 'timeline', 'types', 'languages',
                    'contributors', 'subjects', 'locations', 'publishedHere'],
            wide:  ['selfLocation', 'subjects', 'locations', 'publishedHere'],
            tall:  ['selfLocation', 'subjects', 'locations']
        },
        // A Journal or Series record, from the publications that link to it. The
        // stacked timeline already splits them by type, so `types` is left out;
        // languages + topAuthors pair on one row.
        venue: {
            order: ['stackedTimeline', 'languages', 'topAuthors',
                    'coAuthorNetwork', 'subjects'],
            wide:  ['stackedTimeline', 'coAuthorNetwork', 'subjects'],
            tall:  ['coAuthorNetwork', 'subjects']
        },
        authority: {
            order: ['timeline', 'types', 'languages', 'coSubjects',
                    'contributors', 'locations'],
            wide:  ['coSubjects', 'locations'],
            tall:  ['coSubjects', 'locations']
        },
        genre: {
            order: ['timeline', 'types', 'languages', 'subjects',
                    'contributors', 'locations'],
            wide:  ['subjects', 'locations'],
            tall:  ['subjects', 'locations']
        },
        genreOverview: {
            order: ['genres', 'stackedTimeline', 'timeline', 'types',
                    'languages', 'roles', 'heatmap', 'subjects',
                    'subjectTrends', 'locations', 'contributors'],
            wide:  ['genres', 'stackedTimeline', 'heatmap', 'subjects',
                    'subjectTrends', 'locations'],
            tall:  ['genres', 'heatmap', 'subjects', 'subjectTrends',
                    'locations']
        },
        languageOverview: {
            order: ['topLanguages', 'stackedTimeline', 'languageTimeline',
                    'timeline', 'types', 'roles', 'heatmap', 'subjects',
                    'subjectTrends', 'locations', 'choropleth', 'contributors'],
            wide:  ['topLanguages', 'stackedTimeline', 'languageTimeline',
                    'heatmap', 'subjects', 'subjectTrends', 'locations',
                    'choropleth'],
            tall:  ['topLanguages', 'heatmap', 'subjects', 'subjectTrends',
                    'locations', 'choropleth']
        },
        resourceTypeOverview: {
            order: ['topResourceTypes', 'stackedTimeline', 'timeline',
                    'languages', 'roles', 'heatmap', 'subjects',
                    'subjectTrends', 'locations', 'contributors'],
            wide:  ['topResourceTypes', 'stackedTimeline', 'heatmap',
                    'subjects', 'subjectTrends', 'locations'],
            tall:  ['topResourceTypes', 'heatmap', 'subjects',
                    'subjectTrends', 'locations']
        },
        targetAudienceOverview: {
            order: ['topAudiences', 'stackedTimeline', 'timeline', 'types',
                    'languages', 'roles', 'heatmap', 'subjects',
                    'subjectTrends', 'locations', 'contributors'],
            wide:  ['topAudiences', 'stackedTimeline', 'heatmap', 'subjects',
                    'subjectTrends', 'locations'],
            tall:  ['topAudiences', 'heatmap', 'subjects', 'subjectTrends',
                    'locations']
        },
        personOverview: {
            order: ['topPersons', 'stackedTimeline', 'timeline', 'types',
                    'templates', 'languages', 'roles', 'heatmap', 'subjects',
                    'subjectTrends', 'locations', 'choropleth', 'contributors'],
            wide:  ['topPersons', 'stackedTimeline', 'heatmap', 'subjects',
                    'subjectTrends', 'locations', 'choropleth'],
            tall:  ['topPersons', 'heatmap', 'subjects', 'subjectTrends',
                    'locations', 'choropleth']
        },
        institutionOverview: {
            order: ['topInstitutions', 'stackedTimeline', 'timeline', 'types',
                    'templates', 'languages', 'roles', 'subjects', 'subjectTrends',
                    'locations', 'choropleth', 'contributors'],
            wide:  ['topInstitutions', 'stackedTimeline', 'subjects',
                    'subjectTrends', 'locations', 'choropleth'],
            tall:  ['topInstitutions', 'subjects', 'subjectTrends',
                    'locations', 'choropleth']
        },
        groupOverview: {
            order: ['topGroups', 'stackedTimeline', 'timeline', 'types',
                    'languages', 'roles', 'heatmap', 'subjects',
                    'subjectTrends', 'locations', 'contributors'],
            wide:  ['topGroups', 'stackedTimeline', 'heatmap', 'subjects',
                    'subjectTrends', 'locations'],
            tall:  ['topGroups', 'heatmap', 'subjects', 'subjectTrends',
                    'locations']
        },
        lcshOverview: {
            order: ['topSubjects', 'stackedTimeline', 'timeline', 'types',
                    'languages', 'roles', 'heatmap', 'subjects',
                    'subjectTrends', 'locations', 'contributors'],
            wide:  ['topSubjects', 'stackedTimeline', 'heatmap', 'subjects',
                    'subjectTrends', 'locations'],
            tall:  ['topSubjects', 'heatmap', 'subjects', 'subjectTrends',
                    'locations']
        },
        tagOverview: {
            order: ['topTags', 'stackedTimeline', 'timeline', 'types',
                    'languages', 'roles', 'heatmap', 'subjects',
                    'subjectTrends', 'locations', 'contributors'],
            wide:  ['topTags', 'stackedTimeline', 'heatmap', 'subjects',
                    'subjectTrends', 'locations'],
            tall:  ['topTags', 'heatmap', 'subjects', 'subjectTrends',
                    'locations']
        },
        projectOverview: {
            order: ['topProjects', 'stackedTimeline', 'languageTimeline',
                    'gantt', 'beeswarm', 'boxplot', 'timeline',
                    'types', 'languages', 'roles', 'heatmap', 'subjects',
                    'subjectTrends', 'timeChord', 'locations', 'choropleth',
                    'contributors'],
            wide:  ['topProjects', 'stackedTimeline', 'languageTimeline',
                    'gantt', 'beeswarm', 'boxplot', 'heatmap',
                    'subjects', 'subjectTrends', 'timeChord', 'locations',
                    'choropleth'],
            tall:  ['topProjects', 'gantt', 'beeswarm', 'heatmap', 'subjects',
                    'subjectTrends', 'timeChord', 'locations', 'choropleth']
        },
        researchItem: {
            order: ['timeline', 'types', 'languages', 'subjects',
                    'contributors', 'locations'],
            wide:  ['subjects', 'contributors', 'locations'],
            tall:  ['subjects', 'locations']
        },
        // Half-width charts are paired consecutively (types+languages,
        // topJournals+topPublishers, topSeries+topAuthors) so none sits alone on
        // a row; every other key is full-width. `templates` and the (empty)
        // `timeline` are intentionally omitted — `types` already breaks
        // publications down by type. `locations` here is the places-of-publication
        // map (marcrel:pup → geocoded Locations) over the countries the
        // publications appeared in (the dashboard's `publicationCountries`), retitled by
        // the dashboard's own labels override.
        // Journals, publishers and book series answer one question (where the
        // publications appeared) in the same ranked bars, so they share one
        // full-width panel with a switch (`tabs`) instead of three half-width
        // panels; the most published authors get their own row below.
        // The co-authors' institutions map follows the collaboration network: the
        // same people, placed by where they work.
        // Funders close the dashboard, after the content-level charts.
        publications: {
            order: ['types', 'languages', 'stackedTimeline', 'locations',
                    'topJournals', 'topPublishers', 'topSeries', 'topAuthors',
                    'coAuthorNetwork', 'coAuthorMap', 'chord', 'subjects',
                    'abstractWordcloud', 'fulltextWordcloud', 'similarity', 'funders'],
            tabs:  [{ label: 'publicationVenues',
                      keys: ['topJournals', 'topPublishers', 'topSeries'] }],
            wide:  ['stackedTimeline', 'locations', 'topJournals', 'topPublishers',
                    'topSeries', 'topAuthors', 'funders', 'coAuthorNetwork',
                    'coAuthorMap', 'chord', 'subjects', 'abstractWordcloud', 'fulltextWordcloud', 'similarity'],
            tall:  ['locations', 'coAuthorNetwork', 'coAuthorMap', 'chord', 'subjects',
                    'abstractWordcloud', 'fulltextWordcloud', 'similarity']
        },
        // Cluster YouTube channel (youtube.json). Videos carry no resource type
        // or geography, so the layout shows uploads over time, the language mix,
        // the playlists, and any credited speakers (contributors, auto-hidden
        // until speakers are curated). timeline + languages pair on one row.
        youtube: {
            order: ['transcriptWordcloud', 'playlists', 'timeline', 'languages',
                    'languageTimeline', 'speakerNetwork', 'contributors',
                    'similarity'],
            wide:  ['transcriptWordcloud', 'playlists', 'languageTimeline',
                    'speakerNetwork', 'similarity'],
            tall:  ['transcriptWordcloud', 'playlists', 'speakerNetwork',
                    'similarity']
        },
        // Cluster podcast episodes (podcasts.json). The headline is a word cloud
        // built from the AI-generated transcripts; then the most frequent
        // speakers, the episode-length distribution, the publication timeline and
        // the series breakdown. The word cloud spans full width; the rest pair up.
        podcasts: {
            order: ['transcriptWordcloud', 'speakerNetwork', 'contributors',
                    'subjects', 'chord', 'subjectTrends', 'locations',
                    'choropleth', 'duration', 'timeline', 'series', 'similarity'],
            wide:  ['transcriptWordcloud', 'speakerNetwork', 'subjects', 'chord',
                    'subjectTrends', 'locations', 'choropleth', 'similarity'],
            tall:  ['transcriptWordcloud', 'speakerNetwork', 'chord',
                    'subjectTrends', 'locations', 'choropleth', 'similarity']
        }
    };

    ns.DEFAULT_LAYOUT = {
        order: ['selfLocation', 'stackedTimeline', 'languageTimeline',
                'timeline', 'gantt', 'beeswarm', 'types', 'languages',
                'roles', 'radar', 'genres', 'heatmap', 'subjects', 'subjectTrends', 'sunburst',
                'treemap', 'locations', 'choropleth', 'chord', 'collabNetwork',
                'contributorNetwork', 'affiliationNetwork', 'contributors',
                'coAuthors', 'coSubjects', 'projects', 'sankey'],
        wide:  ['selfLocation', 'stackedTimeline', 'languageTimeline', 'gantt',
                'beeswarm', 'heatmap', 'sankey', 'sunburst', 'treemap',
                'subjects', 'subjectTrends', 'locations', 'choropleth', 'chord',
                'collabNetwork', 'contributorNetwork', 'affiliationNetwork',
                'projects', 'coSubjects'],
        tall:  ['selfLocation', 'gantt', 'beeswarm', 'heatmap', 'sankey',
                'sunburst', 'treemap', 'subjects', 'subjectTrends',
                'locations', 'choropleth', 'chord', 'collabNetwork',
                'contributorNetwork', 'affiliationNetwork']
    };
})();
;

/* ---- js/dashboard-charts-timeline.js ---- */
/**
 * Timeline chart builder: items per year as a bar chart.
 *
 * Registers into window.RV.charts for the dashboard orchestrator.
 */
(function () {
    'use strict';

    var ns = window.RV;
    var THEME = ns.THEME, COLORS = ns.COLORS;
    var initChart = ns.initChart;
    var buildDataZoom = ns.buildDataZoom;

    ns.charts = ns.charts || {};

    ns.charts.buildTimeline = function (el, data) {
        var raw = (typeof data === 'object' && !Array.isArray(data)) ? data : null;
        if (!raw || !Object.keys(raw).length) return;
        var chart = initChart(el);
        var years = ns.fillYears(Object.keys(raw).sort());
        var values = years.map(function (y) { return raw[y] || 0; });

        var zoom = buildDataZoom(years.length);
        chart.setOption({
            tooltip: { trigger: 'axis', confine: true },
            aria: { enabled: true },
            dataZoom: zoom,
            grid: { left: 50, right: 20, top: 20, bottom: zoom.length ? 60 : 40 },
            xAxis: {
                type: 'category', data: years,
                axisLabel: { rotate: years.length > 15 ? 45 : 0, fontSize: THEME.fontSize }
            },
            yAxis: { type: 'value', minInterval: 1 },
            series: [{
                type: 'bar', data: values,
                itemStyle: {
                    color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                        { offset: 0, color: COLORS[0] }, { offset: 1, color: THEME.gradientEnd }
                    ]),
                    borderRadius: [3, 3, 0, 0]
                },
                barMaxWidth: THEME.barMaxWidthWide
            }]
        });
        chart.csvRows = function () {
            return [[ns.t('year', 'Year'), ns.t('radarAxis.items', 'Items')]]
                .concat(years.map(function (y, i) { return [y, values[i]]; }));
        };
        return chart;
    };
})();
;

/* ---- js/dashboard-charts-pie.js ---- */
/**
 * Pie chart builder: donut chart for categorical distributions.
 *
 * Registers into window.RV.charts for the dashboard orchestrator.
 */
(function () {
    'use strict';

    var ns = window.RV;
    var THEME = ns.THEME;
    var initChart = ns.initChart;
    var toEntries = ns.toEntries, addClickHandler = ns.addClickHandler;

    ns.charts = ns.charts || {};

    ns.charts.buildPieChart = function (el, data, siteBase, dashboard) {
        var all = toEntries(data).slice().sort(function (a, b) { return b.value - a.value; });
        if (!all.length) return;
        var chart = initChart(el);
        var scale = ns.categoryScale(el.getAttribute('data-chart'), data, dashboard);
        // The slices are told apart by colour alone, so those past the
        // palette's end share one (core/categories.js).
        var entries = ns.foldCategories(all, scale, function (tail) {
            return { value: tail.reduce(function (sum, e) { return sum + e.value; }, 0) };
        });

        chart.setOption({
            tooltip: { trigger: 'item', confine: true, formatter: '{b}: {c} ({d}%)' },
            aria: { enabled: true, decal: { show: ns._decalEnabled } },
            // Legend below the chart (horizontal, scrollable) so it never overlaps
            // the donut — long category lists page left/right instead of covering it.
            legend: {
                orient: 'horizontal', bottom: 0, left: 'center',
                type: 'scroll', textStyle: { fontSize: THEME.fontSize }
            },
            series: [{
                // Centred and lifted to leave room for the bottom legend.
                type: 'pie', radius: ['34%', '62%'], center: ['50%', '45%'],
                avoidLabelOverlap: true,
                // borderColor comes from the theme (= --surface) so slice gaps
                // match the panel in light/dark; see dashboard-core buildEchartsTheme.
                itemStyle: { borderRadius: 4, borderWidth: 2 },
                label: { show: false },
                emphasis: { label: { show: true, fontSize: THEME.fontSizeEmphasis, fontWeight: 'bold' } },
                data: entries.map(function (e) {
                    return { name: e.name, value: e.value, itemId: e.itemId, itemStyle: { color: scale.color(e.name) } };
                })
            }]
        });
        addClickHandler(chart, entries, siteBase);
        // Every category under its own name, those behind "Other" included.
        chart.csvRows = function () { return ns.entryCsvRows(all); };
        return chart;
    };
})();
;

/* ---- js/dashboard-charts-bar.js ---- */
/**
 * Bar chart builder: horizontal bars for ranked lists, twenty to a page — ten
 * on a phone, where the chart is shorter and twenty bars leave too little room
 * to label every one.
 *
 * A list longer than a page gets a pager under the chart (first, previous,
 * "21–40 of 143", next, last). Every page shares the first page's value axis,
 * so a bar's length compares across pages. The CSV download and the data
 * table carry the whole list, not just the page on screen.
 *
 * Registers into window.RV.charts for the dashboard orchestrator.
 */
(function () {
    'use strict';

    var ns = window.RV;
    var THEME = ns.THEME;
    var initChart = ns.initChart, truncateLabel = ns.truncateLabel;
    var toEntries = ns.toEntries, addClickHandler = ns.addClickHandler;

    ns.charts = ns.charts || {};

    var PAGE_SIZE = 20;
    var PAGE_SIZE_NARROW = 10;   // the chart is 280px tall below 600px (dre-visualizations.css)
    var ROOMY_WIDTH = 700;       // a container this wide is a full-width panel

    /** The smallest whole 1, 2 or 5 × 10ⁿ step at least `raw` (never below 1). */
    function niceStep(raw) {
        if (!(raw > 1)) return 1;
        var mag = Math.pow(10, Math.floor(Math.log10(raw)));
        var f = raw / mag;
        return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * mag;
    }

    /** One pager button: an icon with a spoken name. */
    function pagerButton(icon, label, onClick) {
        var btn = ns.el('button', 'rv-toolbar-btn rv-bar-pager-btn');
        btn.type = 'button';
        btn.title = label;
        btn.setAttribute('aria-label', label);
        btn.appendChild(ns.iconSvg(icon));
        btn.addEventListener('click', onClick);
        return btn;
    }

    ns.charts.buildBarChart = function (el, data, siteBase, dashboard) {
        // Largest first; Array#sort is stable, so ties keep the precompute's
        // order (alphabetical).
        var all = toEntries(data).slice().sort(function (a, b) { return b.value - a.value; });
        if (!all.length) return;
        var chart = initChart(el);
        // A bar has its name beside it, so past the palette's end the colours
        // may start again (core/categories.js).
        var scale = ns.categoryScale(el.getAttribute('data-chart'), data, dashboard);
        var narrow = window.matchMedia && window.matchMedia('(max-width: 599px)').matches;
        var pageSize = narrow ? PAGE_SIZE_NARROW : PAGE_SIZE;
        // A full-width panel has room for long names (journal titles run past
        // a hundred characters), so its labels get twice the width and length.
        var roomy = !narrow && el.clientWidth >= ROOMY_WIDTH;
        var labelWidth = narrow ? 130 : (roomy ? 400 : 200);
        var labelMaxLen = roomy ? THEME.labelMaxLen * 2 : THEME.labelMaxLen;
        var pages = Math.ceil(all.length / pageSize);
        var page = 0;
        // Paged charts share one scale. A bare maximum (32) gets its own label
        // squeezed against the last tick (30), so the axis runs to the next
        // whole step of a 1-2-5 interval instead: 0, 10, 20, 30, 40.
        var axisStep = niceStep(all[0].value / 4);
        var axisMax = Math.ceil(all[0].value / axisStep) * axisStep;
        var shown = [];

        function render() {
            // The category axis draws its first entry at the bottom.
            shown = all.slice(page * pageSize, (page + 1) * pageSize).reverse();
            chart.setOption({
                tooltip: { trigger: 'axis', confine: true, axisPointer: { type: 'shadow' } },
                aria: { enabled: true },
                // ECharts 6 keeps axis labels inside the canvas by default (grid
                // outerBoundsMode), so the grid sizes itself to the real label width
                // instead of an estimate from the character count.
                grid: { left: 8, right: 20, top: 10, bottom: 20 },
                xAxis: pages > 1
                    ? { type: 'value', min: 0, max: axisMax, interval: axisStep }
                    : { type: 'value', minInterval: 1 },
                yAxis: {
                    type: 'category', data: shown.map(function (e) { return e.name; }),
                    axisLabel: {
                        // Every bar keeps its label: the page size leaves room.
                        interval: 0,
                        fontSize: THEME.fontSize, width: labelWidth, overflow: 'truncate',
                        formatter: function (v) { return truncateLabel(v, labelMaxLen); }
                    }
                },
                series: [{
                    type: 'bar',
                    data: shown.map(function (e) {
                        return { value: e.value, itemId: e.itemId, itemStyle: { color: scale.cycled(e.name), borderRadius: [0, 3, 3, 0] } };
                    }),
                    barMaxWidth: THEME.barMaxWidth
                }]
            });
        }

        render();
        addClickHandler(chart, function () { return shown; }, siteBase);
        // The whole list, for the CSV download and the data table (core/toolbar.js).
        chart.csvRows = function () { return ns.entryCsvRows(all); };

        // A single page needs no pager, and keeps the dashboard's
        // dispose-and-rebuild on a light/dark switch.
        if (el._rvBarPager) {
            el._rvBarPager.remove();
            el._rvBarPager = null;
        }
        if (pages < 2 || !el.parentNode) return chart;

        // A light/dark switch re-renders the page in place (ns.COLORS and THEME
        // are updated in place), so the pager and the reader's page survive it.
        chart._rvRebuild = render;

        var status = ns.el('span', 'rv-bar-pager-status');
        status.setAttribute('aria-live', 'polite');
        var first = pagerButton(ns.ICONS.chevronsLeft, ns.t('firstPage', 'First page'), function () { go(0); });
        var prev = pagerButton(ns.ICONS.chevronLeft, ns.t('previousPage', 'Previous page'), function () { go(page - 1); });
        var next = pagerButton(ns.ICONS.chevronRight, ns.t('nextPage', 'Next page'), function () { go(page + 1); });
        var last = pagerButton(ns.ICONS.chevronsRight, ns.t('lastPage', 'Last page'), function () { go(pages - 1); });
        var pager = ns.setChildren(ns.el('div', 'rv-bar-pager'), [first, prev, status, next, last]);
        pager.setAttribute('role', 'group');
        var panel = el.closest('.chart-panel');
        var title = panel && panel.querySelector('h3');
        var titleText = title ? (title.textContent || '').trim() : '';
        pager.setAttribute('aria-label', titleText
            ? ns.fill(ns.t('pagesOf', 'Pages: {title}'), { title: titleText })
            : ns.t('pages', 'Pages'));

        function sync() {
            status.textContent = ns.fill(ns.t('rangeOfTotal', '{from}–{to} of {total}'), {
                from: ns.formatNumber(page * pageSize + 1),
                to: ns.formatNumber(Math.min((page + 1) * pageSize, all.length)),
                total: ns.formatNumber(all.length)
            });
            first.disabled = prev.disabled = page === 0;
            next.disabled = last.disabled = page === pages - 1;
        }

        function go(target) {
            target = Math.max(0, Math.min(pages - 1, target));
            if (target === page || chart.isDisposed()) return;
            page = target;
            render();
            sync();
        }

        sync();
        el.parentNode.insertBefore(pager, el.nextSibling);
        el._rvBarPager = pager;
        return chart;
    };
})();
;

/* ---- js/dashboard-charts-histogram.js ---- */
/**
 * Histogram builder: vertical bars over ordered categorical bands.
 *
 * Unlike buildBarChart (which ranks by value and keeps the top 20), this keeps
 * the input order, so distribution bands — e.g. episode-length buckets — read
 * left → right in their natural order. Expects an ordered `[{name, value}]`
 * array. Registers into window.RV.charts for the dashboard orchestrator.
 */
(function () {
    'use strict';

    var ns = window.RV;
    var THEME = ns.THEME, COLORS = ns.COLORS;
    var initChart = ns.initChart;
    var toEntries = ns.toEntries;

    ns.charts = ns.charts || {};

    // The snapshot names each episode-length band by key (#41); each label is a
    // literal ns.t() call so the build collects it for the translation catalogue.
    // An entry without a known key (an older snapshot) shows its name as written.
    var BANDS = {
        'duration.under20': function () { return ns.t('duration.under20', 'Under 20 min'); },
        'duration.20to30': function () { return ns.t('duration.20to30', '20–30 min'); },
        'duration.30to40': function () { return ns.t('duration.30to40', '30–40 min'); },
        'duration.40to50': function () { return ns.t('duration.40to50', '40–50 min'); },
        'duration.50to60': function () { return ns.t('duration.50to60', '50–60 min'); },
        'duration.over60': function () { return ns.t('duration.over60', '60 min +'); }
    };

    ns.charts.buildHistogram = function (el, data) {
        var entries = toEntries(data);
        if (!entries.length) return;
        var chart = initChart(el);

        var names = entries.map(function (e) {
            return Object.prototype.hasOwnProperty.call(BANDS, e.key) ? BANDS[e.key]() : e.name;
        });
        var values = entries.map(function (e) { return e.value; });

        chart.setOption({
            tooltip: { trigger: 'axis', confine: true, axisPointer: { type: 'shadow' } },
            aria: { enabled: true },
            grid: { left: 50, right: 20, top: 20, bottom: 40 },
            xAxis: {
                type: 'category', data: names,
                axisLabel: { fontSize: THEME.fontSize, rotate: names.length > 6 ? 30 : 0 }
            },
            yAxis: { type: 'value', minInterval: 1 },
            series: [{
                type: 'bar', data: values,
                itemStyle: {
                    color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                        { offset: 0, color: COLORS[0] }, { offset: 1, color: THEME.gradientEnd }
                    ]),
                    borderRadius: [3, 3, 0, 0]
                },
                barMaxWidth: THEME.barMaxWidthWide
            }]
        });
        chart.csvRows = function () {
            return ns.entryCsvRows(names.map(function (name, i) { return { name: name, value: values[i] }; }));
        };
        return chart;
    };
})();
;

/* ---- js/dashboard-charts-wordcloud.js ---- */
/**
 * Word cloud chart builder with a word-count slider and an optional language
 * toggle.
 *
 * Accepts either shape:
 *   - flat `[{name, value, itemId?}]` — a single cloud (e.g. subjects, or the
 *     in-PHP transcript fallback);
 *   - `{languages: ['en','fr',…], byLang: {en:[…], fr:[…]}}` — a per-language
 *     cloud (the lemmatised word-cloud inputs), rendered with a language toggle.
 *
 * Entries flagged `generic` (the words of scholarly prose in the abstract
 * and full-text clouds: "article", "study") start hidden, behind a "Show
 * common academic words" checkbox. Entries with `docs` (the full-text cloud,
 * whose values are weights) name in the tooltip how many texts use the word.
 *
 * Falls back to a bar chart if the echarts-wordcloud extension is unavailable.
 * Registers into window.RV.charts for the dashboard orchestrator.
 */
(function () {
    'use strict';

    var ns = window.RV;
    var COLORS = ns.COLORS;
    var initChart = ns.initChart;
    var toEntries = ns.toEntries, addClickHandler = ns.addClickHandler;

    ns.charts = ns.charts || {};

    // Resolved at load with literal keys, so the string extractor sees them.
    var LANG_NAMES = {
        all: ns.t('langAll', 'All'),
        en: ns.t('langEnglish', 'English'),
        fr: ns.t('langFrench', 'French'),
        de: ns.t('langGerman', 'German'),
        pt: ns.t('langPortuguese', 'Portuguese')
    };

    var _wordCloudOk = null;
    function isWordCloudAvailable() {
        if (_wordCloudOk !== null) return _wordCloudOk;
        try {
            var d = document.createElement('div');
            d.style.cssText = 'width:1px;height:1px;position:absolute;left:-9999px';
            document.body.appendChild(d);
            var c = echarts.init(d);
            c.setOption({ series: [{ type: 'wordCloud', data: [{ name: 'x', value: 1 }] }] });
            c.dispose(); document.body.removeChild(d);
            _wordCloudOk = true;
        } catch (e) { _wordCloudOk = false; }
        return _wordCloudOk;
    }

    ns.charts.buildWordCloud = function (el, data, siteBase, dashboard) {
        // Multilingual shape carries byLang; anything else is a flat list.
        var multi = !!(data && !Array.isArray(data) && data.byLang);
        var langs = multi
            ? ((data.languages && data.languages.length) ? data.languages.slice() : Object.keys(data.byLang))
            : [];
        var curLang = multi ? langs[0] : null;

        var hideGeneric = true;
        function rawFor() {
            var list = toEntries(multi ? (data.byLang[curLang] || []) : data);
            return hideGeneric ? list.filter(function (e) { return !e.generic; }) : list;
        }
        var entries = rawFor();
        if (!entries.length) return;
        if (!isWordCloudAvailable()) return ns.charts.buildBarChart(el, rawFor(), siteBase, dashboard);

        var chart = initChart(el);
        chart._noDecal = true;

        function defaultCount() {
            var t = entries.length;
            return Math.min(t, t > 100 ? 80 : 30);
        }

        // Larger fonts fill more of the (wide) panel and read better; the grid
        // scales with them so words still don't collide after the bump.
        function wordCloudOption(count) {
            var slice = entries.slice(0, count);
            // The type is set in pixels, so a cloud in a fullscreen panel would
            // stay its page size in the middle of the stage. There it scales
            // with the stage's area over a wide panel's (1100 × 350), up to
            // 1.8×; on the page it is exactly as it was.
            var scale = el.closest('.rv-fullscreen')
                ? Math.min(1.8, Math.max(1, Math.sqrt(el.clientWidth * el.clientHeight / (1100 * 350))))
                : 1;
            var minFont = Math.round((count > 100 ? 12 : count > 50 ? 14 : 16) * scale);
            var maxFont = Math.round((count > 100 ? 72 : count > 50 ? 84 : (count > 10 ? 96 : 110)) * scale);
            var grid = Math.round((count > 100 ? 6 : count > 50 ? 8 : 10) * scale);
            return {
                tooltip: {
                    confine: true,
                    // A full-text cloud's value is a weight, not a count: it
                    // says instead how many texts use the word (`docs`).
                    formatter: function (p) {
                        var docs = p.data && p.data.docs;
                        return echarts.format.encodeHTML(p.name) + ns.COLON + (docs
                            ? ns.fill(ns.t('usedInTexts', 'used in {count} texts'), { count: docs })
                            : p.value);
                    }
                },
                // clear() drops initChart's description, so restate the panel's.
                aria: { enabled: true, label: { description: el.getAttribute('aria-label') || undefined } },
                series: [{
                    type: 'wordCloud',
                    shape: function (theta) {
                        var cos = Math.abs(Math.cos(theta));
                        var sin = Math.abs(Math.sin(theta));
                        return 1 / Math.max(cos, sin);
                    },
                    sizeRange: [minFont, maxFont],
                    rotationRange: [-45, 45], rotationStep: 15, gridSize: grid,
                    drawOutOfBound: false, shrinkToFit: true,
                    layoutAnimation: count <= 100 && !ns.prefersReducedMotion() && !ns._still,
                    left: 'center', top: 'center', width: '100%', height: '100%',
                    textStyle: {
                        fontFamily: ns.THEME.fontFamily
                    },
                    emphasis: { textStyle: { fontWeight: 'bold', shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.3)' } },
                    data: slice.map(function (e, i) {
                        // By rank, so a word keeps its colour when the cloud is redrawn.
                        var color = COLORS[ns.TEXT_STOPS[i % ns.TEXT_STOPS.length]];
                        return { name: e.name, value: e.value, itemId: e.itemId, docs: e.docs, textStyle: { color: color } };
                    })
                }]
            };
        }

        // echarts-wordcloud lays out asynchronously; clear() before each relayout
        // so an in-flight pass isn't painted over (the "stacked words" bug).
        function render(count) {
            chart.clear();
            chart.setOption(wordCloudOption(count));
        }

        render(defaultCount());
        // A light/dark switch re-renders in place (its words take the live
        // palette) instead of the dashboard's dispose-and-rebuild, which
        // would duplicate the language and word-count controls below.
        chart._rvRebuild = function () {
            render(sliderInput ? parseInt(sliderInput.value, 10) : defaultCount());
        };
        // Every word of the language on screen, not only those the slider shows.
        chart.csvRows = function () { return ns.entryCsvRows(entries, ns.t('word', 'Word')); };
        // entries is reassigned on a language switch, so hand over a getter: the
        // handler then reads the current language's list, never the first one.
        addClickHandler(chart, function () { return entries; }, siteBase);

        var panel = el.closest('.chart-panel');
        if (!panel) return chart;
        // Entering or leaving fullscreen changes the scale above: lay the cloud
        // out again once the panel has its new size.
        panel.addEventListener('rv-fullscreenchange', function () {
            if (chart.isDisposed()) return;
            requestAnimationFrame(function () {
                if (!chart.isDisposed()) chart._rvRebuild();
            });
        });
        var desc = panel.querySelector('.chart-description');
        var anchor = desc ? desc.nextSibling : el;

        var sliderInput = null, sliderValue = null, relayoutTimer = null, genericCaption = null;

        // After a language switch or the academic-words checkbox: re-read the
        // entries, clamp the slider to the new list, and lay the cloud out again.
        function refresh() {
            entries = rawFor();
            if (sliderInput) {
                sliderInput.max = String(entries.length);
                var n = Math.min(parseInt(sliderInput.value, 10), entries.length);
                sliderInput.value = String(n);
                sliderValue.textContent = n;
            }
            if (genericCaption) genericCaption.textContent = genericLabel();
            render(sliderInput ? parseInt(sliderInput.value, 10) : defaultCount());
        }

        // Language toggle — only when the data carries more than one language.
        if (multi && langs.length > 1) {
            var langBar = document.createElement('div');
            langBar.className = 'rv-word-langs';
            langBar.setAttribute('role', 'group');
            langBar.setAttribute('aria-label', ns.t('language', 'Language'));
            langs.forEach(function (code) {
                var b = document.createElement('button');
                b.type = 'button';
                b.className = 'rv-word-lang' + (code === curLang ? ' is-active' : '');
                b.setAttribute('data-print', '');   // the active language names what printed
                b.setAttribute('aria-pressed', code === curLang ? 'true' : 'false');
                b.textContent = LANG_NAMES[code] || code.toUpperCase();
                b.addEventListener('click', function () {
                    if (code === curLang) return;
                    curLang = code;
                    langBar.querySelectorAll('.rv-word-lang').forEach(function (x) {
                        x.classList.remove('is-active');
                        x.setAttribute('aria-pressed', 'false');
                    });
                    b.classList.add('is-active');
                    b.setAttribute('aria-pressed', 'true');
                    refresh();
                });
                langBar.appendChild(b);
            });
            panel.insertBefore(langBar, anchor);
            anchor = langBar.nextSibling;
        }

        // Word-count slider.
        if (entries.length > 5) {
            var dc = defaultCount();
            var slider = document.createElement('div');
            slider.className = 'rv-word-slider';
            // eslint-disable-next-line no-unsanitized/property -- escaped caption + numbers
            slider.innerHTML = '<label><span class="rv-word-slider-caption">' + ns.escapeHtml(ns.t('words', 'Number of words')) + '</span>'
                + '<input type="range" min="5" max="' + entries.length + '" value="' + dc + '" step="1">'
                + '<span class="rv-word-slider-value">' + dc + '</span></label>';
            panel.insertBefore(slider, anchor);
            sliderInput = slider.querySelector('input');
            sliderValue = slider.querySelector('.rv-word-slider-value');
            sliderInput.addEventListener('input', function () {
                sliderValue.textContent = this.value;
                var n = parseInt(this.value, 10);
                clearTimeout(relayoutTimer);
                relayoutTimer = setTimeout(function () { render(n); }, 180);
            });
            anchor = slider.nextSibling;
        }

        // The academic-words checkbox — only when some cloud flags such words.
        // Its caption names the current language's three most frequent ones.
        function genericLabel() {
            var words = toEntries(multi ? (data.byLang[curLang] || []) : data)
                .filter(function (e) { return e.generic; }).slice(0, 3)
                .map(function (e) { return e.name; });
            var label = ns.t('showAcademicWords', 'Show common academic words');
            return words.length ? label + ' (' + words.join(', ') + '…)' : label;
        }
        var hasGeneric = (multi ? langs.map(function (code) { return data.byLang[code]; }) : [data])
            .some(function (list) { return toEntries(list).some(function (e) { return e.generic; }); });
        if (hasGeneric) {
            var toggle = document.createElement('label');
            toggle.className = 'rv-word-generic';
            var box = document.createElement('input');
            box.type = 'checkbox';
            genericCaption = document.createElement('span');
            genericCaption.textContent = genericLabel();
            toggle.appendChild(box);
            toggle.appendChild(genericCaption);
            box.addEventListener('change', function () {
                hideGeneric = !box.checked;
                refresh();
            });
            panel.insertBefore(toggle, anchor);
        }

        return chart;
    };
})();
;

/* ---- js/dashboard-charts-gantt.js ---- */
/**
 * Gantt chart builder: project timelines with start/end date bars.
 *
 * Registers into window.RV.charts for the dashboard orchestrator.
 */
(function () {
    'use strict';

    var ns = window.RV;
    var THEME = ns.THEME, COLORS = ns.COLORS;
    var initChart = ns.initChart, truncateLabel = ns.truncateLabel;

    ns.charts = ns.charts || {};

    ns.charts.buildGantt = function (el, data, siteBase) {
        if (!data || !data.length) return;
        var chart = initChart(el);
        var projects = data.slice().reverse();
        var names = projects.map(function (p) { return p.name; });
        var minYear = 9999, maxYear = 0;

        // The dates are calendar days ("2021-01-01"), which parse as UTC
        // midnight. Every reading below is in UTC too: in the visitor's own
        // zone, west of Greenwich, that midnight is still the previous day, and
        // a project starting in January read "Dec 2020" on a year-early axis.
        var barData = projects.map(function (p, i) {
            var start = new Date(p.start).getTime();
            var end = new Date(p.end).getTime();
            var sy = new Date(p.start).getUTCFullYear();
            var ey = new Date(p.end).getUTCFullYear();
            if (sy < minYear) minYear = sy;
            if (ey > maxYear) maxYear = ey;
            return {
                name: p.name, value: [i, start, end, p.itemId],
                itemStyle: { color: COLORS[i % COLORS.length], borderRadius: 3 }
            };
        });

        chart.setOption({
            // The time axis labels its ticks in UTC, like the bars.
            useUTC: true,
            tooltip: {
                confine: true,
                formatter: function (params) {
                    var v = params.value;
                    var dateOptions = { year: 'numeric', month: 'short', timeZone: 'UTC' };
                    var s = ns.formatDate(v[1], dateOptions);
                    var e = ns.formatDate(v[2], dateOptions);
                    return '<strong>' + echarts.format.encodeHTML(params.name) + '</strong><br/>' + s + ' \u2192 ' + e;
                }
            },
            aria: { enabled: true },
            // Sized to the real label width (ECharts 6 outer bounds), not a fixed 220px.
            grid: { left: 8, right: 30, top: 10, bottom: 30 },
            xAxis: {
                type: 'time',
                min: Date.UTC(minYear, 0, 1),
                max: Date.UTC(maxYear + 1, 0, 1),
                axisLabel: { fontSize: THEME.fontSize, hideOverlap: true }
            },
            yAxis: {
                type: 'category', data: names,
                axisLabel: {
                    fontSize: THEME.fontSize, width: 200, overflow: 'truncate',
                    formatter: function (v) { return truncateLabel(v, 28); }
                }
            },
            series: [{
                type: 'custom',
                renderItem: function (params, api) {
                    var catIdx = api.value(0);
                    var start = api.coord([api.value(1), catIdx]);
                    var end = api.coord([api.value(2), catIdx]);
                    var height = api.size([0, 1])[1] * 0.6;
                    return {
                        type: 'rect', shape: { x: start[0], y: start[1] - height / 2, width: end[0] - start[0], height: height },
                        style: api.style()
                    };
                },
                encode: { x: [1, 2], y: 0 },
                data: barData
            }]
        });

        chart.on('click', function (p) {
            if (p.value && p.value[3] && siteBase && ns.confirmOpen(chart, p)) window.location.href = ns.itemUrl(siteBase, p.value[3]);
        });
        // Project, start, end as calendar days (read in UTC, like the bars),
        // top to bottom as drawn: the generic series walk wrote each bar as
        // "row | start ms | end ms | item id".
        function day(ms) {
            return isFinite(ms) ? new Date(ms).toISOString().slice(0, 10) : '';
        }
        chart.csvRows = function () {
            return [[ns.t('ganttProject', 'Project'), ns.t('ganttStart', 'Start'), ns.t('ganttEnd', 'End')]]
                .concat(barData.slice().reverse().map(function (bar) {
                    return [bar.name, day(bar.value[1]), day(bar.value[2])];
                }));
        };
        return chart;
    };
})();
;

/* ---- js/dashboard-charts-heatmap.js ---- */
/**
 * Heatmap chart builder: cross-tabulation matrix (e.g. type × language).
 *
 * Registers into window.RV.charts for the dashboard orchestrator.
 */
(function () {
    'use strict';

    var ns = window.RV;
    var THEME = ns.THEME;
    var initChart = ns.initChart, truncateLabel = ns.truncateLabel;

    ns.charts = ns.charts || {};

    ns.charts.buildHeatmap = function (el, data) {
        if (!data || !data.rows || !data.cols || !data.values) return;
        var chart = initChart(el);
        chart._noDecal = true;
        var maxVal = 0;
        data.values.forEach(function (v) { if (v[2] > maxVal) maxVal = v[2]; });

        chart.setOption({
            tooltip: {
                confine: true,
                formatter: function (p) {
                    return echarts.format.encodeHTML(data.rows[p.value[1]]) + ' \u00d7 '
                        + echarts.format.encodeHTML(data.cols[p.value[0]]) + ns.COLON + p.value[2];
                }
            },
            aria: { enabled: true },
            // Extra right margin keeps the calculable visualMap (the draggable
            // slider) clear of the cells; extra bottom margin gives the angled
            // x-axis labels room so none are clipped.
            grid: { left: 130, right: 92, top: 12, bottom: 104 },
            xAxis: {
                type: 'category', data: data.cols,
                // interval: 0 forces every column label to render (ECharts otherwise
                // drops some when they crowd); a longer truncation keeps them legible.
                axisLabel: {
                    interval: 0, rotate: 35, fontSize: THEME.fontSize,
                    formatter: function (v) { return truncateLabel(v, 22); }
                }
            },
            yAxis: {
                type: 'category', data: data.rows,
                axisLabel: { interval: 0, fontSize: THEME.fontSize, formatter: function (v) { return truncateLabel(v, 22); } }
            },
            visualMap: {
                min: 0, max: maxVal || 1, calculable: true, orient: 'vertical', right: 12, top: 'center',
                inRange: { color: ns.accentRamp() }
            },
            series: [{
                type: 'heatmap', data: data.values,
                label: { show: true, fontSize: THEME.fontSizeMin },
                emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.3)' } }
            }],
            // On narrow (mobile) widths the matrix gets too dense: the per-cell
            // value labels overlap into an unreadable smear and the wide left/right
            // margins starve the cells. So below 560/380px we hide the colour-scale,
            // reclaim the margins, steepen the axis labels and cut them shorter, at the
            // smallest type token (THEME.fontSizeMin, never below it), and drop the cell
            // numbers (the colour ramp + tap tooltip still carry the value). ECharts
            // re-evaluates the matching query automatically on every resize.
            media: [
                {
                    query: { maxWidth: 560 },
                    option: {
                        grid: { left: 94, right: 14, top: 8, bottom: 96 },
                        xAxis: { axisLabel: { rotate: 55, fontSize: THEME.fontSizeMin, formatter: function (v) { return truncateLabel(v, 14); } } },
                        yAxis: { axisLabel: { fontSize: THEME.fontSizeMin, formatter: function (v) { return truncateLabel(v, 14); } } },
                        visualMap: { show: false },
                        series: [{ label: { show: false } }]
                    }
                },
                {
                    query: { maxWidth: 380 },
                    option: {
                        grid: { left: 78, right: 8, top: 6, bottom: 88 },
                        xAxis: { axisLabel: { rotate: 90, fontSize: THEME.fontSizeMin, formatter: function (v) { return truncateLabel(v, 10); } } },
                        yAxis: { axisLabel: { fontSize: THEME.fontSizeMin, formatter: function (v) { return truncateLabel(v, 10); } } },
                        visualMap: { show: false },
                        series: [{ label: { show: false } }]
                    }
                }
            ]
        });
        // Each cell is [column index, row index, count]: the generic series walk
        // in ns.chartCsvRows would label it by its position in the data and write
        // the triple as its value. Resolve both labels as the tooltip does, so
        // the CSV and the data table read like the picture.
        chart.csvRows = function () {
            var cells = data.values.filter(function (v) {
                return data.rows[v[1]] != null && data.cols[v[0]] != null;
            }).sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; });
            return [[ns.t('row', 'Row'), ns.t('column', 'Column'), ns.t('value', 'Value')]]
                .concat(cells.map(function (v) { return [data.rows[v[1]], data.cols[v[0]], v[2]]; }));
        };
        // Re-apply the theme-aware ramp when the light/dark theme toggles.
        chart._rvRebuild = function () {
            chart.setOption({ visualMap: { inRange: { color: ns.accentRamp() } } });
        };
        return chart;
    };
})();
;

/* ---- js/dashboard-charts-chord.js ---- */
/**
 * Chord diagram builder: circular graph for co-occurrence relationships.
 *
 * Registers into window.RV.charts for the dashboard orchestrator.
 */
(function () {
    'use strict';

    var ns = window.RV;
    var THEME = ns.THEME, COLORS = ns.COLORS;
    var initChart = ns.initChart;

    ns.charts = ns.charts || {};

    /** A subject's circle, in px. */
    ns.chordNodeSize = function (n) { return Math.max(10, Math.min(40, n.value * 2)); };

    /**
     * The ring's box and its labels' width. The names radiate outwards from the
     * ring, and ECharts fits the ring alone to the panel, so its longest names
     * ran off the edge: here each side keeps the room its labels are cut to,
     * with an ellipsis (the tooltip has the full name): what the longest
     * needs, up to about a fifth of the panel's shorter side.
     *
     * @param {HTMLElement} el      the chart container
     * @param {Array} nodes         every node it will draw
     * @param {number} [footer]     px to leave free below (a play control)
     */
    ns.chordRing = function (el, nodes, footer) {
        var side = Math.min(el.clientWidth || 600, (el.clientHeight || 350) - (footer || 0));
        var longest = 0, largest = 0;
        nodes.forEach(function (n) {
            longest = Math.max(longest, String(n.name).length);
            largest = Math.max(largest, ns.chordNodeSize(n));
        });
        // About 6.5px a character at this size; a circle sits between ring and label.
        var room = Math.round(Math.min(longest * 6.5, Math.max(56, Math.min(130, side * 0.22))));
        var margin = room + Math.round(largest / 2) + 8;
        return {
            box: { left: margin, right: margin, top: margin, bottom: margin + (footer || 0) },
            label: { width: room, overflow: 'truncate', ellipsis: '…' }
        };
    };

    ns.charts.buildChord = function (el, data, siteBase) {
        if (!data || !data.nodes || !data.links || data.nodes.length < 2) return;
        var chart = initChart(el);
        chart._noDecal = true;
        var ring = ns.chordRing(el, data.nodes);

        chart.setOption({
            tooltip: {
                confine: true,
                formatter: function (p) {
                    if (p.dataType === 'node') return '<strong>' + echarts.format.encodeHTML(p.name) + '</strong>';
                    if (p.dataType === 'edge') {
                        return echarts.format.encodeHTML(p.data.source) + ' \u2194 '
                            + echarts.format.encodeHTML(p.data.target) + ns.COLON + p.data.value;
                    }
                    return '';
                }
            },
            aria: { enabled: true },
            series: [Object.assign({
                type: 'graph', layout: 'circular', circular: { rotateLabel: true },
                data: data.nodes.map(function (n, i) {
                    return {
                        name: n.name, symbolSize: ns.chordNodeSize(n),
                        itemStyle: { color: COLORS[i % COLORS.length] },
                        itemId: n.itemId
                    };
                }),
                links: data.links.map(function (l) {
                    return {
                        source: l.source, target: l.target, value: l.value,
                        lineStyle: { width: Math.max(1, Math.min(6, l.value)), curveness: 0.3, opacity: 0.5 }
                    };
                }),
                roam: true,
                label: Object.assign({ show: true, position: 'right', fontSize: THEME.fontSize - 1 }, ring.label),
                emphasis: { focus: 'adjacency', lineStyle: { width: 4, opacity: 0.9 } }
            }, ring.box)]
        });

        ns.zoomableGraph(el, chart);
        chart.csvRows = function () { return ns.linkCsvRows(data.links); };
        chart.on('click', function (p) {
            if (p.dataType === 'node' && p.data.itemId && siteBase && ns.confirmOpen(chart, p)) window.location.href = ns.itemUrl(siteBase, p.data.itemId);
        });
        return chart;
    };
})();
;

/* ---- js/dashboard-charts-sankey.js ---- */
/**
 * Sankey diagram builder: flow from contributors through projects to types.
 *
 * Registers into window.RV.charts for the dashboard orchestrator.
 */
(function () {
    'use strict';

    var ns = window.RV;
    var THEME = ns.THEME, COLORS = ns.COLORS;
    var initChart = ns.initChart, truncateLabel = ns.truncateLabel;

    ns.charts = ns.charts || {};

    ns.charts.buildSankey = function (el, data) {
        if (!data || !data.nodes || !data.links || data.links.length < 1) return;
        var chart = initChart(el);
        chart._noDecal = true;

        // On a phone the three columns stand about 110px apart: a longer name ran
        // over the next column, or off the panel in the last one. The tooltip
        // and the data table carry the full names.
        var wide = { left: '5%', right: '20%', label: { width: null, overflow: 'none' } };
        var narrow = { left: 4, right: 88, label: { width: 76, overflow: 'truncate' } };

        chart.setOption({ baseOption: {
            tooltip: { trigger: 'item', confine: true },
            aria: { enabled: true, decal: { show: ns._decalEnabled } },
            series: [{
                type: 'sankey', layout: 'none',
                emphasis: { focus: 'adjacency' },
                nodeAlign: 'left', orient: 'horizontal',
                nodeWidth: 20, nodeGap: 10,
                lineStyle: { color: 'gradient', curveness: 0.5, opacity: 0.4 },
                label: {
                    fontSize: THEME.fontSize,
                    formatter: function (p) { return truncateLabel(p.name, 25); }
                },
                data: data.nodes.map(function (n, i) {
                    return { name: n.name, itemStyle: { color: COLORS[i % COLORS.length] } };
                }),
                links: data.links
            }]
        }, media: [{ query: { maxWidth: 560 }, option: { series: [narrow] } }, { option: { series: [wide] } }] });
        chart.csvRows = function () { return ns.linkCsvRows(data.links); };
        return chart;
    };
})();
;

/* ---- js/dashboard-charts-sunburst.js ---- */
/**
 * Sunburst chart builder: hierarchical radial chart (type > language > subject).
 *
 * Registers into window.RV.charts for the dashboard orchestrator.
 */
(function () {
    'use strict';

    var ns = window.RV;
    var THEME = ns.THEME;
    var initChart = ns.initChart;

    ns.charts = ns.charts || {};

    ns.charts.buildSunburst = function (el, data, siteBase, dashboard) {
        if (!data || !data.length) return;
        var chart = initChart(el);
        // The inner ring holds the types the other charts of the page colour;
        // ECharts gives its nodes the series' colours in order, and shades the
        // outer rings from them.
        var scale = ns.categoryScale('sunburst', data, dashboard);

        chart.setOption({
            tooltip: {
                confine: true,
                formatter: function (p) {
                    var enc = echarts.format.encodeHTML;
                    // A slice's size shares an item out among its languages and
                    // subjects, so it can be a fraction; `items` counts whole ones.
                    return enc(p.name || '') + ns.COLON
                        + enc(ns.plural(ns.nodeItems(p.data, p.value), 'item', 'item', 'items', true));
                }
            },
            aria: { enabled: true, decal: { show: ns._decalEnabled } },
            series: [{
                type: 'sunburst',
                data: data,
                color: data.map(function (node) { return scale.color(node.name); }),
                radius: ['10%', '90%'],
                sort: null,
                emphasis: { focus: 'ancestor' },
                levels: [
                    {},
                    { r0: '10%', r: '40%', label: { fontSize: THEME.fontSize, rotate: 'tangential' }, itemStyle: { borderWidth: 2 } },
                    { r0: '40%', r: '65%', label: { fontSize: THEME.fontSize - 1, rotate: 'tangential' }, itemStyle: { borderWidth: 1 } },
                    { r0: '65%', r: '90%', label: { show: false }, itemStyle: { borderWidth: 0.5 } }
                ]
            }]
        });
        // Every ring segment with its whole path (core/toolbar.js), for the CSV
        // and the data table: the generic series walk saw the inner ring only.
        chart.csvRows = function () { return ns.hierarchyCsvRows(data); };
        return chart;
    };
})();
;

/* ---- js/dashboard-charts-stacked-timeline.js ---- */
/**
 * Stacked timeline builder: items per year stacked by resource type.
 *
 * Registers into window.RV.charts for the dashboard orchestrator.
 */
(function () {
    'use strict';

    var ns = window.RV;
    var THEME = ns.THEME;
    var initChart = ns.initChart;
    var buildDataZoom = ns.buildDataZoom;

    ns.charts = ns.charts || {};

    ns.charts.buildStackedTimeline = function (el, data, siteBase, dashboard) {
        if (!data || !data.years || !data.series) return;
        var chart = initChart(el);

        // Every year from first to last, and a colour per type that the pie of
        // types shares; the types past the palette's end stack as "Other"
        // (core/base.js, core/categories.js).
        var full = ns.fillYearSeries(data);
        var scale = ns.categoryScale(el.getAttribute('data-chart'), data, dashboard);
        var series = ns.foldCategories(full.series, scale, ns.sumSeries).map(function (s) {
            return {
                name: s.name, type: 'bar', stack: 'total',
                data: s.data,
                itemStyle: { color: scale.color(s.name) },
                emphasis: { focus: 'series' }
            };
        });

        var zoom = buildDataZoom(full.years.length);
        chart.setOption({
            // Only the types published that year, largest first.
            tooltip: { trigger: 'axis', confine: true, formatter: ns.axisTooltip },
            aria: { enabled: true, decal: { show: ns._decalEnabled } },
            dataZoom: zoom,
            legend: { bottom: zoom.length ? 50 : 5, textStyle: { fontSize: THEME.fontSize }, type: 'scroll' },
            grid: { left: 50, right: 20, top: 20, bottom: zoom.length ? 110 : 55 },
            xAxis: {
                type: 'category', data: full.years,
                axisLabel: { rotate: full.years.length > 15 ? 45 : 0, fontSize: THEME.fontSize }
            },
            yAxis: { type: 'value', minInterval: 1 },
            series: series
        });
        chart.csvRows = function () { return ns.yearSeriesCsvRows(full); };
        return chart;
    };
})();
;

/* ---- js/dashboard-charts-beeswarm.js ---- */
/**
 * Beeswarm chart builder: scatter with jitter for categorical × value data.
 *
 * Registers into window.RV.charts for the dashboard orchestrator.
 *
 * Data format (array of points):
 *   [{ category: string, value: number, label: string, size: number, itemId: number }]
 */
(function () {
    'use strict';

    var ns = window.RV;
    var THEME = ns.THEME, COLORS = ns.COLORS;
    var initChart = ns.initChart, truncateLabel = ns.truncateLabel;

    ns.charts = ns.charts || {};

    ns.charts.buildBeeswarm = function (el, data, siteBase) {
        if (!data || !data.length) return;
        var chart = initChart(el);

        // Extract unique categories (preserve order from data)
        var catOrder = [];
        var catSet = {};
        data.forEach(function (d) {
            if (!catSet[d.category]) {
                catSet[d.category] = true;
                catOrder.push(d.category);
            }
        });

        // Category index map
        var catIdx = {};
        catOrder.forEach(function (c, i) { catIdx[c] = i; });

        // Compute size range for bubble scaling
        var minSize = Infinity, maxSize = 0;
        data.forEach(function (d) {
            if (d.size < minSize) minSize = d.size;
            if (d.size > maxSize) maxSize = d.size;
        });
        var sizeRange = maxSize - minSize || 1;
        var minSymbol = 10, maxSymbol = 36;

        // Build scatter data: [start year, section index]. The y-axis spreads
        // points within their section band itself (ECharts 6 axis jitter).
        var seriesData = data.map(function (d) {
            var y = catIdx[d.category];
            var normSize = (d.size - minSize) / sizeRange;
            var symbolSize = minSymbol + normSize * (maxSymbol - minSymbol);
            return {
                value: [d.value, y],
                symbolSize: symbolSize,
                // borderColor (= --surface) supplied by the theme so the dot
                // outline matches the panel in light/dark.
                itemStyle: {
                    color: COLORS[catIdx[d.category] % COLORS.length],
                    opacity: 0.85,
                    borderWidth: 1
                },
                _label: d.label,
                _size: d.size,
                _category: d.category,
                _itemId: d.itemId
            };
        });

        // Compute value range for axis
        var values = data.map(function (d) { return d.value; });
        var minVal = Math.min.apply(null, values);
        var maxVal = Math.max.apply(null, values);

        chart.setOption({
            tooltip: {
                confine: true,
                formatter: function (params) {
                    var d = params.data;
                    var enc = echarts.format.encodeHTML;
                    return '<strong>' + enc(d._label) + '</strong>'
                        + '<br/>' + enc(ns.t('beeswarmSection', 'Section:')) + ' ' + enc(d._category)
                        + '<br/>' + enc(ns.t('beeswarmStart', 'Start:')) + ' ' + enc(d.value[0])
                        + '<br/>' + enc(ns.t('beeswarmItems', 'Items:')) + ' ' + enc(d._size);
                }
            },
            aria: { enabled: true },
            // Sized to the real label width (ECharts 6 outer bounds).
            grid: { left: 8, right: 30, top: 20, bottom: 40 },
            xAxis: {
                type: 'value',
                name: ns.t('beeswarmStartYear', 'Start year'),
                nameLocation: 'center',
                nameGap: 25,
                min: minVal - 1,
                max: maxVal + 1,
                axisLabel: {
                    fontSize: THEME.fontSize,
                    formatter: function (v) { return String(Math.round(v)); }
                }
            },
            yAxis: {
                type: 'category',
                data: catOrder,
                // A true beeswarm: ECharts places each point in its band
                // without overlap (jitterOverlap: false, deterministic), where a
                // hashed offset used to stack equal start years on one another.
                jitter: Math.max(8, Math.round(((el.clientHeight || 420) - 60) / Math.max(1, catOrder.length) * 0.8)),
                jitterOverlap: false,
                jitterMargin: 1,
                axisLabel: {
                    fontSize: THEME.fontSize,
                    width: 140,
                    overflow: 'truncate',
                    formatter: function (v) { return truncateLabel(v, 22); }
                },
                axisTick: { show: false },
                splitLine: { show: true, lineStyle: { type: 'dashed', opacity: 0.3 } }
            },
            series: [{
                type: 'scatter',
                data: seriesData,
                emphasis: {
                    itemStyle: {
                        shadowBlur: 10,
                        shadowColor: 'rgba(0,0,0,0.3)'
                    }
                }
            }]
        });

        // Section, project, start year and items, section by section, for the
        // CSV and the data table: the generic series walk wrote each dot as
        // "year | section index".
        chart.csvRows = function () {
            var rows = [[ns.t('beeswarmSectionColumn', 'Section'), ns.t('beeswarmProjectColumn', 'Project'),
                ns.t('beeswarmStartYear', 'Start year'), ns.t('beeswarmItemsColumn', 'Items')]];
            data.slice().sort(function (a, b) {
                return catIdx[a.category] - catIdx[b.category] || a.value - b.value;
            }).forEach(function (d) {
                rows.push([d.category, d.label, String(d.value), d.size]);
            });
            return rows;
        };

        // Click to navigate to project page
        chart.on('click', function (params) {
            if (params.data && params.data._itemId && siteBase && ns.confirmOpen(chart, params)) {
                window.location.href = ns.itemUrl(siteBase, params.data._itemId);
            }
        });
        chart.getZr().on('mousemove', function (e) {
            chart.getZr().setCursorStyle(e.target ? 'pointer' : 'default');
        });

        return chart;
    };
})();
;

/* ---- js/dashboard-charts-map.js ---- */
/**
 * Map chart builders: geographic origins map, self-location mini map.
 *
 * Registers into window.RV.charts for the dashboard orchestrator.
 */
(function () {
    'use strict';

    var ns = window.RV;
    var THEME = ns.THEME, COLORS = ns.COLORS;
    var truncateLabel = ns.truncateLabel, getBasemapStyle = ns.getBasemapStyle;
    var esc = ns.escapeHtml;

    ns.charts = ns.charts || {};

    /* -- Shared by the two bubble layers -- */

    /**
     * The radius of a bubble, as an expression on `property`. Square-root
     * scale, so its AREA follows its items, as on the co-author map. It ends at
     * the largest place on the map, not at a fixed 200, past which a place of
     * 3,000 items was drawn no larger than one of 200; a cluster of several
     * goes on growing, more slowly, up to every item on the map.
     */
    function bubbleRadius(property, lists) {
        var top = 4, all = 0;
        lists.forEach(function (rows) {
            var sum = 0;
            rows.forEach(function (row) { sum += Number(row.value) || 0; top = Math.max(top, Number(row.value) || 0); });
            all = Math.max(all, sum);
        });
        var scale = ['interpolate', ['linear'], ['sqrt', ['get', property]], 1, 6, Math.sqrt(top), 26];
        return all > top ? scale.concat([Math.sqrt(all), 38]) : scale;
    }

    /**
     * A clustered GeoJSON source of places. A cluster adds up its places'
     * items (`items`), the figure its bubble shows: the bubbles count items,
     * and a cluster that counted places read as "3" over three hundred items.
     */
    function placesSource(features) {
        return {
            type: 'geojson',
            data: { type: 'FeatureCollection', features: features },
            cluster: true, clusterMaxZoom: 8, clusterRadius: 40,
            clusterProperties: { items: ['+', ['get', 'value']] }
        };
    }

    /** The point feature of one row; `row` finds it again on a click, where a name may not be unique. */
    function placeFeature(loc, row) {
        return {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [loc.lon, loc.lat] },
            properties: { name: loc.name, value: Number(loc.value) || 0, itemId: loc.itemId, row: row }
        };
    }

    /** A cluster's figure, grouped as the page's language groups it. */
    function clusterLabel() {
        return ['number-format', ['get', 'items'], { locale: ns.locale, 'max-fraction-digits': 0 }];
    }

    /* -- Map popup builder -- */

    function buildMapPopup(props, locItems, page, perPage, siteBase) {
        var total = locItems.length;
        var totalPages = Math.ceil(total / perPage);
        var start = page * perPage;
        var pageItems = locItems.slice(start, start + perPage);

        var h = '<div class="rv-popup-content">';
        h += '<strong>' + ns.escapeHtml(props.name || '') + '</strong>';
        h += ' <span class="rv-popup-count">' + esc(ns.plural(props.value, 'item', 'item', 'items', true)) + '</span>';

        if (pageItems.length) {
            h += '<ul class="rv-popup-items">';
            pageItems.forEach(function (it) {
                var url = siteBase ? ns.itemUrl(siteBase, it.id) : '#';
                var title = truncateLabel(it.title, 55);
                h += '<li><a href="' + esc(url) + '">' + esc(title) + '</a></li>';
            });
            h += '</ul>';
        }

        if (totalPages > 1) {
            // Both buttons always: one that goes away takes the focus with it.
            var button = function (to, label, arrow) {
                return '<button type="button" data-page="' + to + '" aria-label="' + esc(label) + '"'
                    + (to < 0 || to >= totalPages ? ' disabled' : '') + '>' + arrow + '</button>';
            };
            h += '<div class="rv-popup-pagination" role="group" aria-label="' + esc(ns.t('pages', 'Pages')) + '">';
            h += button(page - 1, ns.t('previousPage', 'Previous page'), '\u2190');
            h += '<span>' + (page + 1) + ' / ' + totalPages + '</span>';
            h += button(page + 1, ns.t('nextPage', 'Next page'), '\u2192');
            h += '</div>';
        }

        if (props.itemId && siteBase) {
            h += '<a class="rv-popup-location-link" href="' + esc(ns.itemUrl(siteBase, props.itemId)) + '">'
                + esc(ns.t('openPlacePage', 'Open this place\u2019s page')) + ' \u2192</a>';
        }

        h += '</div>';
        return h;
    }

    /* -- Geographic origins map -- */

    /*
     * Overlays read from the whole dashboard (the 4th argument):
     *   currentLocations      — where items are held now, an orange bubble layer
     *   geoFlows              — origin → current-location lines
     *   publicationCountries  — the Publications dashboard's countries
     *                           [{country, outline, count, lat, lon, items}],
     *                           shaded under its places-of-publication bubbles
     */
    ns.charts.buildMap = function (el, data, siteBase, allData) {
        var hasOriginData = data && data.length;
        var hasCurrentData = allData && allData.currentLocations && allData.currentLocations.length;
        var countryRows = (allData && allData.publicationCountries) || [];
        var shading = countryRows.length > 0 && ns.countryShading ? ns.countryShading : null;
        if ((!hasOriginData && !hasCurrentData && !shading) || typeof maplibregl === 'undefined') return null;
        data = data || [];

        el.style.borderRadius = '6px';

        // Wrapped so the theme engine can rebuild the map (new basemap + theme
        // colours) on a live light/dark toggle — see dashboard-core ns.refresh().
        function create() {
        // Attribution hidden — source info in map tiles. Users can inspect via browser.
        var map = ns.initMap(el, { center: [0, 15], zoom: 1.5 });
        if (!map) return;

        map.on('load', function () {

            var features = data.map(placeFeature);
            // One scale for both layers and their clusters.
            var lists = [data, (allData && allData.currentLocations) || []];
            var pointRadius = bubbleRadius('value', lists);
            var clusterRadius = ['max', 14, bubbleRadius('items', lists)];   // room for its figure

            map.addSource('locations', placesSource(features));

            map.addLayer({
                id: 'clusters', type: 'circle', source: 'locations',
                filter: ['has', 'point_count'],
                paint: {
                    'circle-color': COLORS[0],
                    'circle-radius': clusterRadius,
                    'circle-stroke-width': 2, 'circle-stroke-color': THEME.border,
                }
            });

            map.addLayer({
                id: 'cluster-count', type: 'symbol', source: 'locations',
                filter: ['has', 'point_count'],
                layout: { 'text-font': ns.MAP_LABEL_FONT, 'text-field': clusterLabel(), 'text-size': 12 },
                // White count with a soft dark halo so it reads on the cluster
                // colour in both themes.
                paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.45)', 'text-halo-width': 1 }
            });

            map.addLayer({
                id: 'points', type: 'circle', source: 'locations',
                filter: ['!', ['has', 'point_count']],
                paint: {
                    'circle-color': THEME.accent,
                    'circle-radius': pointRadius,
                    'circle-stroke-width': 2, 'circle-stroke-color': THEME.border, 'circle-opacity': 0.85,
                }
            });

            map.addLayer({
                id: 'point-labels', type: 'symbol', source: 'locations',
                filter: ['!', ['has', 'point_count']],
                layout: { 'text-font': ns.MAP_LABEL_FONT, 'text-field': '{name}', 'text-size': 11, 'text-offset': [0, 1.8], 'text-anchor': 'top' },
                paint: { 'text-color': THEME.text, 'text-halo-color': THEME.border, 'text-halo-width': 1.5 }
            });

            // --- Current-location layer (orange) ---
            // Where items are *held now* (dcterms:provenance) — Locations AND
            // Institutions, both geocoded. Its own clustered layer, so it shows on
            // every dashboard map, with or without origin→current flows.
            var currentData = (allData && allData.currentLocations) || [];
            var hasCurrent = currentData.length > 0;
            var currentColor = COLORS[2];

            if (hasCurrent) {
                map.addSource('currentLocations', placesSource(currentData.map(placeFeature)));

                map.addLayer({
                    id: 'cur-clusters', type: 'circle', source: 'currentLocations',
                    filter: ['has', 'point_count'],
                    paint: {
                        'circle-color': currentColor,
                        'circle-radius': clusterRadius,
                        'circle-stroke-width': 2, 'circle-stroke-color': THEME.border,
                    }
                });

                map.addLayer({
                    id: 'cur-cluster-count', type: 'symbol', source: 'currentLocations',
                    filter: ['has', 'point_count'],
                    layout: { 'text-font': ns.MAP_LABEL_FONT, 'text-field': clusterLabel(), 'text-size': 12 },
                    paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.45)', 'text-halo-width': 1 }
                });

                map.addLayer({
                    id: 'cur-points', type: 'circle', source: 'currentLocations',
                    filter: ['!', ['has', 'point_count']],
                    paint: {
                        'circle-color': currentColor,
                        'circle-radius': pointRadius,
                        'circle-stroke-width': 2, 'circle-stroke-color': THEME.border, 'circle-opacity': 0.85,
                    }
                });

                map.addLayer({
                    id: 'cur-point-labels', type: 'symbol', source: 'currentLocations',
                    filter: ['!', ['has', 'point_count']],
                    layout: { 'text-font': ns.MAP_LABEL_FONT, 'text-field': '{name}', 'text-size': 11, 'text-offset': [0, 1.8], 'text-anchor': 'top' },
                    paint: { 'text-color': THEME.text, 'text-halo-color': THEME.border, 'text-halo-width': 1.5 }
                });
            }

            // --- GeoFlows overlay (origin → current location arcs) ---
            var geoFlows = allData && allData.geoFlows;
            var hasFlows = geoFlows && geoFlows.links && geoFlows.links.length > 0;

            if (hasFlows) {
                var flowFeatures = geoFlows.links.map(function (l) {
                    return {
                        type: 'Feature',
                        geometry: {
                            type: 'LineString',
                            coordinates: [[l.fromLon, l.fromLat], [l.toLon, l.toLat]]
                        },
                        properties: {
                            from: l.from, to: l.to, value: l.value,
                            width: Math.max(1, Math.min(6, Math.sqrt(l.value)))
                        }
                    };
                });

                map.addSource('flows', {
                    type: 'geojson',
                    data: { type: 'FeatureCollection', features: flowFeatures }
                });

                // Flow lines rendered below origin points.
                map.addLayer({
                    id: 'flow-lines',
                    type: 'line',
                    source: 'flows',
                    paint: {
                        'line-color': THEME.accent,
                        'line-width': ['get', 'width'],
                        'line-opacity': 0.35
                    }
                }, 'clusters'); // insert before clusters layer

                // Current-location dots — only when there is no standalone current
                // layer (older precomputes without `currentLocations`); otherwise the
                // orange clustered layer above already renders them.
                if (!hasCurrent) {
                var seenCurrents = {};
                var currentFeatures = [];
                geoFlows.links.forEach(function (l) {
                    var key = l.toLat + ',' + l.toLon;
                    if (!seenCurrents[key]) {
                        seenCurrents[key] = true;
                        currentFeatures.push({
                            type: 'Feature',
                            geometry: { type: 'Point', coordinates: [l.toLon, l.toLat] },
                            properties: { name: l.to }
                        });
                    }
                });

                map.addSource('currents', {
                    type: 'geojson',
                    data: { type: 'FeatureCollection', features: currentFeatures }
                });

                map.addLayer({
                    id: 'current-dots',
                    type: 'circle',
                    source: 'currents',
                    paint: {
                        'circle-radius': 7,
                        'circle-color': currentColor,
                        'circle-stroke-width': 2,
                        'circle-stroke-color': THEME.border,
                        'circle-opacity': 0.85
                    }
                });

                map.addLayer({
                    id: 'current-labels',
                    type: 'symbol',
                    source: 'currents',
                    layout: { 'text-font': ns.MAP_LABEL_FONT, 'text-field': '{name}', 'text-size': 11, 'text-offset': [0, 1.8], 'text-anchor': 'top' },
                    paint: { 'text-color': THEME.text, 'text-halo-color': THEME.border, 'text-halo-width': 1.5 }
                });
                }
            }

            // --- Popup management (single popup at a time) ---
            var activePopup = null;
            function showPopup(lngLat, html) {
                if (activePopup) activePopup.remove();
                activePopup = ns.mapPopup({ offset: 12, maxWidth: '320px', className: 'rv-map-popup' })
                    .setLngLat(lngLat)
                    .setHTML(html)
                    .addTo(map);
                return activePopup;
            }

            // A popup listing a place's items, eight to a page.
            function showListPopup(lngLat, props, list) {
                var perPage = 8;
                showPopup(lngLat, buildMapPopup(props, list, 0, perPage, siteBase));
                (function attach() {
                    var pe = activePopup && activePopup.getElement();
                    if (!pe) return;
                    pe.querySelectorAll('[data-page]').forEach(function (btn, side) {
                        btn.addEventListener('click', function (evt) {
                            evt.stopPropagation();
                            activePopup.setHTML(buildMapPopup(props, list, parseInt(btn.dataset.page, 10), perPage, siteBase));
                            attach();
                            // The new page has new buttons: stay on the same one,
                            // or on the way back once the last page is reached.
                            var buttons = pe.querySelectorAll('[data-page]');
                            var next = buttons[side].disabled ? buttons[1 - side] : buttons[side];
                            next.focus({ preventScroll: true });
                        });
                    });
                })();
            }

            map.on('click', 'points', function (e) {
                var props = e.features[0].properties;
                showListPopup(e.lngLat, props, ns.rowItems(data[props.row], allData));
            });

            // Every layer above the lines and the shaded countries. A line ends
            // in the middle of a bubble, and MapLibre tells every layer under
            // the pointer: without this a click there opened the place's list
            // and then the line's popup in its stead.
            var bubbleLayers = ['clusters', 'points', 'cur-clusters', 'cur-points', 'current-dots'];
            function onBubble(e, more) {
                return map.queryRenderedFeatures(e.point, {
                    layers: bubbleLayers.concat(more || []).filter(function (id) { return map.getLayer(id); })
                }).length > 0;
            }

            if (hasFlows) {
                map.on('click', 'flow-lines', function (e) {
                    if (onBubble(e)) return;
                    var p = e.features[0].properties;
                    showPopup(e.lngLat,
                        '<div class="rv-popup-content"><strong>' + esc(p.from || '')
                        + '</strong> \u2192 <strong>' + esc(p.to || '') + '</strong><br/>'
                        + esc(ns.plural(p.value, 'item', 'item', 'items', true)) + '</div>');
                });

                map.on('click', 'current-dots', function (e) {
                    var p = e.features[0].properties;
                    showPopup(e.lngLat,
                        '<div class="rv-popup-content"><strong>' + esc(p.name || '')
                        + '</strong><br/><em>' + esc(ns.t('currentLocation', 'Current location')) + '</em></div>');
                });

                ['flow-lines', 'current-dots'].forEach(function (layerId) {
                    map.on('mouseenter', layerId, function () { map.getCanvas().style.cursor = 'pointer'; });
                    map.on('mouseleave', layerId, function () { map.getCanvas().style.cursor = ''; });
                });
            }

            map.on('click', 'clusters', function (e) {
                var clusterId = e.features[0].properties.cluster_id;
                // MapLibre 4+ returns a Promise; the old callback form is ignored.
                map.getSource('locations').getClusterExpansionZoom(clusterId).then(function (zoom) {
                    map.easeTo({ center: e.lngLat, zoom: zoom });
                }).catch(function () { /* cluster gone after a data change */ });
            });

            map.on('mouseenter', 'points', function () { map.getCanvas().style.cursor = 'pointer'; });
            map.on('mouseleave', 'points', function () { map.getCanvas().style.cursor = ''; });
            map.on('mouseenter', 'clusters', function () { map.getCanvas().style.cursor = 'pointer'; });
            map.on('mouseleave', 'clusters', function () { map.getCanvas().style.cursor = ''; });

            // --- Current-location interactions (item-list popups + cluster zoom) ---
            if (hasCurrent) {
                map.on('click', 'cur-points', function (e) {
                    var props = e.features[0].properties;
                    showListPopup(e.lngLat, props, ns.rowItems(currentData[props.row], allData));
                });

                map.on('click', 'cur-clusters', function (e) {
                    var clusterId = e.features[0].properties.cluster_id;
                    map.getSource('currentLocations').getClusterExpansionZoom(clusterId).then(function (zoom) {
                        map.easeTo({ center: e.lngLat, zoom: zoom });
                    }).catch(function () { /* cluster gone after a data change */ });
                });

                ['cur-points', 'cur-clusters'].forEach(function (layerId) {
                    map.on('mouseenter', layerId, function () { map.getCanvas().style.cursor = 'pointer'; });
                    map.on('mouseleave', layerId, function () { map.getCanvas().style.cursor = ''; });
                });
            }

            // --- Country shading (publications) ---
            // Countries filled on the accent ramp by how many publications
            // appeared there, beneath every bubble and line. A country too small
            // for the outlines (Singapore) is a disc of the same colour.
            // Rows join the outlines on `outline` (the outline's own name, set
            // when the country's title matched one), else on the title.
            function countryKey(r) { return String(r.outline || r.country).toLowerCase(); }
            var countryByName = {};
            var maxCountry = 1;
            countryRows.forEach(function (r) {
                if (!r || !r.country) return;
                countryByName[countryKey(r)] = r;
                maxCountry = Math.max(maxCountry, r.count || 0);
            });
            var countryRamp = shading ? shading.ramp() : null;
            var countryBreaks = shading ? shading.breaks(maxCountry) : null;

            if (shading) shadeCountries();
            function shadeCountries() {
                shading.load().then(function (geo) {
                    if (!map || !map.getStyle || map.getSource('pub-countries')) return;
                    var fill = shading.fill(countryRamp, countryBreaks);
                    var below = map.getLayer('flow-lines') ? 'flow-lines' : 'clusters';
                    var outlined = {};
                    var shaded = {
                        type: 'FeatureCollection',
                        features: geo.features.map(function (f) {
                            var props = f.properties || {};
                            var row = shading.featureMatch(props, countryByName);
                            if (row) outlined[countryKey(row)] = true;
                            return {
                                type: 'Feature', geometry: f.geometry,
                                properties: { count: row ? row.count || 0 : 0, key: row ? countryKey(row) : '' }
                            };
                        })
                    };
                    map.addSource('pub-countries', { type: 'geojson', data: shaded });
                    map.addLayer({
                        id: 'country-fill', type: 'fill', source: 'pub-countries',
                        paint: { 'fill-color': fill, 'fill-opacity': 0.85 }
                    }, below);
                    map.addLayer({
                        id: 'country-line', type: 'line', source: 'pub-countries',
                        paint: { 'line-color': THEME.border, 'line-width': 0.5 }
                    }, below);

                    var loose = countryRows.filter(function (r) {
                        return r && r.country && !outlined[countryKey(r)]
                            && r.lat != null && r.lon != null
                            && Number.isFinite(Number(r.lat)) && Number.isFinite(Number(r.lon));
                    });
                    if (loose.length) {
                        map.addSource('pub-country-dots', {
                            type: 'geojson',
                            data: {
                                type: 'FeatureCollection',
                                features: loose.map(function (r) {
                                    return {
                                        type: 'Feature',
                                        geometry: { type: 'Point', coordinates: [Number(r.lon), Number(r.lat)] },
                                        properties: { count: r.count || 0, key: countryKey(r) }
                                    };
                                })
                            }
                        });
                        map.addLayer({
                            id: 'country-dots', type: 'circle', source: 'pub-country-dots',
                            paint: {
                                'circle-color': fill, 'circle-radius': 6,
                                'circle-stroke-width': 1, 'circle-stroke-color': THEME.border
                            }
                        }, below);
                    }

                    // A click on a country lists its publications — unless a
                    // bubble or a line above it took the click.
                    function onCountry(e) {
                        if (onBubble(e, ['flow-lines']) || !e.features || !e.features.length) return;
                        var row = countryByName[e.features[0].properties.key];
                        if (!row) return;
                        showListPopup(e.lngLat, { name: row.country, value: row.count }, ns.rowItems(row, allData));
                    }
                    ['country-fill', 'country-dots'].forEach(function (layerId) {
                        if (!map.getLayer(layerId)) return;
                        map.on('click', layerId, onCountry);
                        map.on('mousemove', layerId, function (e) {
                            var counted = e.features && e.features.length && e.features[0].properties.count > 0;
                            map.getCanvas().style.cursor = counted ? 'pointer' : '';
                        });
                        map.on('mouseleave', layerId, function () { map.getCanvas().style.cursor = ''; });
                    });
                }).catch(function (err) {
                    if (window.console) console.error('Country shading failed:', err);
                    ns.countryError(el, shadeCountries);
                });
            }

            // --- Fit bounds ---
            if (features.length === 1 && !hasFlows && !hasCurrent && !shading) {
                map.setCenter(features[0].geometry.coordinates);
                map.setZoom(4);
            } else {
                var pts = features.map(function (f) { return f.geometry.coordinates; })
                    .concat(hasFlows ? geoFlows.links.map(function (l) { return [l.toLon, l.toLat]; }) : [])
                    .concat(hasCurrent ? currentData.map(function (loc) { return [loc.lon, loc.lat]; }) : [])
                    .concat(countryRows.filter(function (r) {
                        return r && r.lat != null && r.lon != null && Number.isFinite(Number(r.lat)) && Number.isFinite(Number(r.lon));
                    }).map(function (r) { return [Number(r.lon), Number(r.lat)]; }));
                ns.fitToPoints(map, pts, { padding: 40, maxZoom: 6 });
            }

            // --- Legend (rendered below the map; see ns.mountMapLegend) ---
            if (shading) {
                var swatches = countryRamp.stops.map(function (c) {
                    return '<span class="rv-map-legend-swatch" style="background:' + esc(c) + '"></span>';
                }).join('');
                ns.mountMapLegend(el,
                    '<div class="rv-map-legend-row"><span>1</span>' + swatches + '<span>' + esc(String(maxCountry)) + '</span></div>'
                        + '<div class="rv-map-legend-caption">' + esc(ns.t('publicationsPerCountry', 'Publications per country')) + '</div>'
                        + (features.length
                            ? '<div class="rv-map-legend-row"><span class="rv-map-legend-dot" style="background:' + esc(THEME.accent) + '"></span> '
                                + esc(ns.t('placeOfPublication', 'Place of publication')) + '</div>'
                            : ''),
                    'rv-choropleth-legend');
            } else if (hasCurrent || hasFlows) {
                var legendHtml =
                    '<div class="rv-map-legend-row"><span class="rv-map-legend-dot" style="background:' + esc(THEME.accent) + '"></span> ' + esc(ns.t('origin', 'Place of origin')) + '</div>' +
                    '<div class="rv-map-legend-row"><span class="rv-map-legend-dot" style="background:' + esc(currentColor) + '"></span> ' + esc(ns.t('currentLocation', 'Current location')) + '</div>';
                if (hasFlows) {
                    legendHtml += '<div class="rv-map-legend-row"><span class="rv-map-legend-line" style="background:' + esc(THEME.accent) + '"></span> ' + esc(ns.t('flow', 'Flow')) + '</div>';
                }
                ns.mountMapLegend(el, legendHtml);
            }
        });

        ns.trackMap(map, create);
        return { resize: function () { map.resize(); } };
        }
        return create();
    };

    /* -- Self-location mini map -- */

    ns.charts.buildMiniMap = function (el, data) {
        if (!data || !Number.isFinite(Number(data.lat)) || !Number.isFinite(Number(data.lon))
            || typeof maplibregl === 'undefined') return null;
        el.style.borderRadius = '6px';

        function create() {
        var map = ns.createMap({
            container: el,
            style: getBasemapStyle(),
            center: [data.lon, data.lat],
            zoom: 4,
            attributionControl: ns.getMapAttributionOptions(),
            // Ctrl + scroll zooms and two fingers pan, as on every other map: one
            // finger over this one used to pan it instead of scrolling the page.
            cooperativeGestures: true,
        });
        if (!map) return;
        map.addControl(ns.navControl(), 'top-right');
        var pin = new maplibregl.Marker({ color: THEME.accent });
        ns.nameMarker(pin, data.name);
        pin.setLngLat([data.lon, data.lat])
            .addTo(map)
            .setPopup(ns.mapPopup({ offset: 12 }).setHTML('<strong>' + esc(data.name || '') + '</strong>'));
        ns.trackMap(map, create);
        return { resize: function () { map.resize(); } };
        }
        return create();
    };
})();
;

/* ---- js/dashboard-charts-cluster-map.js ---- */
/**
 * Cluster-partner map builder: the Africa Multiple Research Centres (AMRCs) and
 * their partners as colour-coded MapLibre markers with a toggleable legend.
 *
 * DATA-DRIVEN from the precompute (Aggregators::clusterPartners): the institutions
 * that `dcterms:isPartOf` one of the four "African Multiple Partners" category
 * authority records, shaped as
 *   { categories: [{ key, label }, …],   // ordered → legend order + colour order
 *     points: [{ category, latitude, longitude, label, sublabel, itemId }, …] }
 * Category labels come straight from the authority records, and colours are
 * assigned here by category order from the theme palette (ns.COLORS) so they track
 * the active light/dark theme — so adding or renaming a category needs no
 * front-end change. (Previously this list, and its 3 categories, were hard-coded.)
 *
 * Registers into window.RV.charts for the dashboard orchestrator.
 */
(function () {
    'use strict';

    var ns = window.RV;

    ns.charts = ns.charts || {};

    // Palette indices into ns.COLORS, applied in category order. Keeps the
    // original AMRC / cooperation / global hues (0 / 7 / 5) and gives further
    // categories distinct ones; wraps if there are more categories than entries.
    var PALETTE = [0, 3, 7, 5, 2, 8, 1, 6];

    var esc = ns.escapeHtml;

    ns.charts.buildClusterMap = function (el, data, siteBase) {
        // Accept the data-driven { categories, points } shape; tolerate a bare
        // points array for safety.
        var categories = (data && data.categories) || [];
        var points = (data && data.points) || (Array.isArray(data) ? data : []);
        if (!points.length || typeof maplibregl === 'undefined') return null;

        // Derive category order/labels from the data. If categories weren't
        // supplied, fall back to the distinct keys present in the points.
        if (!categories.length) {
            var seen = {};
            points.forEach(function (p) {
                if (p.category != null && !seen[p.category]) {
                    seen[p.category] = true;
                    categories.push({ key: p.category, label: String(p.category) });
                }
            });
        }
        var order = categories.map(function (c) { return c.key; });
        var labelFor = {}, colorFor = {};
        categories.forEach(function (c) { labelFor[c.key] = c.label; });
        // Read on every build: ns.refresh() re-reads ns.COLORS before it calls
        // create() again, so a light/dark switch repaints markers and legend.
        function readColors() {
            categories.forEach(function (c, i) {
                colorFor[c.key] = ns.COLORS[PALETTE[i % PALETTE.length] % ns.COLORS.length] || ns.COLORS[0];
            });
        }
        var emphasised = order[0]; // the first category (AMRCs) reads larger

        el.style.borderRadius = '6px';
        el.style.position = 'relative';

        // Visibility persists across the map rebuilds a light/dark toggle triggers.
        var visible = {};
        order.forEach(function (k) { visible[k] = true; });

        // Wrapped so the theme engine can rebuild the map (new basemap + marker
        // colours) on a live light/dark toggle — see dashboard-core ns.refresh().
        function create() {
            readColors();
            // The legend renders BELOW the map (in the panel). Drop a stale one
            // from a previous (pre-rebuild) render before building the new map.
            var panel = el.closest('.chart-panel') || el.parentNode || el;
            var staleLegend = panel.querySelector('.rv-cluster-legend');
            if (staleLegend) staleLegend.remove();

            var map = ns.initMap(el, { center: [12, 8], zoom: 1.3 });
            if (!map) return;

            var markers = [];

            function clearMarkers() {
                markers.forEach(function (m) { m.remove(); });
                markers = [];
            }

            function renderMarkers(fit) {
                clearMarkers();
                points.forEach(function (p) {
                    if (!visible[p.category]) return;
                    // The cluster's own centres (first category) stand out among
                    // the partner dots.
                    var size = p.category === emphasised ? 18 : 13;
                    var dot = document.createElement('div');
                    dot.className = 'rv-cluster-marker';
                    // MapLibre makes a marker with a popup focusable and opens
                    // it on Enter; give that tab stop a name and a role.
                    dot.setAttribute('role', 'button');
                    dot.setAttribute('aria-label', p.label + (labelFor[p.category] ? ' (' + labelFor[p.category] + ')' : ''));
                    // The element is the 24 px target; the CSS draws the dot inside it.
                    dot.style.setProperty('--rv-marker-size', size + 'px');
                    dot.style.setProperty('--rv-marker-color', colorFor[p.category] || ns.COLORS[0]);

                    var marker = new maplibregl.Marker({ element: dot })
                        .setLngLat([p.longitude, p.latitude]);
                    var title = (siteBase && p.itemId)
                        ? '<a href="' + esc(ns.itemUrl(siteBase, p.itemId)) + '">' + esc(p.label) + '</a>'
                        : esc(p.label);
                    var html = '<div class="rv-popup-content"><strong>' + title + '</strong>'
                        + (p.sublabel ? '<div class="rv-popup-sub">' + esc(p.sublabel) + '</div>' : '')
                        + '</div>';
                    marker.addTo(map);
                    marker.setPopup(ns.mapPopup({
                        offset: 14, closeButton: false, maxWidth: '280px', className: 'rv-map-popup'
                    }).setHTML(html));
                    markers.push(marker);
                });
                if (fit) fitToVisible();
            }

            function fitToVisible() {
                ns.fitToPoints(map, points.filter(function (p) { return visible[p.category]; }),
                    { padding: 48, maxZoom: 4, duration: 0 },
                    function (p) { return [p.longitude, p.latitude]; });
            }

            // Markers are HTML overlays, so — unlike GeoJSON sources/layers — they
            // do NOT need the style to have loaded, so the partner pins still show
            // even if the basemap tiles are slow or unreachable.
            renderMarkers(true);

            // Legend with per-category toggles. Toggling re-renders the marker set
            // but leaves the camera put (no re-fit), matching the amira overview.
            var legend = document.createElement('div');
            legend.className = 'rv-cluster-legend';
            order.forEach(function (k) {
                var btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'rv-cluster-legend__item';
                btn.setAttribute('data-print', '');   // a legend entry is content: it prints
                btn.setAttribute('aria-pressed', String(visible[k]));
                if (!visible[k]) btn.classList.add('is-off');
                // eslint-disable-next-line no-unsanitized/property -- palette colour + escaped label
                btn.innerHTML = '<span class="rv-cluster-legend__dot" style="background:' + colorFor[k] + '"></span>'
                    + '<span class="rv-cluster-legend__label">' + esc(labelFor[k] || k) + '</span>';
                btn.addEventListener('click', function () {
                    visible[k] = !visible[k];
                    btn.classList.toggle('is-off', !visible[k]);
                    btn.setAttribute('aria-pressed', String(visible[k]));
                    renderMarkers(false);
                });
                legend.appendChild(btn);
            });
            panel.appendChild(legend);

            ns.trackMap(map, create);
            return { resize: function () { map.resize(); } };
        }
        return create();
    };
})();
;

/* ---- js/dashboard-charts-affiliation-map.js ---- */
/**
 * Affiliation map: a person's affiliated organisations (institutions) that carry
 * coordinates, as markers on a MapLibre map. Hidden by the orchestrator when the
 * `affiliationMap` data key is absent (no affiliation is geocoded).
 *
 * Data format: [{ name, lat, lon, itemId }]
 *
 * Registers into window.RV.charts for the dashboard orchestrator.
 */
(function () {
    'use strict';

    var ns = window.RV;
    var THEME = ns.THEME;
    var esc = ns.escapeHtml;

    ns.charts = ns.charts || {};

    ns.charts.buildAffiliationMap = function (el, data, siteBase) {
        if (!data || !data.length || typeof maplibregl === 'undefined') return null;

        el.style.borderRadius = '6px';

        // Wrapped so the theme engine can rebuild the map (new basemap + marker
        // colours) on a live light/dark toggle — see dashboard-core ns.refresh().
        function create() {
            // globe: false — a handful of affiliation pins reads better flat.
            var map = ns.initMap(el, { center: [data[0].lon, data[0].lat], zoom: 3, globe: false });
            if (!map) return;

            map.on('load', function () {
                data.forEach(function (org) {
                    var html = '<strong>' + esc(org.name || '') + '</strong><br/>'
                        + '<span class="rv-popup-role">'
                        + esc(ns.t('affiliation', 'Affiliation')) + '</span>';
                    // Project affiliation maps carry the affiliated members; the
                    // per-person map omits this field, so the block is skipped there.
                    if (org.members && org.members.length) {
                        html += '<br/><span class="rv-popup-meta">'
                            + esc(ns.plural(org.members.length, 'member', 'Member', 'Members')) + ns.COLON
                            + esc(org.members.join(', ')) + '</span>';
                    }
                    if (siteBase && org.itemId) {
                        html += '<br/><a class="rv-popup-meta" href="' + esc(ns.itemUrl(siteBase, org.itemId)) + '">'
                            + esc(ns.t('viewOrganisation', 'View organisation')) + ' →</a>';
                    }
                    var pin = new maplibregl.Marker({ color: THEME.accent });
                    ns.nameMarker(pin, org.name);
                    pin.setLngLat([org.lon, org.lat])
                        .addTo(map)
                        .setPopup(ns.mapPopup({ offset: 12 }).setHTML(html));
                });

                if (data.length > 1) {
                    ns.fitToPoints(map, data, { padding: 50, maxZoom: 8 });
                } else {
                    map.setCenter([data[0].lon, data[0].lat]);
                    map.setZoom(5);
                }
            });

            ns.trackMap(map, create);
            return { resize: function () { map.resize(); } };
        }
        return create();
    };
})();
;

/* ---- js/dashboard-charts-coauthor-map.js ---- */
/**
 * Co-author institutions map (the Publications dashboard's `coAuthorMap`):
 * the geocoded institutions the authors and editors are affiliated with, as
 * circles sized by their people and coloured by their place in the cluster,
 * with a line from the hub (the University of Bayreuth) to every institution
 * it shares publications with.
 *
 * Data (Aggregators::buildCoAuthorInstitutionMap):
 *   { hub: itemId,
 *     institutions: [{ itemId, name, lat, lon, category: 'hub'|'amrc'|'partner'|'other',
 *                      authors, publications, joint, people: [{ id, name }] }],
 *     coverage: { people, mappedPeople, publications, mappedPublications } }
 * `joint` counts the publications on which two different people bring the
 * hub and the institution; the precompute does that counting.
 *
 * A canvas map has no table of its own, so the builder hands the toolbar
 * `csvRows` (CSV download and the "Data table" disclosure) and `getDataURL`
 * (save as image) like the canvas networks do.
 *
 * Registers into window.RV.charts for the dashboard orchestrator.
 */
(function () {
    'use strict';

    var ns = window.RV;
    var t = ns.t;

    ns.charts = ns.charts || {};

    var CATEGORIES = ['hub', 'amrc', 'partner', 'other'];
    var PEOPLE_SHOWN = 30;

    // `hubName` names the hub in the legend; without it (a popup or table row
    // that already names the institution) the hub is described by its role.
    function categoryLabel(key, hubName) {
        switch (key) {
            case 'hub': return hubName || t('coAuthorMapHub', 'Where most of the authors and editors work');
            case 'amrc': return t('coAuthorMapAmrc', 'Africa Multiple Research Centre');
            case 'partner': return t('coAuthorMapPartner', 'Other cluster partner');
            default: return t('coAuthorMapOther', 'Other institution');
        }
    }

    // The network's affiliation colours where the meanings meet: the cluster
    // in the first palette hue, partners in the second, the rest muted.
    function categoryColour(key) {
        switch (key) {
            case 'hub': return ns.COLORS[0];
            case 'amrc': return ns.COLORS[2];
            case 'partner': return ns.COLORS[1];
            default: return ns.THEME.muted;
        }
    }

    ns.charts.buildCoAuthorMap = function (el, data, siteBase) {
        var rows = (data && data.institutions) || [];
        if (!rows.length || typeof maplibregl === 'undefined') return null;

        var hub = null;
        rows.forEach(function (r) { if (r.itemId === data.hub) hub = r; });
        var hubName = hub ? hub.name : '';
        var counts = {};
        rows.forEach(function (r) { counts[r.category] = (counts[r.category] || 0) + 1; });

        el.style.borderRadius = '6px';
        var current = null;

        function popupContent(r) {
            var box = ns.el('div', 'rv-popup-content');
            var title = ns.el('strong', null, r.name);
            box.appendChild(title);
            box.appendChild(ns.el('div', 'rv-popup-sub', categoryLabel(r.category)));
            var meta = [
                ns.plural(r.authors, 'authorOrEditor', 'author or editor', 'authors and editors', true),
                ns.plural(r.publications, 'publication', 'publication', 'publications', true)
            ];
            if (hub && r.itemId !== hub.itemId && r.joint > 0) {
                meta.push(ns.fill(t('coAuthorMapJoint', '{count} with {hub}'), {
                    count: ns.formatNumber(r.joint), hub: hubName
                }));
            }
            box.appendChild(ns.el('div', 'rv-popup-meta', meta.join(' · ')));
            var list = ns.el('ul', 'rv-popup-items');
            (r.people || []).slice(0, PEOPLE_SHOWN).forEach(function (p) {
                var li = ns.el('li');
                if (siteBase && p.id) {
                    var a = ns.el('a', null, p.name);
                    a.href = ns.itemUrl(siteBase, p.id);
                    li.appendChild(a);
                } else {
                    li.textContent = p.name;
                }
                list.appendChild(li);
            });
            box.appendChild(list);
            var rest = (r.people || []).length - PEOPLE_SHOWN;
            if (rest > 0) {
                box.appendChild(ns.el('div', 'rv-popup-meta',
                    ns.fill(t('coAuthorMapMore', 'and {count} more'), { count: ns.formatNumber(rest) })));
            }
            if (siteBase && r.itemId) {
                var link = ns.el('a', 'rv-popup-location-link', t('viewOrganisation', 'View organisation') + ' →');
                link.href = ns.itemUrl(siteBase, r.itemId);
                box.appendChild(link);
            }
            return box;
        }

        function legendHtml() {
            var esc = ns.escapeHtml;
            var html = CATEGORIES.filter(function (k) { return counts[k]; }).map(function (k) {
                return '<div class="rv-map-legend-row"><span class="rv-map-legend-dot" style="background:'
                    + esc(categoryColour(k)) + '"></span> ' + esc(categoryLabel(k, hubName))
                    + ' (' + esc(ns.formatNumber(counts[k])) + ')</div>';
            }).join('');
            if (hub) {
                html += '<div class="rv-map-legend-row"><span class="rv-map-legend-line" style="background:'
                    + esc(categoryColour('hub')) + '"></span> '
                    + esc(ns.fill(t('coAuthorMapLines', 'Publications shared with {hub}'), { hub: hubName })) + '</div>';
            }
            var c = data.coverage;
            if (c && c.people) {
                html += '<div class="rv-map-legend-caption">' + esc(ns.fill(
                    t('coAuthorMapCoverage', '{mapped} of {people} linked authors and editors have a mapped affiliation; {mappedPublications} of {publications} publications have at least one of them.'),
                    {
                        mapped: ns.formatNumber(c.mappedPeople), people: ns.formatNumber(c.people),
                        mappedPublications: ns.formatNumber(c.mappedPublications),
                        publications: ns.formatNumber(c.publications)
                    })) + '</div>';
            }
            return html;
        }

        function create() {
            // preserveDrawingBuffer, so "Save as image" can read the canvas.
            var map = ns.initMap(el, { center: [10, 15], zoom: 1.3, exportable: true });
            if (!map) return null;
            current = map;

            map.on('load', function () {
                var circles = rows.map(function (r, i) {
                    return {
                        type: 'Feature', id: i,
                        geometry: { type: 'Point', coordinates: [r.lon, r.lat] },
                        properties: {
                            index: i, name: r.name, authors: r.authors,
                            colour: categoryColour(r.category), hub: r.category === 'hub'
                        }
                    };
                });
                var lines = !hub ? [] : rows.filter(function (r) {
                    return r.itemId !== hub.itemId && r.joint > 0;
                }).map(function (r) {
                    return {
                        type: 'Feature',
                        geometry: { type: 'LineString', coordinates: [[hub.lon, hub.lat], [r.lon, r.lat]] },
                        properties: { index: rows.indexOf(r), joint: r.joint, width: Math.max(1, Math.min(7, Math.sqrt(r.joint) * 1.4)) }
                    };
                });

                map.addSource('coauthor-links', { type: 'geojson', data: { type: 'FeatureCollection', features: lines } });
                map.addSource('coauthor-institutions', { type: 'geojson', data: { type: 'FeatureCollection', features: circles } });

                map.addLayer({
                    id: 'coauthor-lines', type: 'line', source: 'coauthor-links',
                    layout: { 'line-cap': 'round' },
                    paint: { 'line-color': categoryColour('hub'), 'line-width': ['get', 'width'], 'line-opacity': 0.4 }
                });
                // Square-root scale: area follows people, and the hub (about half of
                // the mapped people on AMIRA) does not swallow its neighbours.
                map.addLayer({
                    id: 'coauthor-points', type: 'circle', source: 'coauthor-institutions',
                    layout: { 'circle-sort-key': ['-', 0, ['get', 'authors']] },
                    paint: {
                        'circle-color': ['get', 'colour'],
                        'circle-radius': ['interpolate', ['linear'], ['sqrt', ['get', 'authors']], 1, 5, 7, 16, 14, 24],
                        'circle-opacity': 0.85,
                        'circle-stroke-color': ['case', ['get', 'hub'], ns.THEME.text, ns.THEME.border],
                        'circle-stroke-width': ['case', ['get', 'hub'], 2.5, 1.5]
                    }
                });
                map.addLayer({
                    id: 'coauthor-labels', type: 'symbol', source: 'coauthor-institutions',
                    layout: {
                        'text-font': ns.MAP_LABEL_FONT, 'text-field': ['get', 'name'], 'text-size': 11,
                        'text-offset': [0, 1.6], 'text-anchor': 'top', 'text-optional': true,
                        'text-max-width': 12, 'symbol-sort-key': ['-', 0, ['get', 'authors']]
                    },
                    paint: { 'text-color': ns.THEME.text, 'text-halo-color': ns.THEME.border, 'text-halo-width': 1.5 }
                });

                var popup = null;
                function show(lngLat, node) {
                    if (popup) popup.remove();
                    popup = ns.mapPopup({ offset: 10, maxWidth: '320px', className: 'rv-map-popup' })
                        .setLngLat(lngLat).setDOMContent(node).addTo(map);
                }
                map.on('click', 'coauthor-points', function (e) {
                    var r = rows[e.features[0].properties.index];
                    if (r) show([r.lon, r.lat], popupContent(r));
                });
                map.on('click', 'coauthor-lines', function (e) {
                    // A line ends inside a circle: there the click is the circle's.
                    if (map.queryRenderedFeatures(e.point, { layers: ['coauthor-points'] }).length) return;
                    var r = rows[e.features[0].properties.index];
                    if (!r) return;
                    var box = ns.el('div', 'rv-popup-content');
                    box.appendChild(ns.el('strong', null, hubName + ' – ' + r.name));
                    box.appendChild(ns.el('div', 'rv-popup-meta',
                        ns.plural(r.joint, 'sharedPublication', 'shared publication', 'shared publications', true)));
                    show(e.lngLat, box);
                });
                ['coauthor-points', 'coauthor-lines'].forEach(function (layer) {
                    map.on('mouseenter', layer, function () { map.getCanvas().style.cursor = 'pointer'; });
                    map.on('mouseleave', layer, function () { map.getCanvas().style.cursor = ''; });
                });

                ns.fitToPoints(map, rows, { padding: 40, maxZoom: 5, duration: 0 });
                ns.mountMapLegend(el, legendHtml());
            });

            ns.trackMap(map, create);
            return map;
        }

        if (!create()) return null;

        return {
            _noDecal: true,
            resize: function () { if (current) current.resize(); },
            getDataURL: function () { return (current && ns.mapPng(current)) || ''; },
            csvRows: function () {
                var out = [[
                    t('institution', 'Institution'),
                    t('category', 'Category'),
                    t('authorsAndEditors', 'Authors and editors'),
                    t('publications', 'Publications'),
                    ns.fill(t('coAuthorMapJointHeader', 'Publications shared with {hub}'), { hub: hubName }),
                    t('latitude', 'Latitude'),
                    t('longitude', 'Longitude')
                ]];
                rows.forEach(function (r) {
                    out.push([r.name, categoryLabel(r.category), r.authors, r.publications,
                        r.category === 'hub' ? '' : r.joint, r.lat, r.lon]);
                });
                return out;
            }
        };
    };
})();
;

/* ---- js/dashboard-collab-network.js ---- */
/**
 * Institution collaboration network chart (force-directed graph).
 *
 * Registers into window.RV.charts for the dashboard orchestrator.
 */
(function () {
    'use strict';

    var ns = window.RV;
    var THEME = ns.THEME, COLORS = ns.COLORS;
    var initChart = ns.initChart, truncateLabel = ns.truncateLabel;

    ns.charts = ns.charts || {};

    ns.charts.buildCollabNetwork = function (el, data, siteBase) {
        if (!data || !data.nodes || !data.links || data.links.length < 1) return;
        var chart = initChart(el);
        // Decal patterns exist to separate FILLED AREAS without relying on colour.
        // On a node-link graph they land on small circles and read as noise, so this
        // chart opts out of the global toggle (as chord/sankey/radar already do).
        chart._noDecal = true;
        var n = data.nodes.length;

        // A circle's area follows its count, against the largest in this
        // network (see ns.networkNodeSize).
        var nodeSize = ns.networkNodeSize(data.nodes, 10, 32);
        // Laid out to fit the panel (ns.layoutNetwork): ECharts' force layout
        // ran the collection-wide institution network past the frame. Without d3 the series keeps that force
        // layout.
        var layout = ns.layoutNetwork ? ns.layoutNetwork(el, data.nodes.map(function (nd) {
            return { name: nd.name, size: nodeSize(nd), fixed: !!nd.isSelf };
        }), data.links) : null;
        var placement = layout
            ? layout.option
            : {
                layout: 'force',
                force: {
                    repulsion: n > 15 ? 400 : 250,
                    gravity: n > 15 ? 0.06 : 0.1,
                    edgeLength: [60, 200],
                    friction: 0.85,
                    layoutAnimation: !ns.prefersReducedMotion()
                }
            };
        var others = 0;

        chart.setOption({
            tooltip: {
                confine: true,
                formatter: function (p) {
                    if (p.dataType === 'node') {
                        return '<strong>' + echarts.format.encodeHTML(p.name) + '</strong><br/>'
                            + echarts.format.encodeHTML(p.data.isSelf
                                ? ns.plural(p.data.value, 'totalItem', 'item in total', 'items in total', true)
                                : ns.plural(p.data.value, 'sharedItem', 'shared item', 'shared items', true));
                    }
                    if (p.dataType === 'edge') {
                        return echarts.format.encodeHTML(p.data.source) + ' \u2194 '
                            + echarts.format.encodeHTML(p.data.target) + ns.COLON
                            + echarts.format.encodeHTML(ns.plural(p.data.value, 'sharedItem', 'shared item', 'shared items', true));
                    }
                    return '';
                }
            },
            aria: { enabled: true },
            series: [Object.assign({
                type: 'graph',
                scaleLimit: { min: 0.3, max: 5 },
                data: data.nodes.map(function (nd, i) {
                    var isSelf = !!nd.isSelf;
                    // Palette slots count the other nodes only: with the page's
                    // own entity first they start at 0, as before, and without
                    // one (Network Explorer's institutions) node 0 is not
                    // COLORS[-1], which painted it in ECharts' default.
                    var slot = isSelf ? -1 : others++;
                    return {
                        name: nd.name, value: nd.value,
                        symbolSize: Math.round(nodeSize(nd) * (layout ? layout.scale : 1)),
                        x: layout ? layout.positions[i][0] : undefined,
                        y: layout ? layout.positions[i][1] : undefined,
                        isSelf: isSelf, itemId: nd.itemId,
                        itemStyle: isSelf
                            ? { color: THEME.accent, borderColor: THEME.text, borderWidth: 3 }
                            : { color: COLORS[slot % COLORS.length], borderWidth: 1 },
                        label: {
                            show: isSelf || n <= 10,
                            fontSize: isSelf ? THEME.fontSizeEmphasis : THEME.fontSize,
                            fontWeight: isSelf ? 'bold' : 'normal',
                            formatter: function (p) { return truncateLabel(p.name, THEME.labelMaxLen); }
                        },
                        emphasis: { label: { show: true, fontSize: THEME.fontSizeEmphasis, fontWeight: 'bold' } }
                    };
                }),
                links: data.links.map(function (l) {
                    return {
                        source: l.source, target: l.target, value: l.value,
                        lineStyle: { width: Math.max(1, Math.min(6, l.value)), curveness: 0.15, opacity: 0.5 }
                    };
                }),
                roam: true, draggable: true,
                emphasis: { focus: 'adjacency', lineStyle: { width: 4, opacity: 0.9 } },
                blur: { itemStyle: { opacity: 0.15 }, lineStyle: { opacity: 0.08 } }
            }, placement)]
        });

        ns.zoomableGraph(el, chart, placement.zoom);
        chart.csvRows = function () { return ns.linkCsvRows(data.links); };
        chart.on('click', function (p) {
            if (p.dataType === 'node' && p.data.itemId && siteBase && ns.confirmOpen(chart, p)) window.location.href = ns.itemUrl(siteBase, p.data.itemId);
        });
        return chart;
    };
})();
;

/* ---- js/dashboard-charts-contributor-network.js ---- */
/**
 * Contributor and affiliation network charts (bipartite force-directed graphs).
 *
 * Registers into window.RV.charts for the dashboard orchestrator.
 *
 * Data format:
 *   { nodes: [{ name, value, itemId, category: 'person'|'project'|'institution', isSelf? }],
 *     links: [{ source, target, value }],
 *     categories: ['person', 'project'] }
 */
(function () {
    'use strict';

    var ns = window.RV;
    var THEME = ns.THEME;
    var initChart = ns.initChart, truncateLabel = ns.truncateLabel;

    ns.charts = ns.charts || {};

    // Entity-type colours now come from the shared registry in dashboard-core
    // (ns.entityColor), which was seeded from the person/project/institution
    // convention this file used to own — so these three keep exactly the colours
    // they had, and the knowledge graph and Entity Network line up behind them
    // instead of each indexing the palette by their own category order.
    function categoryColor(name) {
        return ns.entityColor(name);
    }

    var CATEGORY_NAMES = {
        person: function () { return ns.t('rolePerson', 'person'); },
        project: function () { return ns.t('roleProject', 'project'); },
        institution: function () { return ns.t('roleInstitution', 'institution'); }
    };

    /**
     * Generic bipartite force graph builder.
     * Used for both contributor networks (person↔project) and
     * affiliation networks (person↔institution).
     */
    function buildBipartiteNetwork(el, data, siteBase, tooltipFormatter) {
        if (!data || !data.nodes || !data.links || data.links.length < 1) return;
        var chart = initChart(el);
        // Decal patterns exist to separate FILLED AREAS without relying on colour.
        // On a node-link graph they land on small circles and read as noise, so this
        // chart opts out of the global toggle (as chord/sankey/radar already do).
        chart._noDecal = true;
        var n = data.nodes.length;

        // Build categories array for legend. The payload names a category by
        // its English key, which also picks the colour.
        var cats = (data.categories || []).map(function (c) {
            return { name: CATEGORY_NAMES[c] ? CATEGORY_NAMES[c]() : c, itemStyle: { color: categoryColor(c) } };
        });

        // A circle's area follows its count, against the largest in this
        // network: a fixed px-per-item scale put nearly everyone in a
        // collection-wide network at the cap, one size of large circle.
        var nodeSize = ns.networkNodeSize(data.nodes, 8, 32);
        // Laid out to fit the panel (ns.layoutNetwork): ECharts' force layout
        // ran a collection-wide network past the frame. Without d3 the series keeps that force
        // layout.
        var layout = ns.layoutNetwork ? ns.layoutNetwork(el, data.nodes.map(function (nd) {
            return { name: nd.name, size: nodeSize(nd), fixed: !!nd.isSelf };
        }), data.links) : null;
        var placement = layout
            ? layout.option
            : {
                layout: 'force',
                force: {
                    repulsion: n > 20 ? 500 : 300,
                    gravity: n > 20 ? 0.05 : 0.08,
                    edgeLength: [50, 180],
                    friction: 0.85,
                    layoutAnimation: !ns.prefersReducedMotion()
                }
            };

        chart.setOption({
            tooltip: {
                confine: true,
                formatter: tooltipFormatter || function (p) {
                    if (p.dataType === 'node') {
                        return '<strong>' + echarts.format.encodeHTML(p.name) + '</strong>'
                            + '<br/>' + echarts.format.encodeHTML(ns.plural(p.data.value, 'item', 'item', 'items', true))
                            + (p.data.category ? '<br/><em>' + echarts.format.encodeHTML(p.data.category) + '</em>' : '');
                    }
                    if (p.dataType === 'edge') {
                        return echarts.format.encodeHTML(p.data.source) + ' \u2194 '
                            + echarts.format.encodeHTML(p.data.target)
                            + ns.COLON + echarts.format.encodeHTML(ns.plural(p.data.value, 'item', 'item', 'items', true));
                    }
                    return '';
                }
            },
            aria: { enabled: true },
            legend: cats.length > 1 ? [{
                data: cats.map(function (c) { return c.name; }),
                bottom: 5,
                textStyle: { fontSize: THEME.fontSize }
            }] : [],
            series: [Object.assign({
                type: 'graph',
                categories: cats,
                scaleLimit: { min: 0.3, max: 5 },
                data: data.nodes.map(function (nd, i) {
                    var isSelf = !!nd.isSelf;
                    var catIdx = (data.categories || []).indexOf(nd.category);
                    var catColor = categoryColor(nd.category);
                    return {
                        name: nd.name, value: nd.value,
                        symbolSize: Math.round(nodeSize(nd) * (layout ? layout.scale : 1)),
                        x: layout ? layout.positions[i][0] : undefined,
                        y: layout ? layout.positions[i][1] : undefined,
                        category: catIdx >= 0 ? catIdx : 0,
                        // Read by the affiliation tooltip ("this institution").
                        isSelf: isSelf,
                        itemId: nd.itemId,
                        itemStyle: isSelf
                            ? { color: THEME.accent, borderColor: THEME.text, borderWidth: 3 }
                            : { color: catColor, borderWidth: 1, opacity: 0.9 },
                        label: {
                            show: isSelf || n <= 12,
                            fontSize: isSelf ? THEME.fontSizeEmphasis : THEME.fontSize,
                            fontWeight: isSelf ? 'bold' : 'normal',
                            formatter: function (p) { return truncateLabel(p.name, THEME.labelMaxLen); }
                        },
                        emphasis: { label: { show: true, fontSize: THEME.fontSizeEmphasis, fontWeight: 'bold' } }
                    };
                }),
                links: data.links.map(function (l) {
                    return {
                        source: l.source, target: l.target, value: l.value,
                        lineStyle: { width: Math.max(1, Math.min(5, l.value)), curveness: 0.15, opacity: 0.4 }
                    };
                }),
                roam: true, draggable: true,
                emphasis: { focus: 'adjacency', lineStyle: { width: 4, opacity: 0.9 } },
                blur: { itemStyle: { opacity: 0.15 }, lineStyle: { opacity: 0.08 } }
            }, placement)]
        });

        ns.zoomableGraph(el, chart, placement.zoom);
        chart.csvRows = function () { return ns.linkCsvRows(data.links); };
        chart.on('click', function (p) {
            if (p.dataType === 'node' && p.data.itemId && siteBase && ns.confirmOpen(chart, p)) {
                window.location.href = ns.itemUrl(siteBase, p.data.itemId);
            }
        });
        return chart;
    }

    /** Contributor network: person → project. */
    ns.charts.buildContributorNetwork = function (el, data, siteBase) {
        return buildBipartiteNetwork(el, data, siteBase, function (p) {
            if (p.dataType === 'node') {
                var role = p.data.category === 0 ? ns.t('roleContributor', 'contributor') : ns.t('roleProject', 'project');
                return '<strong>' + echarts.format.encodeHTML(p.name) + '</strong>'
                    + '<br/>' + echarts.format.encodeHTML(ns.plural(p.data.value, 'item', 'item', 'items', true))
                    + '<br/><em>' + echarts.format.encodeHTML(role) + '</em>';
            }
            if (p.dataType === 'edge') {
                return echarts.format.encodeHTML(p.data.source) + ' \u2192 '
                    + echarts.format.encodeHTML(p.data.target)
                    + ns.COLON + echarts.format.encodeHTML(ns.plural(p.data.value, 'contribution', 'contribution', 'contributions', true));
            }
            return '';
        });
    };

    /** Affiliation network: person → institution. */
    ns.charts.buildAffiliationNetwork = function (el, data, siteBase) {
        return buildBipartiteNetwork(el, data, siteBase, function (p) {
            if (p.dataType === 'node') {
                var type = p.data.isSelf ? ns.t('roleThisInstitution', 'this institution') :
                    (p.data.category === 0 ? ns.t('rolePerson', 'person') : ns.t('roleInstitution', 'institution'));
                return '<strong>' + echarts.format.encodeHTML(p.name) + '</strong>'
                    + '<br/>' + echarts.format.encodeHTML(ns.plural(p.data.value, 'affiliation', 'affiliation', 'affiliations', true))
                    + '<br/><em>' + echarts.format.encodeHTML(type) + '</em>';
            }
            if (p.dataType === 'edge') {
                return echarts.format.encodeHTML(p.data.source) + ' \u2194 '
                    + echarts.format.encodeHTML(p.data.target);
            }
            return '';
        });
    };
})();
;

/* ---- js/dashboard-charts-stacked-area.js ---- */
/**
 * Stacked area chart builders: subject trends and language timeline.
 *
 * Both use the same stacked area pattern with different data dimensions.
 * Registers into window.RV.charts for the dashboard orchestrator.
 */
(function () {
    'use strict';

    var ns = window.RV;
    var THEME = ns.THEME;
    var initChart = ns.initChart;
    var buildDataZoom = ns.buildDataZoom;

    ns.charts = ns.charts || {};

    /**
     * Shared stacked area builder.
     * Data format: { years: string[], series: [{ name, data: number[] }] }
     */
    function buildStackedArea(el, data, stackKey, dashboard) {
        if (!data || !data.years || !data.series || data.years.length < 2) return;
        var chart = initChart(el);
        // Every year from first to last, and a colour per name that the other
        // charts of the page share (core/base.js, core/categories.js).
        var full = ns.fillYearSeries(data);
        var scale = ns.categoryScale(el.getAttribute('data-chart'), data, dashboard);
        var series = ns.foldCategories(full.series, scale, ns.sumSeries);
        var hasZoom = full.years.length > 15;
        var bottomMargin = hasZoom ? 90 : 50;

        chart.setOption({
            tooltip: {
                trigger: 'axis',
                confine: true,
                axisPointer: { type: 'cross' },
                // Only the series present that year, largest first.
                formatter: ns.axisTooltip
            },
            aria: { enabled: true },
            legend: {
                type: 'scroll',
                bottom: hasZoom ? 35 : 5,
                textStyle: { fontSize: THEME.fontSize }
            },
            grid: { left: 50, right: 30, top: 20, bottom: bottomMargin },
            xAxis: {
                type: 'category',
                data: full.years,
                boundaryGap: false,
                axisLabel: { fontSize: THEME.fontSize }
            },
            yAxis: {
                type: 'value',
                minInterval: 1,   // counts: no 0.5 items on a small page
                axisLabel: { fontSize: THEME.fontSize }
            },
            dataZoom: buildDataZoom(full.years.length),
            series: series.map(function (s) {
                return {
                    name: s.name,
                    type: 'line',
                    stack: stackKey,
                    areaStyle: { opacity: 0.4 },
                    emphasis: { focus: 'series' },
                    symbol: 'circle',
                    symbolSize: 4,
                    lineStyle: { width: 2 },
                    itemStyle: { color: scale.color(s.name) },
                    data: s.data
                };
            })
        });

        chart.csvRows = function () { return ns.yearSeriesCsvRows(full); };
        return chart;
    }

    /** Subject Temporal Trends — top subjects by year. */
    ns.charts.buildSubjectTrends = function (el, data, siteBase, dashboard) {
        return buildStackedArea(el, data, 'subjects', dashboard);
    };

    /** Language × Time — language distribution by year. */
    ns.charts.buildLanguageTimeline = function (el, data, siteBase, dashboard) {
        return buildStackedArea(el, data, 'languages', dashboard);
    };
})();
;

/* ---- js/dashboard-charts-treemap.js ---- */
/**
 * Treemap chart builder: hierarchical space-filling visualization.
 *
 * Registers into window.RV.charts for the dashboard orchestrator.
 *
 * Data format: [{ name, value, children: [{ name, value }] }]
 */
(function () {
    'use strict';

    var ns = window.RV;
    var THEME = ns.THEME;
    var initChart = ns.initChart, truncateLabel = ns.truncateLabel;
    // The bare fallbacks only serve a stand-alone harness without dashboard-core.
    var formatNumber = function (n) { return ns.formatNumber ? ns.formatNumber(n) : String(n); };
    var t = function (key, english) { return ns.t ? ns.t(key, english) : english; };

    ns.charts = ns.charts || {};

    ns.charts.buildTreemap = function (el, data) {
        if (!data || !data.length) return;
        var chart = initChart(el);
        // Each top-level group gets an id so a click can re-root the map on
        // it, the way a breadcrumb step does, and its boxes a tint of the
        // group's colour, so that their labels can be read on all of them:
        // white on the palette's own orange or light blue was near 2 to 1.
        var groups = data.map(function (node, i) {
            var copy = { id: 'rv-treemap-' + i };
            Object.keys(node).forEach(function (key) { copy[key] = node[key]; });
            if (ns.treemapTint) copy.itemStyle = { color: ns.treemapTint(i) };
            return copy;
        });
        var idByName = {};
        groups.forEach(function (node) {
            if (node.children && node.children.length) idByName[node.name] = node.id;
        });

        chart.setOption({
            tooltip: {
                confine: true,
                formatter: function (p) {
                    // treePathInfo[0] is the root ("All"), the breadcrumb's start.
                    var path = p.treePathInfo.slice(1).map(function (n) {
                        return echarts.format.encodeHTML(n.name || '');
                    }).filter(Boolean);
                    var count = Number(p.value || 0);
                    // ns.plural comes from dashboard-core; the bare fallback only
                    // serves a stand-alone harness (tests/js/html-safety.test.mjs).
                    var items = ns.plural ? ns.plural(count, 'item', 'item', 'items', true) : count + ' items';
                    return path.join(' \u203a ') + '<br/>' + echarts.format.encodeHTML(items);
                }
            },
            aria: { enabled: true },
            series: [{
                type: 'treemap',
                // The root's name heads the breadcrumb, the way back after a click.
                name: t('treemapAll', 'All'),
                data: groups,
                roam: false,
                // Clicks are handled below. ECharts' own 'zoomToNode' scales the
                // whole map instead, so a box at the edge stays half off-screen.
                nodeClick: false,
                top: 8,
                left: 0,
                right: 0,
                bottom: 36,
                breadcrumb: {
                    show: true,
                    bottom: 4,
                    itemStyle: { textStyle: { fontSize: THEME.fontSize } }
                },
                label: {
                    show: true,
                    fontSize: THEME.fontSize,
                    color: THEME.heading,
                    formatter: function (p) { return truncateLabel(p.name, 20) + '\n' + formatNumber(p.value); }
                },
                upperLabel: {
                    show: true,
                    height: 24,
                    fontSize: THEME.fontSize,
                    // The header strip is the parent's background, painted in
                    // the border colour (--surface), so it takes ink, not
                    // --surface: in that colour it was invisible.
                    color: THEME.heading,
                    fontWeight: 600,
                    formatter: function (p) { return truncateLabel(p.name, 30) + '  ' + formatNumber(p.value); }
                },
                // borderColor (cell gaps) comes from the theme (= --surface).
                itemStyle: {
                    borderWidth: 2,
                    gapWidth: 1
                },
                // levels[0] is ECharts' invisible root; the data's first level
                // (projects, content sources) is levels[1] and carries the
                // headers.
                levels: [
                    {
                        itemStyle: { borderWidth: 0, gapWidth: 4 },
                        upperLabel: { show: false }
                    },
                    {
                        itemStyle: { borderWidth: 3, gapWidth: 2 },
                        upperLabel: { show: true }
                    },
                    {
                        itemStyle: { borderWidth: 1, gapWidth: 1 }
                    }
                ]
            }]
        });

        // A click on a group, or on any box inside it, fills the panel with
        // that group, so a small one (a few dozen podcast episodes beside
        // thousands of research items) can be read; the breadcrumb leads back.
        chart.on('click', function (p) {
            var top = p.treePathInfo && p.treePathInfo[1];
            var id = top && idByName[top.name];
            if (id) chart.dispatchAction({ type: 'treemapRootToNode', seriesIndex: 0, targetNodeId: id });
        });
        // Every box with its whole path (core/toolbar.js), for the CSV and the
        // data table: the generic series walk saw the top level only.
        chart.csvRows = function () { return ns.hierarchyCsvRows(data); };

        return chart;
    };
})();
;

/* ---- js/dashboard-charts-choropleth.js ---- */
/**
 * Choropleth map builder: country-level item counts on Natural Earth 110m.
 *
 * Data: [{ country, count }] — joined against the GeoJSON ADMIN/NAME property
 * (lower-cased), matching the dashboard's ChoroplethMap so the two render the
 * same country set. MapLibre fill layer with a log-spaced step ramp derived
 * from the DRE --primary accent (ns.countryShading, core/maps.js); theme-aware
 * via ns.getBasemapStyle + ns.trackMap (rebuilds on light/dark toggle).
 *
 * Registers into window.RV.charts for the dashboard orchestrator.
 */
(function () {
    'use strict';

    var ns = window.RV;
    var THEME = ns.THEME;

    ns.charts = ns.charts || {};

    // The outlines, ramp, breaks and name join every country map shares (core/maps.js).
    var shading = ns.countryShading;
    var loadCountries = shading.load;
    var buildRamp = shading.ramp;
    var buildBreaks = shading.breaks;
    var fillExpression = shading.fill;
    var extendBounds = shading.extendBounds;
    var featureName = shading.featureName;
    var featureMatch = shading.featureMatch;

    ns.charts.buildChoropleth = function (el, data, siteBase) {
        if (!data || !data.length || typeof maplibregl === 'undefined') return null;
        el.style.borderRadius = '6px';

        // country (lower-cased) → count, and the running total for shares.
        var counts = {};
        var total = 0;
        data.forEach(function (d) {
            if (!d.country) return;
            var k = String(d.country).toLowerCase();
            counts[k] = (counts[k] || 0) + (d.count || 0);
            total += d.count || 0;
        });
        var maxCount = Math.max.apply(null, data.map(function (d) { return d.count || 0; }).concat(1));

        function lookupCount(props) {
            return featureMatch(props, counts) || 0;
        }

        function countryName(props) {
            return featureName(props) || ns.t('unknownCountry', 'Unknown');
        }

        // Wrapped so the theme engine can rebuild the map on a light/dark toggle.
        function create() {
            var map = ns.initMap(el, { center: [10, 18], zoom: 1.3 });
            if (!map) return;

            map.on('load', shade);
            function shade() {
                loadCountries().then(function (geo) {
                    if (!map || !map.getStyle) return;
                    var ramp = buildRamp();
                    var breaks = buildBreaks(maxCount);

                    // Inject a numeric `count` the fill expression reads against.
                    var merged = {
                        type: 'FeatureCollection',
                        features: geo.features.map(function (f) {
                            var props = f.properties || {};
                            var copy = {};
                            for (var k in props) copy[k] = props[k];
                            copy.count = lookupCount(props);
                            return { type: 'Feature', geometry: f.geometry, properties: copy };
                        })
                    };

                    map.addSource('countries', { type: 'geojson', data: merged });

                    map.addLayer({
                        id: 'country-fill', type: 'fill', source: 'countries',
                        paint: {
                            'fill-color': fillExpression(ramp, breaks),
                            'fill-outline-color': THEME.border,
                            'fill-opacity': 0.9
                        }
                    });
                    map.addLayer({
                        id: 'country-line', type: 'line', source: 'countries',
                        paint: { 'line-color': THEME.border, 'line-width': 0.5 }
                    });

                    // --- Hover popup (country, count, share) ---
                    var activePopup = null;
                    var activeCountry = null; // the popup's HTML is rebuilt only when this changes
                    map.on('mousemove', 'country-fill', function (e) {
                        if (!e.features || !e.features.length) return;
                        var props = e.features[0].properties || {};
                        var name = countryName(props);
                        if (!activePopup) {
                            activePopup = ns.mapPopup({ closeButton: false, closeOnClick: false, offset: 8, className: 'rv-map-popup' });
                        }
                        activePopup.setLngLat(e.lngLat);
                        if (name === activeCountry && activePopup.isOpen()) return;
                        activeCountry = name;
                        var count = Number(props.count || 0);
                        map.getCanvas().style.cursor = count > 0 ? 'pointer' : '';
                        var share = total > 0 ? (count / total * 100) : 0;
                        var html = '<div class="rv-popup-content"><strong>' + ns.escapeHtml(name) + '</strong>'
                            + (count > 0
                                ? '<br/><span class="rv-popup-count">' + ns.escapeHtml(ns.plural(count, 'item', 'item', 'items', true)
                                  + ' · ' + new Intl.NumberFormat(ns.locale, { maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(share) + '%') + '</span>'
                                : '<br/><em>' + ns.escapeHtml(ns.t('noItems', 'No items')) + '</em>')
                            + '</div>';
                        activePopup.setHTML(html).addTo(map);
                    });
                    map.on('mouseleave', 'country-fill', function () {
                        map.getCanvas().style.cursor = '';
                        activeCountry = null;
                        if (activePopup) { activePopup.remove(); activePopup = null; }
                    });

                    // --- Fit to countries that have data ---
                    var bounds = new maplibregl.LngLatBounds();
                    var any = false;
                    merged.features.forEach(function (f) {
                        if ((f.properties.count || 0) > 0) { extendBounds(bounds, f.geometry); any = true; }
                    });
                    if (any && !bounds.isEmpty()) {
                        map.fitBounds(bounds, { padding: 36, maxZoom: 5, duration: 0 });
                    }

                    // --- Legend (rendered below the map; see ns.mountMapLegend) ---
                    var swatches = ramp.stops.map(function (c) {
                        return '<span class="rv-map-legend-swatch" style="background:' + c + '"></span>';
                    }).join('');
                    ns.mountMapLegend(el,
                        '<div class="rv-map-legend-row"><span>1</span>' + swatches
                            + '<span>' + maxCount + '</span></div>'
                            + '<div class="rv-map-legend-caption">' + ns.escapeHtml(ns.t('itemsPerCountry', 'Items per country')) + '</div>',
                        'rv-choropleth-legend');
                }).catch(function (err) {
                    if (window.console) console.error('Choropleth load failed:', err);
                    ns.countryError(el, shade);
                });
            }

            ns.trackMap(map, create);
            return { resize: function () { map.resize(); } };
        }
        return create();
    };
})();
;

/* ---- js/dashboard-charts-radar.js ---- */
/**
 * Radar chart builder: a normalised "breadth" profile for an entity.
 *
 * Data: { indicator: [{ name, max }], series: [{ value: [...], name? }] }
 * Supports one series (per-entity dashboards) or several overlaid (the Compare
 * view). Axes are pre-normalised in precompute against the per-type maxima.
 *
 * Each indicator `name` is an axis key (Aggregators::RADAR_AXES), labelled here
 * in the page's language (#41); a name that is not a key, as in a snapshot
 * written before 2.60, is shown as it stands.
 *
 * Registers into window.RV.charts for the dashboard orchestrator.
 */
(function () {
    'use strict';

    var ns = window.RV;
    var THEME = ns.THEME, COLORS = ns.COLORS;
    var initChart = ns.initChart, truncateLabel = ns.truncateLabel;

    ns.charts = ns.charts || {};

    var AXES = {
        items: function () { return ns.t('radarAxis.items', 'Items'); },
        languages: function () { return ns.t('radarAxis.languages', 'Languages'); },
        subjects: function () { return ns.t('radarAxis.subjects', 'Subjects'); },
        contributors: function () { return ns.t('radarAxis.contributors', 'People'); },
        types: function () { return ns.t('radarAxis.types', 'Types'); },
        span: function () { return ns.t('radarAxis.span', 'Year span'); }
    };

    function axisLabel(name) {
        return Object.prototype.hasOwnProperty.call(AXES, name) ? AXES[name]() : String(name == null ? '' : name);
    }
    ns.radarAxisLabel = axisLabel;

    ns.charts.buildRadar = function (el, data, siteBase) {
        if (!data || !data.indicator || !data.indicator.length
            || !data.series || !data.series.length) return;

        var chart = initChart(el);
        chart._noDecal = true; // decal patterns aren't meaningful on a radar

        var multi = data.series.length > 1;

        function seriesName(s, i) {
            return s.name || (multi ? ns.fill(ns.t('radarSeries', 'Series {n}'), { n: i + 1 }) : ns.t('radarProfile', 'Profile'));
        }

        chart.setOption({
            tooltip: { confine: true, trigger: 'item' },
            aria: { enabled: true },
            legend: multi ? {
                bottom: 0,
                data: data.series.map(seriesName),
                textStyle: { color: THEME.text, fontSize: THEME.fontSize }
            } : undefined,
            radar: {
                center: ['50%', multi ? '52%' : '54%'],
                radius: '66%',
                indicator: data.indicator.map(function (ind) {
                    return { name: truncateLabel(axisLabel(ind.name), 16), max: ind.max || 1 };
                }),
                axisName: { color: THEME.textMuted, fontSize: THEME.fontSize },
                splitLine: { lineStyle: { color: THEME.gridLight } },
                splitArea: { areaStyle: { color: ['transparent'] } },
                axisLine: { lineStyle: { color: THEME.grid } }
            },
            series: [{
                type: 'radar',
                emphasis: { focus: 'series' },
                data: data.series.map(function (s, i) {
                    var color = COLORS[i % COLORS.length];
                    return {
                        value: s.value,
                        name: seriesName(s, i),
                        symbolSize: 4,
                        lineStyle: { color: color, width: 2 },
                        itemStyle: { color: color },
                        areaStyle: { color: color, opacity: multi ? 0.12 : 0.2 }
                    };
                })
            }]
        });

        // An axis a row, an entity a column.
        chart.csvRows = function () {
            return [[ns.t('category', 'Category')].concat(multi ? data.series.map(seriesName) : [ns.t('value', 'Value')])]
                .concat(data.indicator.map(function (ind, i) {
                    return [axisLabel(ind.name)].concat(data.series.map(function (s) { return s.value[i]; }));
                }));
        };
        return chart;
    };
})();
;

/* ---- js/dashboard-charts-communities.js ---- */
/**
 * Community force-graph builder: a co-occurrence network with nodes coloured by
 * Louvain community and sized by PageRank. Shared by the Publications co-author
 * network (coAuthorNetwork), the Podcasts / YouTube speaker networks
 * (speakerNetwork) and the Network Explorer's co-authorship tab.
 *
 * Renders with the module's own d3-force canvas renderer (graph-force.js +
 * graph-canvas.js + graph-chrome.js) — the same stack the item-page knowledge
 * graph uses — instead of an ECharts `graph`/`force` series. The ECharts series ran
 * its layout to a frozen state with no collision pass, so nodes overlapped, only
 * the largest could carry a label, and dragging one moved it through a static
 * picture. Now a drag makes the neighbourhood relax and the node keeps the position
 * the reader gave it.
 *
 * Kept from the ECharts version: PageRank sizing, Louvain colouring, the
 * co-author edge-relationship palette and its key, and click-through to a matched
 * person's record. Gained with the renderer: labels placed by collision test, a
 * clickable community legend (which the co-author network never had — colour there
 * was spent on the edges), a detail card, deterministic layout, keyboard and
 * screen-reader access, and a PNG export that draws every label.
 *
 * The payload contract is unchanged, so no regeneration is needed.
 *
 * When nodes carry an `affiliation` ('cluster' | 'partner', set by the
 * precompute for the Publications network), a "Colour by" switch recolours the
 * same layout by where each person stands towards the Africa Multiple cluster.
 *
 * Data: { nodes: [{ name, value, itemId, community, rank, matched, role, affiliation? }],
 *         links: [{ source, target, value, relation? }],   // endpoints are NAMES
 *         communities: [{ id, size, anchor, merged? }] }   // merged = the smaller groups
 *
 * Registers into window.RV.charts.
 */
(function () {
    'use strict';

    var ns = window.RV;
    var el = ns.el, truncateLabel = ns.truncateLabel;

    ns.charts = ns.charts || {};

    function t(key, fallback) { return ns.t(key, fallback); }

    /**
     * Edge-relationship palette for the co-author network (used only when links
     * carry a `relation`). Pulled from the active cluster palette at render time so
     * it follows the light / dark theme; the key and the edges read it from the same
     * place, so they stay in sync. This axis is the edge relationship, not an entity
     * type, so it legitimately indexes the palette rather than ns.entityColor.
     */
    function relStyles() {
        var P = ns.COLORS;
        return {
            coauthor: { label: t('relCoauthor', 'Co-authorship'), color: P[4 % P.length] },
            mixed:    { label: t('relMixed', 'Author–editor'), color: P[1 % P.length] },
            coeditor: { label: t('relCoeditor', 'Co-editorship'), color: P[9 % P.length] }
        };
    }

    /**
     * Deterministic seed from the node names, so the same network lays out
     * identically on every load — the graph a reader shares is the graph a reader
     * returns to — while two different networks on one page still differ.
     */
    function seedFrom(nodes) {
        var h = 2166136261;
        for (var i = 0; i < nodes.length; i++) {
            var name = String(nodes[i].name || '');
            for (var j = 0; j < name.length; j++) {
                h = Math.imul(h ^ name.charCodeAt(j), 16777619);
            }
        }
        return (h >>> 0) || 1;
    }

    function showMessage(container, cls, text) {
        ns.setChildren(container, [el('p', cls, text)]);
    }

    ns.charts.buildCommunities = function (container, data, siteBase) {
        if (!data || !data.nodes || !data.nodes.length || !data.links) return;
        if (!ns.ForceGraph || !ns.graphChrome || typeof d3 === 'undefined' || !d3.forceSimulation) {
            showMessage(container, 'rv-error', t('visualizationLoadError', 'The visualisation could not be loaded.'));
            return;
        }

        var nodes = data.nodes;
        var hasRel = data.links.some(function (l) { return !!l.relation; });
        // An "external" name is a contributor string that never resolved to a Person
        // record. Only worth marking when the data actually mixes the two — the
        // speaker networks match everything, and a ring on every node says nothing.
        var mixedMatch = nodes.some(function (n) { return n.matched; })
            && nodes.some(function (n) { return !n.matched; });
        // What a node's `value` and a link's weight count: co-authored publications
        // when the links carry a relationship, otherwise shared items.
        function countLabel(n) {
            return hasRel ? ns.plural(n, 'publication', 'publication', 'publications', true)
                : ns.plural(n, 'item', 'item', 'items', true);
        }
        function sharedLabel(n) {
            return hasRel ? ns.plural(n, 'sharedPublication', 'shared publication', 'shared publications', true)
                : ns.plural(n, 'sharedItem', 'shared item', 'shared items', true);
        }

        /* -- categories: one per Louvain community ------------------------- */

        var communities = (data.communities && data.communities.length)
            ? data.communities
            : [{ id: 0, size: nodes.length, anchor: null }];
        var catIndex = {};
        var groupCategories = communities.map(function (c, i) {
            catIndex[c.id] = i;
            // The precompute folds the groups past the palette into one.
            var label = c.merged ? (t('smallerGroups', 'Smaller groups') + ' (' + c.size + ')')
                : c.anchor ? (c.anchor + ' (' + c.size + ')')
                    : (t('community', 'Group') + ' ' + (c.id + 1));
            return { name: truncateLabel(label, 28), community: c.id, merged: !!c.merged };
        });
        function groupOf(node) {
            var i = catIndex[node.community];
            return i == null ? 0 : i;
        }
        // Keyed by the community ID, not the legend position, so the colours are the
        // ones the ECharts version produced and a community keeps its hue even if a
        // regeneration reorders the list. The merged smaller groups stay neutral.
        function groupColour(i) {
            var c = groupCategories[i];
            if (c && c.merged) return ns.THEME.muted;
            var id = c ? c.community : 0;
            return ns.COLORS[id % ns.COLORS.length];
        }

        /* -- categories: affiliation, when the precompute recorded it ------ */

        var AFFILIATIONS = ['cluster', 'partner', ''];
        var hasAffiliation = nodes.some(function (n) { return !!n.affiliation; });
        function affiliationOf(node) {
            var i = AFFILIATIONS.indexOf(node.affiliation || '');
            return i < 0 ? 2 : i;
        }
        var affiliationCount = [0, 0, 0];
        nodes.forEach(function (n) { affiliationCount[affiliationOf(n)]++; });
        var affiliationCategories = [
            t('affiliationCluster', 'Africa Multiple cluster'),
            t('affiliationPartner', 'Partner institution'),
            // Not "no affiliation recorded": most of these people are simply
            // outside the cluster, which is no gap in the data.
            t('affiliationNone', 'Other')
        ].map(function (label, i) { return { name: label + ' (' + affiliationCount[i] + ')' }; });
        function affiliationColour(i) {
            return i === 2 ? ns.THEME.muted : ns.COLORS[i];
        }

        // The colouring the reader picked; every caller below reads these.
        var mode = 'group';
        var categories = groupCategories;
        function categoryOf(node) { return mode === 'group' ? groupOf(node) : affiliationOf(node); }
        function colorOf(i) { return mode === 'group' ? groupColour(i) : affiliationColour(i); }

        /* -- node + link specs -------------------------------------------- */

        var maxRank = nodes.reduce(function (m, n) { return Math.max(m, n.rank || 0); }, 0) || 1;
        var byName = {};
        nodes.forEach(function (n) { byName[n.name] = n; });

        var nodeSpecs = nodes.map(function (n) {
            return {
                id: n.name,
                name: n.name,
                category: categoryOf(n),
                // Sized by PageRank, as before. The renderer grows well-connected
                // nodes a little further on top, so hubs read as hubs at any zoom.
                size: 9 + Math.sqrt((n.rank || 0) / maxRank) * 26,
                community: n.community,
                url: (n.itemId && siteBase) ? (ns.itemUrl(siteBase, n.itemId)) : null,
                data: n
            };
        });

        var rel = relStyles();
        var present = {};
        var linkSpecs = [];
        data.links.forEach(function (l) {
            if (!byName[l.source] || !byName[l.target]) return;
            var r = l.relation && rel[l.relation];
            if (r) present[l.relation] = true;
            linkSpecs.push({
                source: l.source,
                target: l.target,
                // The relationship names the edge, so it reaches the edge labels and
                // the detail card's "Connected via" for free.
                name: r ? r.label : '',
                width: Math.max(0.5, Math.min(4, Math.sqrt(l.value || 1))),
                alpha: hasRel ? 0.55 : 0.32,
                data: l
            });
        });
        if (!linkSpecs.length) return;

        /* -- graph -------------------------------------------------------- */

        var graph = ns.ForceGraph.create(container, {
            nodes: nodeSpecs,
            categories: categories,
            seed: seedFrom(nodes),
            colorOf: colorOf,
            // The node outline marks a contributor who resolved to a real record —
            // the ones whose card can offer a link. Suppressed when every node
            // matched, so the ring only ever appears where it discriminates.
            haloOf: function (node) {
                return (mixedMatch && node.data && node.data.matched) ? ns.THEME.accent : null;
            },
            linkColorOf: function (link) {
                var r = link.data && link.data.relation;
                return (r && rel[r]) ? rel[r].color : null;
            },
            tooltip: tooltipRows,
            announce: announce,
            ariaLabel: t('communitiesCanvasLabel', 'Co-occurrence network. Use the arrow keys to move between connected people and Enter to select one.'),
            forces: {
                // Heavier co-occurrence pulls a pair closer, so the strength of a
                // tie reads as distance and not only as line width; hubs still get
                // room so their neighbours do not pile up on one rim.
                distance: function (link, deg, scale) {
                    var hub = Math.max(deg[link.source.id] || 1, deg[link.target.id] || 1);
                    var w = Math.max(1, (link.data && link.data.value) || 1);
                    return (95 - Math.min(40, 18 * Math.log(w))
                        + Math.min(60, 3.4 * Math.sqrt(hub))) * scale;
                }
            }
        });

        graph.setGraph({ nodes: nodeSpecs, links: linkSpecs }, false);
        graph.resize();

        /* -- chrome ------------------------------------------------------- */

        var chrome = ns.graphChrome;
        var card = chrome.buildDetailCard(graph, {
            typeLabel: function (node) {
                var c = categories[node.category];
                return c ? c.name : '';
            },
            typeColor: function (node) { return colorOf(node.category); },
            metaRows: function (node) {
                var d = node.data || {};
                return [
                    d.value ? countLabel(d.value) : null,
                    node.deg ? ns.plural(node.deg, 'kgConnection', 'connection shown', 'connections shown', true) : null,
                    roleLabel(d),
                    node.pinned ? t('kgPinnedHint', 'Held in place. Alt-click to let it go') : null
                ];
            },
            url: function (node) { return node.url; },
            openLabel: t('kgOpenRecord', 'Open this record')
        });
        // Inside the stage, so it follows the graph into a fullscreen panel.
        container.appendChild(card.el);
        graph.onSelect(card.show);

        var legend = chrome.buildLegend(graph, categories, colorOf);
        var modeSwitch = hasAffiliation ? buildModeSwitch() : null;
        var lineKeys = ['coauthor', 'mixed', 'coeditor'].filter(function (k) { return present[k]; });
        var lineLegend = hasRel
            ? chrome.buildLineLegend(lineKeys.map(function (k) { return rel[k]; }))
            : null;
        chrome.mountBelow(container, [
            modeSwitch,
            legend.el,
            lineLegend,
            chrome.buildHint(t('communitiesHint', 'Click a person to focus their collaborators; the panel that opens links to their record. Toggle a group in the legend to isolate it. Drag to rearrange — a dragged node stays where you put it (Alt-click to release). Zoom with the + and − buttons, a double-click on the background, or Ctrl + scroll.'))
        ]);
        // The edges and the line key read `rel`, which holds the palette of
        // the theme the graph was built in: ForceGraph runs onTheme hooks
        // before its synchronous paint, so refreshing `rel` here paints the
        // new colours on the same pass (including during beforeprint).
        graph.onTheme(function () {
            var fresh = relStyles();
            Object.keys(rel).forEach(function (k) { rel[k].color = fresh[k].color; });
            if (lineLegend) {
                lineLegend.querySelectorAll('.rv-map-legend-line').forEach(function (line, i) {
                    if (rel[lineKeys[i]]) line.style.background = rel[lineKeys[i]].color;
                });
            }
            legend.recolour();
        });

        /* -- helpers ------------------------------------------------------ */

        /** "Colour by" — collaboration group or affiliation, on the same layout. */
        function buildModeSwitch() {
            var group = el('div', 'rv-colour-mode');
            group.setAttribute('role', 'group');
            group.setAttribute('aria-label', t('colourBy', 'Colour by'));
            var label = el('span', 'rv-colour-mode-label', t('colourBy', 'Colour by'));
            label.setAttribute('aria-hidden', 'true');   // the group's own name says it
            group.appendChild(label);
            var options = el('div', 'rv-colour-mode-options');
            group.appendChild(options);
            [['group', t('colourByGroup', 'Collaboration group')],
                ['affiliation', t('colourByAffiliation', 'Affiliation')]].forEach(function (option) {
                var button = el('button', 'rv-colour-mode-btn', option[1]);
                button.type = 'button';
                button.setAttribute('data-print', '');   // the active mode names what printed
                button.setAttribute('aria-pressed', String(option[0] === mode));
                button.addEventListener('click', function () {
                    if (mode === option[0]) return;
                    mode = option[0];
                    categories = mode === 'group' ? groupCategories : affiliationCategories;
                    options.querySelectorAll('button').forEach(function (other) {
                        other.setAttribute('aria-pressed', String(other === button));
                    });
                    graph.setCategories(categories, colorOf, function (node) { return categoryOf(node.data || {}); });
                    var next = chrome.buildLegend(graph, categories, colorOf);
                    legend.el.replaceWith(next.el);
                    legend = next;
                    var selected = graph.selected();
                    if (selected) card.show(selected);
                });
                options.appendChild(button);
            });
            return group;
        }

        function roleLabel(d) {
            if (!d) return null;
            var role = d.role === 'both' ? t('roleBoth', 'author & editor')
                : d.role === 'editor' ? t('roleEditor', 'editor')
                    : d.role === 'author' ? t('roleAuthor', 'author') : null;
            if (!mixedMatch) return role;
            var external = d.matched ? null : t('externalName', 'external name');
            return [role, external].filter(Boolean).join(', ') || null;
        }

        /** DOM rows, never markup, so a curated name can never become HTML. */
        function tooltipRows(node, link) {
            var rows = [];
            if (node) {
                var d = node.data || {};
                rows.push(el('strong', null, node.name));
                var cat = categories[node.category];
                if (cat) {
                    // Swatch and ink, not coloured text: see graph-chrome.js.
                    var cs = el('span', 'rv-kg-tip-cat');
                    var swatch = el('span', 'rv-kg-legend-swatch');
                    swatch.style.background = colorOf(node.category);
                    cs.appendChild(swatch);
                    cs.appendChild(el('span', null, cat.name));
                    rows.push(cs);
                }
                if (d.value) rows.push(el('span', 'rv-kg-tip-meta', countLabel(d.value)));
                if (node.deg) {
                    rows.push(el('span', 'rv-kg-tip-meta',
                        ns.plural(node.deg, 'kgConnection', 'connection shown', 'connections shown', true)));
                }
                var role = roleLabel(d);
                if (role) rows.push(el('span', 'rv-kg-tip-meta', role));
                rows.push(el('span', 'rv-kg-tip-meta', t('kgClickToFocus', 'Click for details')));
                return rows;
            }
            if (link) {
                var e = link.data || {};
                rows.push(el('strong', null, link.source.name + ' ↔ ' + link.target.name));
                rows.push(el('span', 'rv-kg-tip-meta', sharedLabel(e.value || 1)));
                if (link.name) rows.push(el('span', 'rv-kg-tip-meta', link.name));
                return rows;
            }
            return null;
        }

        function announce(node) {
            var cat = categories[node.category];
            return node.name + (cat ? ', ' + cat.name : '')
                + ', ' + ns.plural(node.deg || 0, 'kgConnection', 'connection shown', 'connections shown', true)
                + '. ' + t('kgEnterToOpen', 'Press Enter to select.');
        }

        /**
         * The panel toolbar's adapter. ns.attachToolbar needs only getDataURL (and
         * csvRows for the CSV button); dispose() is what the Network Explorer calls
         * when it swaps one network for another in the same panel.
         */
        return {
            // Decal patterns separate filled AREAS; on small graph nodes they read
            // as noise, so this chart opts out as chord/sankey/radar already do.
            _noDecal: true,
            getDataURL: function () { return graph.toDataURL(); },
            csvRows: function () {
                var rows = [[
                    t('source', 'Source'), t('target', 'Target'),
                    t('value', 'Value'), t('community', 'Group')
                ].concat(hasRel ? [t('relationship', 'Relationship')] : [])];
                data.links.forEach(function (l) {
                    var s = byName[l.source];
                    if (!s || !byName[l.target]) return;
                    var cat = groupCategories[groupOf(s)];
                    var row = [l.source, l.target, l.value || 1, cat ? cat.name : ''];
                    if (hasRel) row.push((rel[l.relation] || {}).label || '');
                    rows.push(row);
                });
                return rows;
            },
            // Zoom in, out and reset in the panel toolbar (core/toolbar.js).
            zoomBy: function (factor) { graph.zoomBy(factor); },
            resetView: function () { graph.resetView(); },
            resize: function () { graph.resize(); },
            dispose: function () { graph.destroy(); },
            graph: graph
        };
    };
})();
;

/* ---- js/dashboard-charts-boxplot.js ---- */
/**
 * Box plot builder: distribution of items-per-project, one box per section.
 *
 * Data: [{ name, values: [int, …] }] — the builder computes the five-number
 * summary (min / Q1 / median / Q3 / max) from the raw values.
 *
 * Registers into window.RV.charts for the dashboard orchestrator.
 */
(function () {
    'use strict';

    var ns = window.RV;
    var THEME = ns.THEME;
    var initChart = ns.initChart, truncateLabel = ns.truncateLabel;

    ns.charts = ns.charts || {};

    function quantile(sorted, q) {
        var pos = (sorted.length - 1) * q;
        var base = Math.floor(pos), rest = pos - base;
        if (sorted[base + 1] !== undefined) {
            return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
        }
        return sorted[base];
    }

    ns.charts.buildBoxplot = function (el, data, siteBase) {
        if (!data || !data.length) return;
        var chart = initChart(el);

        var names = [], boxes = [];
        data.forEach(function (d) {
            var vals = (d.values || []).slice().sort(function (a, b) { return a - b; });
            names.push(d.name);
            if (!vals.length) { boxes.push([0, 0, 0, 0, 0]); return; }
            boxes.push([
                vals[0],
                quantile(vals, 0.25),
                quantile(vals, 0.5),
                quantile(vals, 0.75),
                vals[vals.length - 1]
            ]);
        });

        // Names set upright need about 110px each.
        var slanted = names.length > 4 || el.clientWidth < names.length * 110;

        function render() {
            chart.setOption({
                tooltip: { confine: true, trigger: 'item' },
                aria: { enabled: true },
                grid: { left: 55, right: 18, bottom: slanted ? 90 : 50, top: 18 },
                xAxis: {
                    type: 'category', data: names, boundaryGap: true,
                    axisLabel: {
                        color: THEME.textMuted, fontSize: THEME.fontSize, interval: 0,
                        rotate: slanted ? 30 : 0,
                        formatter: function (v) { return truncateLabel(v, 16); }
                    },
                    axisLine: { lineStyle: { color: THEME.grid } }
                },
                yAxis: {
                    type: 'value', name: ns.t('boxplotItemsPerProject', 'Items per project'), min: 0,
                    nameTextStyle: { color: THEME.textMuted, fontSize: THEME.fontSize },
                    axisLabel: { color: THEME.textMuted, fontSize: THEME.fontSize },
                    splitLine: { lineStyle: { color: THEME.gridLight } }
                },
                series: [{
                    type: 'boxplot', data: boxes,
                    itemStyle: {
                        color: THEME.accentLight,   // ← --primary-muted
                        borderColor: THEME.accent   // ← --primary
                    },
                    tooltip: {
                        formatter: function (p) {
                            var v = p.value;
                            var enc = echarts.format.encodeHTML;
                            return '<strong>' + enc(p.name) + '</strong>'
                                + '<br/>' + enc(ns.t('boxplotMax', 'max')) + ' ' + v[5]
                                + '<br/>' + enc(ns.t('boxplotQ3', 'Q3')) + ' ' + v[4]
                                + '<br/>' + enc(ns.t('boxplotMedian', 'median')) + ' ' + v[3]
                                + '<br/>' + enc(ns.t('boxplotQ1', 'Q1')) + ' ' + v[2]
                                + '<br/>' + enc(ns.t('boxplotMin', 'min')) + ' ' + v[1];
                        }
                    }
                }]
            });
        }

        render();
        chart._rvRebuild = render;
        chart.csvRows = function () {
            return [[
                ns.t('category', 'Category'), ns.t('boxplotMin', 'min'), ns.t('boxplotQ1', 'Q1'),
                ns.t('boxplotMedian', 'median'), ns.t('boxplotQ3', 'Q3'), ns.t('boxplotMax', 'max')
            ]].concat(boxes.map(function (box, i) { return [names[i]].concat(box); }));
        };
        return chart;
    };
})();
;

/* ---- js/dashboard-charts-time-chord.js ---- */
/**
 * Time-aware chord builder: subject co-occurrence, year by year.
 *
 * Data: { buckets: [{ year, nodes:[{name,value,itemId}], links:[{source,target,value}] }], years: [] }
 * Uses ECharts' native `timeline` component (slider + play/pause) with one
 * circular-graph chord option per year — the same series shape as buildChord.
 *
 * Registers into window.RV.charts for the dashboard orchestrator.
 */
(function () {
    'use strict';

    var ns = window.RV;
    var THEME = ns.THEME;
    var initChart = ns.initChart;

    ns.charts = ns.charts || {};

    ns.charts.buildTimeChord = function (el, data, siteBase) {
        if (!data || !data.buckets || data.buckets.length < 2) return;
        var chart = initChart(el);
        chart._noDecal = true;

        // A subject keeps its colour from year to year: ranked over all of
        // them, not by its place in one (core/categories.js).
        var nodes = data.buckets.reduce(function (all, bucket) { return all.concat(bucket.nodes); }, []);
        var scale = ns.categoryScale('timeChord', nodes);

        // Room below for the year slider.
        var ring = ns.chordRing(el, nodes, 60);

        function chordOption(bucket) {
            return {
                series: [Object.assign({
                    type: 'graph', layout: 'circular', circular: { rotateLabel: true },
                    roam: true,
                    label: Object.assign({ show: true, position: 'right', fontSize: THEME.fontSize - 1 }, ring.label),
                    emphasis: { focus: 'adjacency', lineStyle: { width: 4, opacity: 0.9 } },
                    data: bucket.nodes.map(function (n) {
                        return {
                            name: n.name,
                            symbolSize: ns.chordNodeSize(n),
                            itemStyle: { color: scale.cycled(n.name) },
                            itemId: n.itemId
                        };
                    }),
                    links: bucket.links.map(function (l) {
                        return {
                            source: l.source, target: l.target, value: l.value,
                            lineStyle: { width: Math.max(1, Math.min(6, l.value)), curveness: 0.3, opacity: 0.5 }
                        };
                    })
                }, ring.box)]
            };
        }

        function render() {
            chart.setOption({
                baseOption: {
                    timeline: {
                        axisType: 'category', data: data.years,
                        autoPlay: false, playInterval: 1600,
                        left: 30, right: 30, bottom: 0,
                        label: { color: THEME.textMuted, fontSize: THEME.fontSize },
                        controlStyle: { color: THEME.accent, borderColor: THEME.accent },
                        checkpointStyle: { color: THEME.accent, borderColor: THEME.accent },
                        lineStyle: { color: THEME.grid },
                        itemStyle: { color: THEME.gridLight }
                    },
                    tooltip: {
                        confine: true,
                        formatter: function (p) {
                            if (p.dataType === 'node') return '<strong>' + echarts.format.encodeHTML(p.name) + '</strong>';
                            if (p.dataType === 'edge') {
                                return echarts.format.encodeHTML(p.data.source) + ' ↔ '
                                    + echarts.format.encodeHTML(p.data.target) + ns.COLON + p.data.value;
                            }
                            return '';
                        }
                    },
                    aria: { enabled: true }
                },
                options: data.buckets.map(chordOption)
            });
        }

        render();
        chart._rvRebuild = render; // re-resolve theme colours on light/dark toggle

        ns.zoomableGraph(el, chart);
        // Every year, not only the one on screen.
        chart.csvRows = function () {
            return data.buckets.reduce(function (rows, bucket) {
                return rows.concat(ns.linkCsvRows(bucket.links).slice(1).map(function (row) {
                    return [String(bucket.year)].concat(row);
                }));
            }, [[ns.t('year', 'Year')].concat(ns.linkCsvRows([])[0])]);
        };
        chart.on('click', function (p) {
            if (p.dataType === 'node' && p.data.itemId && siteBase && ns.confirmOpen(chart, p)) {
                window.location.href = ns.itemUrl(siteBase, p.data.itemId);
            }
        });
        return chart;
    };
})();
;

/* ---- js/point-map.js ---- */
/**
 * What the "similar things sit close together" maps share: Records by
 * similarity (semantic-map.js), a collection's By content view
 * (item-set-content-map.js) and the dashboards' small one
 * (dashboard-charts-semantic.js). All are ECharts scatters without meaningful
 * axes, which a reader zooms and pans.
 *
 *   - the opening window: the few points that lie far from all the others would
 *     squeeze the rest into a corner, so a map opens on the bulk of its points;
 *   - panning that lets a phone scroll the page.
 *
 * Not in dashboard-core.js, which every page loads: it is part of the chart
 * bundle, and the two maps that stand without that bundle load it by name with
 * their own controls, point-map-controls.js (config/asset-plans.json).
 */
(function () {
    'use strict';

    var ns = window.RV;
    if (!ns) return;

    /** The value `share` of the way through a sorted list, interpolated. */
    function quantile(sorted, share) {
        var at = (sorted.length - 1) * share;
        var low = Math.floor(at);
        var high = Math.min(low + 1, sorted.length - 1);
        return sorted[low] + (sorted[high] - sorted[low]) * (at - low);
    }

    /**
     * The range to open one axis on: the middle 90% of the values and a margin,
     * or null (show everything) when leaving the rest out would hardly help. Of
     * the 5,086 points of the live map half lie in 1.4% of its area, and the
     * middle 98% still spans over nine tenths of it: cut to 90% on both axes
     * the view is a quarter of the area and holds five points in six.
     *
     * @param {number[]} values
     * @returns {number[]|null} [from, to]
     */
    function openingRange(values) {
        var sorted = values.filter(isFinite).sort(function (a, b) { return a - b; });
        if (sorted.length < 2) return null;
        var min = sorted[0];
        var max = sorted[sorted.length - 1];
        var low = quantile(sorted, 0.05);
        var high = quantile(sorted, 0.95);
        var margin = (high - low) * 0.06;
        var from = Math.max(min, low - margin);
        var to = Math.min(max, high + margin);
        return to > from && to - from < (max - min) * 0.8 ? [from, to] : null;
    }

    function coarsePointer() {
        return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    }

    function isFullscreen(node) {
        return !!(node && node.closest && node.closest('.rv-fullscreen'));
    }

    /**
     * One finger scrolls the page past the map and two zoom it. In fullscreen
     * there is no page to scroll, so one finger moves the map there. A mouse
     * always drags it.
     */
    function dragMoves(chartEl) {
        return !coarsePointer() || isFullscreen(chartEl);
    }

    /** The window a live chart is showing, as `dataZoom` start/end pairs. */
    function currentZoom(chart) {
        var option = null;
        try { option = chart && chart.getOption(); } catch (e) { /* nothing drawn yet */ }
        return (option && option.dataZoom) || [];
    }

    /**
     * The `dataZoom` pair for a map of `points` ({x, y}). A chart already drawn
     * keeps the window its reader moved to, whatever redraws it (a colour
     * switch, a selection, the theme).
     */
    function dataZoom(points, chart) {
        var chartEl = chart && chart.getDom ? chart.getDom() : null;
        var drawn = currentZoom(chart);
        return ['x', 'y'].map(function (axis, index) {
            var zoom = {
                type: 'inside',
                filterMode: 'none',
                zoomOnMouseWheel: 'ctrl',
                moveOnMouseMove: dragMoves(chartEl),
                // ECharts cancels a touch move even when it does not pan by it,
                // which would hold the page still under the finger.
                preventDefaultMouseMove: dragMoves(chartEl)
            };
            zoom[axis + 'AxisIndex'] = 0;
            if (drawn[index] && drawn[index].start != null) {
                zoom.start = drawn[index].start;
                zoom.end = drawn[index].end;
                return zoom;
            }
            var range = openingRange(points.map(function (point) { return point[axis]; }));
            if (range) {
                zoom.startValue = range[0];
                zoom.endValue = range[1];
            }
            return zoom;
        });
    }

    /** Follow the surface into and out of fullscreen, where a finger may drag. */
    function followFullscreen(chart) {
        if (!coarsePointer()) return;
        var chartEl = chart.getDom();
        // The event does not bubble, but it can be caught on its way down.
        document.addEventListener('rv-fullscreenchange', function onChange(ev) {
            if (chart.isDisposed()) {
                document.removeEventListener('rv-fullscreenchange', onChange, true);
                return;
            }
            if (!ev.target.contains || !ev.target.contains(chartEl)) return;
            var moves = { moveOnMouseMove: dragMoves(chartEl), preventDefaultMouseMove: dragMoves(chartEl) };
            chart.setOption({ dataZoom: [moves, moves] });
        }, true);
    }

    // Added to, not replaced: a page with both a map and a dashboard runs this
    // file twice, the second time after point-map-controls.js.
    ns.pointMap = Object.assign(ns.pointMap || {}, {
        openingRange: openingRange,
        coarsePointer: coarsePointer,
        currentZoom: currentZoom,
        dataZoom: dataZoom,
        followFullscreen: followFullscreen
    });
})();
;

/* ---- js/dashboard-charts-semantic.js ---- */
/**
 * Similarity scatter: one corpus's records at their place in the shared
 * semantic map (precomputed by the embeddings build, filtered per dashboard by
 * the generator). Expects `{groups: [name], points: [[id, x, y, group, faint, title]]}`.
 * Records with too little description are drawn faint and in a series of their
 * own: past largeThreshold ECharts ignores per-point styles. Registers into
 * window.RV.charts for the dashboard orchestrator.
 */
(function () {
    'use strict';

    var ns = window.RV;
    var THEME = ns.THEME;

    ns.charts = ns.charts || {};

    ns.charts.buildSemanticScatter = function (el, data, siteBase, dashboard) {
        var groups = data && Array.isArray(data.groups) ? data.groups : [];
        var points = data && Array.isArray(data.points) ? data.points : [];
        if (!groups.length || points.length < 3) return;
        var chart = ns.initChart(el);

        // Groups that are the page's resource types take the colours its other
        // charts give them; series and playlists take the palette in order.
        // Groups past the largest few arrive already folded into "Other".
        var types = ns.categoryScale('similarity', null, dashboard);
        var other = ns.snapshotText('Other');
        var typed = groups.every(function (name) { return name === other || types.has(name); });
        function groupColor(name, index) {
            if (typed) return name === other && !types.has(name) ? THEME.muted : types.color(name);
            return ns.COLORS[index % ns.COLORS.length];
        }

        var series = [];
        groups.forEach(function (name, index) {
            [false, true].forEach(function (faint) {
                var rows = points.filter(function (p) { return p[3] === index && !!p[4] === faint; });
                if (!rows.length) return;
                series.push({
                    name: name,
                    type: 'scatter',
                    large: true,
                    largeThreshold: 800,
                    symbolSize: 9,
                    itemStyle: { color: groupColor(name, index), opacity: faint ? 0.2 : 0.78 },
                    emphasis: { focus: 'series', scale: 1.5 },
                    data: rows.map(function (p) {
                        return { value: [p[1], p[2]], _itemId: p[0], title: p[5], group: name };
                    })
                });
            });
        });

        chart._zoomable = true;   // zoom buttons in the panel toolbar (core/toolbar.js)
        chart.setOption({
            tooltip: {
                trigger: 'item',
                confine: true,
                formatter: function (params) {
                    var row = params.data || {};
                    return '<strong>' + echarts.format.encodeHTML(row.title || '') + '</strong><br>'
                        + echarts.format.encodeHTML(row.group || '');
                }
            },
            // Like the full Semantic Map: ECharts' generated label would list
            // every point; the panel description and data list carry the meaning.
            aria: { enabled: false },
            legend: {
                type: 'scroll', bottom: 0, left: 'center',
                textStyle: { color: THEME.text, fontFamily: THEME.fontFamily }
            },
            grid: { left: 12, right: 12, top: 12, bottom: 56 },
            xAxis: { type: 'value', show: false, scale: true },
            yAxis: { type: 'value', show: false, scale: true },
            dataZoom: ns.pointMap.dataZoom(points.map(function (p) { return { x: p[1], y: p[2] }; }), chart),
            series: series
        });
        ns.pointMap.followFullscreen(chart);
        // The coordinates carry no units, so the table lists the records by
        // type instead of series/category/value rows of x | y pairs.
        chart.csvRows = function () {
            var rows = [[ns.t('semanticType', 'Resource type'), ns.t('title', 'Title'),
                ns.t('semanticLowSignalColumn', 'Little description')]];
            points.slice().sort(function (a, b) {
                return a[3] - b[3] || String(a[5] || '').localeCompare(String(b[5] || ''), ns.locale);
            }).forEach(function (p) {
                rows.push([groups[p[3]] || '', p[5] || '', p[4] ? ns.t('yes', 'Yes') : '']);
            });
            return rows;
        };
        chart.on('click', function (params) {
            if (params.data && params.data._itemId && siteBase && ns.confirmOpen(chart, params)) {
                window.location.href = ns.itemUrl(siteBase, params.data._itemId);
            }
        });
        return chart;
    };
})();
;

/* ---- js/dashboard-stat-cards.js ---- */
/**
 * Stat cards — a reusable summary-card component.
 *
 * Renders the amira-style "stat card" grid (icon + value + label + optional
 * subtitle) from a precomputed `stats` array. Any dashboard/overview can use it:
 * compute the counts the standard PHP precompute way (see
 * Aggregators::buildStatCards) and emit a `stats` array of
 * `{key, label, value, sub?, subtitle?}`; the orchestrator (dashboard.js)
 * renders it whenever a dashboard carries one. Dashboards without `stats` are
 * unaffected.
 *
 * TRANSLATION (#41) — the snapshot holds keys, not English: `label` names an
 * entry of LABELS and `sub` (`{key, n}`) one of SUBTITLES, so the card reads in
 * the page's language, with the count formatted and pluralised for it. A label
 * that is not a key (a snapshot written before 2.60) is shown as it stands, and
 * so is `subtitle`, which carries data such as a list of language names.
 *
 * The `key` selects an icon: a canonical lucide icon if one is registered, else
 * a synonym from ALIAS, else a generic fallback — so a brand-new card key always
 * renders a badge. To give a new key its own glyph, add it to ICONS (or map it
 * in ALIAS to an existing one).
 *
 * THEMING — follows the DRE theme. Icons are inline lucide SVGs (lucide.dev, MIT
 * licence) stroked with `currentColor`, and every surface/colour comes from the
 * `--rv-*` aliases in dre-visualizations.css, so the cards follow the active
 * light / dark theme with zero JS.
 */
(function () {
    'use strict';

    var ns = window.RV;
    if (!ns) return;

    // Canonical lucide icon inner markup, keyed by stat key (lucide.dev, MIT).
    // Drawn inside an SVG that sets fill:none / stroke:currentColor below.
    var ICONS = {
        researchItems: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
        projects: '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>',
        people: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/>',
        organisations: '<path d="M10 12h4"/><path d="M10 8h4"/><path d="M14 21v-3a2 2 0 0 0-4 0v3"/><path d="M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2"/><path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/>',
        locations: ns.ICONS.pin,
        languages: '<path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/>',
        subjectsTags: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
        resourceTypes: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
        publications: '<path d="m16 6 4 14"/><path d="M12 6v14"/><path d="M8 8v12"/><path d="M4 4v16"/>',
        podcasts: '<path d="M16.85 18.58a9 9 0 1 0-9.7 0"/><path d="M8 14a5 5 0 1 1 8 0"/><circle cx="12" cy="11" r="1"/><path d="M13 17a1 1 0 1 0-2 0l.5 4.5a.5.5 0 0 0 1 0Z"/>',
        youtube: '<path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"/><path d="m10 15 5-3-5-3z"/>',
        playlists: '<path d="M12 12H3"/><path d="M16 6H3"/><path d="M12 18H3"/><path d="m16 12 5 3-5 3v-6Z"/>',
        duration: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
        items: '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><polyline points="3.29 7 12 12 20.71 7"/><path d="m7.5 4.27 9 5.15"/>',
        countries: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
        venues: ns.ICONS.book,
        publishers: '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
        peerReviewed: '<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76"/><path d="m9 12 2 2 4-4"/>',
        fullText: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="m9 15 2 2 4-4"/>'
    };

    // Synonyms → a canonical key, so callers can use natural names on any
    // dashboard without duplicating SVG (e.g. a per-entity dashboard's
    // "Contributors" or the Publications block's "Authors").
    var ALIAS = {
        contributors: 'people',
        authors: 'people',
        coAuthors: 'people',
        groups: 'people',
        institutions: 'organisations',
        subjects: 'subjectsTags',
        tags: 'subjectsTags',
        types: 'resourceTypes',
        genres: 'resourceTypes',
        sections: 'projects',
        series: 'playlists',
        journals: 'venues',
        places: 'locations'
    };

    // Generic fallback (lucide chart-column) for any unmapped key.
    var DEFAULT_ICON = '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>';

    function iconFor(key) {
        return ICONS[key] || ICONS[ALIAS[key]] || DEFAULT_ICON;
    }
    ns.statIconFor = iconFor;

    var SVG_OPEN = '<svg class="rv-stat-icon" xmlns="http://www.w3.org/2000/svg"'
        + ' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"'
        + ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">';

    var esc = ns.escapeHtml;

    // Group digits for legibility (3,975). Falls back to the raw value if it is
    // not a finite number (e.g. an unexpected string). Plain text: cardHtml
    // escapes it once, with the label and subtitle it goes into.
    function fmt(n) {
        var v = Number(n);
        if (!isFinite(v)) return String(n == null ? '' : n);
        return ns.formatNumber ? ns.formatNumber(v) : String(v);
    }

    // Each label as a literal ns.t() call, so the build collects it for the
    // translation catalogue (scripts/lib/client-strings.mjs).
    var LABELS = {
        researchItems: function () { return ns.t('stat.researchItems', 'Research items'); },
        projects: function () { return ns.t('stat.projects', 'Research projects'); },
        people: function () { return ns.t('stat.people', 'People'); },
        organisations: function () { return ns.t('stat.organisations', 'Organisations'); },
        locations: function () { return ns.t('stat.locations', 'Locations'); },
        languages: function () { return ns.t('stat.languages', 'Languages'); },
        subjectsTags: function () { return ns.t('stat.subjectsTags', 'Subjects and tags'); },
        publications: function () { return ns.t('stat.publications', 'Publications'); },
        podcastEpisodes: function () { return ns.t('stat.podcastEpisodes', 'Podcast episodes'); },
        youtubeVideos: function () { return ns.t('stat.youtubeVideos', 'YouTube videos'); },
        clusterChronicles: function () { return ns.t('stat.clusterChronicles', 'Cluster Chronicles'); },
        peerReviewed: function () { return ns.t('stat.peerReviewed', 'Peer-reviewed'); },
        fullTexts: function () { return ns.t('stat.fullTexts', 'Full texts'); },
        publicationTypes: function () { return ns.t('stat.publicationTypes', 'Publication types'); },
        authorsAndEditors: function () { return ns.t('stat.authorsAndEditors', 'Authors and editors'); },
        journals: function () { return ns.t('stat.journals', 'Journals'); },
        publishers: function () { return ns.t('stat.publishers', 'Publishers'); },
        publicationCountries: function () { return ns.t('stat.publicationCountries', 'Countries of publication'); },
        videos: function () { return ns.t('stat.videos', 'Videos'); },
        playlists: function () { return ns.t('stat.playlists', 'Playlists'); },
        speakers: function () { return ns.t('stat.speakers', 'Speakers'); },
        episodes: function () { return ns.t('stat.episodes', 'Episodes'); },
        series: function () { return ns.t('stat.series', 'Series'); },
        hoursOfAudio: function () { return ns.t('stat.hoursOfAudio', 'Hours of audio'); }
    };

    // Subtitles composed from a count: `{n}` takes the formatted number, and
    // the plural form follows the page locale's rules.
    function counted(template, n) {
        return ns.fill(template, { n: fmt(n) });
    }
    var SUBTITLES = {
        inCountries: function (n) {
            return counted(ns.plural(n, 'statInCountries', 'in {n} country', 'in {n} countries'), n);
        },
        ofPublications: function (n) {
            return counted(ns.plural(n, 'statOfPublications', 'of {n} publication', 'of {n} publications'), n);
        },
        openAccessPdfs: function () {
            return ns.t('stat.openAccessPdfs', 'open-access PDFs you can read here');
        },
        andBookSeries: function (n) {
            return counted(ns.plural(n, 'statAndBookSeries', 'and {n} book series', 'and {n} book series'), n);
        },
        publicationCities: function (n) {
            return counted(ns.plural(n, 'statPublicationCities',
                '{n} city named as a place of publication', '{n} cities named as places of publication'), n);
        },
        minutesPerEpisode: function (n) {
            return counted(ns.plural(n, 'statMinutesPerEpisode',
                '{n} minute per episode on average', '{n} minutes per episode on average'), n);
        }
    };

    var own = Object.prototype.hasOwnProperty;

    function labelFor(label) {
        return own.call(LABELS, label) ? LABELS[label]() : String(label == null ? '' : label);
    }

    function subtitleFor(s) {
        var sub = s.sub;
        if (sub && own.call(SUBTITLES, sub.key)) return SUBTITLES[sub.key](sub.n);
        return s.subtitle || '';
    }
    ns.statLabel = labelFor;
    ns.statSubtitle = subtitleFor;

    function cardHtml(s) {
        var subtitle = subtitleFor(s);
        return '<div class="rv-stat-card">'
            + '<div class="rv-stat-body">'
            + '<p class="rv-stat-label">' + esc(labelFor(s.label)) + '</p>'
            + '<p class="rv-stat-value">' + esc(fmt(s.value)) + '</p>'
            + (subtitle ? '<p class="rv-stat-sub">' + esc(subtitle) + '</p>' : '')
            + '</div>'
            + '<span class="rv-stat-badge">' + SVG_OPEN + iconFor(s.key) + '</svg></span>'
            + '</div>';
    }

    /**
     * Build the stat-card grid HTML from a `stats` array of
     * `{key, label, value, sub?, subtitle?}`. Returns '' when there is nothing to show.
     */
    ns.renderStatCards = function (stats) {
        if (!Array.isArray(stats) || !stats.length) return '';
        return '<div class="rv-stat-cards ' + STAT_COLUMNS[statColumns(stats.length) - 1] + '">'
            + stats.map(cardHtml).join('') + '</div>';
    };

    /**
     * Columns for `count` cards on a wide screen: the fewest rows of at most
     * four, then as few columns as fill them. 5 cards make 3 + 2 and 9 make
     * three rows of 3, where a fixed four columns left one card alone on its
     * row; a short last row's cards widen to fill it (the stylesheet), so no
     * cell stands empty.
     */
    function statColumns(count) {
        return Math.ceil(count / Math.ceil(count / STAT_COLUMNS.length));
    }

    var STAT_COLUMNS = ['rv-stat-cards--cols-1', 'rv-stat-cards--cols-2',
        'rv-stat-cards--cols-3', 'rv-stat-cards--cols-4'];
    ns.statColumns = statColumns;
})();
;

/* ---- js/dashboard-registry.js ---- */
/**
 * Chart registry: maps data keys to builder functions, labels, and descriptions.
 *
 * Reads chart builders from window.RV.charts (populated by the chart modules).
 */
(function () {
    'use strict';

    var ns = window.RV;
    var c = ns.charts;

    /** A chart's title / description in the page language (see client-strings). */
    ns.chartLabel = function (key) {
        return ns.t('chartLabel.' + key, (ns.CHART_LABELS && ns.CHART_LABELS[key]) || key);
    };
    ns.chartDescription = function (key) {
        var english = (ns.CHART_DESCRIPTIONS && ns.CHART_DESCRIPTIONS[key]) || '';
        return english ? ns.t('chartDescription.' + key, english) : '';
    };

    /**
     * The heavy libraries a dashboard needs: only those of the charts it will
     * actually draw — the layout's keys that carry data, the one pinned chart
     * of a single-chart embed, and per-dashboard builder overrides — so a bar
     * chart embed never downloads MapLibre or d3. `host` is the dashboard
     * container, whose data-layout / data-chart-only select the plan; a caller
     * that draws its own set of charts (Compare) passes those `keys` instead.
     */
    ns.chartLibraries = function (data, host, keys) {
        data = data || {};
        var result = {};
        var maps = [c.buildMiniMap, c.buildMap, c.buildChoropleth, c.buildClusterMap, c.buildAffiliationMap, c.buildCoAuthorMap];
        var force = [c.buildCommunities];
        // ECharts networks that d3-force lays out first (ns.layoutNetwork).
        var settled = [c.buildContributorNetwork, c.buildAffiliationNetwork, c.buildCollabNetwork];
        keys = Array.isArray(keys) ? keys.filter(function (key) { return data[key]; })
            : (ns.planDashboard ? ns.planDashboard(data, host).chartKeys
                : Object.keys(data).filter(function (key) { return data[key]; }));
        keys.forEach(function (key) {
            var builder = ns.builderFor ? ns.builderFor(data, key) : ns.CHART_MAP[key];
            if (!builder) return;
            var lib = maps.indexOf(builder) >= 0 ? 'maplibre' : (force.indexOf(builder) >= 0 ? 'd3' : 'echarts');
            result[lib] = true;
            if (settled.indexOf(builder) >= 0) result.d3 = true;
            if (builder === c.buildWordCloud) result.wordcloud = true;
        });
        return result;
    };

    ns.CHART_MAP = {
        'selfLocation':        c.buildMiniMap,
        'stackedTimeline':     c.buildStackedTimeline,
        'publishedHere':       c.buildStackedTimeline,
        'timeline':            c.buildTimeline,
        'gantt':               c.buildGantt,
        'beeswarm':            c.buildBeeswarm,
        'types':               c.buildPieChart,
        'heatmap':             c.buildHeatmap,
        'sankey':              c.buildSankey,
        'sunburst':            c.buildSunburst,
        'treemap':             c.buildTreemap,
        'contentSources':      c.buildTreemap,
        'locations':           c.buildMap,
        'choropleth':          c.buildChoropleth,
        'clusterPartners':     c.buildClusterMap,
        'sectionsBar':         c.buildBarChart,
        'sectionUniversity':   c.buildHeatmap,
        'radar':               c.buildRadar,
        'templates':           c.buildPieChart,
        'topJournals':         c.buildBarChart,
        'topSeries':           c.buildBarChart,
        'topPublishers':       c.buildBarChart,
        'topAuthors':          c.buildBarChart,
        'funders':             c.buildBarChart,
        'playlists':           c.buildBarChart,
        'duration':            c.buildHistogram,
        'series':              c.buildBarChart,
        'transcriptWordcloud': c.buildWordCloud,
        'abstractWordcloud':   c.buildWordCloud,
        'fulltextWordcloud':   c.buildWordCloud,
        'similarity':          c.buildSemanticScatter,
        'coAuthorNetwork':     c.buildCommunities,
        'speakerNetwork':      c.buildCommunities,
        'boxplot':             c.buildBoxplot,
        'timeChord':           c.buildTimeChord,
        'languages':           c.buildBarChart,
        'subjects':            c.buildWordCloud,
        'subjectTrends':       c.buildSubjectTrends,
        'languageTimeline':    c.buildLanguageTimeline,
        'chord':               c.buildChord,
        'collabNetwork':       c.buildCollabNetwork,
        'contributorNetwork':  c.buildContributorNetwork,
        'affiliationNetwork':  c.buildAffiliationNetwork,
        'affiliationMap':      c.buildAffiliationMap,
        'coAuthorMap':         c.buildCoAuthorMap,
        'roles':               c.buildBarChart,
        'genres':              c.buildBarChart,
        'topLanguages':        c.buildBarChart,
        'topResourceTypes':    c.buildBarChart,
        'topAudiences':        c.buildBarChart,
        'topPersons':          c.buildBarChart,
        'topInstitutions':     c.buildBarChart,
        'topGroups':           c.buildBarChart,
        'topSubjects':         c.buildBarChart,
        'topTags':             c.buildBarChart,
        'topProjects':         c.buildBarChart,
        'contributors':        c.buildBarChart,
        'coAuthors':           c.buildBarChart,
        'coSubjects':          c.buildBarChart,
        'projects':            c.buildBarChart
    };

    // Chart titles are written in sentence case and in plain words: visitors who
    // do not work in digital humanities read them, and each one doubles as the
    // panel heading, the embed-gallery entry and the saved-image filename.
    // Symbols that a screen reader announces as "times" or "rightwards arrow"
    // (×, →) are spelled out.
    ns.CHART_LABELS = {
        'selfLocation':        'Location',
        'stackedTimeline':     'Items by year and type',
        'publishedHere':       'Published here',
        'timeline':            'Items by year',
        'gantt':               'Project timelines',
        'beeswarm':            'Projects by start year',
        'types':               'Resource types',
        'heatmap':             'Resource type by language',
        'languages':           'Languages',
        'subjects':            'Subjects and tags',
        'subjectTrends':       'Subjects over time',
        'languageTimeline':    'Languages over time',
        'treemap':             'Items by project and resource type',
        'contentSources':      'What the collection holds',
        'chord':               'Subjects that appear together',
        'collabNetwork':       'Collaboration network',
        'contributorNetwork':  'Contributor network',
        'affiliationNetwork':  'Affiliation network',
        'affiliationMap':      'Where affiliated institutions are',
        'coAuthorMap':         'Where the co-authors are',
        'roles':               'Contributor roles',
        'genres':              'Genres',
        'topLanguages':        'Languages',
        'topResourceTypes':    'Resource types',
        'topAudiences':        'Target audiences',
        'topPersons':          'People with the most items',
        'topInstitutions':     'Institutions with the most items',
        'topGroups':           'Groups with the most items',
        'topSubjects':         'Subject headings with the most items',
        'topTags':             'Tags with the most items',
        'topProjects':         'Projects with the most items',
        'contributors':        'People linked most often',
        'sankey':              'From contributor to project to resource type',
        'sunburst':            'From resource type to language to subject',
        'locations':           'Places of origin and current locations',
        'choropleth':          'Items by country',
        'clusterPartners':     'Africa Multiple Research Centres (AMRCs) and partners',
        'sectionsBar':         'Research sections',
        'sectionUniversity':   'Research section by university',
        'radar':               'Profile',
        'templates':           'Records by description template',
        'topJournals':         'Journals',
        'topSeries':           'Book series',
        'topPublishers':       'Publishers',
        'topAuthors':          'Most published authors',
        'publicationVenues':   'Where they were published',
        'funders':             'Funders',
        'playlists':           'Videos by playlist',
        'duration':            'Episode length',
        'series':              'Episodes by series',
        'transcriptWordcloud': 'Words in the transcripts',
        'abstractWordcloud':   'Words in the abstracts',
        'fulltextWordcloud':   'Words in the full texts',
        'similarity':          'Records by similarity',
        'coAuthorNetwork':     'Co-author network',
        'speakerNetwork':      'Who appears together',
        'boxplot':             'Spread of items per project',
        'timeChord':           'Subjects that appear together, year by year',
        'coAuthors':           'Co-authors',
        'coSubjects':          'Subjects that appear alongside',
        'projects':            'Items per project'
    };

    // One plain sentence saying what the reader is looking at, and a second only
    // where the interaction is not obvious from the chart itself. No property
    // names and no vocabulary abbreviations: say what the data means instead.
    ns.CHART_DESCRIPTIONS = {
        'timeline':            'Research items collected each year.',
        'types':               'The mix of resource types: audio, text, image, and so on.',
        'languages':           'The languages recorded across the research items.',
        'subjects':            'The subjects and tags used most often. Controlled subject headings and free-text tags are counted together.',
        'selfLocation':        '',
        'stackedTimeline':     'Items collected each year, split by resource type.',
        'publishedHere':       'Publications issued here, counted by year and split by type. A book or chapter counts for the place of publication it names and for the country that place is in; an article counts for the country its journal comes from.',
        'gantt':               'How long each project in this research section ran.',
        'beeswarm':            'Each dot is a project. Its position marks the start year; its size shows the number of research items.',
        'heatmap':             'Item counts for every combination of resource type and language.',
        'sankey':              'Items traced from the people who contributed them, through projects, to resource types.',
        'sunburst':            'Items grouped by resource type, then by language, then by their most common subjects.',
        'treemap':             'The share of items held by each project, split by resource type.',
        'contentSources':      'Records by source: research items by section, publications by type, videos by playlist, episodes by series.',
        'subjectTrends':       'How the most common subjects rise and fall over the years.',
        'languageTimeline':    'The changing mix of languages from year to year.',
        'locations':           'Where research items come from and where they are held today, with lines linking the two.',
        'choropleth':          'Items counted by country of origin.',
        'clusterPartners':     'The research centres and partner institutions behind the collection. Use the legend to show or hide a category.',
        'sectionsBar':         'Research projects counted by thematic research section.',
        'sectionUniversity':   'Research items counted by research section and university.',
        'radar':               'A profile across six measures: items, languages, subjects, people, resource types and year span. Each is scaled against the largest of its kind.',
        'templates':           'Records counted by the description template they use: Article, Book, Research Item, and so on.',
        'topJournals':         'The journals these publications appear in most often.',
        'topSeries':           'The book and working-paper series these publications belong to most often.',
        'topPublishers':       'The publishers that issued the most of these publications.',
        'topAuthors':          'The authors credited on the most publications, whether they have a record here or appear as a name only.',
        'funders':             'The funding bodies credited on these publications.',
        'playlists':           'Videos counted by the playlist they belong to.',
        'duration':            'Episode lengths, grouped into bands.',
        'series':              'Episodes counted by the series they belong to.',
        'transcriptWordcloud': 'The words that come up most often across the episode transcripts.',
        'abstractWordcloud':   'The words that come up most often across the publication abstracts.',
        'fulltextWordcloud':   'The words that come up most often across the full texts of the publications, each publication weighing the same.',
        'similarity':          'Each dot is a record. Records about similar topics appear close to each other, even when they are in different languages. Click a dot to open the record. To zoom, use the buttons above the chart or hold Ctrl and scroll. Drag to move around.',
        'coAuthorNetwork':     'Authors are linked when they appear on the same publication. Colour marks groups who publish together.',
        'speakerNetwork':      'People are linked when they feature on the same episode. Colour marks groups who appear together often.',
        'boxplot':             'How widely project sizes vary within each research section: the smallest and largest project, the middle value, and the quarter marks in between.',
        'timeChord':           'Subjects assigned to the same item, year by year. Press play or drag the slider.',
        'chord':               'Subjects that are often assigned to the same research item.',
        'collabNetwork':       'Institutions are linked when they share research items.',
        'contributorNetwork':  'People are linked to the projects they contributed to.',
        'affiliationNetwork':  'People are linked to the institutions they are affiliated with.',
        'affiliationMap':      'Affiliated institutions whose location is known.',
        'coAuthorMap':         'The institutions the authors and editors are affiliated with today, linked to the one most of them work at by the publications they share.',
        'roles':               'The roles people are credited in: author, collector, photographer, and so on.',
        'genres':              'The genres assigned most often across the research items.',
        'topLanguages':        'Languages ranked by the number of research items recorded in them.',
        'topResourceTypes':    'Resource types ranked by the number of items they cover.',
        'topAudiences':        'Target audiences ranked by the number of items addressed to them.',
        'topPersons':          'People ranked by the number of research items they are linked to.',
        'topInstitutions':     'Institutions ranked by the number of research items they are linked to.',
        'topGroups':           'Groups ranked by the number of research items they are linked to.',
        'topSubjects':         'Library of Congress subject headings ranked by the number of research items that carry them.',
        'topTags':             'Tags ranked by the number of research items that carry them.',
        'topProjects':         'Research projects ranked by the number of items they hold.',
        'contributors':        'The people linked to research items most often.',
        'coAuthors':           'The people who appear alongside this person most often.',
        'coSubjects':          'The subjects that appear alongside this one most often.',
        'projects':            'Research items counted by project within this section.'
    };
})();
;
