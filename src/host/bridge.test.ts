// Host-bridge capability gates, from oracle/runtime-security.feature. Each test
// pins a security boundary: storage scope, ask permission + billing, agent
// registration, connector approval, fetch allowlist, viewer minimalism, emit
// rate limit.

import { test } from "node:test";
import assert from "node:assert/strict";
import { HostBridge } from "./bridge.ts";
import type { KageDoc } from "../engine/types.ts";

const doc = (over: Partial<KageDoc> = {}): KageDoc => ({
  kages: "1.0", id: "k", title: "K", system: "core@1", root: "a", blocks: { a: { type: "shell" } },
  persist: { region: "personal", approvals: "shared" },
  sources: { orders: { from: "url", url: "https://api.shop.com/orders" } as any, evil: { from: "url", url: "https://evil.com/x" } as any },
  ...over,
});

test("storage: only persist keys, in their scope; shared warns", () => {
  const b = new HostBridge(doc());
  assert.equal(b.storageSet("transient", 1).ok, false, "non-persist key refused");
  assert.equal(b.storageSet("region", "west").ok, true);
  assert.equal(b.storageGet("region").value, "west");
  const shared = b.storageSet("approvals", ["ok"]);
  assert.ok(shared.ok);
  assert.match(shared.notice ?? "", /visible to everyone/);
});

test("ask: refused until first-use permission; then billed to the configured payer", async () => {
  const b = new HostBridge(doc(), { billing: "workspace", model: async () => "summary" });
  assert.equal((await b.ask("hi")).ok, false, "needs permission first");
  b.permitAsk();
  const r = await b.ask("hi");
  assert.ok(r.ok);
  assert.equal(r.value, "summary");
  assert.match(r.notice ?? "", /billed to: workspace/);
});

test("agent: only registered agents can be invoked, with the host's runner", async () => {
  const b = new HostBridge(doc(), { registeredAgents: ["acme/fulfilment"], agent: async (_id, input) => ({ got: input }) });
  assert.equal((await b.invokeAgent("acme/rogue", {})).ok, false);
  const r = await b.invokeAgent("acme/fulfilment", { n: 1 });
  assert.deepEqual(r.value, { got: { n: 1 } });
});

test("connectors need viewer approval", () => {
  const b = new HostBridge(doc(), { approvedConnectors: ["shopify"] });
  assert.ok(b.connectorCall("shopify").ok);
  assert.equal(b.connectorCall("stripe").ok, false);
});

test("connector: provider calls are approved, tool-allowlisted, bounded and rate-limited", async () => {
  const b = new HostBridge(doc(), {
    connectors: { shopify: async ({ tool, args }) => ({ tool, args, rows: [1, 2, 3, 4] }) },
    connectorTools: { shopify: ["list_orders"] },
    connectorMaxItems: 2,
    connectorLimit: 1,
    connectorTimeoutMs: 20,
  });
  assert.equal((await b.callConnector("shopify", "list_orders", { status: "open" })).error?.code, "not_approved");
  b.approveConnector("shopify");
  const ok = await b.callConnector("shopify", "list_orders", { status: "open" });
  assert.equal(ok.ok, true);
  assert.deepEqual(ok.value, { tool: "list_orders", args: { status: "open" }, rows: [1, 2] });
  assert.equal((await b.callConnector("shopify", "refund_order", {})).error?.code, "tool_not_allowed");
  assert.equal((await b.callConnector("stripe", "list", {})).error?.code, "not_approved");
  b.approveConnector("stripe");
  assert.equal((await b.callConnector("stripe", "list", {})).error?.code, "no_provider");
  assert.equal((await b.callConnector("shopify", "list_orders", {})).error?.code, "rate_limited");
  assert.equal((await b.callConnector("shopify", "bad tool!", {})).error?.code, "bad_tool");

  const slow = new HostBridge(doc({}), { approvedConnectors: ["slow"], connectorTools: { slow: ["read"] }, connectors: { slow: (_req) => new Promise((_r, reject) => { const t = setTimeout(() => reject(new Error("late")), 200); _req.signal.addEventListener("abort", () => { clearTimeout(t); reject(Object.assign(new Error("x"), { name: "AbortError" })); }); }) }, connectorTimeoutMs: 15 });
  assert.equal((await slow.callConnector("slow", "read", {})).error?.code, "timeout");

  // Without a tool list nothing runs, even after the viewer approved the connector.
  let ran = false;
  const unlisted = new HostBridge(doc({}), { approvedConnectors: ["crm"], connectors: { crm: async () => { ran = true; return null; } } });
  assert.equal((await unlisted.callConnector("crm", "delete_contact", {})).error?.code, "tool_not_allowed");
  assert.equal(ran, false);
});

