// tools/test-baked.mjs — every baked download must render standalone.
// Run: node tools/test-baked.mjs
// This is the check that would have caught project.js being missing from the
// bake list, which shipped blank exports for two pieces for a whole
// sub-project while every other gate reported green.
import { chromium } from 'playwright';
import { readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkExport } from './check-export.mjs';
import { select } from './targets.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const files = select(readdirSync(join(ROOT, 'downloads')).filter(f => f.endsWith('.html')),
  process.argv.slice(2), file => file.slice(0, -5));
if (!files.length) {
  console.error('no downloads/*.html — run `npm run build` first');
  process.exit(1);
}

const browser = await chromium.launch();
const failures = [];
try {
  for (const file of files) {
    await checkExport(browser, join(ROOT, 'downloads', file), file, failures);
  }
} finally {
  await browser.close();
}
if (failures.length) {
  console.error('\nbaked exports failed:\n  ' + failures.join('\n  '));
  process.exit(1);
}
console.log(`\nall ${files.length} baked exports render standalone`);
