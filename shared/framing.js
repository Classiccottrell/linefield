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

// @linefield editor-only
// The same drag drives the featured picture and the editor. Take the
// angle from the start of the gesture so it never depends on event rate.
function wrapDegrees(deg, low) {
  return ((Math.round(deg) - low) % 360 + 360) % 360 + low;
}

export function bindDrag(surface, { mode, values, apply, settle, bounds }) {
  let start = null;
  let moved = false;
  surface.addEventListener('pointerdown', e => {
    if (start || !e.isPrimary || e.button !== 0) return;
    moved = false;
    const action = mode(e);
    if (!action) return;
    e.preventDefault();
    surface.setPointerCapture(e.pointerId);
    surface.focus({ preventScroll: true, focusVisible: false });
    const { width, height } = bounds ? bounds() : surface.getBoundingClientRect();
    const move = action === 'move';
    const spin = !move && !e.shiftKey && Number.isFinite(values.rotY);
    const { offsetX, offsetY, rotX, rotY, rotZ, angle } = values;
    let pose;
    if (move) pose = { offsetX, offsetY };
    else if (spin) pose = Number.isFinite(rotX) ? { rotX, rotY } : { rotY };
    else pose = Number.isFinite(rotZ) ? { rotZ } : { angle };
    start = {
      id: e.pointerId, touch: e.pointerType === 'touch', x: e.clientX, y: e.clientY,
      width, height, move, spin, pose,
    };
  });
  function move(e) {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (!moved && Math.hypot(dx, dy) < 3) return;
    moved = true;
    const { pose, width, height } = start;
    if (start.move) {
      surface.toggleAttribute('data-lf-moving', true);
      const pct = n => Number(Math.max(-50, Math.min(50, n)).toFixed(2));
      apply({ offsetX: pct(pose.offsetX + 100 * dx / width), offsetY: pct(pose.offsetY + 100 * dy / height) });
    } else {
      surface.setAttribute('data-lf-turning', start.spin ? 'spin' : 'roll');
      // One long sweep or several short ones can carry a turn past ±180°.
      const delta = dx * 360 / Math.min(1100, Math.max(410, width));
      if (start.spin) {
        const patch = { rotY: wrapDegrees(pose.rotY + delta, -180) };
        if (Number.isFinite(pose.rotX)) {
          // Ignore a small amount of hand jitter on a sideways sweep.
          const pitch = Math.abs(dy) <= 4 && Math.abs(dx) >= 12 ? 0 : dy;
          const tilt = pose.rotX + pitch * 180 / Math.min(850, Math.max(325, height));
          patch.rotX = Math.max(-90, Math.min(90, Math.round(tilt)));
        }
        apply(patch);
      } else if ('rotZ' in pose) apply({ rotZ: wrapDegrees(pose.rotZ + delta, -180) });
      else apply({ angle: wrapDegrees(pose.angle + delta, 0) });
    }
  }
  function finish(cancel) {
    if (!start) return;
    const origin = start;
    start = null;
    if (surface.hasPointerCapture(origin.id)) surface.releasePointerCapture(origin.id);
    if (!moved) return;
    surface.removeAttribute('data-lf-moving');
    surface.removeAttribute('data-lf-turning');
    if (cancel) apply(origin.pose);
    settle(cancel);
  }
  // A quick release can start a native fling even on a fixed canvas.
  // It swallows the next tap on Front or Done. Only claim a single
  // touch when this surface has actually taken the drag.
  surface.addEventListener('touchmove', e => {
    if (start?.touch && e.touches.length === 1 && e.cancelable) e.preventDefault();
  }, { passive: false });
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

// Plain previews and standalone backgrounds have no editor chrome.
export function mountFraming({ canvas, values, defaults, setValue, persist }) {
  const spatial = Number.isFinite(values.rotY);
  const tilts = Number.isFinite(values.rotX);
  const dock = document.createElement('div');
  dock.className = 'lf-framing';
  dock.setAttribute('data-lf-panel', '');
  dock.setAttribute('role', 'group');
  dock.setAttribute('aria-label', 'Turn or move the drawing');
  const spinTip = tilts ? 'Drag sideways to spin, up or down to tilt. Shift-drag to adjust Angle.'
    : spatial ? 'Drag sideways to turn the globe on its axis.' : 'Drag sideways to spin around the centre.';
  dock.innerHTML =
    '<button type="button" class="lf-orbit" title="' + spinTip + '">' +
    '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="12" rx="5" ry="10"/><path d="M16 7c4 1 6 2.7 6 5 0 3-4.5 5-10 5S2 15 2 12c0-1.4 1.1-2.7 3-3.6M2 7l3.6.9L5 11.5"/></svg>Spin</button>' +
    '<button type="button" class="lf-move" title="Drag to move the composition">' +
    '<svg viewBox="0 0 24 24"><path d="M12 2v20M2 12h20M9 5l3-3 3 3M5 9l-3 3 3 3M19 9l3 3-3 3M9 19l3 3 3-3"/></svg>Move</button>' +
    '<span class="lf-coordinates"></span>' +
    '<button type="button" class="lf-front" title="Return to the starting angle">' +
    '<svg viewBox="0 0 24 24"><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/></svg>Front</button>' +
    '<button type="button" class="lf-center" title="Reset position only">' +
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><path d="M12 2v6m0 8v6M2 12h6m8 0h6"/></svg>Center</button>';
  const spin = dock.querySelector('.lf-orbit');
  const move = dock.querySelector('.lf-move');
  const front = dock.querySelector('.lf-front');
  const center = dock.querySelector('.lf-center');
  const coords = dock.querySelector('.lf-coordinates');
  const guides = document.createElement('div');
  guides.setAttribute('data-lf-panel', '');
  guides.setAttribute('aria-hidden', 'true');
  guides.className = 'lf-guides';
  guides.hidden = true;
  document.body.append(dock, guides);
  const angles = Number.isFinite(values.rotZ) ? ['rotZ']
    : ['rotX', 'rotY', 'angle'].filter(key => Number.isFinite(defaults[key]));
  const home = {};
  // A preset may have an authored in-plane angle or camera of its own.
  function setHome(reference) {
    for (const key of angles) home[key] = reference[key];
  }
  setHome(defaults);
  let mode = 'spin';
  canvas.tabIndex = 0;
  function setMode(next) {
    mode = next;
    spin.setAttribute('aria-pressed', String(mode === 'spin'));
    move.setAttribute('aria-pressed', String(mode === 'move'));
    const action = mode === 'spin' ? spinTip : 'Drag to move.';
    canvas.setAttribute('aria-description', action + ' Use arrows for small changes, Shift for larger steps, or Home to reset.');
  }
  spin.onclick = () => setMode('spin');
  move.onclick = () => setMode('move');
  setMode(mode);

  function update() {
    const { offsetX: x, offsetY: y, rotX, rotY, angle } = values;
    center.disabled = !x && !y;
    front.disabled = angles.every(key => home[key] === values[key]);
    const moving = isReframing(canvas);
    const turning = canvas.getAttribute('data-lf-turning');
    guides.hidden = !moving;
    coords.hidden = !(moving || turning);
    if (moving) {
      coords.textContent = 'X ' + x.toFixed(1) + '%   Y ' + y.toFixed(1) + '%';
      guides.style.left = (50 + x) + '%';
      guides.style.top = (50 + y) + '%';
    } else if (turning) {
      coords.textContent = turning === 'spin'
        ? 'Spin ' + rotY + '°' + (tilts ? '   Tilt ' + rotX + '°' : '')
        : Number.isFinite(values.rotZ) ? 'Spin ' + values.rotZ + '°' : 'Angle ' + angle + '°';
    }
  }
  function apply(patch) {
    for (const [key, value] of Object.entries(patch)) {
      if (values[key] !== value) setValue(key, value, { persist: false });
    }
    update();
  }
  function reset(turn) {
    apply(turn ? home : { offsetX: 0, offsetY: 0 });
    persist();
    canvas.focus({ preventScroll: true });
  }
  front.onclick = () => reset(true);
  center.onclick = () => reset(false);
  const drag = bindDrag(canvas, {
    mode: () => mode, values, apply,
    settle(cancel) {
      if (!cancel) persist();
      update();
      window.dispatchEvent(new Event('linefield:change'));
    },
  });
  canvas.addEventListener('dblclick', e => {
    if (!drag.active() && !drag.moved() && e.button === 0) reset(mode === 'spin');
  });
  canvas.addEventListener('keydown', e => {
    if (drag.active() || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Home') { e.preventDefault(); reset(mode === 'spin'); return; }
    const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft');
    const dy = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp');
    if (!dx && !dy) return;
    e.preventDefault();
    const step = e.shiftKey ? 10 : 1;
    if (mode === 'move') {
      const rect = canvas.getBoundingClientRect();
      apply({ offsetX: values.offsetX + 100 * step * dx / rect.width,
        offsetY: values.offsetY + 100 * step * dy / rect.height });
    } else if (spatial) {
      const patch = { rotY: wrapDegrees(values.rotY + step * (tilts ? dx : dx - dy), -180) };
      if (tilts) patch.rotX = values.rotX + step * dy;
      apply(patch);
    } else if (Number.isFinite(values.rotZ)) {
      apply({ rotZ: wrapDegrees(values.rotZ + step * (dx - dy), -180) });
    } else apply({ angle: wrapDegrees(values.angle + step * (dx - dy), 0) });
    persist();
  });
  update();
  return { dock, update, setHome, home };
}
