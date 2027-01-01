// Each size has a position on the 3 × 3 grid, a type size in percent,
// x and y offsets in percent, then optional yaw, pitch and rotation.
// A layout shares the words, typeface and preset across sizes.
export const examples = [
  {
    slug: 'grain-mask', headline: 'Cut to\nshape', font: 'mixed', preset: 'neon',
    wide: [6, 145, 20, -10, -9, 0, 341], square: [8, 110, -12, -14, 9, -5, 336], phone: [8, 140, 1, -15, 13, -8, 334],
  },
  {
    slug: 'fog-bank', headline: 'Where the\nridge ends', font: 'mixed', preset: 'ink',
    wide: [0, 115, 11, 12, -14, 7, 345], square: [0, 95, 6, 16, -8, 8, 342], phone: [0, 110, -1, 11, 8, 3, 347],
  },
  {
    slug: 'vent-plume', headline: 'Upwelling', font: 'serif', preset: 'default',
    wide: [3, 120, 21, 3, 22, -5, 356], square: [7, 105, 2, -18, 9, 1, 353], phone: [7, 110, 0, -11, 12, -10, 349],
  },
  {
    slug: 'old-road', headline: 'Past the\nlast house', font: 'mixed', preset: 'default',
    wide: [0, 110, 0, 11], square: [0, 80, 0, 10], phone: [0, 105, 0, 6],
  },
  {
    slug: 'thunderhead', headline: 'Pressure\ndrop', font: 'sans', preset: 'neon',
    wide: [3, 125, 20, 2, 21, 4, 357], square: [0, 100, 12, 9, -28, 14, 7], phone: [0, 115, 3, 14, 17, 8, 355],
  },
  {
    slug: 'wireframe-lattice', headline: 'Soft\nstructure', font: 'sans', preset: 'default',
    wide: [0, 120, 14, 5, -32, 39, 344], square: [6, 105, 4, -14, -44, 35, 15], phone: [6, 120, 1, -12, -38, 34, 342],
  },
  {
    slug: 'beacons', headline: 'Night watch', font: 'sans', preset: 'neon',
    wide: [7, 125, 0, -5], square: [1, 100, 0, 5], phone: [0, 105, 0, 3],
  },
  {
    slug: 'marine-snow', headline: 'After\nsunlight', font: 'mixed', preset: 'neon',
    wide: [6, 135, 16, -1, -21, 12, 4], square: [6, 100, 13, -8, -10, 7, 4], phone: [6, 115, 1, -14, 16, -9, 9],
  },
  {
    slug: 'siphonophore', headline: 'A colony\nof one', font: 'serif', preset: 'ink',
    wide: [2, 130, -21, 4, 16, 1, 12], square: [2, 85, -10, 14, 17, 11, 6], phone: [0, 120, 1, 10, 7, 13, 352],
  },
  {
    slug: 'globe', headline: 'A small\nworld', font: 'mixed', preset: 'default',
    wide: [5, 95, -22, 0, -8, 46, 8], square: [6, 95, 14, -15, 2, -4, 14], phone: [7, 120, 0, -14, 2, -18, 345],
  },
];

export function exampleFrame([spot, scale, x, y, yaw, pitch, angle]) {
  const view = new URLSearchParams({ spot, scale, position: [x, y].join(',') });
  if (yaw !== undefined) view.set('spin', [yaw, pitch].join(','));
  if (angle !== undefined) view.set('angle', angle);
  return view;
}
