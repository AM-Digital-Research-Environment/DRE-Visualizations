/**
 * Item location map — where a resource comes from and where it is held now.
 *
 * A small MapLibre panel appended under the knowledge graph when the item has
 * coordinates. Split out from the graph because it shares nothing with it: a
 * different renderer, a different library, and it loads MapLibre on its own so an
 * item WITHOUT coordinates never pays for the ~1 MiB map engine.
 *
 * Depends on: dashboard-core.js (ns.getBasemapStyle, ns.trackMap, ns.escapeHtml,
 * ns.ensureLibs) and MapLibre GL, which mount() loads on demand.
 */
(function () {
    'use strict';

    var ns = window.RV;
    if (!ns) { console.warn('DreVisualizations: dashboard-core.js must load before item-location-map.js'); return; }

    /**
     * Render the map into an existing element.
     * @param {HTMLElement} mapEl  container for the map
     * @param {Object} itemMap     {origins: [{name,lat,lon,itemId}], current: [...]}
     * @param {string} siteBase    base URL for the item links in the popups
     * @param {Function} [restyle] repaint what sits outside the map (its legend)
     *                             in the current theme; run on every (re)build
     */
    function render(mapEl, itemMap, siteBase, restyle) {
        if (typeof maplibregl === 'undefined') return;
        var origins = itemMap.origins || [];
        var current = itemMap.current || [];
        if (!origins.length && !current.length) return;

        var all = origins.concat(current);

        function create() {
            if (restyle) restyle();
            var map = ns.createMap({
                container: mapEl,
                style: ns.getBasemapStyle(),
                center: [all[0].lon, all[0].lat],
                zoom: 3,
                attributionControl: ns.getMapAttributionOptions(),
                scrollZoom: false,
            });
            if (!map) return;
            map.addControl(ns.navControl(), 'top-right');

            /** One marker + popup. Location names are curator data — always escaped. */
            function addMarkers(locs, color, roleLabel) {
                locs.forEach(function (loc) {
                    var popupHtml = '<strong>' + ns.escapeHtml(loc.name || '') + '</strong><br/>'
                        + '<span class="rv-popup-role" style="color:' + ns.escapeHtml(color) + '">' + ns.escapeHtml(roleLabel) + '</span>';
                    if (siteBase) popupHtml += '<br/><a class="rv-popup-meta" href="' + ns.escapeHtml(ns.itemUrl(siteBase, loc.itemId)) + '">'
                        + ns.escapeHtml(ns.t('viewLocation', 'View location')) + '</a>';
                    new maplibregl.Marker({ color: color })
                        .setLngLat([loc.lon, loc.lat])
                        .addTo(map)
                        .setPopup(ns.mapPopup({ offset: 12 }).setHTML(popupHtml));
                });
            }

            map.on('load', function () {
                addMarkers(origins, ns.THEME.accent, ns.t('comesFromHere', 'Comes from here'));
                // COLORS[2], like the dashboard map and Spatial Exploration: one hue per role.
                addMarkers(current, ns.COLORS[2], ns.t('heldHereToday', 'Held here today'));

                // Fit bounds to all markers.
                if (all.length > 1) {
                    ns.fitToPoints(map, all, { padding: 50, maxZoom: 8 });
                }
            });

            // Re-create with the new basemap + marker colours when the theme toggles.
            ns.trackMap(map, create);
            return map;
        }

        create();
    }

    /**
     * Append the "Locations" panel to `host` and mount the map into it, loading
     * MapLibre first. No-op when the item has no coordinates.
     */
    function mount(host, itemMap, siteBase) {
        var origins = (itemMap && itemMap.origins) || [];
        var current = (itemMap && itemMap.current) || [];
        if (!origins.length && !current.length) return;

        var wrapper = ns.el('div', 'rv-item-map-panel');
        wrapper.appendChild(ns.el('h3', null, ns.t('locations', 'Locations')));

        var legend = ns.el('div', 'rv-item-map-legend');
        // Each key keeps how to read its colour, so the map's rebuild on a
        // light/dark switch repaints the dots with the markers.
        var keys = [];
        function addKey(colorOf, label) {
            var dot = ns.el('span', 'rv-legend-dot');
            keys.push({ dot: dot, colorOf: colorOf });
            legend.appendChild(dot);
            legend.appendChild(ns.el('span', null, ' ' + label + ' '));
        }
        function paintKeys() {
            keys.forEach(function (key) { key.dot.style.background = key.colorOf(); });
        }
        if (origins.length) addKey(function () { return ns.THEME.accent; }, ns.t('comesFromHere', 'Comes from here'));
        if (current.length) addKey(function () { return ns.COLORS[2]; }, ns.t('heldHereToday', 'Held here today'));
        paintKeys();
        wrapper.appendChild(legend);

        var mapEl = ns.el('div', 'rv-item-map-container');
        wrapper.appendChild(mapEl);
        host.appendChild(wrapper);
        // The same panel fullscreen as a dashboard map: the panel, legend
        // included, fills the screen, and the wheel zooms while it does.
        ns.attachPanelFullscreen(wrapper);

        ns.ensureLibs({ maplibre: true })
            .then(function () { render(mapEl, itemMap, siteBase, paintKeys); })
            .catch(function (err) { console.error('DreVisualizations:', err); });
    }

    ns.itemLocationMap = { mount: mount };
})();
