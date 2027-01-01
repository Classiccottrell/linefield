// A live slider can still leave half a drawing behind. Move a frozen
// composition by an integer number of pixels and compare the common crop.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { loadManifest } from './build.mjs';
import { DETERMINISTIC_INIT } from './deterministic.mjs';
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

const pose = page => page.evaluate(() => {
  const { rotX, rotY, rotZ, angle } = window.__LF_VALUES__;
  return { rotX, rotY, rotZ, angle };
});

// Test the pixels during the gesture, before a release can trigger
// a delayed rebuild. A moving slider on its own is not a working turn.
async function checkSpin(page, slug) {
  assert.equal(await page.getAttribute('.lf-orbit', 'aria-pressed'), 'true', slug);
  await painted(page);
  const before = await pose(page);
  const bearing = p => p.rotY ?? p.rotZ ?? p.angle;
  const pixels = async reset => page.evaluate(reset => {
    const c = document.querySelector('#canvas');
    const bytes = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    if (reset) window.originalPixels = bytes;
    let changed = 0;
    for (let i = 0; i < bytes.length; i++) if (bytes[i] !== window.originalPixels[i]) changed++;
    return changed;
  }, reset);
  await pixels(true);
  await page.mouse.move(230, 302);
  await page.mouse.down();
  await page.mouse.move(382, 302);
  await painted(page);
  const during = await pose(page);
  assert.equal((bearing(during) - bearing(before) + 360) % 360, 57, slug + ' did not turn once');
  assert.equal(during.rotX, before.rotX, slug + ' tilted during a horizontal drag');
  assert.deepEqual(await position(page), [0, 0], slug + ' drifted off its axis');
  assert.ok(await pixels(false) > 100, slug + ' did not redraw during spin');
  if (before.rotZ != null) {
    assert.equal(during.angle, before.angle, slug + ' changed the direction control');
  }
  if (slug === 'contrail') {
    // A turn about the tip pushes the plume up and out of the canvas
    // even with perfect X/Y offsets. Compare visible ink during a turn.
    const retained = await page.evaluate(() => {
      const c = document.querySelector('#canvas');
      const current = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      function ink(bytes) {
        let count = 0;
        for (let i = 0; i < bytes.length; i += 4) if (bytes[i] > 18) count++;
        return count;
      }
      return ink(current) / ink(window.originalPixels);
    });
    assert.ok(retained > 0.75, 'Contrail rotated out of the frame');
  }
  await page.mouse.up();
  const saved = await page.evaluate(id => JSON.parse(localStorage['linefield:' + id]).values, slug);
  assert.equal(bearing(saved), bearing(during), slug + ' did not persist a turn');
  // Include a reset from the fully resampled sky, as well as the preview
  // under the pointer. The original buffer can hide a broken return trip.
  await painted(page);
  await page.waitForSelector('#canvas:not([data-pending])');
  await page.click('.lf-front');
  await painted(page);
  await page.waitForSelector('#canvas:not([data-pending])');
  assert.deepEqual(await pose(page), before, slug + ' changed its front view');
  assert.equal(await pixels(false), 0, slug + ' did not restore the exact frozen frame');
}

