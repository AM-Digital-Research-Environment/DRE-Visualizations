/**
 * The reader's controls on the two maps that stand on their own, Records by
 * similarity (semantic-map.js) and a collection's By content view
 * (item-set-content-map.js): the note on how to zoom, the title search, and
 * bringing a chosen point into view. Extends ns.pointMap (point-map.js, loaded
 * first).
 */
(function () {
    'use strict';

    var ns = window.RV;
    if (!ns || !ns.pointMap) return;

    var el = ns.el;
    var pointMap = ns.pointMap;
    var MAX_RESULTS = 8;

    /** Does the map open on part of its points? The note under it then says so. */
    function opensZoomed(points) {
        return ['x', 'y'].some(function (axis) {
            return pointMap.openingRange(points.map(function (point) { return point[axis]; })) !== null;
        });
    }

    /** Show everything when `point` lies outside the current window. */
    function reveal(chart, point) {
        var zooms = pointMap.currentZoom(chart);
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

    /** How to zoom and move, for the pointer at hand, and where the rest is. */
    function hint(points) {
        var text = pointMap.coarsePointer()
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
                if (pointMap.coarsePointer()) input.blur(); else input.focus({ preventScroll: true });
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

    Object.assign(pointMap, {
        reveal: reveal,
        hint: hint,
        search: search
    });
})();
