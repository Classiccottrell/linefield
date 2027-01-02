// tools/test-presets.mjs — gate for the preset mechanism.
// Run: node tools/test-presets.mjs [slug]   (default: flow-field)
import { chromium } from 'playwright';
import { serveRepo } from './serve.mjs';
import { DETERMINISTIC_INIT, stepFrames } from './deterministic.mjs';
import { select } from './targets.mjs';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const pieces = JSON.parse(readFileSync(join(ROOT, 'pieces.json'), 'utf8'));
const targets = select(pieces, process.argv.slice(3));
const slug = process.argv[2] || 'flow-field';
const failures = [];
const check = (name, ok, detail = '') => {
  if (ok) console.log(`  PASS  ${name}`);
  else { console.log(`  FAIL  ${name}${detail ? ' — ' + detail : ''}`); failures.push(name); }
};

const { server, base } = await serveRepo(ROOT, 0);
const browser = await chromium.launch();

async function open(query = '', targetSlug = slug) {
  const ctx = await browser.newContext({ viewport: { width: 900, height: 600 } });
  await ctx.addInitScript(DETERMINISTIC_INIT);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`${base}/pieces/${targetSlug}/${query}`, { waitUntil: 'load' });
  if (errors.length) throw new Error(targetSlug + ': ' + errors.join(', '));
  return { ctx, page, errors };
}

// 1. The global exposes the declared vocabulary.
{
  const { ctx, page } = await open();
  const names = await page.evaluate(() => Object.keys(window.__LF_PRESETS__ || {}));
  check('exposes __LF_PRESETS__ with 5 names', names.length === 5, `got ${names.length}: ${names}`);
  check('vocabulary is the shared five',
    ['whisper', 'ink', 'neon', 'drift', 'dense'].every((n) => names.includes(n)), String(names));

  // 2. A preset map is partial — at least one preset omits at least one control.
  const partial = await page.evaluate(() => {
    const p = window.__LF_PRESETS__;
    const total = (window.__LF_SPECS__ || []).length;
    return Object.values(p).every((m) => Object.keys(m).length < total);
  });
  check('preset maps are partial, not full snapshots', partial);
  await ctx.close();
}

// Hold the seed and animation time fixed so normal motion cannot pass
// the comparison on behalf of a broken preset button.
async function frame(preset) {
  const { ctx, page } = await open();
  if (preset) {
    const chip = page.locator(`.lf-chip[data-preset="${preset}"]`);
    await chip.click();
    check(preset + ' is marked active', await chip.getAttribute('aria-pressed') === 'true');
  }
  await stepFrames(page, 25);
  const image = await page.evaluate(() => document.querySelector('#canvas').toDataURL());
  await ctx.close();
  return image;
}
check('clicking a chip changes the render', await frame() !== await frame('ink'));
check('two presets render differently', await frame('whisper') !== await frame('neon'));

// 5. Switching A -> B strands no value from A. neon and drift have
// asymmetric key sets (neon declares saturation/glow, which drift omits;
// drift declares speed/motion, which neon omits), so this is the pair that
// can actually catch a merge-only `applyValues` that fails to fall back a
// key the incoming preset omits to the piece's own default.
{
  const { ctx, page } = await open();
  await page.click('.lf-reset');
  const defaults = await page.evaluate(() => ({ ...window.__LF_VALUES__ }));
  await page.click('.lf-chip[data-preset="neon"]');
  await page.click('.lf-chip[data-preset="drift"]');
  const stranded = await page.evaluate((defaults) => {
    const declaredDrift = window.__LF_PRESETS__.drift;
    const declaredNeon = window.__LF_PRESETS__.neon;
    const live = window.__LF_VALUES__;
    const wrongApplied = Object.entries(declaredDrift)
      .filter(([k, v]) => live[k] !== v)
      .map(([k]) => k);
    const notReset = Object.keys(declaredNeon)
      .filter((k) => !(k in declaredDrift))
      .filter((k) => live[k] !== defaults[k]);
    return [...wrongApplied, ...notReset];
  }, defaults);
  check('switching presets strands no control', stranded.length === 0, `stranded: ${stranded}`);
  await ctx.close();
}

