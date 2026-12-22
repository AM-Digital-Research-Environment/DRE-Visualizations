/**
 * The string collector (scripts/lib/client-strings.mjs) finds every English
 * text the browser code can show, or says which one it cannot read: a string it
 * skipped in silence stays English on a translated page.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { callArguments, collectClientStrings } from '../../scripts/lib/client-strings.mjs';

/** What the collector makes of one source file. */
function collect(source) {
  const root = mkdtempSync(join(tmpdir(), 'rv-strings-'));
  try {
    mkdirSync(join(root, 'asset', 'js'), { recursive: true });
    writeFileSync(join(root, 'asset', 'js', 'dashboard-registry.js'), '');
    writeFileSync(join(root, 'asset', 'js', 'page.js'), source);
    return collectClientStrings(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test('a plural is collected whatever its count is computed from', () => {
  const { strings, conflicts } = collect(`
    ns.plural(Object.keys(counts).length, 'country', 'country', 'countries', true);
    ns.plural(total(a, [b, c]), 'item', 'item', 'items');
    ns.plural(n, 'song', "one song", 'songs');
  `);
  assert.deepEqual(conflicts, []);
  assert.deepEqual(strings, {
    countryOne: 'country', countryOther: 'countries', itemOne: 'item', itemOther: 'items', songOne: 'one song', songOther: 'songs',
  });
});

test('a key whose English is not written out fails instead of going missing', () => {
  assert.match(collect("ns.t('greeting', 'Hello ' + name);").conflicts.join(), /greeting.*page\.js/);
  assert.match(collect("ns.plural(n, 'member', one, 'Members');").conflicts.join(), /member/);
  assert.deepEqual(collect("ns.t('chartLabel.' + key, english); format('x', y); list.t('no', y);").conflicts, []);
});

test('arguments are split at their own commas only', () => {
  assert.deepEqual(callArguments("a, [b, 'c,)'], { e: 1, g: 2 })", 0), ['a', "[b, 'c,)']", '{ e: 1, g: 2 }']);
  assert.deepEqual(callArguments("a, g(b, c), 'd)')", 0), ['a', 'g(b, c)', "'d)'"]);
});
