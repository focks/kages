// Design systems are Kages (as a Design System is an Artifact in Claude Artifacts): one Kage of kind
// "design-system" per system, listed with every other Kage, versioned, shared and discussed like one, and
// referenced by the Kages built on it. The workspace design records are only its render index now.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { Store, type StoreSnapshot } from "../store/store.ts";
import { dispatch, type OpContext } from "./operations.ts";
import { sampleKage } from "../test-support/fixtures.ts";
import { toGenerated } from "../engine/generate.ts";

const dir = new URL("../engine/design-system/__fixtures__/aalo/", import.meta.url);
const text = (f: string) => readFileSync(new URL(f, dir), "utf8");
const files = () => ({ "tokens.json": text("tokens.json"), "README.md": text("README.md"), "pages.md": text("pages.md") });
const data = (r: unknown) => { const x = r as { ok: boolean; data: any; error?: { msg: string } }; assert.ok(x.ok, x.error?.msg); return x.data; };
const code = (r: unknown) => (r as { ok: false; error: { code: string } }).error.code;

function ctx(store = new Store(), principal = "agent:t"): OpContext {
  store.grant(principal, "kages", ["read", "write", "publish", "admin"]);
  return { store, author: { principal } };
}
const designDoc = (over: Record<string, unknown> = {}) => ({
  kages: "1.0", kind: "design-system", id: "brandy", title: "Brandy", system: "core", root: "design", blocks: {},
  designSystem: { base: "core", colors: { light: { accent: "#0b5fff" } } }, ...over,
});

test("a design system is created as a Kage and listed with every other Kage, with its kind and cover", () => {
  const c = ctx();
  data(dispatch(c, "create_kage", { doc: designDoc() }));
  data(dispatch(c, "create_kage", { doc: sampleKage({ id: "page-one" }) }));
  const rows = data(dispatch(c, "list_kages", {}));
  const ds = rows.find((r: any) => r.name === "brandy");
  assert.equal(ds.docKind, "design-system");
  assert.equal(ds.visibility, "private");
  assert.equal(ds.cover.light[3], "#0b5fff");
  assert.ok(ds.cover.dark.length === 4 && typeof ds.cover.fonts === "object");
  assert.equal(rows.find((r: any) => r.name === "page-one").docKind, "page");
  // The kind filter.
  assert.deepEqual(data(dispatch(c, "list_kages", { kind: "design-system" })).map((r: any) => r.name), ["brandy"]);
});

test("a design-system Kage is validated as a design, with the #61 limits", () => {
  const c = ctx();
  assert.equal(code(dispatch(c, "create_kage", { doc: designDoc({ designSystem: { base: "nope" } }) })), "invalid_content");
  assert.equal(code(dispatch(c, "create_kage", { doc: designDoc({ designSystem: { base: "core", readme: "x".repeat(70_000) } }) })), "invalid_content");
  assert.equal(code(dispatch(c, "create_kage", { doc: designDoc({ blocks: { a: { type: "text", props: { text: "hi" } } } }) })), "invalid_content");
  assert.equal(code(dispatch(c, "create_kage", { doc: designDoc({ design: "other" }) })), "invalid_content");
});

test("import_design creates the design-system Kage, then versions it; it reads back whole as a Kage", () => {
  const c = ctx();
  const first = data(dispatch(c, "import_design", { files: files() }));
  assert.equal(first.id, "aalo");
  assert.equal(first.kage.version, 1);
  const second = data(dispatch(c, "import_design", { files: files() }));
  assert.equal(second.kage.version, 2);
  const doc = data(dispatch(c, "get_kage", { name: "aalo" }));
  assert.equal(doc.kind, "design-system");
  assert.equal(doc.designSystem.readme, text("README.md"));
  assert.equal(doc.designSystem.lastChange.via, "import_design");
  assert.equal(data(dispatch(c, "list_versions", { name: "aalo" })).length, 2);
});

test("re-importing a shared design system keeps it shared", () => {
  const c = ctx();
  data(dispatch(c, "import_design", { files: files() }));
  data(dispatch(c, "publish_kage", { name: "aalo", visibility: "workspace" }));
  const again = data(dispatch(c, "import_design", { files: files() }));
  assert.equal(again.kage.version, 2);
  assert.deepEqual([c.store.head("aalo")!.state, c.store.head("aalo")!.visibility], ["published", "workspace"]);
});

