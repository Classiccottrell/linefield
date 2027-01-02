// Compare the ten actual Layout downloads with the files in the review.
// node tools/test-type-examples.mjs [combined Linefield checkout]
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = process.argv[2] ? resolve(process.argv[2]) : fileURLToPath(new URL('..', import.meta.url));
const review = new URL('../docs/reviews/2026-12-31-release/type-studies.html', import.meta.url);
const browser = await chromium.launch({ args: ['--disable-accelerated-2d-canvas', '--use-angle=swiftshader'] });
try {
  const site = 'http://linefield.localhost';
  const issues = [];
  const page = await browser.newPage({ viewport: { width: 1360, height: 845 }, reducedMotion: 'reduce' });
  page.on('pageerror', error => issues.push(error.message));
  await page.goto(review.href);
  const examples = await page.locator('#content').evaluate(node =>
    JSON.parse(node.textContent).map(({ slug, headline, checksum }) => ({ slug, headline, checksum })));
  assert.equal(examples.length, 10);

  // Keep the two checkouts isolated. Only the local candidate is served.
  await page.route('**/*', async route => {
    const { origin, pathname } = new URL(route.request().url());
    if (origin !== site) return route.abort();
    const path = resolve(root, '.' + pathname + (pathname.endsWith('/') ? 'index.html' : ''));
    if (!path.startsWith(resolve(root) + sep)) return route.abort();
    try {
      await route.fulfill({ path });
    } catch (error) {
      issues.push(error.message);
      await route.abort();
    }
  });
  await page.goto(site + '/layout/');
  const ready = '#paper[aria-busy=false]';
  await page.waitForSelector(ready);
  for (const { slug, headline, checksum } of examples) {
    await page.click('#examples');
    const match = page.locator('#study-choices button').filter({
      has: page.locator('img[src$="/' + slug + '.webp"]'),
    });
    assert.equal(await match.count(), 1, 'Missing example ' + slug + '. Use the combined gallery and Layout.');
    await match.click();
    await page.waitForSelector(ready);
    assert.equal(await page.inputValue('#drawing'), slug);
    assert.equal((await page.inputValue('#headline')).replace(/\s+/g, ' '), headline);
    assert(await page.isChecked('#separate') && await page.isChecked('#include'));
    const [file] = await Promise.all([page.waitForEvent('download'), page.click('#download')]);
    assert.equal(file.suggestedFilename(), slug + '-layout.html');
    const bytes = await readFile(await file.path());
    assert.equal(createHash('sha256').update(bytes).digest('hex'), checksum, slug + ' export changed');
    console.log('  ok', slug, bytes.length);
  }
  assert.deepEqual(issues, []);
  console.log(examples.length, 'fresh editor downloads match the release');
} finally {
  await browser.close();
}
