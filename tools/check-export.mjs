// Exercise both fresh and committed HTML over file:// with the network off.
// Compare the same deterministic frame as the build. A wall-clock wait made
// sparse drawings (notably Rainfall) intermittently fail the variance floor.
import { checkCanvas } from './pixels.mjs';
import { pathToFileURL } from 'node:url';
import { DETERMINISTIC_INIT, stepFrames } from './deterministic.mjs';

export async function checkExport(browser, path, name, failures, kind = '') {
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
    await stepFrames(page);
    const variance = await checkCanvas(page);
    if (await page.locator('#btn-source, [data-lf-panel]').count()) errors.push('editor controls in offline file');
    if (errors.length) failures.push(name + ': ' + errors.join('; '));
    else console.log(`  ok   ${name} (${kind}variance ${variance.toFixed(1)})`);
  } catch (error) {
    failures.push(name + ': ' + error.message);
  } finally {
    await ctx.close();
  }
}
