import { createPointer } from '../shared/pointer.js';

const clampStrength = (value) => Math.max(0, Math.min(1.5, Number(value) || 0));
const clampLife = (value) => Math.max(300, Math.min(2400, Number(value) || 0));
const clampStrands = (value) => Math.max(1, Math.min(5, Math.round(Number(value) || 0)));

export function createWake({
  target,
  color = 'rgba(255,255,255,.72)',
  strength = 0.65,
  enabled = false,
  respectReducedMotion = true,
  life = 900,
  strands = 3,
  pulse: pulseEnabled = true,
} = {}) {
  if (!(target instanceof HTMLCanvasElement)) {
    throw new TypeError('Wake target must be a canvas element');
  }

  const overlay = document.createElement('canvas');
  const context = overlay.getContext('2d');
  const pointer = createPointer({ canvas: target });
  const points = [];
  const motion = respectReducedMotion ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  let requested = Boolean(enabled), active = false;
  let amount = clampStrength(strength);
  let lifeMs = clampLife(life);
  let strandCount = clampStrands(strands);
  let pulseOn = Boolean(pulseEnabled);
  let destroyed = false;
  let frame = 0;
  let pulse = null;
  let pulsed = false;
  let lastMove = 0;
  // Tracks the pointer's own last-seeded position, independent of the
  // `points` history array's lifecycle. `points` empties out as marks fully
  // decay; falling back to it for "did the pointer move" (via `points.at(-1)`
  // being undefined) reads a stationary pointer as an infinite jump the
  // instant history clears, re-seeding a fresh mark every ~900ms with zero
  // motion. `lastSeed` persists across that emptying so a still pointer
  // never seeds again until it actually moves.
  let lastSeed = null;

  overlay.dataset.lfWake = '';
  // The drawing is labelled by its host. The trail is purely decorative.
  overlay.setAttribute('aria-hidden', 'true');
  Object.assign(overlay.style, {
    position: 'fixed', pointerEvents: 'none', zIndex: '10',
  });
  document.body.append(overlay);

  function clear() {
    context.clearRect(0, 0, overlay.width, overlay.height);
  }

  function reset() {
    points.length = 0;
    pulse = null;
    pulsed = false;
    lastSeed = null;
    clear();
  }

  function align() {
    const rect = target.getBoundingClientRect();
    Object.assign(overlay.style, {
      left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px`,
    });
    return rect;
  }

  function resize() {
    const rect = align();
    const ratio = devicePixelRatio || 1;
    overlay.width = Math.max(1, Math.round(rect.width * ratio));
    overlay.height = Math.max(1, Math.round(rect.height * ratio));
    reset();
  }

  function drawStrand(offset, now, speed, ratio) {
    if (points.length < 2) return;
    const energy = Math.min(1, speed / 240);
    const width = (2 + Math.min(19, speed * 0.012)) * amount * ratio;
    const weight = Math.max(0.8, amount * (1.9 - Math.abs(offset) * 0.28)) * ratio;
    const opacity = (0.88 - Math.abs(offset) * 0.16) * (0.68 + energy * 0.32);
    let a, b, x, y;
    context.strokeStyle = color;
    context.lineCap = 'round';
    // Each part fades at its own age. A long sweep no longer inherits the
    // opacity of its oldest point and disappears right under the pointer.
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const px = p.x + p.nx * offset * width;
      const py = p.y + p.ny * offset * width;
      if (i) {
        const life = Math.max(0, 1 - (now - p.t) / lifeMs);
        context.globalAlpha = opacity * life;
        context.lineWidth = weight * (0.55 + 0.45 * life);
        context.beginPath();
        context.moveTo(a, b);
        a = i === points.length - 1 ? px : (x + px) / 2;
        b = i === points.length - 1 ? py : (y + py) / 2;
        context.quadraticCurveTo(x, y, a, b);
        context.stroke();
      } else { a = px; b = py; }
      x = px;
      y = py;
    }
  }

  function draw(now) {
    clear();
    if (!active || !amount) return;
    const ratio = devicePixelRatio || 1;
    const speed = Math.hypot(
      pointer.vx * overlay.width / Math.max(target.width, 1),
      pointer.vy * overlay.height / Math.max(target.height, 1),
    ) / ratio;
    for (let i = 0; i < strandCount; i++) drawStrand(i - (strandCount - 1) / 2, now, speed, ratio);
    if (points.length === 1) {
      const point = points[0];
      const age = Math.max(0, 1 - (now - point.t) / lifeMs);
      if (age > 0) {
        context.beginPath();
        context.arc(point.x, point.y, 8 * amount * ratio, 0, Math.PI * 2);
        context.globalAlpha = age * 0.35;
        context.fillStyle = color;
        context.fill();
      }
    }
    if (pulse) {
      const age = now - pulse.t;
      if (age < 480) {
        context.beginPath();
        context.arc(pulse.x, pulse.y, (4 + age * 0.045) * amount * ratio, 0, Math.PI * 2);
        context.globalAlpha = (1 - age / 480) * 0.3;
        context.strokeStyle = color;
        context.lineWidth = Math.max(1, amount) * ratio;
        context.stroke();
      } else pulse = null;
    }
    context.globalAlpha = 1;
  }

  function tick() {
    if (destroyed || !active) return;
    pointer.step();
    const now = performance.now();
    if (active && amount && pointer.active) {
      const x = pointer.x * overlay.width / Math.max(target.width, 1);
      const y = pointer.y * overlay.height / Math.max(target.height, 1);
      const previous = points.at(-1);
      const distance = lastSeed ? Math.hypot(x - lastSeed.x, y - lastSeed.y) : Infinity;
      if (distance >= 3 * (devicePixelRatio || 1)) {
        const dx = x - (previous?.x ?? x);
        const dy = y - (previous?.y ?? y);
        const length = Math.hypot(dx, dy) || 1;
        points.push({ x, y, nx: -dy / length, ny: dx / length, t: now });
        // Cap scales with life so a longer trail isn't truncated by history
        // length before its own age-based fade would have removed it.
        const cap = Math.round(32 * (lifeMs / 900));
        if (points.length > cap) points.shift();
        lastSeed = { x, y };
        lastMove = now;
        pulse = null;
        pulsed = false;
      }
    }
    while (points[0] && now - points[0].t > lifeMs) points.shift();
    if (pulseOn && active && amount && !pulse && !pulsed && points.length >= 6 && now - lastMove >= 180) {
      const point = points.at(-1);
      pulse = { x: point.x, y: point.y, t: now };
      pulsed = true;
    }
    draw(now);
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    if (destroyed) return;
    active = requested && amount > 0 && !motion?.matches && !document.hidden;
    if (!active) {
      cancelAnimationFrame(frame);
      frame = 0;
      reset();
    } else if (!frame) frame = requestAnimationFrame(tick);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(target);
  window.addEventListener('resize', resize);
  window.addEventListener('scroll', align, true);
  motion?.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  resize();
  sync();

  return {
    setEnabled(value) {
      if (destroyed) return;
      requested = Boolean(value);
      sync();
    },
    setStrength(value) {
      if (destroyed) return;
      amount = clampStrength(value);
      sync();
    },
    setLife(value) {
      if (destroyed) return;
      lifeMs = clampLife(value);
    },
    setStrands(value) {
      if (destroyed) return;
      strandCount = clampStrands(value);
    },
    setPulse(value) {
      if (destroyed) return;
      pulseOn = Boolean(value);
      if (!pulseOn) { pulse = null; pulsed = false; }
    },
    setColor(value) {
      if (destroyed) return;
      color = String(value);
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      motion?.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', align, true);
      pointer.destroy();
      overlay.remove();
    },
  };
}
