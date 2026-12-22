/**
 * Collects every English text a page may have to translate in the browser.
 *
 * collectClientStrings(): every interface string the browser code can show, as key → English:
 *
 *   - each literal `ns.t('key', 'English')` (and the local `t('key', '…')`
 *     wrappers some files define);
 *   - each `ns.plural(n, 'key', 'one', 'other')`, as `keyOne` / `keyOther`;
 *   - the chart registry's titles and descriptions, as `chartLabel.<key>` and
 *     `chartDescription.<key>`.
 *
 * collectSnapshotStrings(): the texts the precompute writes into the snapshot,
 * which is one file for every language. The browser looks them up by their
 * English (ns.snapshotText).
 *
 * Both are written to config/client-strings.json by `npm run build`.
 * Module::clientTranslations() and Module::snapshotTranslations() pass every
 * English string through Omeka's translator, so a translation catalogue covers
 * the whole client without a hand-maintained list drifting from the code.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, sep } from 'node:path';
import vm from 'node:vm';
import { isGeneratedJs } from './frontend-sources.mjs';
import { markedStrings, phpFilesIn } from './php-strings.mjs';

const STRING = String.raw`'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"`;
const T_CALL = new RegExp(String.raw`(?:\bns\.t|(?<![\w.])t)\(\s*'([\w.]+)'\s*,\s*(${STRING})\s*\)`, 'g');
const PLURAL = new RegExp(String.raw`\bns\.plural\(\s*[^,()]+(?:\([^()]*\))?\s*,\s*'([\w.]+)'\s*,\s*(${STRING})\s*,\s*(${STRING})`, 'g');

/** Evaluate one JavaScript string literal (already matched as such). */
const literal = (source) => vm.runInNewContext(source);

export function collectClientStrings(root) {
  const jsDir = join(root, 'asset', 'js');
  const strings = new Map();
  const conflicts = [];
  const add = (key, english, where) => {
    if (!strings.has(key)) strings.set(key, { english, where });
    else if (strings.get(key).english !== english) {
      conflicts.push(`${key}: "${strings.get(key).english}" (${strings.get(key).where}) vs "${english}" (${where})`);
    }
  };

  // Sources only (asset/js and asset/js/core): a generated bundle repeats them.
  const names = readdirSync(jsDir, { recursive: true }).map((name) => String(name).split(sep).join('/')).sort();
  for (const name of names) {
    if (!name.endsWith('.js') || isGeneratedJs('js/' + name)) continue;
    const source = readFileSync(join(jsDir, name), 'utf8');
    for (const match of source.matchAll(T_CALL)) add(match[1], literal(match[2]), name);
    for (const match of source.matchAll(PLURAL)) {
      add(match[1] + 'One', literal(match[2]), name);
      add(match[1] + 'Other', literal(match[3]), name);
    }
  }

  // The registry maps chart keys to builder functions; any stand-in will do.
  const charts = new Proxy({}, { get: () => () => {} });
  const sandbox = { window: { RV: { charts } } };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(join(jsDir, 'dashboard-registry.js'), 'utf8'), sandbox);
  const { CHART_LABELS = {}, CHART_DESCRIPTIONS = {} } = sandbox.window.RV;
  for (const [key, english] of Object.entries(CHART_LABELS)) add('chartLabel.' + key, english, 'dashboard-registry.js');
  for (const [key, english] of Object.entries(CHART_DESCRIPTIONS)) {
    if (english) add('chartDescription.' + key, english, 'dashboard-registry.js');
  }

  const sorted = Object.fromEntries([...strings.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, { english }]) => [key, english]));
  return { strings: sorted, conflicts };
}

/**
 * Labels of the vocabularies Omeka installs (Dublin Core, BIBO, FOAF) that the
 * graphs draw as an edge or a node type and Omeka core's own catalogue
 * translates. They reach the snapshot from the database, so no source of this
 * module holds them; they are looked up like its own texts but stay out of its
 * template, where a second translation could contradict core's.
 */
const CORE_VOCABULARY = [
  'Academic Article', 'Article', 'Audience', 'Book', 'Chapter', 'Creator', 'Dataset', 'Document', 'Edited Book',
  'Event', 'Format', 'Group', 'Has Part', 'Image', 'Interview', 'Is Part Of', 'Is Referenced By', 'Journal',
  'Language', 'Moving Image', 'Organization', 'Physical Object', 'Provenance', 'Publisher', 'References',
  'Relation', 'Report', 'Series', 'Sound', 'Source', 'Spatial Coverage', 'Still Image', 'Temporal Coverage',
  'Text', 'Thesis', 'funded by', 'list of authors', 'list of editors', 'member',
];

/** The texts of the snapshot: this module's own (`module`) and Omeka core's (`core`). */
export function collectSnapshotStrings(root) {
  const module = new Set();
  for (const file of phpFilesIn(join(root, 'src', 'Precompute'))) {
    for (const { text } of markedStrings(readFileSync(file, 'utf8'))) module.add(text);
  }
  // The labels the installation profile gives to what has no record of its own.
  const profile = JSON.parse(readFileSync(join(root, 'config', 'amira-profile.json'), 'utf8'));
  for (const label of Object.values(profile.syntheticTypes)) module.add(label);
  for (const { section } of profile.externalCollections) module.add(section);
  for (const { label } of profile.embeddingCorpora) module.add(label);
  return {
    module: [...module].sort((a, b) => a.localeCompare(b, 'en')),
    core: CORE_VOCABULARY.filter((label) => !module.has(label)),
  };
}
