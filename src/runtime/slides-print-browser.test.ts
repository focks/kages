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

test('print identifies a failed or timed-out slide and allows printing available content', { skip: !url || !findChrome() ? 'Requires local app and Chrome' : false, timeout: 60000 }, async () => {
  const doc = slidesExample();
  doc.blocks = {
    slides: { type: 'slides', props: { label: 'Failure fixture' }, slots: { children: ['one', 'two'] } },
    one: { type: 'slide', props: { title: 'First fixture', layout: 'title' } },
    two: { type: 'slide', props: { title: 'Second fixture', layout: 'title' } },
  };
  const browser = await launch(findChrome()!, false), cdp = await Cdp.connect(browser.wsUrl);
  const children = new Set<string>();
  cdp.on((method, params) => { if (method === 'Target.attachedToTarget' && params.targetInfo.type === 'iframe') children.add(params.sessionId); });
  const ev = async (expression: string, sessionId: string) => {
    const result = await cdp.send('Runtime.evaluate', { expression, returnByValue: true }, sessionId);
    assert.equal(result.exceptionDetails, undefined, JSON.stringify(result.exceptionDetails)); return result.result.value;
  };
  const until = async (expression: string, sessionId: string) => {
    for (let i = 0; i < 300; i++) { if (await ev(expression, sessionId)) return; await new Promise(resolve => setTimeout(resolve, 50)); }
    assert.fail('Timed out: ' + expression);
  };
  try {
    for (const failure of ['error', 'timeout']) {
      children.clear();
      const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
      const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
      await cdp.send('Page.enable', {}, sessionId);
      await cdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true }, sessionId);
      // Accelerate only the host readiness deadline and suppress its handshake;
      // frame timers and the product's thirty-second deadline stay unchanged.
      const timeoutFixture = failure === 'timeout' ? `if(window===top){const schedule=window.setTimeout;window.setTimeout=(fn,ms,...args)=>schedule(fn,ms===30000?500:ms,...args);window.addEventListener('message',e=>{if(e.data?.type==='kages-frame-ready')e.stopImmediatePropagation()},true)}` : '';
      await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: `${timeoutFixture};const original=window.fetch;window.fetch=(u,...a)=>String(u).startsWith('/api/shared/')?Promise.resolve(Response.json(${JSON.stringify(doc)})):original(u,...a);` }, sessionId);
      await cdp.send('Page.navigate', { url: url + '/k/slides-print-failure?print=1' }, sessionId);
      if (failure === 'error') {
        await until('document.documentElement.dataset.slidesPrintReady !== undefined', sessionId);
        let second = '';
        for (const child of children) if (await ev('document.querySelector(".kg-slides")?.dataset.slideIndex === "1"', child)) second = child;
        assert.ok(second, 'second slide has its own opaque frame');
        await ev('setTimeout(()=>{throw new Error("print fixture failure")},0)', second);
      }
      await until('!!document.querySelector("[role=alert]")', sessionId);
      const message = await ev('document.querySelector("[role=alert]").textContent', sessionId);
      assert.match(message, /Slide 2: Second fixture/);
      assert.match(message, failure === 'error' ? /print fixture failure/ : /Slide 1: First fixture.*within 30 seconds/s);
      assert.equal(await ev('document.querySelector("button").disabled', sessionId), false);
      assert.equal(await ev('document.querySelector("button").textContent', sessionId), 'Print / save PDF anyway');
      if (process.env.KAGES_SLIDES_EVIDENCE) {
        mkdirSync(process.env.KAGES_SLIDES_EVIDENCE, { recursive: true });
        const shot = await cdp.send('Page.captureScreenshot', { format: 'png' }, sessionId);
        writeFileSync(join(process.env.KAGES_SLIDES_EVIDENCE, 'print-failure-' + failure + '.png'), Buffer.from(shot.data, 'base64'));
      }
      assert.equal(await ev('window.print=()=>window.__printed=true;document.querySelector("button").click();window.__printed', sessionId), true);
      await cdp.send('Target.closeTarget', { targetId });
    }
    await cdp.send('Browser.close');
  } finally { cdp.close(); browser.stop(); }
});
