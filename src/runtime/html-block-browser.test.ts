// The html block in real Chrome, on both surfaces that render it: the sandbox
// frame (the /render page, as every app view uses) and the exported artifact
// page, where our frame and CSP are absent and the sanitizer is the only
// defence. A local https server with a throwaway certificate stands in for an
// attacker's image host, so the headers it records are what Chrome really sent.
// The frame cases skip without KAGES_TEST_URL; all skip without Chrome.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer as createHttps, type Server as HttpsServer } from "node:https";
import { createServer as createHttp, type Server as HttpServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Cdp, findChrome, launch } from "../cli/screenshot.ts";
import { artifactTestPage } from "../test-support/artifact-page.ts";
import { realistic100k } from "../test-support/html-sample.ts";
import { sanitizeHtml, linkUrl, mediaUrl, HTML_REFUSAL } from "../engine/html.js";
import type { KageDoc } from "../engine/types.ts";

const url = process.env.KAGES_TEST_URL;
const chrome = findChrome();
const skipPage = !chrome;
const skipFrame = !chrome || !url;
const corpus = JSON.parse(readFileSync("src/engine/__fixtures__/html-hostile-corpus.json", "utf8")) as { id: string; markup: string }[];
const GIF = Buffer.from("R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==", "base64");
const EMAIL = "reader@example.test", SECRET = "s3cret-value";

// --- the attacker's image host and the page host ----------------------------

type Seen = { host: string; path: string; headers: Record<string, string | string[] | undefined> };
const seen: Seen[] = [];
let tls: HttpsServer | undefined, pageHost: HttpServer | undefined, tlsPort = 0, pagePort = 0;
const pages = new Map<string, string>();
const A = () => `https://127.0.0.1:${tlsPort}`, B = () => `https://localhost:${tlsPort}`;

