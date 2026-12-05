// Render the committed gallery thumbnails together at card size for review.
// Usage: node tools/catalog-sheet.mjs [output.png]
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = process.argv[2] || join(root, 'docs', 'reviews', 'catalog-current.png');
const pieces = JSON.parse(readFileSync(join(root, 'pieces.json'), 'utf8'));
const cards = pieces.map(({ slug, title }) => {
  const bytes = readFileSync(join(root, 'thumbs', `${slug}.png`));
  return { slug, title, src: `data:image/png;base64,${bytes.toString('base64')}` };
});

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1328, height: 900 }, deviceScaleFactor: 1 });
  await page.setContent(`<style>
    *{box-sizing:border-box}body{margin:0;background:#0a0a0d;color:#ededf0;font:12px system-ui}
    header{padding:20px 16px 14px}h1{font-size:16px;margin:0 0 5px}p{color:#aaa;margin:0}
    main{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:0 16px 20px}
    figure{margin:0;min-width:0;border:1px solid #303037}img{width:100%;aspect-ratio:8/5;display:block}
    figcaption{padding:6px 8px;display:flex;justify-content:space-between;gap:4px}
    small{color:#8e8e98;font-family:monospace}
  </style><header><h1>Linefield catalog review</h1><p>${cards.length} committed default thumbnails · 640 × 400 sources · displayed at gallery card size</p></header>
  <main>${cards.map(({ slug, title, src }) => `<figure><img src="${src}" alt=""><figcaption><span>${escapeHtml(title)}</span><small>${escapeHtml(slug)}</small></figcaption></figure>`).join('')}</main>`);
  await page.locator('main img').first().waitFor();
  await page.evaluate(() => Promise.all([...document.images].map((img) => img.decode())));
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, await page.screenshot({ fullPage: true }));
  console.log(`${cards.length} pieces → ${out}`);
} finally {
  await browser.close();
}
