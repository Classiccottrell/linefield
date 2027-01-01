// Follow a real gallery turn into the layout, the editor and two local HTML files.
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { serveRepo } from './serve.mjs';
import { readView, viewHash, readFrame } from '../layout/view.js';
import { examples } from '../layout/examples.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const pieces = JSON.parse(await readFile(root + 'pieces.json', 'utf8'));
const collections = JSON.parse(await readFile(root + 'collections.json', 'utf8'));
const { server, base } = await serveRepo(root, 0);
const browser = await chromium.launch({ args: ['--disable-accelerated-2d-canvas', '--use-angle=swiftshader'] });
const errors = [];
const frame = '#ink iframe';
const ready = '#paper[aria-busy=false]';

async function pageAt(width, height, touch = false) {
  const page = await browser.newPage({
    viewport: { width, height }, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce',
  });
  page.on('pageerror', err => errors.push(err.message));
  await page.route('https://fonts.googleapis.com/**', r => r.abort());
  return page;
}
const settings = page => page.locator(frame).evaluate(f => f.contentWindow.__LF_VALUES__);
const painted = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
const dimensions = page => page.locator(frame).evaluate(f => [f.contentWindow.innerWidth, f.contentWindow.innerHeight]);

async function layouts() {
  const page = await pageAt(390, 844, true);
  const html = '/layout/?piece=folded-distance&format=phone#position=12%2C-7&scale=110&spot=7';
  const covers = [];
  const styles = page.waitForResponse(base + '/layout/layout.css');
  page.on('request', req => {
    if (req.url().includes('/layout/examples/')) covers.push(req.url());
  });
  await page.goto(base + html);
  assert.match((await styles).headers()['content-type'], /^text\/css\b/);
  await page.waitForSelector(ready);
  const headline = 'Before the\nturn';
  await page.fill('#headline', headline);
  await page.check('#separate');
  await page.click('[data-format=wide]');
  await page.locator('#paper').press('Shift+ArrowRight');
  await page.fill('#scale', '80');
  const wide = await settings(page);
  await page.click('[data-format=phone]');
  const phone = await settings(page);
  assert.equal(covers.length, 0);

  const names = examples.filter(ex => pieces.some(p => p.slug === ex.slug));
  await page.tap('#examples');
  await page.waitForSelector('#study-dialog[open]');
  assert.equal(await page.locator('#study-choices button').count(), names.length);
  await page.evaluate(() => Promise.all([...document.querySelectorAll('#study-choices img')].map(img => img.decode())));
  assert.equal(covers.length, names.length);
  await page.keyboard.press('Escape');
  assert.equal(await page.inputValue('#headline'), headline);
  assert.deepEqual(await settings(page), phone);
  for (const slug of ['globe', 'old-road']) {
    await page.tap('#examples');
    const i = names.findIndex(ex => ex.slug === slug);
    await page.locator('#study-choices button').nth(i).tap();
    await page.waitForSelector(ready);
    assert.equal(await page.inputValue('#headline'), names[i].headline);
    assert.equal(await page.inputValue('#drawing'), slug);
    assert.equal(await page.isChecked('#include'), true);
    assert.equal(await page.isChecked('#separate'), true);
    assert.deepEqual(await dimensions(page), [390, 844]);
    assert.equal(await page.locator(frame).count(), 1);
    await page.fill('#headline', 'Editing an example');
  }
  await page.click('[data-format=square]');
  await page.tap('#examples');
  await page.tap('#restore-layout');
  await page.waitForSelector(ready);
  assert.equal(await page.inputValue('#headline'), headline);
  assert.equal(await page.isChecked('#include'), false);
  assert.equal(await page.inputValue('#scale'), '110');
  assert.deepEqual(await settings(page), phone);
  await page.click('[data-format=wide]');
  assert.equal(await page.inputValue('#scale'), '80');
  assert.deepEqual(await settings(page), wide);
  assert.equal(covers.length, names.length);
  await page.close();
  console.log('  example covers loaded on request and two edited views restored');
}

