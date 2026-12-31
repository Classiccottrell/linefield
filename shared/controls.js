// @linefield editor-only
// shared/controls.js

import { hexToHue } from './color.js';
import { mountEditor } from './editor.js';
import { mountFraming } from './framing.js';

// `category` routes a control to one of the panel's tiers — 'interaction',
// 'color', or the default 'visual' — and is presentation-only: it changes
// which DOM section a row renders in, never __LF_SPECS__'s declaration
// order, which every gate that isn't the panel itself still reads flat.
const SHARED_CONTROLS = [
  { name: 'scale', label: 'Scale', type: 'range', min: 0, max: 2, step: 0.01, default: 1 },
  { name: 'offsetX', label: 'Position X', type: 'range', min: -50, max: 50, step: 0.01, default: 0, framing: true },
  { name: 'offsetY', label: 'Position Y', type: 'range', min: -50, max: 50, step: 0.01, default: 0, framing: true },
  { name: 'speed', label: 'Speed', type: 'range', min: 0, max: 2, step: 0.01, default: 1 },
  { name: 'stroke', label: 'Stroke', type: 'range', min: 0, max: 2, step: 0.01, default: 1 },
  { name: 'opacity', label: 'Opacity', type: 'range', min: 0, max: 1, step: 0.01, default: 1, category: 'color' },
  // House look default is 0 (docs/house-look.md #1 — monochrome first); a
  // piece pins its own saturation in its `defaults` block regardless.
  { name: 'saturation', label: 'Saturation', type: 'range', min: 0, max: 1, step: 0.01, default: 0, category: 'color' },
  // Solid/gradient palette. `colorA`/`colorB` are the authored controls a
  // user actually sees and drags; `hue`/`hueB` are hidden (no panel row) —
  // the exact numeric degrees every piece's render math still reads. Picking
  // a colour writes the hidden field via `linkedHue` (see setValue below);
  // the reverse never happens, so a piece's own seeded default hue is never
  // round-tripped through 8-bit hex and stays exactly what the piece declares.
  { name: 'colorMode', label: 'Color Mode', type: 'select', options: ['solid', 'gradient'], default: 'gradient', category: 'color' },
  { name: 'colorA', label: 'Color A', type: 'color', default: '#00aaff', linkedHue: 'hue', category: 'color' },
  { name: 'colorB', label: 'Color B', type: 'color', default: '#aa00ff', linkedHue: 'hueB', category: 'color' },
  { name: 'hue', label: 'Hue', type: 'hidden', default: 200 },
  { name: 'hueB', label: 'Hue B', type: 'hidden', default: 280 },
  { name: 'invert', label: 'Invert', type: 'checkbox', default: false, category: 'color' },
  { name: 'glow', label: 'Glow', type: 'range', min: 0, max: 2, step: 0.01, default: 0 },
  { name: 'angle', label: 'Angle', type: 'range', min: 0, max: 360, step: 1, default: 0 },
  { name: 'motion', label: 'Motion', type: 'range', min: 0, max: 2, step: 0.01, default: 1 },
  { name: 'phase', label: 'Phase', type: 'range', min: 0, max: 2, step: 0.01, default: 0 },
  { name: 'density', label: 'Density', type: 'range', min: 0.1, max: 2, step: 0.01, default: 1 },
];

// The shared preset vocabulary. Every piece declares all five; the names mean
// the same intent everywhere, the values differ per piece. Exported so a
// future verifier (e.g. tools/build.mjs) can check a piece's presets against
// this set instead of hardcoding it a second time.
export const PRESET_NAMES = ['whisper', 'ink', 'neon', 'drift', 'dense'];