test("fetch: only declared sources, only allowlisted URLs", () => {
  const b = new HostBridge(doc(), { fetchAllowlist: ["https://api.shop.com/"] });
  assert.ok(b.fetch("orders").ok, "declared + allowlisted");
  assert.equal(b.fetch("missing").ok, false, "undeclared source");
  assert.equal(b.fetch("evil").ok, false, "declared but off-allowlist");
});

test("viewer profile exposes name + avatar only, and only if offered", () => {
  assert.equal(new HostBridge(doc()).viewerProfile().ok, false);
  const b = new HostBridge(doc(), { viewer: { name: "Ada", avatar: "a.png" } });
  assert.deepEqual(b.viewerProfile().value, { name: "Ada", avatar: "a.png" });
});

test("emit is rate-limited", () => {
  const b = new HostBridge(doc(), { emitLimit: 2 });
  assert.ok(b.emit("x", {}).ok);
  assert.ok(b.emit("x", {}).ok);
  assert.equal(b.emit("x", {}).ok, false);
});

test("download: only inert text MIME types, plain basenames, bounded and rate-limited", () => {
  const b = new HostBridge(doc(), { downloadMaxBytes: 20, downloadLimit: 2 });
  assert.equal(b.download({ filename: "report.csv", mime: "text/csv", content: "a,b\n1,2" }).ok, true);
  assert.deepEqual(b.download({ filename: "report.json", mime: "application/json; charset=utf-8", content: { ok: true } }).value, { filename: "report.json", mime: "application/json", bytes: 16 });
  for (const [req, code] of [
    [{ filename: "../x.csv", mime: "text/csv", content: "a" }, "bad_filename"],
    [{ filename: "/x.csv", mime: "text/csv", content: "a" }, "bad_filename"],
    [{ filename: "x.html", mime: "text/html", content: "<script>x</script>" }, "bad_mime"],
    [{ filename: "x.svg", mime: "image/svg+xml", content: "<svg/>" }, "bad_mime"],
    [{ filename: "x.csv", mime: "text/csv", content: { not: "text" } }, "bad_content"],
    [{ filename: "x.csv", mime: "text/csv", content: "x".repeat(30) }, "too_large"],
  ] as const) assert.equal(b.download(req as any).error?.code, code, JSON.stringify(req));
  assert.equal(b.download({ filename: "x.csv", mime: "text/csv", content: "a" }).error?.code, "rate_limited");
});

// --- live data: load() adds network hardening on top of the fetch gates -------

const reply = (body: string, type = "application/json", status = 200) => async () => ({ ok: status < 400, status, headers: { get: (n: string) => (n.toLowerCase() === "content-type" ? type : null) }, text: async () => body });
const live = (fetcher: any, source: Record<string, unknown> = {}, cfg: Record<string, unknown> = {}) =>
  new HostBridge(doc({ sources: { s: { from: "url", url: "https://api.shop.com/orders", ...source } as any } }), { fetchAllowlist: ["https://api.shop.com/"], fetcher, ...cfg });

test("load: returns parsed JSON from a declared, allowlisted https source", async () => {
  const r = await live(reply('{"data":{"items":[1,2,3]}}'), { path: "data.items" }).load("s");
  assert.deepEqual(r.value, [1, 2, 3]);
});

test("load: undeclared or off-allowlist sources never reach the network", async () => {
  let calls = 0;
  const f = async () => { calls++; return reply("{}")(); };
  assert.equal((await live(f).load("nope")).error?.code, "unknown_source");
  assert.equal((await new HostBridge(doc(), { fetchAllowlist: ["https://api.shop.com/"], fetcher: f as any }).load("evil")).error?.code, "not_allowlisted");
  assert.equal((await new HostBridge(doc(), { fetcher: f as any }).load("orders")).error?.code, "not_allowlisted", "empty allowlist denies everything");
  assert.equal(calls, 0);
});

test("load: refuses insecure, credentialed and private targets", async () => {
  const f = async () => reply("{}")();
  for (const [url, code] of [["http://api.shop.com/x", "insecure_url"], ["https://u:p@api.shop.com/x", "bad_url"], ["https://127.0.0.1/x", "private_host"], ["https://192.168.1.5/x", "private_host"], ["https://169.254.169.254/x", "private_host"], ["https://localhost/x", "private_host"], ["https://[::1]/x", "private_host"], ["not a url", "bad_url"]] as const) {
    const b = new HostBridge(doc({ sources: { s: { from: "url", url } as any } }), { fetchAllowlist: ["https://api.shop.com/", "http://api.shop.com/", "https://127.0.0.1/", "https://192.168.1.5/", "https://169.254.169.254/", "https://localhost/", "https://[::1]/"], fetcher: f as any });
    assert.equal((await b.load("s")).error?.code, code, url);
  }
});

