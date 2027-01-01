import { PRESET_NAMES } from '../shared/controls.js';
import { bindDrag } from '../shared/framing.js';
import { keyView, viewOf, readView, viewHash, frameParams, readFrame } from './view.js';
import { examples, exampleFrame } from './examples.js';
import { typeCSS, setHeadline, arrange, spots, findSpace, withLayout } from './headline.js';

const $ = id => document.getElementById(id);
const formats = { wide: [1280, 800], square: [800, 800], phone: [390, 844] };
const faces = ['mixed', 'sans', 'serif'];
const looks = ['default', ...PRESET_NAMES];
const sizes = Object.keys(formats);
const query = new URLSearchParams(location.search);
const fragment = new URLSearchParams(location.hash.slice(1));
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const touch = matchMedia('(pointer: coarse)');
const stage = $('paper'), viewport = $('viewport'), title = $('overlay');
const native = $('native'), text = $('headline'), picker = $('drawing');
const declared = (values, value) => values.includes(value) ? value : values[0];
const formatControls = [...$('formats').children];
const spotControls = [];
const lookControls = [];
const separate = $('separate');
const frames = new Map();
separate.checked = fragment.get('frames') === '1';
if (separate.checked) {
  for (const name of sizes) {
    if (fragment.has(name + 'Frame')) frames.set(name, new URLSearchParams(fragment.get(name + 'Frame')));
  }
}
const pose = {};
let format = declared(sizes, query.get('format'));
let preset = declared(looks, query.get('preset'));
let spot = /^[0-8]$/.test(fragment.get('spot')) ? Number(fragment.get('spot')) : null;
let manual = spot !== null;
let shown = fragment.get('text') !== 'off';
let mode = null;
let paused = motion.matches, held = false, visible = true;
let drawing, frame, original, values, pendingView;
let gallery = [], ready = false, timer, pendingURL, pendingLoad;
const style = document.createElement('style');
style.textContent = typeCSS;
document.head.append(style);
if (document.referrer) {
  const from = new URL(document.referrer);
  const back = new URL($('gallery').href);
  if (from.origin === back.origin && from.pathname.replace(/index\.html$/, '') === back.pathname) {
    back.search = from.search;
    $('gallery').href = back.href;
  }
}
$('include').checked = fragment.get('include') === '1';
if (fragment.has('headline')) text.value = fragment.get('headline').slice(0, text.maxLength);
$('font').value = declared(faces, fragment.get('font'));
if (fragment.has('scale')) $('scale').value = fragment.get('scale');

function notify(message) {
  clearTimeout(timer);
  $('notice').textContent = message;
  timer = setTimeout(() => { $('notice').textContent = ''; }, 3100);
}

function press(button, active) {
  button.setAttribute('aria-pressed', String(active));
}

function collectionButton(label, click) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', click);
  return button;
}

// The headline and camera only travel in the fragment. They never become
// query parameters on an image, editor, font or download request.
function link() {
  const url = new URL('./', location.href);
  url.searchParams.set('piece', drawing.slug);
  if (preset !== 'default') url.searchParams.set('preset', preset);
  if (format !== 'wide') url.searchParams.set('format', format);
  const hash = new URLSearchParams(viewHash(pose, original).slice(1));
  if (manual || separate.checked) hash.set('spot', spot);
  if (text.value !== text.defaultValue) hash.set('headline', text.value);
  if (!shown) hash.set('text', 'off');
  if ($('include').checked) hash.set('include', '1');
  if ($('font').value !== 'mixed') hash.set('font', $('font').value);
  if ($('scale').value !== '100') hash.set('scale', $('scale').value);
  const snapshots = captureFrames();
  if (snapshots) {
    hash.set('frames', '1');
    for (const name of sizes) {
      if (name !== format) hash.set(name + 'Frame', frameParams(snapshots[name], original));
    }
  }
  url.hash = hash.toString();
  return url;
}

function remember() {
  clearTimeout(pendingURL);
  if (!ready) return;
  pendingURL = setTimeout(() => {
    if (ready) history.replaceState(null, '', link());
  }, 220);
}

$('share').onclick = async () => {
  const url = link().href;
  try {
    await navigator.clipboard.writeText(url);
    notify('Layout link copied');
  } catch {
    $('url').value = url;
    $('link-dialog').showModal();
    $('url').select();
  }
};

