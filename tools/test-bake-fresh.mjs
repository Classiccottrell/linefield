// Exercise the real Baked HTML button and open the result offline. A
// previously built file can keep rendering even if a new shared dependency
// breaks the bake process. The cursor-modes import once failed this way.
//
// CI also compares the current animation and default values with the script
// in downloads/. A byte-identical pair only needs one offline render in
// quick QA. Different wrappers (including screen sizes) get both renders.
//
// Run: node tools/test-bake-fresh.mjs [slug ...] [--check-committed] [--smoke]
import { chromium } from 'playwright';
import { serveRepo } from './serve.mjs';
import { select } from './targets.mjs';
import { readFileSync, existsSync, readdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { checkExport } from './check-export.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const checkCommitted = process.argv.includes('--check-committed');
const smoke = process.argv.includes('--smoke');
const sources = readdirSync(join(ROOT, 'pieces'), { withFileTypes: true })
  .filter(d => d.isDirectory() && d.name !== '_template').map(d => d.name).sort();
const slugs = select(sources, process.argv.slice(2).filter(arg => arg !== '--check-committed' && arg !== '--smoke'));
if (checkCommitted && slugs.length === sources.length) {
  const extra = readdirSync(join(ROOT, 'downloads')).filter(f => f.endsWith('.html') && !sources.includes(f.slice(0, -5)));
  if (extra.length) throw new Error('Downloads without a drawing: ' + extra.join(', '));
}

function animationScript(file) {
  if (!existsSync(file)) return null;
  const html = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  return html.match(/<script>window\.__LF_BAKED_VALUES__ = [\s\S]*?<\/script>/)?.[0];
}

const { server, base } = await serveRepo(ROOT, 0);
const browser = await chromium.launch();
const tmpDir = mkdtempSync(join(tmpdir(), 'lf-bake-fresh-'));
const failures = [];

try {
  for (const slug of slugs) {
    // Bake it live: load the real piece, click its real "Baked HTML"
    // button, capture the file the real bakeHtml() download path produces.
    const bakeCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 }, deviceScaleFactor: 0.5, acceptDownloads: true,
    });
    const bakePage = await bakeCtx.newPage();
    const bakeErrors = [];
    bakePage.on('pageerror', (e) => bakeErrors.push(String(e)));
    // #btn-baked's own handler does bakeHtml(...).catch(err =>
    // console.error(...)) — a rejection there never reaches 'pageerror', it
    // only ever reaches 'console'. Without this listener a real bake
    // failure produced no named cause at all: no download ever arrives,
    // waitForEvent('download') hangs for its full default timeout, and the
    // resulting TimeoutError (a) names nothing about what actually broke
    // and (b) was uncaught here, aborting every remaining piece in the run
    // instead of failing just this one.
    bakePage.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('favicon')) bakeErrors.push(m.text()); });
    await bakePage.goto(`${base}/pieces/${slug}/`, { waitUntil: 'load' });
    await bakePage.waitForSelector('#btn-baked');
    let download;
    try {
      // Explicit, shorter than Playwright's 30s default: a real bake
      // failure is a synchronous throw inside bakeHtml (caught and logged
      // above), not slow work, so nothing legitimate needs 30s to not
      // download. 5s bounds the loop's own worst case without changing
      // what a healthy bake looks like.
      [download] = await Promise.all([
        bakePage.waitForEvent('download', { timeout: 5000 }),
        bakePage.click('#btn-baked'),
      ]);
    } catch (timeoutErr) {
      await bakeCtx.close();
      failures.push(
        bakeErrors.length
          ? `${slug}: error while baking: ${bakeErrors.join('; ')}`
          : `${slug}: bake produced no download and logged no error (${timeoutErr.message})`
      );
      continue;
    }
    const bakedPath = join(tmpDir, `${slug}.html`);
    await download.saveAs(bakedPath);
    await bakeCtx.close();
    if (bakeErrors.length) {
      failures.push(`${slug}: error while baking: ${bakeErrors.join('; ')}`);
      continue;
    }

    if (checkCommitted) {
      const fresh = animationScript(bakedPath);
      const published = animationScript(join(ROOT, 'downloads', slug + '.html'));
      if (!fresh || fresh !== published) {
        failures.push(slug + ': downloads/' + slug + '.html has different code or defaults. Run npm run build.');
        continue;
      }
      const committed = join(ROOT, 'downloads', slug + '.html');
      if (!readFileSync(committed).equals(readFileSync(bakedPath))) {
        await checkExport(browser, committed, slug + '.html', failures, '', smoke);
      }
    }

    await checkExport(browser, bakedPath, slug, failures, 'fresh bake, ', smoke);
  }
} finally {
  await browser.close();
  server.close();
  rmSync(tmpDir, { recursive: true, force: true });
}

if (failures.length) {
  console.error('\nfresh bake failures:\n  ' + failures.join('\n  '));
  process.exit(1);
}
console.log(`\nall ${slugs.length} pieces bake fresh and render standalone`);
if (checkCommitted) console.log('Committed scripts and defaults match.');
