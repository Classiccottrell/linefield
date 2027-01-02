// All drawing checks use the same strict, optional list of slugs.
export function select(items, args = process.argv.slice(2), key = item => item.slug ?? item) {
  if (!args.length) return items;
  const remaining = new Set(args);
  const subset = items.filter(item => remaining.delete(key(item)));
  if (remaining.size) throw new Error('Unknown drawing: ' + [...remaining].join(', '));
  return subset;
}

// Missing history, removed slugs and unknown inputs get the broad run.
// A changed copy in downloads or thumbs is as significant as its source.
export function affected(paths, slugs) {
  const all = { drawings: slugs, gallery: true, wake: true };
  if (!paths) return all;
  const changed = new Set();
  let gallery = false, wake = false;
  for (const path of paths) {
    const drawing = path.match(/^(?:pieces\/([^/]+)\/|(?:thumbs|stills|downloads)\/([^.]+)\.(?:png|webp|html)$)/);
    if (drawing) {
      const slug = drawing[1] || drawing[2];
      if (!slugs.includes(slug)) return all;
      changed.add(slug);
    } else if (/^(?:index\.html$|pieces\.json$|collections\.json$|home\/|layout\/|tools\/templates\/)/.test(path)) {
      gallery = true;
    } else if (path.startsWith('interactions/')) {
      wake = true;
    } else if (!/^(?:stills\.zip$|[^/]+\.md$|docs\/|skills\/|LICENSE$|\.gitignore$)/.test(path)) {
      return all;
    }
  }
  return { drawings: [...changed], gallery, wake };
}
