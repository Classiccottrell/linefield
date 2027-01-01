// tools/build.mjs
// Builds the linefield gallery from pieces.json.
//
// The pieces themselves have no dependencies and no build step — that is the
// product, and this script never rewrites them. This tooling exists for the
// microsite only: it reads the pieces and emits site artifacts.
//
// Usage:
//   node tools/build.mjs               reuse unchanged captures and regenerate the gallery
//   node tools/build.mjs --full        recapture everything
//   node tools/build.mjs --verify-only verify and stop
//   node tools/build.mjs --webp-only   write thumbs/*.webp from the committed PNGs, rebuild the gallery

import { readFileSync, readdirSync, writeFileSync, mkdirSync, rmSync, utimesSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DETERMINISTIC_INIT, stepFrames } from './deterministic.mjs';
import { PRESET_NAMES } from '../shared/controls.js';
import { serveRepo } from './serve.mjs';
import { checkCanvas } from './pixels.mjs';
import { capturePlan } from './capture-plan.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

export function loadManifest() {
  return JSON.parse(readFileSync(join(ROOT, 'pieces.json'), 'utf8'));
}

// Presentation-only grouping (ROADMAP Phase 3.4). pieces.json itself stays
// untouched — collections.json is a second manifest the gallery reads
// alongside it, ordered array = display order.
export function loadCollections() {
  return JSON.parse(readFileSync(join(ROOT, 'collections.json'), 'utf8'));
}

// Pull the `defaults: { hue: N, hueB: N, saturation: N, ... }` block out of a
// piece's source. Whitespace-tolerant; returns null if the piece has none.
// Locked to hue/hueB/saturation appearing FIRST and in that exact order —
// same as before — but no longer requires them to be the only keys: the
// colour-picker fields (colorMode/colorA/colorB) that now follow are hidden
// implementation values these hue/hueB numbers still drive exactly, so the
// block ends in `,` (more keys follow) or `}` (old three-key shape) either way.
export function readPieceDefaults(slug) {
  const src = readFileSync(join(ROOT, 'pieces', slug, 'index.html'), 'utf8');
  const m = src.match(
    /defaults:\s*\{\s*hue:\s*(-?[\d.]+)\s*,\s*hueB:\s*(-?[\d.]+)\s*,\s*saturation:\s*([\d.]+)\s*[,}]/
  );
  if (!m) return null;
  return { hue: Number(m[1]), hueB: Number(m[2]), saturation: Number(m[3]) };
}

// Slugs the README's Pieces list claims, from lines like:
//   - `relay` — drifting nodes ...
export function readReadmeSlugs() {
  const src = readFileSync(join(ROOT, 'README.md'), 'utf8');
  return [...src.matchAll(/^- `([a-z0-9-]+)`/gm)].map((m) => m[1]);
}

