// Kage-scoped writes without a database: which ops are scoped, the save's refusal to touch a Kage the write did
// not load, and the code-first rollout (a database without kages_load_write takes the full path; any other
// failure is an outage, never a silent switch). The REST backend is mocked like persistence-rest.test.ts.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { Store } from "../store/store.ts";
import { dispatch } from "../adapters/operations.ts";
import { sampleKage } from "../test-support/fixtures.ts";
const previous = { base: process.env.SUPABASE_URL, key: process.env.SUPABASE_SERVICE_ROLE_KEY, db: process.env.DATABASE_URL };
process.env.SUPABASE_URL = "https://storage.invalid";
process.env.SUPABASE_SERVICE_ROLE_KEY = "test-only";
delete process.env.DATABASE_URL;
const { writeScope, loadWriteSnapshot, baselineOf, casSave } = await import("./persistence.ts");
const { mutateStore } = await import("./store-instance.ts");
const original = globalThis.fetch;
after(() => {
  globalThis.fetch = original;
  for (const [k, v] of [["SUPABASE_URL", previous.base], ["SUPABASE_SERVICE_ROLE_KEY", previous.key], ["DATABASE_URL", previous.db]]) if (v === undefined) delete process.env[k!]; else process.env[k!] = v;
});

const owner = { principal: "user:owner" };
function seeded() {
  const store = new Store({ workspace: "w" });
  for (const id of ["a", "b"]) assert.ok(store.create("work", sampleKage({ id }), owner).ok);
  assert.ok(store.patch("a", [{ op: "replace", path: "/title", value: "A two" }], owner).ok);
  return store.snapshot();
}
/** kages_load_write's answer for one Kage of `snap`: its head (and history when asked) plus the meta. */
function writeRow(snap: ReturnType<typeof seeded>, name: string, history = false) {
  const { kages, comments, audit, events, ...meta } = snap;
  void comments; void audit; void events;
  const k = kages.find((x) => x.name === name)!;
  return { rev: 7, meta: { ...meta, comments: [], designs: [], audit: [], events: [] }, kages: [{ name, headSeq: k.versions.length - 1, versions: history ? k.versions : k.versions.slice(-1) }] };
}

test("only single-Kage writes are scoped, each to what it reads", () => {
  assert.deepEqual(writeScope("patch_kage", { name: "a" }), { name: "a", comment: null, versions: "head", version: null });
  assert.deepEqual(writeScope("patch_kage", { name: "a", baseVersion: 2 }), { name: "a", comment: null, versions: "head", version: 2 });
  assert.deepEqual(writeScope("patch_kage", { name: "a", baseVersion: "x" }), { name: "a", comment: null, versions: "head", version: null });
  for (const op of ["publish_kage", "share_kage", "unpublish_kage", "submit_for_review", "deprecate_kage", "archive_kage", "restore_kage"])
    assert.deepEqual(writeScope(op, { name: "a" }), { name: "a", comment: null, versions: "head", version: null }, op);
  assert.deepEqual(writeScope("delete_kage", { name: "a" }), { name: "a", comment: null, versions: "history", version: null });
  assert.deepEqual(writeScope("create_kage", { doc: { id: "n" } }), { name: "n", comment: null, versions: "head", version: null });
  assert.deepEqual(writeScope("comment", { kage: "a", text: "x" }), { name: "a", comment: null, versions: "stub", version: null });
  for (const op of ["edit_comment", "delete_comment", "resolve_comment", "vote_comment"])
    assert.deepEqual(writeScope(op, { id: "c1" }), { name: null, comment: "c1", versions: "stub", version: null }, op);
  // Writes that read or touch more than one Kage, or whose target is not known before they run, stay whole. The
  // design-system wrappers write a Kage whose name the design record holds, so they load the workspace too.
  for (const op of ["set_design", "delete_design", "import_design", "set_default_design", "migrate_designs", "clone_kage", "generate_kage", "share_repo", "set_brief", "create_project", "set_kage_projects", "publish_to_gallery", "vote_gallery_kage", "claim_blocks", "migrate_kage"])
    assert.equal(writeScope(op, { name: "a", kage: "a" }), null, op);
  assert.deepEqual(writeScope("patch_kage", { name: "a", baseVersion: 3_000_000_000 }), { name: "a", comment: null, versions: "head", version: null }, "beyond int: no such version, and no SQL range error");
  assert.equal(writeScope("patch_kage", { name: 5 }), null, "a non-string name takes the full load");
  assert.equal(writeScope("create_kage", { doc: {} }), null);
});