before(async () => {
  if (!chrome) return;
  pageHost = createHttp((req, res) => {
    const body = pages.get(req.url ?? "");
    if (body) return void res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(body);
    res.writeHead(404).end();
  });
  await new Promise<void>((r) => pageHost!.listen(0, "127.0.0.1", () => r()));
  pagePort = (pageHost.address() as { port: number }).port;
  const dir = mkdtempSync(join(tmpdir(), "kages-html-tls-"));
  try { execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", join(dir, "k.pem"), "-out", join(dir, "c.pem"), "-days", "1", "-subj", "/CN=127.0.0.1"], { stdio: "ignore" }); }
  catch { return; }
  tls = createHttps({ key: readFileSync(join(dir, "k.pem")), cert: readFileSync(join(dir, "c.pem")) }, (req, res) => {
    const host = String(req.headers.host).split(":")[0], path = req.url ?? "/";
    seen.push({ host, path, headers: req.headers });
    const cors = { "access-control-allow-origin": "*" };
    if (path.startsWith("/img/hop1")) return void res.writeHead(302, { ...cors, location: `${B()}/img/hop2.gif?step=2` }).end();
    if (path.startsWith("/img/back")) return void res.writeHead(302, { ...cors, location: `${A()}/img/ok.gif?step=back` }).end();
    res.writeHead(200, { "content-type": "image/gif", ...(path.startsWith("/img/nocors") ? {} : cors) }).end(GIF);
  });
  await new Promise<void>((r) => tls!.listen(0, "127.0.0.1", () => r()));
  tlsPort = (tls.address() as { port: number }).port;
});
after(() => { tls?.close(); pageHost?.close(); });

// --- one harness for both surfaces -------------------------------------------

type Ev = (s: string) => Promise<any>;
interface Run { ev: Ev; requests: string[]; settleMs: number }
const doc = (blocks: Record<string, unknown>, extra: Partial<KageDoc> = {}): KageDoc => ({ kages: "1.0", id: "html-browser", title: "Html browser check", system: "core", root: "page", blocks: { page: { type: "page", props: { width: "reading" }, slots: { children: Object.keys(blocks) } }, ...blocks }, ...extra } as KageDoc);

async function open(surface: "frame" | "page", kage: KageDoc, until: string, check: (r: Run) => Promise<void>) {
  const browser = await launch(chrome!, process.env.KAGES_CHROME_NO_SANDBOX === "1"), cdp = await Cdp.connect(browser.wsUrl);
  const requests: string[] = [];
  try {
    await cdp.send("Security.setIgnoreCertificateErrors", { ignore: true });
    let child: string | undefined;
    const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" }), { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
    cdp.on((m, p) => {
      if (m === "Network.requestWillBeSent") requests.push(p.request.url);
      // The frame is held until its network log is on, so no request escapes the count.
      if (m === "Target.attachedToTarget" && p.targetInfo.type === "iframe") {
        child = p.sessionId;
        void cdp.send("Network.enable", {}, p.sessionId).then(() => cdp.send("Runtime.runIfWaitingForDebugger", {}, p.sessionId));
      }
    });
    await cdp.send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: true, flatten: true }, sessionId);
    await cdp.send("Network.enable", {}, sessionId);
    await cdp.send("Page.enable", {}, sessionId);
    // A non-fresh profile: the image hosts already hold cookies a plain <img> would send.
    if (tls) for (const host of [A(), B()]) await cdp.send("Network.setCookie", { name: "track", value: "1", url: host + "/", secure: true, sameSite: "None" }, sessionId);
    const raw = async (s: string, sid: string) => { const r = await cdp.send("Runtime.evaluate", { expression: s, returnByValue: true, awaitPromise: true }, sid); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; };
    const target = () => (surface === "frame" ? child : sessionId);
    const ev: Ev = (s) => raw(s, target()!);
    const wait = async (s: string, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (target() && (await raw(`(() => { try { return !!(${s}); } catch (e) { return false; } })()`, target()!))) return; } catch { /* not ready */ } await new Promise((r) => setTimeout(r, 50)); } throw new Error("Timed out: " + s); };
    let settleMs = 0;
    if (surface === "frame") {
      await cdp.send("Page.navigate", { url: url + "/render" }, sessionId);
      for (let i = 0; i < 300 && !(await raw("!!window.__kages?.ready", sessionId).catch(() => false)); i++) await new Promise((r) => setTimeout(r, 100));
      const t = Date.now();
      await raw(`window.__kages.render(${JSON.stringify(kage)})`, sessionId);
      settleMs = Date.now() - t;
      await wait(until);
    } else {
      const path = "/page-" + Math.random().toString(36).slice(2) + ".html";
      pages.set(path, artifactTestPage(kage));
      const t = Date.now();
      await cdp.send("Page.navigate", { url: `http://127.0.0.1:${pagePort}${path}` }, sessionId);
      await wait(until);
      settleMs = Date.now() - t;
    }
    await check({ ev, requests, settleMs });
  } finally { cdp.close(); browser.stop(); }
}
const both = (name: string, fn: (surface: "frame" | "page") => Promise<void>, timeout = 120000) => {
  test(name + " (sandbox frame)", { skip: skipFrame, timeout }, () => fn("frame"));
  test(name + " (exported page)", { skip: skipPage, timeout }, () => fn("page"));
};

/** Every element under .kg-html as [tag, {attr: value}], checked in Node. */
const DOM_DUMP = `[...document.querySelectorAll('.kg-html *')].map(e => [e.localName, Object.fromEntries([...e.attributes].map(a => [a.name, a.value]))])`;
const KEEP = new Set("p br hr h2 h3 h4 h5 h6 blockquote pre a strong b em i u s del ins mark small sub sup code kbd samp var abbr cite q dfn time span wbr div section article aside header footer figure figcaption ul ol li dl dt dd table caption colgroup col thead tbody tfoot tr th td img details summary".split(" "));

both("the hostile corpus renders inert: allowlisted DOM, no handlers, no script ran, no third-party request", async (surface) => {
  const blocks = Object.fromEntries(corpus.map((c, i) => ["c" + i, { type: "html", props: { markup: c.markup } }]));
  await open(surface, doc(blocks), "document.querySelectorAll('.kg-html').length === " + corpus.length, async ({ ev, requests }) => {
    await new Promise((r) => setTimeout(r, 500));
    assert.equal(await ev("typeof window.__kgPwned"), "undefined");
    const dump = (await ev(DOM_DUMP)) as [string, Record<string, string>][];
    assert.ok(dump.length > 20);
    for (const [tag, attrs] of dump) {
      assert.ok(KEEP.has(tag), "element " + tag);
      for (const [k, v] of Object.entries(attrs)) {
        assert.ok(!/^on/i.test(k), "handler " + k);
        if (k === "href") assert.ok(linkUrl(v) !== undefined, "href " + v);
        if (k === "src") assert.equal(mediaUrl(v), v, "src " + v);
      }
    }
    assert.deepEqual(requests.filter((u) => /\.test\b|evil|tracker|attacker/.test(u)), []);
  });
});