export function verifyManifest() {
  const manifest = loadManifest();
  const errors = [];

  // `_template` is a scaffold for forking, not a piece — it is excluded here
  // deliberately, even though it carries its own defaults block.
  const dirs = readdirSync(join(ROOT, 'pieces'), { withFileTypes: true })
    .filter((d) => d.isDirectory() && d.name !== '_template')
    .map((d) => d.name)
    .sort();

  const slugs = manifest.map((p) => p.slug).sort();

  for (const slug of dirs) {
    if (!slugs.includes(slug)) {
      errors.push(`pieces/${slug}/ exists but is missing from pieces.json`);
    }
  }
  for (const slug of slugs) {
    if (!dirs.includes(slug)) {
      errors.push(`pieces.json lists "${slug}" but pieces/${slug}/ does not exist`);
    }
  }

  for (const p of manifest) {
    if (!dirs.includes(p.slug)) continue;
    // Page-derived when available; the regex is the fallback for
    // --verify-only, which exits before a browser is launched.
    const actual = p.actualDefaults || readPieceDefaults(p.slug);
    if (!actual) {
      errors.push(`pieces/${p.slug}/index.html has no defaults block`);
      continue;
    }
    for (const key of ['hue', 'hueB', 'saturation']) {
      if (actual[key] !== p[key]) {
        errors.push(
          `${p.slug}: manifest ${key}=${p[key]} but the piece ships ${key}=${actual[key]}`
        );
      }
    }
    if (!Array.isArray(p.tags) || p.tags.length === 0) {
      errors.push(`${p.slug}: manifest has no tags`);
    }
    if (!p.title || !p.blurb) {
      errors.push(`${p.slug}: manifest is missing a title or blurb`);
    }
  }

  const readme = readReadmeSlugs().sort();
  for (const slug of slugs) {
    if (!readme.includes(slug)) {
      errors.push(`README.md's Pieces list is missing "${slug}"`);
    }
  }
  for (const slug of readme) {
    if (!slugs.includes(slug)) {
      errors.push(`README.md lists "${slug}", which is not in pieces.json`);
    }
  }

  // Every piece must belong to exactly one collection, and collections.json
  // must never name a slug that doesn't exist — this fails loudly under
  // --verify-only, before a browser is ever launched, same tier as the
  // README/pieces.json agreement checks above.
  // null only when the file failed to load. An empty array still runs the
  // checks below, so `[]` flags every piece as unclaimed instead of
  // passing and building a gallery with no cards.
  let collections = null;
  try {
    collections = loadCollections();
  } catch (err) {
    errors.push(`collections.json is missing or invalid JSON: ${err.message}`);
  }
  if (collections) {
    const ownerOf = new Map(); // slug -> collection id that already claimed it
    for (const c of collections) {
      for (const slug of c.slugs) {
        if (!slugs.includes(slug)) {
          errors.push(`collections.json's "${c.id}" names "${slug}", which is not in pieces.json`);
          continue;
        }
        if (ownerOf.has(slug)) {
          errors.push(`"${slug}" is in two collections: "${ownerOf.get(slug)}" and "${c.id}"`);
        } else {
          ownerOf.set(slug, c.id);
        }
      }
    }
    for (const slug of slugs) {
      if (!ownerOf.has(slug)) {
        errors.push(`"${slug}" has no collection in collections.json`);
      }
    }
  }

  if (errors.length) {
    console.error(`\nManifest verification failed (${errors.length}):\n`);
    for (const e of errors) console.error(`  - ${e}`);
    console.error('\nFix pieces.json, the piece, or the README so they agree.\n');
    process.exit(1);
  }

  console.log(`Verified ${manifest.length} pieces against pieces/ and README.md.`);
  return manifest;
}

// Callers only write the result once the page has passed its error check.
async function withPage(browser, url, render, { deterministic = false, scale = 0.5 } = {}) {
  // Backgrounded tabs throttle requestAnimationFrame, which starves the
  // trail-accumulating pieces. Each page gets its own context and is the
  // active page in it, so nothing is ever backgrounded.
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    // Same composition, distinct canvas resolutions for thumbnails and stills.
    deviceScaleFactor: scale,
    acceptDownloads: true,
  });
  // Every capture gets a fresh storage partition and its own clock.
  if (deterministic) await context.addInitScript(DETERMINISTIC_INIT);
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => {
      if (m.type() === 'error' && !m.text().includes('favicon')) errors.push(m.text());
    });
    await page.goto(url, { waitUntil: 'load' });
    // Only raster captures need four seconds of simulated trail history.
    // Metadata and exports use the control panel, which is ready on load.
    if (deterministic) await stepFrames(page);
    else await page.waitForFunction(() => !!window.__LF_VALUES__);
    const out = await render(page);
    if (errors.length) {
      throw new Error(`${url} reported console errors:\n  ${errors.join('\n  ')}`);
    }
    return out;
  } finally {
    await context.close();
  }
}

// A WebP twin for a PNG thumbnail. The browser encodes it, so the repo needs no image
// library. The PNG stays: collection-metrics reads thumbs/*.png, and it is the <img>
// fallback for browsers without WebP.
async function pngToWebp(page, png) {
  const b64 = await page.evaluate(async (data) => {
    const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    canvas.getContext('2d').drawImage(bitmap, 0, 0);
    const blob = await canvas.convertToBlob({ type: 'image/webp', quality: 0.82 });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }, png.toString('base64'));
  return Buffer.from(b64, 'base64');
}

export async function prepareCapture(page, label) {
  // Keep the layout and its trail history intact while hiding the editor.
  await page.addStyleTag({ content: '[data-lf-panel] { visibility: hidden; }' });
  const hidden = await page.evaluate(() => {
    const panel = document.querySelector('[data-lf-panel]');
    return panel && getComputedStyle(panel).visibility === 'hidden';
  });
  if (!hidden) throw new Error(label + ': expected a hidden control panel');
  try { await checkCanvas(page); }
  catch (error) { throw new Error(label + ': ' + error.message); }
}

