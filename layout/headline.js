// These rules and the fit function travel with an optional page download.
// Use system fonts so the layout also works without a network connection.
export const typeCSS = `
.lf-type {
  position: absolute; z-index: 1; inset: 0; overflow: hidden;
  box-sizing: border-box; display: flex; pointer-events: none;
  align-items: var(--vertical); justify-content: var(--horizontal);
}
.lf-type h1 {
  box-sizing: border-box; margin: 6% 6.5%; max-width: 87%; min-width: 0;
  text-align: var(--align); letter-spacing: -.067em;
  font: 500 1em/1.02 'Helvetica Neue', Arial, sans-serif;
  white-space: pre-wrap; overflow-wrap: anywhere; text-wrap: balance;
}
.lf-type h1 em, .lf-type.serif h1 {
  font-family: 'Iowan Old Style', Georgia, 'Times New Roman', serif;
  font-weight: 400; letter-spacing: -.048em;
}
.lf-type h1 em { font-style: italic }
.lf-type.sans h1 { font-weight: 700 }
`;

export function fitHeadline(box) {
  const h = box.querySelector('h1');
  const width = box.clientWidth, height = box.clientHeight;
  if (!h || !width || !height) return;
  const target = Math.min(width * .152, height * .116) * Number(box.dataset.scale) / 100;
  h.style.marginBlock = Math.round(height * .071) + 'px';
  // Measure real line breaks, including narrow portrait crops and names
  // with no spaces. Most headlines fit the first time.
  let lo = 1, hi = Math.max(lo, Math.round(target));
  function fits(px) {
    h.style.fontSize = px + 'px';
    return h.scrollHeight <= height * .846 && h.scrollWidth <= width * .88;
  }
  if (fits(hi)) return;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (fits(mid)) lo = mid;
    else hi = mid;
  }
  h.style.fontSize = lo + 'px';
}

export const spots = [
  'Upper left', 'Upper centre', 'Upper right',
  'Middle left', 'Centre', 'Middle right',
  'Lower left', 'Lower centre', 'Lower right',
];

export function arrange(box, spot) {
  const axis = ['flex-start', 'center', 'flex-end'];
  box.style.setProperty('--horizontal', axis[spot % 3]);
  box.style.setProperty('--vertical', axis[Math.floor(spot / 3)]);
  box.style.setProperty('--align', ['left', 'center', 'right'][spot % 3]);
}

export function setHeadline(box, { text, font, spot, scale }, invert) {
  box.className = 'lf-type ' + font;
  box.dataset.scale = scale;
  box.classList.toggle('inverted', !!invert);
  box.style.color = invert ? '#141417' : '#f8f7f2';
  const h = document.createElement('h1');
  h.dir = 'auto';
  const tail = font === 'mixed' && text.match(/\S+\s*$/);
  if (tail) {
    h.append(text.slice(0, tail.index));
    const em = document.createElement('em');
    em.textContent = tail[0];
    h.append(em);
  } else h.textContent = text;
  box.replaceChildren(h);
  arrange(box, spot);
  fitHeadline(box);
}

// Use a single snapshot, then compare the light behind the actual lines
// at each of nine placements. This runs on request, never per frame.
export function findSpace(canvas, box, preferred) {
  const sample = document.createElement('canvas');
  const w = sample.width = 180;
  const h = sample.height = Math.max(1, Math.round(w * canvas.height / canvas.width));
  const ctx = sample.getContext('2d');
  ctx.drawImage(canvas, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  const rect = box.getBoundingClientRect();
  const lightText = !box.classList.contains('inverted');
  const range = document.createRange();
  // Count text rectangles only. The bounding box of a short line should
  // not inherit the width of the longest line in the headline.
  const regions = () => {
    const result = [];
    for (const node of box.firstElementChild.childNodes) {
      range.selectNodeContents(node);
      result.push(...range.getClientRects());
    }
    return result;
  };
  let best = preferred, least = Infinity;
  for (let n = 0; n < spots.length; n++) {
    const spot = (n + preferred) % spots.length;
    arrange(box, spot);
    let weight = 0, count = 0;
    for (const line of regions()) {
      if (line.width < 1) continue;
      const x1 = Math.max(0, Math.floor((line.left - rect.left) / rect.width * w));
      const y1 = Math.max(0, Math.floor((line.top - rect.top) / rect.height * h));
      const x2 = Math.min(w, Math.ceil((line.right - rect.left) / rect.width * w));
      const y2 = Math.min(h, Math.ceil((line.bottom - rect.top) / rect.height * h));
      for (let y = y1; y < y2; y++) {
        for (let x = x1; x < x2; x++) {
          const k = 4 * (y * w + x);
          const luma = .2126 * data[k] + .7152 * data[k + 1] + .0722 * data[k + 2];
          const ink = lightText ? Math.max(0, luma - 11) : Math.max(0, 242 - luma);
          weight += ink * ink;
          count++;
        }
      }
    }
    if (count && weight / count < least) {
      best = spot;
      least = weight / count;
    }
  }
  arrange(box, best);
  return best;
}

// Include only the drawing's numeric view settings and type placement.
// Changing the view in place keeps the same loop and the same pause state.
function fitLayout(frames, box) {
  const ratio = innerWidth / innerHeight;
  const frame = ratio >= 1.25 ? frames.wide : ratio <= 0.8 ? frames.phone : frames.square;
  Object.assign(window.__LF_BAKED_VALUES__, frame.view);
  window.dispatchEvent(new Event('linefield:change'));
  if (box) {
    box.dataset.scale = frame.scale;
    arrange(box, frame.spot);
    fitHeadline(box);
  }
}

export function withLayout(html, box, frames) {
  // Only markup constructed by setHeadline can reach the page. The visitor's
  // text stays in a text node, even for closing tags or replacement tokens.
  const copy = box?.cloneNode(true);
  copy?.removeAttribute('id');
  copy?.removeAttribute('aria-hidden');
  const at = html.lastIndexOf('</body>');
  if (at === -1) throw new Error('Missing page body');
  const markup = copy ? `<style>${typeCSS}</style>\n${copy.outerHTML}\n` : '';
  const setup = frames ? `${copy ? arrange.toString() : ''}
  ${fitLayout.toString()}
  const frames = ${JSON.stringify(frames).replace(/</g, '\\u003c')};
  fitLayout(frames, box);
  window.addEventListener('resize', () => fitLayout(frames, box));` :
    `fitHeadline(box);
  window.addEventListener('resize', () => fitHeadline(box));`;
  const extra = `${markup}<script>
(() => {
  ${copy ? fitHeadline.toString() : ''}
  const box = document.querySelector('.lf-type');
  ${setup}
})();
</script>\n`;
  return html.slice(0, at) + extra + html.slice(at);
}
