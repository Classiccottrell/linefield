// Offsets belong to the composition, independently of the panel and the
// style preset. Store percentages of the viewport so a bake can be resized.
// Use the renderer's backing dimensions here (they can differ from CSS px).
export function frameOffset(values, width, height) {
  return {
    dx: width * (values.offsetX || 0) / 100,
    dy: height * (values.offsetY || 0) / 100,
  };
}

// The two renderers with precomputed pixel buffers can show the current
// frame under the pointer while they prepare the newly exposed area.
export function isReframing(canvas) {
  return canvas.hasAttribute('data-lf-moving');
}

export function presentFrame(ctx, image, values, origin) {
  const target = frameOffset(values, image.width, image.height);
  const dx = Math.round(target.dx - origin.dx), dy = Math.round(target.dy - origin.dy);
  if (dx || dy) {
    ctx.fillStyle = values.invert ? '#f2f2f4' : '#0a0a0d';
    ctx.fillRect(0, 0, image.width, image.height);
  }
  ctx.putImageData(image, dx, dy);
  return { dx, dy };
}

// A click on the featured drawing still opens its editor. Only claim a
// drag after a small motion threshold, and undo interrupted gestures.
export function bindDrag(surface, { enabled, values, place, settle, bounds }) {
  let start = null;
  let moved = false;
  surface.addEventListener('pointerdown', e => {
    if (start || !e.isPrimary || e.button !== 0) return;
    moved = false;
    if (!enabled(e)) return;
    // createOrbit listens on the same canvas after the position handler.
    e.preventDefault();
    surface.setPointerCapture(e.pointerId);
    surface.focus({ preventScroll: true, focusVisible: false });
    const { width, height } = bounds ? bounds() : surface.getBoundingClientRect();
    start = {
      id: e.pointerId, x: e.clientX, y: e.clientY, width, height,
      left: values.offsetX, top: values.offsetY,
    };
  });
  function move(e) {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (!moved && Math.hypot(dx, dy) < 3) return;
    moved = true;
    surface.toggleAttribute('data-lf-moving', true);
    place(start.left + 100 * dx / start.width, start.top + 100 * dy / start.height);
  }
  function finish(cancel) {
    if (!start) return;
    const origin = start;
    start = null;
    if (surface.hasPointerCapture(origin.id)) surface.releasePointerCapture(origin.id);
    if (!moved) return;
    surface.removeAttribute('data-lf-moving');
    if (cancel) place(origin.left, origin.top);
    settle(cancel);
  }
  surface.addEventListener('pointermove', move);
  surface.addEventListener('pointerup', e => {
    if (e.pointerId !== start?.id) return;
    move(e);
    finish(false);
  });
  for (const event of ['pointercancel', 'lostpointercapture']) {
    surface.addEventListener(event, e => { if (e.pointerId === start?.id) finish(true); });
  }
  surface.addEventListener('keydown', e => {
    if (start && e.key === 'Escape') {
      e.preventDefault();
      finish(true);
    }
  });
  surface.addEventListener('click', e => {
    if (moved && e.detail) e.preventDefault();
  });
  return { active: () => !!start, moved: () => moved, cancel: () => finish(true) };
}

// Plain previews and standalone backgrounds have no controls or gestures.
export function mountFraming({ canvas, values, setValue, persist, canOrbit }) {
  const dock = document.createElement('div');
  dock.className = 'lf-framing';
  dock.setAttribute('data-lf-panel', '');
  dock.setAttribute('role', 'group');
  dock.setAttribute('aria-label', 'Position the drawing');
  const moveIcon = '<svg viewBox="0 0 24 24"><path d="M12 2v20M2 12h20M9 5l3-3 3 3M5 9l-3 3 3 3M19 9l3 3-3 3M9 19l3 3 3-3"/></svg>';
  const orbitIcon = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="11" ry="6" transform="rotate(-32 12 12)"/></svg>';
  dock.innerHTML = (canOrbit ?
    '<button type="button" class="lf-orbit" title="Drag to rotate the view">' + orbitIcon + 'Orbit</button>' +
    '<button type="button" class="lf-move" title="Drag to move the composition">' + moveIcon + 'Move</button>' :
    '<span class="lf-move-hint">' + moveIcon + 'Drag to move</span>') +
    '<span class="lf-coordinates"></span>' +
    '<button type="button" class="lf-center" title="Reset position only (Home)" aria-label="Reset position">' +
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><path d="M12 2v6m0 8v6M2 12h6m8 0h6"/></svg>Center</button>';
  const hint = dock.querySelector('.lf-move-hint');
  const center = dock.querySelector('.lf-center');
  const coords = dock.querySelector('.lf-coordinates');
  const guides = document.createElement('div');
  guides.setAttribute('data-lf-panel', '');
  guides.setAttribute('aria-hidden', 'true');
  guides.className = 'lf-guides';
  guides.hidden = true;
  document.body.append(dock, guides);

  let orbit = canOrbit;
  canvas.tabIndex = 0;
  function setMode(next) {
    orbit = next;
    if (canOrbit) {
      dock.querySelector('.lf-orbit').setAttribute('aria-pressed', String(orbit));
      dock.querySelector('.lf-move').setAttribute('aria-pressed', String(!orbit));
    }
    canvas.setAttribute('aria-description', (orbit ? 'Drag to orbit.' : 'Drag to move.') +
      ' Use arrow keys to move, Shift for larger steps and Home to reset position.');
  }
  if (canOrbit) {
    dock.querySelector('.lf-orbit').onclick = () => setMode(true);
    dock.querySelector('.lf-move').onclick = () => setMode(false);
  }
  setMode(orbit);

  function update() {
    const { offsetX: x, offsetY: y } = values;
    center.disabled = !x && !y;
    const moving = isReframing(canvas);
    guides.hidden = !moving;
    if (hint) hint.hidden = moving;
    coords.hidden = !moving;
    if (moving) {
      coords.textContent = 'X ' + x.toFixed(1) + '%   Y ' + y.toFixed(1) + '%';
      guides.style.left = (50 + x) + '%';
      guides.style.top = (50 + y) + '%';
    }
  }
  const place = (x, y) => {
    if (values.offsetX !== x) setValue('offsetX', x, { persist: false });
    if (values.offsetY !== y) setValue('offsetY', y, { persist: false });
  };
  function recenter() {
    place(0, 0);
    persist();
    canvas.focus({ preventScroll: true });
  }
  center.onclick = recenter;
  const drag = bindDrag(canvas, {
    enabled: () => !orbit, values, place,
    settle(cancel) {
      if (!cancel) persist();
      update();
      // Even a final pointerup at the same coordinates must let a paused
      // renderer finish its full-resolution redraw.
      window.dispatchEvent(new Event('linefield:change'));
    },
  });
  canvas.addEventListener('dblclick', e => {
    if (!orbit && !drag.active() && !drag.moved() && e.button === 0) recenter();
  });
  canvas.addEventListener('keydown', e => {
    if (drag.active() || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Home') { e.preventDefault(); recenter(); return; }
    const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft');
    const dy = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp');
    if (!dx && !dy) return;
    e.preventDefault();
    const step = e.shiftKey ? 10 : 1;
    const rect = canvas.getBoundingClientRect();
    place(values.offsetX + 100 * step * dx / rect.width, values.offsetY + 100 * step * dy / rect.height);
    persist();
  });
  update();
  return { dock, update };
}
