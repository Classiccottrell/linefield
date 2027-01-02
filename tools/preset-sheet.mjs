// tools/preset-sheet.mjs — renders one piece's presets side by side for
// curation review. Presets cannot be authored correctly by reasoning about
// numbers; this is the instrument for looking at them.
// Run: node tools/preset-sheet.mjs flow-field [/tmp/out.png]
import { chromium } from 'playwright';
import { serveRepo } from './serve.mjs';
import { prepareCapture } from './build.mjs';
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DETERMINISTIC_INIT, stepFrames } from './deterministic.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const slug = process.argv[2];
if (!slug) { console.error('usage: node tools/preset-sheet.mjs <slug> [outPath]'); process.exit(1); }
const out = process.argv[3] || `/tmp/preset-sheet-${slug}.png`;
const { server, base } = await serveRepo(ROOT, 0);
const browser = await chromium.launch();
let exitCode = 0;

try {
  const ctx0 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const probe = await ctx0.newPage();
  await probe.goto(`${base}/pieces/${slug}/`, { waitUntil: 'load' });
  const names = await probe.evaluate(() => Object.keys(window.__LF_PRESETS__ || {}));
  await ctx0.close();

  if (!names.length) {
    console.error(`${slug} declares no presets`);
    exitCode = 1;
  } else {
    const shots = [];
    for (const name of names) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
      await ctx.addInitScript(DETERMINISTIC_INIT);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('console', (m) => {
        if (m.type() === 'error' && !m.text().includes('favicon')) errors.push(m.text());
      });

      await page.goto(`${base}/pieces/${slug}/?preset=${name}`, { waitUntil: 'load' });
      await stepFrames(page);
      await prepareCapture(page, slug + '/' + name);
      if (errors.length) {
        throw new Error(`${slug}/${name} reported console errors:\n  ${errors.join('\n  ')}`);
      }

      shots.push({ name, buf: (await page.locator('#canvas').screenshot()).toString('base64') });
      await ctx.close();
    }

    // Compose the sheet in a page, so no image library is needed.
    const ctxS = await browser.newContext({ viewport: { width: 1360, height: 640 } });
    const sheet = await ctxS.newPage();
    await sheet.setContent(`<style>
  body{margin:0;background:#101014;font:11px ui-monospace,Menlo,monospace;color:#c8c8d2}
  h1{font:600 13px system-ui;margin:10px 12px;color:#e8e8ec}
  main{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:0 12px 12px}
  figure{margin:0}img{width:100%;display:block;border:1px solid #26262f}
  figcaption{padding:4px 2px;text-transform:uppercase;letter-spacing:.08em}
</style><h1>${slug} — presets</h1><main>${
      shots.map((s) => `<figure><img src="data:image/png;base64,${s.buf}"><figcaption>${s.name}</figcaption></figure>`).join('')
    }</main>`);
    await sheet.waitForTimeout(300);
    writeFileSync(out, await sheet.screenshot({ fullPage: true }));
    await ctxS.close();
    console.log(`  sheet: ${out} (${shots.length} presets)`);
  }
} finally {
  await browser.close();
  server.close();
}

process.exit(exitCode);
