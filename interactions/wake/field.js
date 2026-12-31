import { createCurrentWake } from '../current-wake.js';

// The preview takes the place of an object on the page. It contributes a
// resting point and the cursor. All motion and colour come from the actual
// baked drawing. A Forma page has its own publisher and needs no preview.
export function mountWakeField(win, makeWake, settings, onChange = () => {}) {
  const current = win.__pageCurrent__;
  if (current?.version !== 1 || !current.has('linefield')) throw new Error('Expected a Linefield drawing');
  const owner = current.join('wake-preview');
  const cursor = { mode: 'wake', strength: settings.strength, reach: settings.reach };
  const body = { x: 0, y: 0, r: 1, form: 'solid', disperse: 0 };
  const layer = makeWake({ host: win.document.body, current, cursor });
  const motion = win.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = false, disposed = false, frame = 0, last;
  function size() {
    const funnel = settings.slug === 'funnel';
    const size = Math.min(win.innerWidth, win.innerHeight);
    body.x = win.innerWidth * 0.52;
    body.y = win.innerHeight * 0.5 - (funnel ? size * 0.33 : 0);
    body.r = funnel ? 1 : size * 0.105;
    layer.reset();
  }
  function change(values) {
    Object.assign(settings, values);
    cursor.mode = settings.enabled ? 'wake' : 'off';
    cursor.strength = settings.strength;
    cursor.reach = settings.reach;
    if (!settings.enabled || !cursor.strength) layer.reset();
  }
  function draw(now) {
    if (disposed || paused || motion.matches || win.document.hidden) return;
    layer.step(last === undefined ? 0 : (now - last) / 1000);
    last = now;
    frame = win.requestAnimationFrame(draw);
  }
  function sync() {
    win.cancelAnimationFrame(frame);
    last = undefined;
    layer.reset();
    win.dispatchEvent(new win.Event(paused || motion.matches ? 'linefield:pause' : 'linefield:play'));
    if (!paused && !motion.matches && !win.document.hidden) frame = win.requestAnimationFrame(draw);
    onChange(paused || motion.matches, motion.matches);
  }
  function toggle() {
    if (disposed || motion.matches) return;
    paused = !paused;
    sync();
  }
  function key(event) {
    if (event.code !== 'Space' || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    toggle();
  }
  function leave(e) {
    if (!e.persisted) destroy();
  }
  function destroy() {
    if (disposed) return;
    disposed = true;
    win.cancelAnimationFrame(frame);
    motion.removeEventListener('change', sync);
    win.removeEventListener('resize', size);
    win.removeEventListener('keydown', key);
    win.removeEventListener('pagehide', leave);
    win.document.removeEventListener('visibilitychange', sync);
    layer.destroy();
    owner.leave();
  }
  size();
  change(settings);
  owner.publish('body', body);
  owner.publish('cursor', cursor);
  win.document.getElementById('canvas').style.touchAction = 'pinch-zoom';
  win.addEventListener('pagehide', leave);
  win.addEventListener('keydown', key);
  win.addEventListener('resize', size);
  motion.addEventListener('change', sync);
  win.document.addEventListener('visibilitychange', sync);
  sync();
  return { change, toggle, destroy };
}

// Serialize only the two self-contained functions used by this view. The
// gallery's original downloads, thumbnails and drawing scripts stay intact.
export function withWake(bake, settings) {
  const end = bake.lastIndexOf('</body>');
  if (end < 0 || !bake.includes('window.__LF_BAKED_VALUES__') || !bake.includes('__pageCurrent__')) {
    throw new Error('Expected a shared Linefield page');
  }
  const data = JSON.stringify(settings).replace(/</g, '\\u003c');
  const script = '<script>\n(' + mountWakeField.toString() + ')(window, ' +
    createCurrentWake.toString() + ', ' + data + ');\n</script>\n';
  return bake.slice(0, end) + script + bake.slice(end);
}
