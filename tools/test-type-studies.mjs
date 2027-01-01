// Measure the downloads from the self-contained review, with no server.
// node tools/test-type-studies.mjs [--edges] [slug ...]
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const review = new URL('../docs/reviews/2026-12-31-release/type-studies.html', import.meta.url);
const args = process.argv.slice(2);
const selected = args.filter(key => key !== '--edges');
const output = process.env.LF_TYPE_FRAMES;
if (output) await mkdir(output, { recursive: true });
const views = [
  ['wide', 1280, 800], ['square', 800, 800], ['phone', 390, 844],
];
if (args.includes('--edges')) {
  views.push(['wide', 1000, 800], ['square', 999, 800], ['square', 641, 800], ['phone', 640, 800]);
}

// Change the callback clock only in this test page. Smaller increments
// matter because the drawings cap the delta after a long frame.
function clock() {
  let time = 1, id = 0;
  const queue = new Map();
  window.requestAnimationFrame = fn => { queue.set(++id, fn); return id; };
  window.cancelAnimationFrame = token => queue.delete(token);
  window.advance = count => {
    do {
      if (count) time += 100;
      for (const key of [...queue.keys()]) {
        const fn = queue.get(key);
        if (fn) { queue.delete(key); fn(time); }
      }
    } while (--count > 0);
  };
  performance.now = () => time;
}

// Compare the light behind each actual line, including italic spans.
// A bounding rectangle around the whole heading counts empty corners.
async function sample({ ticks, compare }) {
  window.advance(ticks);
  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d');
  const box = document.querySelector('.lf-type');
  const range = document.createRange();
  let total = 0, bright = 0, peak = 0;
  const inverted = box.classList.contains('inverted');
  for (const node of box.querySelector('h1').childNodes) {
    range.selectNodeContents(node);
    for (const rect of range.getClientRects()) {
      if (rect.width < 1) continue;
      const x = Math.max(0, Math.floor(rect.left)), y = Math.max(0, Math.floor(rect.top));
      const w = Math.min(canvas.width, Math.ceil(rect.right)) - x;
      const h = Math.min(canvas.height, Math.ceil(rect.bottom)) - y;
      const rgba = ctx.getImageData(x, y, w, h).data;
      for (let i = 0; i < rgba.length; i += 4) {
        const luma = .2126 * rgba[i] + .7152 * rgba[i + 1] + .0722 * rgba[i + 2];
        const signal = inverted ? 255 - luma : luma;
        if (signal >= 100) bright++;
        peak = Math.max(peak, signal);
        total++;
      }
    }
  }
  let pixels;
  if (compare) {
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    pixels = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)));
  }
  return { total, bright, peak, pixels };
}

async function measure(page, item, [name, width, height]) {
  const step = item.period / 2;
  assert(Number.isInteger(step) && step > 0);
  const view = new URLSearchParams(item.views[name].local);
  const expected = [view.get('scale'), view.get('spot'), view.get('position')];
  const label = item.slug + ' ' + width + '×' + height;
  await page.setViewportSize({ width, height });
  await page.goto(item.url, { waitUntil: 'load' });
  const actual = await page.evaluate(async () => {
    await document.fonts.ready;
    const type = document.querySelector('.lf-type');
    const axis = value => ['flex-start', 'center', 'flex-end'].indexOf(type.style.getPropertyValue(value));
    const spot = axis('--vertical') * 3 + axis('--horizontal');
    const pose = window.__LF_BAKED_VALUES__;
    return [type.dataset.scale, String(spot), [pose.offsetX, pose.offsetY].join(',')];
  });
  assert.deepEqual(actual, expected, label + ' loaded the wrong view');
  let first, second, peak = -1, bestPeak = -1, busiest = 0, fraction = -1;
  for (let i = 0; i <= 20; i++) {
    const r = await page.evaluate(sample, { ticks: i ? step : 0, compare: i < 2 || i === 20 });
    assert(r.total > 0, label + ' missing headline');
    if (i === 0) first = r.pixels;
    if (i === 1) {
      second = r.pixels;
      assert.notDeepEqual(second, first, label + ' does not move');
    }
    if (i === 20) assert.deepEqual(r.pixels, first, label + ' failed to return at ' + item.period + ' seconds');
    const share = r.bright / r.total;
    if (share > fraction || (share === fraction && r.peak > bestPeak)) {
      fraction = share;
      bestPeak = r.peak;
      busiest = i;
      if (output) await page.screenshot({ path: resolve(output, item.slug + '-' + width + '.png') });
    }
    peak = Math.max(peak, r.peak);
  }
  // A reversing motion can cross the same pose while heading the other
  // way. Check that the motion past the seam also repeats.
  const next = await page.evaluate(sample, { ticks: step, compare: true });
  assert.deepEqual(next.pixels, second, label + ' changed after the seam');
  console.log(label, 'peak', Math.round(peak), (fraction * 100).toFixed(3) + '% bright at',
    (item.period * busiest / 20).toFixed(1) + 's');
  // This is a prompt for visual review of these ten layouts. It does
  // not measure glyph contrast or establish an accessibility ratio.
  if (fraction > 0.0005) console.warn('Inspect the title at', label, 'with LF_TYPE_FRAMES set.');
}

const browser = await chromium.launch({ args: ['--disable-accelerated-2d-canvas', '--use-angle=swiftshader'] });
try {
  const context = await browser.newContext({ offline: true, reducedMotion: 'reduce' });
  const failures = [];
  context.on('request', req => { if (/^https?:/.test(req.url())) failures.push(req.url()); });
  context.on('weberror', e => failures.push(e.error().message));
  const menu = await context.newPage();
  await menu.goto(review.href);
  const items = await menu.locator('#content').evaluate(el => JSON.parse(el.textContent).map(item => ({
    ...item, page: undefined, thumb: undefined,
  })));
  assert.equal(items.length, 10);
  for (const slug of selected) assert(items.some(item => item.slug === slug), 'Unknown drawing ' + slug);
  const page = await context.newPage();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(clock);
  let count = 0;
  for (const [i, item] of items.entries()) {
    if (selected.length && !selected.includes(item.slug)) continue;
    await menu.locator('#titles button').nth(i).click();
    const [download] = await Promise.all([menu.waitForEvent('download'), menu.click('#save')]);
    assert.equal(download.suggestedFilename(), item.slug + '-layout.html');
    const file = (await download.path()) + '.html';
    await download.saveAs(file);
    const checksum = createHash('sha256').update(await readFile(file)).digest('hex');
    assert.equal(checksum, item.checksum, item.slug + ' download differs from the saved layout');
    item.url = pathToFileURL(file).href;
    for (const view of views) { await measure(page, item, view); count++; }
  }
  assert.deepEqual(failures, []);
  console.log(count, 'complete loops and offline views checked');
} finally {
  await browser.close();
}