async function responsive() {
  const page = await pageAt(1320, 875);
  const title = 'A small\nworld';
  await page.goto(base + '/layout/?piece=globe#position=-18,0&spin=-8,46&scale=135&spot=5');
  await page.waitForSelector(ready);
  await page.fill('#headline', title);
  assert.equal(await page.isChecked('#separate'), false);
  await page.check('#separate');

  // Use a different camera, type size and placement in each format.
  const sizes = { wide: [1280, 800], square: [800, 800], phone: [390, 844] };
  const capture = async () => {
    await painted(page);
    return {
      values: await settings(page),
      type: await page.locator('#overlay').evaluate(e => [e.dataset.scale, e.getAttribute('style')]),
      pixels: await page.locator(frame).evaluate(f => f.contentDocument.querySelector('canvas').toDataURL()),
    };
  };
  const expected = { wide: await capture() };
  for (const [format, key, spot, scale] of [['square', 'ArrowUp', 0, 90], ['phone', 'ArrowRight', 7, 120]]) {
    await page.click('[data-format=' + format + ']');
    await page.click('#spin');
    await page.locator('#paper').press('Shift+' + key);
    await page.click('#move');
    await page.locator('#paper').press('Shift+ArrowRight');
    await page.locator('#positions button').nth(spot).click();
    await page.fill('#scale', String(scale));
    expected[format] = await capture();
    const first = expected.wide.values;
    const now = expected[format].values;
    assert.equal(now.rotY, first.rotY + (format === 'phone' ? 10 : 0));
    assert.equal(now.rotX, first.rotX + (format === 'square' ? -10 : 0));
  }

  // Include the current size in the link without waiting for the debounce.
  await page.check('#include');
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async url => { window.urlCopy = url; } }, configurable: true,
  }));
  await page.click('#share');
  const url = new URL(await page.evaluate(() => window.urlCopy));
  assert.equal(url.searchParams.get('format'), 'phone');
  assert.equal(new URLSearchParams(url.hash.slice(1)).get('headline'), title);
  assert.equal(url.searchParams.has('wideFrame'), false);
  await page.goto('about:blank');
  await page.goto(url.href);
  await page.waitForSelector(ready);
  assert.equal(await page.isChecked('#separate'), true);
  assert.equal(await page.isChecked('#include'), true);
  for (const size of ['phone', 'wide', 'square', 'phone']) {
    await page.click('[data-format=' + size + ']');
    const now = await capture();
    assert.deepEqual(now.values, expected[size].values);
    assert.deepEqual(now.type, expected[size].type);
    assert.ok(now.pixels === expected[size].pixels, size + ' changed after sharing');
  }

  // Save from Phone. A cold open in Wide must select the Wide camera.
  for (const include of [false, true]) {
    await page.setChecked('#include', include);
    const [file] = await Promise.all([page.waitForEvent('download'), page.click('#download')]);
    const path = (await file.path()) + '.html';
    await file.saveAs(path);
    const copy = await pageAt(...sizes.wide);
    await copy.context().setOffline(true);
    await copy.goto(pathToFileURL(path).href);
    for (const size of ['wide', 'phone', 'square', 'wide']) {
      const [width, height] = sizes[size];
      await copy.setViewportSize({ width, height });
      await painted(copy);
      assert.deepEqual(await copy.evaluate(() => window.__LF_BAKED_VALUES__), expected[size].values);
      const pixels = await copy.locator('canvas').evaluate(c => c.toDataURL());
      assert.ok(pixels === expected[size].pixels, 'Offline drawing changed in ' + size);
      assert.equal(await copy.locator('h1').count(), include ? 1 : 0);
      if (include) {
        assert.equal(await copy.textContent('h1'), title);
        const type = await copy.locator('.lf-type').evaluate(e => [e.dataset.scale, e.getAttribute('style')]);
        assert.deepEqual(type, expected[size].type);
      }
    }
    // Exercise both sides of each size change in this same download.
    for (const [width, format] of [[1000, 'wide'], [999, 'square'], [641, 'square'], [640, 'phone']]) {
      await copy.setViewportSize({ width, height: 800 });
      await painted(copy);
      assert.deepEqual(await copy.evaluate(() => window.__LF_BAKED_VALUES__), expected[format].values);
      if (include) {
        const type = await copy.locator('.lf-type').evaluate(e => [e.dataset.scale, e.getAttribute('style')]);
        assert.deepEqual(type, expected[format].type);
      }
    }
    await copy.close();
  }
  await page.uncheck('#separate');
  await page.click('[data-format=wide]');
  assert.deepEqual(await settings(page), expected.phone.values);
  await page.check('#separate');
  assert.deepEqual(await settings(page), expected.wide.values);
  assert.deepEqual((await capture()).type, expected.wide.type);

  // A new drawing has its own axes. Carry only the type treatment across.
  await page.selectOption('#drawing', 'folded-distance');
  await page.waitForSelector(ready);
  const other = await settings(page);
  for (const size of ['phone', 'wide', 'square']) {
    await page.click('[data-format=' + size + ']');
    const now = await capture();
    assert.deepEqual(now.values, other);
    assert.deepEqual(now.type, expected[size].type);
  }
  await page.close();
  console.log('  separate framing, restored link and exact offline pixels at all three sizes');
}

