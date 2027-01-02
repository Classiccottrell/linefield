// tools/audit-controls.mjs
//
// Empirically checks every control (16 shared + each piece's own) on every
// piece: drive it between its extremes, render a fixed number of
// deterministic frames, and diff sampled canvas pixels. A dead control
// (reads a value, changes nothing visible) shows ~zero diff; a live one
// doesn't. Determinism (seeded Math.random, a manually-stepped rAF/clock)
// means two renders at identical settings diff to exactly zero, so there is
// no noise floor to reason about — any nonzero diff on a changed control is
// real signal from that control alone.
//
// This does not replace human judgement: a control can move pixels while
// being imperceptible (see the phase/rotational-symmetry note below), or
// redundant with another control. Read the printed table, don't just take
// the pass/fail.
//
// Usage: node tools/audit-controls.mjs [--quick] [slug ...]

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { DETERMINISTIC_INIT, STEPS, stepFrames } from './deterministic.mjs';
import { sample, changedPercent } from './pixels.mjs';
import { select } from './targets.mjs';
import { serveRepo } from './serve.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(ROOT, 'pieces.json'), 'utf8'));

// Reads the control specs off window.__LF_SPECS__ instead of the DOM, so an
// addressing scheme survives whatever widget renders a control. Discriminate
// on `kind` (boolean/number/color/enum/hidden), never on `type`. 'hidden'
// (hue/hueB) is filtered out here: it has no panel row and is not a control a
// user can drive — colorA/colorB are its user-facing surface and are audited
// instead.
async function getControls(page) {
  return page.evaluate(() =>
    (window.__LF_SPECS__ || [])
      .filter((spec) => spec.kind !== 'hidden')
      .map(spec => ({
        name: spec.name,
        label: spec.label,
        kind: spec.kind,
        min: spec.kind === 'number' ? Number(spec.min) : null,
        max: spec.kind === 'number' ? Number(spec.max) : null,
        options: spec.kind === 'enum' ? spec.options : null,
      }))
  );
}

async function setControl(page, name, value) {
  await page.evaluate(
    ({ name, value }) => window.__LF_PANEL__.setValue(name, value),
    { name, value }
  );
}

const LIVE_THRESHOLD = 0.05; // % of sampled pixels changed, below this = no visible change

// colorMode's mechanism (blend two stops vs. lock to stop A) is universal,
// but whether flipping it MOVES PIXELS is bounded by how far apart a given
// piece's own colorA/colorB happen to be — rainfall's are only 10deg apart
// at saturation 0.18 by deliberate design ("quiet rain"), so the two modes
// differ by ~2/255 per channel there: real, but under any noise-floor a
// human or this script would call visible. That conflates "is colorMode
// wired correctly" (a piece-independent question) with "are this piece's
// default stops far apart" (a palette-authoring choice, already covered by
// the hue/hueB manifest gate). Pin both stops to two maximally distinct
// colours before probing colorMode specifically, so its own test isolates
// the mechanism rather than inheriting a piece's palette choice.
//
// The house look (docs/house-look.md §1) defaults every piece to saturation
// 0. At saturation 0 the colour pickers genuinely change nothing, so probing
// them at defaults would call a working mechanism DEAD. The colour controls
// are therefore probed with saturation raised, for the same reason colorMode
// already pins distinct stops: a piece's palette choice shouldn't decide
// whether the mechanism is tested.
const PREREQS = {
  colorMode: { saturation: 1, colorA: '#ff2d2d', colorB: '#2de0ff' },
  colorA: { saturation: 1 },
  colorB: { saturation: 1 },
};

async function renderVariant(page, base, slug, name, value, steps) {
  await page.goto(`${base}/pieces/${slug}/?preview=1`, { waitUntil: 'load' });
  await page.waitForSelector('.lf-panel .lf-row', { state: 'attached' });
  const prereq = name !== null ? PREREQS[name] : null;
  if (prereq) {
    for (const [n, v] of Object.entries(prereq)) await setControl(page, n, v);
  }
  if (name !== null) await setControl(page, name, value);
  await stepFrames(page, steps);
  return sample(page);
}

// A single lo/hi comparison aliases on any control whose effect is periodic
// across its own range — hue/angle wrap at 360, mooring's `phase` maps to a
// sin() argument that's a full 2*PI cycle over [0,2]. Sample 5 points across
// the range instead and take the largest pairwise diff, so a control is only
// called DEAD if it produces near-zero change between EVERY pair of test
// points, not just the two that happened to alias.

