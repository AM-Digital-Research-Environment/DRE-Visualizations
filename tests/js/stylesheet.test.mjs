import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// The stylesheet states its dark aliases twice, once for the OS preference and
// once for an explicit [data-theme="dark"], because CSS cannot share one rule
// between a media query and a selector. The two must say the same thing.
const css = readFileSync(new URL('../../asset/css/dre-visualizations.css', import.meta.url), 'utf8')
  .replace(/\r\n/g, '\n');

/** The custom-property declarations of the first rule body after `marker`, comments dropped. */
function declarations(marker) {
  const start = css.indexOf(marker);
  assert.notEqual(start, -1, `the stylesheet has ${marker}`);
  const open = css.indexOf('{', start + marker.length - 1);
  const close = css.indexOf('}', open);
  return css.slice(open + 1, close)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split(';')
    .map((line) => line.trim().replace(/\s+/g, ' '))
    .filter(Boolean);
}

test('the OS-preference and explicit dark blocks declare the same aliases', () => {
  const preference = declarations(':root:not([data-theme="light"]) body:not([data-theme="light"]) {');
  const explicit = declarations('body[data-theme="dark"] {');
  assert.ok(preference.length >= 20, 'the dark block declares the aliases');
  assert.deepEqual(explicit, preference);
});
