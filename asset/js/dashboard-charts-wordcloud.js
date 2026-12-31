/**
 * Word cloud chart builder with a word-count slider and an optional language
 * toggle.
 *
 * Accepts either shape:
 *   - flat `[{name, value, itemId?}]` — a single cloud (e.g. subjects, or the
 *     in-PHP transcript fallback);
 *   - `{languages: ['en','fr',…], byLang: {en:[…], fr:[…]}}` — a per-language
 *     cloud (the lemmatised word-cloud inputs), rendered with a language toggle.
 *
 * Entries flagged `generic` (the words of scholarly prose in the abstract
 * and full-text clouds: "article", "study") start hidden, behind a "Show
 * common academic words" checkbox. Entries with `docs` (the full-text cloud,
 * whose values are weights) name in the tooltip how many texts use the word.
 *
 * Falls back to a bar chart if the echarts-wordcloud extension is unavailable.
 * Registers into window.RV.charts for the dashboard orchestrator.
 */
(function () {
    'use strict';

    var ns = window.RV;
    var COLORS = ns.COLORS;
    var initChart = ns.initChart;
    var toEntries = ns.toEntries, addClickHandler = ns.addClickHandler;

    ns.charts = ns.charts || {};

    // Resolved at load with literal keys, so the string extractor sees them.
    var LANG_NAMES = {
        all: ns.t('langAll', 'All'),
        en: ns.t('langEnglish', 'English'),
        fr: ns.t('langFrench', 'French'),
        de: ns.t('langGerman', 'German'),
        pt: ns.t('langPortuguese', 'Portuguese')
    };

    var _wordCloudOk = null;
    function isWordCloudAvailable() {
        if (_wordCloudOk !== null) return _wordCloudOk;
        try {
            var d = document.createElement('div');
            d.style.cssText = 'width:1px;height:1px;position:absolute;left:-9999px';
            document.body.appendChild(d);
            var c = echarts.init(d);
            c.setOption({ series: [{ type: 'wordCloud', data: [{ name: 'x', value: 1 }] }] });
            c.dispose(); document.body.removeChild(d);
            _wordCloudOk = true;
        } catch (e) { _wordCloudOk = false; }
        return _wordCloudOk;
    }

    ns.charts.buildWordCloud = function (el, data, siteBase, dashboard) {
        // Multilingual shape carries byLang; anything else is a flat list.
        var multi = !!(data && !Array.isArray(data) && data.byLang);
        var langs = multi
            ? ((data.languages && data.languages.length) ? data.languages.slice() : Object.keys(data.byLang))
            : [];
        var curLang = multi ? langs[0] : null;

        var hideGeneric = true;
        function rawFor() {
            var list = toEntries(multi ? (data.byLang[curLang] || []) : data);
            return hideGeneric ? list.filter(function (e) { return !e.generic; }) : list;
        }
        var entries = rawFor();
        if (!entries.length) return;
        if (!isWordCloudAvailable()) return ns.charts.buildBarChart(el, rawFor(), siteBase, dashboard);

        var chart = initChart(el);
        chart._noDecal = true;

        function defaultCount() {
            var t = entries.length;
            return Math.min(t, t > 100 ? 80 : 30);
        }

        // Larger fonts fill more of the (wide) panel and read better; the grid
        // scales with them so words still don't collide after the bump.
        function wordCloudOption(count) {
            var slice = entries.slice(0, count);
            // The type is set in pixels, so a cloud in a fullscreen panel would
            // stay its page size in the middle of the stage. There it scales
            // with the stage's area over a wide panel's (1100 × 350), up to
            // 1.8×; on the page it is exactly as it was.
            var scale = el.closest('.rv-fullscreen')
                ? Math.min(1.8, Math.max(1, Math.sqrt(el.clientWidth * el.clientHeight / (1100 * 350))))
                : 1;
            var minFont = Math.round((count > 100 ? 12 : count > 50 ? 14 : 16) * scale);
            var maxFont = Math.round((count > 100 ? 72 : count > 50 ? 84 : (count > 10 ? 96 : 110)) * scale);
            var grid = Math.round((count > 100 ? 6 : count > 50 ? 8 : 10) * scale);
            return {
                tooltip: {
                    confine: true,
                    // A full-text cloud's value is a weight, not a count: it
                    // says instead how many texts use the word (`docs`).
                    formatter: function (p) {
                        var docs = p.data && p.data.docs;
                        return echarts.format.encodeHTML(p.name) + ns.COLON + (docs
                            ? ns.fill(ns.t('usedInTexts', 'used in {count} texts'), { count: docs })
                            : p.value);
                    }
                },
                // clear() drops initChart's description, so restate the panel's.
                aria: { enabled: true, label: { description: el.getAttribute('aria-label') || undefined } },
                series: [{
                    type: 'wordCloud',
                    shape: function (theta) {
                        var cos = Math.abs(Math.cos(theta));
                        var sin = Math.abs(Math.sin(theta));
                        return 1 / Math.max(cos, sin);
                    },
                    sizeRange: [minFont, maxFont],
                    rotationRange: [-45, 45], rotationStep: 15, gridSize: grid,
                    drawOutOfBound: false, shrinkToFit: true,
                    layoutAnimation: count <= 100 && !ns.prefersReducedMotion() && !ns._still,
                    left: 'center', top: 'center', width: '100%', height: '100%',
                    textStyle: {
                        fontFamily: ns.THEME.fontFamily
                    },
                    emphasis: { textStyle: { fontWeight: 'bold', shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.3)' } },
                    data: slice.map(function (e, i) {
                        // By rank, so a word keeps its colour when the cloud is redrawn.
                        var color = COLORS[ns.TEXT_STOPS[i % ns.TEXT_STOPS.length]];
                        return { name: e.name, value: e.value, itemId: e.itemId, docs: e.docs, textStyle: { color: color } };
                    })
                }]
            };
        }

        // echarts-wordcloud lays out asynchronously; clear() before each relayout
        // so an in-flight pass isn't painted over (the "stacked words" bug).
        function render(count) {
            chart.clear();
            chart.setOption(wordCloudOption(count));
        }

        render(defaultCount());
        // A light/dark switch re-renders in place (its words take the live
        // palette) instead of the dashboard's dispose-and-rebuild, which
        // would duplicate the language and word-count controls below.
        chart._rvRebuild = function () {
            render(sliderInput ? parseInt(sliderInput.value, 10) : defaultCount());
        };
        // Every word of the language on screen, not only those the slider shows.
        chart.csvRows = function () { return ns.entryCsvRows(entries, ns.t('word', 'Word')); };
        // entries is reassigned on a language switch, so hand over a getter: the
        // handler then reads the current language's list, never the first one.
        addClickHandler(chart, function () { return entries; }, siteBase);

        var panel = el.closest('.chart-panel');
        if (!panel) return chart;
        // Entering or leaving fullscreen changes the scale above: lay the cloud
        // out again once the panel has its new size.
        panel.addEventListener('rv-fullscreenchange', function () {
            if (chart.isDisposed()) return;
            requestAnimationFrame(function () {
                if (!chart.isDisposed()) chart._rvRebuild();
            });
        });
        var desc = panel.querySelector('.chart-description');
        var anchor = desc ? desc.nextSibling : el;

        var sliderInput = null, sliderValue = null, relayoutTimer = null, genericCaption = null;

        // After a language switch or the academic-words checkbox: re-read the
        // entries, clamp the slider to the new list, and lay the cloud out again.
        function refresh() {
            entries = rawFor();
            if (sliderInput) {
                sliderInput.max = String(entries.length);
                var n = Math.min(parseInt(sliderInput.value, 10), entries.length);
                sliderInput.value = String(n);
                sliderValue.textContent = n;
            }
            if (genericCaption) genericCaption.textContent = genericLabel();
            render(sliderInput ? parseInt(sliderInput.value, 10) : defaultCount());
        }

        // Language toggle — only when the data carries more than one language.
        if (multi && langs.length > 1) {
            var langBar = document.createElement('div');
            langBar.className = 'rv-word-langs';
            langBar.setAttribute('role', 'group');
            langBar.setAttribute('aria-label', ns.t('language', 'Language'));
            langs.forEach(function (code) {
                var b = document.createElement('button');
                b.type = 'button';
                b.className = 'rv-word-lang' + (code === curLang ? ' is-active' : '');
                b.setAttribute('data-print', '');   // the active language names what printed
                b.setAttribute('aria-pressed', code === curLang ? 'true' : 'false');
                b.textContent = LANG_NAMES[code] || code.toUpperCase();
                b.addEventListener('click', function () {
                    if (code === curLang) return;
                    curLang = code;
                    langBar.querySelectorAll('.rv-word-lang').forEach(function (x) {
                        x.classList.remove('is-active');
                        x.setAttribute('aria-pressed', 'false');
                    });
                    b.classList.add('is-active');
                    b.setAttribute('aria-pressed', 'true');
                    refresh();
                });
                langBar.appendChild(b);
            });
            panel.insertBefore(langBar, anchor);
            anchor = langBar.nextSibling;
        }

        // Word-count slider.
        if (entries.length > 5) {
            var dc = defaultCount();
            var slider = document.createElement('div');
            slider.className = 'rv-word-slider';
            // eslint-disable-next-line no-unsanitized/property -- escaped caption + numbers
            slider.innerHTML = '<label><span class="rv-word-slider-caption">' + ns.escapeHtml(ns.t('words', 'Number of words')) + '</span>'
                + '<input type="range" min="5" max="' + entries.length + '" value="' + dc + '" step="1">'
                + '<span class="rv-word-slider-value">' + dc + '</span></label>';
            panel.insertBefore(slider, anchor);
            sliderInput = slider.querySelector('input');
            sliderValue = slider.querySelector('.rv-word-slider-value');
            sliderInput.addEventListener('input', function () {
                sliderValue.textContent = this.value;
                var n = parseInt(this.value, 10);
                clearTimeout(relayoutTimer);
                relayoutTimer = setTimeout(function () { render(n); }, 180);
            });
            anchor = slider.nextSibling;
        }

        // The academic-words checkbox — only when some cloud flags such words.
        // Its caption names the current language's three most frequent ones.
        function genericLabel() {
            var words = toEntries(multi ? (data.byLang[curLang] || []) : data)
                .filter(function (e) { return e.generic; }).slice(0, 3)
                .map(function (e) { return e.name; });
            var label = ns.t('showAcademicWords', 'Show common academic words');
            return words.length ? label + ' (' + words.join(', ') + '…)' : label;
        }
        var hasGeneric = (multi ? langs.map(function (code) { return data.byLang[code]; }) : [data])
            .some(function (list) { return toEntries(list).some(function (e) { return e.generic; }); });
        if (hasGeneric) {
            var toggle = document.createElement('label');
            toggle.className = 'rv-word-generic';
            var box = document.createElement('input');
            box.type = 'checkbox';
            genericCaption = document.createElement('span');
            genericCaption.textContent = genericLabel();
            toggle.appendChild(box);
            toggle.appendChild(genericCaption);
            box.addEventListener('change', function () {
                hideGeneric = !box.checked;
                refresh();
            });
            panel.insertBefore(toggle, anchor);
        }

        return chart;
    };
})();
