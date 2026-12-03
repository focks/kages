// A sanitizer fix cannot reach a version pinned to an older design-system
// build. These tests stand a fixture bundle hash in for "a previous sanitizer"
// (html@1.0.0 is the first) and check every surface refuses it, that the only
// way forward is a new version written through Store.patch, and that the
// re-pin every patch performs respects claims on root and every html block.
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { Store } from "./store.ts";
import { dispatch, type OpContext } from "../adapters/operations.ts";
import { sampleKage } from "../test-support/fixtures.ts";
import { HTML_AFFECTED_BUNDLES, HTML_AFFECTED_MESSAGE, htmlAffected } from "../runtime/html-security.ts";
import { importKey, verifyVersion } from "./crypto.ts";
import { embedHtml } from "../server/embed-html.ts";
import { exportArtifact } from "../export/artifact.ts";
import { screenshotDoc, DEFAULTS } from "../cli/screenshot.ts";
import currentAssets from "../../public/ds/assets.json" with { type: "json" };
import type { KageDoc } from "../engine/types.ts";

const FIXTURE = "sha384-previousHtmlSanitizerFixtureBuildpreviousHtmlSanitizerFixtureBu";
const A = "agent:author", B = "agent:other";
const htmlDoc = (markup = "<p>Hello <strong>world</strong></p>", type = "html"): KageDoc => ({
  ...sampleKage({ id: "h" }),
  blocks: { root: { type: "page", props: {}, slots: { children: ["hello", "body"] } }, hello: { type: "text", props: { text: "Hi" } }, body: { type, props: { markup } } },
});

/** A store whose only Kage is pinned to the fixture build, as if saved before a fix. */
function pinnedStore(doc: KageDoc, tamper: (d: KageDoc) => void = () => {}): Store {
  const s = new Store();
  for (const p of [A, B]) s.grant(p, "kages", ["read", "write", "admin"]);
  const created = s.create("kages", doc, { principal: A });
  assert.ok(created.ok, JSON.stringify(created));
  const snap = s.snapshot();
  const head = snap.kages[0].versions[0].doc;
  head.resolved!.assets!.integrity["bundle.js"] = FIXTURE;
  tamper(head);
  return Store.restore(snap);
}
const ctx = (store: Store, principal = A): OpContext => ({ store, author: { principal } });
const data = (r: any) => { assert.equal(r.ok, true, JSON.stringify(r.error)); return r.data; };
const affect = () => HTML_AFFECTED_BUNDLES.push({ integrity: FIXTURE, fixedIn: "test-build", changelog: "test" });

beforeEach(affect);
afterEach(() => { HTML_AFFECTED_BUNDLES.length = 0; });

test("affected means: pinned build on the list AND an html block in any spelling or composition", () => {
  const store = pinnedStore(htmlDoc());
  assert.equal(htmlAffected(store.head("h")!.doc), true);
  for (const type of ["core/html", "core/html@1", "ledger/html", "atelier/html@1"]) assert.equal(htmlAffected(pinnedStore(htmlDoc(undefined, type)).head("h")!.doc), true, type);
  const composed = pinnedStore({ ...sampleKage({ id: "h" }), blocks: { root: { type: "composition", props: { name: "c" } } }, compositions: { c: { inputs: {}, root: "x", blocks: { x: { type: "core/html@1", props: { markup: "<b>x</b>" } } } } } } as KageDoc);
  assert.equal(htmlAffected(composed.head("h")!.doc), true);
  assert.equal(htmlAffected(pinnedStore(sampleKage({ id: "h" })).head("h")!.doc), false, "no html block: untouched");
  HTML_AFFECTED_BUNDLES.length = 0;
  assert.equal(htmlAffected(store.head("h")!.doc), false, "rollback: the list emptied lifts the refusal");
});

test("migrate_kage plans then applies an asset upgrade: a new signed version on the current build, old one intact", () => {
  const store = pinnedStore(htmlDoc());
  const before = structuredClone(store.getVersion("h", 1));
  const plan = data(dispatch(ctx(store), "migrate_kage", { name: "h" }));
  assert.deepEqual(plan.assets, { pinned: FIXTURE, current: currentAssets.integrity["bundle.js"], affected: true });
  assert.equal(plan.wouldCreate, "v2");
  assert.equal(store.head("h")!.v, 1, "planning wrote nothing");
  const done = data(dispatch(ctx(store), "migrate_kage", { name: "h", apply: true }));
  assert.equal(done.applied, true);
  const v2 = store.head("h")!;
  assert.equal(v2.v, 2);
  assert.equal(v2.change.kind, "asset-upgrade");
  assert.equal(v2.parent, before!.ref);
  assert.equal(v2.doc.resolved!.assets!.integrity["bundle.js"], currentAssets.integrity["bundle.js"]);
  assert.equal(verifyVersion(importKey(store.snapshot().keys.find(([p]) => p === A)![1]).publicKey, v2), true);
  assert.equal(htmlAffected(v2.doc), false);
  assert.deepEqual(store.getVersion("h", 1), before, "v1 byte-identical: digest, signature and pins");
});

