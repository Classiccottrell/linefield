// Clamp long frames after a tab switch or GC stall.
const ANIM_DT_CLAMP_SECONDS = 0.1;

// The visibility pause is independent of the viewer's choice. A hidden
// tab must not silently restart a paused editor when it regains focus.
export function createLoop({ onFrame, speed = 1 }) {
  const preference = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let paused = preference?.matches ?? false;
  let held = false;
  let running = false;
  let lastTime = 0;
  let elapsed = 0;
  let rafId = null;
  let currentSpeed = speed;

  function cancel() {
    if (rafId !== null) cancelAnimationFrame(rafId);
    rafId = null;
    lastTime = 0;
  }
  function queue() {
    if (rafId !== null || !running || globalThis.document?.hidden) return;
    rafId = requestAnimationFrame(tick);
  }
  function tick(now) {
    rafId = null;
    if (!running || globalThis.document?.hidden) return;
    if (paused) {
      // A slider or resize can request a frame at the frozen time. No
      // animation frame remains scheduled while the viewer is idle.
      onFrame(0, elapsed, true);
      return;
    }
    const rawDt = lastTime ? (now - lastTime) / 1000 : 0;
    const dt = Math.min(Math.max(rawDt, 0), ANIM_DT_CLAMP_SECONDS) * currentSpeed;
    lastTime = now;
    elapsed += dt;
    onFrame(dt, elapsed, false);
    queue();
  }
  function refresh() {
    if (paused) queue();
  }
  function play() {
    if (!paused) return;
    paused = false;
    lastTime = 0;
    queue();
  }
  function pause() {
    paused = true;
    cancel();
    // An eager Pause (before the first callback) still needs a picture.
    if (!elapsed) queue();
  }
  // A pause from a person or a parent page lasts until that owner plays.
  // An OS preference change must never restart a held canvas.
  function hold() { held = true; pause(); }
  function resume() { held = false; play(); }
  function syncPreference() {
    if (held) return;
    if (preference.matches) {
      pause();
      refresh();
    } else play();
  }
  function visibility() {
    if (document.hidden) cancel();
    else queue();
  }
  function listen(method) {
    globalThis.document?.[method]('visibilitychange', visibility);
    globalThis[method]?.('linefield:play', resume);
    globalThis[method]?.('linefield:pause', hold);
    globalThis[method]?.('linefield:change', refresh);
    globalThis[method]?.('resize', refresh);
    preference?.[method]('change', syncPreference);
  }
  return {
    start() {
      if (running) return;
      running = true;
      listen('addEventListener');
      queue();
    },
    stop() {
      running = false;
      cancel();
      listen('removeEventListener');
    },
    setSpeed(n) { currentSpeed = n; },
    get isRunning() { return running; },
  };
}
