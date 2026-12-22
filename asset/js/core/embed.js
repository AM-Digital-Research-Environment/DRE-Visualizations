/**
 * Dashboard core: the copy-embed-code buttons and the snippet they copy.
 *
 * Source file of the generated asset/js/dashboard-core.js (see base.js).
 */
(function () {
    'use strict';

    var ns = window.RV = window.RV || {};

    /* ------------------------------------------------------------------ */
    /*  Embed buttons (copy iframe snippet)                                */
    /* ------------------------------------------------------------------ */

    // The copy-embed-code affordance shared by the on-page visualizations AND the
    // /dre-embed snippet gallery: one snippet builder, one resize listener, one
    // clipboard helper, one button factory — so the embed format lives in exactly
    // one place. A block opts in by stamping data-embed-slug (+ data-site-base) on
    // its container; dashboards get a per-chart button, the single-widget blocks
    // one button for the whole block. Never shown inside an embed (dre-embed-body).

    // The copy-feedback window (DESIGN-INTEGRATION.md "Copy feedback").
    var COPIED_MS = 2000;

    // Host-side listener that resizes the iframe to the height the embed posts
    // (paired with the reporter in view/dre-visualizations/layout/embed.phtml).
    // Guarded + idempotent, so pasting several snippets on one page installs it
    // once. The escaped <\/script> keeps a copied snippet from closing an inline
    // <script> on the host page; its runtime value is a real </script>.
    /* eslint-disable no-useless-escape -- the escaped <\/script> is deliberate, see above */
    ns.embedListener = "<script>(function(){if(window.__dreEmbedResize)return;window.__dreEmbedResize=1;"
        + "window.addEventListener('message',function(e){if(!e.data||e.data.type!=='dre-embed-height')return;"
        + "var f=document.getElementsByTagName('iframe');for(var i=0;i<f.length;i++){"
        + "if(f[i].contentWindow===e.source){f[i].style.height=e.data.height+'px';}}});})();<\/script>";
    /* eslint-enable no-useless-escape */

    /** Build the copy-paste embed snippet (iframe + the resize listener). */
    ns.embedSnippet = function (src, title, height) {
        var px = Math.max(1, Math.round(Number(height) || 600));
        return '<iframe src="' + ns.escapeHtml(src) + '" title="' + ns.escapeHtml(title || '') + '"'
            + ' loading="lazy" scrolling="no" style="width:100%;border:0;height:' + px + 'px"></iframe>\n'
            + ns.embedListener;
    };

    /** Absolute embed URL for a block (and optional chart key). */
    ns.embedUrl = function (siteBase, slug, chartKey) {
        var url = ns.siteUrl(siteBase, '/dre-embed/' + slug + (chartKey ? '/' + chartKey : ''));
        // A site on another host has an absolute base: it names its own origin.
        if (/^[a-z][a-z0-9+.-]*:\/\//i.test(url)) return url;
        var origin = (window.location && window.location.origin) || '';
        return origin + url;
    };

    /** Copy through a hidden field, where the async API is missing or refused. Returns whether it worked. */
    function fallbackCopy(text) {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'absolute';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        var copied = false;
        try { copied = document.execCommand('copy'); } catch (e) { /* refused */ }
        document.body.removeChild(ta);
        return copied;
    }

    /** Copy text to the clipboard, by the async API or the fallback; rejects when neither could. */
    ns.copyToClipboard = function (text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            return navigator.clipboard.writeText(text).catch(function (error) {
                if (!fallbackCopy(text)) throw error;
            });
        }
        return fallbackCopy(text) ? Promise.resolve() : Promise.reject(new Error('Copy refused'));
    };

    /**
     * Copy feedback, the same on every surface of the product: the visible
     * label reads "Copied" for two seconds and the word is announced. The
     * labelled button hands its label to window.DREUtils.flashLabel (which
     * swaps it and announces through the theme's shared region); the icon-only
     * one swaps its glyph and name, and announces through ns.announce, which
     * also prefers DREUtils and keeps a local region for a host without it.
     */
    function flashCopied(btn, label, restoreTitle) {
        var copied = ns.t('copied', 'Copied');
        var utils = window.DREUtils;
        clearTimeout(btn._embedTimer);
        ns.setChildren(btn, [ns.iconSvg(ns.ICONS.check)].concat(label ? [label] : []));
        btn.classList.add('rv-toolbar-btn-active');
        btn.title = copied;
        if (label && utils && typeof utils.flashLabel === 'function') {
            utils.flashLabel(label, copied, COPIED_MS);
        } else {
            if (label) {
                if (!('label' in label.dataset)) label.dataset.label = label.textContent;
                label.textContent = copied;
            } else {
                btn.setAttribute('aria-label', copied);
            }
            ns.announce(copied);
        }
        btn._embedTimer = setTimeout(function () {
            ns.setChildren(btn, [ns.iconSvg(ns.ICONS.embed)].concat(label ? [label] : []));
            if (label && label.dataset.label != null) label.textContent = label.dataset.label;
            btn.classList.remove('rv-toolbar-btn-active');
            btn.title = restoreTitle;
            // Only the icon-only button had an aria-label to restore: on a
            // labelled one it would override the visible text as its name.
            if (!label) btn.setAttribute('aria-label', restoreTitle);
        }, COPIED_MS);
    }

    /**
     * A copy-embed-code button element. opts: { src, title, height, label }.
     * With `label` it renders icon + text (block-level); otherwise icon-only (the
     * dense chart toolbar). Reuses the .rv-toolbar-btn skin, so it follows the DRE
     * theme like every other control.
     */
    ns.makeEmbedButton = function (opts) {
        var labelTxt = opts.label || '';
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'rv-toolbar-btn rv-embed-btn' + (labelTxt ? ' rv-embed-btn--labeled' : '');
        var label = labelTxt ? ns.el('span', 'rv-embed-label', labelTxt) : null;
        ns.setChildren(btn, [ns.iconSvg(ns.ICONS.embed)].concat(label ? [label] : []));
        var copyTitle = ns.t('copyEmbed', 'Copy the code to put this on another website');
        btn.title = copyTitle;
        // A labelled button is named by its visible text, so "Copied" replaces
        // that name while it shows; an icon-only one needs an explicit name.
        if (!label) btn.setAttribute('aria-label', copyTitle);
        btn.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            ns.copyToClipboard(ns.embedSnippet(opts.src, opts.title, opts.height)).then(function () {
                flashCopied(btn, label, copyTitle);
            }).catch(function () {
                // Never "Copied" over an unchanged clipboard.
                var failed = ns.t('copyFailed', 'The code could not be copied.');
                btn.title = failed;
                ns.announce(failed);
            });
        });
        return btn;
    };

    /**
     * Per-chart embed buttons for an embeddable dashboard. Adds one button to each
     * chart panel's toolbar, in the embed slot (core/toolbar.js): after the export
     * buttons and before fullscreen, whichever of them the panel already has — a
     * panel built as it nears the viewport gets those later. No-op off the live
     * site or for a non-embeddable dashboard (no data-embed-slug).
     */
    ns.addEmbedButtons = function (container) {
        if (!container || !container.classList || (document.body && document.body.classList.contains('dre-embed-body'))) return;
        // Per-chart embeds are a dashboard-only surface (the standard async render
        // path). Widgets that reuse ns.renderInto must not get per-chart buttons —
        // their /dre-embed/<slug>/<chart> URL has no single-chart route and 404s.
        var dashboard = container.classList.contains('dashboard-async-container')
            ? container : container.closest('.dashboard-async-container');
        if (!dashboard) return;
        var slug = dashboard.getAttribute('data-embed-slug');
        if (!slug) return;
        var siteBase = dashboard.getAttribute('data-site-base') || '';
        var panels = container.querySelectorAll('.chart-panel');
        for (var i = 0; i < panels.length; i++) {
            (function (panel) {
                var cc = panel.querySelector('[data-chart]');
                var h3 = panel.querySelector('h3');
                if (!cc || !h3) return;
                var key = cc.getAttribute('data-chart');
                if (panel.querySelector('.rv-chart-toolbar .rv-embed-btn')) return;
                // The button reads src and title when clicked, so a tabbed
                // panel (dashboard.js showTab) rewrites them on a switch.
                panel._rvEmbed = {
                    src: ns.embedUrl(siteBase, slug, key),
                    title: ns.chartLabel ? ns.chartLabel(key) : ((ns.CHART_LABELS && ns.CHART_LABELS[key]) || key),
                    height: 520,
                    siteBase: siteBase,
                    slug: slug
                };
                ns.addToChartToolbar(panel, 'embed', ns.makeEmbedButton(panel._rvEmbed));
            })(panels[i]);
        }
    };

    /**
     * The block actions of the single-visualization blocks (entity network,
     * spatial map, semantic map, network explorer, compare, project explorer,
     * what's new): "Embed this", then fullscreen. Mounted on the stable outer
     * .resource-vis-block wrapper — never the inner container, which the
     * block's own controller rebuilds on render.
     *
     * Fullscreen expands the WHOLE block, because these blocks keep their
     * controls outside any one chart panel — the spatial exploration's picker,
     * the semantic map's colour and search controls, the compare selectors, the
     * network and what's-new tabs, the project explorer's project list — and
     * a fullscreen view without them could not be driven. A block that already
     * carries its own fullscreen in its toolbar (the entity network) says so
     * with data-fullscreen="own" on its container.
     */
    ns.setupBlockEmbedButtons = function () {
        if (document.body && document.body.classList.contains('dre-embed-body')) return;
        var hosts = document.querySelectorAll('[data-embed-slug]:not(.dashboard-async-container)');
        for (var i = 0; i < hosts.length; i++) {
            (function (host) {
                var wrap = host.closest('.resource-vis-block') || host.parentNode;
                if (!wrap || wrap._dreEmbedBtn) return;
                wrap._dreEmbedBtn = true;
                var bar = document.createElement('div');
                bar.className = 'rv-embed-block-toolbar';
                bar.setAttribute('role', 'toolbar');
                bar.setAttribute('aria-label', ns.t('blockActions', 'Visualisation actions'));
                bar.appendChild(ns.makeEmbedButton({
                    src: ns.embedUrl(host.getAttribute('data-site-base') || '', host.getAttribute('data-embed-slug')),
                    title: document.title || host.getAttribute('data-embed-slug'),
                    height: 600,
                    label: ns.t('embedThis', 'Embed this')
                }));
                if (host.getAttribute('data-fullscreen') !== 'own') {
                    bar.appendChild(ns.fullscreenButton(wrap, { className: 'rv-toolbar-btn' }));
                }
                wrap.insertBefore(bar, wrap.firstChild);
            })(hosts[i]);
        }
    };
})();