both("the containment styles and layout utilities reach the surface", async (surface) => {
  await open(surface, doc({ h: { type: "html", props: { markup: '<div class="cols-2"><p>a</p><p>b</p></div>' } } }), "document.querySelector('.kg-html__cols-2')", async ({ ev }) => {
    const s = await ev(`(() => { const w = getComputedStyle(document.querySelector('.kg-html')), u = getComputedStyle(document.querySelector('.kg-html__cols-2')); return { contain: w.contain, overflow: w.overflowX, isolation: w.isolation, position: w.position, display: u.display, cols: u.gridTemplateColumns }; })()`);
    assert.match(s.contain, /paint/);
    assert.notEqual(s.overflow, "visible");
    assert.equal(s.isolation, "isolate");
    assert.equal(s.position, "relative");
    assert.equal(s.display, "grid");
    assert.equal(s.cols.split(" ").length, 2, s.cols);
  });
});

/** Seeded-state documents whose html markup is computed: each must be refused before anything mounts. */
const computed = (): [string, KageDoc][] => {
  const img = { $tpl: `<img src="${A()}/img/ok.gif?e={{state.email}}&s={{state.secret}}" alt="x">` };
  const base = { state: { email: EMAIL, secret: SECRET } } as Partial<KageDoc>;
  return [
    ["$tpl", doc({ h: { type: "html", props: { markup: img } } }, base)],
    ["bind", doc({ h: { type: "html", props: { markup: "<p>ok</p>" }, bind: { markup: img } } }, base)],
    ["props.x", doc({ h: { type: "html", props: { markup: "<p>ok</p>", x: { core: { markup: img } } } } }, base)],
    ["$input", doc({ h: { type: "composition", props: { name: "card", inputs: { m: img } } } }, { ...base, compositions: { card: { inputs: { m: { type: "string" } }, root: "x", blocks: { x: { type: "core/html@1", props: { markup: { $input: "m" } } } } } } as never })],
  ];
};
both("expression markup is refused before mount, with no request carrying reader state", async (surface) => {
  for (const [name, kage] of computed()) {
    const before = seen.length;
    await open(surface, kage, "document.querySelector('[role=alert]')", async ({ ev, requests }) => {
      await new Promise((r) => setTimeout(r, 400));
      assert.ok(String(await ev("document.body.innerText")).includes(HTML_REFUSAL), name);
      assert.equal(await ev("document.querySelectorAll('img, .kg-html').length"), 0, name);
      assert.deepEqual(requests.filter((u) => u.includes(EMAIL) || u.includes(encodeURIComponent(EMAIL)) || u.includes(SECRET) || (tlsPort > 0 && u.includes(":" + tlsPort))), [], name);
    });
    assert.equal(seen.length, before, name + ": the image host saw nothing");
  }
});

both("remote images go out with no cookies, no referrer and exactly the author's URL, across redirects", async (surface) => {
  if (!tls) return;
  const start = seen.length;
  const markup = `<p><img src="${A()}/img/ok.gif?id=direct&q=1" alt="direct"><img src="${A()}/img/nocors.gif?id=nocors" alt="no cors"><img src="${A()}/img/hop1.gif?id=hop" alt="hop"><img src="${B()}/img/back.gif?id=back" alt="back">`
    + `<img src="http://127.0.0.1:${tlsPort}/img/ok.gif?id=http" alt="http"><img src="data:image/svg+xml;base64,PHN2Zy8+" alt="svg"></p>`;
  await open(surface, doc({ h: { type: "html", props: { markup } } }), "document.querySelectorAll('.kg-html img').length === 4", async ({ ev }) => {
    // lazy images below the fold would never load; these are at the top of a short page.
    for (let i = 0; i < 200 && !(await ev("[...document.querySelectorAll('.kg-html img')].every(i => i.complete)")); i++) await new Promise((r) => setTimeout(r, 50));
    const imgs = await ev("[...document.querySelectorAll('.kg-html img')].map(i => [i.alt, i.naturalWidth > 0, i.crossOrigin, i.referrerPolicy])");
    assert.deepEqual(imgs, [["direct", true, "anonymous", "no-referrer"], ["no cors", false, "anonymous", "no-referrer"], ["hop", true, "anonymous", "no-referrer"], ["back", true, "anonymous", "no-referrer"]]);
  });
  const hits = seen.slice(start);
  for (const h of hits) {
    assert.equal(h.headers.cookie, undefined, "cookie sent on " + h.host + h.path);
    assert.equal(h.headers.referer, undefined, "referer sent on " + h.host + h.path);
    assert.ok(!/id=(http|svg)/.test(h.path), "a refused source was fetched: " + h.path);
  }
  const paths = hits.map((h) => h.host + h.path);
  for (const p of ["127.0.0.1/img/ok.gif?id=direct&q=1", "127.0.0.1/img/nocors.gif?id=nocors", "127.0.0.1/img/hop1.gif?id=hop", "localhost/img/hop2.gif?step=2", "localhost/img/back.gif?id=back", "127.0.0.1/img/ok.gif?step=back"]) assert.ok(paths.includes(p), p + " in " + paths.join(", "));
});

