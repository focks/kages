// Review round 1 of "design systems are Kages" (fleet REVIEW.md, findings F1–F7 and the admin-only default
// control). Each test pins one finding: an aliased design id (its Kage had to take another name), the shared
// validator, the shared read gate, the design limit, migration authorship, kind changes and alias links.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Store, type StoreSnapshot } from "../store/store.ts";
import { dispatch, type OpContext } from "./operations.ts";
import { sampleKage } from "../test-support/fixtures.ts";
import { reviewDocument } from "../engine/advice.ts";

const data = (r: unknown) => { const x = r as { ok: boolean; data: any; error?: { msg: string } }; assert.ok(x.ok, x.error?.msg); return x.data; };
const code = (r: unknown) => (r as { ok: false; error: { code: string } }).error?.code;
const at = "2026-12-01T00:00:00.000Z";

function ctx(store = new Store(), principal = "agent:t", repo = "kages"): OpContext {
  store.grant(principal, repo, ["read", "write", "publish", "admin"]);
  return { store, author: { principal } };
}
const designDoc = (over: Record<string, unknown> = {}) => ({
  kages: "1.0", kind: "design-system", id: "brandy", title: "Brandy", system: "core", root: "design", blocks: {},
  designSystem: { base: "core", colors: { light: { accent: "#0b5fff" } } }, ...over,
});
/** A #61 workspace: legacy design records (no Kage yet) with their books loaded. */
function legacy(records: Array<{ id: string; updatedBy?: string; default?: boolean }>, grants: Array<[string, string]> = [["user:ada", "kages"]]): Store {
  const base = new Store();
  for (const [p, r] of grants) base.grant(p, r, ["read", "write", "publish", "admin"]);
  return Store.restore({
    ...(base.snapshot() as StoreSnapshot),
    designs: records.map((r) => ({ id: r.id, def: { id: r.id, name: r.id.toUpperCase(), base: "core" }, revision: 1, ...(r.default ? { default: true } : {}), updatedAt: at, updatedBy: r.updatedBy ?? "user:ada", book: { readme: `# ${r.id}` } })),
  } as unknown as StoreSnapshot);
}

test("F1: a new design whose id is an ordinary Kage's name gets an aliased Kage, and a refused import leaves nothing", () => {
  const c = ctx();
  data(dispatch(c, "create_kage", { doc: sampleKage({ id: "brand" }) }));
  const r = data(dispatch(c, "set_design", { definition: { id: "brand", name: "Brand", base: "core" } }));
  assert.equal(r.id, "brand");
  assert.equal(r.kage.name, "brand-design");
  assert.equal(c.store.head("brand-design")!.doc.kind, "design-system");
  assert.equal(data(dispatch(c, "set_design", { definition: { id: "brand", name: "Brand 2", base: "core" } })).kage.version, 2, "the alias is versioned, not duplicated");
  // A refused write (into a project the admin may not write) creates no Kage and no index record.
  const w = new Store(); w.grant("agent:a", "kages", ["read", "write", "admin"]); w.grant("agent:b", "other", ["write"]);
  const before = w.list().length;
  assert.equal(code(dispatch({ store: w, author: { principal: "agent:a" } }, "set_design", { definition: { id: "nope", name: "Nope", base: "core" }, repo: "other" })), "forbidden");
  assert.equal(w.list().length, before);
  assert.equal(w.designKage("nope"), undefined);
});

