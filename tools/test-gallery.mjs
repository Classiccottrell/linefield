// Exercise the built gallery. The export and pixel gates separately verify
// that the files it points to work without the editor.
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { loadManifest, loadCollections } from './build.mjs';
import { serveRepo } from './serve.mjs';
import { hexToHue } from '../shared/color.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pieces = loadManifest();
const collections = loadCollections();
const { server, base } = await serveRepo(root, 0);
const browser = await chromium.launch({ headless: true });
const errors = [];

async function viewport(width, height, touch = false) {
  const page = await browser.newPage({
    viewport: { width, height }, hasTouch: touch, isMobile: touch,
    reducedMotion: touch ? 'reduce' : 'no-preference',
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  page.on('pageerror', error => errors.push(error.message));
  // The gallery is usable even when optional web fonts are unavailable.
  await page.route('https://fonts.googleapis.com/**', route => route.fulfill({ contentType: 'text/css', body: '' }));
  return page;
}

// Exercise an OS preference transition while a person is holding a pose.
// Check pixels too. A paused button can still hide a running iframe.
async function staysPaused(page, button, canvas) {
  const frame = () => canvas.evaluate(c => c.toDataURL());
  const first = await frame();
  for (const reducedMotion of ['reduce', 'no-preference']) {
    await page.emulateMedia({ reducedMotion });
    await canvas.evaluate(async (c, reduced) => {
      const win = c.ownerDocument.defaultView;
      const query = win.matchMedia('(prefers-reduced-motion: reduce)');
      if (query.matches !== reduced) {
        await new Promise(done => query.addEventListener('change', done, { once: true }));
      }
      for (let i = 0; i < 4; i++) await new Promise(done => win.requestAnimationFrame(done));
    }, reducedMotion === 'reduce');
    assert.equal(await button.getAttribute('aria-label'), 'Play animation', 'Lost manual pause after ' + reducedMotion);
    assert.ok(first === await frame(), 'A paused drawing moved after ' + reducedMotion);
  }
}

async function gallery() {
  const page = await viewport(1366, 900);
  await page.goto(base + '/');
  assert.equal(await page.getByRole('link', { name: /^Download stills/ }).count(), 1,
    'The stills link should have the same name on screen and in voice navigation');
  const cards = page.locator('.card:not([hidden])');
  assert.equal(await cards.count(), pieces.length);
  assert.equal(await page.locator('.chip').count(), collections.length + 1);
  const index = await page.evaluate(() => ({ pieces: PIECES, groups: COLLECTIONS }));
  assert.deepEqual(index.groups, collections, 'Rebuild the gallery after changing collections');
  for (const [i, { presets, collection, view, ...metadata }] of index.pieces.entries()) {
    const slug = metadata.slug;
    // The gallery must start at the same authored angle as the download,
    // including a nonzero camera on an existing piece such as the lattice.
    const source = await readFile(join(root, 'downloads', slug + '.html'), 'utf8');
    const values = JSON.parse(source.match(/window\.__LF_BAKED_VALUES__ = (.*);/)[1]);
    const axes = ['angle', 'rotX', 'rotY', 'rotZ'].filter(k => Number.isFinite(values[k]));
    assert.deepEqual(view, Object.fromEntries(axes.map(key => [key, values[key]])), slug + ' has the wrong front view');
    assert.deepEqual(metadata, pieces[i], slug + ' has stale gallery metadata. Run npm run build.');
    assert.equal(collection, collections.find(c => c.slugs.includes(slug))?.id, slug + ' has the wrong collection');
    assert.deepEqual([...presets].sort(), ['dense', 'drift', 'ink', 'neon', 'whisper'], slug + ' lost its preset metadata');
  }
  assert.equal(index.pieces.length, pieces.length);
  await page.waitForSelector('#screen iframe.loaded');
  const lead = page.locator('#open');
  const initial = await lead.getAttribute('href');
  await page.click('#playback');
  await page.waitForSelector('#playback[aria-label="Play animation"]');
  const frame = page.frameLocator('#screen iframe').locator('#canvas');
  const frozen = await frame.evaluate(c => c.toDataURL());
  await staysPaused(page, page.locator('#playback'), frame);
  await page.waitForTimeout(120);
  assert.ok(frozen === await frame.evaluate(c => c.toDataURL()), 'Featured animation kept running while paused');
  await page.click('#playback');
  await page.waitForTimeout(200);
  assert.ok(frozen !== await frame.evaluate(c => c.toDataURL()), 'Featured animation did not resume');
  await page.click('#following');
  assert.notEqual(await lead.getAttribute('href'), initial);
  await page.keyboard.press('ArrowLeft');
  assert.equal(await lead.getAttribute('href'), initial);
  // Previewing a grid card suspends the large animation. Card focus and
  // pointer entry must never run two simulations at the same time.
  const first = cards.first();
  await first.locator('.frame').hover();
  await first.locator('iframe.loaded').waitFor();
  assert.equal(await page.locator('iframe').count(), 1);
  await first.locator('[data-embed]').click();
  const slug = await first.getAttribute('data-slug');
  const snippet = await page.evaluate(() => navigator.clipboard.readText());
  assert.ok(snippet.includes('/downloads/' + slug + '.html'), 'Embed did not use the clean standalone animation');
  await first.locator('.save').click();
  await page.click('#saved');
  assert.equal(await cards.count(), 1);
  await page.reload();
  assert.equal(await cards.count(), 1);
  assert.equal(await cards.first().getAttribute('data-slug'), slug);
  await first.locator('.stage').hover();
  await first.locator('.save').click();
  await page.waitForSelector('.empty:visible');
  await page.click('#reset');
  assert.equal(await cards.count(), pieces.length);
  await page.keyboard.press('/');
  assert.ok(await page.locator('input[type=search]').evaluate(e => document.activeElement === e));
  await page.keyboard.type('lantern');
  assert.equal(await cards.count(), 1);
  await page.keyboard.press('Escape');
  assert.equal(await cards.count(), pieces.length);
  for (const c of collections) {
    await page.click('.chip[data-value="' + c.id + '"]');
    assert.equal(new URL(page.url()).searchParams.get('collection'), c.id);
    assert.equal(await cards.count(), c.slugs.length);
    assert.equal(await lead.getAttribute('href'), 'pieces/' + c.slugs[0] + '/');
    assert.deepEqual((await cards.evaluateAll(els => els.map(e => e.dataset.slug))).sort(), [...c.slugs].sort());
  }
  await page.goBack();
  assert.equal(await cards.count(), collections.at(-2).slugs.length);
  await page.close();
  console.log('  gallery · live preview, pause, keyboard, clipboard, saved list, search and collection history');
}

async function editor() {
  const page = await viewport(390, 844, true);
  await page.goto(base + '/?collection=deep-sea');
  const deepSea = collections.find(c => c.id === 'deep-sea').slugs;
  assert.deepEqual(await page.locator('.card:not([hidden])').evaluateAll(cards =>
    cards.map(card => card.dataset.slug).sort()), [...deepSea].sort());
  assert.equal(await page.locator('iframe').count(), 0, 'Reduced motion should start on the poster');
  const bounds = await page.locator('#screen').boundingBox();
  assert.ok(bounds.y + bounds.height < 844 && bounds.height > 210);
  await page.tap('#playback');
  await page.waitForSelector('#screen iframe.loaded');
  await page.tap('#open');
  const heading = page.getByRole('button', { name: /^Controls/i });
  await heading.waitFor();
  assert.equal(await page.getByRole('heading', { name: 'Lantern Bell', level: 1 }).count(), 1);
  assert.equal(await page.locator('main canvas#canvas').count(), 1);
  assert.equal(await heading.getAttribute('aria-expanded'), 'false');
  assert.equal(await page.locator('.lf-playback').getAttribute('aria-label'), 'Play animation');
  await heading.tap();
  await page.waitForSelector('.lf-presets:visible');
  const canvas = page.locator('#canvas');
  const before = await canvas.evaluate(c => c.toDataURL());
  await page.tap('[data-preset="neon"]');
  const { colorA, colorB, hue, hueB } = await page.evaluate(() => window.__LF_VALUES__);
  assert.equal(hue, hexToHue(colorA), 'Neon kept the default primary hue');
  assert.equal(hueB, hexToHue(colorB), 'Neon kept the default secondary hue');
  await page.waitForTimeout(140);
  const after = await canvas.evaluate(c => c.toDataURL());
  assert.ok(before !== after, 'Paused controls did not redraw the art');
  await page.waitForTimeout(140);
  assert.ok(after === await canvas.evaluate(c => c.toDataURL()), 'A preset restarted paused motion');
  await page.tap('.lf-handle');
  assert.equal(await heading.getAttribute('aria-expanded'), 'false');
  await page.tap('.lf-export-toggle');
  assert.equal(await page.locator('.lf-export-row button:visible').count(), 6);
  assert.equal(await page.locator('.lf-framing:visible, .lf-panel:visible').count(), 0, 'An export menu should not leave slivers of other buttons behind it');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.lf-export-toggle:focus').count(), 1);
  assert.equal(await page.locator('.lf-framing:visible, .lf-panel:visible').count(), 2);
  assert.equal(await page.locator('.lf-export-row:visible').count(), 0);
  await page.tap('.lf-export-toggle');
  await page.tap('#btn-prompt');
  await page.waitForSelector('.lf-copied:visible');
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /lantern-bell/);
  await page.tap('.lf-focus');
  assert.equal(await page.locator('.lf-panel:visible').count(), 0);
  await page.tap('.lf-reveal');
  await page.setViewportSize({ width: 320, height: 640 });
  assert.equal(await page.locator('.lf-focus:visible').count(), 1, 'Narrow screens need focus mode too');
  assert.ok(await page.evaluate(() => document.querySelector('.lf-export-toggle').getBoundingClientRect().right <= innerWidth));
  await heading.press('Space');
  assert.equal(await heading.getAttribute('aria-expanded'), 'true');
  await page.tap('.lf-export-toggle');
  assert.equal(await page.locator('.lf-orbit:visible, .lf-move:visible, .lf-heading:visible').count(), 0);
  await page.keyboard.press('Escape');
  assert.equal(await heading.getAttribute('aria-expanded'), 'true', 'Closing Export lost the open sheet');
  await heading.press('Space');
  await page.setViewportSize({ width: 1280, height: 800 });
  await heading.focus();
  await page.keyboard.press('Enter');
  assert.equal(await heading.getAttribute('aria-expanded'), 'false');
  await page.setViewportSize({ width: 390, height: 844 });
  await heading.tap();
  assert.equal(await page.locator('.lf-presets:visible').count(), 1, 'Desktop collapse hid the mobile sheet');
  const destination = await page.locator('.lf-back').getAttribute('href');
  assert.equal(new URL(destination).searchParams.get('collection'), 'deep-sea', 'Return link lost ' + await page.evaluate(() => document.referrer));
  await Promise.all([page.waitForURL(destination), page.tap('.lf-back')]);
  assert.equal(new URL(page.url()).searchParams.get('collection'), 'deep-sea');
  await page.close();
  console.log('  editor · mobile sheet, exports, reduced motion, focus mode and return to collection');
}

// A static renderer still owes a frame after editing or resizing. Trails
// need history, while the sphere builds its first frame asynchronously.
async function stills() {
  const page = await viewport(800, 500);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const painted = async width => page.waitForFunction(w => {
    const canvas = document.querySelector('#canvas');
    if (!canvas || canvas.width !== w || canvas.hasAttribute('data-pending')) return false;
    const pixels = canvas.getContext('2d').getImageData(0, 0, w, canvas.height).data;
    for (let i = 0; i < pixels.length; i += 4 * 29) {
      if (Math.abs(pixels[i] - pixels[0]) > 32) return true;
    }
    return false;
  }, width);
  const frame = () => page.locator('#canvas').evaluate(c => c.toDataURL());
  for (const slug of ['flow-field', 'signal-sphere']) {
    await page.setViewportSize({ width: 800, height: 500 });
    await page.goto(base + '/pieces/' + slug + '/');
    await painted(800);
    const before = await frame();
    await page.evaluate(() => window.__LF_PANEL__.setValue('invert', true));
    await page.waitForFunction(() => document.querySelector('#canvas').getContext('2d').getImageData(0, 0, 1, 1).data[0] > 128);
    await painted(800);
    assert.ok(before !== await frame(), slug + ' ignored the palette edit');
    await page.evaluate(() => window.__LF_PANEL__.setValue('density', 0.8));
    await page.setViewportSize({ width: 730, height: 470 });
    await painted(730);
    const still = await frame();
    await page.waitForTimeout(150);
    assert.ok(still === await frame(), slug + ' restarted while editing a still');
  }
  for (const [slug, control, value] of [['old-road', 'relief', 1.7], ['dark-nebula', 'angle', 37]]) {
    await page.goto(base + '/pieces/' + slug + '/');
    await painted(730);
    const before = await frame();
    await page.evaluate(([name, v]) => { window.__LF_PANEL__.setValue(name, v); }, [control, value]);
    // Each of these renderers debounces the costly scene rebuild.
    await page.waitForFunction(image => document.querySelector('#canvas').toDataURL() !== image, before, { polling: 180 });
  }
  await page.close();
  console.log('  reduced motion · trails, delayed rebuilds, palette, density and viewport changes');
}

// Exercise actual downloaded bytes. The HTML gates already cover full
// standalone rendering, so these checks concentrate on the still formats.
async function artworkExports() {
  const page = await viewport(390, 640, true);
  const download = async id => {
    await page.tap('.lf-export-toggle');
    const [file] = await Promise.all([page.waitForEvent('download'), page.tap('#btn-' + id)]);
    const content = await readFile(await file.path());
    await file.delete();
    return content;
  };
  const drawings = collections.filter(c => ['scenery', 'weather', 'deep-sea', 'architecture', 'botanicals'].includes(c.id));
  const grain = new Set(['thunderhead', 'fog-bank', 'grain-mask']);
  for (const slug of [...drawings.flatMap(c => c.slugs), 'grain-mask']) {
    await page.goto(base + '/pieces/' + slug + '/?preset=neon');
    for (const factor of [2, 4]) {
      const png = await download('png-' + factor + 'x');
      assert.equal(png.toString('ascii', 1, 4), 'PNG');
      assert.equal(png.readUInt32BE(16), 390 * factor, slug + ' PNG width');
      assert.equal(png.readUInt32BE(20), 640 * factor, slug + ' PNG height');
    }
    const svg = (await download('svg')).toString();
    assert.ok(!/NaN|Infinity|undefined/.test(svg), slug + ' invalid vector geometry');
    const valid = await page.evaluate(({ source, stipple }) => {
      const doc = new DOMParser().parseFromString(source, 'image/svg+xml');
      if (doc.querySelector('parsererror, image')) return false;
      if (!stipple) return doc.querySelectorAll('polyline[opacity]').length > 50;
      const marks = doc.querySelectorAll('circle');
      return marks.length > 1000 && marks.length <= 24000 &&
        [...marks].every(mark => +mark.getAttribute('r') > 0);
    }, { source: svg, stipple: grain.has(slug) });
    assert.ok(valid, slug + ' is missing editable geometry');

    // The two wings reuse one mesh until the density changes. Check the
    // paths in the export so a change to just the speckles cannot pass.
    if (slug === 'manta-crossing') {
      const count = source => source.split('<polyline ').length - 1;
      const density = await page.evaluate(() => window.__LF_VALUES__.density);
      const change = value => page.evaluate(n => {
        window.__LF_PANEL__.setValue('density', n, { persist: false });
      }, value);
      await change(2);
      const dense = (await download('svg')).toString();
      assert.ok(count(dense) > count(svg), 'Manta wing mesh ignored density');
      await change(density);
      const restored = (await download('svg')).toString();
      assert.ok(restored === svg, 'Restoring density changed the paused manta');
    }
  }
  await page.close();
  console.log('  exports · high-resolution PNGs and editable SVGs from the mobile menu');
}

try {
  await gallery();
  const edit = await viewport(1100, 750);
  await edit.goto(base + '/pieces/folded-distance/');
  const button = edit.locator('.lf-playback');
  await button.click();
  const canvas = edit.locator('#canvas');
  await staysPaused(edit, button, canvas);
  const frozen = await canvas.evaluate(c => c.toDataURL());
  await button.click();
  await edit.waitForFunction(still => document.querySelector('#canvas').toDataURL() !== still, frozen);
  await edit.close();
  await editor();
  await stills();
  await artworkExports();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
}
