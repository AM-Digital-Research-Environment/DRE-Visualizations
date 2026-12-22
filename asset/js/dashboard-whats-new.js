/**
 * What's New controller: recent additions + most-active projects, with a
 * 3/6/12-month window selector. Loads item-dashboards/whats-new.json.
 *
 * Depends on: dashboard-core.js, dashboard-registry.js (CHART_MAP.topProjects).
 */
(function () {
    'use strict';

    var ns = window.RV;
    if (!ns) return;

    var escapeHtml = ns.escapeHtml;

    /** "2026-08-06" as the page's language writes a date; read in UTC, or the day before shows west of it. */
    function formatDay(iso) {
        return ns.formatDate(iso, { dateStyle: 'medium', timeZone: 'UTC' }) || String(iso || '');
    }

    function render(container, data, siteBase) {
        ns.setChildren(container);
        var windows = data.windows;
        var active = windows[0];

        var header = document.createElement('div');
        header.className = 'dashboard-header';
        header.innerHTML = '<h2>' + escapeHtml(ns.t('whatsNewTitle', "What's new")) + '</h2>'
            + '<span class="dashboard-total">'
            + escapeHtml(ns.fill(ns.t('whatsNewUpTo', 'up to {date}'), { date: formatDay(data.reference) })) + '</span>';
        container.appendChild(header);

        // The period buttons are text pills, the same control as Compare's
        // type switcher — NOT the square icon button (.rv-btn), which squeezed
        // "Last 3 months" into a 36px box with the label spilling out.
        var sw = document.createElement('div');
        sw.className = 'compare-type-switcher whats-new-windows';
        sw.setAttribute('role', 'group');
        sw.setAttribute('aria-label', ns.t('whatsNewPeriod', 'Period'));
        windows.forEach(function (w) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'compare-type-btn whats-new-window-btn' + (w === active ? ' is-active' : '');
            btn.setAttribute('aria-pressed', w === active ? 'true' : 'false');
            btn.setAttribute('data-print', '');   // the active window names what printed
            btn.textContent = ns.t('whatsNewLast', 'Last') + ' ' + ns.plural(w.months, 'month', 'month', 'months', true);
            btn.addEventListener('click', function () {
                if (w === active) return;
                active = w;
                Array.prototype.forEach.call(sw.children, function (b, i) {
                    var on = windows[i] === active;
                    b.classList.toggle('is-active', on);
                    b.setAttribute('aria-pressed', on ? 'true' : 'false');
                });
                renderBody();
            });
            sw.appendChild(btn);
        });
        container.appendChild(sw);

        var body = document.createElement('div');
        body.className = 'whats-new-body';
        container.appendChild(body);

        function renderBody() {
            // Dispose the previous period's chart before dropping its node, or
            // every period switch leaks an ECharts instance.
            if (ns.disposeWithin) ns.disposeWithin(body);
            ns.setChildren(body);

            if (active.topProjects && active.topProjects.length) {
                var panel = document.createElement('div');
                panel.className = 'chart-panel chart-panel-wide';
                panel.appendChild(ns.el('h3', '', ns.t('whatsNewTopProjects', 'Projects that added the most')));
                var el = document.createElement('div');
                el.className = 'chart-container';
                panel.appendChild(el);
                body.appendChild(panel);
                if (ns.CHART_MAP && ns.CHART_MAP.topProjects) {
                    var projects = active.topProjects;
                    var chart = ns.buildChart(function () { return ns.CHART_MAP.topProjects(el, projects, siteBase); });
                    // No panel fullscreen: the block expands whole, period tabs included.
                    if (chart) ns.attachToolbar(panel, chart, { fullscreen: false });
                }
            }

            var heading = document.createElement('h3');
            heading.className = 'whats-new-heading';
            heading.textContent = ns.plural(active.count, 'newItem', 'new item', 'new items', true);
            body.appendChild(heading);

            var grid = document.createElement('div');
            grid.className = 'whats-new-grid';
            (active.items || []).forEach(function (it) {
                var card = document.createElement('a');
                card.className = 'whats-new-card';
                card.href = ns.itemUrl(siteBase, it.id);
                card.innerHTML = '<span class="whats-new-card-title">' + escapeHtml(it.title) + '</span>'
                    + '<span class="whats-new-card-date">' + escapeHtml(formatDay(it.created)) + '</span>';
                grid.appendChild(card);
            });
            if (!grid.children.length) {
                grid.innerHTML = '<div class="rv-no-data">'
                    + escapeHtml(ns.t('whatsNewEmptyPeriod', 'Nothing was added in this period.')) + '</div>';
            }
            body.appendChild(grid);
        }

        renderBody();
    }

    function initWhatsNew(container) {
        var basePath = container.dataset.basePath || '';
        var siteBase = container.dataset.siteBase || '';
        var state = ns.asyncState(container);
        ns.basePath = basePath;
        function run() {
            state.loading();
            Promise.all([
                ns.fetchDataJson('item-dashboards/whats-new.json'),
                // Wait for ECharts rather than leaving the spinner up if it is
                // still loading or failed to load.
                ns.ensureLibs({ echarts: true })
            ]).then(function (values) {
                var data = values[0];
                if (!data || !data.windows || !data.windows.length) {
                    state.empty(ns.t('whatsNewNone', 'Nothing has been added recently.'));
                    return;
                }
                render(container, data, siteBase);
                state.ready();
            }).catch(function (err) {
                console.error('DreVisualizations whats-new:', err);
                state.error(ns.t('visualizationLoadError', 'The visualisation could not be loaded.'), run);
            });
        }
        run();
    }

    function init() {
        var cs = document.querySelectorAll('.whats-new-container');
        for (var i = 0; i < cs.length; i++) initWhatsNew(cs[i]);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
