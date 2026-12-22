/**
 * Spatial Exploration — the collection-wide places map for the cross-cutting
 * site-page block. Renders the precomputed spatial-exploration.json with MapLibre
 * GL (the same WebGL renderer every DRE map already ships). Every geocoded location
 * the research items reference is drawn as a bubble; origins (dcterms:spatial) and
 * current locations (dcterms:provenance) are kept as two distinct, separately
 * coloured layers — the same colour language as the per-entity dashboard map
 * (origin = brand accent, current = cluster Hellblau) — and the legend doubles as a
 * show/hide toggle. A sidebar entity picker filters the bubbles to one project /
 * research section / person / organisation / subject, a country dropdown zooms in,
 * and clicking a bubble opens that location's page.
 *
 * Self-contained controller (it does NOT use the ECharts window.RV.charts registry
 * — MapLibre is a separate renderer): it fetches the data, builds the UI and owns
 * all interaction, reusing dashboard-core.js for the shared theme tokens
 * (ns.THEME / ns.COLORS / ns.cssColor, the configured basemap and ns.trackMap),
 * which it re-reads on every light/dark toggle to recolour in place.
 *
 * Depends on (loaded first, deferred — never rendered without it, so there are
 * no local fallbacks):
 *   - asset/js/dashboard-core.js → window.RV (theme tokens, getBasemapStyle,
 *     trackMap, ns.el / ns.fold / ns.moveHover / ns.mountWhenVisible, and
 *     ns.ensureLibs — the shared lazy loader that pulls in MapLibre GL on mount,
 *     so a page with this block plus a dashboard / entity graph loads MapLibre
 *     exactly once)
 *
 * Data (compact row arrays, see Aggregators::buildSpatialPlaces and
 * OverviewDashboardGenerator::generateSpatialExploration):
 *   { types: ['Project','Section','Person','Organisation','Subject'],
 *     locations: [[id, name, lat, lng, originCount, currentCount, countryIdx], ...],
 *     countries: [[name, count, [w,s,e,n]], ...],
 *     pickers:   { Project: [[id, label, placeCount], ...], ... },
 *     entityPlaces: { "<entityId>": [[locId, originCount, currentCount], ...], ... } }
 */
