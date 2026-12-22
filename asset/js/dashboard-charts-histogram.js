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
