/**
 * Shared multilingual semantic map. Loads the committed public-data UMAP input,
 * draws it as an ECharts scatter, and provides keyboard-accessible title search.
 * Depends on dashboard-core.js; ECharts is lazy-loaded through ns.ensureLibs().
 */
(function () {
    'use strict';

    var ns = window.RV;
    if (!ns) return;

    function node(tag, className, text) {
        var el = document.createElement(tag);
        if (className) el.className = className;
        if (text !== undefined) el.textContent = text;
        return el;
    }

    function groupItems(items, mode) {
        var groups = {};
        items.forEach(function (item) {
            var key = mode === 'cluster' ? String(item.cluster) : item.type;
            if (!groups[key]) groups[key] = [];
            groups[key].push(item);
        });
        return groups;
    }

    /**
     * Legend names for the clusters: the build's distinctive subjects
     * (clusterLabels, two of up to three, to keep the legend scannable), or
     * "Group n" for a cluster without any, or for a map built before the
     * labels existed. Two clusters can share their top subjects, and a legend
     * toggles series by name, so a repeated name gets its group number.
     */
    function clusterNames(keys, labels) {
        var fallback = function (key) { return ns.t('semanticClusterName', 'Group') + ' ' + (Number(key) + 1); };
        var names = {};
        var seen = {};
        keys.forEach(function (key) {
            var subjects = Array.isArray(labels) && Array.isArray(labels[key]) ? labels[key] : [];
            var name = subjects.length ? subjects.slice(0, 2).join(' · ') : fallback(key);
            if (seen[name]) name += ' (' + fallback(key) + ')';
            seen[name] = true;
            names[key] = name;
        });
        return names;
    }

    function seriesFor(items, mode, labels) {
        var groups = groupItems(items, mode);
        var keys = Object.keys(groups);
        var names = mode === 'cluster' ? clusterNames(keys.slice().sort(function (a, b) { return Number(a) - Number(b); }), labels) : {};
        return keys.sort(function (a, b) {
            return mode === 'cluster' ? Number(a) - Number(b) : a.localeCompare(b);
        }).reduce(function (series, key, index) {
            var rows = groups[key];
            var name = mode === 'cluster' ? names[key] : (rows[0].typeLabel || key);
            var subjects = mode === 'cluster' && Array.isArray(labels) && Array.isArray(labels[key]) ? labels[key] : [];
            var color = ns.COLORS[index % ns.COLORS.length];
            // Faint low-signal points get a series of their own: past
            // largeThreshold ECharts draws a series in one batch and ignores
            // per-item styles, so a per-point opacity would silently be lost.
            // Both series share the group's name, so the legend toggles them as one.
            [false, true].forEach(function (faint) {
                var subset = rows.filter(function (item) { return !!item.lowSignal === faint; });
                if (!subset.length) return;
                series.push({
                    name: name,
                    type: 'scatter',
                    large: true,
                    largeThreshold: 800,
                    progressive: 1000,
                    symbolSize: 8,
                    itemStyle: { color: color, opacity: faint ? 0.18 : 0.72 },
                    emphasis: { focus: 'series', scale: 1.6 },
                    data: subset.map(function (item) {
                        return {
                            value: [item.x, item.y],
                            id: item.id,
                            title: item.title,
                            typeLabel: item.typeLabel || item.type,
                            subjects: subjects,
                            lowSignal: faint
                        };
                    })
                });
            });
            return series;
        }, []);
    }

    function option(items, mode, labels) {
        return {
            animation: !ns.prefersReducedMotion(),
            animationDuration: 450,
            tooltip: {
                trigger: 'item',
                confine: true,
                formatter: function (params) {
                    var row = params.data || {};
                    // In cluster mode, all the group's subjects: the legend shows two.
                    var subjects = row.subjects && row.subjects.length
                        ? '<br>' + echarts.format.encodeHTML(ns.t('semanticClusterSubjects', 'Subjects of this group') + ns.COLON + row.subjects.join(' · '))
                        : '';
                    return '<strong>' + echarts.format.encodeHTML(row.title || '') + '</strong><br>'
                        + echarts.format.encodeHTML(row.typeLabel || '') + subjects;
                }
            },
            // The chart container already has a concise, translatable image
            // description. ECharts' generated label enumerates every scatter
            // value and becomes unusable at collection scale.
            aria: { enabled: false },
            legend: {
                type: 'scroll',
                bottom: 0,
                left: 'center',
                textStyle: { color: ns.THEME.text, fontFamily: ns.THEME.fontFamily }
            },
            grid: { left: 18, right: 18, top: 18, bottom: 72 },
            xAxis: { type: 'value', show: false, scale: true },
            yAxis: { type: 'value', show: false, scale: true },
            dataZoom: [
                { type: 'inside', xAxisIndex: 0, filterMode: 'none', zoomOnMouseWheel: 'ctrl', moveOnMouseMove: true },
                { type: 'inside', yAxisIndex: 0, filterMode: 'none', zoomOnMouseWheel: 'ctrl', moveOnMouseMove: true }
            ],
            series: seriesFor(items, mode, labels)
        };
    }

    /**
     * The CSV download: every record by type, with its group of similar
     * records and whether it has little description. The coordinates carry no
     * units, so the generic "x | y" rows said nothing.
     */
    function recordRows(items, labels) {
        var keys = [];
        items.forEach(function (item) {
            if (item.cluster != null && keys.indexOf(String(item.cluster)) === -1) keys.push(String(item.cluster));
        });
        var names = clusterNames(keys.sort(function (a, b) { return Number(a) - Number(b); }), labels);
        var rows = [[ns.t('semanticType', 'Resource type'), ns.t('semanticClusterName', 'Group'),
            ns.t('title', 'Title'), ns.t('semanticLowSignalColumn', 'Little description')]];
        items.slice().sort(function (a, b) {
            return String(a.typeLabel || a.type || '').localeCompare(String(b.typeLabel || b.type || ''), ns.locale)
                || String(a.title || '').localeCompare(String(b.title || ''), ns.locale);
        }).forEach(function (item) {
            rows.push([item.typeLabel || item.type || '', item.cluster != null ? names[String(item.cluster)] : '',
                item.title || '', item.lowSignal ? ns.t('yes', 'Yes') : '']);
        });
        return rows;
    }

    function modeControl(chart, items) {
        var group = node('div', 'semantic-map-mode');
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', ns.t('semanticColorBy', 'Colour by'));
        var mode = chart._semanticMode || 'type';

        [['type', ns.t('semanticType', 'Resource type')], ['cluster', ns.t('semanticCluster', 'Group of similar records')]]
            .forEach(function (config) {
                var button = node('button', 'semantic-map-mode__button', config[1]);
                button.type = 'button';
                button.setAttribute('aria-pressed', config[0] === mode ? 'true' : 'false');
                if (config[0] === mode) button.classList.add('is-active');
                button.addEventListener('click', function () {
                    if (mode === config[0]) return;
                    mode = config[0];
                    chart._semanticMode = mode;
                    group.querySelectorAll('button').forEach(function (candidate) {
                        candidate.classList.remove('is-active');
                        candidate.setAttribute('aria-pressed', 'false');
                    });
                    button.classList.add('is-active');
                    button.setAttribute('aria-pressed', 'true');
                    chart.setOption({ legend: { selected: {} }, series: [] }, { replaceMerge: ['series'] });
                    chart.setOption(option(items, mode, chart._semanticLabels), { replaceMerge: ['series'] });
                    chart._semanticRestoreLabel();
                });
                group.appendChild(button);
            });
        return group;
    }

    function searchControl(items, siteBase) {
        var wrap = node('div', 'semantic-map-search');
        var label = node('label', 'semantic-map-search__label', ns.t('semanticSearch', 'Find a record on the map'));
        var input = node('input', 'semantic-map-search__input');
        input.type = 'search';
        input.placeholder = ns.t('semanticSearchPlaceholder', 'Search by title…');
        input.autocomplete = 'off';
        label.appendChild(input);
        wrap.appendChild(label);
        var results = node('ul', 'semantic-map-search__results');
        results.hidden = true;
        wrap.appendChild(results);

        input.addEventListener('input', function () {
            var query = input.value.trim().toLocaleLowerCase();
            ns.setChildren(results);
            if (query.length < 2) {
                results.hidden = true;
                return;
            }
            var matches = items.filter(function (item) {
                return String(item.title || '').toLocaleLowerCase().indexOf(query) !== -1;
            }).slice(0, 8);
            if (!matches.length) {
                results.appendChild(node('li', 'semantic-map-search__empty', ns.t('semanticNoSearchResults', 'No records match that search.')));
            } else {
                matches.forEach(function (item) {
                    var li = node('li', 'semantic-map-search__result');
                    var link = node('a', '', item.title || ns.fill(ns.t('itemNumber', 'Item {id}'), { id: item.id }));
                    link.href = ns.itemUrl(siteBase, item.id);
                    var type = node('span', 'semantic-map-search__type', item.typeLabel || item.type);
                    li.appendChild(link);
                    li.appendChild(type);
                    results.appendChild(li);
                });
            }
            results.hidden = false;
        });
        return wrap;
    }

    /**
     * The map's text alternative: every record it places, grouped by type, as
     * a link to the record — what the points are, readable without the canvas
     * and findable with Ctrl+F. A coordinate table would say nothing (the axes
     * carry no units), so this list replaces the generic "Data table" here.
     * Built on open: the collection can run to thousands of records.
     */
    function recordList(items, siteBase) {
        var details = node('details', 'rv-data-table semantic-map-list');
        var summary = node('summary', 'rv-data-table-toggle', ns.t('semanticRecordList', 'List of the records on the map'));
        details.appendChild(summary);
        details.addEventListener('toggle', function () {
            if (!details.open || details.querySelector('.rv-data-table-scroll')) return;
            var groups = {};
            var order = [];
            items.forEach(function (item) {
                var key = item.typeLabel || item.type || '';
                if (!groups[key]) { groups[key] = []; order.push(key); }
                groups[key].push(item);
            });
            var wrap = node('div', 'rv-data-table-scroll');
            wrap.tabIndex = 0;
            wrap.setAttribute('role', 'region');
            wrap.setAttribute('aria-label', summary.textContent);
            order.forEach(function (key) {
                wrap.appendChild(node('h4', 'semantic-map-list__type',
                    key + ' (' + ns.formatNumber(groups[key].length) + ')'));
                var list = node('ul', 'semantic-map-list__items');
                groups[key].slice().sort(function (a, b) {
                    return String(a.title || '').localeCompare(String(b.title || ''), ns.locale);
                }).forEach(function (item) {
                    var li = node('li', '');
                    var link = node('a', '', item.title || ns.fill(ns.t('itemNumber', 'Item {id}'), { id: item.id }));
                    link.href = ns.itemUrl(siteBase, item.id);
                    li.appendChild(link);
                    list.appendChild(li);
                });
                wrap.appendChild(list);
            });
            details.appendChild(wrap);
        });
        return details;
    }

    function render(container, payload) {
        var items = payload && payload.items;
        if (!Array.isArray(items) || !items.length) throw new Error('Semantic map is empty');
        // Records are grouped by `type`, the key; only its label is translated.
        items.forEach(function (item) { item.typeLabel = ns.snapshotText(item.typeLabel); });

        var heading = node('h2', '', ns.t('semanticMapTitle', 'Records by similarity'));
        var intro = node('p', 'semantic-map-intro',
            ns.t('semanticMapIntro', 'Each dot on this map is a public record from the collection: a project, a research item, a publication, a podcast episode or a video. Records about similar topics appear close to each other, even when they are in different languages. Only the distance between dots matters. The axes have no meaning.'));
        var toolbar = node('div', 'semantic-map-toolbar');
        var chartPanel = node('section', 'chart-panel chart-panel-wide semantic-map-panel');
        var chartHeading = node('h3', '', ns.t('semanticSharedSpace', 'All public records'));
        var chartEl = node('div', 'chart-container semantic-map-chart');
        var chartLabel = ns.t('semanticMapAria', 'Map of the public records in the collection. Records about similar topics appear close to each other.');
        chartEl.setAttribute('role', 'img');
        chartEl.setAttribute('aria-label', chartLabel);
        var status = node('p', 'semantic-map-status');
        var lowSignal = items.filter(function (item) { return item.lowSignal; }).length;
        status.textContent = ns.plural(items.length, 'semanticRecord', 'record', 'records', true)
            + ' · ' + ns.formatNumber(lowSignal) + ' ' + ns.t('semanticLowSignalCount', 'with little description');
        var note = node('p', 'semantic-map-note', ns.t('semanticLowSignal', 'Pale dots are records with little or no description, so their position is less reliable.')
            + ' ' + ns.t('semanticZoomHint', 'To zoom, use the buttons above the map or hold Ctrl and scroll. Drag to move around.'));

        chartPanel.appendChild(chartHeading);
        chartPanel.appendChild(chartEl);
        chartPanel.appendChild(status);
        chartPanel.appendChild(note);
        ns.setChildren(container, [heading, intro, toolbar, chartPanel]);

        var chart = ns.initChart(chartEl);
        chart._semanticMode = 'type';
        chart._semanticLabels = payload.clusterLabels;
        chart._noDecal = true;
        chart._noDataTable = true;   // the record list below is this map's alternative
        chart._zoomable = true;      // zoom buttons in the panel toolbar (core/toolbar.js)
        chart._semanticRestoreLabel = function () {
            chartEl.setAttribute('role', 'img');
            chartEl.setAttribute('aria-label', chartLabel);
        };
        chart.csvRows = function () { return recordRows(items, chart._semanticLabels); };
        chart.setOption(option(items, 'type', chart._semanticLabels));
        chart._semanticRestoreLabel();
        chart.on('click', function (params) {
            var id = Number(params.data && params.data.id);
            if (Number.isInteger(id) && id > 0 && ns.confirmOpen(chart, params)) {
                window.location.href = ns.itemUrl((container.getAttribute('data-site-base') || ''), id);
            }
        });
        chart._rvRebuild = function () {
            chart.setOption(option(items, chart._semanticMode || 'type', chart._semanticLabels), true);
            chart._semanticRestoreLabel();
        };
        toolbar.appendChild(modeControl(chart, items));
        toolbar.appendChild(searchControl(items, container.getAttribute('data-site-base') || ''));
        // No panel fullscreen: the block expands whole, colour and search included.
        ns.attachToolbar(chartPanel, chart, { fullscreen: false });
        chartPanel.appendChild(recordList(items, container.getAttribute('data-site-base') || ''));
        ns.setupBlockEmbedButtons();
    }

    function init(container) {
        ns.basePath = container.getAttribute('data-base-path') || '';
        var state = ns.asyncState(container);
        function run() {
            state.loading();
            Promise.all([
                ns.ensureLibs({ echarts: true }),
                ns.fetchDataJson('embeddings/map.json')
            ]).then(function (values) {
                if (!values[1] || values[1].schemaVersion !== 1) {
                    var schema = new Error('Unsupported semantic map schema');
                    schema.unavailable = true;
                    throw schema;
                }
                render(container, values[1]);
                state.ready(ns.t('mapReady', 'Map ready.'));
            }).catch(function (error) {
                console.error('DreVisualizations semantic-map:', error);
                // A map not generated yet is unavailable, not failing: a quiet
                // message and no retry. Anything else can be retried.
                if (error && (error.unavailable || error.status === 404)) {
                    state.unavailable(ns.t('semanticLoadError',
                        'This map is not available yet. It is rebuilt when the collection is next processed.'));
                } else {
                    state.error(ns.t('mapLoadError', 'The map could not be loaded.'), run);
                }
            });
        }
        run();
    }

    function start() {
        var containers = document.querySelectorAll('.semantic-map-container');
        for (var i = 0; i < containers.length; i++) {
            ns.mountWhenVisible(containers[i], init.bind(null, containers[i]));
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();
