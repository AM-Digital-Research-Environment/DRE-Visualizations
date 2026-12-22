/**
 * Dashboard core: one colour per category, keyed by the category's NAME.
 *
 * A builder that colours its slices or series by their position gives the same
 * thing two colours as soon as two charts sort differently: "Book chapter" was
 * one hue in the pie of publication types and another in the timeline under
 * it, and French another on each side of a comparison. Here every chart of a
 * page that counts the same kind of thing asks one scale, ranked from the
 * whole dashboard, which name takes which palette colour.
 *
 * The palette holds as many categories as it has colours. A chart that tells
 * its categories apart by colour alone (a pie, a stack) must not start again
 * at the first one, so it draws the rest as a single muted "Other"
 * (ns.foldCategories) and lists them in full in its table and CSV.
 *
 * Source file of the generated asset/js/dashboard-core.js (see base.js).
 */
(function () {
    'use strict';

    var ns = window.RV = window.RV || {};

    // Data keys that count the same kind of thing. The first list a chart's key
    // is found in ranks its categories; a key in none is ranked on its own.
    var VOCABULARIES = [
        ['types', 'topResourceTypes', 'stackedTimeline'],
        ['languages', 'topLanguages', 'languageTimeline'],
        ['subjects', 'topSubjects', 'subjectTrends', 'coSubjects']
    ];
    // Charts that take their colours from a vocabulary without ranking it: a
    // sunburst counts an item once per language and subject.
    var READS = { sunburst: 'types', similarity: 'types' };

    /** name → total, for the shapes a categorical chart's data takes. */
    function totalsOf(data) {
        var totals = {};
        function add(name, value) {
            totals[name] = (Object.prototype.hasOwnProperty.call(totals, name) ? totals[name] : 0) + (Number(value) || 0);
        }
        if (data && Array.isArray(data.series)) {
            data.series.forEach(function (s) {
                add(s.name, (s.data || []).reduce(function (sum, v) { return sum + (Number(v) || 0); }, 0));
            });
        } else {
            ns.toEntries(data).forEach(function (entry) { if (entry) add(entry.name, entry.value); });
        }
        return totals;
    }

    /**
     * The colour scale of one chart.
     *
     * @param {string} key        the chart's data key ('types', 'stackedTimeline', …)
     * @param {*} data            the chart's own data, ranked when the dashboard
     *                            says nothing about `key`
     * @param {Object} [dashboard] the whole dashboard, or in Compare what
     *                            ns.comparedCategories made of both
     * @returns {{has: function, rank: function, folds: function, color: function, cycled: function}}
     *          `color` is muted past the palette's end; `cycled` starts the
     *          palette again, for a chart whose axis names every bar anyway.
     *          Colours are read when asked for, so a light/dark rebuild follows.
     */
    ns.categoryScale = function (key, data, dashboard) {
        var from = READS[key] || key;
        var keys = VOCABULARIES.filter(function (group) { return group.indexOf(from) >= 0; })[0] || [from];
        var sources = keys.filter(function (k) { return dashboard && dashboard[k]; })
            .map(function (k) { return dashboard[k]; });
        if (!sources.length) sources = [data];
        // The same items counted twice, not two sets of items: the larger
        // total ranks the name, never their sum.
        var best = {};
        sources.forEach(function (source) {
            var totals = totalsOf(source);
            Object.keys(totals).forEach(function (name) {
                best[name] = Object.prototype.hasOwnProperty.call(best, name) ? Math.max(best[name], totals[name]) : totals[name];
            });
        });
        // By name on a tie, so the order the names were met in never matters.
        var names = Object.keys(best).sort(function (a, b) { return best[b] - best[a] || (a < b ? -1 : 1); });
        var ranks = {};
        names.forEach(function (name, i) { ranks[name] = i; });
        function has(name) { return Object.prototype.hasOwnProperty.call(ranks, name); }
        function rank(name) { return has(name) ? ranks[name] : names.length; }
        function folds(name) { return rank(name) >= ns.COLORS.length; }
        return {
            has: has,
            rank: rank,
            folds: folds,
            color: function (name) { return folds(name) ? ns.THEME.muted : ns.COLORS[rank(name)]; },
            cycled: function (name) { return ns.COLORS[rank(name) % ns.COLORS.length]; }
        };
    };

    /**
     * The categories a chart tells apart by colour, in rank order, with those
     * past the palette's end merged into one "Other", last. A lone one keeps
     * its name: it is no less precise than "Other", and takes the same colour.
     *
     * @param {Array<{name: string}>} list    slices or series
     * @param {Object} scale                  from ns.categoryScale
     * @param {function(Array): Object} merge the fields of "Other" from the
     *                                        categories it stands for
     */
    ns.foldCategories = function (list, scale, merge) {
        var ordered = list.slice().sort(function (a, b) { return scale.rank(a.name) - scale.rank(b.name); });
        var kept = ordered.filter(function (entry) { return !scale.folds(entry.name); });
        var tail = ordered.slice(kept.length);
        if (tail.length < 2) return ordered;
        return kept.concat([Object.assign({ name: ns.t('otherCategories', 'Other') }, merge(tail))]);
    };

    /** `merge` for the series of a stack: their values added up, year by year. */
    ns.sumSeries = function (tail) {
        return {
            data: tail[0].data.map(function (_, i) {
                return tail.reduce(function (sum, s) { return sum + (Number(s.data[i]) || 0); }, 0);
            })
        };
    };

    /**
     * What Compare hands its charts as "the whole dashboard": the categories of
     * both sides under each of `keys`, so A and B share one scale. Each side
     * counts in shares of its own total; ranked by count, the categories of a
     * project of twenty items would all fold beside one of two thousand.
     */
    ns.comparedCategories = function (left, right, keys) {
        var merged = {};
        [left, right].forEach(function (side) {
            keys.forEach(function (key) {
                if (!side || !side[key]) return;
                var totals = totalsOf(side[key]);
                var names = Object.keys(totals);
                var sum = names.reduce(function (acc, name) { return acc + totals[name]; }, 0) || 1;
                merged[key] = (merged[key] || []).concat(names.map(function (name) {
                    return { name: name, value: totals[name] / sum };
                }));
            });
        });
        return merged;
    };
})();