// Preserve the real backing dimensions. Resizing the workbench only
// changes how much space the preview occupies on the surrounding page.
function fit() {
  const [width, height] = formats[format];
  const scale = Math.min(viewport.clientWidth / width, viewport.clientHeight / height);
  native.style.width = width + 'px';
  native.style.height = height + 'px';
  native.style.transform = 'scale(' + scale + ')';
  stage.style.width = width * scale + 'px';
  stage.style.height = height * scale + 'px';
}
new ResizeObserver(fit).observe(viewport);

// Keep one native frame when the viewer expands the composition. Escape
// puts the controls and the previous scroll position back in reach.
let previousScroll = 0;
function expand(on) {
  if (on) previousScroll = window.scrollY;
  document.body.classList.toggle('expanded', on);
  const button = $('expand');
  press(button, on);
  button.title = on ? 'Exit preview (Escape)' : 'Expand preview';
  button.querySelector('path').setAttribute('d', on ?
    'M4 9h5V4m6 0v5h5M9 20v-5H4m16 0h-5v5' : 'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5');
  if (!on) {
    window.scrollTo(0, previousScroll);
    button.focus({ preventScroll: true });
  }
  fit();
}
$('expand').onclick = () => expand(!document.body.classList.contains('expanded'));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !event.defaultPrevented && document.body.classList.contains('expanded')) expand(false);
});

// Keep the visible size in the live controls. Read it at the instant of
// sharing or downloading, even when the URL update is still pending.
function currentFrame() {
  return { view: { ...pose }, spot, scale: Number($('scale').value) };
}
function captureFrames() {
  if (!separate.checked) return null;
  const active = currentFrame();
  const result = {};
  for (const name of sizes) {
    result[name] = name === format ? active : readFrame(frames.get(name), original, active);
  }
  return result;
}

function seedFrames() {
  if (!separate.checked) return;
  const initial = frameParams(currentFrame(), original);
  for (const name of sizes) {
    if (!frames.has(name)) frames.set(name, initial);
  }
}

function applyFrame(snapshot) {
  manual = true;
  spot = snapshot.spot;
  $('scale').value = snapshot.scale;
  place(snapshot.view);
}

// Comparing a single crop across sizes should be reversible until
// the visitor edits that crop or leaves the current drawing.
let sharedFrame;
separate.onchange = () => {
  const current = frameParams(currentFrame(), original);
  if (separate.checked && sharedFrame === current.toString()) {
    applyFrame(readFrame(frames.get(format), original, currentFrame()));
    typography();
  } else {
    seedFrames();
    frames.set(format, current);
  }
  manual = true;
  sharedFrame = separate.checked ? undefined : current.toString();
  updatePosition(false);
  exportLabel();
  remember();
  notify(separate.checked ? 'Switch sizes to set each angle, position and type size.' : 'Using this frame for every size');
};

function setFormat(next) {
  drag.cancel();
  const snapshot = ready && separate.checked ? captureFrames()[next] : null;
  if (snapshot) frames.set(format, frameParams(currentFrame(), original));
  format = next;
  document.querySelector('main').dataset.format = format;
  $('size').textContent = formats[format].join(' × ');
  for (const b of formatControls) press(b, b.dataset.format === next);
  fit();
  if (snapshot) applyFrame(snapshot);
  else if (!manual && drawing) spot = suggested();
  if (drawing) typography();
}

for (const b of formatControls) b.onclick = () => setFormat(b.dataset.format);

function playback() {
  const label = paused ? 'Play animation' : 'Pause animation';
  $('playback').title = label;
  $('playback').setAttribute('aria-label', label);
  $('playback').querySelector('use').setAttribute('href', paused ? '#play' : '#pause');
  if (!values) return;
  const hold = paused || !visible || document.hidden || studyDialog.open;
  frame.contentWindow.dispatchEvent(new Event(hold ? 'linefield:pause' : 'linefield:play'));
}

$('playback').onclick = () => {
  held = !paused;
  paused = held;
  playback();
};
motion.addEventListener('change', () => { paused = held || motion.matches; playback(); });
document.addEventListener('visibilitychange', playback);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  playback();
}).observe(stage);

function setMode(next) {
  mode = next;
  const armed = touch.matches && !!mode;
  stage.classList.toggle('active', armed);
  for (const name of ['spin', 'move']) {
    const button = $(name);
    press(button, name === mode);
    button.lastChild.nodeValue = armed && mode === name ? 'Done' : name === 'spin' ? 'Spin' : 'Move';
  }
  const action = mode === 'move' ? 'Drag to place the drawing.' :
    'rotX' in pose ? 'Drag sideways to spin, up or down to tilt.' : 'Drag sideways to spin.';
  $('hint').textContent = !mode ? 'Tap Spin or Move to drag. Tap Done to scroll.' :
    action + (armed ? ' Tap Done to scroll.' : ' Use arrow keys for small steps.');
}

