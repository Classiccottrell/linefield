// @linefield editor-only
// shared/export.js

function download(filename, blobOrUrl, mime) {
  const url = blobOrUrl instanceof Blob ? URL.createObjectURL(blobOrUrl) : blobOrUrl;
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  if (blobOrUrl instanceof Blob) URL.revokeObjectURL(url);
}

export function exportPng(canvas, { multiplier = 1 } = {}) {
  if (multiplier === 1) {
    canvas.toBlob((blob) => download('linefield.png', blob), 'image/png');
    return;
  }
  const scaled = document.createElement('canvas');
  scaled.width = canvas.width * multiplier;
  scaled.height = canvas.height * multiplier;
  const ctx = scaled.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(canvas, 0, 0, scaled.width, scaled.height);
  scaled.toBlob((blob) => download('linefield.png', blob), 'image/png');
}

// `texts` is optional and additive — glyph-mark pieces (matrix-code) pass
// SVG native <text> elements instead of polylines, since a glyph has no
// meaningful line-segment geometry to export. Stroke-path pieces never pass
// it, so their output is byte-identical to before this option existed.
export function exportSvg(paths, { width = 800, height = 600, texts = [], polygons = [], circles = [], strokes = [], translate = null } = {}) {
  const polylines = paths
    .map((pts, i) => {
      const pointsAttr = pts.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
      const pen = strokes[i];
      const weight = Number.isFinite(pen?.width) ? pen.width.toFixed(3) : 1;
      const alpha = Number.isFinite(pen?.opacity) ? ` opacity="${pen.opacity.toFixed(4)}"` : '';
      return `<polyline points="${pointsAttr}" fill="none" stroke="black" stroke-width="${weight}"${alpha} />`;
    })
    .join('\n');

  const textEls = texts
    .map(({ x, y, ch, size, fontFamily, anchor, baseline, rotation, strokeWidth }) => {
      const safeCh = String(ch).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const safeFont = String(fontFamily || 'monospace').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const placement = `${['start', 'middle', 'end'].includes(anchor) ? ` text-anchor="${anchor}"` : ''}${['central', 'middle', 'alphabetic', 'hanging'].includes(baseline) ? ` dominant-baseline="${baseline}"` : ''}${Number.isFinite(rotation) ? ` transform="rotate(${rotation} ${x} ${y})"` : ''}`;
      const stroke = Number.isFinite(strokeWidth) && strokeWidth > 0 ? ` stroke="black" stroke-width="${strokeWidth}"` : '';
      return `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-family="${safeFont}" font-size="${size.toFixed(2)}" fill="black"${placement}${stroke}>${safeCh}</text>`;
    })
    .join('\n');

  // Filled-mark pieces supply already-transformed corners; existing path
  // and text callers retain their exact serialization when this is empty.
  const polygonEls = polygons.map(({ points, fill = 'black', opacity = 1 }) => {
    const pointsAttr = points.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
    const safeFill = String(fill).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const alpha = Number.isFinite(opacity) ? Math.max(0, Math.min(1, opacity)) : 1;
    return `<polygon points="${pointsAttr}" fill="${safeFill}" opacity="${alpha.toFixed(4)}" />`;
  }).join('\n');
  // Halftone pieces pass filled dots as circles. Every other caller leaves
  // this empty, so its serialization is byte-identical to before.
  const circleEls = circles.map(({ cx, cy, r, fill = 'black', opacity = 1 }) => {
    const safeFill = String(fill).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const alpha = Number.isFinite(opacity) ? Math.max(0, Math.min(1, opacity)) : 1;
    return `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${r.toFixed(2)}" fill="${safeFill}" opacity="${alpha.toFixed(4)}" />`;
  }).join('\n');
  const marks = [polylines, textEls, polygonEls, circleEls].filter(Boolean).join('\n');
  const transforms = [];
  if (translate?.dx || translate?.dy) transforms.push(`translate(${Number(translate.dx)} ${Number(translate.dy)})`);
  if (translate?.degrees) transforms.push(`rotate(${Number(translate.degrees)} ${Number(translate.px)} ${Number(translate.py)})`);
  const body = transforms.length ? `<g transform="${transforms.join(' ')}">\n${marks}\n</g>` : marks;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">\n${body}\n</svg>`;
  const blob = new Blob([svg], { type: 'image/svg+xml' });
  download('linefield.svg', blob);
}

export async function exportSource({ filename = 'linefield-source.html' } = {}) {
  const url = location.href.split(/[?#]/)[0];
  const res = await fetch(url);
  if (!res.ok) throw new Error(`exportSource: could not fetch source (${res.status})`);
  const blob = await res.blob();
  download(filename, blob);
  return blob;
}

// The piece's own import statements are the registration. A hand-maintained
// list is a silent-failure surface: omit an entry and the baked file is
// valid, loads without error, and renders nothing. That shipped once.
const SHARED_IMPORT_RE =
  /^\s*import\s*\{[^}]*\}\s*from\s*['"](\.\.\/\.\.\/shared\/[^'"]+\.js)['"];?\s*$/gm;

// A shared module importing another shared module (e.g. stipple.js reading
// paletteHsl from color.js) addresses it as './color.js' — same directory,
// different relative base than the piece's '../../shared/color.js'. Matched
// separately and normalised back to the piece-style path below so the same
// `seen` dedupe applies to both forms of the same file.
const INNER_SHARED_IMPORT_RE =
  /^\s*import\s*\{[^}]*\}\s*from\s*['"]\.\/([^'"]+\.js)['"];?\s*$/gm;

function runtimePart(src) {
  return src.split(/^[ \t]*\/\/ @linefield editor-only\r?$/m, 1)[0];
}