// Stage C: sectioned, styled panel. Structure is from mock 1 (Interactions /
// divider / Color+Visual / divider / Reset); appearance is from mock 2 (dark
// rounded card, mono accent headers, gradient-fill sliders). The
// PREVIEW_PLANE + VISUAL telemetry boxes in mock 2 are deferred — no data
// feed for them yet — everything else about its styling is applied.
const PANEL_CSS = `
/* Fix round 1: the panel is a flex column so the scrollable middle
   (.lf-body) can't push the footer (.lf-reset) off screen, and section
   headers are now toggle buttons so the panel fits at rest. */
.lf-panel { position: fixed; bottom: 12px; right: 12px; width: 300px;
  background: #0b0b0f; color: #e8e8e8; font: 12px/1.4 -apple-system,BlinkMacSystemFont,sans-serif;
  border: 1px solid rgba(255,255,255,0.06); border-radius: 16px;
  z-index: 9999; max-height: 80vh; overflow: hidden; box-sizing: border-box;
  display: flex; flex-direction: column; }
.lf-panel .lf-heading { border: 0; background: none; margin: 0; padding: 14px 18px 12px; font: 700 11px/1 ui-monospace,Menlo,monospace;
  text-transform: uppercase; letter-spacing: .12em; color: #5fa07c; flex: none;
  display: flex; align-items: center; justify-content: space-between; cursor: grab;
  user-select: none; touch-action: none; }
.lf-panel .lf-heading:active { cursor: grabbing; }
.lf-panel .lf-heading .lf-status { display: flex; align-items: center; gap: 5px; font: 500 10px/1 ui-monospace,Menlo,monospace;
  letter-spacing: .05em; color: #8a8a9a; text-transform: none; }
.lf-panel .lf-heading .lf-dot { width: 6px; height: 6px; border-radius: 50%; background: #22c55e;
  box-shadow: 0 0 6px rgba(34,197,94,0.8); flex: none; }
/* .lf-body is the ONLY scrolling region — header, footer and the mobile
   handle sit outside it so they never scroll out of view. min-height: 0 is
   load-bearing: without it a flex child won't shrink below its content size
   and this scroller simply never activates. */
.lf-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 0 18px 14px; }
.lf-section-head { all: revert; appearance: none; background: none; border: none; padding: 0;
  margin: 0 0 10px; width: 100%; box-sizing: border-box; text-align: left; cursor: pointer;
  font: 700 10px/1 ui-monospace,Menlo,monospace; text-transform: uppercase; letter-spacing: .12em;
  color: #5fa07c; display: flex; align-items: center; justify-content: space-between; }
.lf-section-head:focus-visible { outline: 2px solid #6fb4c9; outline-offset: 2px; }
.lf-chevron { display: inline-block; font: 10px/1 ui-monospace,Menlo,monospace;
  transition: transform .15s ease; }
.lf-chevron::before { content: '\\25be'; }
.lf-section.lf-section-collapsed .lf-chevron { transform: rotate(-90deg); }
.lf-section.lf-section-collapsed .lf-section-body { display: none; }
.lf-section + .lf-section { margin-top: 14px; }
.lf-divider { border: none; border-top: 1px solid rgba(255,255,255,0.08); margin: 16px 0; }
.lf-row { display: flex; flex-direction: column; gap: 5px; margin-bottom: 12px; }
.lf-row:last-child { margin-bottom: 0; }
.lf-row-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.lf-row label { font: 10px/1 ui-monospace,Menlo,monospace; letter-spacing: .08em; text-transform: uppercase; color: #8a8a9a; }
.lf-readout { font: 600 11px/1 ui-monospace,Menlo,monospace; color: #79af91; }
.lf-row-checkbox { flex-direction: row; align-items: center; justify-content: space-between; }
.lf-row-checkbox label { order: -1; }

.lf-row select { width: 100%; box-sizing: border-box; appearance: none; -webkit-appearance: none;
  background: #141419 url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="10" height="6"><path d="M0 0l5 6 5-6z" fill="%238a8a9a"/></svg>') no-repeat right 10px center;
  color: #e8e8e8; border: 1px solid rgba(255,255,255,0.08); border-radius: 8px;
  padding: 7px 28px 7px 10px; font: 12px -apple-system,sans-serif; }

/* Ruler-style slider (own design, ROADMAP 3.3): a thin band of tick marks
   — a repeating-gradient track, minor ticks every 6.25% and a brighter
   major tick every 25% — with the FILLED portion washed in the accent via
   a second gradient layer sized by --lf-pct (same custom property
   setRangeFill already writes on every value change, human-dragged or
   gate-driven). The thumb is a hairline: a slim bar, not a dot, so it
   reads as a position marker on the ruler rather than a ball riding a
   pill. Hit area stays a generous 20px tall — only the drawn band is
   thin — so touch/pointer accuracy doesn't suffer for the thinner look. */
.lf-row input[type=range] { -webkit-appearance: none; appearance: none; width: 100%; height: 20px;
  background: transparent; cursor: pointer; }
.lf-row input[type=range]::-webkit-slider-runnable-track {
  height: 3px; margin-top: 8px; border-radius: 0;
  background-color: #24242b;
  background-image:
    linear-gradient(90deg, #7fa88c 0 var(--lf-pct, 0%), transparent 0),
    repeating-linear-gradient(90deg, rgba(255,255,255,.4) 0 1px, transparent 1px 8.3333%),
    repeating-linear-gradient(90deg, rgba(255,255,255,.75) 0 1px, transparent 1px 25%);
  background-size: 100% 100%, 100% 100%, 100% 100%;
  background-repeat: no-repeat;
}
.lf-row input[type=range]::-moz-range-track { height: 3px; margin-top: 8px; border-radius: 0;
  background-color: #24242b;
  background-image:
    linear-gradient(90deg, #7fa88c 0 var(--lf-pct, 0%), transparent 0),
    repeating-linear-gradient(90deg, rgba(255,255,255,.4) 0 1px, transparent 1px 8.3333%),
    repeating-linear-gradient(90deg, rgba(255,255,255,.75) 0 1px, transparent 1px 25%);
}
.lf-row input[type=range]::-webkit-slider-thumb { -webkit-appearance: none;
  width: 2px; height: 18px; margin-top: -8.5px; border-radius: 0;
  background: #fff; box-shadow: 0 0 0 1px rgba(10,10,13,.9), 0 0 6px rgba(255,255,255,.7);
  cursor: pointer; }
.lf-row input[type=range]::-moz-range-thumb { width: 2px; height: 18px; border: none; border-radius: 0;
  background: #fff; box-shadow: 0 0 0 1px rgba(10,10,13,.9), 0 0 6px rgba(255,255,255,.7); cursor: pointer; }
.lf-row input[type=range]:focus-visible { outline: none; }
.lf-row input[type=range]:focus-visible::-webkit-slider-thumb { box-shadow: 0 0 0 1px rgba(10,10,13,.9), 0 0 0 4px rgba(111,180,201,.55); }
.lf-row input[type=range]:focus-visible::-moz-range-thumb { box-shadow: 0 0 0 1px rgba(10,10,13,.9), 0 0 0 4px rgba(111,180,201,.55); }

.lf-color-row { display: flex; align-items: center; gap: 8px; }
.lf-color-row input[type=color] { width: 30px; height: 26px; padding: 0; border: 1px solid rgba(255,255,255,0.12);
  border-radius: 6px; background: none; cursor: pointer; flex: none; }
.lf-hex { font: 12px ui-monospace,Menlo,monospace; color: #c9c9d4; text-transform: uppercase; }

.lf-segmented { display: flex; gap: 6px; margin-bottom: 8px; }
.lf-seg-btn { flex: 1; background: #141419; color: #8a8a9a; border: 1px solid rgba(255,255,255,0.08);
  border-radius: 8px; padding: 7px 8px; font: 11px -apple-system,sans-serif; cursor: pointer;
  display: flex; align-items: center; gap: 6px; justify-content: center; }
.lf-seg-btn::before { content: ''; width: 9px; height: 9px; border-radius: 50%; border: 1px solid #55556a; flex: none; }
.lf-seg-btn.lf-seg-btn-active { color: #e8e8e8; border-color: #437057; }
.lf-seg-btn.lf-seg-btn-active::before { border-color: #437057; background: #437057; }
.lf-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }

/* Sticky footer (fix round 1, finding 1): a flex sibling of .lf-body, not a
   child of it, so it never scrolls with the sections above it. Its own
   background covers content scrolling underneath; its top border is the
   hairline that reads it as a footer rather than a floating button. */
.lf-reset { flex: none; width: 100%; box-sizing: border-box; margin: 0; background: #0b0b0f;
  color: #e8e8e8; border: none; border-top: 1px solid rgba(255,255,255,0.08);
  border-radius: 0 0 16px 16px; padding: 12px 18px; cursor: pointer;
  font: 11px -apple-system,sans-serif; }
.lf-reset:hover { background: #141419; }
.lf-presets { display: flex; flex-wrap: wrap; gap: 4px; margin: 0 0 14px; }
.lf-chip { flex: 1 1 auto; background: #141419; color: #c9c9d4; border: 1px solid rgba(255,255,255,0.08);
  border-radius: 6px; padding: 5px 6px; font: 500 10px/1 ui-monospace,Menlo,monospace;
  letter-spacing: .05em; text-transform: uppercase; cursor: pointer; }
.lf-chip:hover { color: #fff; border-color: #55556a; }
.lf-chip[aria-pressed="true"] { background: #437057; color: #e8e8e8; border-color: #437057; }
.lf-chip:focus-visible { outline: 2px solid #6fb4c9; outline-offset: 1px; }

/* Below ~640px: full-width sheet docked to the bottom edge, collapsed to a
   handle by default so the artwork stays unobstructed. This is scoped
   entirely to the media query and a separate in-memory flag — never the
   persisted desktop 'collapsed' state — so it can't leak into desktop. */
.lf-handle { display: none; }
@media (max-width: 640px) {
  .lf-panel { left: 0; right: 0; bottom: 0; width: 100%; max-height: 70vh;
    border-radius: 16px 16px 0 0; border-bottom: none; }
  .lf-handle { display: flex; flex: none; justify-content: center; padding: 8px 0; cursor: pointer; }
  .lf-handle::before { content: ''; width: 36px; height: 4px; border-radius: 999px; background: #3a3a46; }
  .lf-reset { border-radius: 0; }
  .lf-panel.mobile-collapsed .lf-body,
  .lf-panel.mobile-collapsed .lf-reset { display: none; }
}
/* Framing stays on the canvas, clear of the panel and export menu. */
#canvas[tabindex] { touch-action: none; cursor: grab; user-select: none; }
#canvas[tabindex]:active { cursor: grabbing; }
#canvas:focus-visible { outline: 1px solid #a7dfbe80; outline-offset: -2px; }
.lf-framing {
  position: fixed; left: 20px; bottom: 18px; z-index: 9998;
  display: flex; align-items: center; gap: 3px; padding: 3px;
  background: #101014eb; border: 1px solid #303039; border-radius: 10px;
  color: #c8c8d1; font: 500 12px/1.2 system-ui, sans-serif;
  pointer-events: none; user-select: none;
}
.lf-framing button {
  display: flex; align-items: center; gap: 7px; padding: 0 10px;
  border: none; border-radius: 7px; background: transparent;
  font: inherit; color: inherit; min-height: 34px; white-space: nowrap;
}
.lf-framing button { cursor: pointer; pointer-events: auto; }
.lf-framing button:focus-visible { outline: 2px solid #a7dfbe; outline-offset: -2px; }
.lf-framing button:enabled:hover { background: #22232a; color: #fff; }
.lf-framing button[aria-pressed=true] { color: #b7f0cf; background: #20362d; }
.lf-framing svg { width: 16px; height: 16px; fill: none; stroke: currentColor;
  stroke-width: 1.65; stroke-linecap: round; stroke-linejoin: round; }
.lf-framing :is(.lf-front, .lf-center) { color: #b7f0cf; }
.lf-framing button:disabled { display: none; }
.lf-framing .lf-coordinates { font: 11px/1.2 ui-monospace, monospace; color: #a7dfbe;
  white-space: pre; padding-inline: 8px; }
.lf-framing [hidden] { display: none; }
.lf-guides { position: fixed; z-index: 9997; pointer-events: none; width: 0; height: 0; }
.lf-guides::before, .lf-guides::after {
  position: absolute; content: ''; opacity: .55; background-color: #a7dfbe;
}
.lf-guides::before { left: -100vw; width: 200vw; height: 1px; }
.lf-guides::after { top: -100vh; width: 1px; height: 200vh; }
@media (max-width: 640px) {
  .lf-framing { bottom: auto; top: calc(max(12px, env(safe-area-inset-top)) + 52px); left: 12px; }
  .lf-framing button { min-height: 40px; gap: 4px; padding-inline: 7px; }
}
/* Leave room for both resets beside the desktop panel at its
   narrowest breakpoint, and on the smallest phones. */
@media (max-width: 350px), (min-width: 641px) and (max-width: 720px) {
  .lf-framing :is(.lf-front, .lf-center) svg { display: none; }
}
@media (max-width: 900px) {
  .lf-framing .lf-coordinates { display: none; }
}
/* Keep the artwork full-bleed. A compact menu replaces the export strip
   on narrow displays, keeping every original export action reachable. */
[data-lf-panel][hidden] { display: none !important; }
.lf-toolbar, .lf-reveal {
  position: fixed; z-index: 10001; top: max(16px, env(safe-area-inset-top)); color: #ececf0;
  font: 500 14px/1.35 -apple-system, system-ui, sans-serif;
}
.lf-toolbar { left: 20px; right: 20px; display: flex; align-items: center; gap: 7px; pointer-events: none; }
.lf-toolbar > * { pointer-events: auto; }
.lf-toolbar svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.7;
  stroke-linecap: round; stroke-linejoin: round; }
.lf-toolbar .lf-playback svg { fill: currentColor; stroke: none; width: 15px; }
.lf-toolbar a, .lf-toolbar button, .lf-reveal {
  display: flex; align-items: center; justify-content: center; gap: 8px;
  min-width: 38px; min-height: 38px; padding: 0 11px; border-radius: 7px; box-sizing: border-box;
  border: 1px solid #303038; background: #111116ed; font: 500 12px/1.2 -apple-system, system-ui, sans-serif;
  color: #e4e4ea; cursor: pointer; text-decoration: none; white-space: nowrap;
}
.lf-toolbar .lf-focus, .lf-toolbar .lf-playback { padding-inline: 0; }
.lf-work { font-weight: inherit; min-width: 0; margin: 0 auto 0 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  font-size: 15px; letter-spacing: -0.02em; text-shadow: 0 1px 4px #0a0a0d, 0 0 12px #0a0a0d; }
.lf-toolbar .lf-export-row { display: flex; gap: 5px; position: static; }
.lf-toolbar .lf-export-toggle { display: none; }
.lf-toolbar #btn-baked, .lf-toolbar .lf-export-toggle { background: #a7dfbe; color: #0b1c12; font-weight: 650; border-color: #a7dfbe; }
.lf-toolbar :is(a,button):hover, .lf-reveal:hover { border-color: #7fa88c; color: #a7dfbe; }
.lf-toolbar #btn-baked:hover, .lf-toolbar .lf-export-toggle:hover { color: #0b1c12; background: #c2f3d5; }
.lf-toolbar :focus-visible, .lf-reveal:focus-visible, .lf-panel .lf-heading:focus-visible { outline: 2px solid #a7dfbe; outline-offset: -3px; }
.lf-reveal { right: 17px; opacity: 0.65; }
.lf-copied { position: absolute; right: 0; top: calc(100% + 8px); z-index: 1;
  color: #dcffeb; background: #163522; padding: 9px 14px; border: 1px solid #477354;
  border-radius: 7px; font-size: 13px; pointer-events: none; }
.lf-copied:empty { display: none; }
.lf-reveal:hover, .lf-reveal:focus-visible { opacity: 1; }
.lf-panel {
  bottom: 18px; right: 20px; width: 316px; border-color: #303039;
  border-radius: 12px; max-height: calc(100dvh - 92px); background: #101014f7;
  box-shadow: 0 12px 34px #0002;
}
.lf-panel .lf-heading { padding: 17px 17px; color: #eaeaf0; font-size: 12px; letter-spacing: .07em; }
.lf-panel .lf-heading .lf-status { color: #bcbcc5; margin-left: auto; gap: 7px; }
.lf-panel .lf-heading .lf-dot { background: #a7dfbe; box-shadow: 0 0 6px #94cca666; }
.lf-panel .lf-heading .lf-paused .lf-dot { background: #8d8d9b; box-shadow: none; }
.lf-panel .lf-heading::after { content: ''; width: 6px; height: 6px; border: solid #b0b1ba; border-width: 0 1.5px 1.5px 0;
  transform: rotate(45deg); margin: -2px 2px 0 14px; }
.lf-panel .lf-heading[aria-expanded=false]::after { transform: rotate(225deg); margin-top: 3px; }
.lf-body { padding: 0 16px 9px; scrollbar-width: thin; scrollbar-color: #474751 transparent; overscroll-behavior: contain; }
.lf-presets { margin-bottom: 10px; gap: 3px; }
.lf-chip { text-transform: capitalize; letter-spacing: 0; padding: 8px 5px; min-height: 32px;
  font: 500 12px/1.1 system-ui, sans-serif; background: #1a1a21; }
.lf-chip[aria-pressed=true] { background: #20382c; color: #caf9da; border-color: #6ca380; }
.lf-section-head { margin: 0; color: #9fd0b2; min-height: 36px; font-size: 11px; letter-spacing: .08em; }
.lf-section + .lf-section { margin-top: 0; border-top: 1px solid #272730; }
.lf-section-body { padding: 5px 0 12px; }
.lf-panel .lf-row label { font-size: 12px; color: #dddde4; }
.lf-panel .lf-readout { color: #c0c1cc; }
.lf-divider { border-top-color: #272730; margin: 0; }
.lf-section:not(:has(.lf-row)), .lf-section:not(:has(.lf-row)) + .lf-divider { display: none; }
.lf-reset { font-size: 12px; border-radius: 0; padding: 13px 18px; color: #bcbcc5; background: #101014; }
.lf-reset:hover { color: #eee; }
.lf-color-row input[type=color] { width: 45px; height: 32px; }
.lf-panel .lf-seg-btn { color: #b0b1bb; min-height: 34px; font-size: 12px; }
.lf-panel .lf-seg-btn-active { color: #c2f3d5; border-color: #60826e; }
.lf-panel .lf-notice { font: 12px/1.35 system-ui, sans-serif; color: #b0b1bb; margin: 0 0 12px; }
@media (max-width: 980px) {
  .lf-toolbar .lf-export-toggle { display: flex; }
  .lf-toolbar .lf-export-row { display: none; position: absolute; top: calc(100% + 8px); right: 0;
    max-height: calc(100dvh - 84px); overflow: auto; padding: 6px; gap: 3px; width: min(290px, calc(100vw - 24px));
    box-sizing: border-box; background: #101014; border: 1px solid #36363f; border-radius: 11px; box-shadow: 0 8px 30px #0006; }
  .lf-toolbar .lf-export-row.lf-open { display: grid; }
  .lf-toolbar .lf-export-row button { padding: 10px; white-space: normal; align-items: start;
    text-align: left; font-size: 14px; flex-direction: column; gap: 4px; min-height: 50px; }
  .lf-export-row button::after { content: attr(title); font: 11px/1.3 system-ui, sans-serif; opacity: .8; }
}
@media (min-width: 641px) {
  .lf-panel.collapsed .lf-body, .lf-panel.collapsed .lf-reset { display: none; }
}
@media (max-width: 640px) {
  .lf-toolbar { left: 12px; right: 12px; top: max(12px, env(safe-area-inset-top)); gap: 5px; }
  .lf-toolbar .lf-back span { display: none; }
  .lf-toolbar :is(a, button) { min-height: 42px; min-width: 40px; padding-inline: 9px; }
  .lf-work { font-size: 14px; margin-left: 4px; }
  .lf-toolbar .lf-export-toggle { gap: 5px; font-size: 13px; }
  .lf-toolbar .lf-export-toggle svg { width: 15px; }
  .lf-panel { width: auto; left: 0; right: 0; bottom: 0; max-height: min(62dvh, calc(100dvh - 80px));
    border-radius: 16px 16px 0 0; padding-bottom: env(safe-area-inset-bottom); }
  .lf-panel .lf-heading { cursor: pointer; padding: 6px 18px 16px; }
  .lf-handle { display: flex; padding: 9px 0; }
  .lf-section-head, .lf-reset, .lf-chip { min-height: 42px; }
  .lf-panel input[type=range] { min-height: 30px; }
  .lf-section-body { padding-bottom: 16px; }
  .lf-chip { font-size: 13px; }
}
@media (max-width: 360px) {
  .lf-work { white-space: normal; font-size: 12px; line-height: 1.25; }
  .lf-toolbar .lf-export-toggle svg { display: none; }
  .lf-chip { padding-inline: 4px; font-size: 11px; }
}
`;

