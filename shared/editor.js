// Editor chrome is marked for removal by bakeHtml. Keep the existing export
// buttons (and each piece's own handlers) intact when moving them into the bar.
export function mountEditor(pieceId, panel, status, framing, canvas) {
  const exports = document.querySelector('.lf-export-row');
  if (!exports) return;
  const narrow = matchMedia('(max-width: 980px)');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const back = new URL('../../', location.href);
  if (document.referrer) {
    const from = new URL(document.referrer);
    if (from.origin === back.origin && from.pathname.replace(/index\.html$/, '') === back.pathname) {
      back.search = from.search;
    }
  }
  back.hash = 'gallery';
  const main = document.createElement('main');
  canvas.before(main);
  main.append(canvas);
  if (framing) main.append(framing);
  const bar = document.createElement('header');
  bar.className = 'lf-toolbar';
  bar.setAttribute('data-lf-panel', '');
  bar.innerHTML = `
    <a class="lf-back" title="Back to gallery" aria-label="Back to gallery">
      <svg viewBox="0 0 24 24"><path d="M20 12H4m7-7-7 7 7 7"/></svg><span>Gallery</span>
    </a>
    <h1 class="lf-work"></h1>
    <button type="button" class="lf-playback"></button>
    <button type="button" class="lf-focus" title="Hide controls (H)" aria-label="Hide controls" aria-keyshortcuts="H">
      <svg viewBox="0 0 24 24"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/></svg>
    </button>
    <button type="button" class="lf-export-toggle" aria-controls="lf-exports" aria-expanded="false">Export
      <svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>
    </button>`;
  bar.querySelector('a').href = back.href;
  bar.querySelector('.lf-work').textContent = pieceId === 'moire' ? 'Moiré'
    : pieceId.split('-').map(word => word[0].toUpperCase() + word.slice(1)).join(' ');
  const toggle = bar.querySelector('.lf-export-toggle');
  const playback = bar.querySelector('.lf-playback');
  const focus = bar.querySelector('.lf-focus');
  exports.id = 'lf-exports';
  exports.setAttribute('role', 'group');
  exports.setAttribute('aria-label', 'Export options');
  const hints = {
    'btn-baked': 'Standalone animation with your settings',
    'btn-source': 'Original HTML, requires shared modules',
    'btn-png-2x': 'Current frame at double size',
    'btn-png-4x': 'Current frame at quadruple size',
    'btn-svg': 'Editable vector geometry',
    'btn-prompt': 'Copy the settings as a text prompt',
  };
  for (const btn of exports.querySelectorAll('button')) btn.title = hints[btn.id] || btn.textContent;
  document.body.insertBefore(bar, exports);
  const feedback = document.createElement('span');
  feedback.className = 'lf-copied';
  feedback.setAttribute('role', 'status');
  bar.append(exports, feedback);
  function setExportOpen(open) {
    toggle.setAttribute('aria-expanded', String(open));
    exports.classList.toggle('lf-open', open);
    // On narrow screens the popover can leave just a sliver of Spin,
    // Move or the controls sheet exposed. Restore the same view on close.
    panel.hidden = bar.hidden || open;
    if (framing) framing.hidden = bar.hidden || open;
  }
  toggle.addEventListener('click', () => setExportOpen(!exports.classList.contains('lf-open')));
  narrow.addEventListener('change', () => setExportOpen(false));
  document.addEventListener('click', e => {
    if (!exports.classList.contains('lf-open') || toggle.contains(e.target)) return;
    setExportOpen(false);
    if (exports.contains(e.target)) toggle.focus();
  });
  bar.addEventListener('focusout', e => {
    if (e.relatedTarget && !bar.contains(e.relatedTarget)) setExportOpen(false);
  });

  let frozen = motion.matches, held = false;
  function showPlayback(paused) {
    frozen = paused;
    const label = paused ? 'Play animation' : 'Pause animation';
    playback.setAttribute('aria-label', label);
    playback.setAttribute('aria-keyshortcuts', 'Space');
    playback.title = label + ' (Space)';
    const path = paused ? 'M6 3l14 9-14 9Z' : 'M6 4h4v16H6zm8 0h4v16h-4z';
    playback.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + path + '"/></svg>';
    status.innerHTML = '<span class="lf-dot"></span>' + (paused ? 'paused' : 'live');
    status.classList.toggle('lf-paused', paused);
  }
  motion.addEventListener('change', e => showPlayback(held || e.matches));
  showPlayback(frozen);
  playback.addEventListener('click', () => {
    held = !frozen;
    showPlayback(held);
    window.dispatchEvent(new Event(frozen ? 'linefield:pause' : 'linefield:play'));
  });

  // A real button remains reachable on touchscreens, including after H.
  const reveal = document.createElement('button');
  reveal.setAttribute('data-lf-panel', '');
  reveal.className = 'lf-reveal';
  reveal.textContent = 'Show controls';
  reveal.hidden = true;
  main.appendChild(reveal);
  function setFocusMode(on) {
    setExportOpen(false);
    panel.hidden = bar.hidden = on;
    if (framing) framing.hidden = on;
    reveal.hidden = !on;
    (on ? reveal : focus).focus({ preventScroll: true });
  }
  focus.onclick = () => setFocusMode(true);
  reveal.onclick = () => setFocusMode(false);
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') {
      if (bar.hidden) setFocusMode(false);
      else if (exports.classList.contains('lf-open')) { setExportOpen(false); toggle.focus(); }
      return;
    }
    if (e.target.closest('input, select, textarea, [contenteditable]')) return;
    if (e.key.toLowerCase() === 'h') setFocusMode(!bar.hidden);
    if (e.code === 'Space' && !e.target.closest('button, a, [role="button"]')) {
      e.preventDefault();
      playback.click();
    }
  });
}
