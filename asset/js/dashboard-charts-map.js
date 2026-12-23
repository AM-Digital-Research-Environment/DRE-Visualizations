/**
 * Map chart builders: geographic origins map, self-location mini map.
 *
 * Registers into window.RV.charts for the dashboard orchestrator.
 */
(function () {
    'use strict';

    var ns = window.RV;
    var THEME = ns.THEME, COLORS = ns.COLORS;
    var truncateLabel = ns.truncateLabel, getBasemapStyle = ns.getBasemapStyle;
    var esc = ns.escapeHtml;

    ns.charts = ns.charts || {};

    /* -- Shared by the two bubble layers -- */

    /**
     * The radius of a bubble, as an expression on `property`. Square-root
     * scale, so its AREA follows its items, as on the co-author map. It ends at
     * the largest place on the map, not at a fixed 200, past which a place of
     * 3,000 items was drawn no larger than one of 200; a cluster of several
     * goes on growing, more slowly, up to every item on the map.
     */
    function bubbleRadius(property, lists) {
        var top = 4, all = 0;
        lists.forEach(function (rows) {
            var sum = 0;
            rows.forEach(function (row) { sum += Number(row.value) || 0; top = Math.max(top, Number(row.value) || 0); });
            all = Math.max(all, sum);
        });
        var scale = ['interpolate', ['linear'], ['sqrt', ['get', property]], 1, 6, Math.sqrt(top), 26];
        return all > top ? scale.concat([Math.sqrt(all), 38]) : scale;
    }

    /**
     * A clustered GeoJSON source of places. A cluster adds up its places'
     * items (`items`), the figure its bubble shows: the bubbles count items,
     * and a cluster that counted places read as "3" over three hundred items.
     */
    function placesSource(features) {
        return {
            type: 'geojson',
            data: { type: 'FeatureCollection', features: features },
            cluster: true, clusterMaxZoom: 8, clusterRadius: 40,
            clusterProperties: { items: ['+', ['get', 'value']] }
        };
    }

    /** The point feature of one row; `row` finds it again on a click, where a name may not be unique. */
    function placeFeature(loc, row) {
        return {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [loc.lon, loc.lat] },
            properties: { name: loc.name, value: Number(loc.value) || 0, itemId: loc.itemId, row: row }
        };
    }

    /** A cluster's figure, grouped as the page's language groups it. */
    function clusterLabel() {
        return ['number-format', ['get', 'items'], { locale: ns.locale, 'max-fraction-digits': 0 }];
    }

    /* -- Map popup builder -- */

    function buildMapPopup(props, locItems, page, perPage, siteBase) {
        var total = locItems.length;
        var totalPages = Math.ceil(total / perPage);
        var start = page * perPage;
        var pageItems = locItems.slice(start, start + perPage);

        var h = '<div class="rv-popup-content">';
        h += '<strong>' + ns.escapeHtml(props.name || '') + '</strong>';
        h += ' <span class="rv-popup-count">' + esc(ns.plural(props.value, 'item', 'item', 'items', true)) + '</span>';

        if (pageItems.length) {
            h += '<ul class="rv-popup-items">';
            pageItems.forEach(function (it) {
                var url = siteBase ? ns.itemUrl(siteBase, it.id) : '#';
                var title = truncateLabel(it.title, 55);
                h += '<li><a href="' + esc(url) + '">' + esc(title) + '</a></li>';
            });
            h += '</ul>';
        }

        if (totalPages > 1) {
            // Both buttons always: one that goes away takes the focus with it.
            var button = function (to, label, arrow) {
                return '<button type="button" data-page="' + to + '" aria-label="' + esc(label) + '"'
                    + (to < 0 || to >= totalPages ? ' disabled' : '') + '>' + arrow + '</button>';
            };
            h += '<div class="rv-popup-pagination" role="group" aria-label="' + esc(ns.t('pages', 'Pages')) + '">';
            h += button(page - 1, ns.t('previousPage', 'Previous page'), '\u2190');
            h += '<span>' + (page + 1) + ' / ' + totalPages + '</span>';
            h += button(page + 1, ns.t('nextPage', 'Next page'), '\u2192');
            h += '</div>';
        }

        if (props.itemId && siteBase) {
            h += '<a class="rv-popup-location-link" href="' + esc(ns.itemUrl(siteBase, props.itemId)) + '">'
                + esc(ns.t('openPlacePage', 'Open this place\u2019s page')) + ' \u2192</a>';
        }

        h += '</div>';
        return h;
    }

    /* -- Geographic origins map -- */

    /*
     * Overlays read from the whole dashboard (the 4th argument):
     *   currentLocations      — where items are held now, an orange bubble layer
     *   geoFlows              — origin → current-location lines
     *   publicationCountries  — the Publications dashboard's countries
     *                           [{country, outline, count, lat, lon, items}],
     *                           shaded under its places-of-publication bubbles
     */
    ns.charts.buildMap = function (el, data, siteBase, allData) {
        var hasOriginData = data && data.length;
        var hasCurrentData = allData && allData.currentLocations && allData.currentLocations.length;
        var countryRows = (allData && allData.publicationCountries) || [];
        var shading = countryRows.length > 0 && ns.countryShading ? ns.countryShading : null;
        if ((!hasOriginData && !hasCurrentData && !shading) || typeof maplibregl === 'undefined') return null;
        data = data || [];

        el.style.borderRadius = '6px';

        // Wrapped so the theme engine can rebuild the map (new basemap + theme
        // colours) on a live light/dark toggle — see dashboard-core ns.refresh().
        function create() {
        // Attribution hidden — source info in map tiles. Users can inspect via browser.
        var map = ns.initMap(el, { center: [0, 15], zoom: 1.5 });
        if (!map) return;

        map.on('load', function () {

            var features = data.map(placeFeature);
            // One scale for both layers and their clusters.
            var lists = [data, (allData && allData.currentLocations) || []];
            var pointRadius = bubbleRadius('value', lists);
            var clusterRadius = ['max', 14, bubbleRadius('items', lists)];   // room for its figure

            map.addSource('locations', placesSource(features));

            map.addLayer({
                id: 'clusters', type: 'circle', source: 'locations',
                filter: ['has', 'point_count'],
                paint: {
                    'circle-color': COLORS[0],
                    'circle-radius': clusterRadius,
                    'circle-stroke-width': 2, 'circle-stroke-color': THEME.border,
                }
            });

            map.addLayer({
                id: 'cluster-count', type: 'symbol', source: 'locations',
                filter: ['has', 'point_count'],
                layout: { 'text-font': ns.MAP_LABEL_FONT, 'text-field': clusterLabel(), 'text-size': 12 },
                // White count with a soft dark halo so it reads on the cluster
                // colour in both themes.
                paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.45)', 'text-halo-width': 1 }
            });

            map.addLayer({
                id: 'points', type: 'circle', source: 'locations',
                filter: ['!', ['has', 'point_count']],
                paint: {
                    'circle-color': THEME.accent,
                    'circle-radius': pointRadius,
                    'circle-stroke-width': 2, 'circle-stroke-color': THEME.border, 'circle-opacity': 0.85,
                }
            });

            map.addLayer({
                id: 'point-labels', type: 'symbol', source: 'locations',
                filter: ['!', ['has', 'point_count']],
                layout: { 'text-font': ns.MAP_LABEL_FONT, 'text-field': '{name}', 'text-size': 11, 'text-offset': [0, 1.8], 'text-anchor': 'top' },
                paint: { 'text-color': THEME.text, 'text-halo-color': THEME.border, 'text-halo-width': 1.5 }
            });

            // --- Current-location layer (orange) ---
            // Where items are *held now* (dcterms:provenance) — Locations AND
            // Institutions, both geocoded. Its own clustered layer, so it shows on
            // every dashboard map, with or without origin→current flows.
            var currentData = (allData && allData.currentLocations) || [];
            var hasCurrent = currentData.length > 0;
            var currentColor = COLORS[2];

            if (hasCurrent) {
                map.addSource('currentLocations', placesSource(currentData.map(placeFeature)));

                map.addLayer({
                    id: 'cur-clusters', type: 'circle', source: 'currentLocations',
                    filter: ['has', 'point_count'],
                    paint: {
                        'circle-color': currentColor,
                        'circle-radius': clusterRadius,
                        'circle-stroke-width': 2, 'circle-stroke-color': THEME.border,
                    }
                });

                map.addLayer({
                    id: 'cur-cluster-count', type: 'symbol', source: 'currentLocations',
                    filter: ['has', 'point_count'],
                    layout: { 'text-font': ns.MAP_LABEL_FONT, 'text-field': clusterLabel(), 'text-size': 12 },
                    paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.45)', 'text-halo-width': 1 }
                });

                map.addLayer({
                    id: 'cur-points', type: 'circle', source: 'currentLocations',
                    filter: ['!', ['has', 'point_count']],
                    paint: {
                        'circle-color': currentColor,
                        'circle-radius': pointRadius,
                        'circle-stroke-width': 2, 'circle-stroke-color': THEME.border, 'circle-opacity': 0.85,
                    }
                });

                map.addLayer({
                    id: 'cur-point-labels', type: 'symbol', source: 'currentLocations',
                    filter: ['!', ['has', 'point_count']],
                    layout: { 'text-font': ns.MAP_LABEL_FONT, 'text-field': '{name}', 'text-size': 11, 'text-offset': [0, 1.8], 'text-anchor': 'top' },
                    paint: { 'text-color': THEME.text, 'text-halo-color': THEME.border, 'text-halo-width': 1.5 }
                });
            }

            // --- GeoFlows overlay (origin → current location arcs) ---
            var geoFlows = allData && allData.geoFlows;
            var hasFlows = geoFlows && geoFlows.links && geoFlows.links.length > 0;

            if (hasFlows) {
                var flowFeatures = geoFlows.links.map(function (l) {
                    return {
                        type: 'Feature',
                        geometry: {
                            type: 'LineString',
                            coordinates: [[l.fromLon, l.fromLat], [l.toLon, l.toLat]]
                        },
                        properties: {
                            from: l.from, to: l.to, value: l.value,
                            width: Math.max(1, Math.min(6, Math.sqrt(l.value)))
                        }
                    };
                });

                map.addSource('flows', {
                    type: 'geojson',
                    data: { type: 'FeatureCollection', features: flowFeatures }
                });

                // Flow lines rendered below origin points.
                map.addLayer({
                    id: 'flow-lines',
                    type: 'line',
                    source: 'flows',
                    paint: {
                        'line-color': THEME.accent,
                        'line-width': ['get', 'width'],
                        'line-opacity': 0.35
                    }
                }, 'clusters'); // insert before clusters layer

                // Current-location dots — only when there is no standalone current
                // layer (older precomputes without `currentLocations`); otherwise the
                // orange clustered layer above already renders them.
                if (!hasCurrent) {
                var seenCurrents = {};
                var currentFeatures = [];
                geoFlows.links.forEach(function (l) {
                    var key = l.toLat + ',' + l.toLon;
                    if (!seenCurrents[key]) {
                        seenCurrents[key] = true;
                        currentFeatures.push({
                            type: 'Feature',
                            geometry: { type: 'Point', coordinates: [l.toLon, l.toLat] },
                            properties: { name: l.to }
                        });
                    }
                });

                map.addSource('currents', {
                    type: 'geojson',
                    data: { type: 'FeatureCollection', features: currentFeatures }
                });

                map.addLayer({
                    id: 'current-dots',
                    type: 'circle',
                    source: 'currents',
                    paint: {
                        'circle-radius': 7,
                        'circle-color': currentColor,
                        'circle-stroke-width': 2,
                        'circle-stroke-color': THEME.border,
                        'circle-opacity': 0.85
                    }
                });

                map.addLayer({
                    id: 'current-labels',
                    type: 'symbol',
                    source: 'currents',
                    layout: { 'text-font': ns.MAP_LABEL_FONT, 'text-field': '{name}', 'text-size': 11, 'text-offset': [0, 1.8], 'text-anchor': 'top' },
                    paint: { 'text-color': THEME.text, 'text-halo-color': THEME.border, 'text-halo-width': 1.5 }
                });
                }
            }

            // --- Popup management (single popup at a time) ---
            var activePopup = null;
            function showPopup(lngLat, html) {
                if (activePopup) activePopup.remove();
                activePopup = ns.mapPopup({ offset: 12, maxWidth: '320px', className: 'rv-map-popup' })
                    .setLngLat(lngLat)
                    .setHTML(html)
                    .addTo(map);
                return activePopup;
            }

            // A popup listing a place's items, eight to a page.
            function showListPopup(lngLat, props, list) {
                var perPage = 8;
                showPopup(lngLat, buildMapPopup(props, list, 0, perPage, siteBase));
                (function attach() {
                    var pe = activePopup && activePopup.getElement();
                    if (!pe) return;
                    pe.querySelectorAll('[data-page]').forEach(function (btn, side) {
                        btn.addEventListener('click', function (evt) {
                            evt.stopPropagation();
                            activePopup.setHTML(buildMapPopup(props, list, parseInt(btn.dataset.page, 10), perPage, siteBase));
                            attach();
                            // The new page has new buttons: stay on the same one,
                            // or on the way back once the last page is reached.
                            var buttons = pe.querySelectorAll('[data-page]');
                            var next = buttons[side].disabled ? buttons[1 - side] : buttons[side];
                            next.focus({ preventScroll: true });
                        });
                    });
                })();
            }

            map.on('click', 'points', function (e) {
                var props = e.features[0].properties;
                showListPopup(e.lngLat, props, ns.rowItems(data[props.row], allData));
            });

            // Every layer above the lines and the shaded countries. A line ends
            // in the middle of a bubble, and MapLibre tells every layer under
            // the pointer: without this a click there opened the place's list
            // and then the line's popup in its stead.
            var bubbleLayers = ['clusters', 'points', 'cur-clusters', 'cur-points', 'current-dots'];
            function onBubble(e, more) {
                return map.queryRenderedFeatures(e.point, {
                    layers: bubbleLayers.concat(more || []).filter(function (id) { return map.getLayer(id); })
                }).length > 0;
            }

            if (hasFlows) {
                map.on('click', 'flow-lines', function (e) {
                    if (onBubble(e)) return;
                    var p = e.features[0].properties;
                    showPopup(e.lngLat,
                        '<div class="rv-popup-content"><strong>' + esc(p.from || '')
                        + '</strong> \u2192 <strong>' + esc(p.to || '') + '</strong><br/>'
                        + esc(ns.plural(p.value, 'item', 'item', 'items', true)) + '</div>');
                });

                map.on('click', 'current-dots', function (e) {
                    var p = e.features[0].properties;
                    showPopup(e.lngLat,
                        '<div class="rv-popup-content"><strong>' + esc(p.name || '')
                        + '</strong><br/><em>' + esc(ns.t('currentLocation', 'Current location')) + '</em></div>');
                });

                ['flow-lines', 'current-dots'].forEach(function (layerId) {
                    map.on('mouseenter', layerId, function () { map.getCanvas().style.cursor = 'pointer'; });
                    map.on('mouseleave', layerId, function () { map.getCanvas().style.cursor = ''; });
                });
            }

            map.on('click', 'clusters', function (e) {
                var clusterId = e.features[0].properties.cluster_id;
                // MapLibre 4+ returns a Promise; the old callback form is ignored.
                map.getSource('locations').getClusterExpansionZoom(clusterId).then(function (zoom) {
                    map.easeTo({ center: e.lngLat, zoom: zoom });
                }).catch(function () { /* cluster gone after a data change */ });
            });

            map.on('mouseenter', 'points', function () { map.getCanvas().style.cursor = 'pointer'; });
            map.on('mouseleave', 'points', function () { map.getCanvas().style.cursor = ''; });
            map.on('mouseenter', 'clusters', function () { map.getCanvas().style.cursor = 'pointer'; });
            map.on('mouseleave', 'clusters', function () { map.getCanvas().style.cursor = ''; });

            // --- Current-location interactions (item-list popups + cluster zoom) ---
            if (hasCurrent) {
                map.on('click', 'cur-points', function (e) {
                    var props = e.features[0].properties;
                    showListPopup(e.lngLat, props, ns.rowItems(currentData[props.row], allData));
                });

                map.on('click', 'cur-clusters', function (e) {
                    var clusterId = e.features[0].properties.cluster_id;
                    map.getSource('currentLocations').getClusterExpansionZoom(clusterId).then(function (zoom) {
                        map.easeTo({ center: e.lngLat, zoom: zoom });
                    }).catch(function () { /* cluster gone after a data change */ });
                });

                ['cur-points', 'cur-clusters'].forEach(function (layerId) {
                    map.on('mouseenter', layerId, function () { map.getCanvas().style.cursor = 'pointer'; });
                    map.on('mouseleave', layerId, function () { map.getCanvas().style.cursor = ''; });
                });
            }

            // --- Country shading (publications) ---
            // Countries filled on the accent ramp by how many publications
            // appeared there, beneath every bubble and line. A country too small
            // for the outlines (Singapore) is a disc of the same colour.
            // Rows join the outlines on `outline` (the outline's own name, set
            // when the country's title matched one), else on the title.
            function countryKey(r) { return String(r.outline || r.country).toLowerCase(); }
            var countryByName = {};
            var maxCountry = 1;
            countryRows.forEach(function (r) {
                if (!r || !r.country) return;
                countryByName[countryKey(r)] = r;
                maxCountry = Math.max(maxCountry, r.count || 0);
            });
            var countryRamp = shading ? shading.ramp() : null;
            var countryBreaks = shading ? shading.breaks(maxCountry) : null;

            if (shading) shadeCountries();
            function shadeCountries() {
                shading.load().then(function (geo) {
                    if (!map || !map.getStyle || map.getSource('pub-countries')) return;
                    var fill = shading.fill(countryRamp, countryBreaks);
                    var below = map.getLayer('flow-lines') ? 'flow-lines' : 'clusters';
                    var outlined = {};
                    var shaded = {
                        type: 'FeatureCollection',
                        features: geo.features.map(function (f) {
                            var props = f.properties || {};
                            var row = shading.featureMatch(props, countryByName);
                            if (row) outlined[countryKey(row)] = true;
                            return {
                                type: 'Feature', geometry: f.geometry,
                                properties: { count: row ? row.count || 0 : 0, key: row ? countryKey(row) : '' }
                            };
                        })
                    };
                    map.addSource('pub-countries', { type: 'geojson', data: shaded });
                    map.addLayer({
                        id: 'country-fill', type: 'fill', source: 'pub-countries',
                        paint: { 'fill-color': fill, 'fill-opacity': 0.85 }
                    }, below);
                    map.addLayer({
                        id: 'country-line', type: 'line', source: 'pub-countries',
                        paint: { 'line-color': THEME.border, 'line-width': 0.5 }
                    }, below);

                    var loose = countryRows.filter(function (r) {
                        return r && r.country && !outlined[countryKey(r)]
                            && r.lat != null && r.lon != null
                            && Number.isFinite(Number(r.lat)) && Number.isFinite(Number(r.lon));
                    });
                    if (loose.length) {
                        map.addSource('pub-country-dots', {
                            type: 'geojson',
                            data: {
                                type: 'FeatureCollection',
                                features: loose.map(function (r) {
                                    return {
                                        type: 'Feature',
                                        geometry: { type: 'Point', coordinates: [Number(r.lon), Number(r.lat)] },
                                        properties: { count: r.count || 0, key: countryKey(r) }
                                    };
                                })
                            }
                        });
                        map.addLayer({
                            id: 'country-dots', type: 'circle', source: 'pub-country-dots',
                            paint: {
                                'circle-color': fill, 'circle-radius': 6,
                                'circle-stroke-width': 1, 'circle-stroke-color': THEME.border
                            }
                        }, below);
                    }

                    // A click on a country lists its publications — unless a
                    // bubble or a line above it took the click.
                    function onCountry(e) {
                        if (onBubble(e, ['flow-lines']) || !e.features || !e.features.length) return;
                        var row = countryByName[e.features[0].properties.key];
                        if (!row) return;
                        showListPopup(e.lngLat, { name: row.country, value: row.count }, ns.rowItems(row, allData));
                    }
                    ['country-fill', 'country-dots'].forEach(function (layerId) {
                        if (!map.getLayer(layerId)) return;
                        map.on('click', layerId, onCountry);
                        map.on('mousemove', layerId, function (e) {
                            var counted = e.features && e.features.length && e.features[0].properties.count > 0;
                            map.getCanvas().style.cursor = counted ? 'pointer' : '';
                        });
                        map.on('mouseleave', layerId, function () { map.getCanvas().style.cursor = ''; });
                    });
                }).catch(function (err) {
                    if (window.console) console.error('Country shading failed:', err);
                    ns.countryError(el, shadeCountries);
                });
            }

            // --- Fit bounds ---
            if (features.length === 1 && !hasFlows && !hasCurrent && !shading) {
                map.setCenter(features[0].geometry.coordinates);
                map.setZoom(4);
            } else {
                var pts = features.map(function (f) { return f.geometry.coordinates; })
                    .concat(hasFlows ? geoFlows.links.map(function (l) { return [l.toLon, l.toLat]; }) : [])
                    .concat(hasCurrent ? currentData.map(function (loc) { return [loc.lon, loc.lat]; }) : [])
                    .concat(countryRows.filter(function (r) {
                        return r && r.lat != null && r.lon != null && Number.isFinite(Number(r.lat)) && Number.isFinite(Number(r.lon));
                    }).map(function (r) { return [Number(r.lon), Number(r.lat)]; }));
                ns.fitToPoints(map, pts, { padding: 40, maxZoom: 6 });
            }

            // --- Legend (rendered below the map; see ns.mountMapLegend) ---
            if (shading) {
                var swatches = countryRamp.stops.map(function (c) {
                    return '<span class="rv-map-legend-swatch" style="background:' + esc(c) + '"></span>';
                }).join('');
                ns.mountMapLegend(el,
                    '<div class="rv-map-legend-row"><span>1</span>' + swatches + '<span>' + esc(String(maxCountry)) + '</span></div>'
                        + '<div class="rv-map-legend-caption">' + esc(ns.t('publicationsPerCountry', 'Publications per country')) + '</div>'
                        + (features.length
                            ? '<div class="rv-map-legend-row"><span class="rv-map-legend-dot" style="background:' + esc(THEME.accent) + '"></span> '
                                + esc(ns.t('placeOfPublication', 'Place of publication')) + '</div>'
                            : ''),
                    'rv-choropleth-legend');
            } else if (hasCurrent || hasFlows) {
                var legendHtml =
                    '<div class="rv-map-legend-row"><span class="rv-map-legend-dot" style="background:' + esc(THEME.accent) + '"></span> ' + esc(ns.t('origin', 'Place of origin')) + '</div>' +
                    '<div class="rv-map-legend-row"><span class="rv-map-legend-dot" style="background:' + esc(currentColor) + '"></span> ' + esc(ns.t('currentLocation', 'Current location')) + '</div>';
                if (hasFlows) {
                    legendHtml += '<div class="rv-map-legend-row"><span class="rv-map-legend-line" style="background:' + esc(THEME.accent) + '"></span> ' + esc(ns.t('flow', 'Flow')) + '</div>';
                }
                ns.mountMapLegend(el, legendHtml);
            }
        });

        ns.trackMap(map, create);
        return { resize: function () { map.resize(); } };
        }
        return create();
    };

    /* -- Self-location mini map -- */

    ns.charts.buildMiniMap = function (el, data) {
        if (!data || !Number.isFinite(Number(data.lat)) || !Number.isFinite(Number(data.lon))
            || typeof maplibregl === 'undefined') return null;
        el.style.borderRadius = '6px';

        function create() {
        var map = ns.createMap({
            container: el,
            style: getBasemapStyle(),
            center: [data.lon, data.lat],
            zoom: 4,
            attributionControl: ns.getMapAttributionOptions(),
            // Ctrl + scroll zooms and two fingers pan, as on every other map: one
            // finger over this one used to pan it instead of scrolling the page.
            cooperativeGestures: true,
        });
        if (!map) return;
        map.addControl(ns.navControl(), 'top-right');
        var pin = new maplibregl.Marker({ color: THEME.accent });
        ns.nameMarker(pin, data.name);
        pin.setLngLat([data.lon, data.lat])
            .addTo(map)
            .setPopup(ns.mapPopup({ offset: 12 }).setHTML('<strong>' + esc(data.name || '') + '</strong>'));
        ns.trackMap(map, create);
        return { resize: function () { map.resize(); } };
        }
        return create();
    };
})();
