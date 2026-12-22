/**
 * Time-aware chord builder: subject co-occurrence, year by year.
 *
 * Data: { buckets: [{ year, nodes:[{name,value,itemId}], links:[{source,target,value}] }], years: [] }
 * Uses ECharts' native `timeline` component (slider + play/pause) with one
 * circular-graph chord option per year — the same series shape as buildChord.
 *
 * Registers into window.RV.charts for the dashboard orchestrator.
 */
(function () {
    'use strict';

    var ns = window.RV;
    var THEME = ns.THEME;
    var initChart = ns.initChart;

    ns.charts = ns.charts || {};

    ns.charts.buildTimeChord = function (el, data, siteBase) {
        if (!data || !data.buckets || data.buckets.length < 2) return;
        var chart = initChart(el);
        chart._noDecal = true;

        // A subject keeps its colour from year to year: ranked over all of
        // them, not by its place in one (core/categories.js).
        var nodes = data.buckets.reduce(function (all, bucket) { return all.concat(bucket.nodes); }, []);
        var scale = ns.categoryScale('timeChord', nodes);

        // Room below for the year slider.
        var ring = ns.chordRing(el, nodes, 60);

        function chordOption(bucket) {
            return {
                series: [Object.assign({
                    type: 'graph', layout: 'circular', circular: { rotateLabel: true },
                    roam: true,
                    label: Object.assign({ show: true, position: 'right', fontSize: THEME.fontSize - 1 }, ring.label),
                    emphasis: { focus: 'adjacency', lineStyle: { width: 4, opacity: 0.9 } },
                    data: bucket.nodes.map(function (n) {
                        return {
                            name: n.name,
                            symbolSize: ns.chordNodeSize(n),
                            itemStyle: { color: scale.cycled(n.name) },
                            itemId: n.itemId
                        };
                    }),
                    links: bucket.links.map(function (l) {
                        return {
                            source: l.source, target: l.target, value: l.value,
                            lineStyle: { width: Math.max(1, Math.min(6, l.value)), curveness: 0.3, opacity: 0.5 }
                        };
                    })
                }, ring.box)]
            };
        }

        function render() {
            chart.setOption({
                baseOption: {
                    timeline: {
                        axisType: 'category', data: data.years,
                        autoPlay: false, playInterval: 1600,
                        left: 30, right: 30, bottom: 0,
                        label: { color: THEME.textMuted, fontSize: THEME.fontSize },
                        controlStyle: { color: THEME.accent, borderColor: THEME.accent },
                        checkpointStyle: { color: THEME.accent, borderColor: THEME.accent },
                        lineStyle: { color: THEME.grid },
                        itemStyle: { color: THEME.gridLight }
                    },
                    tooltip: {
                        confine: true,
                        formatter: function (p) {
                            if (p.dataType === 'node') return '<strong>' + echarts.format.encodeHTML(p.name) + '</strong>';
                            if (p.dataType === 'edge') {
                                return echarts.format.encodeHTML(p.data.source) + ' ↔ '
                                    + echarts.format.encodeHTML(p.data.target) + ns.COLON + p.data.value;
                            }
                            return '';
                        }
                    },
                    aria: { enabled: true }
                },
                options: data.buckets.map(chordOption)
            });
        }

        render();
        chart._rvRebuild = render; // re-resolve theme colours on light/dark toggle

        ns.zoomableGraph(el, chart);
        // Every year, not only the one on screen.
        chart.csvRows = function () {
            return data.buckets.reduce(function (rows, bucket) {
                return rows.concat(ns.linkCsvRows(bucket.links).slice(1).map(function (row) {
                    return [String(bucket.year)].concat(row);
                }));
            }, [[ns.t('year', 'Year')].concat(ns.linkCsvRows([])[0])]);
        };
        chart.on('click', function (p) {
            if (p.dataType === 'node' && p.data.itemId && siteBase && ns.confirmOpen(chart, p)) {
                window.location.href = ns.itemUrl(siteBase, p.data.itemId);
            }
        });
        return chart;
    };
})();
