import { createWake } from '../wake.js';
import { createCurrentWake } from '../current-wake.js';
import { mountWakeField, withWake } from './field.js';

const $ = id => document.getElementById(id);
const canvas = $('wake-stage'), enable = $('wake-enabled'), piece = $('piece');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const plainIntro = $('intro').textContent, plainHelp = $('description').textContent;
const wake = createWake({ target: canvas, color: $('wake-color').value });
window.__LF_WAKE__ = wake;
const slug = new URLSearchParams(location.search).get('field');
const initial = [...piece.options].some(o => o.value === slug);
let live = false, paused = false, player = null, markup = '', request = null, feedback;
let standalone = false, surface = canvas;

// A fast stroke can leave the browser flinging, even on a fixed canvas.
// Claim one finger only while a trail can be drawn. Paused or disabled
// previews should let the user scroll down to the controls.
function stroke(e) {
  if (e.touches.length === 1 && e.cancelable) e.preventDefault();
}
function acceptStrokes(active) {
  surface.style.touchAction = active ? 'pinch-zoom' : 'pan-y pinch-zoom';
  if (active) surface.addEventListener('touchmove', stroke, { passive: false });
  else surface.removeEventListener('touchmove', stroke);
}

// A still guide makes the stroke and its decay easy to see at any speed.
function guide() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const pen = canvas.getContext('2d');
  pen.scale(dpr, dpr);
  const spacing = w < 500 ? 20 : 28;
  pen.fillStyle = '#25262d';
  for (let y = h / 2 % spacing; y < h; y += spacing) {
    for (let x = w / 2 % spacing; x < w; x += spacing) pen.fillRect(x, y, 1, 1);
  }
  const size = Math.min(w / 1020, h / 650);
  pen.translate(w / 2, h / 2);
  pen.scale(size, size);
  const wash = pen.createLinearGradient(-460, 0, 460, 0);
  wash.addColorStop(0, '#9db6ac00');
  wash.addColorStop(0.23, '#829b94');
  wash.addColorStop(0.53, '#cadad4');
  wash.addColorStop(0.76, '#94bba9');
  wash.addColorStop(1, '#95afb100');
  pen.strokeStyle = wash;
  pen.lineWidth = 0.5 + 0.42 / size;
  for (let i = 0; i <= 62; i++) {
    const f = i / 62, sweep = Math.sin(f * Math.PI);
    pen.globalAlpha = 0.17 + 0.33 * (1 - sweep) + 0.17 * f;
    pen.beginPath();
    pen.moveTo(-470, 125 + 32 * f);
    const turn = -101 + 237 * f, rise = 47 + 146 * f - 92 * sweep;
    const crest = -141 + 116 * f, fall = 63 - 68 * f;
    pen.bezierCurveTo(-216, 162 - 232 * f, -212 + 57 * f, turn - rise, -43, turn);
    pen.bezierCurveTo(126 - 57 * f, turn + rise, 138 - 20 * f, crest - fall, 292, crest);
    pen.bezierCurveTo(369 + 10 * f, crest + fall / 2, 392, -42 + f * 80, 480, -51 + f * 88);
    pen.stroke();
  }
}
new ResizeObserver(guide).observe(canvas);
guide();

function settings() {
  return { slug: piece.value, enabled: enable.checked, strength: Number($('wake-strength').value), reach: Number($('wake-reach').value) };
}
function update() {
  const state = settings();
  wake.setEnabled(!live && state.enabled);
  player?.change(state);
  const active = state.enabled && state.strength > 0 && !motion.matches && (!live || player && !paused);
  acceptStrokes(active);
  $('indicator').classList.toggle('on', Boolean(active));
  $('indicator').textContent = live ? piece.selectedOptions[0].text : 'Still canvas';
  $('play').disabled = !player || motion.matches;
  $('play').textContent = paused || motion.matches ? 'Play' : 'Pause';
  $('send').disabled = live && (!player || !state.enabled || !state.strength);
  $('hint').textContent = motion.matches ? 'Reduced motion is on. The preview stays still.' :
    !state.enabled ? 'Enable Wake, then move across the canvas.' :
    !state.strength ? 'Raise Strength to see the trail.' :
    live && paused ? 'Play to draw in the current.' :
    live ? 'Draw across the lines and watch the trail drift.' : 'Sweep across the lines to draw.';
}

function sync(playbackPaused) {
  paused = playbackPaused;
  update();
}

