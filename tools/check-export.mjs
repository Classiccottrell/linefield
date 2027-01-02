// Exercise both fresh and committed HTML over file:// with the network off.
// Sparse drawings such as Rainfall may need the full trail history.
import { checkCanvas } from './pixels.mjs';
import { pathToFileURL } from 'node:url';
import { DETERMINISTIC_INIT, STEPS, stepFrames } from './deterministic.mjs';

export async function checkExport(browser, path, name, failures, kind = '', smoke = false) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, offline: true });
  try {
    await ctx.addInitScript(DETERMINISTIC_INIT);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => {
      if (m.type() === 'error' && !m.text().includes('favicon')) errors.push(m.text());
    });
    await page.goto(pathToFileURL(path).href);
    const frames = smoke ? 12 : STEPS;
    await stepFrames(page, frames);
    const variance = await checkCanvas(page, smoke && (() => stepFrames(page, STEPS - frames)));
    if (await page.locator('#btn-source, [data-lf-panel]').count()) errors.push('editor controls in offline file');
    if (errors.length) failures.push(name + ': ' + errors.join('; '));
    else console.log(`  ok   ${name} (${kind}variance ${variance.toFixed(1)})`);
  } catch (error) {
    failures.push(name + ': ' + error.message);
  } finally {
    await ctx.close();
  }
}