test("load: request carries no credentials, follows no redirects, asks for JSON only", async () => {
  let seen: any;
  await live(async (_u: string, init: any) => { seen = init; return reply("{}")(); }).load("s");
  assert.equal(seen.method, "GET"); assert.equal(seen.credentials, "omit"); assert.equal(seen.redirect, "error"); assert.deepEqual(seen.headers, { accept: "application/json" });
});

test("load: rejects non-JSON, errors, oversized bodies and hangs without throwing", async () => {
  assert.equal((await live(reply("<html>", "text/html")).load("s")).error?.code, "not_json");
  assert.equal((await live(reply("{}", "application/json", 500)).load("s")).error?.code, "http_error");
  assert.equal((await live(reply("x".repeat(50))).load("s")).error?.code, "load_failed", "invalid JSON");
  assert.equal((await live(reply('"' + "x".repeat(50) + '"'), {}, { fetchMaxBytes: 10 }).load("s")).error?.code, "too_large");
  assert.equal((await live(() => { throw new Error("boom"); }).load("s")).error?.code, "load_failed");
  const hang = (_u: string, init: any) => new Promise((_r, rej) => init.signal.addEventListener("abort", () => rej(Object.assign(new Error("x"), { name: "AbortError" }))));
  assert.equal((await live(hang, {}, { fetchTimeoutMs: 20 }).load("s")).error?.code, "timeout");
});

test("load: strips prototype keys, bounds arrays and tolerates a missing path", async () => {
  const body = '{"__proto__":{"polluted":true},"constructor":1,"rows":[1,2,3,4,5],"ok":{"__proto__":2,"v":1}}';
  const r = await live(reply(body), {}, {}).load("s");
  const v = r.value as any;
  assert.equal(Object.prototype.hasOwnProperty.call(v, "__proto__"), false); assert.equal(({} as any).polluted, undefined);
  assert.equal(Object.prototype.hasOwnProperty.call(v, "constructor"), false); assert.deepEqual(v.ok, { v: 1 });
  assert.deepEqual(((await live(reply(body), { maxItems: 2 }).load("s")).value as any).rows, [1, 2]);
  assert.equal((await live(reply(body), { path: "nope.deeper" }).load("s")).value, null);
});

import { urlAllowed } from "./bridge.ts";
test("allowlist: lookalike hosts, userinfo tricks and sibling paths are not covered by an allowed origin", () => {
  const list = ["https://api.example.com"];
  assert.equal(urlAllowed("https://api.example.com/data", list), true);
  assert.equal(urlAllowed("https://api.example.com", list), true);
  for (const bad of ["https://api.example.com.evil.test/data", "https://api.example.com@evil.test/data", "https://evil.test/https://api.example.com/", "https://api.example.comevil.test/", "http://api.example.com/data", "https://api.example.com:8443/data", "https://sub.api.example.com/data", "not a url", ""]) assert.equal(urlAllowed(bad, list), false, bad);
  assert.equal(urlAllowed("https://API.example.com/x", list), true, "host case does not matter");
  assert.equal(urlAllowed("https://api.example.com:443/x", list), true, "the default port is the same origin");
});

test("allowlist: a path entry matches whole segments only", () => {
  const list = ["https://api.example.com/v1"];
  for (const ok of ["https://api.example.com/v1", "https://api.example.com/v1/orders", "https://api.example.com/v1/"]) assert.equal(urlAllowed(ok, list), true, ok);
  for (const bad of ["https://api.example.com/v10", "https://api.example.com/v1evil", "https://api.example.com/", "https://api.example.com/v2/v1", "https://api.example.com/v1/../v2"]) assert.equal(urlAllowed(bad, list), false, bad);
  assert.equal(urlAllowed("https://api.example.com/v1/x", ["https://api.example.com/v1/"]), true);
  assert.equal(urlAllowed("https://api.example.com/v1", ["https://api.example.com/v1/"]), false, "a directory entry does not cover the bare path");
  assert.equal(urlAllowed("https://x.test/", ["https://", "http://", "not", "*"]), false, "degenerate entries allow nothing");
  assert.equal(urlAllowed("https://x.test/", []), false);
});

test("fetch gate: a lookalike host is refused end to end", () => {
  const b = new HostBridge(doc({ sources: { s: { from: "url", url: "https://api.shop.com.evil.test/orders" } as any } }), { fetchAllowlist: ["https://api.shop.com/"] });
  assert.equal(b.fetch("s").error?.code, "not_allowlisted");
});
