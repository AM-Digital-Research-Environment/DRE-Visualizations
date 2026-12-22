/**
 * String literals in PHP source, as the translation tools read them: the
 * extractor (scripts/extract-translations.mjs) and the list of texts the
 * snapshot carries (client-strings.mjs) recognise the same `// @translate`.
 */
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

/** One PHP string literal; its body is group 1 (single quotes) or 2 (double). */
export const PHP_STRING = String.raw`(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")`;

/** A literal that ends its line, closing brackets aside, before `// @translate`. */
const MARKER = new RegExp(PHP_STRING + String.raw`[ \t,;)\]]*//[ \t]*@translate`, 'g');

/** Unescape a matched literal into its runtime value, from groups `a` (single) and `b` (double). */
export function phpValue(match, a = 1, b = 2) {
  if (match[a] !== undefined) return match[a].replace(/\\([\\'])/g, '$1');
  return match[b].replace(/\\([nt"\\])/g, (_, ch) => ({ n: '\n', t: '\t' })[ch] ?? ch);
}

/** The `// @translate` literals of one source, as `{ text, index }`. */
export function markedStrings(source) {
  return [...source.matchAll(MARKER)].map((match) => ({ text: phpValue(match), index: match.index }))
    .filter(({ text }) => text !== '');
}

/** Every .php / .phtml file under `dir`, in a stable order. */
export function* phpFilesIn(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* phpFilesIn(path);
    else if (/\.(?:phtml|php)$/.test(entry.name)) yield path;
  }
}
