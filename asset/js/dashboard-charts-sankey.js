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