// Fixed, distinct hex points for a colour control — includes one grey
// (achromatic: max===min channel) so hexToHue's "leave hue untouched on an
// achromatic pick" guard (shared/color.js) is exercised here rather than
// only in human testing.
const COLOR_SAMPLE_POINTS = ['#ff2d2d', '#ffe22d', '#2dff5c', '#2de0ff', '#7a2dff', '#808080'];

function samplePoints(control) {
  if (control.kind === 'boolean') return [false, true];
  if (control.kind === 'enum') return control.options;
  if (control.kind === 'color') return COLOR_SAMPLE_POINTS;
  const { min, max } = control;
  // Uneven fractions avoid aliasing discrete symmetries too: funnel's
  // 36 spokes repeat every 10deg, so quarter-turn samples all looked equal.
  return [0, 0.19, 0.43, 0.71, 1].map((f) => min + f * (max - min));
}

async function auditPiece(pages, base, { slug }, quick) {
  // Each page gets its own seeded clock and a fresh document per value.
  // Keep at most two canvas renders in flight, even for six colour stops.
  async function render(steps, name, values) {
    const images = [];
    for (let i = 0; i < values.length; i += pages.length) {
      const batch = values.slice(i, i + pages.length);
      images.push(...await Promise.all(batch.map((v, j) =>
        renderVariant(pages[j], base, slug, name, v, steps))));
    }
    return images;
  }
  const steps = quick ? 12 : STEPS;
  const baseline = changedPercent(...await render(steps, null, [null, null]));
  const controls = await getControls(pages[0]);
  if (!controls.length) throw new Error(slug + ': missing control specs');
  if (quick && baseline >= LIVE_THRESHOLD) return auditPiece(pages, base, { slug }, false);

  const results = [];
  let retries = 0;
  for (const { name, label, ...control } of controls) {
    const points = samplePoints(control);
    // Avoid a full revolution. A slow simulation or a subtle change
    // gets every value at the release frame.
    if (quick && points.length >= 2) {
      const second = points.length > 2 ? points.at(-2) : points[1];
      const score = changedPercent(...await render(steps, name, [points[0], second]));
      if (score >= LIVE_THRESHOLD) {
        results.push({ label, score, live: true });
        continue;
      }
      retries++;
    }
    const images = await render(STEPS, name, points);
    let score = 0;
    for (let i = 1; i < images.length; i++) {
      for (let j = 0; j < i; j++) score = Math.max(score, changedPercent(images[i], images[j]));
    }
    results.push({ label, score, live: score >= LIVE_THRESHOLD });
  }
  if (quick) console.log(`Quick audit: ${retries}/${controls.length} needed full sampling.`);
  return { slug, baseline, results };
}

async function main() {
  const args = process.argv.slice(2);
  const targets = select(manifest, args.filter(x => x !== '--quick'));

  const pinned = process.env.LF_AUDIT_PORT != null;
  const requestedPort = pinned ? Number(process.env.LF_AUDIT_PORT) : 5798;
  const { server, port, base } = await serveRepo(ROOT, requestedPort, { pinned });
  process.stderr.write(`serving ${ROOT} on ${base}${requestedPort && port !== requestedPort ? ` (${requestedPort} was in use)` : ''}\n`);
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await context.addInitScript(DETERMINISTIC_INIT);
    const pages = await Promise.all([context.newPage(), context.newPage()]);

    const report = [];
    for (const p of targets) {
      process.stderr.write(`auditing ${p.slug}...\n`);
      const r = await auditPiece(pages, base, p, args.includes('--quick'));
      report.push(r);
      const flag = r.baseline >= LIVE_THRESHOLD ? `  [WARN non-deterministic baseline: ${r.baseline.toFixed(2)}]` : '';
      console.log(`\n== ${r.slug} ==${flag}`);
      for (const row of r.results) {
        console.log(`  ${row.live ? 'LIVE' : 'DEAD'}  ${row.label.padEnd(16)} changed=${row.score.toFixed(3)}%`);
      }
    }

    console.log('\n\n--- summary of DEAD controls ---');
    let deadCount = 0;
    for (const r of report) {
      for (const row of r.results) {
        if (!row.live) { console.log(`${r.slug}: ${row.label}`); deadCount++; }
      }
    }
    if (deadCount > 0) process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
}

main();
