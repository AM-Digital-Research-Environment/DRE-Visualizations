/**
 * What the "similar things sit close together" maps share: Records by
 * similarity (semantic-map.js), a collection's By content view
 * (item-set-content-map.js) and the dashboards' small one
 * (dashboard-charts-semantic.js, without the search). All are ECharts scatters
 * without meaningful axes, which a reader zooms, pans and searches by title.
 *
 *   - the opening window: the few points that lie far from all the others would
 *     squeeze the rest into a corner, so a map opens on the bulk of its points;
 *   - panning that lets a phone scroll the page;
 *   - the title search.
 *
 * Part of dashboard-core.js.
 */
(function () {
    'use strict';

    var ns = window.RV;
    if (!ns) return;

    var el = ns.el;
    var MAX_RESULTS = 8;

    /* ------------------------------------------------------------------ */
    /*  Window                                                             */
    /* ------------------------------------------------------------------ */

    /** The value `share` of the way through a sorted list, interpolated. */
    function quantile(sorted, share) {
        var at = (sorted.length - 1) * share;
        var low = Math.floor(at);
        var high = Math.min(low + 1, sorted.length - 1);
        return sorted[low] + (sorted[high] - sorted[low]) * (at - low);
    }

    /**
     * The range to open one axis on: the middle 98% of the values and a margin,
     * or null (show everything) when leaving the rest out would hardly help.
     *
     * @param {number[]} values
     * @returns {number[]|null} [from, to]
     */
    function openingRange(values) {
        var sorted = values.filter(isFinite).sort(function (a, b) { return a - b; });
        if (sorted.length < 2) return null;
        var min = sorted[0];
        var max = sorted[sorted.length - 1];
        var low = quantile(sorted, 0.01);
        var high = quantile(sorted, 0.99);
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

    /** Does the map open on part of its points? The note under it then says so. */
    function opensZoomed(points) {
        return ['x', 'y'].some(function (axis) {
            return openingRange(points.map(function (point) { return point[axis]; })) !== null;
        });
    }

    /** Show everything when `point` lies outside the current window. */
    function reveal(chart, point) {
        var zooms = currentZoom(chart);
        var outside = ['x', 'y'].some(function (axis, index) {
            var zoom = zooms[index];
            return !!zoom && zoom.startValue != null
                && (point[axis] < zoom.startValue || point[axis] > zoom.endValue);
        });
        if (!outside) return;
        zooms.forEach(function (_zoom, index) {
            chart.dispatchAction({ type: 'dataZoom', dataZoomIndex: index, start: 0, end: 100 });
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

    /** How to zoom and move, for the pointer at hand, and where the rest is. */
    function hint(points) {
        var text = coarsePointer()
            ? ns.t('semanticZoomHintTouch', 'To zoom, use the buttons above the map or two fingers. In fullscreen, drag with one finger to move around.')
            : ns.t('semanticZoomHint', 'To zoom, use the buttons above the map or hold Ctrl and scroll. Drag to move around.');
        return opensZoomed(points)
            ? text + ' ' + ns.t('semanticOpensZoomed', 'A few dots lie far from the others, outside the view the map opens on: “Show everything again” brings them in.')
            : text;
    }

    /* ------------------------------------------------------------------ */
    /*  Title search                                                       */
    /* ------------------------------------------------------------------ */

    /**
     * Find a point by its title. The list closes when focus leaves it, on
     * Escape and on a choice, each of which leaves focus in the box; how many
     * titles match is announced once typing pauses.
     *
     * @param {Object} spec {
     *     label: string,
     *     empty: string,                 // when nothing matches
     *     items: Array,
     *     title: item → string,
     *     meta:  item → string,          // the line under the title
     *     onPick: item → void
     * }
     */
    function search(spec) {
        var wrap = el('div', 'semantic-map-search');
        var label = el('label', 'semantic-map-search__label', spec.label);
        var input = el('input', 'semantic-map-search__input');
        input.type = 'search';
        input.placeholder = ns.t('semanticSearchPlaceholder', 'Search by title…');
        input.autocomplete = 'off';
        label.appendChild(input);
        wrap.appendChild(label);
        var results = el('ul', 'semantic-map-search__results');
        results.hidden = true;
        wrap.appendChild(results);
        var sayTimer = null;

        function close() {
            clearTimeout(sayTimer);
            results.hidden = true;
        }

        function say(message) {
            clearTimeout(sayTimer);
            sayTimer = setTimeout(function () { ns.announce(message); }, 500);
        }

        function result(item) {
            var li = el('li', 'semantic-map-search__result');
            var button = el('button', 'semantic-map-search__pick', spec.title(item));
            button.type = 'button';
            button.addEventListener('click', function () {
                close();
                input.value = '';
                // The button is hidden with its list. On a touch screen the box
                // would bring the keyboard back over the map.
                if (coarsePointer()) input.blur(); else input.focus({ preventScroll: true });
                spec.onPick(item);
            });
            li.appendChild(button);
            var meta = spec.meta(item);
            if (meta) li.appendChild(el('span', 'semantic-map-search__type', meta));
            return li;
        }

        function run() {
            var query = ns.fold(input.value.trim());
            if (query.length < 2) {
                close();
                ns.setChildren(results);
                return;
            }
            var matches = spec.items.filter(function (item) {
                return ns.fold(spec.title(item)).indexOf(query) !== -1;
            });
            var rows = matches.slice(0, MAX_RESULTS).map(result);
            if (!matches.length) {
                rows.push(el('li', 'semantic-map-search__empty', spec.empty));
            } else if (matches.length > MAX_RESULTS) {
                rows.push(el('li', 'semantic-map-search__empty', ns.fill(
                    ns.t('searchCapped', 'Showing {shown} of {total}. Search to narrow the list.'),
                    { shown: ns.formatNumber(MAX_RESULTS), total: ns.formatNumber(matches.length) })));
            }
            ns.setChildren(results, rows);
            results.hidden = false;
            say(matches.length ? ns.plural(matches.length, 'searchFound', 'result found', 'results found', true) : spec.empty);
        }

        input.addEventListener('input', run);
        // Coming back to a box that still holds a search shows its results again.
        input.addEventListener('focus', function () { if (results.hidden && input.value) run(); });
        // Pressing a result must not take focus from the box first: in a browser
        // that does not focus buttons, the list would close under the pointer.
        results.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
        wrap.addEventListener('focusout', function (ev) {
            if (!ev.relatedTarget || !wrap.contains(ev.relatedTarget)) close();
        });
        wrap.addEventListener('keydown', function (ev) {
            if (ev.key !== 'Escape' || results.hidden) return;
            // The list is what this Escape closes, not the fullscreen around it.
            ev.preventDefault();
            ev.stopPropagation();
            input.focus({ preventScroll: true });
            close();
        });
        return wrap;
    }

    ns.pointMap = {
        openingRange: openingRange,
        dataZoom: dataZoom,
        reveal: reveal,
        followFullscreen: followFullscreen,
        hint: hint,
        search: search
    };
})();
