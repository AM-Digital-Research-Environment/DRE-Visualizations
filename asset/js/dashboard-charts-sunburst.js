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