test("F1/F7: a migrated alias re-imports by its displayed Kage name, and its id resolves to that Kage's link", () => {
  const store = legacy([{ id: "legacy" }]);
  const c = { store, author: { principal: "user:ada" } };
  data(dispatch(c, "create_kage", { doc: sampleKage({ id: "legacy" }), design: "" }));
  assert.equal(data(dispatch(c, "migrate_designs", {})).migrated[0].kage, "legacy-design");
  const again = data(dispatch(c, "set_design", { definition: { id: "legacy-design", name: "Legacy", base: "core" } }));
  assert.equal(again.id, "legacy");
  assert.equal(again.kage.name, "legacy-design");
  assert.equal(again.kage.version, 2);
  // The card names the design id; the link resolves it through get_design to the alias Kage's uuid.
  data(dispatch(c, "create_kage", { doc: sampleKage({ id: "page" }), design: "legacy" }));
  assert.equal(data(dispatch(c, "get_design", { id: "legacy" })).uuid, store.head("legacy-design")!.uuid);
  for (const f of ["src/components/dashboard/library/kage-tile.tsx", "src/components/dashboard/library/detail-sheet.tsx"]) {
    const src = readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
    assert.match(src, /\/designs\/\$\{encodeURIComponent\(/, `${f} links the design id through /designs/<id>`);
  }
});

test("F2: the shared validator (validate_kage, CLI validate) accepts a valid design-system Kage and rejects a bad one", () => {
  const c = ctx();
  const stored = data(dispatch(c, "create_kage", { doc: designDoc() })).version.doc;
  const ok = data(dispatch(c, "validate_kage", { doc: stored }));
  assert.equal(ok.ok, true, JSON.stringify(ok.errors));
  assert.equal(reviewDocument(designDoc() as never).ok, true);
  const bad = data(dispatch(c, "validate_kage", { doc: designDoc({ designSystem: { base: "nope" } }) }));
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.some((e: { code: string }) => e.code === "invalid-design"));
});

test("F3: a workspace-shared design system is readable through the shared gate by a member of another project", () => {
  const c = ctx(new Store(), "user:owner", "designs");
  data(dispatch(c, "set_design", { definition: { id: "house", name: "House", base: "core" }, repo: "designs" }));
  data(dispatch(c, "set_default_design", { id: "house" }));
  c.store.grant("user:w", "other", ["read", "write"]);
  const w = { store: c.store, author: { principal: "user:w" } };
  assert.equal(data(dispatch(w, "get_kage", { name: "house" })).kind, "design-system");
  assert.ok(data(dispatch(w, "list_kages", {})).some((k: { name: string }) => k.name === "house"));
  assert.equal(c.store.authorizeRead("house", w.author).ok, true, "/k reads through authorizeRead");
  // A stranger to the workspace still sees nothing.
  assert.equal(code(dispatch({ store: c.store, author: { principal: "user:x" } }, "get_kage", { name: "house" })), "not_found");
});

test("F4: at the 50-design limit, a colliding legacy design still migrates and an alias still versions", () => {
  const store = legacy(Array.from({ length: 50 }, (_, i) => ({ id: `d${i}` })));
  const c = { store, author: { principal: "user:ada" } };
  data(dispatch(c, "create_kage", { doc: sampleKage({ id: "d0" }), design: "" }));
  const r = data(dispatch(c, "migrate_designs", {}));
  assert.equal(r.migrated.length, 50, JSON.stringify(r.skipped));
  assert.equal(r.migrated.find((m: { id: string }) => m.id === "d0").kage, "d0-design");
  assert.equal(data(dispatch(c, "set_design", { definition: { id: "d0", name: "D0", base: "core" } })).kage.version, 2);
  assert.equal(code(dispatch(c, "set_design", { definition: { id: "d50", name: "D50", base: "core" } })), "limit_reached");
});

test("F5: migration keeps a last author who still has a grant; otherwise the admin writes it and the original author is recorded", () => {
  const store = legacy([{ id: "kept", updatedBy: "user:ada" }, { id: "orphan", updatedBy: "user:departed" }], [["user:ada", "kages"], ["user:pilot", "kages"]]);
  const r = data(dispatch({ store, author: { principal: "user:pilot" } }, "migrate_designs", {}));
  const kept = r.migrated.find((m: { id: string }) => m.id === "kept"), orphan = r.migrated.find((m: { id: string }) => m.id === "orphan");
  assert.deepEqual([kept.author, kept.lastAuthor], ["user:ada", "user:ada"]);
  assert.deepEqual([orphan.author, orphan.lastAuthor], ["user:pilot", "user:departed"]);
  assert.equal(store.head("kept")!.author.principal, "user:ada");
  assert.equal(store.head("orphan")!.author.principal, "user:pilot");
  const change = (store.head("orphan")!.doc as { designSystem: { lastChange: { by: string; note?: string } } }).designSystem.lastChange;
  assert.equal(change.by, "user:departed");
  assert.match(change.note ?? "", /user:pilot/);
});

test("F6: a design-system Kage cannot be patched into another kind", () => {
  const c = ctx();
  data(dispatch(c, "create_kage", { doc: designDoc() }));
  const page = sampleKage({ id: "brandy" });
  const r = dispatch(c, "patch_kage", { name: "brandy", ops: [{ op: "replace", path: "", value: page }] }) as { ok: boolean; error: { code: string; msg: string } };
  assert.equal(r.ok, false);
  assert.equal(r.error.code, "invalid_content");
  assert.match(r.error.msg, /design system/);
  assert.equal(c.store.head("brandy")!.doc.kind, "design-system");
  assert.equal(data(dispatch(c, "get_design", { id: "brandy" })).id, "brandy");
});

test("Make default is shown only to admins: get_setup says whether the caller may set it", () => {
  const c = ctx();
  data(dispatch(c, "set_design", { definition: { id: "house", name: "House", base: "core" }, default: true }));
  assert.equal(data(dispatch(c, "get_setup", {})).canSetDefaultDesign, true);
  c.store.grant("user:w", "kages", ["read", "write"]);
  assert.equal(data(dispatch({ store: c.store, author: { principal: "user:w" } }, "get_setup", {})).canSetDefaultDesign, false);
  const page = readFileSync(new URL("../components/dashboard/designs/design-page.tsx", import.meta.url), "utf8");
  assert.match(page, /canSetDefaultDesign/);
});
