#!/usr/bin/env node
/**
 * Gettext extractor → language/template.pot
 *
 *   node scripts/extract-translations.mjs           (npm run i18n:extract)
 *   node scripts/extract-translations.mjs --check   (npm run i18n:check)
 *
 * This writes the template the translations start from. Modelled on DRE-theme's
 * extractor of the same name, so the two catalogues have one shape; a Node
 * script because the module is developed without the gettext tools (or PHP) installed.
 *
 * Three sources:
 *   - PHP: $this->translate('X'), $view->translate('X'), $translate('X'),
 *     ->translatePlural('one', 'many', $n), and 'X' // @translate markers, in
 *     Module.php, src/ and view/;
 *   - the browser: every English source string in config/client-strings.json
 *     (generated from the ns.t() calls by `npm run build`). Module.php
 *     translates each through the same translator before it reaches
 *     window.RV_I18N, so they belong in the same catalogue. Its `snapshot`
 *     list holds the texts the precompute writes (ns.snapshotText);
 *   - config/amira-profile.json: the labels and the featured collections'
 *     descriptions the installation profile configures.
 *
 * --check fails (exit 1) when template.pot is out of date instead of
 * rewriting it, or when a translation (language/*.po) is incomplete, breaks a
 * placeholder or a typographic rule, or differs from its compiled .mo
 * (scripts/lib/po.mjs). `npm run check` runs it.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { checkCatalogues, checkTranslations } from './lib/po.mjs';
import { PHP_STRING, markedStrings, phpFilesIn, phpValue } from './lib/php-strings.mjs';

const ROOT = join(import.meta.dirname, '..');
const OUT_DIR = join(ROOT, 'language');
const OUT = join(OUT_DIR, 'template.pot');
const CHECK = process.argv.includes('--check');

const PLURAL_SEPARATOR = '\u0000';
const entries = new Map();

function record(key, ref) {
  if (!entries.has(key)) entries.set(key, new Set());
  entries.get(key).add(ref);
}

/** Escape a runtime string for a .po msgid. */
function poEscape(s) {
  return s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\t/g, '\\t');
}

const RE_TRANSLATE = new RegExp(`(?:->|\\$)translate\\s*\\(\\s*${PHP_STRING}`, 'g');
const RE_PLURAL = new RegExp(`(?:->|\\$)translatePlural\\s*\\(\\s*${PHP_STRING}\\s*,\\s*${PHP_STRING}`, 'g');

const lineOf = (src, index) => src.slice(0, index).split('\n').length;

const phpFiles = [join(ROOT, 'Module.php'), ...phpFilesIn(join(ROOT, 'src')), ...phpFilesIn(join(ROOT, 'view'))];
for (const file of phpFiles) {
  const rel = relative(ROOT, file).split(sep).join('/');
  const src = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  for (const m of src.matchAll(RE_PLURAL)) {
    const single = phpValue(m);
    const plural = phpValue(m, 3, 4);
    if (single) record(`${single}${PLURAL_SEPARATOR}${plural}`, `${rel}:${lineOf(src, m.index)}`);
  }
  for (const m of src.matchAll(RE_TRANSLATE)) {
    const s = phpValue(m);
    if (s) record(s, `${rel}:${lineOf(src, m.index)}`);
  }
  for (const { text, index } of markedStrings(src)) record(text, `${rel}:${lineOf(src, index)}`);
}

const client = JSON.parse(readFileSync(join(ROOT, 'config', 'client-strings.json'), 'utf8'));
for (const [key, english] of Object.entries(client.strings || {})) {
  if (typeof english === 'string' && english !== '') record(english, `config/client-strings.json:${key}`);
}
// Snapshot texts without a marked literal: the labels the profile configures.
// `snapshot.core` is Omeka's own vocabulary, translated by its catalogue.
for (const english of client.snapshot.module) {
  if (!entries.has(english)) record(english, 'config/amira-profile.json');
}
// The words the profile adds to a featured collection's card; its title is a name.
const profile = JSON.parse(readFileSync(join(ROOT, 'config', 'amira-profile.json'), 'utf8'));
for (const { slug, description, partner } of profile.featuredCollections) {
  for (const english of [description, partner]) if (english) record(english, `config/amira-profile.json:${slug}`);
}

// Deterministic order so the POT does not churn between runs.
const sorted = [...entries.keys()].sort((a, b) => a.localeCompare(b, 'en'));

// Interface copy is British English, as the DRE theme's wording glossary
// (docs/DESIGN-INTEGRATION.md) requires and translations key on: catch the
// American spellings that have slipped in before. The module's and its
// repository's names are proper nouns and keep their spelling.
const AMERICAN = /visualiz|organiz|recogniz|customiz|prioritiz|minimiz|maximiz|normaliz|summariz|categoriz|analyz|\bcolor|\bcenter|behavior|favorite|\bgray\b|\b(?:label|cancel|model|travel)(?:ed|ing)\b|\bcatalog\b/i;
const american = sorted.filter((key) => AMERICAN.test(key.replace(/DRE[ -]Visualizations/g, '')));
if (american.length) {
  console.error('American spelling in interface copy (use British English, e.g. "visualisation"):');
  for (const key of american) console.error(`  ${key.split(PLURAL_SEPARATOR).join(' / ')}  (${[...entries.get(key)].join(', ')})`);
  process.exit(1);
}

const header = `# DRE Visualizations (Omeka S module)
# Translation template. Regenerate with: npm run i18n:extract
#
# To add a language, copy this file to language/<locale>.po (e.g. de_DE.po),
# fill in the msgstr values and compile it with: npm run build:mo
# Strings referenced from config/client-strings.json are shown in the browser;
# Module.php translates them through this catalogue into window.RV_I18N.
#
msgid ""
msgstr ""
"Project-Id-Version: DRE Visualizations\\n"
"Report-Msgid-Bugs-To: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/issues\\n"
"MIME-Version: 1.0\\n"
"Content-Type: text/plain; charset=UTF-8\\n"
"Content-Transfer-Encoding: 8bit\\n"
"Plural-Forms: nplurals=2; plural=(n != 1);\\n"
`;

let body = '';
for (const key of sorted) {
  body += '\n';
  for (const ref of [...entries.get(key)].sort()) body += `#: ${ref}\n`;
  if (key.includes(PLURAL_SEPARATOR)) {
    const [single, plural] = key.split(PLURAL_SEPARATOR);
    body += `msgid "${poEscape(single)}"\nmsgid_plural "${poEscape(plural)}"\nmsgstr[0] ""\nmsgstr[1] ""\n`;
  } else {
    body += `msgid "${poEscape(key)}"\nmsgstr ""\n`;
  }
}
const pot = header + body;

if (CHECK) {
  const current = existsSync(OUT) ? readFileSync(OUT, 'utf8') : '';
  // A Windows checkout may materialize the file as CRLF; compare LF content.
  if (current.replace(/\r\n/g, '\n') !== pot) {
    console.error('language/template.pot is out of date — run: npm run i18n:extract');
    process.exit(1);
  }
  const catalogues = checkCatalogues(OUT_DIR);
  const problems = [...catalogues.problems, ...checkTranslations(OUT_DIR)];
  if (problems.length) {
    console.error(`Translations: ${problems.length} problem(s)`);
    for (const problem of problems) console.error('  ' + problem);
    process.exit(1);
  }
  console.log(`Translations: template.pot up to date (${sorted.length} strings), ${catalogues.files} translation(s) complete.`);
} else {
  if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(OUT, pot, 'utf8');
  console.log(`Translations: wrote language/template.pot (${sorted.length} strings).`);
}