async function gallery() {
  const page = await pageAt(1280, 800);
  await page.goto(base + '/?collection=scenery&q=valley');
  await page.waitForSelector('#screen.can-move');
  const cards = await page.locator('.card').evaluateAll(nodes => nodes.map(card => ({
    slug: card.dataset.slug,
    layout: card.querySelector('.card-layout')?.getAttribute('href'),
    deferred: card.querySelector('img')?.loading,
    image: card.querySelector('source[type="image/webp"]')?.srcset,
  })));
  assert.equal(cards.length, pieces.length);
  let webp = 0, png = 0;
  for (const card of cards) {
    assert.equal(card.layout, 'layout/?piece=' + card.slug);
    assert.equal(card.deferred, 'lazy');
    assert.equal(card.image, 'thumbs/' + card.slug + '.webp');
    webp += (await stat(root + card.image)).size;
    png += (await stat(root + 'thumbs/' + card.slug + '.png')).size;
  }
  assert.ok(webp < png, 'WebP must save bytes across the collection');
  console.log('  gallery', cards.length, 'lazy cards,', webp, 'WebP bytes and', png, 'PNG bytes');

  await page.locator('#screen').press('Shift+ArrowRight');
  await page.locator('#move-feature').press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'screen');
  await page.keyboard.press('Shift+ArrowDown');
  const url = new URL(await page.locator('#try-layout').evaluate(el => el.href));
  assert.equal(url.searchParams.get('piece'), 'folded-distance');
  assert.equal(url.hash, new URL(await page.locator('#open').evaluate(el => el.href)).hash);
  assert.match(url.hash, /position=0,[1-9].*spin=10,0/);
  await page.click('#try-layout');
  await page.waitForSelector(ready);
  assert.equal(await page.locator(frame).count(), 1);
  assert.equal(await page.locator('#drawing option').count(), pieces.length);
  assert.equal(await page.locator('#drawing optgroup').count(), collections.length);
  const destination = new URL(await page.locator('#gallery').evaluate(el => el.href));
  assert.equal(destination.search, '?collection=scenery&q=valley');
  assert.deepEqual(await dimensions(page), [1280, 800]);
  assert.equal((await settings(page)).rotY, 10);
  assert.ok((await settings(page)).offsetY > 0);
  assert.equal(await page.locator('#playback').getAttribute('aria-label'), 'Play animation');
  return page;
}

async function edit(page) {
  const before = await settings(page);
  const paper = page.locator('#paper');
  const box = await paper.boundingBox();
  await page.mouse.move(box.x + 70, box.y + 120);
  await page.mouse.down();
  await page.mouse.move(box.x + 175, box.y + 156);
  await page.mouse.up();
  const turned = await settings(page);
  assert.ok(turned.rotY > before.rotY && turned.rotX > before.rotX);
  assert.equal(turned.offsetY, before.offsetY);
  await page.click('[data-look=neon]');
  await page.waitForSelector(ready);
  assert.equal((await settings(page)).rotY, turned.rotY);
  assert.ok((await settings(page)).saturation > .5);

  for (const [kind, dims] of [['phone', [390, 844]], ['square', [800, 800]], ['wide', [1280, 800]]]) {
    await page.click('[data-format=' + kind + ']');
    await painted(page);
    assert.deepEqual(await dimensions(page), dims);
  }
  await page.click('#expand');
  assert.equal(await page.locator('aside').isVisible(), false);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('aside').isVisible(), true);
  assert.equal((await settings(page)).rotX, turned.rotX);
  await page.click('#move');
  await paper.press('ArrowLeft');
  assert.ok((await settings(page)).offsetX < 0);

  const title = 'Quiet\n</h1><script>window.stray=1</script> $&';
  await page.fill('#headline', title);
  await page.selectOption('#font', 'serif');
  await page.locator('#scale').press('ArrowLeft');
  await page.getByRole('button', { name: 'Centre', exact: true }).click();
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.locator('#positions [aria-pressed=true]').getAttribute('aria-label'), 'Lower centre');
  assert.equal(await page.locator('#overlay h1').textContent(), title);
  assert.equal(await page.locator('#overlay script').count(), 0);

  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async url => { window.urlCopy = url; } }, configurable: true,
  }));
  await page.click('#share');
  const url = new URL(await page.evaluate(() => window.urlCopy));
  assert.ok(!url.search.includes('Quiet'));
  assert.equal(new URLSearchParams(url.hash.slice(1)).get('headline'), title);
  const pose = await settings(page);
  await page.goto('about:blank');
  await page.goto(url.href);
  await page.waitForSelector(ready);
  assert.deepEqual(await settings(page), pose);
  assert.equal(await page.inputValue('#font'), 'serif');
  assert.equal(await page.inputValue('#scale'), '95');
  assert.equal(await page.locator('#overlay h1').textContent(), title);
  assert.equal(await page.locator('#positions [aria-pressed=true]').getAttribute('aria-label'), 'Lower centre');
  assert.equal(await page.evaluate(() => localStorage.getItem('linefield:folded-distance')), null);
  console.log('  spin, move, keyboard, preset, formats, focus and link round trip');
}

