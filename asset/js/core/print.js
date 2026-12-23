/**
 * Dashboard core: printing. A page shows its charts and maps as the reader
 * nears them, and paper has no nearing: what had not loaded printed as
 * "Loading…", and every map printed blank.
 *
 *  - Ctrl+P (⌘P) loads what is missing first, then opens the print dialog.
 *  - The browser's own menu cannot be held back: the page is laid out for paper
 *    as soon as `beforeprint` returns. What was not there by then says so.
 *  - Either way, each map is copied to a plain picture for the sheet.
 *  - Paper is light. The theme's print sheet turns the page light, which no
 *    canvas hears of: a dark page's charts printed pale text on white. They are
 *    drawn in light colours for the sheet, and dark again afterwards. Maps keep
 *    the screen's colours: they carry their own ground, so they stay readable.
 *
 * Source file of the generated asset/js/dashboard-core.js (see base.js).
 */
(function () {
    'use strict';

    var ns = window.RV = window.RV || {};

    var TICK = 150;          // ms between two looks at what is still loading
    var QUIET = 4;           // looks in a row with nothing loading: labels have faded in, words are laid out
    var LIMIT = 30000;       // ms before printing with whatever is there

    /* ------------------------------------------------------------------ */
    /*  What is still loading                                              */
    /* ------------------------------------------------------------------ */

    // Every block downloads through these two, so counting them covers the
    // blocks that stay hidden and silent until they have something to show.
    var inFlight = 0;
    ['fetchDataJson', 'ensureLibs'].forEach(function (name) {
        var original = ns[name];
        if (typeof original !== 'function') return;
        ns[name] = function () {
            var result = original.apply(this, arguments);
            if (result && typeof result.then === 'function') {
                inFlight++;
                var done = function () { inFlight--; };
                result.then(done, done);
            }
            return result;
        };
    });

    /** Rendered, and not inside a closed section: only that reaches the sheet. */
    function shown(el) {
        if (!el || !el.isConnected) return false;
        return typeof el.checkVisibility === 'function' ? el.checkVisibility() : el.getClientRects().length > 0;
    }

    function shownMaps() {
        return ns._liveMaps.filter(function (entry) { return shown(entry.map.getContainer()); });
    }

    function mapSettled(entry) {
        try {
            return entry.ready && entry.map.areTilesLoaded();
        } catch (e) {
            return true; // removed meanwhile
        }
    }

    /** Blocks still waiting for the viewport, that would reach the sheet. */
    function waitingMounts() {
        return ns._waitingMounts.filter(function (mount) { return shown(mount.target); });
    }

    /** Pictures the browser puts off until they are near: a long gallery printed empty frames. */
    function missingImages() {
        return Array.prototype.filter.call(document.querySelectorAll('img[loading="lazy"], img[data-rv-print]'),
            function (img) { return !img.complete && shown(img); });
    }

    function pending() {
        return inFlight > 0 || missingImages().length > 0 || waitingMounts().length > 0 || shownMaps().some(function (entry) { return !mapSettled(entry); })
            || (ns.hasWaitingPanels ? ns.hasWaitingPanels() : false);
    }

    /** Start every block and panel that waits for the viewport, without entrance animations. */
    function startEverything() {
        ns._still = true;
        try {
            waitingMounts().forEach(function (mount) { mount.start(); });
            if (ns.buildWaitingPanels) ns.buildWaitingPanels();
            missingImages().forEach(function (img) {
                img.setAttribute('data-rv-print', ''); // still counted once it is no longer lazy
                img.loading = 'eager';
            });
        } finally {
            ns._still = preparing;
        }
    }

    /* ------------------------------------------------------------------ */
    /*  Ctrl+P: load, then print                                           */
    /* ------------------------------------------------------------------ */

    var preparing = false;

    /** Resolves once everything the sheet would show has loaded, or after LIMIT. */
    ns.prepareForPrint = function () {
        preparing = true;
        var started = Date.now();
        var quiet = 0;
        return new Promise(function (resolve) {
            (function look() {
                // Each round can uncover more: a dashboard's data brings its panels.
                startEverything();
                quiet = pending() ? 0 : quiet + 1;
                if (preparing && quiet < QUIET && Date.now() - started < LIMIT) {
                    setTimeout(look, TICK);
                    return;
                }
                preparing = false;
                ns._still = false;
                resolve();
            })();
        });
    };

    function isPrintKey(event) {
        if (event.defaultPrevented || event.altKey || event.shiftKey) return false;
        // One of the two, never both: ⌘P on a Mac, Ctrl+P elsewhere.
        return event.ctrlKey !== event.metaKey && String(event.key).toLowerCase() === 'p';
    }

    document.addEventListener('keydown', function (event) {
        // Pressed again while loading: the reader would rather print now.
        if (!isPrintKey(event) || preparing || !pending()) return;
        event.preventDefault();
        var message = ns.t('printPreparing', 'Loading the whole page for printing… Press the keys again to print it as it is.');
        var notice = ns.el('p', 'rv-print-notice', message);
        notice.setAttribute('aria-hidden', 'true'); // spoken by ns.announce
        document.body.appendChild(notice);
        ns.announce(message);
        var printed = false;
        var onPrint = function () { printed = true; preparing = false; };
        window.addEventListener('beforeprint', onPrint);
        ns.prepareForPrint().then(function () {
            window.removeEventListener('beforeprint', onPrint);
            notice.remove();
            if (!printed) window.print();
        });
    });

    /* ------------------------------------------------------------------ */
    /*  The sheet                                                          */
    /* ------------------------------------------------------------------ */

    var additions = [];
    function add(parent, node) {
        parent.appendChild(node);
        additions.push(node);
    }

    function notLoaded(parent) {
        add(parent, ns.el('p', 'rv-print-note', ns.t('printNotLoaded',
            'This part had not loaded when the page was printed. Scroll down to it before printing, or print with Ctrl+P (⌘P on a Mac).')));
    }

    var PIN_ABOVE = 14;      // px MapLibre lifts its own pin, so that the tip is on the point

    /**
     * WebGL drops a frame once it is on screen, so a map's canvas has nothing
     * left to print. Draw one more frame and copy it at once, into a canvas
     * that keeps it and that CSS can scale to the sheet. Pins are elements over
     * the map: their copies are placed in percentages, so they move along. What
     * is placed is the point they mark, not their box, which keeps its size.
     */
    function mapPicture(map) {
        var box = map.getContainer();
        var width = box.clientWidth;
        var height = box.clientHeight;
        map.redraw();
        var source = map.getCanvas();
        var picture = document.createElement('canvas');
        picture.width = source.width;
        picture.height = source.height;
        picture.getContext('2d').drawImage(source, 0, 0);

        var frame = ns.el('div', 'rv-print-map');
        frame.style.maxWidth = width + 'px';
        frame.appendChild(picture);
        var origin = box.getBoundingClientRect();
        box.querySelectorAll('.maplibregl-marker').forEach(function (marker) {
            var rect = marker.getBoundingClientRect();
            var lift = marker.querySelector(':scope > svg[viewBox="0 0 27 41"]') ? PIN_ABOVE : 0;
            var x = rect.left + rect.width / 2 - origin.left;
            var y = rect.top + rect.height / 2 + lift - origin.top;
            if (x < 0 || y < 0 || x > width || y > height) return;
            var pin = marker.cloneNode(true);
            pin.removeAttribute('id');
            pin.style.position = 'absolute';
            pin.style.left = (100 * x / width) + '%';
            pin.style.top = (100 * y / height) + '%';
            pin.style.transform = 'translate(-50%, calc(-50% - ' + lift + 'px))';
            frame.appendChild(pin);
        });
        return frame;
    }

    /** The map's credit: its control is hidden on paper, the obligation is not. */
    function mapCredit(map) {
        var credit = map.getContainer().querySelector('.maplibregl-ctrl-attrib-inner');
        return credit ? credit.textContent.trim() : '';
    }

    var chartsOnPaper = false;

    /** Draw every chart and canvas graph in light colours, at once and without motion. */
    function chartsForPaper() {
        if (chartsOnPaper || !ns.isDark()) return;
        chartsOnPaper = true;
        ns._still = true;
        try {
            ns.inLightMode(function () { ns.refresh({ keepMaps: true }); });
        } finally {
            ns._still = preparing;
        }
        // ECharts draws in the next frame, which the sheet does not wait for.
        ns._allCharts.forEach(function (chart) {
            if (chart.isDisposed()) return; // replaced by the refresh above
            try {
                var canvas = chart.getZr();
                canvas.storage.traverse(function (shape) { shape.stopAnimation(null, true); });
                canvas.flush();
            } catch (error) {
                console.warn('DreVisualizations: chart not redrawn for print', error);
            }
        });
    }

    function dressForPrint() {
        clearAdditions();
        startEverything();
        chartsForPaper();
        shownMaps().forEach(function (entry) {
            var box = entry.map.getContainer();
            try {
                if (entry.ready) {
                    add(box, mapPicture(entry.map));
                    var credit = mapCredit(entry.map);
                    if (credit) add(box, ns.el('p', 'rv-print-credit', credit));
                } else {
                    notLoaded(box);
                }
                box.classList.add('rv-map-printed');
            } catch (error) {
                console.warn('DreVisualizations: map not printed', error);
            }
        });
        // The spinner is what every block shows until it has something else to.
        document.querySelectorAll('.rv-async-loading').forEach(function (spinner) {
            if (shown(spinner.parentNode)) notLoaded(spinner.parentNode);
        });
    }

    function undress() {
        clearAdditions();
        if (!chartsOnPaper) return;
        chartsOnPaper = false;
        ns.refresh({ keepMaps: true });
    }

    function clearAdditions() {
        additions.forEach(function (node) { node.remove(); });
        additions = [];
        document.querySelectorAll('.rv-map-printed').forEach(function (box) { box.classList.remove('rv-map-printed'); });
    }

    window.addEventListener('beforeprint', dressForPrint);
    window.addEventListener('afterprint', undress);
})();
