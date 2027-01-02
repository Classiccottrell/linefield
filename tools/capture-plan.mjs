// Cache browser work, never the manifest or its checks. A new checkout,
// missing output, or changed renderer gets a real capture.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

export function capturePlan(root, manifest, browser, full = false) {
  const cache = join(root, 'node_modules/.cache/linefield.json');
  const digest = (...files) => {
    const hash = createHash('sha256');
    for (const name of files) {
      const path = join(root, name);
      if (!existsSync(path)) return null;
      hash.update(name).update('\0').update(readFileSync(path)).update('\0');
    }
    return hash.digest('hex');
  };
  const filesIn = folder => readdirSync(join(root, folder), { recursive: true })
    .map(name => join(folder, name)).filter(file => statSync(join(root, file)).isFile()).sort();
  const engine = [process.platform, process.arch, browser, digest('package-lock.json',
    'tools/build.mjs', 'tools/capture-plan.mjs', 'tools/serve.mjs', 'tools/deterministic.mjs',
    'tools/pixels.mjs', ...filesIn('shared'))].join(':');
  let prior;
  if (!full && existsSync(cache)) {
    try { prior = JSON.parse(readFileSync(cache, 'utf8')); }
    catch (error) { console.warn('Ignoring unreadable capture cache:', error.message); }
  }
  const inputs = Object.fromEntries(manifest.map(({ slug }) => [slug, digest(...filesIn('pieces/' + slug))]));
  const outputs = slug => digest(`thumbs/${slug}.png`, `thumbs/${slug}.webp`, `stills/${slug}.png`, `downloads/${slug}.html`);
  const changed = manifest.filter(p => {
    const entry = prior?.engine === engine && prior.pieces?.[p.slug];
    if (!entry?.outputs || entry.input !== inputs[p.slug] || outputs(p.slug) !== entry.outputs) return true;
    const { presets, view, actualDefaults, controlSpecs } = entry;
    if (!Array.isArray(presets) || !view || !actualDefaults || !Array.isArray(controlSpecs)) return true;
    Object.assign(p, { presets, view, actualDefaults, controlSpecs });
    return false;
  });
  const archive = digest('tools/zip-stills.py', 'stills.zip');
  const repack = changed.length > 0 || !archive || archive !== prior?.archive ||
    Object.keys(prior?.pieces ?? {}).length !== manifest.length;
  function save() {
    const pieces = {};
    for (const { slug, presets, view, actualDefaults, controlSpecs } of manifest) {
      pieces[slug] = { input: inputs[slug], outputs: outputs(slug), presets, view, actualDefaults, controlSpecs };
    }
    mkdirSync(dirname(cache), { recursive: true });
    const tmp = cache + '.' + process.pid;
    writeFileSync(tmp, JSON.stringify({ engine, archive: digest('tools/zip-stills.py', 'stills.zip'), pieces }));
    renameSync(tmp, cache);
  }
  return { changed, repack, save };
}
