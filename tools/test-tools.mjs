import test from 'node:test';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { capturePlan } from './capture-plan.mjs';
import { affected, select } from './targets.mjs';

test('normal QA takes at most three exports and only visits edited pages', () => {
  const all = ['a', 'b', 'c', 'globe', 'flow-field', 'relay'];
  const plan = paths => affected(paths, all);
  const none = { drawings: [], gallery: false, layout: false, wake: false };
  assert.deepEqual(plan(['README.md', 'docs/notes.md', 'stills.zip']), none);
  assert.deepEqual(plan(['pieces/a/index.html', 'downloads/a.html', 'thumbs/b.webp', 'stills/b.png',
    'index.html']), { ...none, drawings: ['a', 'b'], gallery: true });
  assert.deepEqual(plan(['layout/view.js']), { ...none, layout: true });
  assert.deepEqual(plan(['interactions/wake.js']), { ...none, wake: true });
  for (const paths of [null, ['pieces/removed/index.html'], ['shared/color.js'], ['new-code.js']]) {
    assert.deepEqual(plan(paths), { ...none, drawings: ['flow-field', 'globe', 'relay'] });
  }
  assert.deepEqual(plan(['shared/anim.js', 'pieces/c/index.html']).drawings, ['c', 'flow-field', 'globe']);
  assert.deepEqual(plan(all.map(s => 'downloads/' + s + '.html')).drawings, ['a', 'flow-field', 'globe']);
  assert.deepEqual(select(all, []), all);
  assert.deepEqual(select(all, ['c', 'c']), ['c']);
  assert.throws(() => select(all, ['a', 'typo']), /typo/);
});

test('every drawing has a standalone file and valid settings', () => {
  const files = readdirSync('downloads').filter(f => f.endsWith('.html')).sort();
  const manifest = JSON.parse(readFileSync('pieces.json', 'utf8'));
  assert.deepEqual(files, manifest.map(p => p.slug + '.html').sort());
  for (const file of files) {
    const html = readFileSync(join('downloads', file), 'utf8');
    const match = html.match(/<script>window\.__LF_BAKED_VALUES__ = (\{.*\});/);
    assert.ok(match && html.includes('<canvas') && !html.includes('data-lf-panel='), file);
    assert.ok(Number.isFinite(JSON.parse(match[1]).speed), file);
  }
});

test('the published archive matches the full set of stills', t => {
  const result = spawnSync('python3', ['tools/zip-stills.py', '--check'], { encoding: 'utf8' });
  if (result.error?.code === 'ENOENT' && !process.env.CI) return t.skip('Archive comparison needs Python 3');
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
});

test('rebuild only verified misses, and rebuild the archive independently', t => {
  const root = mkdtempSync(join(tmpdir(), 'lf-capture-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  function write(file, contents = file) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), contents);
  }
  for (const file of ['shared/anim.js', 'package-lock.json', 'tools/build.mjs', 'tools/serve.mjs',
    'tools/deterministic.mjs', 'tools/capture-plan.mjs', 'tools/zip-stills.py', 'tools/pixels.mjs', 'stills.zip']) write(file);
  const slugs = ['a', 'b'];
  for (const slug of slugs) {
    for (const file of ['pieces/*/index.html', 'thumbs/*.png', 'thumbs/*.webp', 'stills/*.png',
      'downloads/*.html']) write(file.replace('*', slug));
  }
  const data = { view: { angle: 17 }, presets: ['ink'], controlSpecs: [], actualDefaults: { hue: 3 } };
  const manifest = () => slugs.map(slug => ({ slug }));
  const check = (expected, repack = true, browser = 'chromium', force = false) => {
    const input = manifest();
    const plan = capturePlan(root, input, browser, force);
    assert.deepEqual(plan.changed.map(p => p.slug), expected);
    assert.equal(plan.repack, repack);
    for (const p of input) {
      if (expected.includes(p.slug)) Object.assign(p, data);
      else assert.deepEqual(p, { slug: p.slug, ...data });
    }
    return plan;
  };
  check(slugs).save();
  check([], false);
  check(slugs, true, 'another browser');
  check(slugs, true, 'chromium', true);
  write('stills.zip', 'bad');
  check([]).save();
  write('pieces/b/index.html', 'updated');
  check(['b']).save();
  write('pieces/a/data/mesh.json', 'new asset');
  check(['a']).save();
  write('downloads/a.html', 'changed externally');
  check(['a']);
  write('downloads/a.html');
  rmSync(join(root, 'thumbs/b.webp'));
  check(['b']);
  write('thumbs/b.webp');
  check([], false);
  write('shared/anim.js', 'new engine');
  check(slugs).save();
  write('tools/zip-stills.py', 'new zip format');
  check([]).save();
  slugs.pop();
  check([]).save();
  write('node_modules/.cache/linefield.json', 'bad');
  check(slugs);
});
