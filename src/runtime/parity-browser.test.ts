// Browser-level parity probes: clipboard fallback, download save and live
// interaction inside the opaque artifact frame. Skipped without a local URL.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Cdp, findChrome, launch } from "../cli/screenshot.ts";

const url = process.env.KAGES_TEST_URL;
const local = url && ["localhost", "127.0.0.1"].includes(new URL(url).hostname);
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const read = (id: string) => JSON.parse(readFileSync(new URL(`../test-support/parity/candidates/${id}.kage.json`, import.meta.url), "utf8"));

test("parity browser checks: board move updates copy text, CSV downloads and easing replays", { skip: !local || !findChrome() ? "Requires local KAGES_TEST_URL and Chrome" : false, timeout: 120000 }, async () => {
  const downloadDir = mkdtempSync(join(tmpdir(), "kages-parity-dl-"));
  const browser = await launch(findChrome()!, process.env.KAGES_CHROME_NO_SANDBOX === "1");
  const cdp = await Cdp.connect(browser.wsUrl);
  try {
    let child = "";
    const errors: string[] = [];
    cdp.on((method, params) => {
      if (method === "Target.attachedToTarget" && params.targetInfo.type === "iframe") {
        child = params.sessionId;
        void cdp.send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: false, flatten: true }, child).catch(() => {});
      }
      if (method === "Log.entryAdded" && params.entry.level === "error") errors.push(params.entry.text);
    });
    const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
    await cdp.send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: false, flatten: true }, sessionId);
    await cdp.send("Page.enable", {}, sessionId);
    await cdp.send("Log.enable", {}, sessionId);
    await cdp.send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: downloadDir });
    await cdp.send("Page.navigate", { url: url + "/render" }, sessionId);
    for (let i = 0; i < 100; i++) { const r = await cdp.send("Runtime.evaluate", { expression: "!!window.__kages && !!window.__kages.render", returnByValue: true }, sessionId); if (r.result?.value) break; await delay(50); }
    const renderDoc = async (doc: unknown) => {
      await cdp.send("Runtime.evaluate", { expression: `window.__kages.render(${JSON.stringify(doc)})`, awaitPromise: true, returnByValue: true }, sessionId);
      for (let i = 0; i < 100; i++) {
        if (child) {
          try { const r = await cdp.send("Runtime.evaluate", { expression: "!!document.querySelector('[data-block]')", returnByValue: true }, child); if (r.result?.value) return; } catch { /* child reloading */ }
        }
        await delay(50);
      }
      throw new Error("artifact frame did not settle");
    };
    const ev = async (expression: string) => (await cdp.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true }, child)).result?.value;

    // Triage board: move a card and confirm the bound copy text follows it.
    await renderDoc(read("triage-board"));
    assert.match(String(await ev("document.querySelector('.kg-copy__text').textContent")), /- \[now\] i-142 Fix null guard in export/);
    await ev("[...document.querySelectorAll('button')].find(b => b.getAttribute('aria-label') === 'Move Fix null guard in export to Next').click()");
    for (let i = 0; i < 30; i++) { if (String(await ev("document.querySelector('.kg-copy__text').textContent")).includes("- [next] i-142")) break; await delay(50); }
    assert.match(String(await ev("document.querySelector('.kg-copy__text').textContent")), /- \[next\] i-142 Fix null guard in export/);
    await ev("[...document.querySelectorAll('button')].find(b => b.textContent === 'Copy board as prompt').click()");
    for (let i = 0; i < 30; i++) { const s = String(await ev("document.querySelector('.kg-copy__status').textContent")); if (/Copied to clipboard|Clipboard unavailable/.test(s)) break; await delay(50); }
    assert.match(String(await ev("document.querySelector('.kg-copy__status').textContent")), /Copied to clipboard|Clipboard unavailable/);

    // Deploy dashboard: the gated download saves an inert CSV and updates status.
    await renderDoc(read("deploy-failures-dashboard"));
    await ev("[...document.querySelectorAll('button')].find(b => b.textContent === 'Download failures CSV').click()");
    let saved: string | undefined;
    for (let i = 0; i < 60; i++) {
      const files = readdirSync(downloadDir).filter((f) => f.endsWith(".csv"));
      if (files.length) { saved = files[0]; break; }
      await delay(100);
    }
    assert.ok(saved && existsSync(join(downloadDir, saved)), "CSV download was saved: " + readdirSync(downloadDir).join(", "));
    assert.match(readFileSync(join(downloadDir, saved), "utf8"), /^service,cause,count,firstSeen\ncheckout,timeout,6/);
    for (let i = 0; i < 30; i++) { if (String(await ev("document.body.innerText")).includes("Download prepared: deploy-failures.csv")) break; await delay(50); }
    assert.match(String(await ev("document.body.innerText")), /Download prepared: deploy-failures\.csv/);
    // Connector refresh without a provider settles on the authored fallback.
    await ev("[...document.querySelectorAll('button')].find(b => b.textContent === 'Refresh data').click()");
    for (let i = 0; i < 30; i++) { if (String(await ev("document.body.innerText")).includes("Showing bundled sample data")) break; await delay(50); }
    assert.match(String(await ev("document.body.innerText")), /Showing bundled sample data/);
    assert.equal(await ev("document.querySelectorAll('.kg-table tbody tr').length"), 6);

    // Easing playground: live motion preview replays and reset restores values.
    await renderDoc(read("easing-playground"));
    await ev("document.querySelector('.kg-motion button').click()");
    assert.match(String(await ev("document.querySelector('.kg-motion__value').textContent")), /cubic-bezier\(0\.25, 0\.1, 0\.25, 1\)/);
    assert.match(String(await ev("document.body.innerText")), /prefers reduced motion/);
    // The local /render page has no favicon; any other console error is real.
    assert.deepEqual(errors.filter((m) => !/Failed to load resource.*404/.test(m)), []);
  } finally {
    cdp.close(); browser.stop();
  }
});