async function checkDrawings() {
  const page = await open(960, 600);
  const pieces = loadManifest();
  for (const { slug } of pieces) {
    await page.goto(base + '/pieces/' + slug + '/');
    await page.waitForSelector('#canvas[tabindex]:not([data-pending])');
    await checkSpin(page, slug);
    await page.click('.lf-move');
    await painted(page);
    const rotation = () => pose(page);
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
  console.log('  ' + pieces.length + ' drawings turn on their axis, restore the same pixels and move independently');
}

async function checkControls() {
  const page = await open(1000, 800);
  const url = base + '/pieces/folded-distance/';
  await page.goto(url + '?preset=neon');
  await page.click('.lf-move');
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
  await page.click('.lf-move');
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

async function checkRoom(page, actions, neighbor, width) {
  const size = page.viewportSize();
  await page.setViewportSize({ ...size, width });
  await painted(page);
  const a = await page.locator(actions).boundingBox();
  const b = await page.locator(neighbor).boundingBox();
  assert.ok(a.x >= 0 && a.x + a.width <= width, actions + ' clipped');
  assert.ok(a.x + a.width <= b.x || a.y + a.height <= b.y, actions + ' overlaps ' + neighbor);
  await page.setViewportSize(size);
}

async function checkTurns() {
  const page = await open(1000, 750);
  await page.goto(base + '/pieces/veil-current/');
  await page.click('[data-preset="ink"]');
  const start = await pose(page);
  assert.equal(start.angle, 11);
  assert.equal(start.rotY, 0);
  assert.ok(await page.isHidden('.lf-front'));
  await page.mouse.move(92, 235);
  await page.mouse.down();
  await page.mouse.move(582, 235);
  assert.equal((await pose(page)).rotY, 176);
  await page.mouse.move(602, 235);
  assert.equal((await pose(page)).rotY, -176);
  await page.mouse.move(842, 310);
  await page.mouse.up();
  const first = { ...start, rotY: -90, rotX: 18 };
  assert.deepEqual(await pose(page), first);
  await page.mouse.move(240, 330);
  await page.mouse.down();
  await page.mouse.move(470, 170);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  assert.deepEqual(await pose(page), first);
  await page.keyboard.down('Shift');
  await page.mouse.down();
  await page.mouse.move(570, 170);
  await page.mouse.up();
  await page.keyboard.up('Shift');
  assert.deepEqual(await pose(page), { ...first, angle: 47 });
  await page.click('.lf-move');
  await page.mouse.move(200, 300);
  await page.mouse.down();
  await page.mouse.move(300, 375);
  await page.mouse.up();
  await page.reload();
  assert.deepEqual(await pose(page), { ...first, angle: 47 });
  assert.deepEqual(await position(page), [10, 10]);
  await checkRoom(page, '.lf-framing', '.lf-panel', 641);
  await page.click('.lf-front');
  assert.deepEqual(await pose(page), start);
  assert.deepEqual(await position(page), [10, 10]);
  await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.press('ArrowUp');
  assert.deepEqual(await pose(page), { ...start, rotY: 10, rotX: -1 });
  await page.click('.lf-center');
  assert.deepEqual(await position(page), [0, 0]);
  assert.equal((await pose(page)).rotY, 10);
  await page.click('[data-preset="dense"]');
  assert.equal((await pose(page)).rotY, 10);
  await page.click('.lf-reset');
  assert.equal((await pose(page)).rotY, 0);

  // Upgrade a saved drawing that predates spin. Its custom angle and
  // framing should survive both a turned gallery visit and a reload.
  await page.evaluate(() => {
    localStorage.setItem('linefield:lacuna', JSON.stringify({
      values: { angle: 340, offsetX: -13.61, offsetY: 7.42, opacity: 0.63 },
    }));
  });
  await page.goto(base + '/pieces/lacuna/#spin=86,12');
  assert.equal((await pose(page)).rotY, 86);
  await page.reload();
  await page.click('.lf-front');
  assert.equal((await pose(page)).angle, 340);
  assert.deepEqual(await position(page), [-13.61, 7.42]);
  assert.equal(await page.inputValue('#lf-opacity'), '0.63');
  await page.close();
  console.log('  continuous turns, tilt, roll, cancel, keyboard, preset front and independent resets');
}

// Paused artwork has a single frame to respond when its partner arrives.
// Loading an object at a different time must not change its opening.
async function checkPairedOpenings() {
  const page = await open(390, 844);
  for (const slug of ['flow-field', 'funnel', 'grain-field']) {
    await page.goto(base + '/downloads/' + slug + '.html');
    await painted(page);
    const result = await page.evaluate(async () => {
      const image = () => document.getElementById('canvas').toDataURL();
      const alone = image();
      const actor = window.__pageCurrent__.join('test');
      const view = { x: 147, y: 394, r: 75, disperse: 0.12, form: 'solid' };
      async function frame(body) {
        actor.publish('body', body);
        window.dispatchEvent(new Event('linefield:change'));
        await new Promise(requestAnimationFrame);
        return image();
      }
      const first = await frame(view);
      const same = await frame(view);
      const moved = await frame({ ...view, x: 242, y: 463, disperse: 0.72 });
      const returned = await frame(view);
      const gone = await frame(null);
      actor.leave();
      return [alone !== first, same === first, moved !== first, returned === first, gone === alone];
    });
    assert.deepEqual(result, [true, true, true, true, true], slug + ' join, repeat, move, restore, leave');
  }
  await page.close();
  console.log('  All three paired downloads settle in one paused frame');
}

// A second object samples Flow Field in viewport space. Its particles
// should follow the same strokes after a spin and a move.
async function checkFlowTurn() {
  const page = await open(1000, 600);
  await page.goto(base + '/pieces/flow-field/');
  await page.waitForSelector('#canvas[tabindex]');
  await page.evaluate(async () => {
    const { pageCurrent } = await import('/shared/current.js');
    const current = pageCurrent();
    const member = current.join('test');
    window.sampleField = (x, y) => current.field.sample(x, y, 0, [0, 0]);
    window.leaveField = () => member.leave();
    window.__LF_PANEL__.setValue('scale', 1);
  });
  await painted(page);
  // Scale 1 puts the centre at (580, 276). Sample 100 right and 20 down.
  const [x, y] = await page.evaluate(() => window.sampleField(680, 296));
  assert.ok(Math.hypot(x, y) > 0.35);
  await page.mouse.move(200, 300);
  await page.mouse.down();
  await page.mouse.move(450, 300);
  await page.mouse.up();
  assert.equal((await pose(page)).rotZ, 90);
  await page.click('.lf-move');
  await page.mouse.move(200, 300);
  await page.mouse.down();
  await page.mouse.move(300, 240);
  await page.mouse.up();
  await painted(page);
  // The new centre is (680, 216). The same sample is 20 left and 100 down.
  const [u, v] = await page.evaluate(() => window.sampleField(660, 316));
  assert.ok(Math.hypot(u + y, v - x) < 0.0001, 'Turned flow no longer matches the drawing');
  await page.evaluate(() => window.leaveField());
  await page.close();
  console.log('  Flow Field publishes the turned vectors at their new positions');
}

// Export inside the debounce window, then compare with a separate full
// render of the same view. Keep the clock under test control throughout.
async function checkNebulaStills() {
  const page = await open(420, 320);
  await page.addInitScript(DETERMINISTIC_INIT);
  await page.goto(base + '/pieces/dark-nebula/');
  await page.evaluate(() => window.__step(1));
  const print = async (format, finish) => {
    const pending = await page.evaluate(finish => {
      const { setValue } = window.__LF_PANEL__;
      setValue('angle', 0);
      window.__step(1);
      setValue('angle', 57);
      window.__step(1);
      if (finish) {
        window.dispatchEvent(new Event('linefield:change'));
        window.__step(180);
      }
      return document.querySelector('#canvas').hasAttribute('data-pending');
    }, finish);
    assert.equal(pending, !finish, 'Dark Nebula signalled the wrong detail level');
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      page.evaluate(id => document.getElementById('btn-' + id).click(), format),
    ]);
    const bytes = await readFile(await file.path());
    await file.delete();
    return bytes;
  };
  for (const format of ['png-2x', 'png-4x', 'svg']) {
    const immediate = await print(format, false);
    const settled = await print(format, true);
    assert.ok(immediate.length && immediate.equals(settled), format + ' saved the sky preview');
  }
  await page.close();
  console.log('  Dark Nebula prints the fully sampled view even immediately after a spin');
}

