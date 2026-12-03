// Exercise both generated iframe delegation levels without publishing anything:
// an ephemeral allowed-origin parent loads embedHtml with its exact CSP.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { Cdp, findChrome, launch } from '../cli/screenshot.ts';
import { embedHtml } from '../server/embed-html.ts';
import { slidesExample } from '../packs/slides-example.ts';
const url = process.env.KAGES_TEST_URL;
const delay = (ms: number) => new Promise(r => setTimeout(r, ms));
test('nested slides embed delegates real fullscreen and denies it gracefully when the outer delegation is absent', { skip: !url || !findChrome() ? 'Requires local app and Chrome' : false, timeout: 60000 }, async () => {
  let embeddedOrigin = '';
  const parent = createServer((req, res) => { res.setHeader('content-type', 'text/html'); res.end(`<style>body{margin:0}iframe{width:100%;height:950px;border:0}</style><iframe src="${embeddedOrigin}/embed" ${req.url === '/deny' ? '' : 'allow="fullscreen"'} title="Kage artifact"></iframe>`); });
  await new Promise<void>(r => parent.listen(0, '127.0.0.1', r));
  const parentOrigin = `http://127.0.0.1:${(parent.address() as any).port}`;
  const embed = createServer((_req, res) => { const result = embedHtml(slidesExample(), 'fixture', url!, [parentOrigin], 'fixture'); res.setHeader('content-type', 'text/html'); res.setHeader('content-security-policy', result.csp); res.end(result.html); });
  await new Promise<void>(r => embed.listen(0, '127.0.0.1', r)); embeddedOrigin = `http://127.0.0.1:${(embed.address() as any).port}`;
  const browser = await launch(findChrome()!, false), cdp = await Cdp.connect(browser.wsUrl);
  try {
    for (const denied of [false, true]) {
      const sessions: string[] = [];
      cdp.on((m, p) => { if (m === 'Target.attachedToTarget' && p.targetInfo.type === 'iframe') { sessions.push(p.sessionId); void cdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true }, p.sessionId).catch(() => {}); } });
      const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' }), { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
      await cdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true }, sessionId);
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 1000, deviceScaleFactor: 1, mobile: false }, sessionId);
      await cdp.send('Page.enable', {}, sessionId); await cdp.send('Page.navigate', { url: parentOrigin + (denied ? '/deny' : '/') }, sessionId);
      const ev = async (expression: string, target: string) => (await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, target)).result.value;
      let artifact = '';
      for (let i = 0; i < 180 && !artifact; i++) { for (const s of sessions) { try { if (await ev('!!document.querySelector(".kg-slides__actions")', s)) { artifact = s; break; } } catch {} } if (!artifact) await delay(100); }
      assert.ok(artifact, 'nested opaque artifact renders');
      // The same-site embed host can share the top-level process (only the
      // opaque artifact is an OOPIF). Inspect its own frame context, not the
      // default document of an unrelated target session.
      const tree = await cdp.send('Page.getFrameTree', {}, sessionId);
      const embedFrame = tree.frameTree.childFrames[0].frame.id;
      const { executionContextId } = await cdp.send('Page.createIsolatedWorld', { frameId: embedFrame, worldName: 'embed-verification' }, sessionId);
      const embedValue = async (expression: string) => (await cdp.send('Runtime.evaluate', { expression, contextId: executionContextId, returnByValue: true }, sessionId)).result.value;
      let settled = false;
      for (let i = 0; i < 150 && !settled; i++) { settled = await embedValue('document.documentElement.dataset.ready === "true"'); if (!settled) await delay(100); }
      assert.ok(settled, 'embed bootstrap tolerates extended layout and reports settled');
      await cdp.send('Page.bringToFront', {}, sessionId);
      const point = await ev('(()=>{const b=document.querySelector(".kg-slides__actions button");b.scrollIntoView();const r=b.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}})()', artifact);
      const outer = await ev('(()=>{const r=document.querySelector("iframe").getBoundingClientRect();return{x:r.left,y:r.top}})()', sessionId);
      const inner = await embedValue('(()=>{const r=document.querySelector("iframe").getBoundingClientRect();return{x:r.left,y:r.top}})()');
      for (const type of ['mousePressed', 'mouseReleased']) await cdp.send('Input.dispatchMouseEvent', { type, x: outer.x + inner.x + point.x, y: outer.y + inner.y + point.y, button: 'left', clickCount: 1 }, sessionId);
      await delay(300);
      assert.equal(await ev('!!document.fullscreenElement', artifact), !denied);
      if (denied) assert.match(await ev('document.body.innerText', artifact), /Fullscreen is unavailable/);
      else { await ev('document.exitFullscreen()', artifact); assert.equal(await ev('!!document.fullscreenElement', artifact), false); }
      assert.equal(await ev('location.hash', sessionId), '', 'embed controls never claim the parent fragment');
      await cdp.send('Target.closeTarget', { targetId });
    }
  } finally { cdp.close(); browser.stop(); parent.close(); embed.close(); }
});
