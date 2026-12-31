// A cloud of fixed, seeded marks. Each piece supplies the motion in model
// space. Exposure adds in screen space before the two inks are mixed.
import { createControlPanel } from './controls.js';
import { createLoop } from './anim.js';
import { frameOffset } from './framing.js';
import { turnView } from './turn.js';
import { hslToRgb, paletteHsl } from './color.js';
import { bakeHtml, describeForAI, exportPng, exportSource, exportSvg } from './export.js';

export function grainRandom(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// The first N marks must be representative at every density. Keep ranks
// independent of the location on the surface and of the animation clock.
export function createStipple({ pieceId, title, defaults, presets, extraControls, period, span, draw }) {
  const canvas = document.querySelector('#canvas');
  const baked = window.__LF_BAKED_VALUES__;
  const panel = baked ? null : createControlPanel({
    pieceId, defaults, presets, extraControls, turnable: true, onChange() {},
  });
  const v = baked || panel.values;
  const palette = new Uint32Array(1025);
  let paletteKey, timer = 0, field, frame, pixels;

  function inkTable() {
    const key = [v.hue, v.hueB, v.saturation, v.invert, v.colorMode].join(',');
    if (paletteKey === key) return;
    paletteKey = key;
    const bg = v.invert ? [242, 242, 244] : [10, 10, 13];
    for (let i = 0; i < palette.length; i++) {
      const t = 1 - Math.exp(-i / 200);
      const { h, s } = paletteHsl(v, 1 - t);
      const ink = hslToRgb(h, s, v.invert ? 0.055 + s * 0.32 : 0.955 - s * 0.34);
      const rgb = bg.map((b, j) => Math.round(b + t * (ink[j] - b)));
      palette[i] = 0xff000000 | (rgb[2] << 16) | (rgb[1] << 8) | rgb[0];
    }
  }

  // Rotate around the drawing's centre, then apply paper rotation and
  // placement. Bake the matrix once per frame, never once per fleck.
  function expose(factor, record) {
    const w = canvas.width, h = canvas.height;
    const fit = Math.min(w / span, h / 1000);
    const zoom = fit * (0.28 + 0.72 * v.scale) * factor;
    const { dx, dy } = frameOffset(v, w, h);
    const ox = (w / 2 + dx) * factor, oy = (h / 2 + dy) * factor;
    const angle = v.angle * Math.PI / 180;
    const c = Math.cos(angle) * zoom, s = Math.sin(angle) * zoom;
    const eye = turnView(v);
    const xx = c * eye.c + s * eye.sp * eye.s, xy = -s * eye.cp;
    const xz = c * eye.s - s * eye.sp * eye.c;
    const yx = s * eye.c - c * eye.sp * eye.s, yy = c * eye.cp;
    const yz = s * eye.s + c * eye.sp * eye.c;
    const sample = Math.max(0.26, Math.min(1, (fit / 0.8) ** 1.6));
    const density = v.density * sample;
    const pen = (0.45 + 0.55 * v.stroke) * Math.max(0.82, Math.min(1.8, fit / 0.8));
    const gain = v.opacity / Math.sqrt(Math.max(1, v.density));
    const dot = (x, y, z, light, size = 1) => {
      if (light <= 0.006) return;
      record(ox + xx * x + xy * y + xz * z, oy + yx * x + yy * y + yz * z,
        light * gain, size * pen * factor);
    };
    const time = 2 * Math.PI * (Math.round(timer * 1e6) / 1e6 / period + v.phase / 2);
    if (v.opacity) draw({ v, time, density, dot, eye, aspect: w / h });
  }

  const halo = document.createElement('canvas');
  function render(target, factor = 1) {
    const width = target.width, height = target.height;
    const ctx = target.getContext('2d');
    const screen = target === canvas;
    if (screen && (frame?.width !== width || frame?.height !== height)) {
      frame = ctx.createImageData(width, height);
      pixels = new Uint32Array(frame.data.buffer);
      field = new Float32Array(width * height);
    }
    const buffer = screen ? field : new Float32Array(width * height);
    const image = screen ? frame : ctx.createImageData(width, height);
    const rgba = screen ? pixels : new Uint32Array(image.data.buffer);
    if (screen) buffer.fill(0);
    inkTable();
    expose(factor, (x, y, light, size) => {
      // A subpixel centre shares its energy between four neighbours.
      // Wider marks integrate the same square footprint at print scale.
      x -= 0.5;
      y -= 0.5;
      if (size <= 1 && x >= 0 && y >= 0 && x < width - 1 && y < height - 1) {
        const i = x | 0, j = y | 0, k = j * width + i;
        const u = x - i, t = y - j, a = light * size;
        buffer[k] += (1 - u) * (1 - t) * a;
        buffer[k + 1] += u * (1 - t) * a;
        buffer[k + width] += (1 - u) * t * a;
        buffer[k + width + 1] += u * t * a;
        return;
      }
      const r = (size + 1) / 2, a = light * factor / size;
      for (let j = Math.max(0, Math.ceil(y - r)); j <= y + r && j < height; j++) {
        const row = a * Math.min(1, size, r - Math.abs(j - y));
        for (let i = Math.max(0, Math.ceil(x - r)); i <= x + r && i < width; i++) {
          buffer[j * width + i] += row * Math.min(1, size, r - Math.abs(i - x));
        }
      }
    });
    const paper = palette[0];
    for (let i = 0; i < rgba.length; i++) {
      const light = buffer[i];
      rgba[i] = light ? palette[light >= 4 ? 1024 : (light * 256 + 0.5) | 0] : paper;
    }
    ctx.putImageData(image, 0, 0);
    if (v.glow && v.opacity) {
      // Downsample only the marks above the paper level. Adding an
      // ordinary reduced copy would change the whole background colour.
      const stride = 5 * factor;
      const w = Math.ceil(width / stride), h = Math.ceil(height / stride);
      if (halo.width !== w || halo.height !== h) { halo.width = w; halo.height = h; }
      const small = halo.getContext('2d');
      const glow = small.createImageData(w, h);
      for (let j = 0; j < h; j++) {
        for (let i = 0; i < w; i++) {
          let total = 0;
          for (let y = j * stride; y < (j + 1) * stride && y < height; y++) {
            for (let x = i * stride; x < (i + 1) * stride && x < width; x++) total += buffer[y * width + x];
          }
          const light = total / (stride * stride);
          const ink = palette[Math.min(1024, Math.round(280 * light))], k = 4 * (j * w + i);
          glow.data[k] = ink & 255;
          glow.data[k + 1] = (ink >> 8) & 255;
          glow.data[k + 2] = (ink >> 16) & 255;
          glow.data[k + 3] = 255 * Math.min(1, light * 10);
        }
      }
      small.putImageData(glow, 0, 0);
      ctx.save();
      ctx.globalAlpha = Math.min(1, v.glow * 0.58);
      ctx.globalCompositeOperation = v.invert ? 'multiply' : 'lighter';
      ctx.drawImage(halo, 0, 0, w * stride, h * stride);
      ctx.restore();
    }
  }

  function resize() {
    canvas.width = Math.max(1, innerWidth);
    canvas.height = Math.max(1, innerHeight);
    render(canvas);
  }
  addEventListener('resize', resize);
  resize();
  const loop = createLoop({ onFrame(dt) {
    timer = (timer + dt * v.speed) % period;
    render(canvas);
  } });
  loop.start();
  if (baked) return;

  // A public title can differ from the stable URL and saved-settings key.
  const label = document.querySelector('.lf-work');
  if (title && label) label.textContent = title;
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
    // A seeded reservoir keeps an unbiased, editable sample of the view,
    // including the last layer. The PNG retains the full exposure.
    const circles = [], capacity = 24000, random = grainRandom(18);
    const { width, height } = canvas;
    let seen = 0;
    expose(1, (cx, cy, light, size) => {
      if (cx < 0 || cy < 0 || cx >= width || cy >= height) return;
      const i = ++seen <= capacity ? seen - 1 : Math.floor(random() * seen);
      if (i < capacity) circles[i] = { cx, cy, opacity: Math.min(1, light), r: size / 2 };
    });
    exportSvg([], { width, height, circles });
  };
  document.getElementById('btn-baked').onclick = () => {
    bakeHtml({ sourceHtml: document.documentElement.outerHTML, values: v }).catch(console.error);
  };
  document.getElementById('btn-source').onclick = () => exportSource().catch(console.error);
  document.getElementById('btn-prompt').onclick = () => describeForAI({ pieceName: title || pieceId, values: v });
}