export async function captureThumbnails(browser, manifest, base) {
  mkdirSync(join(ROOT, 'thumbs'), { recursive: true });
  for (const p of manifest) {
    const { png, webp } = await withPage(browser, `${base}/pieces/${p.slug}/`, async page => {
      await prepareCapture(page, p.slug + ' thumbnail');
      const png = await page.locator('#canvas').screenshot();
      return { png, webp: await pngToWebp(page, png) };
    }, { deterministic: true });
    writeFileSync(join(ROOT, 'thumbs', p.slug + '.png'), png);
    writeFileSync(join(ROOT, 'thumbs', p.slug + '.webp'), webp);
    console.log(`  thumb: ${p.slug}`);
  }
}

export async function captureStills(browser, manifest, base) {
  mkdirSync(join(ROOT, 'stills'), { recursive: true });
  for (const p of manifest) {
    const png = await withPage(browser, `${base}/pieces/${p.slug}/`, async page => {
      await prepareCapture(page, p.slug + ' still');
      return page.screenshot({ clip: { x: 240, y: 0, width: 800, height: 800 } });
    }, { deterministic: true, scale: 1 });
    writeFileSync(join(ROOT, 'stills', p.slug + '.png'), png);
    console.log(`  still: ${p.slug}`);
  }
}

async function packStills(manifest) {
  // A rename must also disappear from the archive. Only remove generated PNGs.
  const { execFileSync } = await import('node:child_process');
  const dir = join(ROOT, 'stills');
  const files = manifest.map(p => p.slug + '.png').sort();
  for (const name of readdirSync(dir)) {
    if (name.endsWith('.png') && !files.includes(name)) rmSync(join(dir, name));
  }
  rmSync(join(ROOT, 'stills.zip'), { force: true });
  const epoch = new Date('2000-01-01T00:00:00Z');
  for (const f of files) utimesSync(join(dir, f), epoch, epoch);
  try {
    execFileSync('zip', ['-q', '-X', '../stills.zip', ...files], { cwd: dir, stdio: 'inherit' });
  } catch (error) {
    // Minimal runners may have Python but no zip binary. Use the same sorted
    // entries and pinned timestamps so the published archive is still valid
    // and reproducible without making the artwork build depend on apt/brew.
    if (error?.code !== 'ENOENT') throw error;
    execFileSync('python3', [join(ROOT, 'tools', 'zip-stills.py'), join(ROOT, 'stills.zip'), ...files], { cwd: dir, stdio: 'inherit' });
  }
  console.log('  stills.zip');
}

// catalogue.md (ROADMAP Phase 5.2): one entry per piece, generated from
// pieces.json plus the live control list collectPresets() already pulled off
// window.__LF_SPECS__ — so it can't drift, and it's in our own words.
export function generateCatalogue(manifest) {
  const lines = [
    '# Catalogue',
    '',
    'Generated by `tools/build.mjs` from `pieces.json` — do not hand-edit.',
    '',
  ];
  for (const p of manifest) {
    lines.push(`## ${p.title}`);
    lines.push('');
    lines.push(p.blurb);
    lines.push('');
    lines.push(`- **Tags:** ${p.tags.join(', ')}`);
    lines.push(`- **Text-safe zone:** ${p.safeZone}`);
    lines.push(`- **Anchor:** ${p.anchor}`);
    const controlNames = (p.controlSpecs || []).map((s) => s.label).join(', ');
    lines.push(`- **Controls:** ${controlNames}`);
    lines.push('');
  }
  writeFileSync(join(ROOT, 'catalogue.md'), lines.join('\n'));
  console.log(`  catalogue.md (${manifest.length} entries)`);
}

// Read metadata and press the actual export button in one visit. Keep
// the files in memory until the complete preset list passes validation.
export async function collectPresets(browser, manifest, base, downloads) {
  for (const p of manifest) {
    await withPage(browser, `${base}/pieces/${p.slug}/`, async (page) => {
      const info = await page.evaluate(() => ({
        presets: Object.keys(window.__LF_PRESETS__ || {}),
        values: window.__LF_VALUES__ ? { ...window.__LF_VALUES__ } : null,
        specs: (window.__LF_SPECS__ || []).map((s) => ({ name: s.name, label: s.label })),
      }));
      if (!info.presets.length) throw new Error(`${p.slug}: declares no presets`);
      p.presets = info.presets;
      if (info.values) {
        const { angle, rotX, rotY, rotZ } = info.values;
        p.view = { angle, rotX, rotY, rotZ };
        p.actualDefaults = {
          hue: info.values.hue, hueB: info.values.hueB, saturation: info.values.saturation,
        };
      }
      p.controlSpecs = info.specs;
      if (downloads) {
        const [file] = await Promise.all([page.waitForEvent('download'), page.click('#btn-baked')]);
        downloads.set(p.slug, readFileSync(await file.path()));
      }
    });
  }
}

