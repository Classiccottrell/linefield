// Run: node tools/test-parallax.mjs
// Execute the real renderer with a recording canvas to catch a dead Speed
// control independently of lens animation, without launching a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { hslToRgb, paletteHsl } from '../shared/color.js';
import { frameOffset } from '../shared/framing.js';
import { turnView } from '../shared/turn.js';

let currentPath = [], strokes = [];
const ctx = {
  fillRect() {}, beginPath() { currentPath = []; },
  moveTo(x, y) { currentPath.push([x, y]); },
  lineTo(x, y) { currentPath.push([x, y]); },
  createLinearGradient(...points) {
    assert(points.every(Number.isFinite), 'Gradient endpoints must be finite');
    return { addColorStop(t, color) {
      assert(t >= 0 && t <= 1, 'Gradient stops must lie within the stroke');
      assert.doesNotMatch(color, /NaN|Infinity|undefined/);
    } };
  },
  stroke() {
    assert(currentPath.length > 1 && currentPath.every(p => p.every(Number.isFinite)), 'Invalid lane');
    strokes.push(currentPath.slice());
  },
};
const canvas = { getContext: () => ctx };
const sandbox = { hslToRgb, paletteHsl, frameOffset, turnView,
  window: { innerWidth: 1280, innerHeight: 800, addEventListener() {} },
  document: { getElementById: id => id === 'canvas' ? canvas : null },
  createControlPanel: ({ defaults, extraControls = [] }) => ({ values: {
    scale: 1, stroke: 1, opacity: 1, density: 1, glow: 0, invert: false, angle: 0, phase: 0,
    ...Object.fromEntries(extraControls.map(c => [c.name, c.default])),
    ...defaults, speed: 1, motion: 0,
  } }),
  createLoop: () => ({ start() {} }),
  bindExports() {},
};
const html = readFileSync(new URL('../pieces/parallax/index.html', import.meta.url), 'utf8');
const source = html.match(/<script type="module">([\s\S]*?)<\/script>/)[1].replace(/^\s*import .*;\s*$/gm, '');
vm.createContext(sandbox);
vm.runInContext(`${source}\nglobalThis.render = drawFrame; globalThis.values = currentValues;`, sandbox);
function frame(dt, elapsed) {
  strokes = [];
  sandbox.render(dt, elapsed, sandbox.values);
  assert(strokes.length > 0, 'Expected at least one lane');
  return JSON.stringify(strokes);
}
const start = frame(0, 0);
assert(frame(2, 2) !== start, 'Speed must move Parallax geometry while Motion is zero');
sandbox.values.speed = 0;
const stopped = frame(0, 2);
assert.equal(frame(2, 4), stopped, 'zero Speed and Motion must freeze the field');
sandbox.values.lens = 0;
const shallow = frame(0, 4);
sandbox.values.lens = 1;
const deep = frame(0, 4);
assert(shallow !== stopped && deep !== stopped && shallow !== deep, 'Lens depth must bend stationary lanes');
Object.assign(sandbox.values, { rotX: 27, rotY: 90 });
const side = frame(0, 4);
assert.notEqual(side, deep, 'Turning the lens should expose the different lane depths');
Object.assign(sandbox.values, { rotX: 0, rotY: 0 });
assert.equal(frame(0, 4), deep, 'Front should recover the original lane coordinates');
console.log('Parallax passed independent Speed, stationary geometry, gradient, lens depth and rotation checks.');
