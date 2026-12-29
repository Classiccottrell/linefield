// The stored pose is relative to the artist's starting view. Work in units
// of the drawing, before its final scale, in-plane rotation and placement.
// X points right, Y down and positive Z comes towards the viewer.
export function turnView(values) {
  const yaw = (values.rotY || 0) * Math.PI / 180;
  const pitch = (values.rotX || 0) * Math.PI / 180;
  const active = !!(yaw || pitch);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);

  function point(x, y, z, px = 0, py = 0) {
    if (!active) return [x, y];
    const u = x - px, v = y - py;
    return [px + c * u + s * z, py + cp * v + sp * (c * z - s * u)];
  }

  // For perspective lenses, rotate before the perspective division.
  function space(x, y, z) {
    const d = c * z - s * x;
    return [c * x + s * z, cp * y + sp * d, cp * d - sp * y];
  }

  return { active, c, s, cp, sp, yaw, pitch, point, space };
}