function place(patch) {
  if (!values) return;
  Object.assign(pose, patch);
  const moving = stage.hasAttribute('data-lf-moving');
  const turning = stage.hasAttribute('data-lf-turning');
  frame.contentWindow.dispatchEvent(new CustomEvent('linefield:position', {
    detail: { ...pose, moving, turning },
  }));
  $('reset').disabled = !viewHash(pose, original);
  // Match the gallery. An untouched preview must leave the editor's
  // saved view alone. Only pass changes made here or in the shared link.
  const search = preset === 'default' ? '' : '?preset=' + preset;
  $('editor').href = '../pieces/' + drawing.slug + '/' + search + viewHash(pose, original);
  if (!moving && !turning) remember();
}

const drag = bindDrag(stage, {
  values: pose,
  mode: e => ready && (e.pointerType === 'touch' ? mode : mode || 'spin'),
  apply: place, settle: () => place({}),
});
stage.addEventListener('keydown', e => {
  if (!ready || drag.active()) return;
  const patch = keyView(e, mode, pose, original, stage.clientWidth, stage.clientHeight);
  if (!patch) return;
  e.preventDefault();
  place(patch);
});
for (const name of ['spin', 'move']) {
  $(name).onclick = e => {
    setMode(touch.matches && name === mode ? null : name);
    if (!e.detail) stage.focus({ preventScroll: true });
  };
}
$('reset').onclick = () => {
  place(original);
  stage.focus({ preventScroll: true });
};
touch.addEventListener('change', () => setMode(touch.matches ? null : 'spin'));

// Keep the visitor's original layout while they compare examples.
// The draft lives in this editor until restored or the page is closed.
const studyDialog = $('study-dialog');
let draft;

function saveLayout() {
  return {
    piece: drawing, preset, format, headline: text.value, font: $('font').value,
    include: $('include').checked, separate: separate.checked, shown, manual,
    current: frameParams(currentFrame(), original), views: new Map(frames), sharedFrame,
  };
}

function openLayout(item) {
  drag.cancel();
  enable(false);
  separate.checked = item.separate;
  sharedFrame = item.sharedFrame;
  frames.clear();
  for (const [name, view] of item.views) frames.set(name, view);
  shown = item.shown;
  manual = item.manual;
  text.value = item.headline;
  $('font').value = item.font;
  $('include').checked = item.include;
  $('scale').value = item.current.get('scale');
  setFormat(item.format);
  spot = Number(item.current.get('spot'));
  show(item.piece, item.preset, item.current, true);
  studyDialog.close();
}

function startExample(example, piece) {
  draft ??= saveLayout();
  const views = new Map(sizes.map(size => [size, exampleFrame(example[size])]));
  openLayout({
    ...example, piece, format, views, current: views.get(format),
    include: true, separate: true, shown: true, manual: true,
  });
}

$('examples').onclick = () => {
  const choices = $('study-choices');
  if (!choices.children.length) {
    for (const example of examples) {
      const piece = gallery.find(p => p.slug === example.slug);
      if (!piece) continue;
      const button = collectionButton(piece.title, () => startExample(example, piece));
      const cover = new Image(384, 240);
      cover.alt = example.headline.replace(/\s+/g, ' ') + ' · ';
      cover.src = './examples/' + piece.slug + '.webp';
      button.prepend(cover);
      choices.append(button);
    }
  }
  $('restore-layout').hidden = !draft;
  $('study-tip').textContent = draft
    ? 'Your own layout stays here until you leave or reload this page.'
    : 'Each example has three sizes. You can return to your layout here while this page stays open.';
  studyDialog.showModal();
  studyDialog.scrollTop = 0;
  playback();
};
$('restore-layout').onclick = () => {
  openLayout(draft);
  draft = null;
};
studyDialog.addEventListener('close', playback);

