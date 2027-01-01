// tools/test-source.mjs — every Source button downloads exact, unbaked bytes.
import { serveRepo } from './serve.mjs';
import { select } from './targets.mjs';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const pieces = select(JSON.parse(readFileSync(join(ROOT, 'pieces.json'), 'utf8')));
const { server, base } = await serveRepo(ROOT, 0);
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const { slug } of pieces) {
    const sourcePath = join(ROOT, 'pieces', slug, 'index.html');
    await page.goto(`${base}/pieces/${slug}/?preview=1`);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.click('#btn-source'),
    ]);
    const actual = readFileSync(await download.path());
    const expected = readFileSync(sourcePath);
    if (!actual.equals(expected)) throw new Error(`${slug}: Source download differs from index.html`);
    console.log(`  ok   ${slug}`);
  }
} finally {
  await browser.close();
  server.close();
}
console.log(`\nall ${pieces.length} Source downloads match their unbaked index.html`);