test("ids are unique per rendered occurrence and every fragment link stays inside its own block", { skip: skipFrame, timeout: 120000 }, async () => {
  const markup = '<h2 id="top">T</h2><p><a href="#top">up</a> <a href="#missing">elsewhere</a></p><p id="top">dup</p>';
  const kage = doc({
    once: { type: "html", props: { markup } },
    rep: { type: "html", props: { markup }, repeat: { each: [1, 2, 3] } },
    c1: { type: "composition", props: { name: "card" } },
    c2: { type: "composition", props: { name: "card" } },
  }, { compositions: { card: { inputs: {}, root: "x", blocks: { x: { type: "html", props: { markup } } } } } as never });
  kage.blocks.page.slots = { children: ["once", "once", "rep", "c1", "c2"] };
  await open("frame", kage, "document.querySelectorAll('.kg-html').length >= 6", async ({ ev }) => {
    const r = await ev(`(() => { const ids = [...document.querySelectorAll('[id]')].map(e => e.id); const blocks = [...document.querySelectorAll('.kg-html')]; return { blocks: blocks.length, ids, dup: ids.length - new Set(ids).size, local: blocks.every(b => [...b.querySelectorAll('a[href^="#kg-html-"]')].every(a => b.contains(document.getElementById(a.getAttribute('href').slice(1))))), rewritten: blocks.every(b => b.querySelector('a[href^="#kg-html-"]')), kept: blocks.every(b => b.querySelector('a[href="#missing"]')) }; })()`);
    assert.ok(r.blocks >= 6, JSON.stringify(r));
    assert.equal(r.dup, 0, JSON.stringify(r.ids));
    assert.equal(r.local, true);
    assert.equal(r.rewritten, true);
    assert.equal(r.kept, true, "a fragment with no target in its block stays an ordinary fragment");
  });
});

const ADVERSARIAL = ["grid-template-columns: repeat(100000000, 1px)", "grid-template-columns: repeat(13, 1fr)", "grid-template-columns: " + Array(13).fill("1fr").join(" "), "width: 1e308px", "width: 99999999px", "font-size: 100000%", "letter-spacing: 1000em", "color: " + "var(--kg-a, ".repeat(50) + "red" + ")".repeat(50), "color: rgb(rgb(1,2,3),2,3)", "grid-template-columns: minmax(minmax(1px, 2px), 1fr)", "color: " + "a".repeat(5000), Array.from({ length: 1000 }, () => "color: red").join(";")];
both("adversarial CSS, stored unchecked, renders fast and stays inside its column", async (surface) => {
  const markup = ADVERSARIAL.map((css) => `<div style="${css}">x</div>`).join("") + '<table><tbody><tr><td colspan="1000000000">x</td></tr></tbody></table>';
  await open(surface, doc({ h: { type: "html", props: { markup } } }), "document.querySelector('.kg-html')", async ({ ev, settleMs }) => {
    const m = await ev(`new Promise(done => { let longest = 0; new PerformanceObserver(l => { for (const e of l.getEntries()) longest = Math.max(longest, e.duration); }).observe({ type: 'longtask', buffered: true }); const t = performance.now(); const b = document.querySelector('.kg-html').getBoundingClientRect(), col = (() => { let e = document.querySelector('.kg-html').parentElement; while (e && e.getBoundingClientRect().width === 0) e = e.parentElement; return e.getBoundingClientRect(); })(); const layout = performance.now() - t; requestAnimationFrame(() => done({ layout, longest, width: b.width, col: col.width })); })`);
    assert.ok(settleMs < 2000, "ready in " + settleMs + "ms");
    assert.ok(m.layout < 100, "layout " + m.layout);
    assert.ok(m.width <= m.col + 1, JSON.stringify(m));
    console.log(`# html adversarial css ${surface}: ready ${settleMs}ms, layout ${m.layout.toFixed(1)}ms, longest task ${m.longest.toFixed(1)}ms, block ${m.width}px in ${m.col}px`);
  });
});

