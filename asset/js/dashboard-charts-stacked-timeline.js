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
