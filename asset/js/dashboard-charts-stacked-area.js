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
