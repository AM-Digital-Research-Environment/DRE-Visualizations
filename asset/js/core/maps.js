/**
 * Dashboard core: the shared MapLibre layer — map construction and controls,
 * the self-hosted basemap and its glyphs, attribution, legends, PNG export,
 * and the small hover / fit helpers the map surfaces have in common.
 *
 * Source file of the generated asset/js/dashboard-core.js (see base.js).
 */
(function () {
    'use strict';

    var ns = window.RV = window.RV || {};

    /* ------------------------------------------------------------------ */
    /*  Construction and tracking                                          */
    /* ------------------------------------------------------------------ */

    /**
     * Construct a MapLibre map, or return null after showing a notice in its
     * container. Since MapLibre 6.7 the constructor THROWS (GPUInitializationError)
     * when WebGL2 is unavailable — blocked GPU, old device, some VMs — instead of
     * firing an `error` event, so every surface creates its maps through here
     * and simply returns on null.
     */
    ns.createMap = function (options) {
        // Every map speaks the page language: MapLibre's own control names,
        // tooltips and gesture hints come from the module's translated strings.
        options = Object.assign({ locale: ns.mapLocale() }, options);
        try {
            var map = new maplibregl.Map(options);
            // For printing (core/print.js): which maps there are, and drawn yet or not.
            var entry = { map: map, ready: false };
            ns._liveMaps.push(entry);
            map.once('load', function () { entry.ready = true; });
            map.on('remove', function () {
                ns._liveMaps = ns._liveMaps.filter(function (other) { return other !== entry; });
            });
            return map;
        } catch (error) {
            console.warn('DreVisualizations: map unavailable', error);
            var container = typeof options.container === 'string'
                ? document.getElementById(options.container) : options.container;
            if (container) {
                ns.setChildren(container, [ns.el('div', 'rv-no-data rv-map-unavailable', ns.t('mapUnavailable',
                    'This map needs WebGL, which this browser or device cannot provide.'))]);
            }
            return null;
        }
    };

    /**
     * MapLibre's interface strings, translated. The keys are MapLibre's own
     * (its default `locale` table); the values go through RV_I18N like every
     * other string the module shows, so a French page gets French zoom buttons
     * and gesture hints (DESIGN-INTEGRATION.md "Maps").
     */
    ns.mapLocale = function () {
        return {
            'AttributionControl.ToggleAttribution': ns.t('mapToggleAttribution', 'Toggle attribution'),
            'FullscreenControl.Enter': ns.t('fullscreen', 'Fullscreen'),
            'FullscreenControl.Exit': ns.t('exitFullscreen', 'Exit fullscreen'),
            'GlobeControl.Enable': ns.t('mapGlobeEnable', 'Show as a globe'),
            'GlobeControl.Disable': ns.t('mapGlobeDisable', 'Show as a flat map'),
            'Map.Title': ns.t('mapTitle', 'Map'),
            'Marker.Title': ns.t('mapMarker', 'Map marker'),
            'NavigationControl.ResetBearing': ns.t('mapResetBearing', 'Reset the map to north'),
            'NavigationControl.ZoomIn': ns.t('mapZoomIn', 'Zoom in'),
            'NavigationControl.ZoomOut': ns.t('mapZoomOut', 'Zoom out'),
            'Popup.Close': ns.t('mapClosePopup', 'Close popup'),
            'CooperativeGesturesHandler.WindowsHelpText': ns.t('mapGestureWindows', 'Use Ctrl + scroll to zoom the map'),
            'CooperativeGesturesHandler.MacHelpText': ns.t('mapGestureMac', 'Use ⌘ + scroll to zoom the map'),
            'CooperativeGesturesHandler.MobileHelpText': ns.t('mapGestureMobile', 'Use two fingers to move the map')
        };
    };

    /**
     * The one navigation-control preset every map uses: zoom in / out, no
     * compass. The maps are north-up overviews that never rotate on purpose,
     * so a compass is a control with nothing to do.
     */
    ns.navControl = function () {
        return new maplibregl.NavigationControl({ showCompass: false });
    };

    /**
     * Fullscreen hands the wheel to the maps inside `surface`. With no page
     * left to scroll, cooperative gestures ("Use Ctrl + scroll to zoom") only
     * get in the way — MapLibre's own fullscreen control drops them too — and a
     * map that never zooms on the wheel in the page (the mini maps) does in
     * fullscreen. Leaving restores each map's own settings. A map is a map's
     * fullscreen surface through its chart panel or block (core/fullscreen.js),
     * never through a control on the canvas, so the legend and the facets that
     * drive it come along.
     */
    ns.stageMaps = function (surface, on) {
        ns._allMaps.forEach(function (entry) {
            if (entry.el && surface.contains(entry.el)) stageMap(entry, on);
        });
    };

    function stageMap(entry, on) {
        var map = entry.map;
        try {
            if (on && !entry.staged) {
                entry.staged = {
                    cooperative: map.cooperativeGestures.isEnabled(),
                    scroll: map.scrollZoom.isEnabled()
                };
                map.cooperativeGestures.disable();
                map.scrollZoom.enable();
            } else if (!on && entry.staged) {
                if (entry.staged.cooperative) map.cooperativeGestures.enable();
                if (!entry.staged.scroll) map.scrollZoom.disable();
                entry.staged = null;
            }
            // MapLibre observes its container, but a refit in the next frame
            // costs nothing and covers a browser without ResizeObserver.
            requestAnimationFrame(function () {
                try { map.resize(); } catch (e) { /* removed */ }
            });
        } catch (e) { /* removed */ }
    }

    /**
     * Standard MapLibre map bootstrap shared by the map chart builders: themed
     * basemap, visible source attribution, cooperative gestures, and the common
     * control set. Options:
     *   center, zoom  — initial camera (default [0, 15] / 1.5);
     *   nav           — false to skip the navigation control (ns.navControl);
     *   globe         — false to skip the GlobeControl (default on when the
     *                   vendored MapLibre provides it);
     *   exportable    — true to keep the drawing buffer, so ns.mapPng can read
     *                   the canvas back (a map whose toolbar saves an image).
     * Callers still wire theme rebuilds themselves via ns.trackMap(map, rebuild),
     * and must return when it gives null (no WebGL; see ns.createMap).
     */
    ns.initMap = function (el, opts) {
        opts = opts || {};
        var map = ns.createMap({
            container: el,
            style: ns.getBasemapStyle(),
            center: opts.center || [0, 15],
            zoom: opts.zoom != null ? opts.zoom : 1.5,
            attributionControl: ns.getMapAttributionOptions(),
            cooperativeGestures: true,
            canvasContextAttributes: opts.exportable ? { preserveDrawingBuffer: true } : undefined
        });
        if (!map) return null;
        // MapLibre names every canvas region "Map"; two maps on one page would
        // then be two landmarks with the same name. Add the chart's title.
        var panel = el.closest && el.closest('.chart-panel');
        var heading = panel && panel.querySelector('h3');
        var title = heading && heading.textContent.trim();
        if (title) map.getCanvas().setAttribute('aria-label', ns.t('mapTitle', 'Map') + ns.COLON + title);
        if (opts.nav !== false) map.addControl(ns.navControl(), 'top-right');
        if (opts.globe !== false && maplibregl.GlobeControl) {
            map.addControl(new maplibregl.GlobeControl(), 'top-right');
        }
        return map;
    };

    /**
     * Track a MapLibre map for re-theming. `rebuild` is a zero-arg closure that
     * re-creates the map (with the current basemap + theme colours) into the
     * same container; it is invoked on theme change.
     */
    ns.trackMap = function (map, rebuild) {
        var entry = { map: map, rebuild: rebuild, el: map.getContainer() };
        ns._allMaps.push(entry);
        // A map re-created while its surface is expanded (a light/dark switch)
        // starts with the wheel the fullscreen surface gives it.
        if (entry.el.closest && entry.el.closest('.rv-fullscreen')) stageMap(entry, true);
        map.on('remove', function () {
            ns._allMaps = ns._allMaps.filter(function (entry) { return entry.map !== map; });
        });
        ns.attachMapAttribution(map);
        return map;
    };

    /**
     * Every map popup is made here, so Escape can close it (WCAG 1.4.13: a
     * hover popup has no close button, and a pinned one should not need the
     * pointer). Open popups are tracked through MapLibre's own open / close
     * events, so a popup reused across hovers or toggled by its marker is
     * counted while it shows and dropped when it closes.
     *
     * Give a marker its popup AFTER marker.addTo(map): addTo() starts with
     * remove(), which drops the Enter / Space listener setPopup() attached,
     * and the popup then opens only on a click.
     */
    var openPopups = [];

    // Clearance kept between a popup and the map's edge, and the height of
    // MapLibre's tip (its 10px border triangle), which sits inside the popup
    // container between the content and the point.
    var POPUP_EDGE = 8;
    var POPUP_TIP = 10;

    ns.mapPopup = function (options) {
        // The class goes in through the options: MapLibre builds the popup's
        // element from them on every addTo(), dropping an earlier addClassName().
        options = Object.assign({ padding: POPUP_EDGE }, options);
        options.className = ((options.className || '') + ' rv-popup-fitted').trim();
        var popup = new maplibregl.Popup(options);
        var map = null;
        var refit = function () { fitPopup(popup, map); };

        // Remember the map the popup opens on (a marker opens it through
        // addTo() too), and refit it whenever it opens or its content changes
        // while open: a paged list popup swaps its HTML in place.
        //
        // MapLibre focuses the popup's first control on both, BEFORE anything
        // can fit it, and without preventScroll: a control outside the frame
        // scrolled the map's clipped container, shifting the whole map. So
        // its focus is held back while the popup is placed, and given after
        // the fit, without scrolling. `depth` counts nested calls (setHTML
        // runs through setDOMContent), so only the outermost one focuses.
        var depth = 0;
        function placed(original) {
            return function () {
                var focus = popup.options.focusAfterOpen !== false;
                depth++;
                popup.options.focusAfterOpen = false;
                var result;
                try {
                    result = original.apply(popup, arguments);
                } finally {
                    popup.options.focusAfterOpen = focus;
                    depth--;
                }
                if (depth === 0 && popup.isOpen()) {
                    refit();
                    if (focus) focusFirst(popup);
                }
                return result;
            };
        }
        var addTo = popup.addTo;
        popup.addTo = placed(function (target) {
            map = target;
            return addTo.call(popup, target);
        });
        ['setHTML', 'setDOMContent', 'setText'].forEach(function (name) {
            if (typeof popup[name] === 'function') popup[name] = placed(popup[name]);
        });
        var setLngLat = popup.setLngLat;
        popup.setLngLat = function () {
            var result = setLngLat.apply(popup, arguments);
            if (popup.isOpen()) refit();
            return result;
        };

        popup.on('open', function () {
            if (openPopups.indexOf(popup) === -1) openPopups.push(popup);
            refit();
            if (map) {
                map.on('move', refit);
                map.on('resize', refit);
            }
        });
        popup.on('close', function () {
            openPopups = openPopups.filter(function (p) { return p !== popup; });
            if (map) {
                map.off('move', refit);
                map.off('resize', refit);
            }
        });
        return popup;
    };

    /**
     * Keep an open popup inside its map. MapLibre picks the side of the point
     * a popup opens on from the popup's height, but never shrinks it, and the
     * map clips what overflows: a long list opened mid-map ran off the frame.
     * So the popup is capped to the larger room around its point (above or
     * below; to one side or centred), written as two custom properties the
     * stylesheet turns into max sizes, and MapLibre then re-anchors it into
     * that room (setOffset() re-runs its placement with the same offset).
     */
    function fitPopup(popup, map) {
        var el = popup.getElement();
        if (!el || !map) return;
        var box = map.getContainer();
        var lngLat = popup.getLngLat();
        if (!lngLat) return;
        var pos = map.project(lngLat);
        var width = box.clientWidth;
        var height = box.clientHeight;
        var offset = popupOffset(popup.options.offset);

        var above = pos.y - POPUP_EDGE;
        var below = height - pos.y - POPUP_EDGE;
        var roomY = Math.max(above, below) - offset - POPUP_TIP;

        var left = pos.x - POPUP_EDGE;
        var right = width - pos.x - POPUP_EDGE;
        var roomX = Math.max(2 * Math.min(left, right), Math.max(left, right) - offset);

        // A floor, so a point at the very edge of a tiny map still gets a
        // readable (if scrolling) popup rather than a sliver.
        var y = Math.max(80, Math.floor(roomY)) + 'px';
        var x = Math.max(160, Math.floor(roomX)) + 'px';
        if (el.style.getPropertyValue('--rv-popup-room-y') === y
            && el.style.getPropertyValue('--rv-popup-room-x') === x) return;
        el.style.setProperty('--rv-popup-room-y', y);
        el.style.setProperty('--rv-popup-room-x', x);
        popup.setOffset(popup.options.offset);
    }

    // MapLibre's own list of what a popup focuses first (popup.ts).
    var POPUP_FOCUSABLE = 'a[href], [tabindex]:not([tabindex=\'-1\']), '
        + '[contenteditable]:not([contenteditable=\'false\']), button:not([disabled]), '
        + 'input:not([disabled]), select:not([disabled]), textarea:not([disabled])';

    function focusFirst(popup) {
        var el = popup.getElement();
        var target = el && el.querySelector(POPUP_FOCUSABLE);
        if (target) target.focus({ preventScroll: true });
    }

    /** The largest distance a popup's offset option puts between it and its point. */
    function popupOffset(offset) {
        if (typeof offset === 'number') return Math.abs(offset);
        var values = Array.isArray(offset) ? [offset]
            : (offset && typeof offset === 'object' ? Object.keys(offset).map(function (k) { return offset[k]; }) : []);
        return values.reduce(function (max, v) {
            return Array.isArray(v) ? Math.max(max, Math.abs(v[0] || 0), Math.abs(v[1] || 0)) : max;
        }, 0);
    }

    // Capture phase, so a popup closes before the fullscreen surface it sits
    // in: the first Escape closes the popup, the next one leaves fullscreen.
    // Focus inside a closing popup (its link or close button) returns to the
    // map, not to the top of the page.
    document.addEventListener('keydown', function (ev) {
        if (ev.key !== 'Escape' || ev.defaultPrevented || !openPopups.length) return;
        openPopups.slice().forEach(function (popup) {
            var el = popup.getElement();
            var mapEl = el && el.closest('.maplibregl-map');
            var hadFocus = el && el.contains(document.activeElement);
            popup.remove();
            var canvas = hadFocus && mapEl && mapEl.querySelector('.maplibregl-canvas');
            if (canvas) canvas.focus();
        });
        ev.preventDefault();
    }, true);

    /* ------------------------------------------------------------------ */
    /*  Legend and export                                                  */
    /* ------------------------------------------------------------------ */

    /**
     * Mount a map legend BELOW the map — appended to the enclosing .chart-panel,
     * not absolutely positioned over the basemap — so it never covers countries,
     * markers or their labels. One placement shared by every map chart
     * (choropleth, geographic origins, …) for consistency; the cluster-partner
     * map builds its own toggleable legend the same way. Any stale legend (e.g.
     * from the rebuild a light/dark theme toggle triggers) is removed first so
     * duplicates never stack.
     *
     * @param {HTMLElement} el          the container the map was rendered into
     * @param {string}      innerHtml   legend markup
     * @param {string}     [extraClass] extra class, e.g. 'rv-choropleth-legend'
     * @returns {HTMLElement} the legend element
     */
    ns.mountMapLegend = function (el, innerHtml, extraClass) {
        var panel = el.closest('.chart-panel') || el.parentNode || el;
        var stale = panel.querySelector('.rv-map-legend');
        if (stale) stale.remove();
        var legend = document.createElement('div');
        legend.className = 'rv-map-legend' + (extraClass ? ' ' + extraClass : '');
        // eslint-disable-next-line no-unsanitized/property -- callers pass legend markup built with ns.escapeHtml
        legend.innerHTML = innerHtml;
        // A map with a data table mounts that disclosure first (the toolbar
        // runs before the map loads); the key belongs with the map, above it.
        var table = panel.querySelector(':scope > .rv-data-table');
        if (table) panel.insertBefore(legend, table);
        else panel.appendChild(legend);
        return legend;
    };

    /**
     * A MapLibre map as a PNG data URL, or null when it cannot be read.
     *
     * The map MUST have been created with
     * `canvasContextAttributes: { preserveDrawingBuffer: true }`; without it
     * WebGL is free to discard the buffer after each frame and the canvas reads back
     * blank. Labels come along for free — MapLibre draws them into the same canvas —
     * but DOM overlays (popups, controls, a legend) do not, which matches how the
     * ECharts exports behave.
     */
    ns.mapPng = function (map) {
        try {
            // Force one more frame first: after a filter change the last painted
            // frame can predate it, and the buffer is what we are about to read.
            if (typeof map.redraw === 'function') map.redraw();
            else if (typeof map.triggerRepaint === 'function') map.triggerRepaint();
            return map.getCanvas().toDataURL('image/png');
        } catch (e) {
            console.warn('DreVisualizations: map PNG export failed', e);
            return null;
        }
    };

    /* ------------------------------------------------------------------ */
    /*  Basemap and attribution                                            */
    /* ------------------------------------------------------------------ */

    /**
     * Glyph endpoint for MapLibre text layers. Falls back to the Noto Sans
     * ranges this module ships, so labels render with no third-party request.
     * Every symbol layer must name ns.MAP_LABEL_FONT: a layer without `text-font`
     * asks for MapLibre's default "Open Sans Regular,Arial Unicode MS Regular"
     * stack, which this endpoint does not serve, so its labels silently vanish.
     * The fontstack name is the one the common hosts also serve, so a
     * configured endpoint resolves the same `text-font`.
     */
    ns.MAP_LABEL_FONT = ['Noto Sans Regular'];

    ns.mapGlyphs = function () {
        return String((window.RV_MAP_CONFIG || {}).glyphs || '')
            || ns.moduleAsset('fonts/{fontstack}/{range}.pbf');
    };

    /**
     * Basemap assembled from the country outlines already shipped for the
     * choropleth: land, coastlines and borders with no tile server and no
     * third-party call. This is the default, so maps read as maps out of the
     * box; an administrator can still point the basemap settings at any
     * MapLibre style. Colours resolve from DRE theme tokens, so it follows
     * light/dark like every other surface.
     */
    ns.selfHostedBasemapStyle = function () {
        var dark = ns._darkMode;
        return {
            version: 8,
            name: 'DRE self-hosted basemap',
            glyphs: ns.mapGlyphs(),
            sources: {
                'dre-countries': {
                    type: 'geojson',
                    data: ns.moduleAsset('data/geo/countries.geojson'),
                    attribution: 'Natural Earth'
                }
            },
            layers: [
                {
                    id: 'background', type: 'background',
                    paint: { 'background-color': (dark ? ns.cssColor('--surface-sunken', '#070d0a') : ns.cssColor('--surface-sunken', '#f3f0eb')) }
                },
                {
                    id: 'dre-country-fill', type: 'fill', source: 'dre-countries',
                    paint: { 'fill-color': (dark ? ns.cssColor('--surface', '#0e1612') : ns.cssColor('--surface', '#fdfcf9')) }
                },
                {
                    id: 'dre-country-line', type: 'line', source: 'dre-countries',
                    paint: {
                        'line-color': (dark ? ns.cssColor('--border-strong', '#49534e') : ns.cssColor('--border-strong', '#bfbab3')),
                        'line-width': 0.6
                    }
                },
                {
                    // Placed at each polygon's pole of inaccessibility by MapLibre.
                    // Natural Earth carries no importance rank, so which labels
                    // survive at low zoom is decided by collision alone.
                    id: 'dre-country-label', type: 'symbol', source: 'dre-countries',
                    layout: {
                        'text-field': ['coalesce', ['get', 'NAME_EN'], ['get', 'NAME'], ['get', 'ADMIN']],
                        'text-font': ns.MAP_LABEL_FONT,
                        'text-size': ['interpolate', ['linear'], ['zoom'], 1, 9, 4, 12, 7, 15],
                        'text-max-width': 8,
                        'text-padding': 6
                    },
                    paint: {
                        'text-color': (dark ? ns.cssColor('--ink-light', '#b0aea7') : ns.cssColor('--ink-light', '#5f5650')),
                        'text-halo-color': (dark ? ns.cssColor('--surface', '#0e1612') : ns.cssColor('--surface', '#fdfcf9')),
                        'text-halo-width': 1.2
                    }
                }
            ]
        };
    };

    /**
     * Get the configured basemap style. RV_MAP_CONFIG (DashboardAssets, via
     * Site\BasemapStyle::mapConfig) names a style URL per mode, or none; read
     * with `||`, never `??`, so an empty string can never become a style URL.
     * When the URL is this module's own self-hosted default (`selfHosted`), or
     * there is none, build that basemap here from the LIVE tokens instead —
     * the served document can only carry the theme's fallback colours. Either
     * way maps stay privacy-safe by default: no tile, style or glyph request
     * leaves the Omeka origin.
     */
    ns.getBasemapStyle = function () {
        var config = window.RV_MAP_CONFIG || {};
        if (config.selfHosted) return ns.selfHostedBasemapStyle();
        var configured = ns._darkMode
            ? (config.darkStyle || config.lightStyle)
            : (config.lightStyle || config.darkStyle);
        return configured || ns.selfHostedBasemapStyle();
    };

    /**
     * Suppress MapLibre's construction-time attribution control. A style credits
     * its own sources and MapLibre renders that automatically, so passing the
     * configured text as well printed the same tiles twice in different words
     * ("© OpenStreetMap contributors © CARTO | © CARTO, © OpenStreetMap
     * contributors"). Whether a style credits itself is only knowable once it has
     * loaded, so ns.trackMap() attaches the control then.
     */
    ns.getMapAttributionOptions = function () {
        return false;
    };

    /**
     * Attach exactly one attribution control once the style is loaded. The
     * style's own source credits win; the configured text is the fallback for a
     * style that declares none, which is what makes it a safety net rather than
     * a duplicate. A map with nothing to credit gets no control.
     */
    ns.attachMapAttribution = function (map) {
        var apply = function () {
            if (map._rvAttributionAdded) return; // one control per map, never two
            var sources;
            try {
                sources = (map.getStyle() || {}).sources || {};
            } catch (e) {
                return;
            }
            map._rvAttributionAdded = true;
            var options = { compact: true };
            var credited = Object.keys(sources).some(function (id) {
                return sources[id] && sources[id].attribution;
            });
            if (!credited) {
                var text = String((window.RV_MAP_CONFIG || {}).attribution || '');
                if (!text) return; // nothing to credit — no empty control
                options.customAttribution = ns.escapeHtml(text);
            }
            map.addControl(new maplibregl.AttributionControl(options));
        };
        if (map.isStyleLoaded && map.isStyleLoaded()) {
            apply();
        } else {
            map.once('load', apply);
        }
        return map;
    };

    /* ------------------------------------------------------------------ */
    /*  Country shading                                                    */
    /* ------------------------------------------------------------------ */

    var NAME_PROPS = ['ADMIN', 'NAME', 'NAME_EN', 'NAME_LONG'];

    /**
     * Fetch + cache the shared countries GeoJSON (promise reused across charts).
     * A failed fetch is forgotten, so "Try again" fetches it afresh instead of
     * replaying the cached rejection.
     */
    function loadCountries() {
        if (ns._countriesGeoJSON) return ns._countriesGeoJSON;
        var pending = fetch(ns.moduleAsset('data/geo/countries.geojson'))
            .then(function (r) {
                if (!r.ok) throw new Error('countries.geojson ' + r.status);
                return r.json();
            });
        ns._countriesGeoJSON = pending;
        pending.catch(function () {
            if (ns._countriesGeoJSON === pending) ns._countriesGeoJSON = null;
        });
        return pending;
    }

    /**
     * Five sequential stops (light tint → accent) + a neutral no-data fill. The
     * shared ns.accentRamp, a touch lighter at the low end than a visualMap's so
     * the faintest countries still read against the basemap's land fill.
     */
    function buildRamp() {
        return {
            stops: ns.accentRamp([0.82, 0.62, 0.42, 0.22, 0]), // toward the surface; 0 = full accent
            empty: ns._darkMode ? ns.cssColor('--border-light', '#1e2622') : ns.cssColor('--border-light', '#eae8e3')
        };
    }

    /** Log-spaced breakpoints (5) matching the ramp stops. */
    function buildBreaks(maxCount) {
        var log = Math.log(Math.max(maxCount, 1) + 1);
        return [0, 1, 2, 3, 4].map(function (i) {
            return Math.round(Math.exp(log * i / 4) - 1);
        });
    }

    /** Build a strictly-ascending MapLibre step expression for fill-color. */
    function fillExpression(ramp, breaks) {
        var t = [Math.max(1, breaks[0])];
        for (var i = 1; i < 5; i++) t[i] = Math.max(breaks[i], t[i - 1] + 1);
        return [
            'step', ['get', 'count'],
            ramp.empty,
            t[0], ramp.stops[0],
            t[1], ramp.stops[1],
            t[2], ramp.stops[2],
            t[3], ramp.stops[3],
            t[4], ramp.stops[4]
        ];
    }

    /** Walk Polygon / MultiPolygon rings to extend a LngLatBounds. */
    function extendBounds(bounds, geom) {
        if (!geom) return;
        if (geom.type === 'Polygon') {
            geom.coordinates.forEach(function (ring) {
                ring.forEach(function (c) { bounds.extend([c[0], c[1]]); });
            });
        } else if (geom.type === 'MultiPolygon') {
            geom.coordinates.forEach(function (poly) {
                poly.forEach(function (ring) {
                    ring.forEach(function (c) { bounds.extend([c[0], c[1]]); });
                });
            });
        }
    }

    /** The first name property a GeoJSON feature carries (its display name). */
    function featureName(props) {
        for (var i = 0; i < NAME_PROPS.length; i++) {
            if (typeof props[NAME_PROPS[i]] === 'string') return props[NAME_PROPS[i]];
        }
        return null;
    }

    /**
     * The entry of `byName` (lower-cased country name → value) that a feature's
     * ADMIN / NAME / NAME_EN / NAME_LONG names, or undefined.
     */
    function featureMatch(props, byName) {
        for (var i = 0; i < NAME_PROPS.length; i++) {
            var v = props[NAME_PROPS[i]];
            if (typeof v === 'string' && byName[v.toLowerCase()] !== undefined) return byName[v.toLowerCase()];
        }
        return undefined;
    }

    /**
     * Country shading shared by every MapLibre country map: the cached
     * outlines, the accent ramp with its log-spaced breaks and fill expression,
     * the name join and polygon bounds. The choropleth chart, the publications
     * map (the countries under its city bubbles) and the full-text Places view
     * all shade countries with these, so they read as one map.
     */
    ns.countryShading = {
        load: loadCountries,
        ramp: buildRamp,
        breaks: buildBreaks,
        fill: fillExpression,
        extendBounds: extendBounds,
        featureName: featureName,
        featureMatch: featureMatch
    };

    /**
     * Say under a map that its countries could not be shaded, with a "Try
     * again" that runs `retry`. The basemap and any bubbles still stand, so the
     * message goes beside them; without it the map just looks as if no country
     * had anything. loadCountries forgets a failed download, so a retry fetches
     * the outlines again.
     */
    ns.countryError = function (el, retry) {
        var stale = el._rvCountryError;
        if (stale) stale.remove();
        var message = ns.t('countriesLoadError', 'The countries could not be shaded on this map.');
        var notice = ns.errorNotice(message, function () {
            notice.remove();
            el._rvCountryError = null;
            retry();
        });
        el._rvCountryError = notice;
        if (el.parentNode) el.parentNode.insertBefore(notice, el.nextSibling);
        ns.announce(message);
    };

    /**
     * Name a MapLibre pin after its place, before it joins the map: each is a
     * button that opens a popup, and MapLibre calls every one "Map marker".
     */
    ns.nameMarker = function (marker, name) {
        if (name) marker.getElement().setAttribute('aria-label', String(name));
        return marker;
    };

    /* ------------------------------------------------------------------ */
    /*  Interaction helpers                                                */
    /* ------------------------------------------------------------------ */

    /**
     * Move the `hover` feature-state from one feature of `source` to another,
     * so exactly one feature reads as hovered. Either id may be null (null
     * `next` clears the hover). Returns `next`, to store as the new current id:
     *   hoverId = ns.moveHover(map, SRC, hoverId, f.id);
     */
    ns.moveHover = function (map, source, prev, next) {
        if (prev !== null && prev !== next) map.setFeatureState({ source: source, id: prev }, { hover: false });
        if (next !== null) map.setFeatureState({ source: source, id: next }, { hover: true });
        return next;
    };

    /**
     * Fit a map to a set of points: [lng, lat] pairs or { lon, lat } objects,
     * or anything else through `lngLat(point)` → [lng, lat]. Nothing happens
     * for an empty set, so callers need no guard of their own.
     */
    ns.fitToPoints = function (map, points, options, lngLat) {
        var bounds = new maplibregl.LngLatBounds();
        (points || []).forEach(function (p) {
            bounds.extend(lngLat ? lngLat(p) : (Array.isArray(p) ? p : [p.lon, p.lat]));
        });
        if (!bounds.isEmpty()) map.fitBounds(bounds, options);
        return bounds;
    };
})();