// verifyManifest() runs before a browser exists, so it cannot see page-derived
// data. This is the second gate, run once collectPresets has populated it.
export function verifyPresets(manifest) {
  const errors = [];
  for (const p of manifest) {
    const names = p.presets || [];
    const missing = PRESET_NAMES.filter((n) => !names.includes(n));
    const extra = names.filter((n) => !PRESET_NAMES.includes(n));
    if (missing.length) errors.push(`${p.slug}: missing presets ${missing.join(', ')}`);
    if (extra.length) errors.push(`${p.slug}: unknown presets ${extra.join(', ')}`);
    if (p.actualDefaults) {
      for (const key of ['hue', 'hueB', 'saturation']) {
        if (p.actualDefaults[key] !== p[key]) {
          errors.push(`${p.slug}: manifest ${key}=${p[key]} but the running piece has ${key}=${p.actualDefaults[key]}`);
        }
      }
    }
  }
  if (errors.length) {
    console.error('Preset verification failed:\n  ' + errors.join('\n  '));
    process.exit(1);
  }
  console.log(`  presets: ${manifest.length} pieces x ${PRESET_NAMES.length} verified`);
}


export async function captureDownloads(browser, manifest, base) {
  const downloads = new Map();
  await collectPresets(browser, manifest, base, downloads);
  verifyPresets(manifest);
  mkdirSync(join(ROOT, 'downloads'), { recursive: true });
  for (const [slug, bytes] of downloads) writeFileSync(join(ROOT, 'downloads', slug + '.html'), bytes);
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Real links and stills are available before the gallery script runs.
function cardHtml(p, collectionId, collectionTitle) {
  const title = escapeHtml(p.title);
  return `  <article class="card" data-collection="${escapeHtml(collectionId)}" data-slug="${p.slug}">
    <div class="stage">
      <a class="frame" href="pieces/${p.slug}/" data-src="pieces/${p.slug}/" aria-label="Open ${title} in the editor">
        <picture>
          <source type="image/webp" srcset="thumbs/${p.slug}.webp" />
          <img src="thumbs/${p.slug}.png" alt="${escapeHtml(p.blurb)}" loading="lazy" width="640" height="400" />
        </picture>
        <span class="open-hint">Open editor <svg><use href="#arrow"/></svg></span>
      </a>
      <button class="icon save" type="button" aria-pressed="false" aria-label="Save ${title}" title="Save piece">
        <svg><use href="#heart"/></svg>
      </button>
    </div>
    <div class="meta">
      <div>
        <h3 class="name"><a href="pieces/${p.slug}/">${title}</a></h3>
        <p class="collection-label">${escapeHtml(collectionTitle)}</p>
      </div>
      <div class="actions">
        <button class="icon" type="button" data-embed="downloads/${p.slug}.html" title="Copy embed" aria-label="Copy embed for ${title}"><svg><use href="#embed"/></svg></button>
        <a class="icon" href="downloads/${p.slug}.html" download title="Download HTML" aria-label="Download ${title} HTML"><svg><use href="#download"/></svg></a>
      </div>
    </div>
  </article>`;
}

export function buildGallery(manifest) {
  const template = readFileSync(join(ROOT, 'tools', 'templates', 'gallery.html'), 'utf8');
  const collections = loadCollections();

  const bySlug = new Map();
  for (const c of collections) for (const slug of c.slugs) bySlug.set(slug, c);
  const pieceById = new Map(manifest.map((p) => [p.slug, p]));
  // Open with the landscape, then feature the rest of its collection in
  // the grid before alternating the earlier studies. Show the lead once.
  const scenery = collections.find(c => c.id === 'scenery')?.slugs || [];
  const studies = [...scenery, 'lantern-bell', 'manta-crossing', 'tidal-arcade', 'spiral-court', 'seed-clock', 'night-bloom']
    .filter(slug => bySlug.has(slug));
  if (!studies.length) studies.push(manifest[0].slug);
  const order = scenery.slice(1);
  const queues = collections.filter(c => c.id !== 'scenery').map(c => c.slugs.filter(id => id !== studies[0] && studies.includes(id)));
  while (queues.some(group => group.length)) {
    for (const group of queues) if (group.length) order.push(group.shift());
  }
  order.push(studies[0]);
  const remaining = collections.flatMap(c => c.slugs).filter(slug => !studies.includes(slug));
  const cards = [...order, ...remaining].map(slug => {
    const c = bySlug.get(slug);
    return cardHtml(pieceById.get(slug), c.id, c.title);
  }).join('\n');

  // Function replacers so a literal `$&`/`$'`/`` $` ``/`$$` in card markup or
  // JSON is never interpreted as a String.replace substitution pattern.
  // `<` is escaped to `<` (same fix as shared/export.js's bakeHtml) so
  // a title/blurb containing `</script>` can't close the injected script
  // element early.
  // actualDefaults and controlSpecs are build-internal scaffolding (the
  // latter only for generateCatalogue()); shipping either would publish
  // dead weight to every visitor. presets are wanted by the cards.
  const publicManifest = manifest.map(({ actualDefaults, controlSpecs, ...rest }) => ({ ...rest, collection: bySlug.get(rest.slug)?.id }));
  const pieceJson = JSON.stringify(publicManifest, null, 2).replace(/</g, '\\u003c');
  const collectionsJson = JSON.stringify(
    collections.map(({ id, title, slugs }) => ({ id, title, slugs })), null, 2
  ).replace(/</g, '\\u003c');
  const out = template
    .replace('<!--CARDS-->', () => cards)
    .replace('/*STUDIES*/[]', () => JSON.stringify(studies))
    .replace('<!--COUNT-->', String(manifest.length))
    .replaceAll('<!--LEAD-->', studies[0])
    .replace('<!--CATEGORY-->', () => escapeHtml(bySlug.get(studies[0]).title))
    .replace('<!--TITLE-->', () => escapeHtml(pieceById.get(studies[0]).title))
    .replace('<!--BLURB-->', () => escapeHtml(pieceById.get(studies[0]).blurb))
    .replace('/*PIECES*/[]', () => pieceJson)
    .replace('/*COLLECTIONS*/[]', () => collectionsJson);

  writeFileSync(join(ROOT, 'index.html'), out);
  console.log(`  gallery: index.html (${manifest.length} cards, ${collections.length} collections)`);
}

async function capture(chromium, manifest, webpOnly) {
  // LF_BUILD_PORT pins an explicit port (CI, or a human who wants a stable
  // URL); unset, the default 5799 is tried first and falls back to an
  // OS-assigned ephemeral port on collision (multiple agents sharing a
  // worktree — see docs/roadmap-history.md, Chunk 11).
  const pinned = process.env.LF_BUILD_PORT != null;
  const requestedPort = pinned ? Number(process.env.LF_BUILD_PORT) : 5799;
  const { server, port, base } = await serveRepo(ROOT, requestedPort, { pinned });
  console.log(`  serving ${ROOT} on ${base}${requestedPort && port !== requestedPort ? ` (${requestedPort} was in use)` : ''}`);
  const browser = await chromium.launch();
  try {
    if (webpOnly) {
      await collectPresets(browser, manifest, base);
      verifyPresets(manifest);
      const page = await browser.newPage();
      for (const p of manifest) {
        const png = readFileSync(join(ROOT, 'thumbs', p.slug + '.png'));
        writeFileSync(join(ROOT, 'thumbs', p.slug + '.webp'), await pngToWebp(page, png));
      }
    } else {
      await captureDownloads(browser, manifest, base);
      // Limit concurrent raster work to the two independent resolutions.
      await Promise.all([
        captureThumbnails(browser, manifest, base),
        captureStills(browser, manifest, base),
      ]);
    }
  } finally {
    await browser.close();
    server.close();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const manifest = verifyManifest();
  if (process.argv.includes('--verify-only')) process.exit(0);
  const { chromium } = await import('playwright');
  const webpOnly = process.argv.includes('--webp-only');
  const plan = capturePlan(ROOT, manifest, chromium.executablePath(), webpOnly || process.argv.includes('--full'));
  console.log(`Capturing ${plan.changed.length} of ${manifest.length} pieces.`);
  if (plan.changed.length) await capture(chromium, plan.changed, webpOnly);
  if (plan.changed.length < manifest.length) verifyPresets(manifest);
  if (!webpOnly && plan.repack) await packStills(manifest);
  buildGallery(manifest);
  generateCatalogue(manifest);
  if (!webpOnly && plan.repack) plan.save();
  console.log('Done.');
}
