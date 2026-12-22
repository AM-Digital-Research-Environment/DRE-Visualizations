/**
 * Heatmap chart builder: cross-tabulation matrix (e.g. type × language).
 *
 * Registers into window.RV.charts for the dashboard orchestrator.
 */
(function () {
    'use strict';

    var ns = window.RV;
    var THEME = ns.THEME;
    var initChart = ns.initChart, truncateLabel = ns.truncateLabel;

    ns.charts = ns.charts || {};

    ns.charts.buildHeatmap = function (el, data) {
        if (!data || !data.rows || !data.cols || !data.values) return;
        var chart = initChart(el);
        chart._noDecal = true;
        var maxVal = 0;
        data.values.forEach(function (v) { if (v[2] > maxVal) maxVal = v[2]; });

        chart.setOption({
            tooltip: {
                confine: true,
                formatter: function (p) {
                    return echarts.format.encodeHTML(data.rows[p.value[1]]) + ' \u00d7 '
                        + echarts.format.encodeHTML(data.cols[p.value[0]]) + ns.COLON + p.value[2];
                }
            },
            aria: { enabled: true },
            // Extra right margin keeps the calculable visualMap (the draggable
            // slider) clear of the cells; extra bottom margin gives the angled
            // x-axis labels room so none are clipped.
            grid: { left: 130, right: 92, top: 12, bottom: 104 },
            xAxis: {
                type: 'category', data: data.cols,
                // interval: 0 forces every column label to render (ECharts otherwise
                // drops some when they crowd); a longer truncation keeps them legible.
                axisLabel: {
                    interval: 0, rotate: 35, fontSize: THEME.fontSize,
                    formatter: function (v) { return truncateLabel(v, 22); }
                }
            },
            yAxis: {
                type: 'category', data: data.rows,
                axisLabel: { interval: 0, fontSize: THEME.fontSize, formatter: function (v) { return truncateLabel(v, 22); } }
            },
            visualMap: {
                min: 0, max: maxVal || 1, calculable: true, orient: 'vertical', right: 12, top: 'center',
                inRange: { color: ns.accentRamp() }
            },
            series: [{
                type: 'heatmap', data: data.values,
                label: { show: true, fontSize: THEME.fontSizeMin },
                emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.3)' } }
            }],
            // On narrow (mobile) widths the matrix gets too dense: the per-cell
            // value labels overlap into an unreadable smear and the wide left/right
            // margins starve the cells. So below 560/380px we hide the colour-scale,
            // reclaim the margins, steepen the axis labels and cut them shorter, at the
            // smallest type token (THEME.fontSizeMin, never below it), and drop the cell
            // numbers (the colour ramp + tap tooltip still carry the value). ECharts
            // re-evaluates the matching query automatically on every resize.
            media: [
                {
                    query: { maxWidth: 560 },
                    option: {
                        grid: { left: 94, right: 14, top: 8, bottom: 96 },
                        xAxis: { axisLabel: { rotate: 55, fontSize: THEME.fontSizeMin, formatter: function (v) { return truncateLabel(v, 14); } } },
                        yAxis: { axisLabel: { fontSize: THEME.fontSizeMin, formatter: function (v) { return truncateLabel(v, 14); } } },
                        visualMap: { show: false },
                        series: [{ label: { show: false } }]
                    }
                },
                {
                    query: { maxWidth: 380 },
                    option: {
                        grid: { left: 78, right: 8, top: 6, bottom: 88 },
                        xAxis: { axisLabel: { rotate: 90, fontSize: THEME.fontSizeMin, formatter: function (v) { return truncateLabel(v, 10); } } },
                        yAxis: { axisLabel: { fontSize: THEME.fontSizeMin, formatter: function (v) { return truncateLabel(v, 10); } } },
                        visualMap: { show: false },
                        series: [{ label: { show: false } }]
                    }
                }
            ]
        });
        // Each cell is [column index, row index, count]: the generic series walk
        // in ns.chartCsvRows would label it by its position in the data and write
        // the triple as its value. Resolve both labels as the tooltip does, so
        // the CSV and the data table read like the picture.
        chart.csvRows = function () {
            var cells = data.values.filter(function (v) {
                return data.rows[v[1]] != null && data.cols[v[0]] != null;
            }).sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; });
            return [[ns.t('row', 'Row'), ns.t('column', 'Column'), ns.t('value', 'Value')]]
                .concat(cells.map(function (v) { return [data.rows[v[1]], data.cols[v[0]], v[2]]; }));
        };
        // Re-apply the theme-aware ramp when the light/dark theme toggles.
        chart._rvRebuild = function () {
            chart.setOption({ visualMap: { inRange: { color: ns.accentRamp() } } });
        };
        return chart;
    };
})();
