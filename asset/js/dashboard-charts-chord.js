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
