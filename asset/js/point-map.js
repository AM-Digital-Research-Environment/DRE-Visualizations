/**
 * What the "similar things sit close together" maps share: Records by
 * similarity (semantic-map.js), a collection's By content view
 * (item-set-content-map.js) and the dashboards' small one
 * (dashboard-charts-semantic.js). All are ECharts scatters without meaningful
 * axes, which a reader zooms and pans.
 *
 *   - the opening window: the few points that lie far from all the others would
 *     squeeze the rest into a corner, so a map opens on the bulk of its points;
 *   - panning that lets a phone scroll the page.
 *
 * Not in dashboard-core.js, which every page loads: it is part of the chart
 * bundle, and the two maps that stand without that bundle load it by name with
 * their own controls, point-map-controls.js (config/asset-plans.json).
 */
(function () {
    'use strict';

    var ns = window.RV;
    if (!ns) return;

    /** The value `share` of the way through a sorted list, interpolated. */
    function quantile(sorted, share) {
        var at = (sorted.length - 1) * share;
        var low = Math.floor(at);
        var high = Math.min(low + 1, sorted.length - 1);
        return sorted[low] + (sorted[high] - sorted[low]) * (at - low);
    }

    /**
     * The range to open one axis on: the middle 90% of the values and a margin,
     * or null (show everything) when leaving the rest out would hardly help. Of
     * the 5,086 points of the live map half lie in 1.4% of its area, and the
     * middle 98% still spans over nine tenths of it: cut to 90% on both axes
     * the view is a quarter of the area and holds five points in six.
     *
     * @param {number[]} values
     * @returns {number[]|null} [from, to]
     */
    function openingRange(values) {
        var sorted = values.filter(isFinite).sort(function (a, b) { return a - b; });
        if (sorted.length < 2) return null;
        var min = sorted[0];
        var max = sorted[sorted.length - 1];
        var low = quantile(sorted, 0.05);
        var high = quantile(sorted, 0.95);
        var margin = (high - low) * 0.06;
        var from = Math.max(min, low - margin);
        var to = Math.min(max, high + margin);
        return to > from && to - from < (max - min) * 0.8 ? [from, to] : null;
    }

    function coarsePointer() {
        return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    }

    function isFullscreen(node) {
        return !!(node && node.closest && node.closest('.rv-fullscreen'));
    }

    /**
     * One finger scrolls the page past the map and two zoom it. In fullscreen
     * there is no page to scroll, so one finger moves the map there. A mouse
     * always drags it.
     */
    function dragMoves(chartEl) {
        return !coarsePointer() || isFullscreen(chartEl);
    }

    /** The window a live chart is showing, as `dataZoom` start/end pairs. */
    function currentZoom(chart) {
        var option = null;
        try { option = chart && chart.getOption(); } catch (e) { /* nothing drawn yet */ }
        return (option && option.dataZoom) || [];
    }

    /**
     * The `dataZoom` pair for a map of `points` ({x, y}). A chart already drawn
     * keeps the window its reader moved to, whatever redraws it (a colour
     * switch, a selection, the theme).
     */
    function dataZoom(points, chart) {
        var chartEl = chart && chart.getDom ? chart.getDom() : null;
        var drawn = currentZoom(chart);
        return ['x', 'y'].map(function (axis, index) {
            var zoom = {
                type: 'inside',
                filterMode: 'none',
                zoomOnMouseWheel: 'ctrl',
                moveOnMouseMove: dragMoves(chartEl),
                // ECharts cancels a touch move even when it does not pan by it,
                // which would hold the page still under the finger.
                preventDefaultMouseMove: dragMoves(chartEl)
            };
            zoom[axis + 'AxisIndex'] = 0;
            if (drawn[index] && drawn[index].start != null) {
                zoom.start = drawn[index].start;
                zoom.end = drawn[index].end;
                return zoom;
            }
            var range = openingRange(points.map(function (point) { return point[axis]; }));
            if (range) {
                zoom.startValue = range[0];
                zoom.endValue = range[1];
            }
            return zoom;
        });
    }

    /** Follow the surface into and out of fullscreen, where a finger may drag. */
    function followFullscreen(chart) {
        if (!coarsePointer()) return;
        var chartEl = chart.getDom();
        // The event does not bubble, but it can be caught on its way down.
        document.addEventListener('rv-fullscreenchange', function onChange(ev) {
            if (chart.isDisposed()) {
                document.removeEventListener('rv-fullscreenchange', onChange, true);
                return;
            }
            if (!ev.target.contains || !ev.target.contains(chartEl)) return;
            var moves = { moveOnMouseMove: dragMoves(chartEl), preventDefaultMouseMove: dragMoves(chartEl) };
            chart.setOption({ dataZoom: [moves, moves] });
        }, true);
    }

    // Added to, not replaced: a page with both a map and a dashboard runs this
    // file twice, the second time after point-map-controls.js.
    ns.pointMap = Object.assign(ns.pointMap || {}, {
        openingRange: openingRange,
        coarsePointer: coarsePointer,
        currentZoom: currentZoom,
        dataZoom: dataZoom,
        followFullscreen: followFullscreen
    });
})();
