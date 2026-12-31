/**
 * Photo Browsing engine — masonry / map / timeline browsers + lightbox, plus a
 * journal-issue grouping mode with a table-of-contents modal.
 *
 * Surface-agnostic: it hydrates every `.photo-browse-container` on the page from
 * the JSON payload the PhotoBrowse block server-renders (id/title/url/thumb/full/
 * year/date/place/lat/lon — and, for featured collections, creator and journal
 * volume/issue/pages). No precompute, no chart builders.
 *
 *   - masonry: responsive columns of carded tiles (cover + title + date/place
 *     chips), read and tabbed through row by row. Cards reserve their box (muted frame, 4:3
 *     placeholder that settles to the image's natural ratio on load) and fade
 *     the image in, so nothing flashes or reflows as lazy images stream in;
 *     they also reveal-on-scroll via ns.revealOnScroll.
 *   - `data-grouping="issue"`: tiles become journal issues (Vol. N No. M), and
 *     clicking opens a table-of-contents modal listing the issue's articles.
 *   - map: clustered MapLibre, lazy-loaded the first time the Map tab is opened.
 *   - similarity ("By content"): the collection's full-text map, when the block
 *     renders one (script.photo-content-map), drawn by item-set-content-map.js;
 *     words and places, from the same export, by item-set-content-extras.js.
 *     A page opened at #content-<id> starts on "By content" with that article
 *     selected (the link under an article's "Closest in content" list).
 *
 * THEMING — follows the DRE theme via the --rv-* tokens (masonry/timeline/TOC are
 * pure DOM) and ns.cssColor / ns.trackMap (the map).
 */
