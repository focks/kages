// The youtube block plays in a host dialog, outside the artifact frame. Native
// dialog focus restoration cannot reach the play link across the frame
// boundary, and the dialog's Escape used to reach document-level listeners,
// so closing it also closed the Library sheet around the Kage.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Cdp, findChrome, launch } from '../cli/screenshot.ts';

const url = process.env.KAGES_TEST_URL;
const doc = {
  kages: '1.0', id: 'youtube-fixture', title: 'YouTube', system: 'core@1', root: 'root',
  blocks: {
    root: { type: 'page', slots: { children: ['video'] } },
    video: { type: 'youtube', props: { video: 'vBta1im1BqI', title: 'Fractions' } },
  },
};

test('closing the player (Escape or Close) returns focus to the play link and keeps Escape to the player', { skip: !url || !findChrome(), timeout: 90000 }, async () => {
  const browser = await launch(findChrome()!, process.env.KAGES_CHROME_NO_SANDBOX === '1'), cdp = await Cdp.connect(browser.wsUrl);
  try {
    let child: string | undefined;
    cdp.on((m, p) => { if (m === 'Target.attachedToTarget' && p.targetInfo.type === 'iframe' && !p.targetInfo.url.includes('youtube')) child ??= p.sessionId; });
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    await cdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true }, sessionId);
    await cdp.send('Page.enable', {}, sessionId);
    const top = async (expression: string) => (await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId)).result.value;
    const frame = async (expression: string) => (await cdp.send('Runtime.evaluate', { expression, returnByValue: true }, child!)).result.value;
    const wait = async (check: () => Promise<unknown>, what: string) => { for (let i = 0; i < 300; i++) { try { if (await check()) return; } catch { /* frame not attached yet */ } await new Promise((r) => setTimeout(r, 100)); } throw Error(what); };
    await cdp.send('Page.navigate', { url: url + '/render' }, sessionId);
    await wait(() => top('!!window.__kages?.ready'), 'render page ready');
    // Stands in for the Library sheet, which closes on a document-level Escape.
    await top("window.__escapes = 0; document.addEventListener('keydown', e => { if (e.key === 'Escape') window.__escapes++; })");
    await top(`window.__kages.render(${JSON.stringify(doc)}).then(r => r.ok)`);
    await wait(() => frame("!!document.querySelector('.kg-youtube__play')"), 'play link rendered');
    await frame("document.querySelector('.kg-youtube__play').focus(); document.querySelector('.kg-youtube__play').click()");
    await wait(() => top("!!document.querySelector('dialog[open]')"), 'player dialog opened');
    assert.equal(await top('document.activeElement?.textContent'), 'Close', 'the dialog takes focus');
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }, sessionId);
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }, sessionId);
    await wait(() => top("!document.querySelector('dialog')"), 'player dialog closed');
    assert.equal(await top('window.__escapes'), 0, 'Escape stays with the player');
    await wait(() => frame("document.activeElement?.classList.contains('kg-youtube__play')"), 'focus back on the play link');
    assert.equal(await top('document.activeElement?.tagName'), 'IFRAME');
    // The Close button takes the same path back.
    await frame("document.activeElement.blur(); document.querySelector('.kg-youtube__play').click()");
    await wait(() => top("!!document.querySelector('dialog[open]')"), 'player dialog reopened');
    await top("[...document.querySelectorAll('dialog button')].find(b => b.textContent === 'Close').click()");
    await wait(() => top("!document.querySelector('dialog')"), 'player dialog closed by Close');
    await wait(() => frame("document.activeElement?.classList.contains('kg-youtube__play')"), 'focus back on the play link after Close');
  } finally { cdp.close(); browser.stop(); }
});
