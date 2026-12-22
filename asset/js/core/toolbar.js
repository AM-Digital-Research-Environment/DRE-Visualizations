/**
 * Dashboard core: the per-chart toolbar — save as image, download as CSV, the
 * fill-pattern (decal) toggle every chart shares, and the slots the embed
 * (core/embed.js) and fullscreen (core/fullscreen.js) buttons take in it.
 *
 * Source file of the generated asset/js/dashboard-core.js (see base.js).
 */
(function () {
    'use strict';

    var ns = window.RV = window.RV || {};

    /* ------------------------------------------------------------------ */
    /*  Fill patterns (decals)                                             */
    /* ------------------------------------------------------------------ */

    ns._decalEnabled = false;

    /** Toggle decal patterns on all tracked ECharts instances (skips charts flagged _noDecal). */
    ns.toggleDecals = function () {
        ns._decalEnabled = !ns._decalEnabled;
        ns.pruneCharts();
        ns._allCharts.forEach(function (c) {
            if (c._noDecal) return;
            c.setOption({ aria: { enabled: true, decal: { show: ns._decalEnabled } } });
        });
        // Update all toggle button states. The accessible name stays fixed and
        // aria-pressed carries the state: only the hover title swaps, so a
        // screen reader hears "on" or "off", not the same name twice (#12).
        document.querySelectorAll('[data-action="decal"]').forEach(function (btn) {
            btn.classList.toggle('rv-toolbar-btn-active', ns._decalEnabled);
            btn.setAttribute('aria-pressed', String(ns._decalEnabled));
            btn.title = ns._decalEnabled
                ? ns.t('hidePatterns', 'Hide the fill patterns')
                : ns.t('showPatterns', 'Tell the colours apart with fill patterns');
        });
    };

    /** Flatten the currently rendered ECharts series into an accessible table. */
    ns.chartCsvRows = function (chart) {
        if (!chart) return [];
        // A renderer that is not an ECharts instance (the d3-force canvas graphs)
        // has no `option` to walk, and its natural tabular form is not
        // series/category/value anyway — a network's is an edge list. Let it supply
        // its own rows.
        if (typeof chart.csvRows === 'function') return chart.csvRows();
        if (!chart.getOption) return [];
        var option = chart.getOption() || {};
        var xCategories = option.xAxis && option.xAxis[0] && option.xAxis[0].data || [];
        var yCategories = option.yAxis && option.yAxis[0] && option.yAxis[0].data || [];
        var categories = xCategories.length ? xCategories : yCategories;
        // A chart with one unnamed series has no series to tell apart; ECharts
        // gives it a placeholder name with a null character in it.
        var named = function (series) { return !!series.name && String(series.name).indexOf('\u0000') === -1; };
        var list = option.series || [];
        var withSeries = list.length > 1 || list.some(named);
        var rows = [(withSeries ? [ns.t('series', 'Series')] : []).concat([
            ns.t('category', 'Category'),
            ns.t('value', 'Value')
        ])];
        list.forEach(function (series) {
            (series.data || []).forEach(function (point, index) {
                var raw = point && typeof point === 'object' && !Array.isArray(point)
                    ? point.value : point;
                var name = point && typeof point === 'object' && !Array.isArray(point) && point.name != null
                    ? point.name : (categories[index] != null ? categories[index] : index + 1);
                var value = Array.isArray(raw) ? raw.join(' | ') : raw;
                if (value == null || typeof value === 'object') value = JSON.stringify(value == null ? '' : value);
                // The category as text: a year is not a count to group into "2,019".
                rows.push((withSeries ? [named(series) ? series.name : ''] : []).concat([String(name), value]));
            });
        });
        return rows;
    };

    /** Rows for a ranked or proportional chart: one named entry a row, with its value. */
    ns.entryCsvRows = function (entries, nameLabel) {
        return [[nameLabel || ns.t('category', 'Category'), ns.t('value', 'Value')]]
            .concat(entries.map(function (e) { return [String(e.name == null ? '' : e.name), e.value]; }));
    };

    /** Rows for a stack over time: a row per year, a column per series. */
    ns.yearSeriesCsvRows = function (data) {
        return [[ns.t('year', 'Year')].concat(data.series.map(function (s) { return s.name; }))]
            .concat(data.years.map(function (year, i) {
                return [String(year)].concat(data.series.map(function (s) { return s.data[i] || 0; }));
            }));
    };

    /**
     * Rows for a network or a flow: one connection a row. Links name their
     * ends, as in every node-link payload of the module.
     */
    ns.linkCsvRows = function (links) {
        return [[ns.t('source', 'Source'), ns.t('target', 'Target'), ns.t('value', 'Value')]]
            .concat((links || []).map(function (l) { return [l.source, l.target, l.value == null ? 1 : l.value]; }));
    };

    /**
     * The whole items a hierarchy node stands for: its own `items` when the
     * snapshot counts them apart from the size it is drawn at (`value`, which
     * can then be a fraction), else that size.
     */
    ns.nodeItems = function (node, drawn) {
        var items = node && node.items != null && isFinite(Number(node.items)) ? node.items : drawn;
        return Math.round(Number(items) || 0);
    };

    /**
     * Rows for a hierarchy chart (treemap, sunburst): every node, parents
     * first, under one column per level, with its items (ns.nodeItems). A parent without a
     * value of its own counts its children's, as the chart draws it. The
     * generic series walk above would list the top level only.
     *
     * @param {Array<{name: string, value?: number, children?: Array}>} nodes
     * @returns {Array<Array>} header row first
     */
    ns.hierarchyCsvRows = function (nodes) {
        var body = [];
        var depth = 0;
        function walk(list, path) {
            var sum = 0;
            (list || []).forEach(function (node) {
                if (!node) return;
                var here = path.concat([node.name == null ? '' : String(node.name)]);
                var row = [here, null];
                body.push(row);
                var below = walk(node.children, here);
                var own = Number(Array.isArray(node.value) ? node.value[0] : node.value);
                var drawn = isFinite(own) && node.value != null ? own : below;
                row[1] = ns.nodeItems(node, drawn);
                depth = Math.max(depth, here.length);
                sum += drawn;
            });
            return sum;
        }
        walk(nodes, []);
        var header = [];
        for (var level = 1; level <= depth; level++) {
            header.push(ns.fill(ns.t('hierarchyLevel', 'Level {n}'), { n: level }));
        }
        header.push(ns.t('value', 'Value'));
        return [header].concat(body.map(function (row) {
            var cells = row[0].slice();
            while (cells.length < depth) cells.push('');
            return cells.concat([row[1]]);
        }));
    };

    /** Download the chart's tabular fallback as UTF-8 CSV. */
    ns.downloadChartCsv = function (chart, title) {
        var rows = ns.chartCsvRows(chart);
        if (rows.length < 2) return;
        var csvCell = function (value) {
            var text = String(value == null ? '' : value);
            // A spreadsheet runs a cell that opens with one of these as a
            // formula, and a title is anyone's text: the apostrophe makes it
            // text again. Numbers, negative ones too, stay numbers.
            if (/^[=+\-@\t\r]/.test(text) && !(text.trim() !== '' && isFinite(Number(text)))) text = "'" + text;
            return '"' + text.replace(/"/g, '""') + '"';
        };
        var csv = '\ufeff' + rows.map(function (row) { return row.map(csvCell).join(','); }).join('\r\n');
        var url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
        var link = document.createElement('a');
        link.href = url;
        link.download = (title || 'chart').trim().replace(/[\\/:*?"<>|]+/g, '-') + '.csv';
        link.click();
        setTimeout(function () { URL.revokeObjectURL(url); }, 0);
    };

    /* ------------------------------------------------------------------ */
    /*  Data table — the non-canvas alternative                           */
    /* ------------------------------------------------------------------ */

    // A canvas chart is an image to a screen reader and opaque to Ctrl+F; an
    // aria-label summarises it but cannot carry its numbers. Every chart with
    // tabular data therefore gets a collapsed "Data table" disclosure under it,
    // built from the very rows the CSV download writes (ns.chartCsvRows), so the
    // table, the file and the picture can never disagree. Built on open, from
    // the live instance, so it follows a filter or a light/dark rebuild.
    var DATA_TABLE_ROWS = 500;

    /** A scrollable, focusable table of `rows` (header row first). */
    ns.buildDataTable = function (rows, caption) {
        var wrap = ns.el('div', 'rv-data-table-scroll');
        // A scrollable region must be reachable by keyboard and named.
        wrap.tabIndex = 0;
        wrap.setAttribute('role', 'region');
        wrap.setAttribute('aria-label', caption || ns.t('dataTable', 'Data table'));
        var table = ns.el('table', 'rv-data-table-grid');
        if (caption) table.appendChild(ns.el('caption', 'rv-sr-only', caption));
        var head = ns.el('thead');
        var headRow = ns.el('tr');
        (rows[0] || []).forEach(function (cell) {
            var th = ns.el('th', null, String(cell == null ? '' : cell));
            th.scope = 'col';
            headRow.appendChild(th);
        });
        head.appendChild(headRow);
        table.appendChild(head);
        var body = ns.el('tbody');
        rows.slice(1, DATA_TABLE_ROWS + 1).forEach(function (row) {
            var tr = ns.el('tr');
            row.forEach(function (cell) {
                var td = ns.el('td', typeof cell === 'number' ? 'rv-num' : null,
                    typeof cell === 'number' ? ns.formatNumber(cell) : String(cell == null ? '' : cell));
                tr.appendChild(td);
            });
            body.appendChild(tr);
        });
        table.appendChild(body);
        wrap.appendChild(table);
        if (rows.length - 1 > DATA_TABLE_ROWS) {
            var note = ns.el('p', 'rv-data-table-note', ns.fill(
                ns.t('dataTableTruncated', 'Showing the first {count} rows. Download data (CSV) for all of them.'),
                { count: ns.formatNumber(DATA_TABLE_ROWS) }));
            return ns.setChildren(ns.el('div'), [wrap, note]);
        }
        return wrap;
    };

    /**
     * Mount the collapsed "Data table" disclosure at the foot of `panel`.
     * `rowsFn` returns the current rows (header first); with fewer than two
     * there is nothing to tabulate and nothing is mounted. `caption` is the
     * table's name, or a function returning it when it can change.
     */
    ns.attachDataTable = function (panel, rowsFn, caption) {
        if (!panel || panel.querySelector('.rv-data-table')) return;
        if ((rowsFn() || []).length < 2) return;
        var details = ns.el('details', 'rv-data-table');
        var summary = ns.el('summary', 'rv-data-table-toggle', ns.t('dataTable', 'Data table'));
        details.appendChild(summary);
        details.addEventListener('toggle', function () {
            if (!details.open) return;
            ns.setChildren(details, [summary, ns.buildDataTable(rowsFn() || [], typeof caption === 'function' ? caption() : caption)]);
        });
        panel.appendChild(details);
    };

    /**
     * What a panel shows right now, for the saved file and the data table: its
     * heading and, on a tabbed panel, the tab that is open. Read when needed,
     * never kept: a tab or a renamed heading would leave the old name behind.
     */
    ns.panelName = function (panel) {
        var title = panel.querySelector('h3');
        var name = title ? (title.textContent || '').trim() : '';
        var tab = panel.querySelector('.rv-chart-tab[aria-pressed="true"]');
        var label = tab && tab.getAttribute('data-label');
        return label && label !== name ? (name ? name + ' – ' : '') + label : name;
    };

    /**
     * The `.rv-chart-heading` row a toolbar mounts into. Dashboards render it;
     * other surfaces (Compare, What's New, Network Explorer, the semantic map)
     * have a bare <h3>, which gets wrapped, or no heading, which gets a row.
     */
    function chartHeading(panel) {
        var heading = panel.querySelector('.rv-chart-heading');
        if (heading) return heading;
        heading = document.createElement('div');
        heading.className = 'rv-chart-heading';
        var title = panel.querySelector('h3');
        if (title && title.parentNode) {
            title.parentNode.insertBefore(heading, title);
            heading.appendChild(title);
        } else {
            panel.insertBefore(heading, panel.firstChild);
        }
        return heading;
    }

    // The toolbar's slots, in the order they read: zoom, for a chart that pans
    // and zooms, what the chart can export, then the embed code, then
    // fullscreen — always last, as on the graphs.
    var SLOTS = ['zoom', 'export', 'embed', 'fullscreen'];

    /**
     * The panel's ONE `.rv-chart-toolbar`, created on first use. Its controls
     * arrive in no fixed order — a dashboard gives every panel its embed button
     * at once, but a chart built as it nears the viewport gets its export
     * buttons later — so each goes in at its slot instead of being appended,
     * and a panel can never grow a second toolbar that pushes the first one
     * away from the title.
     *
     * @param {HTMLElement} panel
     * @param {string} slot      one of SLOTS
     * @param {Node|Node[]} controls
     * @returns {HTMLElement} the toolbar
     */
    ns.addToChartToolbar = function (panel, slot, controls) {
        var heading = chartHeading(panel);
        var bar = heading.querySelector('.rv-chart-toolbar');
        if (!bar) {
            var title = panel.querySelector('h3');
            var panelTitle = title ? (title.textContent || '').trim() : '';
            var toolbarLabel = ns.t('chartActions', 'Chart actions');
            bar = document.createElement('div');
            bar.className = 'rv-chart-toolbar';
            bar.setAttribute('role', 'toolbar');
            bar.setAttribute('aria-label', panelTitle ? toolbarLabel + ns.COLON + panelTitle : toolbarLabel);
            heading.appendChild(bar);
        }
        var rank = SLOTS.indexOf(slot);
        var before = null;
        for (var i = 0; i < bar.children.length && !before; i++) {
            if (SLOTS.indexOf(bar.children[i].getAttribute('data-slot')) > rank) before = bar.children[i];
        }
        [].concat(controls).forEach(function (control) {
            control.setAttribute('data-slot', slot);
            bar.insertBefore(control, before);
        });
        return bar;
    };

    /**
     * Fullscreen for one chart panel, last in its toolbar. The panel is the
     * surface because everything that drives the chart lives in it: the
     * description, a word cloud's slider and languages, a map's legend, the
     * data table. Never inside an embed, whose frame is already the chart.
     */
    ns.attachPanelFullscreen = function (panel) {
        if (!panel || (document.body && document.body.classList.contains('dre-embed-body'))) return;
        var heading = panel.querySelector('.rv-chart-heading');
        if (heading && heading.querySelector('.rv-fullscreen-btn')) return;
        ns.addToChartToolbar(panel, 'fullscreen', ns.fullscreenButton(panel, { className: 'rv-toolbar-btn' }));
    };

    /** One shared glyph (core/icons.js) as markup for the toolbar string below. */
    function icon(body) { return ns.iconSvg(body).outerHTML; }

    /**
     * The chart panel's toolbar: save as image, download the data, the fill
     * patterns — for a chart that can export — and fullscreen, which every
     * chart gets (maps included) unless `opts.fullscreen` is false: a block
     * whose controls sit outside its panels expands as a whole instead
     * (core/embed.js ns.setupBlockEmbedButtons).
     */
    ns.attachToolbar = function (panel, chart, opts) {
        if (!panel || !chart) return;
        if ((chart._zoomable && typeof chart.dispatchAction === 'function')
            || (typeof chart.zoomBy === 'function' && typeof chart.resetView === 'function')) {
            attachZoom(panel, chart);
        }
        if (typeof chart.getDataURL === 'function') attachExports(panel, chart);
        if (!opts || opts.fullscreen !== false) ns.attachPanelFullscreen(panel);
    };

    /**
     * Zoom in, zoom out and reset for a chart that can zoom. Ctrl + scroll and
     * dragging still work; the buttons make zooming discoverable and work
     * without a wheel.
     *
     * Two kinds qualify: an ECharts chart whose `dataZoom` pans and zooms it
     * (the semantic scatters, `_zoomable`), where each step halves or doubles
     * the visible window around its centre, and one with its own `zoomBy(factor)`
     * and `resetView()` (the d3-force networks, the ECharts ones by ns.zoomableGraph).
     */
    function attachZoom(panel, chart) {
        if (panel.querySelector('.rv-chart-toolbar [data-action="zoom-in"]')) return;
        var live = liveChart(chart);
        var actions = typeof chart.zoomBy === 'function' ? {
            zoomIn: function () { live().zoomBy(1.5); },
            zoomOut: function () { live().zoomBy(1 / 1.5); },
            reset: function () { live().resetView(); }
        } : dataZoomActions(live);
        var buttons = [
            ['zoom-in', ns.ICONS.zoomIn, ns.t('zoomIn', 'Zoom in'), actions.zoomIn],
            ['zoom-out', ns.ICONS.zoomOut, ns.t('zoomOut', 'Zoom out'), actions.zoomOut],
            ['zoom-reset', ns.ICONS.reset, ns.t('zoomReset', 'Show everything again'), actions.reset]
        ].map(function (config) {
            var btn = ns.iconButton(config[1], config[2]);
            btn.className = 'rv-toolbar-btn';
            btn.setAttribute('data-action', config[0]);
            btn.addEventListener('click', config[3]);
            return btn;
        });
        ns.addToChartToolbar(panel, 'zoom', buttons);
    }

    /**
     * A light/dark switch or a tab replaces the ECharts instance in the same
     * container, so a toolbar acts on whichever one is live when it is used.
     */
    function liveChart(chart) {
        var dom = typeof chart.getDom === 'function' ? chart.getDom() : null;
        return function () {
            var current = dom && window.echarts && echarts.getInstanceByDom(dom);
            return current && !current.isDisposed() ? current : chart;
        };
    }

    function dataZoomActions(live) {
        function step(factor) {
            var target = live();
            (target.getOption().dataZoom || []).forEach(function (zoom, index) {
                var start = zoom.start == null ? 0 : zoom.start;
                var end = zoom.end == null ? 100 : zoom.end;
                var half = Math.min(50, Math.max(0.5, (end - start) / 2 * factor));
                var mid = Math.min(100 - half, Math.max(half, (start + end) / 2));
                target.dispatchAction({ type: 'dataZoom', dataZoomIndex: index, start: mid - half, end: mid + half });
            });
        }
        return {
            zoomIn: function () { step(0.5); },
            zoomOut: function () { step(2); },
            reset: function () {
                var target = live();
                (target.getOption().dataZoom || []).forEach(function (zoom, index) {
                    target.dispatchAction({ type: 'dataZoom', dataZoomIndex: index, start: 0, end: 100 });
                });
            }
        };
    }

    function attachExports(panel, chart) {
        if (panel.querySelector('.rv-chart-toolbar [data-action="save"]')) return;
        var live = liveChart(chart);
        var showDecal = !chart._noDecal;
        var decalTitle = ns._decalEnabled
            ? ns.t('hidePatterns', 'Hide the fill patterns')
            : ns.t('showPatterns', 'Tell the colours apart with fill patterns');
        var saveTitle = ns.t('saveImage', 'Save this chart as an image');
        var csvTitle = ns.t('downloadCsv', 'Download data (CSV)');
        var hasCsv = ns.chartCsvRows(chart).length > 1;
        var name = function () { return ns.panelName(panel); };
        var buttons = document.createElement('div');
        // eslint-disable-next-line no-unsanitized/property -- icon constants + escaped titles
        buttons.innerHTML = (showDecal
            ? '<button type="button" class="rv-toolbar-btn' + (ns._decalEnabled ? ' rv-toolbar-btn-active' : '') + '" data-action="decal" title="' + ns.escapeHtml(decalTitle) + '" aria-label="' + ns.escapeHtml(ns.t('showPatterns', 'Tell the colours apart with fill patterns')) + '" aria-pressed="' + String(ns._decalEnabled) + '">'
            + icon(ns.ICONS.patterns)
            + '</button>'
            : '')
            + '<button type="button" class="rv-toolbar-btn" data-action="save" title="' + ns.escapeHtml(saveTitle) + '" aria-label="' + ns.escapeHtml(saveTitle) + '">'
            + icon(ns.ICONS.save)
            + '</button>'
            + (hasCsv
                ? '<button type="button" class="rv-toolbar-btn" data-action="csv" title="' + ns.escapeHtml(csvTitle) + '" aria-label="' + ns.escapeHtml(csvTitle) + '">'
                + icon(ns.ICONS.csv) + '</button>'
                : '');
        var exports = Array.prototype.slice.call(buttons.children);
        ns.addToChartToolbar(panel, 'export', exports);
        if (hasCsv && !chart._noDataTable) {
            ns.attachDataTable(panel, function () { return ns.chartCsvRows(live()); }, name);
        }
        exports.forEach(function (btn) { btn.addEventListener('click', onExport); });
        function onExport(e) {
            var btn = e.currentTarget;
            if (btn.dataset.action === 'save') {
                var url = live().getDataURL({ pixelRatio: 2, backgroundColor: ns.exportBg() });
                var a = document.createElement('a');
                a.href = url;
                a.download = (name() || 'chart').replace(/[\\/:*?"<>|]+/g, '-') + '.png';
                a.click();
            } else if (btn.dataset.action === 'csv') {
                ns.downloadChartCsv(live(), name() || 'chart');
            } else if (btn.dataset.action === 'decal') {
                ns.toggleDecals();
            }
        }
    }
})();
