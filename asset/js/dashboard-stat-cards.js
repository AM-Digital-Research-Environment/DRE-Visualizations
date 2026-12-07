/**
 * Stat cards — a reusable summary-card component.
 *
 * Renders the amira-style "stat card" grid (icon + value + label + optional
 * subtitle) from a precomputed `stats` array. Any dashboard/overview can use it:
 * compute the counts the standard PHP precompute way (see
 * Aggregators::buildStatCards) and emit a `stats` array of
 * `{key, label, value, sub?, subtitle?}`; the orchestrator (dashboard.js)
 * renders it whenever a dashboard carries one. Dashboards without `stats` are
 * unaffected.
 *
 * TRANSLATION (#41) — the snapshot holds keys, not English: `label` names an
 * entry of LABELS and `sub` (`{key, n}`) one of SUBTITLES, so the card reads in
 * the page's language, with the count formatted and pluralised for it. A label
 * that is not a key (a snapshot written before 2.60) is shown as it stands, and
 * so is `subtitle`, which carries data such as a list of language names.
 *
 * The `key` selects an icon: a canonical lucide icon if one is registered, else
 * a synonym from ALIAS, else a generic fallback — so a brand-new card key always
 * renders a badge. To give a new key its own glyph, add it to ICONS (or map it
 * in ALIAS to an existing one).
 *
 * THEMING — follows the DRE theme. Icons are inline lucide SVGs (lucide.dev, MIT
 * licence) stroked with `currentColor`, and every surface/colour comes from the
 * `--rv-*` aliases in dre-visualizations.css, so the cards follow the active
 * light / dark theme with zero JS.
 */