function stripExports(src) {
  // `export function foo` / `export const foo` -> drop the `export ` keyword.
  return src.replace(/^export\s+/gm, '');
}

function stripInnerImports(src) {
  return src.replace(INNER_SHARED_IMPORT_RE, '');
}

// Visit each module's runtime imports before writing its body. A drawing
// can import just stipple.js and still need color.js. Once concatenated
// into a classic script, even the first top-level read of a dependency
// must follow that dependency's initialization. Marking the rest of a
// file as editor-only also excludes its private imports from this walk.
async function inlineSharedModules(pieceScriptSrc) {
  const strippedPieceSrc = pieceScriptSrc.replace(SHARED_IMPORT_RE, '');
  const initial = [...pieceScriptSrc.matchAll(SHARED_IMPORT_RE)].map((m) => m[1]);
  if (!initial.length) {
    throw new Error('bakeHtml: the piece imports no shared modules — refusing to bake a file that would render blank');
  }

  const srcByPath = new Map();
  const order = []; // post-order: a module's dependencies land before it
  const done = new Set();
  const visiting = new Set(); // cycle guard — a real cycle would recurse forever otherwise

  async function visit(path) {
    if (done.has(path)) return;
    if (visiting.has(path)) {
      throw new Error(`bakeHtml: circular shared-module import detected at ${path}`);
    }
    visiting.add(path);
    const res = await fetch(path);
    if (!res.ok) throw new Error(`bakeHtml: could not fetch ${path} (${res.status})`);
    // Only the code before the editor boundary belongs in a drawing.
    // A module starting at the boundary has no runtime dependencies.
    const src = runtimePart(await res.text());
    if (!src.trim()) {
      visiting.delete(path);
      done.add(path);
      return;
    }
    srcByPath.set(path, src);
    // Normalise './foo.js' found INSIDE a shared module to the same
    // '../../shared/foo.js' form the piece-level regex produces, so a module
    // reached both ways (e.g. color.js: directly by the piece, and via
    // controls.js) is only ever inlined once.
    const inner = [...src.matchAll(INNER_SHARED_IMPORT_RE)].map((m) => `../../shared/${m[1]}`);
    for (const p of inner) await visit(p);
    visiting.delete(path);
    done.add(path);
    order.push(path);
  }

  for (const path of initial) await visit(path);

  const bodies = order.map((path) => {
    const src = srcByPath.get(path);
    return `// --- inlined: ${path} ---\n${stripInnerImports(stripExports(src))}`;
  });

  return `${bodies.join('\n\n')}\n\n// --- piece script ---\n${strippedPieceSrc}`;
}

export async function bakeHtml({ sourceHtml, values }) {
  const doc = new DOMParser().parseFromString(sourceHtml, 'text/html');
  doc.querySelectorAll('[data-lf-panel], #lf-panel-css').forEach((el) => el.remove());

  // Leave the canvas description in place, but remove editor shortcuts.
  const canvas = doc.getElementById('canvas');
  canvas?.removeAttribute('tabindex');
  canvas?.removeAttribute('aria-description');
  canvas?.removeAttribute('data-lf-moving');
  canvas?.removeAttribute('data-lf-turning');

  const pieceScript = doc.querySelector('script[type="module"]');
  const pieceScriptSrc = runtimePart(pieceScript?.textContent || '');
  if (pieceScript) pieceScript.remove();

  const inlinedSrc = await inlineSharedModules(pieceScriptSrc);

  const safeJson = JSON.stringify(values).replace(/</g, '\\u003c');
  const inject = doc.createElement('script');
  inject.textContent = `window.__LF_BAKED_VALUES__ = ${safeJson};\n${inlinedSrc}`;
  doc.body.appendChild(inject);

  const baked = `<!doctype html>\n${doc.documentElement.outerHTML}`;
  const blob = new Blob([baked], { type: 'text/html' });
  download('linefield-baked.html', blob);
  return baked;
}

export function describeForAI({ pieceName, values }) {
  const parts = Object.entries(values)
    .map(([k, v]) => `${k}=${typeof v === 'number' ? v.toFixed(2) : v}`)
    .join(', ');
  const text = `A generative line-art background piece called "${pieceName}", rendered on an HTML canvas with parameters: ${parts}.`;
  const fallback = () => window.prompt('Copy the prompt', text);
  if (navigator.clipboard) {
    navigator.clipboard.writeText(text).then(() => {
      const feedback = document.querySelector('.lf-copied');
      if (!feedback) return;
      feedback.textContent = 'Prompt copied';
      clearTimeout(feedback.timer);
      feedback.timer = setTimeout(() => { feedback.textContent = ''; }, 1800);
    }, fallback);
  } else fallback();
  return text;
}

// Resolve the frame on click. Simulations keep their current canvas, while
// vector drawings can replay the same instant on a larger print surface.
export function bindExports({ canvas, values, pieceName, svg, render, refresh }) {
  const button = id => document.getElementById('btn-' + id);
  button('baked').onclick = () => {
    bakeHtml({ sourceHtml: document.documentElement.outerHTML, values })
      .catch(err => console.error('bakeHtml failed', err));
  };
  button('source').onclick = () => exportSource().catch(err => console.error('exportSource failed', err));
  button('prompt').onclick = () => describeForAI({ pieceName, values });
  button('svg').onclick = svg;
  for (const multiplier of [2, 4]) {
    button('png-' + multiplier + 'x').onclick = () => {
      if (!render) {
        refresh?.();
        return exportPng(canvas, { multiplier });
      }
      const print = document.createElement('canvas');
      print.width = canvas.width * multiplier;
      print.height = canvas.height * multiplier;
      render(print, multiplier);
      exportPng(print);
    };
  }
}
