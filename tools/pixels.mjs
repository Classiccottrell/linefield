// Keep RGB distinct. Luminance alone misses hue changes. Transfer one byte
// string instead of ~83,000 JSON numbers for each 1280×800 comparison.
export async function sample(page) {
  const encoded = await page.evaluate(() => {
    const canvas = document.querySelector('#canvas');
    if (!canvas) throw new Error('Missing #canvas');
    const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
    let out = '';
    for (let i = 0; i < data.length; i += 4 * 37) {
      out += String.fromCharCode(data[i], data[i + 1], data[i + 2]);
    }
    return btoa(out);
  });
  return Buffer.from(encoded, 'base64');
}

// Count changed pixels. A channel average dilutes sparse line art against
// the background. Preserve the audit's original summed RGB cutoff.
export function changedPercent(a, b) {
  if (!a.length || a.length !== b.length) throw new Error('Incompatible image samples');
  let changed = 0;
  for (let i = 0; i < a.length; i += 3) {
    if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 12) changed++;
  }
  return (changed / (a.length / 3)) * 100;
}

export function variance(sampled) {
  let sum = 0, square = 0;
  const n = sampled.length / 3;
  for (let i = 0; i < sampled.length; i += 3) {
    const light = (sampled[i] + sampled[i + 1] + sampled[i + 2]) / 3;
    sum += light;
    square += light * light;
  }
  return square / n - (sum / n) ** 2;
}

export async function checkCanvas(page, settle) {
  let value = variance(await sample(page));
  if (value < 4 && settle) {
    await settle();
    value = variance(await sample(page));
  }
  if (!(value >= 4)) throw new Error('Blank canvas (variance ' + value.toFixed(2) + ')');
  return value;
}
