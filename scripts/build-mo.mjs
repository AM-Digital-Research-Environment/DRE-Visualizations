#!/usr/bin/env node
/**
 * Compile language/<locale>.po → language/<locale>.mo, the file Omeka loads.
 *
 *   node scripts/build-mo.mjs      (npm run build:mo; part of npm run build)
 *
 * The output is committed, like the bundles: the release zip carries no
 * toolchain. `npm run i18n:check` fails when it no longer matches its source.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { compileMo } from './lib/po.mjs';

const dir = join(import.meta.dirname, '..', 'language');
for (const name of readdirSync(dir).filter((file) => file.endsWith('.po')).sort()) {
  const mo = compileMo(readFileSync(join(dir, name), 'utf8'));
  const out = name.replace(/\.po$/, '.mo');
  writeFileSync(join(dir, out), mo);
  console.log(`Translations: wrote language/${out} (${mo.length} bytes).`);
}
