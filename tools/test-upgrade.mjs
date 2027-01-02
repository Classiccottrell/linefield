// Exercise an update with the same origin and the same browser storage.
// node tools/test-upgrade.mjs <previous checkout> [candidate checkout] [slug ...]
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const [, , previous, candidate = fileURLToPath(new URL('../', import.meta.url)), ...only] = process.argv;
if (!previous) throw Error('Pass the path to the previous Linefield checkout.');
const before = resolve(previous);
const after = resolve(candidate);
assert.notEqual(before, after, 'Choose two different checkouts.');
const catalogue = async root => JSON.parse(await readFile(resolve(root, 'pieces.json'), 'utf8')).map(p => p.slug);
const frames = process.env.LF_UPGRADE_FRAMES;
if (frames) await mkdir(frames, { recursive: true });
const old = new Set(await catalogue(before));
const pieces = await catalogue(after);
for (const slug of old) assert(pieces.includes(slug), 'Missing drawing: ' + slug);
for (const slug of only) assert(pieces.includes(slug), 'Unknown drawing: ' + slug);

const browser = await chromium.launch({ args: ['--disable-accelerated-2d-canvas', '--use-angle=swiftshader'] });
const failures = [];
let saves = 0, links = 0;

try {
  const page = await browser.newPage({ viewport: { width: 960, height: 660 }, reducedMotion: 'reduce' });
  page.on('pageerror', err => failures.push([page.url(), err.message]));
  // Serve both versions on one origin without changing either checkout.
  // Routing disables the HTTP cache. Only drawing and shared source files
  // are served. Fonts and network access are unnecessary.
  const origin = 'http://linefield.localhost';
  let root;
  await page.route('**/*', async route => {
    const { origin: host, pathname } = new URL(route.request().url());
    if (host !== origin || !/^\/(pieces|shared)\//.test(pathname)) return route.abort();
    const path = resolve(root, '.' + pathname + (pathname.endsWith('/') ? 'index.html' : ''));
    if (!path.startsWith(root + sep)) return route.abort();
    try {
      await route.fulfill({ path });
    } catch (error) {
      failures.push([path, error.message]);
      await route.abort();
    }
  });

  async function open(slug, search = '') {
    const response = await page.goto(origin + '/pieces/' + slug + '/' + search);
    assert.equal(response.status(), 200, slug + search);
    await page.waitForFunction(() => window.__LF_PANEL__ && window.__LF_PRESETS__);
    return page.evaluate(() => ({
      values: window.__LF_VALUES__,
      names: Object.keys(window.__LF_PRESETS__).sort(),
      specs: window.__LF_SPECS__.map(s => s.name),
      selected: [...document.querySelectorAll('[data-preset][aria-pressed=true]')].map(el => el.dataset.preset),
    }));
  }

  // Optional review frames. Wait for expensive drawings that publish a
  // pending flag before reading the canvas without the control panel.
  async function capture(slug, version) {
    if (!frames) return;
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await page.waitForSelector('#canvas:not([data-pending])');
    const url = await page.locator('#canvas').evaluate(canvas => canvas.toDataURL());
    await writeFile(resolve(frames, slug + '-' + version + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  }

  for (const slug of only.length ? only : pieces) {
    const key = 'linefield:' + slug;
    let saved, original;
    if (old.has(slug)) {
      root = before;
      original = await open(slug, '?preset=ink');
      const spin = ['rotY', 'rotZ', 'angle'].find(name => original.specs.includes(name));
      assert(spin, slug + ' has no spin control');
      // The earlier editor must write its own storage format. Do not
      // manufacture a record using the candidate's persistence code.
      saved = await page.evaluate(({ key, spin }) => {
        const set = window.__LF_PANEL__.setValue;
        set(spin, 37);
        set('offsetX', 7.25);
        set('offsetY', -4);
        set('speed', 0.76);
        return localStorage.getItem(key);
      }, { key, spin });
      assert(saved, slug + ' did not save the edit');
      const record = JSON.parse(saved);
      assert.equal(record.values[spin], 37);
      assert.equal(record.values.offsetX, 7.25);
      assert.equal(record.values.offsetY, -4);
      assert.equal(record.values.speed, 0.76);
      await capture(slug, 'saved');
    }

    root = after;
    const defaults = await open(slug, '?preview=1');
    assert.deepEqual(defaults.names, ['dense', 'drift', 'ink', 'neon', 'whisper']);
    if (saved) {
      assert.deepEqual(defaults.names, original.names, slug + ' preset names changed');
      assert.equal(await page.evaluate(k => localStorage.getItem(k), key), saved, slug + ' preview wrote over an edit');
      assert.equal(defaults.values.offsetX, 0, slug + ' preview inherited the edit');
      const restored = await open(slug);
      const { values, front } = JSON.parse(saved);
      for (const name of Object.keys(values)) {
        // Deserialising an obsolete key is not evidence that its control survived.
        assert(restored.specs.includes(name), slug + ' lost ' + name);
      }
      assert.deepEqual(restored.values, { ...defaults.values, ...values }, slug + ' failed to restore');
      await capture(slug, 'reopened');
      // Persist a second edit under the new build and make sure Front
      // still remembers the original camera without undoing the move.
      await page.evaluate(() => window.__LF_PANEL__.setValue('opacity', 0.83));
      const reopened = await open(slug);
      assert.deepEqual(reopened.values, { ...restored.values, opacity: 0.83 }, slug + ' lost an edit on reload');
      await page.locator('.lf-front').click();
      const pose = await page.evaluate(() => window.__LF_VALUES__);
      assert.deepEqual(pose, { ...reopened.values, ...front }, slug + ' lost the previous Front');
      saves++;
    }
    for (const name of defaults.names) {
      const preset = await open(slug, '?preset=' + name);
      assert.deepEqual(preset.selected, [name], slug + ' preset ' + name);
      await page.waitForFunction(() => {
        const c = document.querySelector('#canvas');
        if (!c?.width || !c.height) return false;
        const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height);
        // Detect an empty canvas on a real preset URL. Compare with a
        // pixel of the same frame so this also works on inverted paper.
        for (let i = 4; i < data.length; i += 4 * 37) {
          if (Math.abs(data[i] - data[0]) + Math.abs(data[i + 1] - data[1]) + Math.abs(data[i + 2] - data[2]) > 24) return true;
        }
        return false;
      }, null, { timeout: 15000 }).catch(() => assert.fail(slug + ' did not paint ' + name));
      links++;
    }
    assert.deepEqual(failures, []);
    console.log('  ok', slug, saved ? 'restored' : 'new', defaults.names.length, 'links');
  }
  console.log(saves, 'edits restored and', links, 'preset links opened');
} finally {
  await browser.close();
}
