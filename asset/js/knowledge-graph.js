/**
 * Knowledge Graph controller — wires the four pieces together on an item page.
 *
 *   knowledge-graph-data.js  → the payload and the IDF filters
 *   graph-force.js           → the reusable d3-force canvas renderer
 *   graph-chrome.js          → the shared legend, detail card and hint
 *   knowledge-graph-ui.js    → the toolbar, filter panel, text alternative
 *   item-location-map.js     → the MapLibre panel below, when the item is placed
 *
 * This file owns only the sequence: lazy-mount → load → build → mount chrome. It
 * replaces the former ECharts `graph`/`force` series, which ran its layout to a
 * frozen state with no collision pass — nodes overlapped, only the centre carried
 * a label, and dragging one moved it through a static picture.
 *
 * The payload contract is unchanged, so no regeneration is needed.
 */
(function () {
    'use strict';

    var ns = window.RV;
    if (!ns) { console.warn('DreVisualizations: dashboard-core.js must load before knowledge-graph.js'); return; }

    function t(key, fallback) { return ns.t(key, fallback); }

    /**
     * Categorical fill for a node's category index (re-read on a theme toggle).
     *
     * Resolved through the category's English name (`key`; `name` is what the
     * reader sees, in the page's language), not its index: the precompute appends
     * categories in per-item discovery order, so index 1 is Person on one item and
     * Project on the next. `ns.entityColor` pins each entity type to one slot, so a
     * person is the same hue on every item page and on every other network.
     */
    function colorOfIn(categories) {
        return function (i) {
            var cat = categories[i];
            return ns.entityColor(cat ? cat.key : '');
        };
    }

    /**
     * Halo colour for a node's community, or null when it has none. The ring
     * palette is deliberately distinct from the categorical fills, so a node's
     * cluster reads independently of its entity type.
     */
    function haloOf(node) {
        var c = node.community;
        if (c === undefined || c === null || c < 0) return null;
        return ns.HALO[c % ns.HALO.length];
    }

    /* ------------------------------------------------------------------ */
    /*  Build                                                             */
    /* ------------------------------------------------------------------ */

    function build(container, data, siteBase, seed) {
        var kgData = ns.kgData;
        var kgUI = ns.kgUI;
        var categories = (data.categories || []).map(function (cat) {
            return { name: ns.snapshotText(cat.name), key: cat.name };
        });
        var maxStrength = (data.stats || {}).maxStrength || 1;
        var colorOf = colorOfIn(categories);

        var graph = ns.ForceGraph.create(container, {
            nodes: kgData.toNodeSpecs(data.nodes, siteBase),
            categories: categories,
            seed: seed,
            colorOf: colorOf,
            haloOf: haloOf,
            forces: kgData.buildForces(maxStrength),
            tooltip: kgUI.tooltipRows(categories, colorOf),
            announce: kgUI.announcer(categories),
            ariaLabel: t('kgCanvasLabel', 'A graph of everything this record is connected to. Use the arrow keys to move between connected entities and Enter to select one.')
            // No onActivate: a click selects rather than navigates. The link to the
            // record lives in the detail card, so leaving the page is always a
            // second, deliberate act — and works identically on a finger.
        });

        graph.setGraph({
            nodes: data.nodes,
            links: kgData.toLinkSpecs(data.edges, maxStrength)
        }, false);
        graph.resize();

        // The detail card lives INSIDE the stage so it follows the graph into
        // fullscreen; the click that selects a node is what reveals it.
        var card = kgUI.buildDetailCard(graph, categories, colorOf);
        container.appendChild(card.el);
        graph.onSelect(card.show);

        // Chrome below the stage: legend, gesture hint, text alternative. Below —
        // never over the canvas — the same rule the module's map legends follow.
        var panel = container.parentElement;
        var legend = ns.graphChrome.buildLegend(graph, categories, colorOf);
        var list = kgUI.buildListPanel(graph, categories);
        if (panel) {
            panel.appendChild(legend.el);
            panel.appendChild(kgUI.buildHint());
            panel.appendChild(list.el);
        }
        graph.onTheme(legend.recolour);
        // An open list follows what is drawn: a chip's own handler has hidden or
        // shown its category by the time the click reaches the legend.
        legend.el.addEventListener('click', function (e) {
            if (e.target.closest && e.target.closest('.rv-kg-legend-chip')) list.refresh();
        });

        var block = container.closest('.knowledge-graph-block');
        if (block) {
            // The legend is not rebuilt on a filter change: filters only ever remove
            // nodes, so the chips built from the full graph stay a valid superset.
            kgUI.mountToolbar(block, graph, data, function (state) {
                var filtered = kgData.filterGraph(data.nodes, data.edges, state);
                graph.setGraph({
                    nodes: filtered.nodes,
                    links: kgData.toLinkSpecs(filtered.edges, maxStrength)
                }, true);
                list.refresh();
            });
        }

        // A located item also gets a map; MapLibre loads only in that case. It goes
        // in the disclosure panel with the rest of the chrome (fullscreen lays that
        // panel out as a column and hides the map, which is not what fullscreen is
        // for), and mount() is a no-op when the item has no coordinates.
        if (data.itemMap) {
            ns.itemLocationMap.mount(panel || container.parentElement, data.itemMap, siteBase);
        }
    }

    /* ------------------------------------------------------------------ */
    /*  Init                                                              */
    /* ------------------------------------------------------------------ */

    function initKnowledgeGraph(container, state, retry) {
        if (!container.dataset.itemId) return;
        var siteBase = container.dataset.siteBase || '';
        var seed = parseInt(container.dataset.itemId, 10) || 1;

        return ns.kgData.load(container).then(function (data) {
            if (!data || !data.nodes || data.nodes.length < 2) {
                state.empty(t('kgNoRelationships', 'This record has no connections to show.'));
                return;
            }
            if (typeof d3 === 'undefined' || !d3.forceSimulation) {
                throw new Error('d3-force is not available');
            }
            ns.setChildren(container);
            build(container, data, siteBase, seed);
            state.ready(t('kgReady', 'Knowledge graph ready.'));
        }).catch(function (err) {
            console.error('DreVisualizations:', err);
            state.error(t('visualizationLoadError', 'The visualisation could not be loaded.'), retry);
        });
    }

    /**
     * Lazy-mount: the graph sits below the item metadata, so defer the d3-force
     * stack and the render until the block nears the viewport (ns.mountWhenVisible).
     * Note it asks for d3 ONLY — an item page whose one viz block is the graph never
     * downloads ECharts, and MapLibre follows later if the item has coordinates.
     */
    function mount(container) {
        var state = ns.asyncState(container);
        function run() {
            state.loading();
            ns.ensureLibs({ d3: true })
                .then(function () { return initKnowledgeGraph(container, state, run); })
                .catch(function (err) {
                    console.error('DreVisualizations:', err);
                    state.error(t('visualizationLoadError', 'The visualisation could not be loaded.'), run);
                });
        }
        ns.mountWhenVisible(container, run);
    }

    function init() {
        var cs = document.querySelectorAll('.knowledge-graph-container');
        for (var i = 0; i < cs.length; i++) mount(cs[i]);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
