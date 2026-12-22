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
