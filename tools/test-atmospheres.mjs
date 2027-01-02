// Run a real period at a narrow viewport. Checking the poster alone
// missed the 15 seconds Beacons spent with its active summits offscreen.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { DETERMINISTIC_INIT } from './deterministic.mjs';
import { serveRepo } from './serve.mjs';

const catalogue = JSON.parse(readFileSync(new URL('../pieces.json', import.meta.url), 'utf8'));
const requested = process.argv.slice(2);
for (const key of requested) assert(catalogue.some(p => p.slug === key), 'Unknown drawing: ' + key);
// Keep the loop duration and immediate print check for each drawing together.
const studies = [
  ['old-road', 60, 'relief', 1.7], ['beacons', 60, 'fires', 6],
  ['wireframe-lattice', 24, 'tension', 0.2], ['globe', 20, 'belt', 0.3],
  ['thunderhead', 32, 'shear', -0.73], ['fog-bank', 36, 'spill', 0.1],
  ['grain-mask', 24, 'opening', 0.05], ['vent-plume', 28, 'current', 0.95],
  ['marine-snow', 64, 'slant', 0.77], ['siphonophore', 36, 'bend', 0.1],
].filter(([slug]) => !requested.length || requested.includes(slug));
if (!studies.length) {
  console.log('No changes to drawings with loop and print checks.');
  process.exit(0);
}
const { server, base } = await serveRepo(fileURLToPath(new URL('../', import.meta.url)), 0);
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true, reducedMotion: 'no-preference',
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(DETERMINISTIC_INIT);
  for (const [slug, seconds] of studies) {
    await page.goto(base + '/pieces/' + slug + '/?preview=1');
    const title = catalogue.find(piece => piece.slug === slug).title;
    assert.equal(await page.locator('.lf-work').textContent(), title, slug + ' has a different editor title');
    const result = await page.evaluate(seconds => {
      const canvas = document.querySelector('#canvas');
      const context = canvas.getContext('2d');
      const frame = () => context.getImageData(0, 0, canvas.width, canvas.height).data;
      const light = data => {
        let bright = 0;
        for (let i = 0; i < data.length; i += 4) if (data[i] > 100) bright++;
        return bright;
      };
      window.__step(1);
      const start = frame(), highlights = [light(start)];
      let moved = false;
      // Respect the loop's long-frame clamp. Sample the distribution
      // of the light every second, including the final handoff.
      for (let second = 1; second <= seconds; second++) {
        for (let i = 0; i < 10; i++) window.__step(100);
        const pixels = frame();
        highlights.push(light(pixels));
        if (second < seconds && !moved) moved = pixels.some((v, i) => v !== start[i]);
      }
      return {
        width: canvas.width, height: canvas.height, moved,
        different: frame().reduce((n, v, i) => n + (v !== start[i]), 0),
        min: Math.min(...highlights), max: Math.max(...highlights),
      };
    }, seconds);
    assert.deepEqual([result.width, result.height], [390, 800], slug + ' changed viewport');
    assert.ok(result.moved, slug + ' stayed still');
    assert.equal(result.different, 0, slug + ' did not return to its starting pixels');
    assert.ok(result.min > 20, slug + ' lost its highlights');
    if (slug === 'beacons') {
      assert.ok(result.min > 0.3 * result.max, 'The active fire left the phone crop');
    }
    console.log(slug, seconds + 's', 'highlights', result.min, 'to', result.max);
  }

  // A release on a slider and Export can happen before the next frame.
  // Set Speed to zero, change a real setting and export on the same tick.
  // Compare the actual download against the one after a settled redraw.
  async function download(id, change) {
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      page.evaluate(({ id, change }) => {
        if (change) window.__LF_PANEL__.setValue(...change);
        document.getElementById('btn-' + id).click();
      }, { id, change }),
    ]);
    const bytes = readFileSync(await file.path());
    await file.delete();
    return bytes;
  }
  for (const [slug, , ...change] of studies) {
    for (const id of ['png-2x', 'png-4x', 'svg']) {
      await page.goto(base + '/pieces/' + slug + '/?preview=1');
      await page.evaluate(() => {
        window.__LF_PANEL__.setValue('speed', 0);
        window.__step(16);
      });
      const before = await download(id);
      const immediate = await download(id, change);
      await page.evaluate(() => {
        window.__step(0);
        window.__step(200);
      });
      const settled = await download(id);
      assert.ok(!before.equals(settled), slug + ' ' + id + ' ignored ' + change[0]);
      assert.ok(immediate.equals(settled), slug + ' ' + id + ' captured stale settings');
    }
  }
  console.log('Immediate print checks passed in both PNG sizes and SVG for', studies.length, 'drawings.');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
}
