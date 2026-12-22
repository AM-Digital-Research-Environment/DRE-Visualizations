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