async function offline(page, include) {
  const expected = await settings(page);
  const title = await page.inputValue('#headline');
  if (include) await page.check('#include');
  const [file] = await Promise.all([page.waitForEvent('download'), page.click('#download')]);
  const name = file.suggestedFilename();
  assert.equal(name, include ? 'folded-distance-layout.html' : 'folded-distance.html');
  // Chromium opens an extensionless Playwright download as plain text.
  const path = (await file.path()) + '.html';
  await file.saveAs(path);
  const bytes = await readFile(path, 'utf8');
  assert.equal(bytes.includes('Quiet'), include);
  const open = await pageAt(1280, 800);
  const requests = [];
  open.on('request', req => { if (/^https?:/.test(req.url())) requests.push(req.url()); });
  await open.context().setOffline(true);
  await open.goto(pathToFileURL(path).href);
  await painted(open);
  assert.deepEqual(await open.evaluate(() => window.__LF_BAKED_VALUES__), expected);
  assert.equal(await open.locator('[data-lf-panel]').count(), 0);
  assert.equal(await open.locator('h1').count(), include ? 1 : 0);
  assert.equal(await open.evaluate(() => window.stray), undefined);
  if (include) {
    assert.equal(await open.locator('h1').textContent(), title);
    for (const [width, height] of [[1280, 800], [320, 640], [720, 350]]) {
      await open.setViewportSize({ width, height });
      await painted(open);
      const box = await open.locator('h1').boundingBox();
      assert.ok(box.width > 0 && box.height > 0 && box.x >= 0 && box.y >= 0 &&
        box.x + box.width <= width && box.y + box.height <= height, name + ' clipped');
    }
  }
  assert.deepEqual(requests, []);
  await open.close();
  await file.delete();
  console.log('  offline', name);
}

async function phone() {
  const page = await pageAt(390, 844, true);
  await page.goto(base + '/');
  const all = page.locator('.chip').first();
  await all.press('End');
  assert.ok(await page.locator('.chip').last().evaluate(b => {
    const r = b.getBoundingClientRect();
    return document.activeElement === b && r.left >= 0 && r.right <= innerWidth;
  }));
  await page.keyboard.press('Home');
  await page.locator('.card-layout').first().tap();
  await page.waitForSelector(ready);
  await page.tap('[data-format=phone]');
  await painted(page);
  assert.deepEqual(await dimensions(page), [390, 844]);
  const action = () => page.locator('#paper').evaluate(el => getComputedStyle(el).touchAction);
  assert.equal(await action(), 'auto');
  await page.tap('#spin');
  assert.equal(await action(), 'none');
  await page.tap('#spin');
  assert.equal(await action(), 'auto');
  await page.fill('#headline', 'Ink');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await painted(page);
  const box = await page.locator('#overlay h1').boundingBox();
  assert.ok(box && box.width > 0 && box.y >= 0 && box.y + box.height < 844, 'Phone headline disappeared during an edit');
  const pinned = await page.locator('#viewport').boundingBox();
  const label = await page.locator('label[for=headline]').boundingBox();
  assert.ok(pinned.y + pinned.height + 4 <= label.y, 'Pinned preview obscured the headline label');
  // Leave one clear corner so the result cannot come from the default hint.
  await page.locator(frame).evaluate(f => {
    const c = f.contentDocument.getElementById('canvas'), ctx = c.getContext('2d');
    ctx.save();
    ctx.resetTransform();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#eee';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#0a0a0d';
    ctx.fillRect(c.width * .6, c.height * .72, c.width * .4, c.height * .28);
    ctx.restore();
  });
  await page.tap('#find');
  assert.equal(await page.locator('#positions [aria-pressed=true]').getAttribute('aria-label'), 'Lower right');
  await page.tap('#toggle');
  assert.ok(await page.locator('#overlay').isHidden());
  assert.ok(await page.locator('#include').isDisabled());
  await page.close();
  console.log('  gallery chip focus, touch scroll, headline visibility and placement');
}