(function () {
    'use strict';

    var ns = window.RV;
    if (!ns) { console.warn('DreVisualizations: dashboard-core.js must load before spatial-exploration.js'); return; }
    var el = ns.el;
    var escapeHtml = ns.escapeHtml;

    var SRC = 'rv-spatial-places';
    var L_ORIGIN = 'rv-spatial-origin';
    var L_CURRENT = 'rv-spatial-current';
    var L_LABELS = 'rv-spatial-labels';
    var LIST_CAP = 60;
    var TOP_PLACES = 10;

    // Shared grouping style ("1,234") — see ns.formatNumber in dashboard-core.
    var fmtNum = ns.formatNumber;

    /**
     * The "open its page" link for one of the payload's fixed entity types. The
     * type names themselves are payload data and are shown as they come; only
     * this sentence is interface copy, written out per type so a translation
     * can inflect it.
     */
    function openPageLabel(type) {
        return ({
            Project: ns.t('spatialOpenProject', 'Open this project’s page →'),
            Section: ns.t('spatialOpenSection', 'Open this section’s page →'),
            Person: ns.t('spatialOpenPerson', 'Open this person’s page →'),
            Organisation: ns.t('spatialOpenOrganisation', 'Open this organisation’s page →'),
            Subject: ns.t('spatialOpenSubject', 'Open this subject’s page →')
        })[type] || ns.t('spatialOpenPage', 'Open its page →');
    }

    /* ------------------------------------------------------------------ */
    /*  Theme bridge (dashboard-core.js)                                   */
    /* ------------------------------------------------------------------ */

    // Read at paint time: ns.THEME / ns.COLORS are re-resolved in place on a
    // light/dark toggle.
    /** Origin colour — the brand accent (--primary), as the dashboard map uses. */
    function originColor() { return ns.cssColor('--primary', '#007a50'); }
    /** Current-location colour — the cluster Hellblau (COLORS[2]), as the dashboard map uses. */
    function currentColor() { return ns.COLORS[2]; }

    /* ------------------------------------------------------------------ */
    /*  Decode the compact payload                                         */
    /* ------------------------------------------------------------------ */

    function decode(payload) {
        return {
            types: payload.types || [],
            locations: (payload.locations || []).map(function (r) {
                return { id: r[0], name: r[1], lat: r[2], lng: r[3], oc: r[4], cc: r[5], ci: r[6] };
            }),
            countries: payload.countries || [],     // [name, count, [w,s,e,n]]
            pickers: payload.pickers || {},
            entityPlaces: payload.entityPlaces || {}
        };
    }

    /* ------------------------------------------------------------------ */
    /*  Main build                                                         */
    /* ------------------------------------------------------------------ */

    function build(container, data, ctx) {
        var siteBase = ctx.siteBase;

        var placeById = {};
        data.locations.forEach(function (p) { placeById[p.id] = p; });

        function countryName(ci) {
            return (ci != null && ci >= 0 && data.countries[ci]) ? data.countries[ci][0] : '';
        }

        ns.setChildren(container);

        /* -- header + description -- */
        var header = el('div', 'dashboard-header');
        header.appendChild(el('h2', null, ns.t('spatialTitle', 'Spatial exploration')));
        header.appendChild(el('span', 'dashboard-total',
            ns.plural(data.locations.length, 'spatialPlace', 'place', 'places', true) + ' · '
            + ns.plural(data.countries.length, 'spatialCountry', 'country', 'countries', true)));
        container.appendChild(header);
        container.appendChild(el('p', 'chart-description',
            ns.t('spatialDescription', 'Every place the research items refer to, shown as a bubble sized by the number of items that mention it. Places are split between where items come from and where they are held today. Use the legend to show or hide either layer, pick a project or person on the left to see only its places, choose a country to zoom in, or click a bubble to open that place’s page.')));

        /* -- stage: sidebar + map -- */
        var stage = el('div', 'rv-spatial-stage');
        var sidebar = el('div', 'rv-spatial-sidebar');
        var main = el('div', 'rv-spatial-main');
        stage.appendChild(sidebar);
        stage.appendChild(main);
        container.appendChild(stage);

        /* -- toolbar: legend toggle + country focus + status -- */
        var toolbar = el('div', 'rv-spatial-toolbar');

        var showOrigin = true, showCurrent = true;
        var legend = el('div', 'rv-spatial-legend');
        var originSwatch = el('span', 'rv-spatial-swatch');
        var currentSwatch = el('span', 'rv-spatial-swatch');
        var originChip = el('button', 'rv-spatial-legend-chip', null);
        originChip.type = 'button';
        originChip.setAttribute('data-print', '');   // legend entries are content: they print
        originChip.setAttribute('aria-pressed', 'true');
        originChip.appendChild(originSwatch);
        originChip.appendChild(el('span', null, ns.t('comesFromHere', 'Comes from here')));
        var currentChip = el('button', 'rv-spatial-legend-chip', null);
        currentChip.type = 'button';
        currentChip.setAttribute('data-print', '');
        currentChip.setAttribute('aria-pressed', 'true');
        currentChip.appendChild(currentSwatch);
        currentChip.appendChild(el('span', null, ns.t('heldHereToday', 'Held here today')));
        legend.appendChild(originChip);
        legend.appendChild(currentChip);
        toolbar.appendChild(legend);

        var focusLabel = el('label', 'rv-spatial-focus');
        focusLabel.appendChild(el('span', 'rv-spatial-focus-cap', ns.t('spatialZoomToCountry', 'Zoom to country')));
        var focusSelect = el('select', 'rv-spatial-focus-select');
        var allOpt = el('option', null, ns.t('spatialWholeCollection', 'Whole collection')); allOpt.value = '';
        focusSelect.appendChild(allOpt);
        data.countries.forEach(function (c, i) {
            var o = el('option', null, c[0] + ' (' + fmtNum(c[1]) + ')'); o.value = String(i);
            focusSelect.appendChild(o);
        });
        focusLabel.appendChild(focusSelect);
        toolbar.appendChild(focusLabel);

        var status = el('span', 'rv-spatial-status');
        toolbar.appendChild(status);
        main.appendChild(toolbar);

        function updateLegendSwatches() {
            originSwatch.style.background = originColor();
            currentSwatch.style.background = currentColor();
        }
        updateLegendSwatches();

        /* -- map canvas -- */
        var canvas = el('div', 'rv-spatial-canvas');
        canvas.setAttribute('role', 'application');
        canvas.setAttribute('aria-label', ns.t('spatialMapLabel', 'Map of the places the collection refers to'));
        main.appendChild(canvas);

        /* -- sidebar skeleton -- */
        function group(labelText, controlEl) {
            var wrap = el('div', 'rv-spatial-group');
            wrap.appendChild(el('div', 'rv-spatial-label', labelText));
            wrap.appendChild(controlEl);
            return wrap;
        }
        var tabs = el('div', 'rv-spatial-tabs');
        sidebar.appendChild(group(ns.t('spatialFilterBy', 'Filter by'), tabs));

        var searchInput = el('input', 'rv-spatial-search');
        searchInput.type = 'search';
        searchInput.placeholder = ns.t('spatialSearchPlaceholder', 'Search by name…');
        searchInput.setAttribute('aria-label', ns.t('spatialSearchLabel', 'Search by name'));
        var listEl = el('div', 'rv-spatial-list');
        listEl.setAttribute('role', 'group');
        listEl.setAttribute('aria-label', ns.t('searchEntities', 'Search entities'));
        var pickGroup = group(ns.t('spatialPickOne', 'Then pick one'), searchInput);
        pickGroup.appendChild(listEl);
        sidebar.appendChild(pickGroup);

        var selBox = el('div', 'rv-spatial-selection');
        sidebar.appendChild(selBox);
        var topBox = el('div', 'rv-spatial-top');
        sidebar.appendChild(topBox);

        /* -- interaction state -- */
        var entityType = data.types[0] || 'Project';
        var selection = null;   // null | { id, label, type, adj: [[locId, oc, cc], ...] }
        var focusIdx = null;    // null | country index
        var map = null;
        var hoverPopup = null;
        var pinnedPopup = null;
        var hoverId = null;
        var flight = 0;         // the latest flyTo(); raised by anything that outdates it

        /* ------------------------------------------------------------------ */
        /*  Current view (selection-aware, focus-filtered)                     */
        /* ------------------------------------------------------------------ */

        function viewPlaces() {
            var list;
            if (selection) {
                list = selection.adj.map(function (t) {     // t = [locId, oc, cc]
                    var p = placeById[t[0]];
                    return p ? { id: p.id, name: p.name, lat: p.lat, lng: p.lng, oc: t[1], cc: t[2], ci: p.ci } : null;
                }).filter(Boolean);
            } else {
                list = data.locations;
            }
            if (focusIdx != null) {
                list = list.filter(function (p) { return p.ci === focusIdx; });
            }
            return list;
        }

        function featureCollection(places) {
            return {
                type: 'FeatureCollection',
                features: places.map(function (p) {
                    return {
                        type: 'Feature',
                        geometry: { type: 'Point', coordinates: [p.lng, p.lat] },
                        properties: { id: p.id, name: p.name, oc: p.oc, cc: p.cc, total: p.oc + p.cc }
                    };
                })
            };
        }

        function maxOf(places, key) {
            var m = 1;
            places.forEach(function (p) { if (p[key] > m) m = p[key]; });
            return m;
        }

        function radiusExpr(key, max) {
            return ['interpolate', ['linear'], ['get', key], 1, 4, Math.max(max, 2), 26];
        }

        /* ------------------------------------------------------------------ */
        /*  Popups                                                             */
        /* ------------------------------------------------------------------ */

        function rolesLine(oc, cc) {
            var parts = [];
            if (oc > 0) parts.push(fmtNum(oc) + ' ' + ns.t('spatialFromHere', 'from here'));
            if (cc > 0) parts.push(fmtNum(cc) + ' ' + ns.t('spatialHeldHere', 'held here'));
            return parts.join(' · ');
        }

        function hoverHtml(p, oc, cc) {
            var bits = [];
            var cn = countryName(p.ci);
            if (cn) bits.push(escapeHtml(cn));
            var roles = rolesLine(oc, cc);
            if (roles) bits.push(escapeHtml(roles));
            return '<div class="rv-popup-content"><strong>' + escapeHtml(p.name) + '</strong>'
                + '<span class="deg-popup-meta">' + bits.join(' · ') + '</span></div>';
        }

        function pinnedHtml(p, oc, cc) {
            var cn = countryName(p.ci);
            var meta = [];
            if (cn) meta.push(escapeHtml(cn));
            var roles = rolesLine(oc, cc);
            if (roles) meta.push(escapeHtml(roles));
            var h = '<div class="rv-popup-content"><strong>' + escapeHtml(p.name) + '</strong>'
                + '<br/><span class="rv-popup-count">' + meta.join(' · ') + '</span>';
            if (siteBase) {
                h += '<a class="rv-popup-location-link" href="' + escapeHtml(ns.itemUrl(siteBase, p.id)) + '">'
                    + escapeHtml(ns.t('openPlacePage', 'Open this place’s page')) + ' →</a>';
            }
            return h + '</div>';
        }

        function onHover(e) {
            if (!map) return;
            var f = e.features && e.features[0];
            if (!f) return;
            map.getCanvas().style.cursor = 'pointer';
            // The pointer moves many times over one bubble: nothing to redo.
            if (f.id === hoverId && hoverPopup && hoverPopup.isOpen()) return;
            hoverId = ns.moveHover(map, SRC, hoverId, f.id);
            var p = placeById[f.properties.id];
            if (!p) return;
            if (!hoverPopup) {
                hoverPopup = ns.mapPopup({
                    closeButton: false, closeOnClick: false, offset: 12, className: 'rv-map-popup'
                });
            }
            hoverPopup.setLngLat(f.geometry.coordinates.slice())
                .setHTML(hoverHtml(p, f.properties.oc, f.properties.cc))
                .addTo(map);
        }

        function hideHover() {
            if (!map) return;
            map.getCanvas().style.cursor = '';
            hoverId = ns.moveHover(map, SRC, hoverId, null);
            if (hoverPopup) hoverPopup.remove();
        }

        function openPinned(p, lngLat, oc, cc) {
            hideHover();
            if (pinnedPopup) pinnedPopup.remove();
            pinnedPopup = ns.mapPopup({ offset: 12, maxWidth: '300px', className: 'rv-map-popup' })
                .setLngLat(lngLat)
                .setHTML(pinnedHtml(p, oc, cc))
                .addTo(map);
        }

        function onClickBubble(e) {
            var f = e.features && e.features[0];
            if (!f) return;
            var p = placeById[f.properties.id];
            if (p) openPinned(p, f.geometry.coordinates.slice(), f.properties.oc, f.properties.cc);
        }

        /* ------------------------------------------------------------------ */
        /*  Map                                                                */
        /* ------------------------------------------------------------------ */

        function applyMode() {
            if (map && map.getLayer(L_ORIGIN)) {
                map.setLayoutProperty(L_ORIGIN, 'visibility', showOrigin ? 'visible' : 'none');
            }
            if (map && map.getLayer(L_CURRENT)) {
                map.setLayoutProperty(L_CURRENT, 'visibility', showCurrent ? 'visible' : 'none');
            }
            // A name belongs to a bubble: it goes when the last of them does.
            if (map && map.getLayer(L_LABELS)) {
                map.setFilter(L_LABELS, ['any',
                    ['all', showOrigin, ['>', ['get', 'oc'], 0]],
                    ['all', showCurrent, ['>', ['get', 'cc'], 0]]]);
            }
        }

        function hoverPaint(base, hovered) {
            return ['case', ['boolean', ['feature-state', 'hover'], false], hovered, base];
        }

        function addLayers() {
            var places = viewPlaces();
            if (!map.getSource(SRC)) {
                map.addSource(SRC, { type: 'geojson', data: featureCollection(places), generateId: true });
            }
            // Current drawn first (under origin), so the brand-accent origins sit on top.
            if (!map.getLayer(L_CURRENT)) {
                map.addLayer({
                    id: L_CURRENT, type: 'circle', source: SRC,
                    filter: ['>', ['get', 'cc'], 0],
                    paint: {
                        'circle-radius': radiusExpr('cc', maxOf(places, 'cc')),
                        'circle-color': currentColor(),
                        'circle-opacity': hoverPaint(0.6, 0.9),
                        'circle-stroke-width': hoverPaint(1, 2),
                        'circle-stroke-color': ns.THEME.border
                    }
                });
            }
            if (!map.getLayer(L_ORIGIN)) {
                map.addLayer({
                    id: L_ORIGIN, type: 'circle', source: SRC,
                    filter: ['>', ['get', 'oc'], 0],
                    paint: {
                        'circle-radius': radiusExpr('oc', maxOf(places, 'oc')),
                        'circle-color': originColor(),
                        'circle-opacity': hoverPaint(0.72, 0.95),
                        'circle-stroke-width': hoverPaint(1.2, 2.5),
                        'circle-stroke-color': ns.THEME.border
                    }
                });
            }
            if (!map.getLayer(L_LABELS)) {
                map.addLayer({
                    id: L_LABELS, type: 'symbol', source: SRC,
                    layout: {
                        'text-field': ['get', 'name'],
                        'text-font': ns.MAP_LABEL_FONT,
                        'text-size': 11,
                        'text-offset': [0, 1.1],
                        'text-anchor': 'top',
                        // Densest bubbles win label-collision (lower sort key = higher priority).
                        'symbol-sort-key': ['*', -1, ['get', 'total']]
                    },
                    paint: {
                        'text-color': ns.THEME.text,
                        'text-halo-color': ns.THEME.border,
                        'text-halo-width': 1.3
                    }
                });
            }
            applyMode();
        }

        function create() {
            // Stale popups belong to the previous (removed) map on a theme rebuild.
            hoverPopup = null; pinnedPopup = null; hoverId = null;
            flight++;
            map = ns.createMap({
                container: canvas,
                style: ns.getBasemapStyle(),
                center: [10, 5],
                zoom: 1.4,
                attributionControl: ns.getMapAttributionOptions(),
                cooperativeGestures: true,
                dragRotate: false,
                pitchWithRotate: false
            });
            if (!map) return;
            map.addControl(ns.navControl(), 'top-right');
            if (window.maplibregl.GlobeControl) {
                map.addControl(new window.maplibregl.GlobeControl(), 'top-right');
            }
            map.on('load', function () { addLayers(); updateLegendSwatches(); applyView(true); });
            [L_ORIGIN, L_CURRENT].forEach(function (layer) {
                map.on('click', layer, onClickBubble);
                map.on('mousemove', layer, onHover);
                map.on('mouseleave', layer, hideHover);
            });
            // No ResizeObserver here: MapLibre's trackResize already observes the
            // container, and create() reruns on every theme toggle, so one added
            // here would pile up an observer per toggle.
            // Register for the theme engine's light/dark rebuild (dashboard-core
            // ns.refresh removes the map and calls create() again).
            ns.trackMap(map, create);
        }

        function fitTo(places) {
            if (!map || !places.length) return;
            if (focusIdx != null && data.countries[focusIdx]) {
                var b = data.countries[focusIdx][2];
                try { map.fitBounds([[b[0], b[1]], [b[2], b[3]]], { padding: 48, maxZoom: 8, duration: 600 }); return; }
                catch (err) { /* degenerate bounds */ }
            }
            var w = 180, s = 90, e = -180, n = -90;
            places.forEach(function (p) {
                if (p.lng < w) w = p.lng; if (p.lng > e) e = p.lng;
                if (p.lat < s) s = p.lat; if (p.lat > n) n = p.lat;
            });
            try { map.fitBounds([[w, s], [e, n]], { padding: 48, maxZoom: 8, duration: 600 }); }
            catch (err) { /* degenerate bounds */ }
        }

        function applyView(fit) {
            var places = viewPlaces();
            // An open popup gives the counts of the view being left, for a place
            // the new one may not have; so would one still on its way.
            flight++;
            if (pinnedPopup) pinnedPopup.remove();
            var src = map && map.getSource(SRC);
            if (src) src.setData(featureCollection(places));
            if (map && map.getLayer(L_ORIGIN)) {
                map.setPaintProperty(L_ORIGIN, 'circle-radius', radiusExpr('oc', maxOf(places, 'oc')));
            }
            if (map && map.getLayer(L_CURRENT)) {
                map.setPaintProperty(L_CURRENT, 'circle-radius', radiusExpr('cc', maxOf(places, 'cc')));
            }
            updateStatus(places);
            renderTopPlaces(places);
            if (fit) fitTo(places);
        }

        function updateStatus(places) {
            var bits = [];
            if (selection) bits.push(selection.label);
            bits.push(ns.plural(places.length, 'spatialPlace', 'place', 'places', true));
            if (focusIdx != null && data.countries[focusIdx]) {
                bits.push(ns.fill(ns.t('spatialInCountry', 'in {country}'), { country: data.countries[focusIdx][0] }));
            }
            status.textContent = bits.join(' · ');
        }

        /* -- legend toggles -- */
        originChip.addEventListener('click', function () {
            showOrigin = !showOrigin;
            originChip.classList.toggle('is-off', !showOrigin);
            originChip.setAttribute('aria-pressed', String(showOrigin));
            applyMode();
        });
        currentChip.addEventListener('click', function () {
            showCurrent = !showCurrent;
            currentChip.classList.toggle('is-off', !showCurrent);
            currentChip.setAttribute('aria-pressed', String(showCurrent));
            applyMode();
        });

        /* ------------------------------------------------------------------ */
        /*  Sidebar: picker + selection + top places                          */
        /* ------------------------------------------------------------------ */

        function highlightTabs() {
            Array.prototype.forEach.call(tabs.children, function (btn) {
                var on = btn._type === entityType;
                btn.classList.toggle('is-active', on);
                btn.setAttribute('aria-pressed', String(on));
            });
        }

        function renderTabs() {
            ns.setChildren(tabs);
            data.types.forEach(function (t) {
                if (!(data.pickers[t] && data.pickers[t].length)) return; // hide empty types
                var btn = el('button', 'rv-spatial-tab', ns.snapshotText(t));
                btn.type = 'button';
                btn._type = t;
                btn.addEventListener('click', function () {
                    if (entityType === t) return;
                    entityType = t;
                    searchInput.value = '';
                    highlightTabs();
                    renderList();
                });
                tabs.appendChild(btn);
            });
            highlightTabs();
        }

        function pickerRow(row) {
            var id = row[0], label = row[1], placeCount = row[2];
            var btn = el('button', 'rv-spatial-item');
            btn.type = 'button';
            btn.dataset.entityId = String(id);
            var active = !!selection && selection.id === id;
            if (active) btn.classList.add('is-active');
            btn.setAttribute('aria-pressed', String(active));
            btn.appendChild(el('span', 'rv-spatial-item-name', label));
            btn.appendChild(el('span', 'rv-spatial-item-count', fmtNum(placeCount)));
            btn.addEventListener('click', function () {
                if (selection && selection.id === id) clearEntity(); else selectEntity(id, label);
            });
            return btn;
        }

        function renderList() {
            var focusedId = listEl.contains(document.activeElement)
                ? document.activeElement.dataset.entityId : null;
            ns.setChildren(listEl);
            var rows = data.pickers[entityType] || [];
            var q = ns.fold(searchInput.value.trim());
            var shown = 0, matching = 0;
            for (var i = 0; i < rows.length; i++) {
                if (q && ns.fold(rows[i][1]).indexOf(q) === -1) continue;
                matching++;
                if (shown === LIST_CAP) continue;
                shown++;
                var row = pickerRow(rows[i]);
                listEl.appendChild(row);
                if (focusedId === row.dataset.entityId) row.focus({ preventScroll: true });
            }
            if (matching > shown) {
                listEl.appendChild(el('p', 'rv-spatial-muted',
                    ns.fill(ns.t('searchCapped', 'Showing {shown} of {total}. Search to narrow the list.'),
                        { shown: fmtNum(shown), total: fmtNum(matching) })));
            }
            if (shown === 0) {
                listEl.appendChild(el('div', 'rv-spatial-muted',
                    q ? ns.t('noSearchMatch', 'No records match that search.')
                        : ns.t('spatialNoneOfType', 'Nothing of this kind has a place on the map')));
            }
        }

        function renderSelection() {
            ns.setChildren(selBox);
            if (!selection) {
                selBox.appendChild(el('p', 'rv-spatial-hint',
                    ns.t('spatialPickHint', 'Pick something from the list to see only its places, or leave it as it is to browse the whole collection.')));
                return;
            }
            var chip = el('button', 'rv-spatial-chip', selection.label + ' ×');
            chip.type = 'button';
            chip.setAttribute('aria-label', ns.fill(ns.t('spatialClearSelection', 'Clear selection: {name}'), { name: selection.label }));
            chip.addEventListener('click', function () {
                var id = selection && selection.id;
                clearEntity();
                // The chip has just removed itself: focus goes to the entry it stood
                // for, or to the search box when the list no longer shows it.
                (listEl.querySelector('[data-entity-id="' + id + '"]') || searchInput).focus({ preventScroll: true });
            });
            selBox.appendChild(chip);
            var n = selection.adj.length;
            selBox.appendChild(el('p', 'rv-spatial-summary',
                ns.plural(n, 'spatialMappedPlace', 'mapped place', 'mapped places', true)));
            if (siteBase) {
                var a = el('a', 'rv-spatial-link', openPageLabel(selection.type));
                a.href = ns.itemUrl(siteBase, selection.id);
                selBox.appendChild(a);
            }
        }

        function renderTopPlaces(places) {
            ns.setChildren(topBox);
            if (!places.length) return;
            topBox.appendChild(el('div', 'rv-spatial-label', ns.t('spatialTopPlaces', 'Most mentioned places')));
            var ul = el('ul', 'rv-spatial-top-list');
            places.slice().sort(function (a, b) { return (b.oc + b.cc) - (a.oc + a.cc); })
                .slice(0, TOP_PLACES).forEach(function (p) {
                    var li = el('li');
                    var btn = el('button', 'rv-spatial-item');
                    btn.type = 'button';
                    btn.appendChild(el('span', 'rv-spatial-item-name', p.name));
                    btn.appendChild(el('span', 'rv-spatial-item-count', fmtNum(p.oc + p.cc)));
                    btn.addEventListener('click', function () { flyTo(p); });
                    li.appendChild(btn);
                    ul.appendChild(li);
                });
            topBox.appendChild(ul);
        }

        function selectEntity(id, label) {
            var adj = data.entityPlaces[id] || data.entityPlaces[String(id)] || [];
            selection = { id: id, label: label, type: entityType, adj: adj };
            renderList();
            renderSelection();
            applyView(true);
        }

        function clearEntity() {
            if (!selection) return;
            selection = null;
            renderList();
            renderSelection();
            applyView(true);
        }

        /** Go to a place and open its popup on arrival, unless the view changed. */
        function flyTo(p) {
            if (!map) return;
            hideHover();
            var mine = ++flight;
            try {
                map.stop();   // ends a flight under way, which must not count as this arrival
                map.once('moveend', function () {
                    if (mine === flight) openPinned(p, [p.lng, p.lat], p.oc, p.cc);
                });
                map.easeTo({ center: [p.lng, p.lat], zoom: Math.max(map.getZoom(), 6), duration: 700 });
            } catch (err) { /* ignore */ }
        }

        /* -- events -- */
        var searchTimer = null;
        searchInput.addEventListener('input', function () {
            if (searchTimer) clearTimeout(searchTimer);
            searchTimer = setTimeout(renderList, 120);
        });
        focusSelect.addEventListener('change', function () {
            focusIdx = focusSelect.value === '' ? null : Number(focusSelect.value);
            applyView(true);
        });

        /* -- go -- */
        renderTabs();
        renderList();
        renderSelection();
        applyView(false);   // status + top-places before the map paints
        create();
    }

    /* ------------------------------------------------------------------ */
    /*  Fetch + mount                                                      */
    /* ------------------------------------------------------------------ */

    function initContainer(container) {
        var basePath = container.dataset.basePath || '';
        var siteBase = container.dataset.siteBase || '';
        var state = ns.asyncState(container);
        ns.basePath = basePath;
        function run() {
            state.loading();
            Promise.all([
                ns.fetchDataJson('item-dashboards/spatial-exploration.json'),
                ns.ensureLibs({ maplibre: true })
            ]).then(function (res) {
                var data = decode(res[0]);
                if (!data.locations.length) {
                    state.empty(ns.t('spatialNoPlaces', 'There are no mapped places yet.'));
                    return;
                }
                if (typeof window.maplibregl === 'undefined') throw new Error('MapLibre is not available');
                build(container, data, { basePath: basePath, siteBase: siteBase });
                state.ready(ns.t('mapReady', 'Map ready.'));
            }).catch(function (err) {
                console.error('DreVisualizations spatial-exploration:', err);
                state.error(ns.t('mapLoadError', 'The map could not be loaded.'), run);
            });
        }
        run();
    }

    // Defer the (heavier) fetch + render until the block nears the viewport.
    function init() {
        var cs = document.querySelectorAll('.dre-spatial-exploration');
        for (var i = 0; i < cs.length; i++) {
            ns.mountWhenVisible(cs[i], initContainer.bind(null, cs[i]));
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
