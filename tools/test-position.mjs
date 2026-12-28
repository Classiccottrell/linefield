// A live slider can still leave half a drawing behind. Move a frozen
// composition by an integer number of pixels and compare the common crop.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { loadManifest } from './build.mjs';
import { serveRepo } from './serve.mjs';

const { server, base } = await serveRepo(fileURLToPath(new URL('../', import.meta.url)), 0);
const browser = await chromium.launch({ args: ['--disable-accelerated-2d-canvas', '--use-angle=swiftshader'] });
const errors = [];

async function open(width, height, touch = false) {
  const page = await browser.newPage({
    viewport: { width, height }, reducedMotion: 'reduce', hasTouch: touch, isMobile: touch,
  });
  page.on('pageerror', e => errors.push(e.message));
  return page;
}

const painted = page => page.evaluate(() => new Promise(resolve =>
  requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
const position = page => page.evaluate(() => {
  const { offsetX, offsetY } = window.__LF_VALUES__;
  return [offsetX, offsetY];
});

async function checkDrawings() {
  const page = await open(960, 600);
  const pieces = loadManifest();
  for (const { slug } of pieces) {
    await page.goto(base + '/pieces/' + slug + '/');
    await page.waitForSelector('#canvas[tabindex]:not([data-pending])');
    if (await page.locator('.lf-move').count()) await page.click('.lf-move');
    await painted(page);
    const rotation = () => page.evaluate(() => [window.__LF_VALUES__.rotX, window.__LF_VALUES__.rotY]);
    const angles = await rotation();
    await page.evaluate(() => {
      const c = document.querySelector('#canvas');
      window.beforeMove = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    });
    await page.mouse.move(320, 300);
    await page.mouse.down();
    await page.mouse.move(416, 240, { steps: 2 });
    await painted(page);
    assert.deepEqual(await position(page), [10, -10], slug);
    assert.deepEqual(await rotation(), angles, slug + ' moved and orbited together');
    // Measure during the gesture. The two buffered skies recalculate their
    // stipple and reveal new detail after release.
    const { shift, still } = await page.evaluate(() => {
      const c = document.querySelector('#canvas'), w = c.width, h = c.height;
      const now = c.getContext('2d').getImageData(0, 0, w, h).data;
      const dx = Math.round(w / 10), dy = Math.round(h / 10);
      let shift = 0, still = 0;
      for (let y = dy; y < h; y++) {
        for (let x = 0; x < w - dx; x++) {
          const i = (y * w + x) * 4;
          const j = ((y - dy) * w + x + dx) * 4;
          shift += Math.abs(window.beforeMove[i] - now[j]);
          still += Math.abs(window.beforeMove[i] - now[i]);
        }
      }
      return { shift, still };
    });
    assert.ok(still > 0 && shift < still * 0.06, slug + ' did not follow the pointer. Residual ' + shift / still);
    await page.mouse.up();
    const saved = await page.evaluate(id => JSON.parse(localStorage['linefield:' + id]).values, slug);
    assert.deepEqual([saved.offsetX, saved.offsetY], [10, -10], slug + ' did not save');
  }
  await page.close();
  console.log('  ' + pieces.length + ' drawings follow a drag, including all Move/Orbit switches');
}

async function checkControls() {
  const page = await open(1000, 800);
  const url = base + '/pieces/folded-distance/';
  await page.goto(url + '?preset=neon');
  await page.mouse.move(250, 350);
  await page.mouse.down();
  await page.mouse.move(450, 270);
  assert.equal(await page.evaluate(() => document.querySelector('.lf-guides').hidden), false);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  assert.deepEqual(await position(page), [0, 0]);
  assert.equal(await page.evaluate(() => document.querySelector('.lf-guides').hidden), true);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Shift+ArrowUp');
  assert.deepEqual(await position(page), [0.1, -1.25]);
  assert.equal(await page.inputValue('#lf-offsetX'), '0.1');
  assert.equal(await page.getAttribute('[data-preset="neon"]', 'aria-pressed'), 'true');
  await page.keyboard.press('Home');
  assert.deepEqual(await position(page), [0, 0]);
  await page.mouse.move(250, 350);
  await page.mouse.down();
  await page.mouse.move(450, 270);
  await page.mouse.up();
  await page.click('[data-preset="dense"]');
  assert.deepEqual(await position(page), [20, -10]);
  const density = await page.inputValue('#lf-density');
  await page.goto(url + '?preview=1');
  assert.equal(await page.locator('.lf-framing').count(), 0);
  assert.deepEqual(await position(page), [0, 0]);
  await page.goto(url);
  assert.deepEqual(await position(page), [20, -10]);
  await page.keyboard.press('h');
  assert.equal(await page.locator('.lf-framing').isVisible(), false);
  await page.keyboard.press('Escape');
  await page.click('.lf-center');
  assert.deepEqual(await position(page), [0, 0]);
  assert.equal(await page.inputValue('#lf-density'), density);
  await page.keyboard.press('ArrowRight');
  await page.click('.lf-reset');
  assert.deepEqual(await position(page), [0, 0]);
  await page.mouse.move(70, 105);
  await page.mouse.down();
  await page.mouse.move(780, 625);
  await page.mouse.up();
  assert.deepEqual(await position(page), [50, 50]);
  await page.dblclick('#canvas', { position: { x: 120, y: 275 } });
  assert.deepEqual(await position(page), [0, 0]);
  await page.close();
  console.log('  Escape, keyboard, presets, gallery isolation, saved position and reset');
}

async function checkFeature() {
  const page = await open(1366, 900);
  await page.route('https://fonts.googleapis.com/**', route => route.fulfill({ contentType: 'text/css', body: '' }));
  await page.goto(base + '/?collection=scenery');
  await page.waitForSelector('#screen.can-move');
  // Start on the reduced-motion poster. A first drag should mount a
  // frozen renderer and should never follow the anchor on release.
  const box = await page.locator('#screen').boundingBox();
  const x = Math.round(box.x + box.width / 2), y = Math.round(box.y + box.height / 2);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 73, y + 38, { steps: 3 });
  await page.mouse.up();
  await page.waitForSelector('#screen iframe.loaded');
  const layout = await page.frameLocator('#screen iframe').locator('canvas').evaluate(canvas => {
    const { offsetX, offsetY } = canvas.ownerDocument.defaultView.__LF_VALUES__;
    return [offsetX, offsetY];
  });
  assert.ok(layout[0] < -8 && layout[1] > 6);
  assert.equal(await page.evaluate(() => localStorage.getItem('linefield:folded-distance')), null);
  const original = await readFile(new URL('../downloads/folded-distance.html', import.meta.url), 'utf8');
  async function checkDownload() {
    const [file] = await Promise.all([page.waitForEvent('download'), page.click('#download-html')]);
    const source = await readFile(await file.path(), 'utf8');
    const [offsetX, offsetY] = layout;
    const settings = original.match(/__LF_BAKED_VALUES__ = (.*);/)[1];
    const placed = JSON.stringify({ ...JSON.parse(settings), offsetX, offsetY });
    assert.ok(source === original.replace(settings, () => placed), 'The file should change only the two offsets');
    await file.delete();
  }
  await checkDownload();
  // On a narrow screen, Download HTML stays visible after the live preview
  // has left the viewport. Placement must still make it into the file.
  await page.setViewportSize({ width: 390, height: 700 });
  await page.evaluate(() => scrollTo(0, document.querySelector('#screen').getBoundingClientRect().bottom + 8));
  await page.waitForSelector('#screen iframe', { state: 'detached' });
  await checkDownload();
  assert.equal(await page.locator('#screen iframe').count(), 0);
  await page.click('#open');
  await page.waitForSelector('.lf-center');
  assert.deepEqual(await position(page), layout);
  await page.click('.lf-center');
  await page.reload();
  assert.deepEqual(await position(page), [0, 0], 'The old gallery position overrode a later edit');
  await page.close();
  console.log('  featured drawing to custom HTML and editor, without changing the original poster');
}

async function checkTouchAndExport() {
  const page = await open(360, 640, true);
  const client = await page.context().newCDPSession(page);
  const touch = (type, ...points) => client.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  await page.goto(base + '/pieces/salt-meridian/?preset=neon');
  async function download(id) {
    await page.tap('.lf-export-toggle');
    const [file] = await Promise.all([page.waitForEvent('download'), page.tap('#btn-' + id)]);
    const data = await readFile(await file.path());
    await file.delete();
    return data;
  }
  const firstPoint = async () => {
    const svg = (await download('svg')).toString();
    return svg.match(/points="([^ "]+) /)[1].split(',').map(Number);
  };
  // The exported print redraws at twice the backing resolution. Find
  // the same region on each side of a drag, away from clipping edges.
  async function printCrop(x, y) {
    const data = (await download('png-2x')).toString('base64');
    return page.evaluate(async ({ data, x, y }) => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + data;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = 260; c.height = 320;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, -x, -y);
      const pixels = ctx.getImageData(0, 0, c.width, c.height).data;
      if (!window.firstPrint) {
        window.firstPrint = pixels;
        return;
      }
      let delta = 0, bright = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        delta += Math.abs(pixels[i] - window.firstPrint[i]);
        if (pixels[i] > 100) bright++;
      }
      return { error: delta / (c.width * c.height), bright };
    }, { data, x, y });
  }
  const before = await firstPoint();
  await printCrop(240, 460);
  await touch('touchStart', { x: 150, y: 300 });
  for (let i = 1; i <= 4; i++) {
    await touch('touchMove', { x: 150 + i * 9, y: 300 - i * 16 });
    await painted(page);
  }
  // Release a held drawing. A synthetic one-frame fling makes Chromium
  // consume the next tap to stop its own inertial scroll.
  await page.waitForTimeout(120);
  await touch('touchEnd');
  await painted(page);
  assert.deepEqual(await position(page), [10, -10]);
  const after = await firstPoint();
  assert.deepEqual(after.map((n, i) => Math.round(n - before[i])), [36, -64]);
  // A translated hairline can round one intensity level differently.
  const { error, bright } = await printCrop(240 + 72, 460 - 128);
  assert.ok(bright > 100 && error < 0.01, '2x print crop mismatch ' + error);
  const pixels = () => page.evaluate(() => document.querySelector('#canvas').toDataURL());
  const editor = await pixels();
  const html = (await download('baked')).toString();
  // Load with no network or editor storage. The frozen pose must match.
  await page.context().setOffline(true);
  await page.goto('about:blank');
  await page.setContent(html);
  await painted(page);
  assert.equal(await page.locator('#canvas[tabindex], .lf-framing').count(), 0);
  assert.ok(editor === await pixels(), 'A dragged bake lost its framing');
  await page.close();
  console.log('  touch placement, 2x PNG, SVG geometry and pixel-identical offline bake');
}

try {
  await checkDrawings();
  await checkControls();
  await checkFeature();
  await checkTouchAndExport();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
}
