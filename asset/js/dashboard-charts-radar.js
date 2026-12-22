/**
 * Radar chart builder: a normalised "breadth" profile for an entity.
 *
 * Data: { indicator: [{ name, max }], series: [{ value: [...], name? }] }
 * Supports one series (per-entity dashboards) or several overlaid (the Compare
 * view). Axes are pre-normalised in precompute against the per-type maxima.
 *
 * Each indicator `name` is an axis key (Aggregators::RADAR_AXES), labelled here
 * in the page's language (#41); a name that is not a key, as in a snapshot
 * written before 2.60, is shown as it stands.
 *
 * Registers into window.RV.charts for the dashboard orchestrator.
 */
(function () {
    'use strict';

    var ns = window.RV;
    var THEME = ns.THEME, COLORS = ns.COLORS;
    var initChart = ns.initChart, truncateLabel = ns.truncateLabel;

    ns.charts = ns.charts || {};

    var AXES = {
        items: function () { return ns.t('radarAxis.items', 'Items'); },
        languages: function () { return ns.t('radarAxis.languages', 'Languages'); },
        subjects: function () { return ns.t('radarAxis.subjects', 'Subjects'); },
        contributors: function () { return ns.t('radarAxis.contributors', 'People'); },
        types: function () { return ns.t('radarAxis.types', 'Types'); },
        span: function () { return ns.t('radarAxis.span', 'Year span'); }
    };

    function axisLabel(name) {
        return Object.prototype.hasOwnProperty.call(AXES, name) ? AXES[name]() : String(name == null ? '' : name);
    }
    ns.radarAxisLabel = axisLabel;

    ns.charts.buildRadar = function (el, data, siteBase) {
        if (!data || !data.indicator || !data.indicator.length
            || !data.series || !data.series.length) return;

        var chart = initChart(el);
        chart._noDecal = true; // decal patterns aren't meaningful on a radar

        var multi = data.series.length > 1;

        function seriesName(s, i) {
            return s.name || (multi ? ns.fill(ns.t('radarSeries', 'Series {n}'), { n: i + 1 }) : ns.t('radarProfile', 'Profile'));
        }

        chart.setOption({
            tooltip: { confine: true, trigger: 'item' },
            aria: { enabled: true },
            legend: multi ? {
                bottom: 0,
                data: data.series.map(seriesName),
                textStyle: { color: THEME.text, fontSize: THEME.fontSize }
            } : undefined,
            radar: {
                center: ['50%', multi ? '52%' : '54%'],
                radius: '66%',
                indicator: data.indicator.map(function (ind) {
                    return { name: truncateLabel(axisLabel(ind.name), 16), max: ind.max || 1 };
                }),
                axisName: { color: THEME.textMuted, fontSize: THEME.fontSize },
                splitLine: { lineStyle: { color: THEME.gridLight } },
                splitArea: { areaStyle: { color: ['transparent'] } },
                axisLine: { lineStyle: { color: THEME.grid } }
            },
            series: [{
                type: 'radar',
                emphasis: { focus: 'series' },
                data: data.series.map(function (s, i) {
                    var color = COLORS[i % COLORS.length];
                    return {
                        value: s.value,
                        name: seriesName(s, i),
                        symbolSize: 4,
                        lineStyle: { color: color, width: 2 },
                        itemStyle: { color: color },
                        areaStyle: { color: color, opacity: multi ? 0.12 : 0.2 }
                    };
                })
            }]
        });

        // An axis a row, an entity a column.
        chart.csvRows = function () {
            return [[ns.t('category', 'Category')].concat(multi ? data.series.map(seriesName) : [ns.t('value', 'Value')])]
                .concat(data.indicator.map(function (ind, i) {
                    return [axisLabel(ind.name)].concat(data.series.map(function (s) { return s.value[i]; }));
                }));
        };
        return chart;
    };
})();