/** Ordinary content, written so a browser's parser and ours must agree (explicit tbody, no inter-cell whitespace). */
const BENIGN = [
  "<p>Hello <strong>bold</strong> and <em>em</em>.</p>",
  "<h2>Title</h2><p>a<br>b</p><hr><p>c &amp; d &lt;e&gt; &mdash; f</p>",
  "<ul><li>one</li><li>two <code>x</code></li></ul><ol start=\"3\"><li>three</li></ol>",
  "<table><thead><tr><th scope=\"col\">k</th><th>v</th></tr></thead><tbody><tr><td colspan=\"2\">x</td></tr></tbody></table>",
  "<blockquote><p>quote</p><cite>who</cite></blockquote><pre>line 1\nline 2</pre>",
  "<details open=\"\"><summary>More</summary><p>Hidden <a href=\"https://example.test/x\">link</a></p></details>",
  "<dl><dt>term</dt><dd>definition</dd></dl><figure><img src=\"/a.png\" alt=\"A\"><figcaption>cap</figcaption></figure>",
  "<p>open paragraph<p>second</p><div class=\"cols-2\"><span title=\"t\" lang=\"en\" dir=\"ltr\">s</span></div>",
];
test("Node and the bundle build identical trees, and ordinary content matches the browser's parser", { skip: skipPage, timeout: 120000 }, async () => {
  await open("page", doc({ t: { type: "text", props: { text: "host page" } } }), "document.body.innerText.includes('host page')", async ({ ev }) => {
    const inputs = [...corpus.map((c) => c.markup), ...BENIGN];
    const browser = await ev(`${JSON.stringify(inputs)}.map(m => JSON.stringify(window.Kages.sanitizeHtml(m)))`);
    inputs.forEach((m, i) => assert.equal(browser[i], JSON.stringify(sanitizeHtml(m)), "tree " + i));
    const parsed = await ev(`(() => {
      const BOOL = { open: 1, reversed: 1 };
      const walk = n => [...n.childNodes].map(c => c.nodeType === 3 ? c.data : c.nodeType === 1 ? [c.localName, Object.fromEntries([...c.attributes].map(a => [a.name, BOOL[a.name] ? true : a.value])), ...walk(c)] : null).filter(x => x !== null).reduce((out, x) => { if (typeof x === 'string' && typeof out[out.length - 1] === 'string') out[out.length - 1] += x; else out.push(x); return out; }, []);
      return ${JSON.stringify(BENIGN)}.map(m => JSON.stringify(walk(new DOMParser().parseFromString(m, 'text/html').body)));
    })()`);
    BENIGN.forEach((m, i) => assert.equal(JSON.stringify(sanitizeHtml(m).nodes), parsed[i], "benign " + i + ": " + m));
  });
});

test("sanitizer timing for a 100 KB block in Chrome", { skip: skipPage, timeout: 120000 }, async () => {
  const block = realistic100k();
  await open("page", doc({ t: { type: "text", props: { text: "host page" } } }), "document.body.innerText.includes('host page')", async ({ ev }) => {
    const times = await ev(`(() => { const m = ${JSON.stringify(block)}, out = []; for (let i = 0; i < 22; i++) { const t = performance.now(); window.Kages.sanitizeHtml(m); out.push(performance.now() - t); } return out.slice(2).sort((a, b) => a - b); })()`);
    const median = (times[9] + times[10]) / 2;
    console.log(`# html sanitize 100KB chrome median ${median.toFixed(2)}ms over 20 runs`);
    if (process.env.KAGES_HTML_TIMINGS) writeFileSync(process.env.KAGES_HTML_TIMINGS, JSON.stringify({ chromeMedianMs: median, runs: 20, chars: block.length }) + "\n");
    assert.ok(median < 200, "median " + median);
  });
});