// 6. ?preset= applies on load; an unknown name opens normally.
{
  const { ctx, page } = await open('?preset=ink');
  const applied = await page.evaluate(() => {
    const declared = window.__LF_PRESETS__.ink;
    const live = window.__LF_VALUES__;
    return Object.entries(declared).every(([k, v]) => live[k] === v);
  });
  check('?preset=ink applies on load', applied);
  await ctx.close();

  const bogus = await open('?preset=not-a-preset');
  const errs = bogus.errors;
  await stepFrames(bogus.page, 25);
  const drew = await bogus.page.evaluate(() => document.querySelector('#canvas').toDataURL().length > 5000);
  check('unknown ?preset opens the piece normally', drew && errs.length === 0, errs.join(','));
  await bogus.ctx.close();
}

// 7. Moving a slider clears the active chip.
{
  const { ctx, page } = await open();
  await page.click('.lf-chip[data-preset="ink"]');
  await page.evaluate(() => {
    // Pinned to Scale by label, not position: every piece declares it and it
    // stays a plain slider, unlike a positional index into .lf-row.
    const row = [...document.querySelectorAll('.lf-row')]
      .find((candidate) => candidate.querySelector('label')?.textContent.trim() === 'Scale');
    const el = row.querySelector('input[type=range]');
    el.value = String(Number(el.value) === 0 ? 1 : 0);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  const still = await page.$$eval('.lf-chip[aria-pressed="true"]', (e) => e.length);
  check('moving a slider clears the active chip', still === 0);
  await ctx.close();
}

// 8. Every preset value names a real control, sits within its declared
// range if numeric, and is a declared option if enum. applyValues writes
// the raw preset value straight into the values object the render reads;
// a range input only clamps its own displayed position and a <select>
// silently ignores an out-of-vocabulary .value while the state object
// keeps whatever was passed in — neither self-corrects, so this must check
// independently of the panel UI. (clampValue in shared/controls.js DOES
// reject an out-of-options enum, but only on a subsequent setValue call —
// it falls back to the CURRENT value, not the default, so a bad enum
// preset would silently strand whatever the previous preset left there.)
//
// The first slug exercises the shared preset UI. Check the vocabulary on
// every drawing by default, or just the requested subset during editing.
{
  const violations = [];
  for (const { slug: pieceSlug } of targets) {
    const { ctx, page } = await open('', pieceSlug);
    const pieceViolations = await page.evaluate(() => {
      const specs = window.__LF_SPECS__ || [];
      const specByName = Object.fromEntries(specs.map((s) => [s.name, s]));
      const out = [];
      for (const [presetName, map] of Object.entries(window.__LF_PRESETS__ || {})) {
        for (const [key, value] of Object.entries(map)) {
          const spec = specByName[key];
          if (!spec) { out.push(`${presetName}.${key}: no control named "${key}"`); continue; }
          if (spec.kind === 'enum') {
            if (!spec.options.includes(value)) {
              out.push(`${presetName}.${key}=${JSON.stringify(value)}: not one of ${JSON.stringify(spec.options)}`);
            }
            continue;
          }
          const hasBounds = typeof spec.min === 'number' && typeof spec.max === 'number';
          if (!hasBounds) {
            if (typeof value === 'number') {
              out.push(`${presetName}.${key}=${value}: control "${key}" declares no numeric min/max, cannot range-check`);
            }
            continue;
          }
          if (typeof value === 'number' && (value < spec.min || value > spec.max)) {
            out.push(`${presetName}.${key}=${value} outside [${spec.min}, ${spec.max}]`);
          }
        }
      }
      return out;
    });
    violations.push(...pieceViolations.map((v) => `${pieceSlug}.${v}`));
    await ctx.close();
  }
  check('preset values are within control ranges and enum vocabularies',
    violations.length === 0, violations.join('; '));
}

await browser.close();
server.close();
console.log(failures.length ? `\n${failures.length} FAILED` : '\nall preset checks passed');
process.exit(failures.length ? 1 : 0);