async function openField() {
  request?.abort();
  request = new AbortController();
  const signal = request.signal;
  const name = piece.selectedOptions[0].text;
  const loading = $('loading');
  loading.textContent = 'Loading ' + name + '…';
  loading.hidden = false;
  function failure() {
    if (signal.aborted) return;
    const again = document.createElement('button');
    again.textContent = 'Retry ' + name;
    again.onclick = () => selectMode(true);
    loading.replaceChildren(again);
    loading.hidden = false;
  }
  try {
    const response = await fetch('../../downloads/' + piece.value + '.html', { signal });
    if (!response.ok) throw new Error('Could not read the drawing');
    const source = await response.text();
    if (signal.aborted) return;
    const frame = document.createElement('iframe');
    frame.title = name + ' with Wake';
    frame.addEventListener('load', () => {
      if (signal.aborted) return;
      try {
        player = mountWakeField(frame.contentWindow, createCurrentWake, settings(), sync);
        surface = frame.contentDocument.getElementById('canvas');
        markup = source;
        loading.hidden = true;
        update();
      } catch { failure(); }
    }, { once: true });
    frame.srcdoc = source;
    $('field').replaceChildren(frame);
  } catch { failure(); }
}

function selectMode(field) {
  if (field !== live) {
    if (field) { standalone = enable.checked; enable.checked = true; }
    else enable.checked = standalone;
  }
  live = field;
  request?.abort();
  acceptStrokes(false);
  surface = canvas;
  player?.destroy();
  player = null;
  markup = '';
  paused = false;
  $('field').replaceChildren();
  $('loading').hidden = true;
  $('plain').setAttribute('aria-pressed', String(!live));
  $('current').setAttribute('aria-pressed', String(live));
  canvas.hidden = $('ordinary').hidden = live;
  for (const id of ['play', 'background', 'reach']) $(id).hidden = !live;
  $('intro').textContent = live ? 'Try a moving drawing. Its current pulls each strand away from the path you drew.' : plainIntro;
  $('description').textContent = live ? 'Save this drawing with Wake. Open the file offline and press Space to pause or play.' : plainHelp;
  clearTimeout(feedback);
  $('send').textContent = live ? 'Download HTML' : 'Copy setup';
  const url = new URL(location.href);
  if (live) url.searchParams.set('field', piece.value);
  else url.searchParams.delete('field');
  history.replaceState(null, '', url);
  update();
  if (live) openField();
}
$('plain').onclick = () => selectMode(false);
$('current').onclick = () => { if (!live) selectMode(true); };
piece.onchange = () => selectMode(true);
$('play').onclick = () => player?.toggle();
enable.onchange = update;
motion.addEventListener('change', update);
for (const name of ['strength', 'life', 'strands', 'reach']) {
  const input = $('wake-' + name);
  input.oninput = () => {
    const n = Number(input.value);
    document.querySelector('output[for="' + input.id + '"]').value =
      name === 'life' ? n + ' ms' : name === 'reach' ? n + ' px' : name === 'strength' ? n.toFixed(2) : n;
    if (name === 'life') wake.setLife(n);
    if (name === 'strands') wake.setStrands(n);
    if (name === 'strength') wake.setStrength(n);
    update();
  };
}
$('wake-pulse').onchange = () => wake.setPulse($('wake-pulse').checked);
$('wake-color').oninput = () => wake.setColor($('wake-color').value);

$('send').onclick = async () => {
  if (live) {
    if (!player || !markup) return;
    const page = withWake(markup, settings());
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([page], { type: 'text/html' }));
    link.download = piece.value + '-wake.html';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
    return;
  }
  const code = `import { createWake } from './interactions/wake.js';

const wake = createWake({
  target: document.querySelector('canvas'),
  enabled: true,
  strength: ${settings().strength},
  life: ${Number($('wake-life').value)},
  strands: ${Number($('wake-strands').value)},
  pulse: ${$('wake-pulse').checked},
  color: '${$('wake-color').value}',
});

// Call wake.destroy() when removing the canvas.`;
  try {
    await navigator.clipboard.writeText(code);
    if (live) return;
    $('send').textContent = 'Setup copied';
    clearTimeout(feedback);
    feedback = setTimeout(() => { $('send').textContent = 'Copy setup'; }, 2400);
  } catch {
    $('code').value = code;
    $('copy').showModal();
    $('code').select();
  }
};
if (initial) piece.value = slug;
selectMode(initial);
