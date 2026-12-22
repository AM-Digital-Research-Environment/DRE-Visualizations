/** The catalogue checks of scripts/lib/po.mjs, and that every text a snapshot holds is in the list the browser translates. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { FRENCH_PLURALS, checkTranslations, compileMo, coverageProblems, frenchProblems, isCompiled, parsePo, placeholderMismatches } from '../../scripts/lib/po.mjs';
import { markedStrings } from '../../scripts/lib/php-strings.mjs';

const ROOT = join(import.meta.dirname, '..', '..');
const read = (path) => readFileSync(join(ROOT, path), 'utf8');
const PO = `msgid ""
msgstr ""
"Plural-Forms: ${FRENCH_PLURALS}\\n"

msgid "{count} of %s"
msgstr "{count} sur %s"

msgid "%s image"
msgid_plural "%s images"
msgstr[0] "%s image"
msgstr[1] "%s images"
msgstr[2] "%s images"
`;
const POT = PO.replace(/^msgstr(\[\d\])? "[^"]+"$/gm, 'msgstr$1 ""');

test('a translation keeps the placeholders of both kinds', () => {
  assert.deepEqual(placeholderMismatches(PO), []);
  assert.match(placeholderMismatches(PO.replace('"{count} sur', '"{nombre} sur'))[0], /uses 1\$s, \{nombre\} but msgid/);
  assert.match(placeholderMismatches(PO.replace('sur %s', 'sur'))[0], /uses \{count\} but msgid/);
  assert.match(placeholderMismatches(PO.replace('msgstr[1] "%s', 'msgstr[1] "%s {n}'))[0], /\{n\}, which msgid/);
});

test('an incomplete translation, a foreign plural rule and English spacing are reported', () => {
  assert.deepEqual([...coverageProblems(POT, PO, 'fr.po'), ...frenchProblems(PO, 'fr.po')], []);
  assert.match(coverageProblems(POT, PO.replace('"{count} sur %s"', '""'), 'fr.po')[0], /not fully translated/);
  assert.match(coverageProblems(POT, PO.replace('msgstr[2] "%s images"\n', ''), 'fr.po')[0], /3 form/);
  assert.match(frenchProblems(PO.replace('nplurals=3', 'nplurals=2'), 'fr.po')[0], /must be core's/);
  for (const [text, wrong] of [['Vues\u00a0: 3', 0], ['Vues : 3', 1], ['Vues: 3', 1], ['d’ici', 0], ["d'ici", 1], ['Prêt\u202f!', 0], ['Prêt !', 1], ['5\u202f%', 0], ['5 %', 1]]) {
    assert.equal(frenchProblems(PO.replace('{count} sur %s', text), 'fr.po').length, wrong, text);
  }
});

test('the committed translations are complete, compiled and loadable beside core\'s', () => {
  assert.equal(isCompiled(PO, compileMo(PO)), true);
  assert.equal(isCompiled(PO.replace('sur', 'de'), compileMo(PO)), false);
  assert.deepEqual(checkTranslations(join(ROOT, 'language')), []);
  assert.ok(readdirSync(join(ROOT, 'language')).includes('fr.mo'));
});

test('a marked PHP literal is found whatever closes its line', () => {
  const texts = (source) => markedStrings(source).map(({ text }) => text);
  assert.deepEqual(texts("'a' => 'It\\'s one', // @translate\n...$f($x, 'Two'), // @translate\n['text' => \"Three\"], // @translate\n'four'; // no marker\n"),
    ["It's one", 'Two', 'Three']);
});

// The snapshot has no catalogue of its own: a title or description the
// precompute writes without `// @translate` would stay English in silence.
test('every title and description in the golden snapshot can be translated', () => {
  const { snapshot, strings } = JSON.parse(read('config/client-strings.json'));
  const known = new Set([...snapshot.module, ...snapshot.core, ...Object.values(strings)]);
  const translated = new Set(parsePo(read('language/fr.po')).map((entry) => entry.msgid));
  let seen = 0;
  const expect = (text, where) => { seen++; assert.ok(known.has(text), `${where}: ${text}`); };
  for (const name of readdirSync(join(ROOT, 'tests/golden/item-dashboards'))) {
    const data = JSON.parse(read(`tests/golden/item-dashboards/${name}`));
    const parts = data.descriptionParts || {};
    for (const text of Object.values(data.labels || {})) expect(text, name);
    for (const [key, text] of Object.entries(data.descriptions || {})) if (!parts[key]) expect(text, `${name} ${key}`);
    for (const part of Object.values(parts).flat()) {
      expect(part.text, name);
      for (const value of Object.values(part.params || {})) if (Array.isArray(value)) value.forEach((text) => expect(text, name));
    }
  }
  assert.ok(seen > 50, `${seen} texts checked`);
  for (const text of JSON.parse(read('tests/golden/communities/entity-graph.json')).types) expect(text, 'entity-graph');
  for (const text of JSON.parse(read('tests/golden/item-dashboards/spatial-exploration.json')).types) expect(text, 'spatial-exploration');
  for (const text of snapshot.module) assert.ok(translated.has(text), `not in fr.po: ${text}`);
  assert.deepEqual(snapshot.core.filter((text) => translated.has(text) && !Object.values(strings).includes(text)), [], 'core\'s vocabulary is left to core');
});
