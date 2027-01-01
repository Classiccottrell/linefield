// tools/browser-matrix.mjs
// Loads every piece and the gallery in each installed engine and records
// what actually works. The README's browser-support table is written from
// this output — claims in that table must come from a real run.
//
// Usage: node tools/browser-matrix.mjs

import { serveRepo } from './serve.mjs';
import { sample, variance, changedPercent } from './pixels.mjs';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// Did the canvas actually draw something, and did it change over time?
async function pieceWorks(page, url) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('favicon')) errors.push(m.text());
  });

  await page.goto(url, { waitUntil: 'load' });
  // Signal Sphere builds its geometry across several real frames.
  await page.waitForSelector('#canvas:not([data-pending])', { state: 'attached' });
  // On a loaded software renderer the first canvas read can take the
  // whole observation window. Always sample again after the first marks.
  const until = Date.now() + 3700;
  let first;
  for (;;) {
    await page.waitForTimeout(120);
    const image = await sample(page);
    if (variance(image) >= 4) {
      if (!first) { first = image; continue; }
      if (changedPercent(first, image) >= 0.05) return { rendered: true, animated: true, errors };
    }
    if (Date.now() >= until) return { rendered: !!first, animated: false, errors };
  }
}

const PIECES = JSON.parse(readFileSync(join(ROOT, 'pieces.json'), 'utf8')).map((p) => p.slug);

const { server, base } = await serveRepo(ROOT, 0);
const results = {};

for (const engineName of ['chromium', 'firefox', 'webkit']) {
  let engine;
  try {
    ({ [engineName]: engine } = await import('playwright'));
  } catch (err) {
    results[engineName] = { unavailable: `import failed: ${err.message}` };
    continue;
  }

  let browser;
  try {
    browser = await engine.launch(engineName === 'chromium'
      ? { args: ['--disable-accelerated-2d-canvas', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }
      : {});
  } catch (err) {
    results[engineName] = { unavailable: `launch failed: ${err.message}` };
    continue;
  }

  const version = browser.version();
  const pieceResults = {};

  for (const slug of PIECES) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    try {
      pieceResults[slug] = await pieceWorks(page, `${base}/pieces/${slug}/`);
    } catch (err) {
      pieceResults[slug] = { rendered: false, animated: false, errors: [String(err)] };
    }
    await context.close();
  }

  // The gallery: cards present, and the features that use engine-specific APIs.
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const galleryErrors = [];
  page.on('pageerror', (e) => galleryErrors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('favicon')) galleryErrors.push(m.text());
  });
  await page.goto(`${base}/`, { waitUntil: 'load' });
  const cards = await page.locator('article.card').count();
  const chips = await page.locator('.chip').count();
  const hasHoverQuery = await page.evaluate(
    () => typeof window.matchMedia === 'function' && 'matches' in window.matchMedia('(hover: hover)')
  );
  const hasClipboard = await page.evaluate(() => !!(navigator.clipboard && navigator.clipboard.writeText));
  await context.close();

  await browser.close();
  results[engineName] = {
    version,
    pieces: pieceResults,
    gallery: { cards, chips, hasHoverQuery, hasClipboard, errors: galleryErrors },
  };
}

server.close();

// Print a summary a human can transcribe into the README.
for (const [engine, r] of Object.entries(results)) {
  if (r.unavailable) {
    console.log(`\n${engine}: UNAVAILABLE — ${r.unavailable}`);
    continue;
  }
  const ok = Object.values(r.pieces).filter((p) => p.rendered && p.animated && !p.errors.length).length;
  console.log(`\n${engine} ${r.version}`);
  console.log(`  pieces fully working: ${ok}/${PIECES.length}`);
  for (const [slug, p] of Object.entries(r.pieces)) {
    if (!p.rendered || !p.animated || p.errors.length) {
      console.log(`  ISSUE ${slug}: rendered=${p.rendered} animated=${p.animated} errors=${p.errors.join('; ')}`);
    }
  }
  console.log(`  gallery: ${r.gallery.cards} cards, ${r.gallery.chips} chips, hover-query=${r.gallery.hasHoverQuery}, clipboard=${r.gallery.hasClipboard}, errors=${r.gallery.errors.length}`);
}
