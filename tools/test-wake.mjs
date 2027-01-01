// Test the composed trail with the same baked drawings the preview downloads.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { serveRepo } from './serve.mjs';
import { DETERMINISTIC_INIT, stepFrames } from './deterministic.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
// Forma's src/bridge/current-wake.js is the same passive renderer.
const wake = await readFile(join(root, 'interactions/current-wake.js'));
assert.equal(createHash('sha256').update(wake).digest('hex'),
  '6f33b8b841e9e01a5b3ba2c9fd87103dbf8d4286d42d16bb7c266f4983ca5a84');
const dir = await mkdtemp(join(tmpdir(), 'linefield-wake-'));
const browser = await chromium.launch({ args: ['--disable-accelerated-2d-canvas', '--use-angle=swiftshader'] });
const { server, base } = await serveRepo(root, 0);
const errors = [];
const overlay = '[data-lf-wake="current"]';
async function open(width = 960, height = 720) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'no-preference' });
  page.on('pageerror', err => errors.push(err.message));
  await page.addInitScript(DETERMINISTIC_INIT);
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  return page;
}

// Supply an extreme field so the limits can be observed on the rendered path.
async function limits(page) {
  const result = await page.evaluate(async () => {
    const { createCurrentWake } = await import('/interactions/current-wake.js');
    const host = document.createElement('div');
    Object.assign(host.style, { position: 'fixed', left: '121px', top: '48px', width: '600px', height: '360px' });
    document.body.append(host);
    const pointer = { active: true, x: 221, y: 148 };
    const cursor = { mode: 'wake', strength: 90, reach: 80000 };
    let calls = 0, maxCalls = 0, first = null;
    const field = { sample(x, y, t, out) {
      calls++;
      first ??= [x, y, t];
      out[0] = 1e6;
    } };
    const current = { version: 1, body: {}, pointer, cursor, field, now: () => 17 };
    const wake = createCurrentWake({ host, current, cursor });
    const canvas = () => host.querySelector('canvas');
    const scan = () => {
      const c = canvas();
      if (!c) return null;
      const bytes = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let sum = 0, x = 0, y = 0;
      for (let i = 3; i < bytes.length; i += 4) {
        const a = bytes[i], k = (i - 3) / 4;
        sum += a; x += a * (k % c.width); y += a * Math.floor(k / c.width);
      }
      return [sum, Math.round(x / sum), Math.round(y / sum)];
    };
    const frame = (dt = 0.016) => { calls = 0; wake.step(dt); maxCalls = Math.max(calls, maxCalls); };
    frame();
    const start = scan(), input = getComputedStyle(canvas()).pointerEvents;
    for (let i = 0; i < 4; i++) frame(8);
    const carried = scan();
    for (let i = 0; i < 14; i++) frame(0.1);
    const after = scan()[0];
    for (let i = 0; i < 110; i++) { pointer.x += 3; frame(0.002); }
    const present = !!scan()[0];
    current.cursor = { ...cursor };
    frame();
    const stolen = !!canvas();
    current.cursor = cursor;
    frame();
    const recovered = [canvas().width, canvas().height];
    const other = [];
    for (const mode of ['off', 'scatter', 'attract', 'push', 'vortex']) {
      cursor.mode = mode;
      frame();
      if (canvas()) other.push(mode);
    }
    cursor.mode = 'wake';
    cursor.strength = 0;
    frame();
    const zero = !!canvas();
    cursor.strength = 1;
    current.field = null;
    frame();
    const alone = !!canvas();
    current.field = field;
    frame();
    wake.destroy(); wake.destroy(); frame();
    const removed = !canvas();
    host.remove();
    return { start, input, first, carried, maxCalls, after, present, stolen, recovered, other, zero, alone, removed };
  });
  assert.deepEqual(result.first, [221, 148, 17]);
  assert.equal(result.input, 'none');
  const [ink, x, y] = result.start;
  assert.ok(ink && Math.abs(x - 100) < 2 && Math.abs(y - 100) < 2, 'CSS offset applied incorrectly');
  const dx = result.carried[1] - x;
  assert.ok(dx > 26 && dx <= 30 && result.carried[2] === y, 'Unbounded drift');
  assert.equal(result.after, 0, 'A stationary pointer seeded another mark');
  assert.equal(result.maxCalls, 42);
  assert.ok(result.present && result.removed && !result.stolen && !result.zero && !result.alone);
  assert.deepEqual(result.recovered, [600, 360]);
  assert.deepEqual(result.other, []);
  console.log('  cursor identity, 42 samples, bounded drift, release and teardown');
}

async function measure(frame) {
  return frame.evaluate(selector => {
    const c = document.querySelector(selector);
    let alpha = 0;
    if (c) {
      const bytes = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      for (let i = 3; i < bytes.length; i += 4) alpha += bytes[i];
    }
    const current = window.__pageCurrent__;
    return { alpha, field: !!current.field, members: current.members.sort(), mode: current.cursor?.mode };
  }, overlay);
}

async function trail(frame) {
  await frame.evaluate(() => {
    for (let i = 0; i < 24; i++) {
      window.dispatchEvent(new PointerEvent('pointermove', {
        clientX: innerWidth * (0.1 + i * 0.03), clientY: innerHeight * (0.4 + 0.2 * Math.sin(i / 4)),
      }));
      window.__step(16);
    }
  });
  const state = await measure(frame);
  assert.ok(state.alpha > 2000 && state.field && state.mode === 'wake', JSON.stringify(state));
  assert.deepEqual(state.members, ['linefield', 'wake-preview']);
}