test("a scoped save refuses to write a Kage it did not load, or any Kage from a stub load", async () => {
  const snap = seeded();
  let calls = 0;
  globalThis.fetch = async () => { calls++; return Response.json(true); };
  const scopedToA = baselineOf({ ...snap, kages: snap.kages.filter((k) => k.name === "a") }, { name: "a", comment: null, versions: "head", version: null });
  const store = Store.restore(snap);
  assert.ok(store.patch("b", [{ op: "replace", path: "/title", value: "B two" }], owner).ok);
  await assert.rejects(casSave("w", store.snapshot(), 7, scopedToA), /refusing to save Kage 'b'/);
  const stub = baselineOf({ ...snap, kages: snap.kages.filter((k) => k.name === "a") }, { name: "a", comment: null, versions: "stub", version: null });
  const patched = Store.restore({ ...snap, kages: snap.kages.filter((k) => k.name === "a") });
  assert.ok(patched.patch("a", [{ op: "replace", path: "/title", value: "A three" }], owner).ok);
  await assert.rejects(casSave("w", patched.snapshot(), 7, stub), /refusing to save Kage 'a'/);
  assert.equal(calls, 0, "nothing reached storage");
});

test("a scoped save sends only the new version, at the seq its version number gives", async () => {
  const snap = seeded();
  const row = writeRow(snap, "a");
  const sent: Array<{ fn: string; body: Record<string, unknown> }> = [];
  globalThis.fetch = async (url, init) => {
    const fn = String(url).split("/").pop()!, body = JSON.parse(String(init?.body));
    sent.push({ fn, body });
    return Response.json(fn === "kages_load_write" ? row : true);
  };
  const r = await mutateStore("w", (s) => ({ result: dispatch({ store: s, author: owner }, "patch_kage", { name: "a", ops: [{ op: "replace", path: "/title", value: "A three" }] }) }), { op: "patch_kage", params: { name: "a" } });
  assert.ok(r.ok, JSON.stringify(r));
  assert.deepEqual(sent.map((x) => x.fn), ["kages_load_write", "kages_save2"]);
  const save = sent[1].body as { p_expected_rev: number; p_upserts: Array<{ name: string; base: number; versions: Array<{ v: number }> }>; p_deletions: string[]; p_replace: boolean };
  assert.equal(save.p_expected_rev, 7);
  assert.equal(save.p_replace, false);
  assert.deepEqual(save.p_deletions, []);
  assert.deepEqual(save.p_upserts.map((u) => [u.name, u.base, u.versions.map((v) => v.v)]), [["a", 2, [3]]]);
});

test("a database without kages_load_write takes the full load and save; other failures are outages", async () => {
  const snap = seeded();
  const sent: string[] = [];
  globalThis.fetch = async (url) => {
    const fn = String(url).split("/").pop()!;
    sent.push(fn);
    if (fn === "kages_load_write") return new Response("no such function", { status: 404 });
    if (fn === "kages_load2") return Response.json({ rev: 3, meta: { ...snap, kages: undefined }, kages: snap.kages });
    return Response.json(true);
  };
  const r = await mutateStore("w", (s) => ({ result: dispatch({ store: s, author: owner }, "comment", { kage: "a", text: "hi" }) }), { op: "comment", params: { kage: "a", text: "hi" } });
  assert.ok(r.ok, JSON.stringify(r));
  assert.deepEqual(sent, ["kages_load_write", "kages_load2", "kages_save2"]);

  globalThis.fetch = async () => new Response(null, { status: 503 });
  await assert.rejects(loadWriteSnapshot("w", { name: "a", comment: null, versions: "head", version: null }), /storage unavailable/);
});

test("rows a version-number delta cannot be computed from take the full load", async () => {
  const snap = seeded();
  const scope = { name: "a", comment: null, versions: "head" as const, version: null };
  const answer = (row: unknown) => { globalThis.fetch = async () => Response.json(row); };
  answer(writeRow(snap, "a"));
  assert.ok(await loadWriteSnapshot("w", scope), "the well-formed row is used");
  answer(null);
  assert.equal(await loadWriteSnapshot("w", scope), null, "an absent workspace is seeded by the full path");
  const row = writeRow(snap, "a");
  answer({ ...row, meta: { ...row.meta, documentChars: undefined } });
  assert.equal(await loadWriteSnapshot("w", scope), null, "no cached documentChars: restore would recount from one Kage");
  answer({ ...row, kages: [{ ...row.kages[0], headSeq: 5 }] });
  assert.equal(await loadWriteSnapshot("w", scope), null, "head v is not at seq v-1");
  answer({ ...row, kages: [{ ...row.kages[0], versions: row.kages[0].versions.map((v) => ({ ...v, uuid: undefined })) }] });
  assert.equal(await loadWriteSnapshot("w", scope), null, "a legacy head without a uuid");
  const v1 = snap.kages.find((k) => k.name === "a")!.versions[0];
  answer({ ...row, kages: [{ ...row.kages[0], versions: [{ ...v1, v: 9 }, ...row.kages[0].versions] }] });
  assert.equal(await loadWriteSnapshot("w", { ...scope, version: 1 }), null, "the row at seq base-1 is not version base");
  answer({ ...row, kages: [{ ...row.kages[0], versions: [v1, ...row.kages[0].versions] }] });
  assert.ok(await loadWriteSnapshot("w", { ...scope, version: 1 }), "head plus the asked-for base version");
});