async function recover() {
  const page = await pageAt(1240, 810);
  const unavailable = r => r.fulfill({ status: 503, contentType: 'text/plain', body: 'Unavailable' });
  const title = 'A second look';
  await page.route('**/pieces.json', unavailable, { times: 1 });
  await page.goto(base + '/layout/?piece=folded-distance');
  await page.waitForSelector('#failure');
  await page.fill('#headline', title);
  await page.click('#retry');
  await page.waitForSelector(ready);
  assert.equal(await page.locator('#overlay h1').textContent(), title);
  assert.equal(new URL(await page.locator('#editor').evaluate(a => a.href)).hash, '');

  await page.route('**/pieces/dark-nebula/**', unavailable, { times: 1 });
  await page.selectOption('#drawing', 'dark-nebula');
  await page.waitForSelector('#failure');
  assert.ok(await page.locator('#download').isDisabled());
  await page.click('#retry');
  await page.waitForSelector(ready);
  assert.equal(await page.inputValue('#drawing'), 'dark-nebula');
  assert.equal(await page.locator('#overlay h1').textContent(), title);
  assert.equal(await page.locator(frame).count(), 1);
  assert.ok(await page.locator(frame).evaluate(f => !f.contentDocument.querySelector('canvas').hasAttribute('data-pending')));

  // A browser without clipboard permission still offers the complete link.
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: null }));
  await page.click('#share');
  await page.waitForSelector('#link-dialog[open]');
  const url = new URL(await page.inputValue('#url'));
  assert.equal(url.searchParams.get('piece'), 'dark-nebula');
  assert.equal(new URLSearchParams(url.hash.slice(1)).get('headline'), title);
  await page.close();
  console.log('  catalogue and drawing retries, unchanged camera and manual link copy');
}

async function playback() {
  const page = await pageAt(1280, 800);
  await page.goto(base + '/layout/?piece=folded-distance');
  await page.waitForSelector(ready);
  const button = page.locator('#playback');
  const sheet = page.frameLocator(frame).locator('#canvas');
  const image = () => sheet.evaluate(c => c.toDataURL());
  async function motion(reducedMotion) {
    await page.emulateMedia({ reducedMotion });
    await page.waitForFunction(reduce => document.querySelector('#ink iframe').contentWindow
      .matchMedia('(prefers-reduced-motion: reduce)').matches === reduce, reducedMotion === 'reduce');
    await sheet.evaluate(async c => {
      const win = c.ownerDocument.defaultView;
      for (let i = 0; i < 4; i++) await new Promise(done => win.requestAnimationFrame(done));
    });
  }
  // A still requested by the OS can resume. A pose held by the viewer cannot.
  const start = await image();
  await motion('no-preference');
  assert.ok(start !== await image(), 'The drawing did not resume with the system');
  await button.click();
  const held = await image();
  for (const value of ['reduce', 'no-preference']) {
    await motion(value);
    assert.equal(await button.getAttribute('aria-label'), 'Play animation');
    assert.ok(held === await image(), 'The paused layout moved after ' + value);
  }
  await button.click();
  await page.waitForFunction(still => document.querySelector('#ink iframe').contentDocument
    .querySelector('#canvas').toDataURL() !== still, held);
  await page.close();
}

try {
  const broken = new URLSearchParams('scale=3000&spot=10&speed=0&roll=na&spin=42,4&position=-60,30');
  const camera = { rotZ: 32, offsetX: 12, offsetY: 23 };
  assert.deepEqual(readFrame(broken, camera, { scale: 95, spot: 3 }), {
    view: { rotZ: 32, offsetX: -50, offsetY: 30 }, scale: 95, spot: 3,
  });
  await layouts();
  await responsive();
  await playback();
  for (const view of [{ angle: 312 }, { rotZ: -115 }, { rotY: 75 }, { rotY: 72, rotX: -6, angle: 17, offsetX: .25, offsetY: -12 }]) {
    assert.deepEqual(readView(new URLSearchParams(viewHash(view).slice(1)), view), view);
  }
  const page = await gallery();
  await edit(page);
  await offline(page, false);
  await offline(page, true);
  const expected = await settings(page);
  await page.click('#editor');
  await page.waitForSelector('.lf-panel');
  assert.deepEqual(await page.evaluate(() => window.__LF_VALUES__), expected);
  await page.close();
  await phone();
  await recover();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
}