test("versions, sharing and comments work on a design system like any Kage", () => {
  const c = ctx();
  data(dispatch(c, "import_design", { files: files() }));
  data(dispatch(c, "publish_kage", { name: "aalo", visibility: "workspace" }));
  data(dispatch(c, "share_kage", { name: "aalo", visibility: "link" }));
  assert.equal(c.store.head("aalo")!.visibility, "link");
  data(dispatch(c, "comment", { kage: "aalo", text: "accent is too bright" }));
  assert.equal(data(dispatch(c, "list_comments", { kage: "aalo" })).length, 1);
  data(dispatch(c, "archive_kage", { name: "aalo" }));
  data(dispatch(c, "restore_kage", { name: "aalo" }));
  // An outsider gets nothing back from a private design system.
  const outsider = { store: c.store, author: { principal: "agent:x" } };
  data(dispatch(c, "unpublish_kage", { name: "aalo" }));
  assert.equal(code(dispatch(outsider, "get_kage", { name: "aalo" })), "not_found");
  assert.equal(code(dispatch(outsider, "get_design", { id: "aalo" })), "not_found");
});

test("a Kage referencing a design system pins its snapshot; a new version of the system reaches it on set_kage_design", () => {
  const c = ctx();
  data(dispatch(c, "create_kage", { doc: designDoc() }));
  const v = data(dispatch(c, "create_kage", { doc: sampleKage({ id: "deck" }), design: "brandy" }));
  assert.equal(v.version.doc.design, "brandy");
  assert.equal(v.version.resolved.design.light.accent, "#0b5fff");
  data(dispatch(c, "patch_kage", { name: "brandy", ops: [{ op: "replace", path: "/designSystem/colors/light/accent", value: "#aa0000" }] }));
  assert.equal(c.store.head("deck")!.resolved.design!.light.accent, "#0b5fff");
  data(dispatch(c, "set_kage_design", { name: "deck", design: "brandy" }));
  assert.equal(c.store.head("deck")!.resolved.design!.light.accent, "#aa0000");
  // A design-system Kage cannot be dressed in another one.
  assert.equal(code(dispatch(c, "set_kage_design", { name: "brandy", design: "brandy" })), "invalid_content");
});

test("the workspace default design system dresses new Kages; an explicit design wins; design:'' opts out", () => {
  const c = ctx();
  data(dispatch(c, "create_kage", { doc: designDoc() }));
  data(dispatch(c, "create_kage", { doc: designDoc({ id: "other", title: "Other" }) }));
  data(dispatch(c, "set_default_design", { id: "brandy" }));
  assert.equal(data(dispatch(c, "create_kage", { doc: sampleKage({ id: "a" }) })).version.doc.design, "brandy");
  assert.equal(data(dispatch(c, "create_kage", { doc: sampleKage({ id: "b" }), design: "other" })).version.doc.design, "other");
  assert.equal(data(dispatch(c, "create_kage", { doc: sampleKage({ id: "c" }), design: "" })).version.doc.design, undefined);
  assert.equal(code(dispatch(c, "create_kage", { doc: sampleKage({ id: "d" }), design: "missing" })), "not_found");
  // The default must be a design system the workspace can see.
  assert.equal(c.store.head("brandy")!.visibility, "workspace");
  // Only admins set it.
  const writer = new Store(); writer.grant("agent:w", "kages", ["read", "write"]);
  assert.equal(code(dispatch({ store: writer, author: { principal: "agent:w" } }, "set_default_design", { id: "x" })), "forbidden");
});

test("generate_kage and outline_to_kage accept a design system", () => {
  const c = ctx();
  data(dispatch(c, "create_kage", { doc: designDoc() }));
  const o = data(dispatch(c, "outline_to_kage", { markdown: "# Hi\n\nSome text here.", design: "brandy" }));
  assert.equal(o.doc.design, "brandy");
  const g = data(dispatch(c, "generate_kage", { system: "core", envelope: toGenerated(sampleKage({ id: "gen" }), "core"), design: "brandy" }));
  assert.equal(g.version.doc.design, "brandy");
});

