/**
 * Dashboard core: reveal-on-scroll. Observes server-rendered
 * [data-rv-reveal] nodes as soon as it loads, so it comes late in the order.
 *
 * Source file of the generated asset/js/dashboard-core.js (see base.js).
 */
(function () {
    'use strict';

    var ns = window.RV = window.RV || {};

    /* ------------------------------------------------------------------ */
    /*  Reveal-on-scroll (shared)                                          */
    /*                                                                      */
    /*  Fade + rise elements as they enter the viewport, one-shot. Mirrors  */
    /*  the amira dashboard's revealOnScroll action. Two ways to use it:    */
    /*   - dynamic nodes (e.g. masonry tiles built in JS): call             */
    /*     ns.revealOnScroll(node, {delay}) right after creating them;      */
    /*   - server-rendered nodes: add a `data-rv-reveal="<delayMs>"`        */
    /*     attribute and the auto-init below observes them on load.         */
    /*  The CSS (`[data-reveal=hidden|shown]`) does the actual transition,  */
    /*  and honours prefers-reduced-motion; with JS off, nodes stay visible */
    /*  (no `data-reveal` is ever set).                                     */
    /*                                                                      */
    /*  The theme's asset/js/reveal.js observes the same attribute (its     */
    /*  resource cards carry it) and can run on the same page, so this one  */
    /*  behaves as the theme's does: reduced motion is read when used, the  */
    /*  observer's root is the viewport's own edge, and an element already  */
    /*  on screen, or already given a `data-reveal` state by either script, */
    /*  is left alone.                                                      */
    /* ------------------------------------------------------------------ */

    ns._revealObserver = null;
    function revealObserver() {
        if (ns._revealObserver) return ns._revealObserver;
        if (!('IntersectionObserver' in window)) return null;
        // No negative rootMargin: with a shrunk root, an element starting in
        // its bottom strip on a page too short to scroll it higher never
        // intersected and stayed at opacity 0.
        ns._revealObserver = new IntersectionObserver(function (entries, obs) {
            entries.forEach(function (e) {
                if (!e.isIntersecting) return;
                var el = e.target;
                var delay = +(el.dataset.rvRevealDelay || 0);
                if (delay > 0) {
                    setTimeout(function () { el.setAttribute('data-reveal', 'shown'); }, delay);
                } else {
                    el.setAttribute('data-reveal', 'shown');
                }
                obs.unobserve(el);
            });
        });
        return ns._revealObserver;
    }

    ns.revealOnScroll = function (node, opts) {
        opts = opts || {};
        // Reduced motion (read now: it can change while the page is open) or
        // no IntersectionObserver → leave the node visible.
        if (ns.prefersReducedMotion()) return;
        // Already hidden or shown by an observer, this one or the theme's.
        if (node.hasAttribute('data-reveal')) return;
        var obs = revealObserver();
        if (!obs) return;
        if (opts.delay) node.dataset.rvRevealDelay = String(opts.delay);
        node.setAttribute('data-reveal', 'hidden');
        obs.observe(node);
    };

    function initReveal() {
        if (ns.prefersReducedMotion() || !('IntersectionObserver' in window)) return;
        var els = document.querySelectorAll('[data-rv-reveal]:not([data-reveal])');
        // Only what is still below the fold waits to arrive: elements already
        // on screen have been painted, and hiding them would flash them out
        // and back in and delay the largest paint. All reads before any write.
        var fold = window.innerHeight;
        var pending = Array.prototype.filter.call(els, function (el) {
            return el.getBoundingClientRect().top >= fold;
        });
        pending.forEach(function (el) {
            var d = parseInt(el.getAttribute('data-rv-reveal'), 10);
            ns.revealOnScroll(el, { delay: isFinite(d) ? d : 0 });
        });
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initReveal, { once: true });
    } else {
        initReveal();
    }
})();