async function checkFeature() {
  const page = await open(1366, 900);
  await page.route('https://fonts.googleapis.com/**', route => route.fulfill({ contentType: 'text/css', body: '' }));
  await page.goto(base + '/?collection=scenery');
  await page.waitForSelector('#screen.can-move');
  assert.equal(await page.getAttribute('#spin-feature', 'aria-pressed'), 'true');
  assert.equal(await page.locator('#spin-feature svg').evaluate(s => getComputedStyle(s).fill),
    'none', 'The selected spin icon should keep its open rings');
  // Start on the reduced-motion poster. A first drag should mount a
  // frozen renderer and should never follow the anchor on release.
  const box = await page.locator('#screen').boundingBox();
  const x = Math.round(box.x + box.width / 2), y = Math.round(box.y + box.height / 2);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 96, y + 32, { steps: 3 });
  await page.mouse.up();
  await page.waitForSelector('#screen iframe.loaded');
  const { rotX, rotY } = await page.frameLocator('#screen iframe').locator('canvas').evaluate(canvas => {
    const { rotX, rotY, offsetX, offsetY } = canvas.ownerDocument.defaultView.__LF_VALUES__;
    if (offsetX || offsetY) throw new Error('Featured spin drifted');
    return { rotX, rotY };
  });
  assert.ok(rotX > 0 && rotY > 0);
  await page.click('#move-feature');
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
    const placed = JSON.stringify({ ...JSON.parse(settings), offsetX, offsetY, rotX, rotY });
    assert.ok(source === original.replace(settings, () => placed), 'Only the view should change in the downloaded file');
    await file.delete();
  }
  await checkDownload();
  await checkRoom(page, '.framing', '.controls', 800);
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
  assert.equal((await pose(page)).rotY, rotY);
  assert.equal((await pose(page)).rotX, rotX);
  await page.click('.lf-front');
  assert.deepEqual(await position(page), layout);
  await page.click('.lf-center');
  await page.reload();
  assert.deepEqual(await position(page), [0, 0], 'The old gallery position overrode a later edit');
  assert.equal((await pose(page)).rotY, 0);
  await page.close();
  console.log('  featured drawing to custom HTML and editor, without changing the original poster');
}