// Start from the artist's suggested area. Find space measures the current
// image after the viewer has changed the drawing, type or framing.
function suggested() {
  const zone = drawing.safeZone.toLowerCase();
  if (format === 'phone' && /portrait/.test(zone)) return 0;
  if (/quiet centre/.test(zone)) return 4;
  if (/lower right|right third and bottom/.test(zone)) return 8;
  if (/lower left|below the inbound/.test(zone)) return 6;
  if (/upper right/.test(zone)) return 2;
  if (/^left third|^left quarter$|^the left margin|^the dark body/.test(zone) && format === 'wide') return 3;
  return 0;
}
function chooseSpot(index, measured = false) {
  manual = true;
  spot = index;
  arrange(title, spot);
  updatePosition(measured);
  remember();
}
function updatePosition(measured) {
  if (!drawing) return;
  spotControls.forEach((b, i) => {
    press(b, spot === i);
    b.tabIndex = spot === i ? 0 : -1;
  });
  $('suggestion').textContent = measured ? spots[spot] + ' has the least overlap in this frame.' :
    !shown ? 'Show the headline to check its position.' :
    separate.checked ? formats[format].join(' × ') + ' · ' + spots[spot] :
    'Suggested area · ' + drawing.safeZone.replace(/;.*$/, '');
}
function exportLabel() {
  const include = $('include');
  include.disabled = !shown || !text.value.trim();
  if (include.disabled) include.checked = false;
  $('description').textContent = separate.checked ?
    (include.checked ? 'Three sizes with your headline in one page.' : 'Three sizes in one page without a headline.') :
    include.checked ? 'Offline page with your drawing and headline.' :
    'Offline animation with your look and framing.';
}
$('include').onchange = () => {
  exportLabel();
  remember();
};

function typography() {
  const scale = Number($('scale').value);
  document.querySelector('output').value = scale + '%';
  title.hidden = !shown;
  setHeadline(title, { text: text.value, font: $('font').value, spot: spot ?? 0, scale }, values?.invert);
  press($('toggle'), shown);
  $('strike').toggleAttribute('hidden', shown);
  $('find').disabled = !ready || !shown || !text.value.trim();
  updatePosition(false);
  exportLabel();
  remember();
}

for (const [i, name] of spots.entries()) {
  const b = collectionButton('', () => {
    if (!shown) { shown = true; typography(); }
    chooseSpot(i);
  });
  b.title = name;
  b.setAttribute('aria-label', name);
  b.addEventListener('keydown', e => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: -3, ArrowDown: 3 }[e.key];
    if (!Number.isInteger(step)) return;
    e.preventDefault();
    const next = spotControls[(i + 9 + step) % 9];
    next.click();
    next.focus();
  });
  $('positions').append(b);
  spotControls.push(b);
}
$('find').onclick = () => {
  const canvas = frame.contentDocument.getElementById('canvas');
  chooseSpot(findSpace(canvas, title, suggested()), true);
};
$('toggle').onclick = () => { shown = !shown; typography(); };
for (const id of ['font', 'scale', 'headline']) {
  $(id).oninput = () => { shown = true; typography(); };
}

// Use the published script, replacing only its settings. Clicks capture
// the current drawing and type before the network request starts.
$('download').onclick = async () => {
  const slug = drawing.slug;
  const settings = JSON.stringify(values).replace(/</g, '\\u003c');
  const heading = $('include').checked ? title.cloneNode(true) : null;
  const snapshots = captureFrames();
  $('download').disabled = true;
  try {
    const response = await fetch('../downloads/' + slug + '.html');
    if (!response.ok) throw new Error('Download failed');
    const source = await response.text();
    const block = /window\.__LF_BAKED_VALUES__ = (\{.*\});/;
    const current = source.match(block);
    if (!current) throw new Error('Missing drawing');
    JSON.parse(current[1]);
    let html = source.replace(block, () => 'window.__LF_BAKED_VALUES__ = ' + settings + ';');
    if (heading || snapshots) html = withLayout(html, heading, snapshots);
    const link = document.createElement('a');
    link.download = slug + (heading ? '-layout' : '') + '.html';
    link.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  } catch {
    notify('Download failed. Try again or choose Baked HTML in the editor.');
  } finally {
    $('download').disabled = !ready;
  }
};

function enable(state) {
  ready = state;
  if (ready) seedFrames();
  separate.disabled = !ready;
  $('examples').disabled = !ready;
  for (const button of formatControls) button.disabled = !ready && separate.checked;
  stage.setAttribute('aria-busy', String(!ready));
  for (const name of ['share', 'download']) $(name).disabled = !ready;
  $('reset').disabled = !ready || !viewHash(pose, original);
  $('find').disabled = !ready || !shown || !text.value.trim();
}

function fail() {
  clearTimeout(pendingLoad);
  enable(false);
  $('failure').hidden = false;
  if (draft) $('examples').disabled = false;
  $('retry').focus({ preventScroll: true });
}

