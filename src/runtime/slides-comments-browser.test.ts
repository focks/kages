// Point pins retain stored block fractions while the presentation mounts only
// the current slide. Fixture feedback is intercepted; no guest message is sent.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Cdp, findChrome, launch } from '../cli/screenshot.ts';
import { trustedClick } from '../test-support/trusted-input.ts';
import { slidesExample } from '../packs/slides-example.ts';
const url = process.env.KAGES_TEST_URL;
const delay = (ms = 120) => new Promise(r => setTimeout(r, ms));
test('slide-two point pin hides off slide, scales with its block, and disappears in presenter mode', { skip: !url || !findChrome() ? 'Requires local app and Chrome' : false, timeout: 60000 }, async () => {
  const browser = await launch(findChrome()!, false), cdp = await Cdp.connect(browser.wsUrl);
  try {
    let child = '';
    cdp.on((m, p) => { if (m === 'Target.attachedToTarget' && p.targetInfo.type === 'iframe') child = p.sessionId; });
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' }), { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    await cdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true }, sessionId);
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 1000, deviceScaleFactor: 1, mobile: false }, sessionId);
    await cdp.send('Page.enable', {}, sessionId);
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('kages.guest-name','Review fixture');const original=window.fetch;window.fetch=(u,...a)=>{if(String(u).endsWith('/feedback')){window.__posted=JSON.parse(a[0].body);return Promise.resolve(Response.json({id:'pin-two'}))}return String(u).startsWith('/api/shared/')?Promise.resolve(Response.json(${JSON.stringify(slidesExample())})):original(u,...a)};` }, sessionId);
    await cdp.send('Page.navigate', { url: url + '/k/slides-pin-test#2' }, sessionId);
    const ev = async (expression: string, target = child) => { const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true }, target); assert.equal(r.exceptionDetails, undefined, JSON.stringify(r.exceptionDetails)); return r.result.value; };
    let ready = false; for (let i = 0; i < 150; i++) { if (child && await ev('document.querySelector(".kg-slides")?.dataset.slideIndex==="1"')) { ready = true; break; } await delay(100); } assert.ok(ready);
    await delay(400);
    await ev('document.querySelector("button[aria-pressed]").click()', sessionId); await delay();
    const stage = await ev('(()=>{const r=document.querySelector("[data-current-stage]").getBoundingClientRect();return{left:r.left,top:r.top,width:r.width,height:r.height}})()');
    const offset = await ev('(()=>{const r=document.querySelector("iframe").getBoundingClientRect();return{left:r.left,top:r.top}})()', sessionId);
    for (const type of ['mousePressed', 'mouseReleased']) await cdp.send('Input.dispatchMouseEvent', { type, x: offset.left + stage.left + stage.width * .25, y: offset.top + stage.top + stage.height * .28, button: 'left', clickCount: 1 }, sessionId);
    await delay();
    await ev(`(()=>{const input=document.querySelector('[aria-label="New comment"] textarea');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,'Pinned on slide two');input.dispatchEvent(new Event('input',{bubbles:true}))})()`, sessionId);
    await delay(); await ev(`[...document.querySelector('[aria-label="New comment"]').querySelectorAll('button')].find(b=>b.textContent==='Comment').click()`, sessionId); await delay(250);
    const posted = await ev('window.__posted', sessionId); assert.equal(posted.block, 'trend'); assert.ok(posted.x > 0 && posted.x < 1 && posted.y > 0 && posted.y < 1);
    await ev('document.querySelector("button[aria-pressed=true]").click()', sessionId); await delay();
    const pin = 'button[aria-label^="Comment 1 by"]'; assert.equal(await ev(`!!document.querySelector('${pin}')`, sessionId), true);
    await trustedClick(cdp, sessionId, child, ev, '.kg-deck__bar button:first-child'); await delay();
    assert.equal(await ev(`!!document.querySelector('${pin}')`, sessionId), false);
    // Discussion jumps use this same host control path; invalid routes cannot
    // claim history, and the real pin appears only after new slide geometry.
    await ev('document.querySelector("iframe").dispatchEvent(new CustomEvent("kages-location",{detail:{chapter:"99"}}))', sessionId); await delay();
    assert.equal(await ev('document.querySelector(".kg-slides").dataset.slideIndex'), '0');
    await ev('document.querySelector("iframe").dispatchEvent(new CustomEvent("kages-location",{detail:{chapter:"2"}}))', sessionId); await delay(250);
    assert.equal(await ev('location.hash', sessionId), '#2');
    for (const width of [1200, 390]) {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: false }, sessionId); await delay(250);
      const r = await ev('(()=>{const r=document.querySelector("[data-block=trend]").firstElementChild.getBoundingClientRect();return{left:r.left,top:r.top,width:r.width,height:r.height}})()');
      const host = await ev(`(()=>{const f=document.querySelector('iframe').getBoundingClientRect(),p=document.querySelector('${pin}').getBoundingClientRect();return{left:f.left,top:f.top,x:p.left+p.width/2,y:p.top+p.height/2}})()`, sessionId);
      assert.ok(Math.abs(host.x - (host.left + r.left + posted.x * r.width)) < 2);
      assert.ok(Math.abs(host.y - (host.top + r.top + posted.y * r.height)) < 2);
    }
    await trustedClick(cdp, sessionId, child, ev, '.kg-slides__actions button:nth-child(2)'); await delay(250);
    assert.equal(await ev(`!!document.querySelector('${pin}')`, sessionId), false);
  } finally { cdp.close(); browser.stop(); }
});
