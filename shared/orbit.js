// Stateless delta emitter: holds no pitch/yaw of its own. Each drag move
// calls onOrbit(dPitchRad, dYawRad) with the frame's delta only; the caller
// (a piece, via panel.setValue) owns where that delta lands, so the panel's
// Pitch/Yaw sliders and the rendered camera can never read two different
// numbers. onSettle fires once on pointerup, for the caller to persist the
// drag's final position without writing to localStorage on every move.
export function createOrbit({
  canvas,
  enabled = new URLSearchParams(location.search).get('preview') !== '1',
  sensitivity = 0.008,
  onOrbit = () => {},
  onSettle = () => {},
} = {}) {
  let activePointer = null;
  let lastX = 0, lastY = 0;

  function onDown(e) {
    if (e.defaultPrevented || e.button !== 0 || !e.isPrimary || activePointer !== null) return;
    activePointer = e.pointerId;
    lastX = e.clientX; lastY = e.clientY;
    canvas.setPointerCapture?.(e.pointerId);
  }
  function onMove(e) {
    if (activePointer !== e.pointerId) return;
    const dYaw = (e.clientX - lastX) * sensitivity;
    const dPitch = (e.clientY - lastY) * sensitivity;
    lastX = e.clientX; lastY = e.clientY;
    onOrbit(dPitch, dYaw);
  }
  function onUp(e) {
    if (activePointer !== e.pointerId) return;
    activePointer = null;
    if (canvas.hasPointerCapture?.(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    onSettle();
  }

  if (enabled) {
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('lostpointercapture', onUp);
  }

  return {
    destroy() {
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('lostpointercapture', onUp);
    },
  };
}
