// Standalone artifact export has no host MessagePort. Its own print transition
// must mount every slide and still keep notes out of the exported PDF.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { artifactHtml } from './artifact.ts';
import { loadArtifactAssets } from './artifact-assets.ts';
import { slidesExample } from '../packs/slides-example.ts';
import { Cdp, findChrome, launch } from '../cli/screenshot.ts';
let pdf = false; try { execFileSync('pdftotext', ['-v'], { stdio: 'ignore' }); pdf = true; } catch {}
test('standalone slides artifact prints one page per slide without notes', { skip: !findChrome() || !pdf ? 'Requires Chrome and pdftotext' : false, timeout: 60000 }, async () => {
  const doc = slidesExample(); doc.blocks = { slides: { type: 'slides', props: { label: 'Artifact slides' }, slots: { children: ['one', 'two', 'three'] } }, ...Object.fromEntries(['one', 'two', 'three'].map(id => [id, { type: 'slide', props: { title: 'ARTIFACT SLIDE ' + id, layout: 'title', notes: 'PRIVATE SPEAKER MARKER' } }])) };
  const dir = mkdtempSync(join(tmpdir(), 'slides-artifact-')), file = join(dir, 'artifact.html');
  writeFileSync(file, '<!doctype html><html><body>' + artifactHtml(doc, loadArtifactAssets()) + '</body></html>');
  const browser = await launch(findChrome()!, false), cdp = await Cdp.connect(browser.wsUrl);
  try {
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' }), { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    await cdp.send('Page.enable', {}, sessionId); await cdp.send('Page.navigate', { url: 'file://' + file }, sessionId);
    const ev = async (expression: string) => (await cdp.send('Runtime.evaluate', { expression, returnByValue: true }, sessionId)).result.value;
    let ready = false;
    for (let i = 0; i < 200; i++) { if (await ev('!!document.querySelector(".kg-slide")')) { ready = true; break; } await new Promise(r => setTimeout(r, 100)); }
    assert.ok(ready); assert.equal(await ev('document.body.innerText.includes("PRIVATE SPEAKER MARKER")'), false);
    const result = await cdp.send('Page.printToPDF', { printBackground: true, preferCSSPageSize: true }, sessionId);
    const path = join(dir, 'artifact.pdf'); writeFileSync(path, Buffer.from(result.data, 'base64'));
    const text = execFileSync('pdftotext', [path, '-'], { encoding: 'utf8' }), pages = text.split('\f').filter(p => p.trim());
    assert.equal(pages.length, 3);
    ['one', 'two', 'three'].forEach((id, i) => assert.ok(pages[i].includes('ARTIFACT SLIDE ' + id)));
    assert.doesNotMatch(text, /PRIVATE SPEAKER|Previous|Presenter view/);
  } finally { cdp.close(); browser.stop(); rmSync(dir, { recursive: true, force: true }); }
});