function show(piece, look, initialView = new URLSearchParams(), keepFrames = false) {
  drag.cancel();
  clearTimeout(pendingLoad);
  clearTimeout(pendingURL);
  const switched = drawing !== piece;
  if (switched && drawing && !keepFrames) {
    sharedFrame = undefined;
    // The new drawing supplies the cameras. Keep type edits for each size.
    for (const [name, saved] of frames) {
      frames.set(name, new URLSearchParams({ spot: saved.get('spot'), scale: saved.get('scale') }));
    }
  }
  pendingView = initialView;
  drawing = piece;
  preset = look;
  if (switched) {
    if (!manual) spot = suggested();
    setMode(touch.matches ? null : 'spin');
  }
  picker.value = piece.slug;
  $('group').textContent = piece.collection;
  document.title = piece.title + ' · Layout preview · Linefield';
  for (const button of lookControls) press(button, button.dataset.look === look);
  enable(false);
  values = null;
  $('failure').hidden = true;
  $('editor').href = '../pieces/' + piece.slug + '/';
  $('poster').src = '../thumbs/' + piece.slug + '.webp';
  $('poster').hidden = false;
  typography();
  const next = document.createElement('iframe');
  next.title = piece.title + ' preview';
  next.tabIndex = -1;
  next.setAttribute('aria-hidden', 'true');
  next.src = '../pieces/' + piece.slug + '/?preview=1' + (look === 'default' ? '' : '&preset=' + look);
  frame = next;
  next.addEventListener('load', () => {
    if (next !== frame) return;
    const doc = next.contentDocument, win = next.contentWindow;
    const canvas = doc?.getElementById('canvas');
    if (!canvas || !win.__LF_VALUES__) return fail();
    // Older drawings can restart themselves after the parent's preference
    // event. Reapply the host's pause after the child handles its own event.
    win.matchMedia(motion.media).addEventListener('change', () => {
      if (frame === next && (held || !visible || studyDialog.open)) playback();
    });
    const css = doc.createElement('style');
    css.textContent = '[data-lf-panel]{display:none!important}';
    doc.head.append(css);
    values = win.__LF_VALUES__;
    original = viewOf(values);
    for (const key of Object.keys(pose)) delete pose[key];
    Object.assign(pose, original);
    place(readView(initialView, original));
    setMode(mode);
    playback();
    const reveal = () => requestAnimationFrame(() => requestAnimationFrame(() => {
      if (frame !== next) return;
      clearTimeout(pendingLoad);
      $('poster').hidden = true;
      enable(true);
      typography();
    }));
    if (canvas.hasAttribute('data-pending')) canvas.addEventListener('linefield:ready', reveal, { once: true });
    else reveal();
  }, { once: true });
  $('ink').replaceChildren(next);
  pendingLoad = setTimeout(fail, 30000);
}

async function read(file) {
  const res = await fetch('../' + file + '.json');
  if (!res.ok) throw new Error(file);
  return res.json();
}

async function start() {
  playback();
  setFormat(format);
  try {
    const [pieces, collections] = await Promise.all([read('pieces'), read('collections')]);
    const byId = new Map(pieces.map(p => [p.slug, p]));
    for (const collection of collections) {
      const group = document.createElement('optgroup');
      group.label = collection.title;
      for (const slug of collection.slugs) {
        const p = byId.get(slug);
        group.append(new Option(p.title, slug));
        gallery.push({ ...p, collection: collection.title });
      }
      picker.append(group);
    }
    picker.firstElementChild.remove();
    picker.disabled = false;
    picker.onchange = () => show(gallery.find(p => p.slug === picker.value), 'default');
    for (const [id, direction] of [['prev', -1], ['next-drawing', 1]]) {
      $(id).onclick = () => show(gallery[(gallery.indexOf(drawing) + direction + gallery.length) % gallery.length], 'default');
    }
    for (const name of looks) {
      const button = collectionButton(name[0].toUpperCase() + name.slice(1), () => {
        if (name === preset) return;
        const change = ready ? new URLSearchParams(viewHash(pose, original).slice(1)) : pendingView;
        show(drawing, name, change);
      });
      button.dataset.look = name;
      $('looks').append(button);
      lookControls.push(button);
    }
    show(gallery.find(p => p.slug === query.get('piece')) || gallery[0], preset, fragment);
  } catch {
    fail();
  }
}
$('retry').onclick = () => {
  if (drawing) {
    picker.focus({ preventScroll: true });
    show(drawing, preset, pendingView);
  } else {
    // Leave the visitor's headline and type settings in place on a retry.
    $('failure').hidden = true;
    start();
  }
};
start();
