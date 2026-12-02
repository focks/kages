// Actual PDF page markers catch iframe clipping and accidental notes/chrome in
// exports. Thirty frames also measure the print-readiness cost of the v1 design.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Cdp, findChrome, launch } from '../cli/screenshot.ts';
import { slidesExample } from '../packs/slides-example.ts';
const url = process.env.KAGES_TEST_URL;
let pdf = false; try { execFileSync('pdftotext', ['-v'], { stdio: 'ignore' }); pdf = true; } catch {}
test('thirty-slide PDF contains exactly one slide per page, no notes or navigation', { skip: !url || !findChrome() || !pdf ? 'Requires local app, Chrome and pdftotext' : false, timeout: 180000 }, async () => {
  const doc = slidesExample(); doc.blocks = { slides: { type: 'slides', props: { label: 'Print timing fixture' }, slots: { children: [] } } };
  const rich = slidesExample();
  for (let i = 0; i < 30; i++) {
    const remap = (id: string) => 's' + i + '-' + id;
    doc.blocks.slides.slots!.children.push(remap('evidence'));
    for (const original of ['evidence', 'trend', 'flow', 'picture-small']) {
      const block = structuredClone(rich.blocks[original]);
      if (block.slots) for (const [slot, ids] of Object.entries(block.slots)) block.slots[slot] = ids.map(remap);
      doc.blocks[remap(original)] = block;
    }
    Object.assign(doc.blocks[remap('evidence')].props!, { title: 'PRINT MARKER ' + String(i + 1).padStart(2, '0'), notes: 'NEVER PRINT THESE NOTES' });
  }
  const browser = await launch(findChrome()!, process.env.KAGES_CHROME_NO_SANDBOX === '1'), cdp = await Cdp.connect(browser.wsUrl), dir = mkdtempSync(join(tmpdir(), 'slides-print-'));
  try {
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    await cdp.send('Page.enable', {}, sessionId);
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: `const original=window.fetch;window.fetch=(url,...args)=>String(url).startsWith('/api/shared/')?Promise.resolve(new Response(${JSON.stringify(JSON.stringify(doc))})):original(url,...args);` }, sessionId);
    const started = performance.now();
    await cdp.send('Page.navigate', { url: url + '/k/slides-print-test?print=1' }, sessionId);
    const ev = async (expression: string) => (await cdp.send('Runtime.evaluate', { expression, returnByValue: true }, sessionId)).result.value;
    let ready = false;
    for (let i = 0; i < 900; i++) { if (await ev('document.documentElement.dataset.slidesPrintReady !== undefined')) { ready = true; break; } await new Promise(r => setTimeout(r, 100)); }
    assert.ok(ready, 'all thirty slide frames must settle: ' + await ev('document.body.innerText.slice(0,1000)'));
    const printReadinessMs = performance.now() - started;
    const result = await cdp.send('Page.printToPDF', { printBackground: true, preferCSSPageSize: true }, sessionId);
    const file = join(dir, 'slides.pdf'); writeFileSync(file, Buffer.from(result.data, 'base64'));
    const text = execFileSync('pdftotext', ['-layout', file, '-'], { encoding: 'utf8' });
    const pages = text.split('\f').filter(p => p.trim());
    assert.equal(pages.length, 30);
    for (let i = 0; i < 30; i++) { assert.match(pages[i], new RegExp('PRINT MARKER ' + String(i + 1).padStart(2, '0'))); assert.equal((pages[i].match(/PRINT MARKER/g) ?? []).length, 1); }
    assert.doesNotMatch(text, /NEVER PRINT|Previous|Presenter view|Next:/);
    if (process.env.KAGES_SLIDES_EVIDENCE) {
      mkdirSync(process.env.KAGES_SLIDES_EVIDENCE, { recursive: true });
      writeFileSync(join(process.env.KAGES_SLIDES_EVIDENCE, 'thirty-slides.pdf'), Buffer.from(result.data, 'base64'));
      writeFileSync(join(process.env.KAGES_SLIDES_EVIDENCE, 'print-timings.json'), JSON.stringify({ slides: 30, frames: 30, content: 'each slide contains a bar chart, diagram and embedded procedural raster', printReadinessMs, conditions: 'local webpack dev app, navigation to all frame fonts/images settled, fresh Chrome profile', pages: pages.length }, null, 2));
    }
    // Release all print frames and let Chrome close its helpers before the
    // force-stop fallback; lingering helper pipes can hold the runner open.
    await cdp.send('Target.closeTarget', { targetId });
    await cdp.send('Browser.close');
  } finally { cdp.close(); browser.stop(); rmSync(dir, { recursive: true, force: true }); }
});