(function () {
    'use strict';

    var ns = window.RV = window.RV || {};
    var escapeHtml = ns.escapeHtml;

    /* ------------------------------------------------------------------ */
    /*  Small inline-SVG icons (lucide, MIT)                               */
    /* ------------------------------------------------------------------ */

    function svg(inner, cls) {
        return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none"'
            + ' stroke="currentColor" stroke-width="2" stroke-linecap="round"'
            + ' stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>';
    }
    var ICON = {
        calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/><path d="M8 2v4"/><path d="M16 2v4"/>',
        pin: ns.ICONS.pin,
        book: ns.ICONS.book,
        arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
        external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
        chevronLeft: '<path d="m15 18-6-6 6-6"/>',
        chevronRight: '<path d="m9 18 6-6-6-6"/>',
        close: ns.ICONS.close
    };

    /* ------------------------------------------------------------------ */
    /*  Per-container setup                                                 */
    /* ------------------------------------------------------------------ */

    var containerCount = 0;   // unique tab and panel ids per gallery on the page

    /**
     * The view switcher as WAI-ARIA tabs (APG, automatic activation): one tab
     * stop, the selected tab; Arrow keys move between tabs, wrapping, Home
     * and End go to the first and last, and moving activates. The stage is
     * the one tab panel every view is drawn into, named by the selected tab.
     */
    function setupTabs(buttons, stage, activate) {
        var uid = 'rv-photo-views-' + (++containerCount);
        if (!stage.id) stage.id = uid + '-panel';
        stage.setAttribute('role', 'tabpanel');
        buttons.forEach(function (b, i) {
            if (!b.id) b.id = uid + '-tab-' + i;
            b.setAttribute('aria-controls', stage.id);
            b.addEventListener('click', function () { activate(b.dataset.view); });
            b.addEventListener('keydown', function (e) {
                var last = buttons.length - 1;
                var next = e.key === 'ArrowRight' ? (i === last ? 0 : i + 1)
                    : e.key === 'ArrowLeft' ? (i === 0 ? last : i - 1)
                        : e.key === 'Home' ? 0
                            : e.key === 'End' ? last : -1;
                if (next < 0) return;
                e.preventDefault();
                buttons[next].focus();
                activate(buttons[next].dataset.view);
            });
        });
    }

    /** Mark the tab of `name` selected, the only one in the tab order. */
    function selectTab(buttons, stage, name) {
        var any = false;
        buttons.forEach(function (b) {
            var on = b.dataset.view === name;
            any = any || on;
            b.classList.toggle('is-active', on);
            b.setAttribute('aria-selected', on ? 'true' : 'false');
            b.tabIndex = on ? 0 : -1;
            if (on && b.id) stage.setAttribute('aria-labelledby', b.id);
        });
        // A view with no tab of its own still leaves the tab list reachable.
        if (!any && buttons.length) buttons[0].tabIndex = 0;
    }

    function setupContainer(container) {
        var dataEl = container.querySelector('script.photo-data');
        var stage = container.querySelector('.photo-browse-stage');
        if (!dataEl || !stage) return;
        // The country outlines and the basemap's fonts are found from the Omeka
        // base path, which no dashboard has set on this page.
        if (!ns.basePath) ns.basePath = stage.getAttribute('data-base-path') || '';
        // The stage's status node and busy state (core/async.js).
        var state = ns.asyncState(stage);
        var photos;
        try {
            photos = JSON.parse(dataEl.textContent || '[]');
        } catch (e) {
            console.error('DreVisualizations photo-browse:', e);
            state.error(ns.t('visualizationLoadError', 'The visualisation could not be loaded.'));
            return;
        }
        if (!photos.length) {
            state.empty(ns.t('photoNone', 'There are no images to show.'));
            return;
        }

        var buttons = Array.prototype.slice.call(container.querySelectorAll('.photo-view-btn'));
        var defaultView = container.dataset.defaultView || 'masonry';
        var grouping = container.dataset.grouping || 'photo';

        var lightbox = makeLightbox(container, photos);
        var toc = grouping === 'issue' ? makeTocModal(container) : null;
        var views = {};   // name -> { el, built }
        var contentEl = container.querySelector('script.photo-content-map');
        var contentData;   // parsed once, on first use
        function content() {
            if (contentData === undefined) {
                try {
                    contentData = contentEl ? JSON.parse(contentEl.textContent || 'null') : null;
                } catch (e) {
                    console.error('DreVisualizations content map:', e);
                    contentData = null;
                }
            }
            return contentData;
        }
        var linked = /^#content-(\d+)$/.exec(window.location.hash || '');
        var selectId = linked && buttons.some(function (b) { return b.dataset.view === 'similarity'; }) ? Number(linked[1]) : null;
        if (selectId) defaultView = 'similarity';

        ['masonry', 'map', 'timeline', 'similarity', 'words', 'places'].forEach(function (name) {
            views[name] = { el: null, built: false };
        });

        function showView(name) {
            if (!views[name]) name = 'masonry';

            selectTab(buttons, stage, name);

            // Build on first use.
            if (!views[name].built) {
                if (name === 'map') {
                    buildMap(views[name], photos, lightbox, stage);
                } else if (name === 'similarity' || name === 'places') {
                    buildContent(name, views[name], photos, content(), stage, selectId);
                } else if (name === 'words') {
                    buildWords(views[name], container.dataset.contentWords || '', stage);
                } else if (name === 'timeline') {
                    views[name].el = buildTimeline(photos, lightbox, grouping, toc);
                    views[name].built = true;
                } else {
                    views[name].el = buildMasonry(photos, lightbox, grouping, toc, stage);
                    views[name].built = true;
                }
            }

            clearLoading(stage);
            Array.prototype.slice.call(stage.children).forEach(function (c) {
                if (c.classList && c.classList.contains('photo-view')) c.hidden = true;
            });
            if (views[name].el) {
                if (views[name].el.parentNode !== stage) stage.appendChild(views[name].el);
                views[name].el.hidden = false;
            }
            if (name === 'map' && views.map._map) {
                requestAnimationFrame(function () { try { views.map._map.resize(); } catch (e) {} });
            }
            // A chart drawn while its view was hidden has no size until resized.
            (views[name]._charts || []).forEach(function (chart) {
                requestAnimationFrame(function () { try { chart.resize(); } catch (e) {} });
            });
        }

        if (buttons.length) setupTabs(buttons, stage, showView);

        showView(defaultView);
        state.ready();
        if (selectId) container.scrollIntoView({ block: 'start' });
    }

    /**
     * The "By content" or "Places" view, or an error in its place when the
     * payload or its script is missing.
     */
    function buildContent(name, slot, photos, data, stage, selectId) {
        var build = name === 'places' ? ns.buildContentPlaces : ns.buildContentMap;
        if (data && typeof build === 'function') {
            build(slot, photos, data, stage, selectId);
            return;
        }
        viewError(slot);
    }

    /** The "Words" view, which fetches its own counts. */
    function buildWords(slot, url, stage) {
        if (url && typeof ns.buildContentWords === 'function') {
            ns.buildContentWords(slot, url, stage);
            return;
        }
        viewError(slot);
    }

    function viewError(slot) {
        var view = document.createElement('div');
        view.className = 'photo-view';
        view.appendChild(ns.errorNotice(ns.t('visualizationLoadError', 'The visualisation could not be loaded.')));
        slot.el = view;
        slot.built = true;
    }

    function clearLoading(stage) {
        // The stage's own, not one a view shows while its library loads.
        Array.prototype.slice.call(stage.children).forEach(function (child) {
            if (child.classList.contains('rv-loading')) child.remove();
        });
    }

    /* ------------------------------------------------------------------ */
    /*  Masonry view (responsive columns, in reading order)                */
    /* ------------------------------------------------------------------ */

    function columnsForWidth(w) {
        if (w >= 1440) return 5;
        if (w >= 1024) return 4;
        if (w >= 640) return 3;
        return 2;
    }

    function buildMasonry(photos, lightbox, grouping, toc, stage) {
        var view = document.createElement('div');
        view.className = 'photo-view photo-masonry';

        // Build the card nodes ONCE; a resize only changes where they sit, so
        // loaded images are never re-fetched (no re-flash).
        var cards;
        if (grouping === 'issue') {
            cards = buildIssueCards(photos, toc);
        } else {
            cards = photos.map(function (p, i) { return makeCard(p, i, lightbox); });
        }

        // One list of cards, each given its column: Tab and a screen reader then
        // go across the rows, as the eye does. (Column elements would have made
        // them go down one column after the other.) The grid's rows are thin
        // lines, and a card spans as many as it is tall.
        cards.forEach(function (card) { view.appendChild(card); });

        var currentCols = 0;
        function layout() {
            var w = view.clientWidth || (stage && stage.clientWidth) || window.innerWidth || 1024;
            var n = columnsForWidth(w);
            if (n === currentCols) return;
            currentCols = n;
            view.style.setProperty('--rv-masonry-columns', String(n));
            cards.forEach(function (card, i) { card.style.setProperty('--rv-masonry-column', String(i % n + 1)); });
        }
        function cardHeight(card) {
            // The parts, not the card: it is stretched over the rows it spans.
            var height = 2;   // its border
            for (var i = 0; i < card.children.length; i++) height += card.children[i].offsetHeight;
            return height;
        }
        layout();

        // The stage (always in the DOM) fixes the number of columns; a card's
        // parts change height with it, and when an image settles to its ratio.
        new ResizeObserver(layout).observe(stage || view);
        var sizes = new ResizeObserver(function (entries) {
            // Every height first, then every span: a span written between two
            // reads has the browser lay the page out again for each card, 1.5
            // seconds of it for a project of 403 photographs on a phone.
            var resized = Array.from(new Set(entries.map(function (entry) { return entry.target.parentNode; })));
            var heights = resized.map(cardHeight);
            resized.forEach(function (card, i) {
                if (heights[i] > 2) card.style.setProperty('--rv-masonry-span', String(masonrySpan(heights[i])));
            });
        });
        cards.forEach(function (card) {
            Array.prototype.forEach.call(card.children, function (part) { sizes.observe(part); });
        });
        return view;
    }

    var MASONRY_ROW = 8;    // .photo-masonry grid-auto-rows, in pixels
    var MASONRY_GAP = 16;   // its cards' bottom margin

    /** The grid rows a card of this height takes, the gap under it included. */
    function masonrySpan(height) {
        return Math.ceil((height + MASONRY_GAP) / MASONRY_ROW);
    }

    /** A clickable carded tile (cover + title + date/place chips) for masonry. */
    function makeCard(p, index, lightbox) {
        var card = document.createElement('button');
        card.type = 'button';
        card.className = 'photo-card';
        card.setAttribute('data-print', '');   // the photo is the content: it prints
        card.title = p.title || '';

        card.appendChild(makeFrame(p, true));

        var body = document.createElement('div');
        body.className = 'photo-card-body';

        var title = document.createElement('h3');
        title.className = 'photo-card-title';
        title.textContent = p.title || '';
        body.appendChild(title);

        var chips = [];
        if (p.year) chips.push(chip(ICON.calendar, p.year));
        if (p.place) chips.push(chip(ICON.pin, p.place));
        if (chips.length) {
            var meta = document.createElement('div');
            meta.className = 'photo-card-meta';
            chips.forEach(function (c) { meta.appendChild(c); });
            body.appendChild(meta);
        }
        card.appendChild(body);

        card.addEventListener('click', function () { lightbox.open(index); });
        if (ns.revealOnScroll) ns.revealOnScroll(card, { delay: (index % 8) * 25 });
        return card;
    }

    /**
     * The image frame: a muted, box-reserving container that settles from a 4:3
     * placeholder to the image's natural ratio on load and fades the image in —
     * the combination that kills the "flash / reflow as it loads" problem.
     * `settle=false` (timeline) keeps a fixed-height frame (CSS controls it).
     */
    function makeFrame(p, settle) {
        var frame = document.createElement('div');
        frame.className = 'photo-card-frame';
        if (settle) frame.style.aspectRatio = '4 / 3';

        var img = document.createElement('img');
        img.className = 'photo-card-img';
        img.loading = 'lazy';
        img.decoding = 'async';
        img.alt = p.title || '';
        img.addEventListener('error', function () { frame.classList.add('is-broken'); });
        img.addEventListener('load', function () {
            if (settle && img.naturalWidth > 0 && img.naturalHeight > 0) {
                frame.style.aspectRatio = img.naturalWidth + ' / ' + img.naturalHeight;
            }
            img.classList.add('is-loaded');
        });
        img.src = p.thumb;
        frame.appendChild(img);
        return frame;
    }

    function chip(iconInner, label) {
        var span = document.createElement('span');
        span.className = 'photo-card-chip';
        // eslint-disable-next-line no-unsanitized/property -- module-authored icon
        span.innerHTML = svg(iconInner, 'photo-chip-icon');
        span.appendChild(document.createTextNode(' ' + label));
        return span;
    }

    /* ------------------------------------------------------------------ */
    /*  Issue grouping (journal collections, e.g. ILAM)                    */
    /* ------------------------------------------------------------------ */

    /** "Vol. N No. M" for an issue group, in the page's language. */
    function issueCaption(g) {
        return ns.fill(ns.t('issueCaption', 'Vol. {volume} No. {issue}'), { volume: g.volume, issue: g.issue });
    }

    /**
     * Group photos by volume.issue into labelled issue groups (in first-seen
     * order). Shared by the masonry issue cards and the timeline so the two never
     * disagree on an issue's membership, year or label. Each group carries a
     * `.label` of "Vol. N No. M (year)" (the TOC modal title).
     */
    function collectIssues(photos) {
        var groups = {};
        var order = [];
        photos.forEach(function (p) {
            if (p.volume == null || p.issue == null) return;
            var key = p.volume + '.' + p.issue;
            if (!groups[key]) {
                groups[key] = { volume: p.volume, issue: p.issue, year: p.year || null, items: [] };
                order.push(key);
            }
            var g = groups[key];
            g.items.push(p);
            if (g.year == null && p.year != null) g.year = p.year;
        });
        return order.map(function (key) {
            var g = groups[key];
            g.label = issueCaption(g) + (g.year ? ' (' + g.year + ')' : '');
            return g;
        });
    }

    /** Group photos by volume.issue, in reading order, into card nodes. */
    function buildIssueCards(photos, toc) {
        var groups = collectIssues(photos).sort(function (a, b) {
            return a.volume - b.volume || a.issue - b.issue;
        });
        return groups.map(function (g, i) { return makeIssueCard(g, i, toc); });
    }

    function makeIssueCard(group, index, toc) {
        var rep = group.items[0] || {};
        var card = document.createElement('button');
        card.type = 'button';
        card.className = 'photo-card photo-issue-card';
        card.setAttribute('data-print', '');
        card.title = group.label;

        card.appendChild(makeFrame(rep, true));

        var body = document.createElement('div');
        body.className = 'photo-card-body';
        var title = document.createElement('h3');
        title.className = 'photo-card-title';
        title.textContent = group.label;
        body.appendChild(title);
        var sub = document.createElement('p');
        sub.className = 'photo-card-subtitle';
        sub.textContent = ns.plural(group.items.length, 'article', 'article', 'articles', true);
        body.appendChild(sub);
        card.appendChild(body);

        card.addEventListener('click', function () { if (toc) toc.open(group); });
        if (ns.revealOnScroll) ns.revealOnScroll(card, { delay: (index % 8) * 25 });
        return card;
    }

    /** First page number in a "95-118" range (for TOC ordering); else +∞. */
    function startPage(pages) {
        if (!pages) return Number.POSITIVE_INFINITY;
        var n = parseInt(String(pages).split(/[–-]/)[0], 10);
        return isFinite(n) ? n : Number.POSITIVE_INFINITY;
    }

    /**
     * Keep Tab / Shift+Tab inside an open modal dialog. Call from a keydown
     * handler; returns true when it moved focus.
     */
    function trapTab(dialog, e) {
        if (e.key !== 'Tab' || dialog.hidden) return false;
        var focusable = Array.prototype.filter.call(dialog.querySelectorAll(
            'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        ), function (el) { return el.offsetParent !== null || el === document.activeElement; });
        if (!focusable.length) return false;
        var first = focusable[0], last = focusable[focusable.length - 1];
        if (e.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
            e.preventDefault();
            last.focus();
            return true;
        }
        if (!e.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
            e.preventDefault();
            first.focus();
            return true;
        }
        return false;
    }

    var dialogIds = 0;

    /* ------------------------------------------------------------------ */
    /*  Issue table-of-contents modal                                      */
    /* ------------------------------------------------------------------ */

    function makeTocModal(container) {
        var box = document.createElement('div');
        var titleId = 'photo-toc-title-' + (++dialogIds);
        box.className = 'photo-toc';
        box.setAttribute('role', 'dialog');
        box.setAttribute('aria-modal', 'true');
        box.setAttribute('aria-labelledby', titleId);
        box.hidden = true;
        // eslint-disable-next-line no-unsanitized/property -- module-authored dialog frame; escaped aria labels
        box.innerHTML =
            '<div class="photo-toc-backdrop" data-close="1"></div>' +
            '<div class="photo-toc-frame">' +
                '<button type="button" class="photo-toc-close" data-close="1" aria-label="' + escapeHtml(ns.t('close', 'Close')) + '">✕</button>' +
                '<aside class="photo-toc-cover"><img alt=""></aside>' +
                '<section class="photo-toc-body">' +
                    '<header class="photo-toc-header">' +
                        '<p class="photo-toc-eyebrow">' + svg(ICON.book, 'photo-toc-eyebrow-icon') + ' '
                            + escapeHtml(ns.t('tableOfContents', 'Table of contents')) + '</p>' +
                        '<h3 class="photo-toc-title" id="' + titleId + '"></h3>' +
                        '<p class="photo-toc-count"></p>' +
                    '</header>' +
                    '<ol class="photo-toc-list"></ol>' +
                '</section>' +
            '</div>';
        container.appendChild(box);

        var coverImg = box.querySelector('.photo-toc-cover img');
        var titleEl = box.querySelector('.photo-toc-title');
        var countEl = box.querySelector('.photo-toc-count');
        var listEl = box.querySelector('.photo-toc-list');
        var closeBtn = box.querySelector('.photo-toc-close');
        var opener = null; // focus returns here on close

        function open(group) {
            opener = document.activeElement;
            var rep = group.items[0] || {};
            coverImg.src = rep.thumb || '';
            coverImg.alt = group.label || '';
            titleEl.textContent = group.label || ns.t('tableOfContents', 'Table of contents');
            countEl.textContent = ns.plural(group.items.length, 'articleInIssue',
                'article in this issue.', 'articles in this issue.', true);

            var items = group.items.slice().sort(function (a, b) {
                var pa = startPage(a.pages), pb = startPage(b.pages);
                if (pa !== pb) return pa - pb;
                return (a.title || '').localeCompare(b.title || '');
            });

            listEl.textContent = '';
            items.forEach(function (it) {
                var li = document.createElement('li');
                li.className = 'photo-toc-item';

                var a = document.createElement('a');
                a.className = 'photo-toc-item-link';
                a.href = it.url || '#';

                var main = document.createElement('div');
                main.className = 'photo-toc-item-main';
                var t = document.createElement('p');
                t.className = 'photo-toc-item-title';
                t.textContent = it.title || ns.t('untitled', 'Untitled');
                main.appendChild(t);
                if (it.creator) {
                    var c = document.createElement('p');
                    c.className = 'photo-toc-item-creator';
                    c.textContent = it.creator;
                    main.appendChild(c);
                }
                a.appendChild(main);

                var metaWrap = document.createElement('div');
                metaWrap.className = 'photo-toc-item-meta';
                if (it.pages) {
                    var pg = document.createElement('span');
                    pg.className = 'photo-toc-item-pages';
                    pg.textContent = ns.t('pagesAbbr', 'pp.') + ' ' + it.pages;
                    metaWrap.appendChild(pg);
                }
                var arr = document.createElement('span');
                arr.className = 'photo-toc-item-arrow';
                // eslint-disable-next-line no-unsanitized/property -- module-authored icon
                arr.innerHTML = svg(ICON.arrow);
                metaWrap.appendChild(arr);
                a.appendChild(metaWrap);

                li.appendChild(a);
                listEl.appendChild(li);
            });

            box.hidden = false;
            document.body.classList.add('photo-lightbox-open');
            closeBtn.focus();
        }

        function close() {
            if (box.hidden) return;
            box.hidden = true;
            document.body.classList.remove('photo-lightbox-open');
            if (opener && typeof opener.focus === 'function') {
                try { opener.focus(); } catch (e) { /* opener gone */ }
            }
            opener = null;
        }

        box.addEventListener('click', function (e) {
            if (e.target.closest('[data-close]')) close();
        });
        document.addEventListener('keydown', function (e) {
            if (box.hidden) return;
            if (e.key === 'Escape') close();
            else trapTab(box, e);
        });

        return { open: open, close: close };
    }

    /* ------------------------------------------------------------------ */
    /*  Timeline view (chronological grid that fills the width)            */
    /* ------------------------------------------------------------------ */

    /** Sort key that pushes undated units to the end. */
    function yearKey(y) { return y == null ? Number.POSITIVE_INFINITY : y; }

    /**
     * A chronological grid that FILLS the container width (responsive auto-fill
     * columns) rather than a thin horizontal strip — so a collection with few
     * years no longer leaves most of the row blank. Each unit is a photo, or —
     * for an issue-grouped collection (ILAM) — one journal issue (its cover +
     * "Vol. N No. M", click opens the issue's table of contents).
     *
     * The year is shown as a tick above the first cell of each year; a collection
     * confined to a single year shows ONE year header instead (no per-cell ticks),
     * so nothing is repeated.
     */
    function buildTimeline(photos, lightbox, grouping, toc) {
        var view = document.createElement('div');
        view.className = 'photo-view photo-timeline';
        if (grouping === 'issue') view.classList.add('is-issues');

        // Units to place on the timeline: issues for an issue collection, else the
        // photos themselves. Each keeps a year, a representative image (`rep`), an
        // optional caption, and what to open on click.
        var units;
        if (grouping === 'issue') {
            units = collectIssues(photos).map(function (g) {
                return {
                    year: g.year,
                    rep: g.items[0] || {},
                    caption: issueCaption(g),
                    title: g.label,
                    onOpen: function () { if (toc) toc.open(g); }
                };
            });
        } else {
            units = photos.map(function (p, i) {
                return {
                    year: p.year,
                    rep: p,
                    caption: null,
                    title: p.title || '',
                    onOpen: function () { lightbox.open(i); }
                };
            });
        }
        units.sort(function (a, b) { return yearKey(a.year) - yearKey(b.year); });

        // One distinct year (the common case: a collection all from the same year)
        // reads better as a single header above a plain grid than as a tick
        // repeated over every cell.
        var distinctYears = {};
        units.forEach(function (u) { if (u.year != null) distinctYears[u.year] = true; });
        var singleYear = Object.keys(distinctYears).length <= 1;

        if (singleYear) {
            view.classList.add('is-single-year');
            var soloYear = null;
            units.some(function (u) { if (u.year != null) { soloYear = u.year; return true; } });
            var solo = document.createElement('div');
            solo.className = 'photo-timeline-solo';
            solo.textContent = soloYear != null ? String(soloYear) : ns.t('undated', 'Undated');
            view.appendChild(solo);
        }

        var grid = document.createElement('div');
        grid.className = 'photo-timeline-grid';
        var prevYear = null;
        units.forEach(function (u) {
            var cell = document.createElement('div');
            cell.className = 'photo-timeline-cell';

            // Year tick above the first cell of each year; continuation cells keep
            // an empty head of the same height so the covers stay row-aligned.
            if (!singleYear) {
                var head = document.createElement('div');
                head.className = 'photo-timeline-head';
                if (u.year !== prevYear) {
                    head.classList.add('is-year');
                    var y = document.createElement('span');
                    y.className = 'photo-timeline-y';
                    y.textContent = u.year != null ? String(u.year) : ns.t('undated', 'Undated');
                    head.appendChild(y);
                }
                prevYear = u.year;
                cell.appendChild(head);
            }

            var thumb = document.createElement('button');
            thumb.type = 'button';
            thumb.className = 'photo-timeline-thumb';
            thumb.setAttribute('data-print', '');
            thumb.title = u.title;
            thumb.appendChild(makeFrame(u.rep, false));
            thumb.addEventListener('click', u.onOpen);
            cell.appendChild(thumb);

            if (u.caption) {
                var cap = document.createElement('div');
                cap.className = 'photo-timeline-cap';
                cap.textContent = u.caption;
                cell.appendChild(cap);
            }

            // No reveal-on-scroll here: a dense grid of small thumbnails reads
            // better appearing at once (the covers still fade in as they load)
            // than as a staggered wave that looks scattered while scrolling.
            grid.appendChild(cell);
        });
        view.appendChild(grid);
        return view;
    }

    /* ------------------------------------------------------------------ */
    /*  Map view (clustered MapLibre, lazy-loaded)                         */
    /* ------------------------------------------------------------------ */

    function buildMap(slot, photos, lightbox, stage) {
        var view = document.createElement('div');
        view.className = 'photo-view photo-map-view';
        var mapEl = document.createElement('div');
        mapEl.className = 'photo-map';
        view.appendChild(mapEl);
        slot.el = view;
        slot.built = true;
        stage.appendChild(view);

        var geo = [];
        photos.forEach(function (p, i) {
            if (p.lat != null && p.lon != null) {
                geo.push({
                    type: 'Feature',
                    geometry: { type: 'Point', coordinates: [p.lon, p.lat] },
                    properties: { idx: i, title: p.title || '' }
                });
            }
        });
        var fc = { type: 'FeatureCollection', features: geo };

        function placeKey(i) { return photos[i].lon + ',' + photos[i].lat; }

        /** The photos of one place: most were taken at a place others were, too. */
        function openPlace(i) {
            var same = geo.map(function (f) { return f.properties.idx; })
                .filter(function (other) { return placeKey(other) === placeKey(i); });
            lightbox.open(same[0], same);
        }

        function load() {
            ns.setChildren(mapEl, [ns.loadingIndicator(ns.t('loadingMap', 'Loading the map…'))]);
            // The photoBrowse plan publishes the vendored MapLibre URLs in
            // window.RV_LIBS; the shared loader imports MapLibre once a page.
            ns.ensureLibs({ maplibre: true }).then(function () {
                ns.setChildren(mapEl);
                createMap();
            }).catch(function (error) {
                console.error('DreVisualizations photo map:', error);
                var failed = ns.t('mapLoadError', 'The map could not be loaded.');
                ns.setChildren(mapEl, [ns.errorNotice(failed, load)]);
                ns.announce(failed);
            });
        }
        load();

        function createMap() {
            // High-contrast markers for the near-white Positron (and dark-matter)
            // basemaps. The old cluster fill was --primary-muted — only 12% green
            // mixed into the surface — so on Positron it rendered as a near-white
            // circle carrying white text: invisible. Clusters are now solid,
            // size-graduated green with near-white counts; single photos are
            // warm-accent pins; both get a surface-coloured "moat" ring that lifts
            // them cleanly off the basemap in light and dark.
            var green       = ns.cssColor('--primary', '#007a50');
            var greenDark   = ns.cssColor('--primary-hover', '#006743');
            var greenDeep   = ns.cssColor('--primary-active', '#005536');
            var clusterText = ns.cssColor('--primary-contrast', '#fcfcf9');
            var pointFill   = ns.cssColor('--accent', '#ca7210');
            var moat        = ns.cssColor('--surface', '#fdfcf9');

            // ns.initMap, like every embedded map: cooperative gestures, so
            // scrolling the page over the map does not zoom it.
            var map = ns.initMap(mapEl, { globe: false });
            if (!map) return;

            map.on('load', function () {
                map.addSource('photos', {
                    type: 'geojson',
                    data: fc,
                    cluster: true,
                    clusterRadius: 50,
                    clusterMaxZoom: 14
                });

                map.addLayer({
                    id: 'clusters', type: 'circle', source: 'photos',
                    filter: ['has', 'point_count'],
                    paint: {
                        'circle-color': ['step', ['get', 'point_count'],
                            green, 25, greenDark, 75, greenDeep],
                        'circle-opacity': 0.92,
                        'circle-stroke-color': moat,
                        'circle-stroke-width': 2.5,
                        'circle-radius': ['step', ['get', 'point_count'], 18, 10, 24, 50, 32]
                    }
                });
                map.addLayer({
                    id: 'cluster-count', type: 'symbol', source: 'photos',
                    filter: ['has', 'point_count'],
                    layout: {
                        'text-field': '{point_count_abbreviated}',
                        'text-size': 12,
                        'text-font': ns.MAP_LABEL_FONT
                    },
                    paint: {
                        'text-color': clusterText,
                        'text-halo-color': greenDark,
                        'text-halo-width': 1
                    }
                });
                map.addLayer({
                    id: 'points', type: 'circle', source: 'photos',
                    filter: ['!', ['has', 'point_count']],
                    paint: {
                        'circle-color': pointFill,
                        'circle-radius': 7,
                        'circle-stroke-color': moat,
                        'circle-stroke-width': 2.5
                    }
                });

                try {
                    ns.fitToPoints(map, geo, { padding: 48, maxZoom: 12, duration: 0 },
                        function (f) { return f.geometry.coordinates; });
                } catch (e) { /* noop */ }
            });

            map.on('click', 'clusters', function (e) {
                var f = map.queryRenderedFeatures(e.point, { layers: ['clusters'] })[0];
                if (!f) return;
                var source = map.getSource('photos');
                source.getClusterLeaves(f.properties.cluster_id, f.properties.point_count, 0).then(function (leaves) {
                    var first = leaves[0].properties.idx;
                    // Photos of one place never come apart, however far one zooms:
                    // show them. Any other cluster opens up on the map.
                    if (leaves.every(function (leaf) { return placeKey(leaf.properties.idx) === placeKey(first); })) {
                        openPlace(first);
                        return null;
                    }
                    return source.getClusterExpansionZoom(f.properties.cluster_id).then(function (zoom) {
                        map.easeTo({ center: f.geometry.coordinates, zoom: zoom });
                    });
                }).catch(function (error) { console.error('DreVisualizations photo map:', error); });
            });
            map.on('click', 'points', function (e) {
                var f = e.features && e.features[0];
                if (f) openPlace(f.properties.idx);
            });
            ['clusters', 'points'].forEach(function (layer) {
                map.on('mouseenter', layer, function () { map.getCanvas().style.cursor = 'pointer'; });
                map.on('mouseleave', layer, function () { map.getCanvas().style.cursor = ''; });
            });

            slot._map = map;
            ns.trackMap(map, function () { createMap(); });
            return map;
        }
    }

    /* ------------------------------------------------------------------ */
    /*  Lightbox                                                           */
    /* ------------------------------------------------------------------ */

    function makeLightbox(container, photos) {
        var box = document.createElement('div');
        box.className = 'photo-lightbox';
        box.setAttribute('role', 'dialog');
        box.setAttribute('aria-modal', 'true');
        box.hidden = true;
        // eslint-disable-next-line no-unsanitized/property -- module-authored dialog frame; escaped aria labels
        box.innerHTML =
            '<div class="photo-lightbox-backdrop" data-close="1"></div>' +
            '<button type="button" class="photo-lightbox-close" data-close="1" aria-label="' + escapeHtml(ns.t('close', 'Close')) + '">' + svg(ICON.close) + '</button>' +
            '<button type="button" class="photo-lightbox-nav photo-lightbox-prev" data-nav="-1" aria-label="' + escapeHtml(ns.t('previous', 'Previous')) + '">' + svg(ICON.chevronLeft) + '</button>' +
            '<button type="button" class="photo-lightbox-nav photo-lightbox-next" data-nav="1" aria-label="' + escapeHtml(ns.t('next', 'Next')) + '">' + svg(ICON.chevronRight) + '</button>' +
            '<div class="photo-lightbox-body">' +
                '<figure class="photo-lightbox-figure"><img alt=""></figure>' +
                '<aside class="photo-lightbox-meta">' +
                    '<h4 class="photo-lightbox-title"></h4>' +
                    '<dl class="photo-lightbox-fields"></dl>' +
                    '<a class="photo-lightbox-link" href="#">' + escapeHtml(ns.t('viewItem', 'View item')) + ' →</a>' +
                '</aside>' +
            '</div>';
        container.appendChild(box);

        var img = box.querySelector('.photo-lightbox-figure img');
        var titleEl = box.querySelector('.photo-lightbox-title');
        // Named by the photo's title, like the table-of-contents dialog by its
        // heading; render() falls back to a plain name for an untitled photo.
        titleEl.id = 'photo-lightbox-title-' + (++dialogIds);
        var fieldsEl = box.querySelector('.photo-lightbox-fields');
        var linkEl = box.querySelector('.photo-lightbox-link');
        var closeBtn = box.querySelector('.photo-lightbox-close');
        var navBtns = box.querySelectorAll('.photo-lightbox-nav');
        var everything = photos.map(function (_p, i) { return i; });
        var set = everything;   // the photos the arrows go through
        var idx = 0;            // the current one's place in it
        var pushed = false;   // a history entry is parked while the lightbox is open
        var opener = null;    // element to restore focus to on close (a11y)

        function field(label, value) {
            if (!value) return;
            var dt = document.createElement('dt');
            dt.textContent = label;
            var dd = document.createElement('dd');
            dd.textContent = value;
            fieldsEl.appendChild(dt);
            fieldsEl.appendChild(dd);
        }

        var current = null;
        /**
         * The thumbnail at once, then the original in its place when it has
         * arrived: an original can take seconds, and some (a TIFF, a PDF) are
         * not something a browser can show at all, so the thumbnail stays.
         */
        function showImage(p) {
            current = p;
            img.src = p.thumb || p.full;
            if (!p.full || !p.thumb || p.full === p.thumb) return;
            var original = new Image();
            original.addEventListener('load', function () { if (current === p) img.src = p.full; });
            original.src = p.full;
        }

        function render() {
            var p = photos[set[idx]];
            showImage(p);
            img.alt = p.title || '';
            titleEl.textContent = p.title || '';
            if (p.title) {
                box.setAttribute('aria-labelledby', titleEl.id);
                box.removeAttribute('aria-label');
            } else {
                box.removeAttribute('aria-labelledby');
                box.setAttribute('aria-label', ns.t('photoPosition', 'Photo'));
            }
            fieldsEl.textContent = '';
            field(ns.t('date', 'Date'), p.date || (p.year ? String(p.year) : ''));
            field(ns.t('place', 'Place'), p.place || '');
            field(ns.t('photoPosition', 'Photo'), ns.formatNumber(idx + 1) + ' / ' + ns.formatNumber(set.length));
            linkEl.href = p.url || '#';
        }

        /**
         * @param {number} i        the photo to show, by its place in `photos`
         * @param {number[]} [only] the photos the arrows go through (default: all)
         */
        function open(i, only) {
            opener = document.activeElement;
            set = only || everything;
            idx = Math.max(0, set.indexOf(i));
            Array.prototype.forEach.call(navBtns, function (btn) { btn.hidden = set.length < 2; });
            render();
            box.hidden = false;
            document.body.classList.add('photo-lightbox-open');
            closeBtn.focus();
            // Park a history entry so the browser Back button / Android back
            // gesture closes the lightbox and stays on the page, instead of
            // navigating away. One entry covers the whole open session — paging
            // with the arrows doesn't add more.
            if (!pushed) {
                try { history.pushState({ rvPhotoLightbox: true }, ''); pushed = true; }
                catch (e) { /* history unavailable — Esc / ✕ still close */ }
            }
        }
        // `fromPop` is true when a popstate (Back) is what closed us — the browser
        // has already removed our entry, so we must NOT call history.back() again.
        function close(fromPop) {
            if (box.hidden) return;
            box.hidden = true;
            document.body.classList.remove('photo-lightbox-open');
            if (pushed && !fromPop) {
                pushed = false;
                try { history.back(); } catch (e) { /* noop */ }
            } else {
                pushed = false;
            }
            if (opener && typeof opener.focus === 'function') {
                try { opener.focus(); } catch (e) { /* noop */ }
            }
            opener = null;
        }
        function step(d) {
            idx = (idx + d + set.length) % set.length;
            render();
        }

        box.addEventListener('click', function (e) {
            var t = e.target.closest('[data-close],[data-nav]');
            if (!t) return;
            if (t.hasAttribute('data-close')) close();
            else step(Number(t.dataset.nav));
        });
        document.addEventListener('keydown', function (e) {
            if (box.hidden) return;
            if (e.key === 'Escape') close();
            else if (e.key === 'ArrowLeft') step(-1);
            else if (e.key === 'ArrowRight') step(1);
            else trapTab(box, e);
        });
        // Back button / gesture: close the open lightbox in place. The entry was
        // already popped by the browser, so pass fromPop so we don't pop twice.
        window.addEventListener('popstate', function () {
            if (!box.hidden) close(true);
        });

        return { open: open, close: close };
    }

    /* ------------------------------------------------------------------ */
    /*  Boot                                                               */
    /* ------------------------------------------------------------------ */

    function init() {
        Array.prototype.slice.call(document.querySelectorAll('.photo-browse-container'))
            .forEach(setupContainer);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
        init();
    }
})();