async function download(page, slug) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.click('#send')]);
  const path = join(dir, slug + '.html');
  await file.saveAs(path);
  assert.equal(file.suggestedFilename(), slug + '-wake.html');
  const raw = await readFile(join(root, 'downloads', slug + '.html'), 'utf8');
  const extended = await readFile(path, 'utf8');
  assert.equal(raw.includes('createCurrentWake'), false);
  assert.ok(extended.startsWith(raw.slice(0, raw.lastIndexOf('</body>'))), 'Original drawing was changed');
  const off = await open(390, 844);
  const requests = [];
  off.on('request', req => { if (/^https?:/.test(req.url())) requests.push(req.url()); });
  await off.context().setOffline(true);
  await off.goto(pathToFileURL(path).href);
  await trail(off);
  await off.keyboard.press('Space');
  await stepFrames(off, 2);
  const pixels = () => off.locator('#canvas').evaluate(c => c.toDataURL());
  const paused = await pixels();
  await stepFrames(off, 8);
  assert.ok(await pixels() === paused, 'Drawing advanced during pause');
  assert.equal((await measure(off)).alpha, 0);
  await off.keyboard.press('Space');
  await trail(off);
  assert.ok(await pixels() !== paused, 'Drawing failed to resume');
  await off.emulateMedia({ reducedMotion: 'reduce' });
  await off.waitForFunction(() => matchMedia('(prefers-reduced-motion: reduce)').matches, null, { polling: 20 });
  await off.waitForFunction(sel => {
    window.__step(16);
    const c = document.querySelector(sel);
    return !c || !c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 3 && v);
  }, overlay, { polling: 50 });
  await stepFrames(off, 2);
  const held = await pixels();
  await off.mouse.move(50, 120);
  await stepFrames(off, 10);
  assert.ok(await pixels() === held, 'Reduced motion was ignored');
  assert.equal((await measure(off)).alpha, 0);
  assert.deepEqual(requests, []);
  await off.close();
  console.log('  ' + slug + ' offline, pointer, flow, pause, resume and reduced motion');
}

// A native fling can swallow the first tap after a fast stroke. Use the
// touch input path and lift immediately. Avoid a helper that waits for
// the button to settle before tapping it.
async function firstTap() {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'no-preference',
  });
  page.on('pageerror', err => errors.push(err.message));
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  const input = await page.context().newCDPSession(page);
  const send = (type, ...touchPoints) => input.send('Input.dispatchTouchEvent', { type, touchPoints });
  const center = async selector => {
    const box = await page.locator(selector).boundingBox();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  async function swipe({ x, y }, dx, dy) {
    await send('touchStart', { x, y });
    for (let i = 1; i <= 4; i++) await send('touchMove', { x: x + dx * i / 4, y: y + dy * i / 4 });
    await send('touchEnd');
  }
  try {
    for (const slug of ['', 'funnel', 'grain-field', 'flow-field']) {
      await page.goto(base + '/interactions/wake/' + (slug ? '?field=' + slug : ''));
      if (slug) await page.waitForSelector('#play:enabled');
      else await page.check('#wake-enabled');
      const surface = await center(slug ? '#field iframe' : '#wake-stage');
      const button = await center(slug ? '#play' : '#wake-enabled');
      // Software rendering may stretch the stroke until the tap would
      // work by chance. Check that a trusted move was cancelled too.
      const trace = await page.evaluateHandle(() => {
        const win = document.querySelector('#field iframe')?.contentWindow ?? window;
        const state = { claimed: false };
        win.addEventListener('touchmove', e => {
          if (e.isTrusted && e.defaultPrevented) state.claimed = true;
        }, { passive: true });
        return state;
      });
      await swipe(surface, 110, 4);
      await send('touchStart', button);
      await send('touchEnd');
      await page.waitForFunction(live => live ? document.querySelector('#play').textContent === 'Play'
        : !document.querySelector('#wake-enabled').checked, Boolean(slug), { timeout: 5000 });
      assert.ok((await trace.jsonValue()).claimed, (slug || 'Canvas') + ' did not take the stroke');
      await trace.dispose();
      assert.equal(await page.evaluate(() => scrollY), 0);
      await swipe(surface, 8, -96);
      await page.waitForFunction(() => scrollY > 0, null, { timeout: 5000 });
    }
    console.log('  Canvas and all three live fields take the first tap and release scrolling when idle');
  } finally {
    await page.close();
  }
}

try {
  const page = await open(1280, 800);
  await page.goto(base + '/interactions/wake/');
  await limits(page);
  await page.click('#current');
  for (const slug of ['funnel', 'flow-field', 'grain-field']) {
    if (slug !== 'funnel') await page.selectOption('#piece', slug);
    await page.waitForSelector('#play:enabled');
    const frames = page.frames().filter(f => f !== page.mainFrame());
    assert.equal(frames.length, 1);
    const frame = frames[0];
    await trail(frame);
    await page.click('#play');
    await stepFrames(frame, 2);
    assert.equal((await measure(frame)).alpha, 0);
    await page.click('#play');
    await trail(frame);
    await page.uncheck('#wake-enabled');
    await stepFrames(frame, 2);
    assert.equal((await measure(frame)).mode, 'off');
    assert.equal((await measure(frame)).alpha, 0);
    await page.check('#wake-enabled');
    await download(page, slug);
  }
  await page.click('#plain');
  assert.equal(page.frames().length, 1);
  assert.equal(await page.isChecked('#wake-enabled'), false, 'Plain Wake should remain opt-in');
  await page.close();
  await firstTap();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
  await rm(dir, { force: true, recursive: true });
}
