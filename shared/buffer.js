import { frameOffset } from './framing.js';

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