test("get_context and get_setup list the workspace's design systems so an agent can choose one", () => {
  const c = ctx();
  data(dispatch(c, "import_design", { files: files() }));
  data(dispatch(c, "create_kage", { doc: designDoc() }));
  data(dispatch(c, "set_default_design", { id: "aalo" }));
  for (const op of ["get_context", "get_setup"]) {
    const r = data(dispatch(c, op, op === "get_context" ? { system: "core" } : {}));
    const list = r.designSystems;
    assert.deepEqual(list.map((d: any) => d.id).sort(), ["aalo", "brandy"], op);
    const aalo = list.find((d: any) => d.id === "aalo");
    assert.equal(aalo.default, true);
    assert.equal(aalo.name, "Aalo");
    assert.equal(aalo.cover.light.length, 4);
  }
  // Only those the caller may read.
  const viewer = { store: c.store, author: { principal: "agent:x" } };
  assert.deepEqual(data(dispatch(viewer, "get_setup", {})).designSystems ?? [], []);
});

test("the card of a Kage names the design system it uses", () => {
  const c = ctx();
  data(dispatch(c, "create_kage", { doc: designDoc() }));
  data(dispatch(c, "create_kage", { doc: sampleKage({ id: "deck" }), design: "brandy" }));
  const row = data(dispatch(c, "list_kages", {})).find((r: any) => r.name === "deck");
  assert.deepEqual(row.design, { id: "brandy", name: "Brandy" });
});

test("compat wrappers: list/get/set/delete_design and export/card operate on design-system Kages", () => {
  const c = ctx();
  data(dispatch(c, "set_design", { definition: { id: "pal", name: "Palette", base: "ledger" } }));
  assert.equal(c.store.head("pal")!.doc.kind, "design-system");
  assert.equal(data(dispatch(c, "list_designs", {})).designs[0].id, "pal");
  assert.equal(data(dispatch(c, "get_design", { id: "pal" })).definition.base, "ledger");
  assert.ok(data(dispatch(c, "export_design", { id: "pal" })).files["tokens.json"]);
  assert.match(data(dispatch(c, "get_design_card", { id: "pal" })).markdown, /Palette/);
  data(dispatch(c, "delete_design", { id: "pal" }));
  assert.equal(c.store.head("pal"), undefined);
  assert.deepEqual(data(dispatch(c, "list_designs", {})).designs, []);
});

// A workspace as #61 left it: a design record with its book inline (before kage_design_books) and one whose
// book came from kage_design_books, both with no Kage behind them.
function legacyStore(): Store {
  const base = new Store();
  base.grant("user:ada", "kages", ["read", "write", "publish", "admin"]);
  const snap = base.snapshot() as StoreSnapshot;
  const at = "2026-12-01T00:00:00.000Z";
  return Store.restore({
    ...snap,
    designs: [
      { id: "inline", def: { id: "inline", name: "Inline", base: "core" }, revision: 3, default: true, updatedAt: at, updatedBy: "user:ada", book: { readme: "# Inline book" } },
      { id: "booked", def: { id: "booked", name: "Booked", base: "atelier" }, revision: 1, updatedAt: at, updatedBy: "user:ada" },
    ],
    designBooks: [{ id: "booked", readme: "# Booked book" }],
  } as unknown as StoreSnapshot);
}

test("old design ids still resolve before the migration runs", () => {
  const c = { store: legacyStore(), author: { principal: "user:ada" } };
  assert.equal(data(dispatch(c, "get_design", { id: "inline" })).definition.readme, "# Inline book");
  assert.equal(data(dispatch(c, "create_kage", { doc: sampleKage({ id: "k" }) })).version.doc.design, "inline");
  assert.equal(c.store.head("k")!.resolved.design!.id, "inline");
});

