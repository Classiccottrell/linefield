// The gallery and layout both hand a temporary camera to the editor.
// A patch may touch only axes that are present on the chosen drawing.
const axes = {
  position: ['offsetX', 'offsetY'], spin: ['rotY', 'rotX'],
  roll: ['rotZ'], angle: ['angle'],
};
const clamp = (n, limit) => Math.max(-limit, Math.min(limit, n));

export function viewOf(values) {
  const view = {};
  for (const name of Object.values(axes).flat()) {
    if (Number.isFinite(values[name])) view[name] = values[name];
  }
  return view;
}

export function readView(params, original) {
  const patch = {};
  for (const [name, keys] of Object.entries(axes)) {
    const fields = keys.filter(key => key in original);
    const parts = params.get(name)?.split(',');
    if (!fields.length || fields.length !== parts?.length ||
        !parts.every(str => /^-?\d{1,3}(?:\.\d{1,2})?$/.test(str))) continue;
    fields.forEach((key, i) => {
      const n = Number(parts[i]);
      if (name === 'position') patch[key] = clamp(n, 50);
      else if (name === 'angle') patch[key] = Math.max(0, Math.min(360, Math.round(n)));
      else patch[key] = clamp(Math.round(n), key === 'rotX' ? 90 : 180);
    });
  }
  return patch;
}

export function viewHash(view, original = {}) {
  const changes = [];
  for (const [name, keys] of Object.entries(axes)) {
    const fields = keys.filter(key => Number.isFinite(view[key]));
    if (fields.some(key => view[key] !== original[key])) {
      changes.push(name + '=' + fields.map(key => view[key]).join(','));
    }
  }
  return changes.length ? '#' + changes.join('&') : '';
}

// A horizontal sweep has the same direction on a keyboard and a pointer.
// Return nothing for unrelated keys so native navigation keeps working.
export function keyView(event, mode, view, original, width, height) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
  if (event.key === 'Home') return { ...original };
  const dx = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft');
  const dy = Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp');
  if (!dx && !dy) return;
  const step = event.shiftKey ? 10 : 1;
  if (mode === 'move') {
    const pct = n => Number(clamp(n, 50).toFixed(2));
    return { offsetX: pct(view.offsetX + step * 100 * dx / width),
      offsetY: pct(view.offsetY + step * 100 * dy / height) };
  }
  const turn = (n, min = -180) => ((n - min) % 360 + 360) % 360 + min;
  if ('rotX' in view) return { rotY: turn(view.rotY + dx * step), rotX: clamp(view.rotX + dy * step, 90) };
  const key = 'rotY' in view ? 'rotY' : 'rotZ' in view ? 'rotZ' : 'angle';
  return { [key]: turn(view[key] + (dx - dy) * step, key === 'angle' ? 0 : -180) };
}

// Save the difference from the preset. Switching looks can then supply
// its own camera for any size that the designer left alone.
export function frameParams({ view, spot, scale }, original) {
  const params = new URLSearchParams(viewHash(view, original).slice(1));
  params.set('spot', spot);
  params.set('scale', scale);
  return params;
}

export function readFrame(params, original, fallback) {
  if (!params) return fallback;
  const scale = Number(params.get('scale'));
  const spot = params.get('spot');
  return {
    view: { ...original, ...readView(params, original) },
    scale: scale >= 50 && scale <= 165 && scale % 5 === 0 ? scale : fallback.scale,
    spot: /^[0-8]$/.test(spot) ? Number(spot) : fallback.spot,
  };
}
