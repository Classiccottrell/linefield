// Canvas pen for pieces drawn in a 1,000-unit field. The same geometry is
// replayed for the viewport, high-resolution prints and editable vectors.
import { createControlPanel } from './controls.js';
import { createLoop } from './anim.js';
import { frameOffset } from './framing.js';
import { turnView } from './turn.js';
import { hslToRgb, paletteHsl } from './color.js';
import { bakeHtml, describeForAI, exportPng, exportSource, exportSvg } from './export.js';

export function createLinework({ pieceId, defaults, presets, extraControls, draw, period, span = 1100 }) {
  const canvas = document.querySelector('#canvas');
  const baked = window.__LF_BAKED_VALUES__;
  let clock = 0;
  const panel = baked ? null : createControlPanel({
    pieceId, defaults, presets, extraControls, turnable: true,
    onChange() {},
  });
  const v = baked || panel.values;

  function render(target, resolution = 1, vectors = null) {
    const ctx = target.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const zoom = Math.min(h / 1000, w / span) * (0.28 + 0.72 * v.scale);
    const a = v.angle * Math.PI / 180;
    const c = Math.cos(a) * zoom, s = Math.sin(a) * zoom;
    const ink = (0.28 + 0.62 * v.stroke) * Math.max(0.68, Math.min(1.8, h / 800, w / span));
    ctx.setTransform(resolution, 0, 0, resolution, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = v.invert ? '#f2f2f4' : '#0a0a0d';
    ctx.fillRect(0, 0, w, h);
    if (!v.opacity) return;
    const { dx, dy } = frameOffset(v, w, h);
    const originX = w / 2 + dx, originY = h / 2 + dy;
    ctx.transform(c, s, -s, c, originX, originY);
    ctx.lineJoin = ctx.lineCap = 'round';
    // Every stroke and point in a monochrome or solid drawing uses
    // the same ink. Set it once instead of parsing the same CSS colour.
    const gradient = v.saturation > 0 && v.colorMode === 'gradient';
    const palette = Array.from({ length: gradient ? 32 : 1 }, (_, i) => {
      const { h, s } = paletteHsl(v, i / 31);
      return 'rgb(' + hslToRgb(h, s, v.invert ? 0.1 + s * 0.3 : 0.9 - s * 0.28).join(',') + ')';
    });
    const color = t => palette[Math.max(0, Math.min(31, Math.round(31 * t)))];
    if (!gradient) ctx.strokeStyle = ctx.fillStyle = palette[0];
    const project = ([x, y]) => [originX + c * x - s * y, originY + s * x + c * y];

    // Work in the drawing's local coordinates. The inverse transform of
    // the canvas gives generous limits even after a turn. During a pan,
    // avoid sending whole runs of offscreen strokes to the canvas. SVG
    // keeps all the paths so the crop remains editable.
    const q = 1 / (zoom * zoom);
    const mx = -(c * dx + s * dy) * q, my = (s * dx - c * dy) * q;
    const rx = (Math.abs(c) * w + Math.abs(s) * h) * q / 2;
    const ry = (Math.abs(s) * w + Math.abs(c) * h) * q / 2;
    const left = mx - rx, right = mx + rx, top = my - ry, bottom = my + ry;
    function outside(points, pad) {
      const x = points[0][0], y = points[0][1];
      return (x < left - pad && points.every(p => p[0] < left - pad))
        || (x > right + pad && points.every(p => p[0] > right + pad))
        || (y < top - pad && points.every(p => p[1] < top - pad))
        || (y > bottom + pad && points.every(p => p[1] > bottom + pad));
    }

    function line(points, alpha, tone = 0, weight = 1) {
      if (alpha < 0.006 || points.length < 2) return;
      const opacity = Math.min(1, alpha * v.opacity);
      const width = ink * weight;
      if (!vectors && outside(points, (width / 2 + 1.75 * v.glow + 1) / zoom)) return;
      if (gradient) ctx.strokeStyle = color(tone);
      ctx.beginPath();
      ctx.moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
      if (v.glow && alpha > 0.18) {
        ctx.globalAlpha = opacity * 0.16 * v.glow;
        ctx.lineWidth = (width + 3.5 * v.glow) / zoom;
        ctx.stroke();
      }
      ctx.globalAlpha = opacity;
      ctx.lineWidth = width / zoom;
      ctx.stroke();
      if (vectors) {
        vectors.paths.push(points.map(project));
        vectors.strokes.push({ opacity, width });
      }
    }
    function curve(n, sample, alpha, tone, weight) {
      const path = [];
      for (let i = 0; i <= n; i++) path.push(sample(i / n));
      line(path, alpha, tone, weight);
    }
    function dot(x, y, radius, alpha, tone = 0) {
      if (alpha < 0.006 || radius <= 0) return;
      const r = radius * ink;
      const pad = (r + 1) / zoom;
      if (!vectors && (x < left - pad || x > right + pad || y < top - pad || y > bottom + pad)) return;
      if (gradient) ctx.fillStyle = color(tone);
      ctx.globalAlpha = Math.min(1, alpha * v.opacity);
      ctx.beginPath();
      ctx.arc(x, y, r / zoom, 0, 2 * Math.PI);
      ctx.fill();
      if (vectors) {
        const [cx, cy] = project([x, y]);
        vectors.circles.push({ cx, cy, r, opacity: ctx.globalAlpha });
      }
    }
    draw({ v, line, dot, curve, view: turnView(v), time: 2 * Math.PI * (clock / period + v.phase * 0.37), aspect: w / h });
  }

  const loop = createLoop({
    onFrame(dt) {
      clock = (clock + dt * v.speed) % period;
      render(canvas);
    },
  });
  function resize() {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    render(canvas);
  }
  addEventListener('resize', resize);
  resize();
  loop.start();

  if (baked) return;
  for (const factor of [2, 4]) {
    document.getElementById('btn-png-' + factor + 'x').onclick = () => {
      const print = document.createElement('canvas');
      print.width = canvas.width * factor;
      print.height = canvas.height * factor;
      render(print, factor);
      exportPng(print);
    };
  }
  document.getElementById('btn-svg').onclick = () => {
    const vectors = { paths: [], circles: [], strokes: [], width: canvas.width, height: canvas.height };
    render(canvas, 1, vectors);
    exportSvg(vectors.paths, vectors);
  };
  document.getElementById('btn-baked').onclick = () => {
    bakeHtml({ sourceHtml: document.documentElement.outerHTML, values: v }).catch(console.error);
  };
  document.getElementById('btn-source').onclick = () => exportSource().catch(console.error);
  document.getElementById('btn-prompt').onclick = () => describeForAI({ pieceName: pieceId, values: v });
}