(function () {
    'use strict';

    var ns = window.RV;
    if (!ns) return;

    // Canonical lucide icon inner markup, keyed by stat key (lucide.dev, MIT).
    // Drawn inside an SVG that sets fill:none / stroke:currentColor below.
    var ICONS = {
        researchItems: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
        projects: '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>',
        people: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/>',
        organisations: '<path d="M10 12h4"/><path d="M10 8h4"/><path d="M14 21v-3a2 2 0 0 0-4 0v3"/><path d="M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2"/><path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/>',
        locations: ns.ICONS.pin,
        languages: '<path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/>',
        subjectsTags: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
        resourceTypes: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
        publications: '<path d="m16 6 4 14"/><path d="M12 6v14"/><path d="M8 8v12"/><path d="M4 4v16"/>',
        podcasts: '<path d="M16.85 18.58a9 9 0 1 0-9.7 0"/><path d="M8 14a5 5 0 1 1 8 0"/><circle cx="12" cy="11" r="1"/><path d="M13 17a1 1 0 1 0-2 0l.5 4.5a.5.5 0 0 0 1 0Z"/>',
        youtube: '<path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"/><path d="m10 15 5-3-5-3z"/>',
        playlists: '<path d="M12 12H3"/><path d="M16 6H3"/><path d="M12 18H3"/><path d="m16 12 5 3-5 3v-6Z"/>',
        duration: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
        items: '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><polyline points="3.29 7 12 12 20.71 7"/><path d="m7.5 4.27 9 5.15"/>',
        countries: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
        venues: ns.ICONS.book,
        publishers: '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
        peerReviewed: '<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76"/><path d="m9 12 2 2 4-4"/>',
        fullText: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="m9 15 2 2 4-4"/>'
    };

    // Synonyms → a canonical key, so callers can use natural names on any
    // dashboard without duplicating SVG (e.g. a per-entity dashboard's
    // "Contributors" or the Publications block's "Authors").
    var ALIAS = {
        contributors: 'people',
        authors: 'people',
        coAuthors: 'people',
        groups: 'people',
        institutions: 'organisations',
        subjects: 'subjectsTags',
        tags: 'subjectsTags',
        types: 'resourceTypes',
        genres: 'resourceTypes',
        sections: 'projects',
        series: 'playlists',
        journals: 'venues',
        places: 'locations'
    };

    // Generic fallback (lucide chart-column) for any unmapped key.
    var DEFAULT_ICON = '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>';

    function iconFor(key) {
        return ICONS[key] || ICONS[ALIAS[key]] || DEFAULT_ICON;
    }
    ns.statIconFor = iconFor;

    var SVG_OPEN = '<svg class="rv-stat-icon" xmlns="http://www.w3.org/2000/svg"'
        + ' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"'
        + ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">';

    var esc = ns.escapeHtml;

    // Group digits for legibility (3,975). Falls back to the raw value if it is
    // not a finite number (e.g. an unexpected string). Plain text: cardHtml
    // escapes it once, with the label and subtitle it goes into.
    function fmt(n) {
        var v = Number(n);
        if (!isFinite(v)) return String(n == null ? '' : n);
        return ns.formatNumber ? ns.formatNumber(v) : String(v);
    }

    // Each label as a literal ns.t() call, so the build collects it for the
    // translation catalogue (scripts/lib/client-strings.mjs).
    var LABELS = {
        researchItems: function () { return ns.t('stat.researchItems', 'Research items'); },
        projects: function () { return ns.t('stat.projects', 'Research projects'); },
        people: function () { return ns.t('stat.people', 'People'); },
        organisations: function () { return ns.t('stat.organisations', 'Organisations'); },
        locations: function () { return ns.t('stat.locations', 'Locations'); },
        languages: function () { return ns.t('stat.languages', 'Languages'); },
        subjectsTags: function () { return ns.t('stat.subjectsTags', 'Subjects and tags'); },
        publications: function () { return ns.t('stat.publications', 'Publications'); },
        podcastEpisodes: function () { return ns.t('stat.podcastEpisodes', 'Podcast episodes'); },
        youtubeVideos: function () { return ns.t('stat.youtubeVideos', 'YouTube videos'); },
        clusterChronicles: function () { return ns.t('stat.clusterChronicles', 'Cluster Chronicles'); },
        peerReviewed: function () { return ns.t('stat.peerReviewed', 'Peer-reviewed'); },
        fullTexts: function () { return ns.t('stat.fullTexts', 'Full texts'); },
        publicationTypes: function () { return ns.t('stat.publicationTypes', 'Publication types'); },
        authorsAndEditors: function () { return ns.t('stat.authorsAndEditors', 'Authors and editors'); },
        journals: function () { return ns.t('stat.journals', 'Journals'); },
        publishers: function () { return ns.t('stat.publishers', 'Publishers'); },
        publicationCountries: function () { return ns.t('stat.publicationCountries', 'Countries of publication'); },
        videos: function () { return ns.t('stat.videos', 'Videos'); },
        playlists: function () { return ns.t('stat.playlists', 'Playlists'); },
        speakers: function () { return ns.t('stat.speakers', 'Speakers'); },
        episodes: function () { return ns.t('stat.episodes', 'Episodes'); },
        series: function () { return ns.t('stat.series', 'Series'); },
        hoursOfAudio: function () { return ns.t('stat.hoursOfAudio', 'Hours of audio'); }
    };

    // Subtitles composed from a count: `{n}` takes the formatted number, and
    // the plural form follows the page locale's rules.
    function counted(template, n) {
        return ns.fill(template, { n: fmt(n) });
    }
    var SUBTITLES = {
        inCountries: function (n) {
            return counted(ns.plural(n, 'statInCountries', 'in {n} country', 'in {n} countries'), n);
        },
        ofPublications: function (n) {
            return counted(ns.plural(n, 'statOfPublications', 'of {n} publication', 'of {n} publications'), n);
        },
        openAccessPdfs: function () {
            return ns.t('stat.openAccessPdfs', 'open-access PDFs you can read here');
        },
        andBookSeries: function (n) {
            return counted(ns.plural(n, 'statAndBookSeries', 'and {n} book series', 'and {n} book series'), n);
        },
        publicationCities: function (n) {
            return counted(ns.plural(n, 'statPublicationCities',
                '{n} city named as a place of publication', '{n} cities named as places of publication'), n);
        },
        minutesPerEpisode: function (n) {
            return counted(ns.plural(n, 'statMinutesPerEpisode',
                '{n} minute per episode on average', '{n} minutes per episode on average'), n);
        }
    };

    var own = Object.prototype.hasOwnProperty;

    function labelFor(label) {
        return own.call(LABELS, label) ? LABELS[label]() : String(label == null ? '' : label);
    }

    function subtitleFor(s) {
        var sub = s.sub;
        if (sub && own.call(SUBTITLES, sub.key)) return SUBTITLES[sub.key](sub.n);
        return s.subtitle || '';
    }
    ns.statLabel = labelFor;
    ns.statSubtitle = subtitleFor;

    function cardHtml(s) {
        var subtitle = subtitleFor(s);
        return '<div class="rv-stat-card">'
            + '<div class="rv-stat-body">'
            + '<p class="rv-stat-label">' + esc(labelFor(s.label)) + '</p>'
            + '<p class="rv-stat-value">' + esc(fmt(s.value)) + '</p>'
            + (subtitle ? '<p class="rv-stat-sub">' + esc(subtitle) + '</p>' : '')
            + '</div>'
            + '<span class="rv-stat-badge">' + SVG_OPEN + iconFor(s.key) + '</svg></span>'
            + '</div>';
    }

    /**
     * Build the stat-card grid HTML from a `stats` array of
     * `{key, label, value, sub?, subtitle?}`. Returns '' when there is nothing to show.
     */
    ns.renderStatCards = function (stats) {
        if (!Array.isArray(stats) || !stats.length) return '';
        return '<div class="rv-stat-cards ' + STAT_COLUMNS[statColumns(stats.length) - 1] + '">'
            + stats.map(cardHtml).join('') + '</div>';
    };

    /**
     * Columns for `count` cards on a wide screen: the fewest rows of at most
     * four, then as few columns as fill them. 5 cards make 3 + 2 and 9 make
     * three rows of 3, where a fixed four columns left one card alone on its
     * row; a short last row's cards widen to fill it (the stylesheet), so no
     * cell stands empty.
     */
    function statColumns(count) {
        return Math.ceil(count / Math.ceil(count / STAT_COLUMNS.length));
    }

    var STAT_COLUMNS = ['rv-stat-cards--cols-1', 'rv-stat-cards--cols-2',
        'rv-stat-cards--cols-3', 'rv-stat-cards--cols-4'];
    ns.statColumns = statColumns;
})();
