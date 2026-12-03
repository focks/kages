// The actual opaque frame proves fullscreen, focus and block composition. Local
// fixture reads replace workspace access; this test never publishes a Kage.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cdp, findChrome, launch } from '../cli/screenshot.ts';
import { trustedClick, activateFrame } from '../test-support/trusted-input.ts';
import { slidesExample } from '../packs/slides-example.ts';
const url = process.env.KAGES_TEST_URL;
const pause = (ms = 80) => new Promise(r => setTimeout(r, ms));

test('slides navigate, present fullscreen and isolate presenter notes/preview at desktop and phone sizes', { skip: !url || !findChrome() ? 'Requires local KAGES_TEST_URL and Chrome' : false, timeout: 180000 }, async () => {
  const browser = await launch(findChrome()!, process.env.KAGES_CHROME_NO_SANDBOX === '1'), cdp = await Cdp.connect(browser.wsUrl);
  try {
    let child = '';
    cdp.on((method, p) => { if (method === 'Target.attachedToTarget' && p.targetInfo.type === 'iframe') child = p.sessionId; });
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    await cdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true }, sessionId);
    await cdp.send('Page.enable', {}, sessionId);
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 1000, deviceScaleFactor: 1, mobile: false }, sessionId);
    const ev = async (expression: string, target = child) => { const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, target); assert.equal(r.exceptionDetails, undefined, JSON.stringify(r.exceptionDetails)); return r.result.value; };
    await cdp.send('Page.navigate', { url: url + '/render' }, sessionId);
    for (let i = 0; i < 120; i++) { if (await ev('!!window.__kages?.ready', sessionId)) break; await pause(100); }
    const doc = slidesExample(); doc.blocks.opening.props!.id = 'spoofed-frame'; doc.blocks.slides.props!._presentation = { view: 'presenter' }; doc.state = { presses: 0 };
    doc.blocks.action = { type: 'button', props: { label: 'Mutate next preview' }, on: { click: [{ do: 'set', path: 'presses', value: 1 }] } };
    doc.blocks.evidence.slots!.secondary.push('action');
    doc.blocks.counter = { type: 'text', bind: { text: { $concat: ['presses=', { $state: 'presses' }] } } };
    doc.blocks.opening.slots = { children: ['counter'] };
    const render = async (system = 'core', dark = false, view = 'normal', index = 0) => {
      const r = await ev(`window.__kages.render(${JSON.stringify(doc)},${JSON.stringify({ system, dark, presentation: { view, index } })})`, sessionId);
      assert.equal(r.ok, true, JSON.stringify(r)); await pause(120);
    };
    const index = () => ev('Number(document.querySelector(".kg-slides").dataset.slideIndex)');
    const key = async (value: string) => { await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: value }, sessionId); await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: value }, sessionId); await pause(); };
    const screenshot = async (name: string) => { if (!process.env.KAGES_SLIDES_EVIDENCE) return; mkdirSync(process.env.KAGES_SLIDES_EVIDENCE, { recursive: true }); const r = await cdp.send('Page.captureScreenshot', { format: 'png' }, sessionId); writeFileSync(join(process.env.KAGES_SLIDES_EVIDENCE, name + '.png'), Buffer.from(r.data, 'base64')); };
    await render();
    assert.equal(await ev('document.querySelector(".kg-slides").dataset.slideId'), "opening");
    assert.equal(await ev('document.querySelector(".kg-slides").dataset.mode'), "normal");
    // Keep the exact document object so this exercises a presentation-prop
    // update rather than replacing the frame through document identity.
    await ev(`window.__mountedSlides=${JSON.stringify(doc)};window.__kages.render(window.__mountedSlides)`, sessionId);
    await ev('window.__mountMarker="same-frame"');
    await ev('window.__kages.render(window.__mountedSlides,{presentation:{view:"presenter",index:0}})', sessionId);
    assert.equal(await ev('window.__mountMarker'), 'same-frame');
    assert.equal(await ev('document.querySelector(".kg-slides").dataset.mode'), 'presenter');
    assert.equal(await ev('!!document.querySelector(".kg-slides__notes")'), true);
    await ev('window.__kages.render(window.__mountedSlides,{presentation:{view:"normal",index:1}})', sessionId);
    assert.equal(await ev('window.__mountMarker'), 'same-frame');
    assert.equal(await index(), 1);
    assert.equal(await ev('!!document.querySelector(".kg-slides__notes")'), false);
    await render();
    await activateFrame(cdp, sessionId, ev); await ev('document.querySelector("[data-current-stage]").focus()');
    await key('ArrowLeft'); assert.equal(await index(), 0);
    await key('ArrowRight'); assert.equal(await index(), 1);
    await key('End'); assert.equal(await index(), 6);
    await key('ArrowRight'); assert.equal(await index(), 6);
    await trustedClick(cdp, sessionId, child, ev, '.kg-deck__bar button:last-child'); assert.equal(await index(), 6);
    await ev('document.querySelector("[data-current-stage]").focus()'); await key('Home'); assert.equal(await index(), 0);
    await trustedClick(cdp, sessionId, child, ev, '.kg-deck__bar button:first-child'); assert.equal(await index(), 0);
    await ev('location.hash="#3~mode=presenter"', sessionId); await pause();
    assert.equal(await index(), 0, 'render cards without navigation ignore the host fragment');
    assert.equal(await ev('document.querySelector(".kg-slides").dataset.mode'), 'normal');
    await ev('location.hash=""', sessionId);
    for (const dark of [false, true]) {
      await render('core', dark);
      assert.equal(await ev('document.body.innerText.includes("SPEAKER NOTE")'), false);
      await screenshot('normal-' + (dark ? 'dark' : 'light'));
      await trustedClick(cdp, sessionId, child, ev, '.kg-slides__actions button:first-child'); await pause(200);
      assert.equal(await ev('!!document.fullscreenElement'), true, 'trusted Present enters real fullscreen');
      await screenshot('present-' + (dark ? 'dark' : 'light'));
      await key('Escape'); await pause(100);
      assert.equal(await ev('!!document.fullscreenElement'), false);
      assert.equal(await ev('document.activeElement.textContent'), 'Present', 'fullscreen exit restores the invoking control');
      // Native fullscreen changes Chrome's viewport independently of emulation;
      // restore the test device before dispatching host-coordinate mouse input.
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 1000, deviceScaleFactor: 1, mobile: false }, sessionId);
      await pause(200);
      await trustedClick(cdp, sessionId, child, ev, '.kg-slides__actions button:nth-child(2)'); await pause();
      assert.equal(await ev('document.querySelector(".kg-slides").dataset.mode'), 'presenter');
      assert.equal(await ev('document.querySelector(".kg-slides__notes").textContent.includes("SPEAKER NOTE")'), true);
      assert.equal(await ev('document.querySelectorAll("[data-slide-preview] [data-block]").length'), 0);
      assert.equal(await ev('document.querySelector("[data-slide-preview]").inert'), true);
      await ev("document.querySelector('[data-slide-preview] button').focus()");
      assert.equal(await ev("document.querySelector('[data-slide-preview]').contains(document.activeElement)"), false);
      await ev('[...document.querySelectorAll("[data-slide-preview] button")].find(b=>b.textContent==="Mutate next preview").click()');
      assert.match(await ev('document.querySelector("[data-current-stage]").textContent'), /presses=0/);
      const ids = await ev('[...document.querySelectorAll("[id]")].map(e=>e.id)'); assert.equal(new Set(ids).size, ids.length);
      await screenshot('presenter-' + (dark ? 'dark' : 'light'));
      // Advance a monotonic offset rather than sleeping seconds for timer tests.
      await ev("window.__originalNow=performance.now.bind(performance);window.__offset=0;performance.now=()=>window.__originalNow()+window.__offset;[...document.querySelectorAll('button')].find(b=>b.textContent==='Start timer').click()"); await pause();
      await ev('window.__offset=2500'); await pause(300);
      assert.notEqual(await ev('document.querySelector("output").textContent'), '0:00');
      await ev("[...document.querySelectorAll('button')].find(b=>b.textContent==='Pause timer').click()"); await pause();
      const paused = await ev('document.querySelector("output").textContent'); await pause(300); assert.equal(await ev('document.querySelector("output").textContent'), paused);
      await ev("[...document.querySelectorAll('button')].find(b=>b.textContent==='Reset timer').click();performance.now=window.__originalNow"); await pause();
      assert.equal(await ev('document.querySelector("output").textContent'), '0:00');
    }
    for (const system of ['core', 'ledger', 'atelier']) {
      for (const width of [1200, 390, 320]) {
        await cdp.send('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: false }, sessionId);
        await render(system, false, 'normal', 1);
        const metrics = await ev('(()=>{const s=document.querySelector("[data-current-stage]").getBoundingClientRect();return {ratio:s.width/s.height,sideways:document.documentElement.scrollWidth>innerWidth,images:[...document.images].every(i=>i.complete&&i.naturalWidth>0),missing:document.querySelectorAll(".kg-missing").length,chart:!!document.querySelector("[data-block=trend]"),diagram:!!document.querySelector("[data-block=flow]")}})()');
        assert.ok(Math.abs(metrics.ratio - 16 / 9) < .01, JSON.stringify(metrics)); assert.equal(metrics.sideways, false); assert.equal(metrics.images, true); assert.equal(metrics.missing, 0); assert.ok(metrics.chart && metrics.diagram);
      }
    }
  } finally { cdp.close(); browser.stop(); }
});