function kindOf(spec) {
  if (spec.type === 'checkbox') return 'boolean';
  if (spec.type === 'color') return 'color';
  if (spec.type === 'select') return 'enum';
  if (spec.type === 'hidden') return 'hidden';
  return 'number';
}

function injectCss() {
  if (document.getElementById('lf-panel-css')) return;
  const style = document.createElement('style');
  style.id = 'lf-panel-css';
  style.textContent = PANEL_CSS;
  document.head.appendChild(style);
}

export function createControlPanel({ pieceId, onChange, extraControls = [], turnable = false, defaults: defaultOverrides = {}, presets = {} }) {
  injectCss();

  // Gallery preview iframes load pieces with ?preview=1: same-origin means
  // they'd otherwise read (and, on interaction, overwrite) the viewer's own
  // localStorage:<pieceId> — showing a hovered card's saved tuning instead
  // of its defaults. Under this flag we neither read nor write it. A piece
  // opened directly, with no query string, is completely unaffected.
  const isPreview = new URLSearchParams(location.search).get('preview') === '1';

  const storageKey = `linefield:${pieceId}`;
  // A fixed-pole globe needs longitude alone. On a flat print whose
  // Angle already steers its marks, give the frame a separate spin.
  const viewControls = [];
  if (turnable) {
    viewControls.push({ name: turnable === 'roll' ? 'rotZ' : 'rotY', label: 'Spin', type: 'range',
      min: -180, max: 180, step: 1, default: 0, framing: 'rotation' });
    if (turnable === true) {
      viewControls.push({ name: 'rotX', label: 'Tilt', type: 'range', min: -90, max: 90, step: 1, default: 0, framing: 'rotation' });
    }
  }
  const allSpecs = [...viewControls, ...SHARED_CONTROLS, ...extraControls];
  const specByName = {};
  // kind is the discriminant every gate must branch on, never `type`: a gate
  // that switches on the type-name string would silently fall a new type
  // into whichever branch it doesn't match. 'hidden' (hue/hueB) has no panel
  // row at all and is excluded from control gates entirely — it is not a
  // user-facing control, just the exact numeric value colorA/colorB drive.
  for (const spec of allSpecs) {
    spec.kind = kindOf(spec);
    specByName[spec.name] = spec;
  }
  const defaults = {};
  for (const spec of allSpecs) {
    defaults[spec.name] = spec.name in defaultOverrides ? defaultOverrides[spec.name] : spec.default;
  }

  let saved = {};
  if (!isPreview) {
    try {
      saved = JSON.parse(localStorage.getItem(storageKey) || '{}') || {};
    } catch {
      saved = {};
    }
  }

  const values = { ...defaults, ...saved.values };
  // Saved values bypass setValue(), so validate enum membership on load.
  // An option removed or renamed since the save falls back to the control's
  // resolved default, keeping the rendered select and values in sync.
  for (const spec of allSpecs) {
    if (spec.framing) {
      const raw = values[spec.name];
      values[spec.name] = Number.isFinite(raw) ? clampValue(spec, raw) : 0;
    }
    if (spec.kind === 'enum' && !spec.options.includes(values[spec.name])) {
      values[spec.name] = defaults[spec.name];
    }
  }
  let collapsed = saved.collapsed || false;
  let panelPosition = saved.position && Number.isFinite(saved.position.left) && Number.isFinite(saved.position.top)
    ? saved.position
    : null;
  // Mobile-sheet collapse is a separate, unpersisted flag: it starts
  // collapsed every load (handle-only, per the brief) and is scoped to the
  // <=640px media query in CSS, so toggling it can never affect (or be
  // affected by) the desktop `collapsed` state above.
  let mobileCollapsed = true;
  // Fix round 1, finding 2: sections collapse independently, persisted
  // alongside `collapsed`/`values`. Interactions starts open (the thing the
  // separation was for); Color and Visual start closed, so the panel fits
  // on screen at rest. `saved.sections ?? {}` is deliberately defensive — a
  // blob written before this change has no `sections` key at all, and
  // reading it without the fallback would throw on spread below.
  const DEFAULT_SECTION_OPEN = { interaction: true, color: false, visual: false };
  const sectionOpen = { ...DEFAULT_SECTION_OPEN, ...(saved.sections ?? {}) };

  const panel = document.createElement('aside');
  panel.setAttribute('aria-label', 'Drawing controls');
  panel.className = 'lf-panel mobile-collapsed' + (collapsed ? ' collapsed' : '');
  panel.setAttribute('data-lf-panel', '');

  const small = matchMedia('(max-width: 640px)');
  const handle = document.createElement('div');
  handle.className = 'lf-handle';
  handle.setAttribute('aria-hidden', 'true');
  handle.addEventListener('click', togglePanel);
  panel.appendChild(handle);

  const heading = document.createElement('button');
  heading.type = 'button';
  heading.className = 'lf-heading';
  function syncHeading() {
    const folded = small.matches ? mobileCollapsed : collapsed;
    heading.title = (small.matches ? '' : 'Drag to move · ') + (folded ? 'Expand controls' : 'Collapse controls');
    heading.setAttribute('aria-expanded', String(!folded));
  }
  function togglePanel() {
    if (small.matches) {
      mobileCollapsed = !mobileCollapsed;
      panel.classList.toggle('mobile-collapsed', mobileCollapsed);
    } else {
      collapsed = !collapsed;
      panel.classList.toggle('collapsed', collapsed);
      applyPanelPosition();
      persist();
    }
    syncHeading();
  }
  syncHeading();
  small.addEventListener('change', syncHeading);
  const headingLabel = document.createElement('span');
  headingLabel.textContent = 'Controls';
  const status = document.createElement('span');
  status.className = 'lf-status';
  status.innerHTML = '<span class="lf-dot"></span>live';
  heading.append(headingLabel, status);
  let dragState = null;
  let suppressHeadingClick = false;
  heading.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || window.innerWidth <= 640) return;
    const rect = panel.getBoundingClientRect();
    dragState = { id: event.pointerId, startX: event.clientX, startY: event.clientY, left: rect.left, top: rect.top, moved: false };
    heading.setPointerCapture(event.pointerId);
  });
  heading.addEventListener('pointermove', (event) => {
    if (!dragState || event.pointerId !== dragState.id) return;
    const dx = event.clientX - dragState.startX;
    const dy = event.clientY - dragState.startY;
    if (!dragState.moved && Math.hypot(dx, dy) < 4) return;
    dragState.moved = true;
    placePanel(dragState.left + dx, dragState.top + dy);
  });
  function finishPanelDrag(event) {
    if (!dragState || event.pointerId !== dragState.id) return;
    if (heading.hasPointerCapture(event.pointerId)) heading.releasePointerCapture(event.pointerId);
    if (dragState.moved) {
      panelPosition = { left: parseFloat(panel.style.left), top: parseFloat(panel.style.top) };
      suppressHeadingClick = true;
      persist();
    }
    dragState = null;
  }
  heading.addEventListener('pointerup', finishPanelDrag);
  heading.addEventListener('pointercancel', finishPanelDrag);
  heading.addEventListener('click', () => {
    if (suppressHeadingClick) {
      suppressHeadingClick = false;
      return;
    }
    togglePanel();
  });
  panel.appendChild(heading);

  const body = document.createElement('div');
  body.className = 'lf-body';
  panel.appendChild(body);

  // The panel configures artwork visuals: camera angles in Interactions,
  // palette in Color, and the remaining rendering parameters in Visual.
  // Each section is a toggle-button header plus a body a category routes
  // rows into — `sectionOf` below is the single place that mapping lives.
  // Collapsing hides `.lf-section-body` via CSS only: rows stay in the DOM
  // (never removed), so a gate that drives a control by name or by
  // `row.querySelector` still finds it whether its section is open or not.
  function makeSection(key, title) {
    const section = document.createElement('div');
    section.className = 'lf-section';

    const headBtn = document.createElement('button');
    headBtn.type = 'button';
    headBtn.className = 'lf-section-head';
    const headLabel = document.createElement('span');
    headLabel.textContent = title;
    const chevron = document.createElement('span');
    chevron.className = 'lf-chevron';
    headBtn.append(headLabel, chevron);

    const sectionBody = document.createElement('div');
    sectionBody.className = 'lf-section-body';
    section.append(headBtn, sectionBody);

    function applyOpenState() {
      const open = sectionOpen[key];
      headBtn.setAttribute('aria-expanded', String(open));
      section.classList.toggle('lf-section-collapsed', !open);
    }
    applyOpenState();
    headBtn.addEventListener('click', () => {
      sectionOpen[key] = !sectionOpen[key];
      applyOpenState();
      applyPanelPosition();
      persist();
    });

    return { el: section, body: sectionBody };
  }
  const hasInteraction = extraControls.some(spec => spec.category === 'interaction');
  const secInteraction = makeSection('interaction', hasInteraction ? 'Interactions' : 'Composition');
  const secColor = makeSection('color', 'Color');
  const secVisual = makeSection('visual', 'Visual');
  body.appendChild(secInteraction.el);
  body.appendChild(document.createElement('hr')).className = 'lf-divider';
  body.appendChild(secColor.el);
  body.appendChild(secVisual.el);

  // Camera interactions get their own section. On other pieces surface
  // the piece-specific controls above the shared palette and sliders.
  function sectionOf(spec) {
    if (spec.category === 'interaction') return secInteraction.body;
    if (spec.category === 'color') return secColor.body;
    if (!hasInteraction && extraControls.includes(spec)) return secInteraction.body;
    return secVisual.body;
  }

  // Per-control render hook. Covers <input type=range|checkbox|color> and
  // <select> uniformly; a future widget that isn't a bare input/select would
  // register its own render(v) instead, so setValue below stays agnostic to
  // what is actually on screen.
  const controllers = {};
  let framing;

  // Clamp to the spec's declared range where numeric, then snap to its step
  // the same way <input type=range> snaps on a programmatic .value set. That
  // browser-side snap is exactly what the old DOM round-trip captured (set
  // .value, then read it back post-sanitization); setValue writes values[]
  // directly and never reads the DOM back, so without this step a control's
  // displayed slider position and its rendered value can disagree — the
  // Pitch/Yaw divergence this stage exists to remove, reintroduced. Not
  // applied to booleans (kind === 'boolean') or to a name with no known spec.
  function clampValue(spec, v) {
    // Enum membership is not optional: a value outside spec.options must be
    // rejected rather than written, or __LF_VALUES__ and the rendered <select>
    // diverge (the <select> silently ignores an out-of-range .value while
    // the state object keeps whatever was passed in). Falls back to the
    // control's current value, the same "previous value stands" rule a
    // number's clamp already applies at its min/max.
    if (spec?.kind === 'enum') {
      return spec.options.includes(v) ? v : values[spec.name];
    }
    if (!spec || spec.kind !== 'number' || typeof spec.min !== 'number' || typeof spec.max !== 'number') {
      return v;
    }
    const clamped = Math.min(spec.max, Math.max(spec.min, v));
    const step = Number(spec.step);
    if (!(step > 0)) return clamped;
    const snapped = spec.min + Math.round((clamped - spec.min) / step) * step;
    const decimals = (String(step).split('.')[1] || '').length;
    return decimals ? Number(snapped.toFixed(decimals)) : snapped;
  }

  // THE write path. Every value change — a drag, a preset, Reset, or a gate
  // script driving the panel with no DOM at all — goes through this and only
  // this, so a value set by an audit renders identically to the same value
  // set by a human: clamp -> write -> render -> clear active chip -> fire
  // onChange exactly once -> persist if asked.
  function setValue(name, value, { persist: shouldPersist = true } = {}) {
    const spec = specByName[name];
    const v = clampValue(spec, value);
    values[name] = v;
    // A colour pick sets the numeric hue used by the renderer. Picking
    // grey, white or black preserves the previous hue.
    if (spec?.linkedHue) {
      const decoded = hexToHue(v);
      if (decoded !== null) values[spec.linkedHue] = decoded;
    }
    controllers[name]?.render(v);
    if (name === 'colorMode') controllers.colorB?.setRowVisible?.(v === 'gradient');
    if (spec?.framing || ['angle', 'rotX', 'rotY'].includes(name)) framing?.update();
    if (!spec?.framing) setActiveChip(null);
    onChange(name, v, values);
    window.dispatchEvent(new Event('linefield:change'));
    if (shouldPersist) persist();
  }

  // Same decimals rule clampValue's step-snap uses, so a slider's readout
  // never shows more precision than the control itself actually holds.
  function formatNumber(spec, v) {
    const decimals = (String(spec.step).split('.')[1] || '').length;
    if (spec.framing === 'rotation') return v + '°';
    if (spec.framing) return Number(v).toFixed(2) + '%';
    return decimals ? Number(v).toFixed(decimals) : String(v);
  }

  // Mock 2's slider fill is a gradient over the FILLED portion only, unfilled
  // remainder flat grey — not achievable in pure CSS for a native <input
  // type=range> (no fill-percentage selector exists), so render() also
  // writes this custom property every time a value changes, human-dragged or
  // gate-driven, and the two-stop `background-size` trick in PANEL_CSS reads it.
  function setRangeFill(input, spec, v) {
    const pct = spec.max > spec.min ? ((v - spec.min) / (spec.max - spec.min)) * 100 : 0;
    input.style.setProperty('--lf-pct', `${pct}%`);
  }

  // Mock 2's "(•) Solid ( ) Gradient" radio pair, without a second real
  // <input> in colorMode's row: the row's one real control stays the
  // <select> buildRow already built (kept in the DOM, driven exactly the way
  // test-interactions.mjs dispatches a real DOM `input` event), visually
  // hidden, with a composite pair of buttons layered in front of it that
  // call setValue the same way any other control does. This is the
  // registration hook, not a second write path: the buttons never touch
  // `values` themselves.
  function enhanceColorModeToggle(row, select, spec) {
    select.classList.add('lf-visually-hidden');
    select.tabIndex = -1;
    select.setAttribute('aria-hidden', 'true');
    const seg = document.createElement('div');
    seg.className = 'lf-segmented';
    const buttons = {};
    for (const opt of spec.options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lf-seg-btn';
      btn.textContent = opt.charAt(0).toUpperCase() + opt.slice(1);
      btn.addEventListener('click', () => setValue(spec.name, opt));
      buttons[opt] = btn;
      seg.appendChild(btn);
    }
    row.insertBefore(seg, select);
    const baseRender = controllers[spec.name].render;
    controllers[spec.name].render = (v) => {
      baseRender(v);
      for (const [opt, btn] of Object.entries(buttons)) {
        btn.classList.toggle('lf-seg-btn-active', opt === v);
        btn.setAttribute('aria-pressed', String(opt === v));
      }
    };
    controllers[spec.name].render(values[spec.name]);
  }

  function buildRow(spec) {
    // 'hidden' (hue/hueB) is not a control — no row, no input, no DOM at all.
    // It stays in allSpecs/defaults/values so the rest of the machinery
    // (defaults composition, presets, persistence) treats it like any other
    // value; it is simply never rendered or driven directly.
    if (spec.type === 'hidden') return;

    const row = document.createElement('div');
    row.className = 'lf-row';
    let input;
    let readoutEl = null;
    let hexEl = null;

    if (spec.type === 'checkbox') {
      // Compact single line — label and box side by side, matching mock 2's
      // "Invert [ ]" — rather than the label-above-control layout every
      // other control below uses.
      row.classList.add('lf-row-checkbox');
      const label = document.createElement('label');
      label.textContent = spec.label;
      input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = !!values[spec.name];
      row.append(label, input);
    } else {
      const head = document.createElement('div');
      head.className = 'lf-row-head';
      const label = document.createElement('label');
      label.textContent = spec.label;
      head.appendChild(label);

      if (spec.type === 'color') {
        input = document.createElement('input');
        input.type = 'color';
        input.value = values[spec.name];
        row.appendChild(head);
        const colorRow = document.createElement('div');
        colorRow.className = 'lf-color-row';
        hexEl = document.createElement('span');
        hexEl.className = 'lf-hex';
        hexEl.textContent = values[spec.name];
        colorRow.append(input, hexEl);
        row.appendChild(colorRow);
      } else if (spec.type === 'select') {
        input = document.createElement('select');
        for (const opt of spec.options) {
          const o = document.createElement('option');
          o.value = opt;
          o.textContent = opt;
          input.appendChild(o);
        }
        input.value = values[spec.name];
        row.append(head, input);
      } else {
        readoutEl = document.createElement('span');
        readoutEl.className = 'lf-readout';
        readoutEl.textContent = formatNumber(spec, values[spec.name]);
        head.appendChild(readoutEl);
        input = document.createElement('input');
        input.type = 'range';
        input.min = spec.min;
        input.max = spec.max;
        input.step = spec.step;
        input.value = values[spec.name];
        row.append(head, input);
        setRangeFill(input, spec, values[spec.name]);
      }
    }

    // Thin adapter: read the raw DOM value and hand it to setValue. It must
    // not touch values/onChange/persistence itself — setValue is the only
    // write path (see above).
    input.id = 'lf-' + spec.name;
    row.querySelector('label').htmlFor = input.id;
    input.addEventListener('input', () => {
      const v = spec.type === 'checkbox' ? input.checked
        : (spec.type === 'color' || spec.type === 'select') ? input.value
        : parseFloat(input.value);
      // Swatches change hue. Reveal a colour the user picked even on a
      // monochrome default. Presets and restored values keep their own saturation.
      if (spec.type === 'color' && !values.saturation && hexToHue(v) !== null) setValue('saturation', 0.78);
      setValue(spec.name, v);
    });

    controllers[spec.name] = {
      render(v) {
        if (spec.type === 'checkbox') { input.checked = v; return; }
        input.value = v;
        if (readoutEl) readoutEl.textContent = formatNumber(spec, v);
        if (hexEl) hexEl.textContent = v;
        if (spec.type !== 'color' && spec.type !== 'select') setRangeFill(input, spec, v);
      },
      setRowVisible(visible) {
        row.style.display = visible ? '' : 'none';
      },
    };

    if (spec.name === 'colorMode') enhanceColorModeToggle(row, input, spec);

    sectionOf(spec).appendChild(row);
  }

  // Presets are the same operation the reset button already performed: write
  // every control, update its input, fire onChange, persist. The only
  // difference is which map is written. Composing over `defaults` is what
  // makes a partial preset safe — a control the preset omits lands on the
  // piece's own default rather than keeping the previous preset's value.
  function applyValues(map) {
    const next = { ...defaults, ...map };
    framing?.setHome(next);
    // Preserve exact numeric defaults, but a preset that supplies only
    // a swatch must drive the renderer as well as the colour picker.
    for (const { name, linkedHue } of allSpecs) {
      if (linkedHue && Object.hasOwn(map, name) && !Object.hasOwn(map, linkedHue)) {
        next[linkedHue] = hexToHue(map[name]) ?? defaults[linkedHue];
      }
    }
    for (const spec of allSpecs) {
      // Trying a new look keeps the user's framing. Only Reset recentres.
      if (spec.framing && map !== defaults) continue;
      setValue(spec.name, next[spec.name], { persist: false });
    }
    for (const spec of allSpecs) {
      if (spec.kind === 'hidden') values[spec.name] = next[spec.name];
    }
    persist();
  }

  const presetNames = Object.keys(presets);
  let chipRow = null;
  const chips = {};

  function setActiveChip(name) {
    for (const [n, el] of Object.entries(chips)) {
      el.setAttribute('aria-pressed', String(n === name));
    }
  }

  if (presetNames.length) {
    chipRow = document.createElement('div');
    chipRow.className = 'lf-presets';
    for (const name of presetNames) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'lf-chip';
      chip.dataset.preset = name;
      chip.textContent = name;
      chip.setAttribute('aria-pressed', 'false');
      chip.addEventListener('click', () => {
        applyValues(presets[name]);
        setActiveChip(name);
      });
      chips[name] = chip;
      chipRow.appendChild(chip);
    }
    // Presets sit above every section, ahead of the two tiers built earlier
    // in this function — insertBefore rather than appendChild, since the
    // section containers are already in `body` by this point.
    body.insertBefore(chipRow, secInteraction.el);
  }

  for (const spec of allSpecs) buildRow(spec);
  // colorB's row only makes sense in gradient mode; setValue toggles it on
  // every subsequent change, this sets the correct initial state.
  controllers.colorB?.setRowVisible?.(values.colorMode === 'gradient');

  // Reset is a sticky footer (fix round 1, finding 1): a sibling of `body`,
  // not a child of it, so the flex layout in PANEL_CSS keeps it pinned to
  // the panel's bottom edge regardless of how far `body` is scrolled. Still
  // inside `panel`, which carries `data-lf-panel` — the hard constraint is
  // about that attribute, not about which direct child holds a row.
  const resetBtn = document.createElement('button');
  resetBtn.className = 'lf-reset';
  resetBtn.textContent = 'Reset to defaults';
  resetBtn.addEventListener('click', () => {
    applyValues(defaults);
    setActiveChip(null);
  });
  panel.appendChild(resetBtn);

  const canvas = document.getElementById('canvas');
  const viewKeys = ['offsetX', 'offsetY', 'rotX', 'rotY', 'rotZ', 'angle'];
  function applyView(patch) {
    for (const key of viewKeys) {
      if (specByName[key] && Number.isFinite(patch[key]) && patch[key] !== values[key]) {
        setValue(key, patch[key], { persist: false });
      }
    }
  }
  let incomingView;
  if (!isPreview && canvas) {
    // Existing editors predate Front. Keep the user's previous angle,
    // even if it originally came from a preset they have since edited.
    const front = { ...defaults };
    const reference = saved.front || saved.values;
    for (const key of ['angle', 'rotX', 'rotY', 'rotZ']) {
      if (specByName[key] && Number.isFinite(reference?.[key])) {
        front[key] = clampValue(specByName[key], reference[key]);
      }
    }
    framing = mountFraming({ canvas, values, defaults: front, setValue, persist });
    // The gallery hands off a pose only once. Reloads keep subsequent edits.
    const params = new URLSearchParams(location.hash.slice(1));
    const patch = {};
    for (const [key, fields] of [['position', ['offsetX', 'offsetY']], ['spin', ['rotY', 'rotX']], ['roll', ['rotZ']], ['angle', ['angle']]]) {
      if (!params.has(key)) continue;
      const parts = params.get(key).split(',');
      if (key === 'spin' && parts.length === 1 && !specByName.rotX) fields.pop();
      if (parts.length !== fields.length || !parts.every(x => /^-?\d+(?:\.\d+)?$/.test(x))) continue;
      fields.forEach((name, i) => { patch[name] = Number(parts[i]); });
    }
    if (Object.keys(patch).length) incomingView = patch;
  } else if (canvas) {
    window.addEventListener('linefield:position', ({ detail }) => {
      canvas.toggleAttribute('data-lf-moving', detail.moving);
      canvas.toggleAttribute('data-lf-turning', detail.turning);
      applyView(detail);
      window.dispatchEvent(new Event('linefield:change'));
    });
  }
  mountEditor(pieceId, panel, status, framing?.dock, canvas);
  document.body.appendChild(panel);

  function placePanel(left, top) {
    const maxLeft = Math.max(0, window.innerWidth - panel.offsetWidth);
    const maxTop = Math.max(0, window.innerHeight - panel.offsetHeight);
    // Leave the top bar reachable even when the panel was saved against
    // the top edge in an older editor.
    panel.style.left = Math.min(maxLeft, Math.max(0, left)) + 'px';
    panel.style.top = Math.min(maxTop, Math.max(66, top)) + 'px';
    panel.style.right = 'auto';
    panel.style.bottom = 'auto';
  }
  function applyPanelPosition() {
    if (window.innerWidth <= 640 || !panelPosition) {
      panel.style.removeProperty('left');
      panel.style.removeProperty('top');
      panel.style.removeProperty('right');
      panel.style.removeProperty('bottom');
      return;
    }
    if (!dragState && !panel.hidden) placePanel(panelPosition.left, panelPosition.top);
  }
  applyPanelPosition();
  window.addEventListener('resize', applyPanelPosition);
  new ResizeObserver(applyPanelPosition).observe(panel);

  function persist() {
    if (isPreview) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ collapsed, values, sections: sectionOpen, position: panelPosition, front: framing?.home }));
    } catch { /* Storage disabled. Controls and exports still work for this session. */ }
  }

  // Declared, uncomposed. tools/build.mjs reads this off the loaded page
  // instead of regex-parsing the HTML, so there is no second copy of the
  // preset data to drift out of sync.
  window.__LF_PRESETS__ = presets;
  // The resolved control specs (name/type/min/max/step), for gate scripts that
  // need to validate preset values against declared ranges without parsing HTML.
  window.__LF_SPECS__ = allSpecs;
  // The live value object, for gate scripts. Same reference the panel mutates.
  window.__LF_VALUES__ = values;
  // The write path itself, for gate scripts that need to drive controls with
  // no DOM query at all — e.g. tools/audit-controls.mjs, which otherwise
  // depends on positional row indices no future widget need honour.
  window.__LF_PANEL__ = { setValue };

  // Highest precedence on load: an explicit ?preset= beats saved localStorage,
  // which beats the piece's defaults. Applied after every row exists so the
  // inputs are there to update. An unknown name is ignored deliberately — a
  // stale shared link should open the piece, not break it.
  const requested = new URLSearchParams(location.search).get('preset');
  if (requested && Object.hasOwn(presets, requested)) {
    applyValues(presets[requested]);
    setActiveChip(requested);
  }
  if (incomingView) {
    applyView(incomingView);
    persist();
    history.replaceState(history.state, '', location.pathname + location.search);
  }

  return {
    values,
    el: panel,
    setValue,
    addControl(spec) {
      spec.kind = kindOf(spec);
      specByName[spec.name] = spec;
      allSpecs.push(spec);
      defaults[spec.name] = spec.default;
      // Route through setValue — THE write path (see above) — rather than
      // writing `values` directly. setValue's own render() optional-chains
      // through `controllers[name]` (undefined until buildRow below runs),
      // so calling it first is a harmless no-op render and leaves `values`
      // holding the exact number buildRow then reads for the row's initial
      // DOM state. Same precedence `{ ...defaults, ...saved.values }` uses
      // at panel construction: a value already in `values` (e.g. restored
      // from localStorage before this control existed) wins over the spec's
      // own default, never silently overwritten.
      setValue(spec.name, spec.name in values ? values[spec.name] : spec.default);
      buildRow(spec);
    },
  };
}