test("migrate_designs turns every legacy design (inline book and kage_design_books) into a design-system Kage", () => {
  const c = { store: legacyStore(), author: { principal: "user:ada" } };
  data(dispatch(c, "create_kage", { doc: sampleKage({ id: "k" }) }));
  const r = data(dispatch(c, "migrate_designs", {}));
  assert.deepEqual(r.migrated.map((m: any) => m.id).sort(), ["booked", "inline"]);
  for (const [id, readme] of [["inline", "# Inline book"], ["booked", "# Booked book"]]) {
    const head = c.store.head(id)!;
    assert.equal(head.doc.kind, "design-system");
    assert.equal((head.doc as any).designSystem.readme, readme);
    assert.equal(head.author.principal, "user:ada");
    assert.equal(head.change.kind, "migration");
  }
  assert.equal(c.store.head("booked")!.visibility, "private");
  // The default stays the default, and stays visible to the workspace that builds on it.
  assert.equal(c.store.defaultDesign(), "inline");
  assert.equal(c.store.head("inline")!.visibility, "workspace");
  // Existing references keep resolving; a second run is a no-op.
  data(dispatch(c, "set_kage_design", { name: "k", design: "inline" }));
  assert.equal(c.store.head("k")!.resolved.design!.id, "inline");
  assert.deepEqual(data(dispatch(c, "migrate_designs", {})).migrated, []);
  // Persisted and restored, it is still a design-system Kage with its index.
  const again = Store.restore(c.store.snapshot());
  assert.equal(again.head("booked")!.doc.kind, "design-system");
  assert.equal(data(dispatch({ store: again, author: c.author }, "get_design", { id: "booked" })).definition.readme, "# Booked book");
});

test("a legacy design whose id is taken by an ordinary Kage migrates under another name and keeps its id", () => {
  const store = legacyStore();
  const c = { store, author: { principal: "user:ada" } };
  data(dispatch(c, "create_kage", { doc: sampleKage({ id: "booked" }), design: "" }));
  const r = data(dispatch(c, "migrate_designs", {}));
  const m = r.migrated.find((x: any) => x.id === "booked");
  assert.equal(m.kage, "booked-design");
  assert.equal(store.head("booked-design")!.doc.kind, "design-system");
  assert.equal(data(dispatch(c, "create_kage", { doc: sampleKage({ id: "k2" }), design: "booked" })).version.resolved.design.id, "booked");
});

test("a plain create_kage cannot take over a design id that is taken, even a legacy one", () => {
  const store = legacyStore();
  store.grant("agent:w", "kages", ["read", "write"]);
  const w = { store, author: { principal: "agent:w" } };
  const r = dispatch(w, "create_kage", { doc: designDoc({ id: "inline", title: "Mine" }) }) as { ok: boolean; error: { code: string; msg: string } };
  assert.equal(r.error.code, "conflict");
  assert.doesNotMatch(r.error.msg, /Kage '/);
  assert.equal(store.defaultDesign(), "inline");
  assert.equal(store.getDesign("inline", { principal: "user:ada" }).ok && (store.getDesign("inline", { principal: "user:ada" }) as any).value.record.def.name, "Inline");
});

test("default:false unsets only its own design; a workspace-shared design system is visible to every member", () => {
  const c = ctx();
  data(dispatch(c, "set_design", { definition: { id: "a", name: "A", base: "core" }, default: true }));
  data(dispatch(c, "set_design", { definition: { id: "b", name: "B", base: "core" }, default: false }));
  assert.equal(c.store.defaultDesign(), "a");
  // A writer in another project sees the default in get_setup.
  c.store.grant("agent:o", "other", ["read", "write"]);
  const other = { store: c.store, author: { principal: "agent:o" } };
  assert.deepEqual(data(dispatch(other, "get_setup", {})).designSystems.map((d: any) => d.id), ["a"]);
});

test("no authoring UI is left: the design editor is gone and nothing imports it", () => {
  const root = new URL("../../", import.meta.url);
  assert.ok(!existsSync(new URL("src/components/dashboard/designs/design-editor.tsx", root)));
  // Only reading and the one default control: no op call that writes a design or changes a Kage's design.
  for (const f of ["src/components/dashboard/designs/design-page.tsx", "src/app/(app)/settings/designs-section.tsx", "src/components/dashboard/library/detail-sheet.tsx", "src/app/k/[id]/page.tsx", "src/app/(app)/kages/page.tsx"]) {
    const src = readFileSync(new URL(f, root), "utf8");
    assert.doesNotMatch(src, /DesignEditor|design-editor|DesignSelect|DesignPicker/, f);
    assert.doesNotMatch(src, /op\([^)]*"(set_design|delete_design|import_design|set_kage_design|migrate_designs)"/, f);
  }
});
