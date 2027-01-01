// A private sequence for one drawing. The generator and starting value
// match the published gallery captures in tools/deterministic.mjs. Start
// a fresh sequence when rebuilding a field, never on an animation tick.
export function createDrawingRandom() {
  let state = 12345;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