// Loading a named preset must not consume an extra set of random
// particles, or mark a newly baked sky as ready before its first frame.
// The capture harness replaces Math.random. Leave it and the clock
// untouched here, or two genuinely different downloads can look equal.
async function checkOpeningFrames() {
  const phone = { width: 390, height: 844 };
  const wide = { width: 800, height: 480 };
  const editor = await open(phone.width, phone.height);
  const file = await open(phone.width, phone.height);
  await file.context().setOffline(true);
  const frame = async (page, size) => {
    await page.waitForFunction(({ width, height }) => {
      const c = document.querySelector('#canvas');
      return c?.width === width && c.height === height && !c.hasAttribute('data-pending');
    }, size);
    await painted(page);
    return page.locator('#canvas').evaluate(canvas => canvas.toDataURL());
  };

  for (const slug of ['flow-field', 'rainfall', 'bristle', 'contrail', 'louvre', 'fracture', 'high-pass']) {
    const target = base + '/pieces/' + slug + '/?preset=' + (slug === 'high-pass' ? 'default' : 'neon');
    await editor.goto(target);
    const first = await frame(editor, phone);
    await editor.reload();
    assert.ok(first === await frame(editor, phone), slug + ' changed on reload');
    await editor.setViewportSize(wide);
    const landscape = await frame(editor, wide);
    await editor.setViewportSize(phone);
    assert.ok(first === await frame(editor, phone), slug + ' changed after resizing');

    const [download] = await Promise.all([
      editor.waitForEvent('download'),
      editor.evaluate(() => document.querySelector('#btn-baked').click()),
    ]);
    const html = await readFile(await download.path(), 'utf8');
    await download.delete();
    await file.goto('about:blank');
    await file.setContent(html);
    assert.ok(first === await frame(file, phone), slug + ' changed in a fresh download');
    await file.setViewportSize(wide);
    assert.ok(landscape === await frame(file, wide), slug + ' changed at the wide size');
    await file.setViewportSize(phone);
    assert.ok(first === await frame(file, phone), slug + ' changed after resizing offline');
  }
  await editor.close();
  await file.close();
  console.log('  seven paused drawings repeat across reload, resize and fresh offline HTML');
}

async function checkStandaloneTurns() {
  const editor = await open(480, 640);
  await editor.addInitScript(DETERMINISTIC_INIT);
  const offline = await open(480, 640);
  await offline.context().setOffline(true);
  const frame = page => page.evaluate(() => {
    window.__step(1);
    window.__step(16);
    return document.querySelector('#canvas').toDataURL();
  });
  for (const slug of ['flow-field', 'rainfall', 'signal-sphere']) {
    await editor.goto(base + '/pieces/' + slug + '/?preset=neon');
    const first = await frame(editor);
    await editor.mouse.move(120, 250);
    await editor.mouse.down();
    await editor.mouse.move(200, 250);
    await editor.mouse.up();
    const turned = await frame(editor);
    assert.ok(first !== turned, slug + ' stayed still');
    const [file] = await Promise.all([
      editor.waitForEvent('download'),
      editor.evaluate(() => document.querySelector('#btn-baked').click()),
    ]);
    const html = await readFile(await file.path(), 'utf8');
    await file.delete();
    await offline.goto('about:blank');
    await offline.evaluate(DETERMINISTIC_INIT);
    await offline.setContent(html);
    if (slug === 'signal-sphere') {
      assert.ok(await offline.evaluate(() => document.querySelector('#canvas').hasAttribute('data-pending')),
        'A new sky should announce when its first frame is ready');
    }
    assert.ok(turned === await frame(offline), slug + ' baked a different view at the same seed and time');
  }
  await editor.close();
  await offline.close();
  console.log('  seeded particles and cold-start globe match the turned editor offline');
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
  const frontPoint = await firstPoint();
  await touch('touchStart', { x: 100, y: 290 });
  await touch('touchMove', { x: 181, y: 326 });
  await page.waitForTimeout(120);
  await touch('touchEnd');
  await painted(page);
  assert.equal((await pose(page)).rotY, 71);
  assert.equal((await pose(page)).rotX, 10);
  assert.deepEqual(await position(page), [0, 0]);
  await page.tap('.lf-move');
  const before = await firstPoint();
  assert.notDeepEqual(before, frontPoint, 'Tilt did not reach the exported geometry');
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
  console.log('  touch rotation and placement, 2x PNG, SVG geometry and pixel-identical offline bake');
}

try {
  await checkDrawings();
  await checkControls();
  await checkTurns();
  await checkFlowTurn();
  await checkPairedOpenings();
  await checkNebulaStills();
  await checkFeature();
  await checkOpeningFrames();
  await checkStandaloneTurns();
  await checkTouchAndExport();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
}