test("the upgrade validates under today's rules and writes nothing when they refuse the markup", () => {
  const store = pinnedStore(htmlDoc(), (d) => { (d.blocks.body.props as any).markup = "<p onclick=x>stored before the rule</p>"; });
  const r = dispatch(ctx(store), "migrate_kage", { name: "h", apply: true }) as any;
  assert.equal(r.ok, false);
  assert.equal(r.error.code, "invalid_content");
  assert.ok(JSON.stringify(r.error).includes("onclick"), "names the finding: " + JSON.stringify(r.error));
  assert.equal(store.head("h")!.v, 1);
});

test("an unaffected Kage with nothing to migrate still writes nothing", () => {
  const store = pinnedStore(htmlDoc());
  HTML_AFFECTED_BUNDLES.length = 0;
  const r = data(dispatch(ctx(store), "migrate_kage", { name: "h", apply: true }));
  assert.equal(r.applied, false);
  assert.equal(r.wouldCreate, null);
  assert.equal(store.head("h")!.v, 1);
});

test("another author's claim on an html block or root refuses the upgrade; the author's own claims do not", () => {
  // Every spelling of the html type is collected, so a claim on that block holds.
  for (const type of ["html", "core/html", "core/html@1", "ledger/html", "atelier/html@1"]) for (const block of ["body", "root"]) {
    const store = pinnedStore(htmlDoc(undefined, type));
    assert.ok(store.claimBlocks("h", [block], { principal: B }).ok);
    const r = dispatch(ctx(store), "migrate_kage", { name: "h", apply: true }) as any;
    assert.equal(r.ok, false); assert.equal(r.error.code, "claimed", type + " " + block);
    assert.equal(store.head("h")!.v, 1);
  }
  const store = pinnedStore(htmlDoc());
  assert.ok(store.claimBlocks("h", ["body", "root"], { principal: A }).ok);
  assert.equal(data(dispatch(ctx(store), "migrate_kage", { name: "h", apply: true })).applied, true);
});

test("patch re-pin respects html claims: empty and unrelated patches on an affected head, write and dry run agree", () => {
  for (const block of ["body", "root"]) for (const ops of [[], [{ op: "replace", path: "/blocks/hello/props/text", value: "Changed" }]]) {
    const store = pinnedStore(htmlDoc());
    assert.ok(store.claimBlocks("h", [block], { principal: B }).ok);
    const dry = data(dispatch(ctx(store), "validate_patch", { name: "h", ops }));
    const real = dispatch(ctx(store), "patch_kage", { name: "h", ops }) as any;
    assert.equal(dry.ok, false); assert.equal(dry.error.code, "claimed");
    assert.equal(real.ok, false); assert.equal(real.error.code, "claimed", block + " " + JSON.stringify(ops));
    assert.equal(store.head("h")!.v, 1);
    // The same patch on an unaffected head is today's behaviour: it succeeds.
    HTML_AFFECTED_BUNDLES.length = 0;
    assert.equal(data(dispatch(ctx(store), "validate_patch", { name: "h", ops })).ok, true, "unaffected dry run " + block);
    assert.equal((dispatch(ctx(store), "patch_kage", { name: "h", ops }) as any).ok, true, "unaffected " + block);
    affect();
  }
});

test("an identity-changing op on the upgrade path fails invalid_patch and writes nothing", () => {
  const store = pinnedStore(htmlDoc());
  const r = dispatch(ctx(store), "patch_kage", { name: "h", ops: [{ op: "replace", path: "/id", value: "other" }] }) as any;
  assert.equal(r.ok, false); assert.equal(r.error.code, "invalid_patch");
  assert.equal(store.head("h")!.v, 1);
});

test("every surface refuses an affected pin instead of rendering it", async () => {
  const store = pinnedStore(htmlDoc());
  const doc = store.head("h")!.doc;
  const preview = dispatch(ctx(store), "preview_kage", { name: "h" }) as any;
  assert.equal(preview.ok, false); assert.equal(preview.error.msg, HTML_AFFECTED_MESSAGE);
  const exported = dispatch(ctx(store), "export_kage", { name: "h", format: "artifact" }) as any;
  assert.equal(exported.ok, false); assert.equal(exported.error.msg, HTML_AFFECTED_MESSAGE);
  assert.throws(() => exportArtifact(doc, { tokensCss: "", bundleCss: "", bundleJs: "", runtimeJs: "" }), /known security flaw/);
  const embed = embedHtml(doc, "u", "https://kages.example.test", [], "i");
  assert.doesNotMatch(embed.html, /<iframe|<script/);
  assert.match(embed.html, /known security flaw/);
  assert.doesNotMatch(embed.csp, /script-src/);
  // render_kage and `kages screenshot` refuse before launching a browser.
  await assert.rejects(screenshotDoc(doc, { ...DEFAULTS, widths: [390], chrome: "/nonexistent-chrome" }), /known security flaw/);
  // The same pin without an html block renders as before.
  const plain = pinnedStore(sampleKage({ id: "h" }));
  assert.equal((dispatch(ctx(plain), "preview_kage", { name: "h" }) as any).ok, true);
  assert.match(embedHtml(plain.head("h")!.doc, "u", "https://kages.example.test", [], "i").html, /<iframe/);
  // After the upgrade the new version renders.
  data(dispatch(ctx(store), "migrate_kage", { name: "h", apply: true }));
  assert.equal((dispatch(ctx(store), "preview_kage", { name: "h" }) as any).ok, true);
});
