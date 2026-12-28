/** Native Africa Re:Membered page blocks. All selections belong to one instance. */
(function (ns) {
    'use strict';

    function colours() {
        return {
            gold: ns.cssColor('--rv-ar-gold', 'wheat'),
            ink: ns.cssColor('--rv-ar-night', 'midnightblue'),
            blue: ns.cssColor('--rv-ar-blue', 'lightskyblue'),
            trail: ns.cssColor('--rv-ar-coral', 'salmon'),
            paper: ns.cssColor('--rv-ar-light', 'ivory'),
            accent: ns.cssColor('--rv-accent', 'seagreen'),
            secondary: ns.cssColor('--rv-ar-wood', 'peru'),
            muted: ns.cssColor('--rv-bg-sunken', 'whitesmoke'),
            soft: ns.cssColor('--rv-text-color', 'dimgray'),
        };
    }

    async function init(loader) {
        const state = ns.asyncState(loader);
        state.loading();
        const parent = loader.closest('.rv-remembered');
        const root = parent.querySelector('.rv-ar');
        const config = JSON.parse(parent.querySelector('.rv-remembered-data').textContent);
        const get = name => root.querySelector('[data-ar="' + name + '"]');
        const years = (config.atlas?.articles || []).map(a => a.year).filter(Number.isFinite);
        const ctx = {
            root, get, config, palette: colours(),
            minYear: years.length ? Math.min(...years) : null,
            maxYear: years.length ? Math.max(...years) : null,
            url: id => ns.itemUrl(loader.dataset.siteBase, id),
            label: a => a.year ? a.year + ' · ' + a.title : a.title,
        };
        // One module import per URL, even with several blocks on the same page.
        const three = window.RV_LIBS?.three;
        if ((get('bow') || config.atlas) && three) {
            try {
                const url = new URL(three, window.location.href);
                if (url.origin !== window.location.origin || !url.pathname.endsWith('/vendor/three.module.min.js')) {
                    throw new Error('Unexpected Three.js asset path');
                }
                // The module asset plan supplies this fixed, same-origin vendor file.
                // eslint-disable-next-line no-unsanitized/method
                ctx.three = await import(url.href);
            }
            catch (e) { console.warn('Three.js unavailable', e); }
        }
        let partial = false;
        function mount(part, run) {
            const section = get(part);
            if (!section) return;
            try { run(); }
            catch (e) {
                console.error(e);
                partial = true;
                section.replaceChildren(ns.el('p', 'rv-no-data', ns.t('visualizationLoadError', 'The visualisation could not be loaded.')));
            }
        }
        // The block takes its loader's place at once: the word counts come last, and a
        // loader left above the rest until then would pull the page up under the reader.
        loader.replaceChildren();
        loader.hidden = true;
        root.hidden = false;
        mount('atlas', () => ns.rememberedAtlas(ctx));
        mount('bow', () => { ns.rememberedReadings(ctx); ns.rememberedBow(ctx); });
        mount('start', () => ns.rememberedPaths(ctx));
        root.addEventListener('click', event => {
            const link = event.target.closest('a[href^="#"]');
            if (!link || event.defaultPrevented) return;
            event.preventDefault();
            const key = link.hash.slice(1);
            if (key.startsWith('atlas-')) ctx.gotoRecord?.(Number(key.slice(6)));
            else if (['bow', 'model-note', 'readings'].includes(key)) {
                if (key === 'model-note') get(key).open = true;
                get(key)?.scrollIntoView();
            } else ctx.story?.(key);
        });

        if (get('listening')) {
            let data;
            try {
                if (!config.words) throw new Error('Missing word counts');
                const response = await window.fetch(config.words);
                if (response.ok) data = await response.json();
            } catch (e) { console.warn(e); }
            mount('listening', () => {
                if (data?.schemaVersion !== 1) throw new Error('Missing public word counts');
                ns.rememberedScore(ctx, data);
            });
        }
        if (partial) state.partial();
        else state.ready();
    }
    function start() {
        document.querySelectorAll('.rv-remembered-loader').forEach(loader => {
            ns.mountWhenVisible(loader, () => init(loader).catch(error => {
                console.error(error);
                ns.asyncState(loader).error();
            }));
        });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})(window.RV);
