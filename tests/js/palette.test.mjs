import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// The data-colour contract (README "Theming", the theme's DESIGN.md §9):
// stops 1–6 of the categorical palette ARE the cluster's --brand-* pigments,
// duplicated in core/theme.js on purpose, so they must move in lockstep with
// the theme. scripts/lib/dre-tokens-fallback.json is the theme's generated
// token file, vendored byte for byte (VENDORED.sha256), never hand-edited.
const tokens = JSON.parse(readFileSync(new URL('../../scripts/lib/dre-tokens-fallback.json', import.meta.url), 'utf8'));
const window = { RV: {} };
vm.runInNewContext(readFileSync(new URL('../../asset/js/core/theme.js', import.meta.url), 'utf8'),
    { window, document: { documentElement: {} } }, { filename: 'asset/js/core/theme.js' });
// Arrays made in the sandbox have its prototypes: compare copies.
const ns = window.RV;

test('palette stops 1–6 are the --brand-* tokens, in the documented order', () => {
    const brand = ['--brand-green', '--brand-gelb', '--brand-hellblau', '--brand-braun', '--brand-dunkelblau', '--brand-gold']
        .map((name) => {
            assert.ok(tokens.shared[name], `${name} is in the vendored token fallback`);
            return tokens.shared[name].toLowerCase();
        });
    assert.deepEqual(Array.from(ns._PALETTE_LIGHT).slice(0, 6).map((hex) => hex.toLowerCase()), brand);
});

const luminance = (hex) => {
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
        .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
    const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
    return (high + 0.05) / (low + 0.05);
};
const blend = (a, b, t) => '#' + [1, 3, 5].map((at) => {
    const [from, to] = [a, b].map((hex) => parseInt(hex.slice(at, at + 2), 16));
    return Math.round(from + (to - from) * t).toString(16).padStart(2, '0');
}).join('');

test('words of a cloud and labels on a treemap can be read in both modes', () => {
    for (const [mode, palette] of [['light', ns._PALETTE_LIGHT], ['dark', ns._PALETTE_DARK]]) {
        const { '--surface': surface, '--ink-strong': heading } = { ...tokens.shared, ...tokens[mode] };
        for (const stop of ns.TEXT_STOPS) {
            assert.ok(contrast(palette[stop], surface) >= 4.5, `${mode}: word in ${palette[stop]}`);
        }
        for (const colour of palette) {
            const ratio = contrast(blend(surface, colour, 0.4), heading);
            assert.ok(ratio >= 4.5, `${mode}: label on a tint of ${colour}, ${ratio.toFixed(2)}`);
        }
    }
});

test('both modes have twelve distinct hues', () => {
    for (const palette of [ns._PALETTE_LIGHT, ns._PALETTE_DARK]) {
        assert.equal(palette.length, 12);
        assert.equal(new Set(palette.map((hex) => hex.toLowerCase())).size, 12);
    }
});
