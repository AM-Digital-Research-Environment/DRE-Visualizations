/**
 * Dashboard core: the namespace and the small helpers every other file uses —
 * translation, text and number formatting, escaping, DOM construction, and the
 * lazy-mount observer.
 *
 * SOURCE FILE. asset/js/core/*.js are concatenated, in the order
 * scripts/lib/frontend-sources.mjs lists, into the served asset/js/dashboard-core.js
 * by `npm run build`; edit these files, never the generated one. Each file is its
 * own IIFE that reaches the others only through `window.RV`. Apart from setting
 * initial values, only reveal.js and startup.js act on load, so they come last.
 */
(function () {
    'use strict';

    var ns = window.RV = window.RV || {};

    /* ------------------------------------------------------------------ */
    /*  Page configuration                                                 */
    /* ------------------------------------------------------------------ */

    // DashboardAssets hands the page configuration over as inert JSON —
    // <script type="application/json" id="rv-config-N"> — never as inline
    // script, so a host whose policy is `script-src 'self'` breaks nothing.
    // The payloads merge in document order and the first value for a key wins,
    // as the Object.assign chains they replaced did. They are published on the
    // window globals the rest of the core reads at call time; DRE Search reads
    // RV_LIBS and RV_MAP_CONFIG from there too.
    var PAGE_GLOBALS = { libs: 'RV_LIBS', i18n: 'RV_I18N', snapshotText: 'RV_SNAPSHOT_TEXT', mapConfig: 'RV_MAP_CONFIG' };
    ns.readPageConfig = function () {
        var nodes = document.querySelectorAll
            ? document.querySelectorAll('script[type="application/json"][id^="rv-config-"]') : [];
        for (var i = 0; i < nodes.length; i++) {
            var data = null;
            try { data = JSON.parse(nodes[i].textContent); } catch (e) { /* skip a malformed payload */ }
            if (!data || typeof data !== 'object') continue;
            if (typeof data.dataBase === 'string' && !window.RV_DATA_BASE) window.RV_DATA_BASE = data.dataBase;
            Object.keys(PAGE_GLOBALS).forEach(function (key) {
                if (!data[key] || typeof data[key] !== 'object') return;
                var name = PAGE_GLOBALS[key];
                window[name] = Object.assign({}, data[key], window[name] || {});
            });
        }
    };
    ns.readPageConfig();

    /* ------------------------------------------------------------------ */
    /*  Interface strings                                                  */
    /* ------------------------------------------------------------------ */

    // Omeka emits the active site language on <html>, and the server formats
    // its counts in that same locale (NumberFormatter). Keep every client-side
    // Intl format aligned with it — never with navigator.language, which would
    // group the digits of one page two different ways — falling back to 'en'
    // when the document declares nothing (DESIGN-INTEGRATION.md "Numbers").
    ns.locale = document.documentElement.lang || 'en';
    ns.strings = window.RV_I18N || {};
    ns.snapshotStrings = window.RV_SNAPSHOT_TEXT || {};
    ns.t = function (key, fallback) {
        return Object.prototype.hasOwnProperty.call(ns.strings, key) ? ns.strings[key] : fallback;
    };
    /**
     * Fill the `{name}` placeholders of a translated template, so a translation
     * can reorder the parts: ns.fill(ns.t('inCountry', 'in {country}'), { country: c }).
     * The result is plain text — escape it before any innerHTML.
     */
    ns.fill = function (template, params) {
        return String(template).replace(/\{(\w+)\}/g, function (whole, name) {
            return params && Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : whole;
        });
    };

    /**
     * The translation of a text the snapshot carries in English: a chart
     * title, an entity type, a fallback such as "No type". The snapshot is one
     * file for every language, so the lookup is by the English itself, among
     * the texts the precompute writes (scripts/lib/client-strings.mjs). A
     * record's own title is not one of them, and an English page is sent no
     * translations: both come back as they are.
     */
    ns.snapshotText = function (english) {
        return Object.prototype.hasOwnProperty.call(ns.snapshotStrings, english)
            ? ns.snapshotStrings[english] : english;
    };

    /**
     * A name from the catalogue inside a sentence. "YouTube videos" opens with
     * a capital in English wherever it stands; its translation is a heading's
     * ("Vidéos YouTube"), whose capital goes unless it opens the English too.
     * German keeps it, as it does on every noun.
     */
    function nameInSentence(english) {
        var name = ns.snapshotText(english);
        if (/^de\b/i.test(ns.locale) || english.indexOf(name.split(' ')[0]) !== -1) return name;
        return name.charAt(0).toLocaleLowerCase(ns.locale) + name.slice(1);
    }

    /**
     * A description the precompute composed from data. `parts` are its
     * sentences, `{ text, params }` with the text a template (Precompute\Sentence);
     * `english` is the whole, already put together. It is rebuilt only when
     * every sentence has a translation, so a page never mixes two languages.
     */
    ns.snapshotSentence = function (parts, english) {
        if (!Array.isArray(parts) || !parts.length || !parts.every(function (part) {
            return part && Object.prototype.hasOwnProperty.call(ns.snapshotStrings, part.text);
        })) return ns.snapshotText(english);
        return parts.map(function (part) {
            var values = {};
            Object.keys(part.params || {}).forEach(function (name) {
                var value = part.params[name];
                values[name] = Array.isArray(value) ? ns.formatList(value.map(nameInSentence))
                    : typeof value === 'number' ? ns.formatNumber(value) : value;
            });
            var sentence = ns.fill(ns.snapshotText(part.text), values);
            return sentence.charAt(0).toUpperCase() + sentence.slice(1);
        }).join(' ');
    };

    /* ------------------------------------------------------------------ */
    /*  Text, numbers and escaping                                         */
    /* ------------------------------------------------------------------ */

    /** Truncate a string with ellipsis if it exceeds maxLen. */
    ns.truncateLabel = function (str, maxLen) {
        if (!str) return '';
        return str.length > maxLen ? str.substring(0, maxLen) + '…' : str;
    };

    /** Convert either format to array of { name, value, itemId? }. */
    ns.toEntries = function (data) {
        if (!data) return [];
        if (Array.isArray(data)) return data;
        return Object.keys(data).map(function (k) { return { name: k, value: data[k] }; });
    };

    /**
     * The items behind one row of a place list, as [{ id, title }]. A snapshot
     * gives a row their ids (`itemIds`) and the titles once for the whole
     * dashboard (`itemTitles`), because an item is held in one place and comes
     * from several; an older one repeats `items` on every row.
     */
    ns.rowItems = function (row, dashboard) {
        if (!row) return [];
        if (!Array.isArray(row.itemIds)) return row.items || [];
        var titles = (dashboard && dashboard.itemTitles) || {};
        return row.itemIds.map(function (id) {
            return { id: id, title: titles[id] == null ? '#' + id : String(titles[id]) };
        });
    };

    // A gap longer than this stays closed: one record dated 1200, or 2190 for
    // 1990 by a slip, would otherwise squeeze every other year into a sliver.
    var MAX_YEAR_GAP = 100;

    /**
     * Every year from the first to the last, as strings in order, so a time
     * axis shows a year without records as a gap instead of setting 1998
     * beside 2011. Keys that are not all plain years come back as they are.
     */
    ns.fillYears = function (years) {
        var keys = (years || []).map(String);
        if (!keys.length || !keys.every(function (key) { return /^\d{4}$/.test(key); })) return keys;
        var sorted = keys.map(Number).sort(function (a, b) { return a - b; });
        var full = [];
        sorted.forEach(function (year, i) {
            var last = i ? sorted[i - 1] : year - 1;
            if (year === last) return;
            for (var y = year - last > MAX_YEAR_GAP ? year : last + 1; y <= year; y++) full.push(String(y).padStart(4, '0'));
        });
        return full;
    };

    /** `{ years, series: [{ name, data }] }` over ns.fillYears(years), zero in the added years. */
    ns.fillYearSeries = function (data) {
        var at = {};
        data.years.forEach(function (year, i) { at[year] = i; });
        var years = ns.fillYears(data.years);
        return {
            years: years,
            series: data.series.map(function (s) {
                return Object.assign({}, s, {
                    data: years.map(function (year) {
                        // The key back from "0987" is the number 987's.
                        var i = at[year] === undefined ? at[Number(year)] : at[year];
                        return (i === undefined ? 0 : s.data[i]) || 0;
                    })
                });
            })
        };
    };

    /**
     * A public item page URL. The id is URI-encoded, so the result is safe in
     * an href; inside HTML markup it still goes through ns.escapeHtml.
     */
    ns.itemUrl = function (siteBase, id) {
        return ns.siteUrl(siteBase, '/item/' + encodeURIComponent(String(id)));
    };

    /**
     * A path (with its leading slash) under a site's base URL, data-site-base.
     * The base comes from Omeka's router: `/s/<slug>` in core, but `/` for a
     * site at the root of its host and absolute for a site on another host
     * (DRE Site URLs), so a trailing slash is dropped rather than doubled into
     * `//item/5`, which a browser reads as the host "item".
     */
    ns.siteUrl = function (siteBase, path) {
        return String(siteBase || '').replace(/\/+$/, '') + path;
    };

    /**
     * A count with its noun, translated and pluralised for the page locale:
     * ns.plural(3, 'member', 'Member', 'Members') → "3 Members". `key` names a
     * pair of RV_I18N entries, `<key>One` and `<key>Other`; omit the count by
     * passing `withCount` false (for a label such as "Members: …").
     */
    ns.plural = function (count, key, one, other, withCount) {
        var rule;
        try { rule = new Intl.PluralRules(ns.locale).select(Number(count)); } catch (e) { rule = count === 1 ? 'one' : 'other'; }
        var word = rule === 'one' ? ns.t(key + 'One', one) : ns.t(key + 'Other', other);
        return withCount ? ns.formatNumber(count) + ' ' + word : word;
    };

    /** Escape plain text before inserting it through innerHTML. */
    ns.escapeHtml = function (value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
            return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
        });
    };

    /**
     * Lower-case and strip diacritics, so a "cote" query finds "Côte" and
     * "laicite" finds "Laïcité". For matching only — never for display.
     */
    ns.fold = function (value) {
        var s = (value == null ? '' : String(value)).toLowerCase();
        return s.normalize ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s;
    };

    /** Locale-consistent count formatting for stat cards, popups and tooltips. */
    ns.formatNumber = function (n) {
        var v = Number(n);
        return isFinite(v) ? new Intl.NumberFormat(ns.locale).format(v) : String(n == null ? '' : n);
    };

    /** What stands between a label and its value: French sets a no-break space before the colon. */
    ns.COLON = ns.t('colon', ': ');

    /** 12.5 as "12.5%", with the sign set as the page's language sets it. */
    ns.formatPercent = function (value) {
        var v = Number(value);
        return isFinite(v)
            ? new Intl.NumberFormat(ns.locale, { style: 'percent', maximumFractionDigits: 3 }).format(v / 100)
            : String(value == null ? '' : value);
    };

    /** "a, b and c" in the page's language. */
    ns.formatList = function (names) {
        try { return new Intl.ListFormat(ns.locale, { type: 'conjunction' }).format(names); } catch (e) { return names.join(', '); }
    };

    /** Locale-consistent date formatting, with one safe fallback for bad input. */
    ns.formatDate = function (value, options) {
        var date = value instanceof Date ? value : new Date(value);
        if (!isFinite(date.getTime())) return '';
        return new Intl.DateTimeFormat(ns.locale, options || {}).format(date);
    };

    /** Live check of the user's reduced-motion preference (vestibular safety). */
    ns.prefersReducedMotion = function () {
        return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    };

    /**
     * Run `run` once `el` comes within `rootMargin` (default 600px) of the
     * viewport, or at once where IntersectionObserver is missing. Every block
     * that sits below the fold defers its fetch, its libraries and its render
     * through here, so a page pays for a visualisation only when a reader nears it.
     *
     * An element that is not rendered (a block kept `hidden` until it knows it
     * has something to show) never intersects, so a zero-size marker placed
     * just before it is watched instead, and removed once it fires.
     */
    // Those still waiting, { target, start }: a print cannot (core/print.js).
    ns._waitingMounts = [];
    ns.mountWhenVisible = function (el, run, rootMargin) {
        if (!('IntersectionObserver' in window)) { run(); return; }
        var target = el;
        if (el.hidden && el.parentNode) {
            target = document.createElement('span');
            target.className = 'rv-visibility-marker';
            target.setAttribute('aria-hidden', 'true');
            target.style.display = 'block'; // a box at the block's place, zero tall
            el.parentNode.insertBefore(target, el);
        }
        var mount = { target: target, start: function () {
            io.disconnect();
            ns._waitingMounts = ns._waitingMounts.filter(function (other) { return other !== mount; });
            if (target !== el && target.parentNode) target.parentNode.removeChild(target);
            run();
        } };
        var io = new IntersectionObserver(function (entries) {
            if (entries.some(function (entry) { return entry.isIntersecting; })) mount.start();
        }, { rootMargin: rootMargin || '600px 0px' });
        ns._waitingMounts.push(mount);
        io.observe(target);
    };

    /* ------------------------------------------------------------------ */
    /*  DOM and icon buttons                                               */
    /* ------------------------------------------------------------------ */

    /** Create a DOM element with optional class and text content. */
    ns.el = function (tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined && text !== null) node.textContent = text;
        return node;
    };

    // One innerHTML sink for every inline icon in the module. The bodies passed in
    // are module-authored path constants, never curator data — routing them all
    // through here is what keeps the count in check-html-safety.mjs flat as blocks
    // gain controls, instead of one sink per button.
    var _iconHost = null;

    /** Build an inline 24×24 stroke icon from an SVG path body. */
    ns.iconSvg = function (body, size) {
        if (!_iconHost) _iconHost = document.createElement('div');
        size = size || 14;
        // eslint-disable-next-line no-unsanitized/property -- module-authored SVG path constants; size is a number
        _iconHost.innerHTML = '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24"'
            + ' fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"'
            + ' stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
        return _iconHost.firstChild;   // appending it elsewhere detaches it from the host
    };

    /**
     * Replace an element's children with the given nodes (none = clear it).
     *
     * Two reasons this exists rather than `innerHTML = ''` plus appendChild: it
     * keeps clearing a node off the innerHTML sink inventory
     * (scripts/check-html-safety.mjs), and it falls back to a removal loop so no
     * shipped surface depends on `replaceChildren` — a 2020 DOM API, newer than
     * anything else the module relies on.
     */
    ns.setChildren = function (el, nodes) {
        nodes = nodes || [];
        if (el.replaceChildren) {
            el.replaceChildren.apply(el, nodes);
            return el;
        }
        while (el.firstChild) el.removeChild(el.firstChild);
        for (var i = 0; i < nodes.length; i++) el.appendChild(nodes[i]);
        return el;
    };

    /** A `.rv-btn` toolbar button carrying one ns.iconSvg glyph. */
    ns.iconButton = function (body, label, title) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'rv-btn';
        btn.setAttribute('aria-label', label);
        btn.title = title || label;
        btn.appendChild(ns.iconSvg(body));
        return btn;
    };
})();
