// All drawing checks use the same strict, optional list of slugs.
export function select(items, args = process.argv.slice(2), key = item => item.slug ?? item) {
  if (!args.length) return items;
  const remaining = new Set(args);
  const subset = items.filter(item => remaining.delete(key(item)));
  if (remaining.size) throw new Error('Unknown drawing: ' + [...remaining].join(', '));
  return subset;
}

// Prefer a direct edit. For a renderer change, exercise a particle field,
// a 3D drawing and the grain renderer (or a 2D drawing on older galleries).
export function affected(paths, slugs) {
  const changed = new Set();
  let gallery = false, layout = false, wake = false, shared = !paths;
  for (const path of paths ?? []) {
    const drawing = path.match(/^(?:pieces\/([^/]+)\/|(?:thumbs|stills|downloads)\/([^.]+)\.(?:png|webp|html)$)/);
    if (drawing) {
      const slug = drawing[1] || drawing[2];
      if (slugs.includes(slug)) changed.add(slug);
      else shared = true;
    } else if (/^(?:index\.html$|pieces\.json$|collections\.json$|home\/|tools\/templates\/)/.test(path)) {
      gallery = true;
    } else if (path.startsWith('layout/')) {
      layout = true;
    } else if (path.startsWith('interactions/')) {
      wake = true;
    } else if (!/^(?:stills\.zip$|[^/]+\.md$|docs\/|skills\/|LICENSE$|\.gitignore$)/.test(path)) {
      shared = true;
    }
  }
  const pool = shared ? slugs : [...changed];
  const direct = [...changed].slice(0, changed.size <= 3 ? 3 : 1);
  const sample = ['flow-field', 'globe', 'thunderhead', 'relay'].filter(s => pool.includes(s));
  const drawings = [...new Set([...direct, ...sample, ...pool])].slice(0, 3);
  return { drawings, gallery, layout, wake };
}
