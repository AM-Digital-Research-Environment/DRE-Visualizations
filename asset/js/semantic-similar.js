/**
 * Cross-type semantic recommendations on item pages.
 * Depends on dashboard-core.js for moduleAsset(), setChildren(), and i18n.
 */
(function () {
    'use strict';

    var ns = window.RV;
    if (!ns) return;

    function node(tag, className, text) {
        var el = document.createElement(tag);
        if (className) el.className = className;
        if (text !== undefined) el.textContent = text;
        return el;
    }

    /**
     * Render up to six neighbours, each { id, score, type, typeLabel, title }
     * (the item context's `similar` list, already filtered and capped).
     */
    function render(container, neighbours) {
        if (!Array.isArray(neighbours)) return;

        var list = node('ol', 'semantic-similar-list');
        neighbours.filter(function (neighbour) {
            var id = Number(neighbour && neighbour.id);
            return Number.isInteger(id) && id >= 1 && !neighbour.lowSignal;
        }).slice(0, 6).forEach(function (record) {
            var id = Number(record.id);

            var row = node('li', 'semantic-similar-item');
            var link = node('a', 'semantic-similar-link');
            link.href = ns.itemUrl((container.getAttribute('data-site-base') || ''), id);

            var copy = node('span', 'semantic-similar-copy');
            copy.appendChild(node('span', 'semantic-similar-type', ns.snapshotText(record.typeLabel || record.type) || ns.t('itemFallback', 'Item')));
            copy.appendChild(node('span', 'semantic-similar-title', record.title || ns.fill(ns.t('itemNumber', 'Item {id}'), { id: id })));

            var score = Math.max(0, Math.min(100, Math.round(Number(record.score || 0) * 100)));
            var measure = node('span', 'semantic-similar-score', ns.formatPercent(score));
            measure.setAttribute('aria-label', ns.formatPercent(score) + ' ' + ns.t('semanticSimilarity', 'match'));

            link.appendChild(copy);
            link.appendChild(measure);
            row.appendChild(link);
            list.appendChild(row);
        });
        if (!list.children.length) return;

        ns.setChildren(container, [list]);
        var block = container.closest('.semantic-similar-block');
        if (block) block.hidden = false;
    }

    /** The neighbours from a snapshot made before item contexts carried them. */
    function fromSimilarJson(itemId) {
        return ns.fetchDataJson('embeddings/similar.json').then(function (payload) {
            var catalog = payload && payload.schemaVersion === 1 && payload.catalog;
            var neighbours = catalog && payload.items && payload.items[itemId];
            if (!Array.isArray(neighbours) || typeof catalog !== 'object') return [];
            return neighbours.map(function (neighbour) {
                var record = catalog[String(neighbour && neighbour.id)];
                return record ? Object.assign({ id: neighbour.id, score: neighbour.score }, record) : null;
            }).filter(Boolean);
        });
    }

    function init(container) {
        var itemId = String(container.getAttribute('data-item-id') || '');
        if (!itemId) return;
        ns.basePath = container.getAttribute('data-base-path') || '';
        // The item's own context (a few hundred bytes) carries its neighbours;
        // only a snapshot from before 2.58 sends us to the whole similar.json.
        ns.fetchDataJson('item-contexts/' + encodeURIComponent(itemId) + '.json').then(function (context) {
            return Array.isArray(context.similar) ? context.similar : fromSimilarJson(itemId);
        }).then(function (neighbours) {
            render(container, neighbours);
        }).catch(function () {
            // The block is progressive enhancement and intentionally stays
            // hidden until the first embeddings build has been published.
        });
    }

    function start() {
        var containers = document.querySelectorAll('.semantic-similar-container');
        for (var i = 0; i < containers.length; i++) {
            var container = containers[i];
            // The block stays hidden until it has neighbours; mountWhenVisible
            // watches its place on the page instead.
            ns.mountWhenVisible(container.closest('.semantic-similar-block') || container, init.bind(null, container));
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();
