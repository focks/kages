// Kage-scoped writes: a write about one Kage loads that Kage's rows and the workspace meta, never the other
// Kages' versions, and a comment loads no version record at all. They must still commit exactly what the full
// load would have committed, and the workspace-rev CAS must still serialize writers without losing an update.
// Each test watches what the database returns to the app (every pg result row), so "did not load" is an
// observation, not a claim about which function ran. Needs a disposable Postgres with migrations applied
// (KAGES_TEST_DATABASE_URL), like the other *-pg tests.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { Store } from "../store/store.ts";
import { dispatch } from "../adapters/operations.ts";
import { casSave, loadSnapshotRev } from "./persistence.ts";
import { mutateStore } from "./store-instance.ts";
import { closePool, pool } from "./pg.ts";
import { sampleKage } from "../test-support/fixtures.ts";
import type { Provenance } from "../store/types.ts";

const url = process.env.KAGES_TEST_DATABASE_URL;
const skip = url ? false : "KAGES_TEST_DATABASE_URL not set";
after(async () => {
  if (!url) return;
  await pool().query("delete from workspaces where id like 'swrite-%'");
  await closePool();
});

const owner: Provenance = { principal: "user:owner" }, stranger: Provenance = { principal: "user:stranger" };
const viewer: Provenance = { principal: "user:viewer", role: "viewer" };

/** Every Kage carries its own title. Only a version record carries its ref (the gallery card in meta repeats a
 *  listed Kage's title, so the title alone would not tell a version load from a meta load). */
const title = (id: string) => `only-in-${id}-record`;
const recordOf = (id: string) => `/work/${id}@v`;

async function workspace(prefix = "swrite") {
  process.env.DATABASE_URL = url;
  const ws = `${prefix}-${process.pid}-${Math.random().toString(36).slice(2)}`;
  const store = new Store({ workspace: ws });
  for (const id of ["a", "b", "c", "d"]) assert.ok(store.create("work", sampleKage({ id, title: title(id) }), owner).ok);
  assert.ok(store.patch("a", [{ op: "replace", path: "/blocks/hello/props/text", value: "Hello two" }], owner).ok);
  assert.ok(store.patch("a", [{ op: "replace", path: "/blocks/hello/props/text", value: "Hello three" }], owner).ok);
  assert.ok(store.addComment("a", owner, { text: "on a" }).ok);
  assert.ok(store.addComment("b", owner, { text: "on b" }).ok);
  assert.ok(store.setDesign({ id: "brand", name: "Brand", base: "ledger", fonts: { body: "Inter" } }, owner).ok);
  assert.ok(store.publish("c", owner, "workspace").ok);
  assert.ok(store.publishToGallery("d", owner).ok);
  return { ws, snap: store.snapshot() };
}
async function saved(prefix?: string) {
  const w = await workspace(prefix);
  assert.equal(await casSave(w.ws, w.snap, null), true);
  return w.ws;
}

/** A write as executeOp runs it: the op and its params go to mutateStore with the apply function. */
const write = (ws: string, op: string, params: Record<string, unknown>, author = owner) =>
  mutateStore(ws, (s) => ({ result: dispatch({ store: s, author }, op, params) }), { op, params });
/** The same write through the full-workspace load (no scope given). */
const writeFull = (ws: string, op: string, params: Record<string, unknown>, author = owner) =>
  mutateStore(ws, (s) => ({ result: dispatch({ store: s, author }, op, params) }));

/** The JSON of every row the database hands back while `fn` runs. */
async function rowsSeen<T>(fn: () => Promise<T>): Promise<{ value: T; seen: string }> {
  const p = pool() as unknown as { query: (...a: unknown[]) => Promise<{ rows: unknown[] }> };
  const original = p.query;
  const seen: string[] = [];
  p.query = async (...a: unknown[]) => { const r = await original.apply(p, a); seen.push(JSON.stringify(r.rows)); return r; };
  try {
    return { value: await fn(), seen: seen.join("\n") };
  } finally {
    p.query = original;
  }
}

const full = async (ws: string) => Store.restore((await loadSnapshotRev(ws, { logs: true }))!.snapshot);

test("patch_kage on one Kage loads none of the other Kages' versions and commits", { skip }, async () => {
  const ws = await saved();
  const { value: r, seen } = await rowsSeen(() => write(ws, "patch_kage", { name: "b", ops: [{ op: "replace", path: "/title", value: "B two" }] }));
  assert.ok(r.ok, JSON.stringify(r));
  for (const id of ["a", "c", "d"]) assert.ok(!seen.includes(recordOf(id)), `the patch loaded ${id}'s record`);
  const after = await full(ws);
  assert.equal(after.head("b")!.doc.title, "B two");
  assert.equal(after.head("b")!.v, 2);
  assert.deepEqual(after.versions("a").map((v) => v.v), [1, 2, 3], "other Kages keep their history");
  assert.equal(after.head("d")!.doc.title, title("d"));
});

test("a patch against an older baseVersion loads the head and that version only, and merges", { skip }, async () => {
  const ws = await saved();
  const { value: r, seen } = await rowsSeen(() => write(ws, "patch_kage", { name: "a", baseVersion: 2, ops: [{ op: "replace", path: "/title", value: "A merged" }] }));
  assert.ok(r.ok, JSON.stringify(r));
  for (const id of ["b", "c", "d"]) assert.ok(!seen.includes(recordOf(id)), `loaded ${id}`);
  const head = (await full(ws)).head("a")!;
  assert.equal(head.v, 4);
  assert.equal(head.doc.title, "A merged");
  assert.equal((head.doc.blocks.hello.props as { text: string }).text, "Hello three", "the merge keeps head's edit");
});

test("comment, reply, vote, resolve, edit and delete load no version record", { skip }, async () => {
  const ws = await saved();
  const steps: Array<[string, (prev: string) => Record<string, unknown>, Provenance]> = [
    ["comment", () => ({ kage: "a", block: "hello", text: "pinned", x: 0.5, y: 0.5 }), owner],
    ["comment", (id) => ({ kage: "a", parent: id, text: "a reply" }), owner],
    ["vote_comment", (id) => ({ id, value: 1 }), stranger],
    ["comment", () => ({ kage: "c", text: "from a workspace viewer" }), viewer],
  ];
  let id = "";
  for (const [op, params, author] of steps) {
    const { value: r, seen } = await rowsSeen(() => write(ws, op, params(id), author));
    if (op === "vote_comment") { assert.equal(r.ok, false, "a stranger cannot see a private Kage's thread"); continue; }
    assert.ok(r.ok, `${op}: ${JSON.stringify(r)}`);
    assert.ok(!seen.includes('"signature"'), `${op} loaded a version record`);
    for (const k of ["a", "b", "c"]) assert.ok(!seen.includes(title(k)), `${op} loaded ${k}'s document`);
    if (op === "comment" && !id) id = (r.data as { id: string }).id;
  }
  const reply = "c" + (Number(id.slice(1)) + 1);
  for (const [op, params, author] of [
    ["vote_comment", { id: reply, value: 1 }, viewer],
    ["resolve_comment", { id }, owner],
    ["edit_comment", { id, text: "edited" }, owner],
    ["delete_comment", { id: reply }, owner],
  ] as const) {
    const { value: r, seen } = await rowsSeen(() => write(ws, op, params, author));
    if (op === "vote_comment") assert.equal(r.ok, false, "a viewer cannot read a private Kage"); else assert.ok(r.ok, `${op}: ${JSON.stringify(r)}`);
    assert.ok(!seen.includes('"signature"'), `${op} loaded a version record`);
  }
  const store = await full(ws);
  const thread = store.listComments("a", owner);
  assert.ok(thread.ok);
  assert.deepEqual(thread.value.map((c) => [c.text, c.resolved ?? false]), [["on a", false], ["edited", true]], "the leaf reply is gone");
  const ids = store.comments.dump().map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length, "no comment id was minted twice");
});

test("create, publish, share, unpublish, archive, restore and delete load only their own Kage", { skip }, async () => {
  const ws = await saved();
  const steps: Array<[string, Record<string, unknown>, string]> = [
    ["create_kage", { repo: "work", doc: sampleKage({ id: "e", title: title("e") }) }, "e"],
    ["publish_kage", { name: "b", visibility: "link" }, "b"],
    ["share_kage", { name: "b", visibility: "public" }, "b"],
    ["unpublish_kage", { name: "b" }, "b"],
    ["archive_kage", { name: "c" }, "c"],
    ["restore_kage", { name: "c" }, "c"],
    ["delete_kage", { name: "b" }, "b"],
  ];
  for (const [op, params, own] of steps) {
    const { value: r, seen } = await rowsSeen(() => write(ws, op, params));
    assert.ok(r.ok, `${op}: ${JSON.stringify(r)}`);
    for (const k of ["a", "b", "c", "d", "e"]) if (k !== own) assert.ok(!seen.includes(recordOf(k)), `${op} loaded ${k}`);
  }
  const store = await full(ws);
  assert.equal(store.head("b"), undefined);
  assert.equal(store.head("c")!.state, "published");
  assert.equal(store.head("c")!.visibility, "private", "restore never re-shares");
  assert.equal(store.head("e")!.doc.title, title("e"));
  assert.ok(store.isInGallery(store.head("d")!.uuid), "an unloaded Kage's gallery listing survives");
});

test("concurrent writes to two different Kages both succeed", { skip }, async () => {
  const ws = await saved();
  const [x, y] = await Promise.all([
    write(ws, "patch_kage", { name: "a", ops: [{ op: "replace", path: "/title", value: "A concurrent" }] }),
    write(ws, "comment", { kage: "b", text: "concurrent note" }),
  ]);
  assert.ok(x.ok, JSON.stringify(x));
  assert.ok(y.ok, JSON.stringify(y));
  const store = await full(ws);
  assert.equal(store.head("a")!.doc.title, "A concurrent");
  assert.deepEqual(store.comments.all("b").map((c) => c.text), ["on b", "concurrent note"]);
});

test("concurrent writes to the same Kage: no lost update, and a stale base gets a conflict", { skip }, async () => {
  const ws = await saved();
  const [x, y] = await Promise.all([
    write(ws, "patch_kage", { name: "b", ops: [{ op: "replace", path: "/title", value: "B title" }] }),
    write(ws, "patch_kage", { name: "b", ops: [{ op: "replace", path: "/blocks/hello/props/text", value: "B text" }] }),
  ]);
  assert.ok(x.ok && y.ok, JSON.stringify([x, y]));
  let head = (await full(ws)).head("b")!;
  assert.equal(head.v, 3, "both versions exist");
  assert.equal(head.doc.title, "B title");
  assert.equal((head.doc.blocks.hello.props as { text: string }).text, "B text", "the second writer re-applied on top of the first");

  const edit = (text: string) => write(ws, "patch_kage", { name: "b", baseVersion: 3, ops: [{ op: "replace", path: "/blocks/hello/props/text", value: text }] });
  const results = await Promise.all([edit("one"), edit("two")]);
  assert.equal(results.filter((r) => r.ok).length, 1, JSON.stringify(results));
  const loser = results.find((r) => !r.ok)!;
  assert.equal(!loser.ok && loser.error.code, "conflict");
  head = (await full(ws)).head("b")!;
  assert.equal(head.v, 4);
  assert.ok(["one", "two"].includes((head.doc.blocks.hello.props as { text: string }).text));
});

test("a revocation racing a write is never undone by it", { skip }, async () => {
  const ws = await saved();
  assert.ok((await write(ws, "publish_kage", { name: "b", visibility: "public" })).ok);
  // The unpublish and a comment race; whichever commits second loaded after the first, so the Kage ends
  // private whatever the order, and the comment is kept.
  const [u, c] = await Promise.all([write(ws, "unpublish_kage", { name: "b" }), write(ws, "comment", { kage: "b", text: "racing" })]);
  assert.ok(u.ok && c.ok, JSON.stringify([u, c]));
  const store = await full(ws);
  assert.equal(store.head("b")!.state, "draft");
  assert.equal(store.head("b")!.visibility, "private");
  assert.equal(store.authorizeRead("b", { principal: "anon" }).ok, false);
  assert.deepEqual(store.comments.all("b").map((x) => x.text), ["on b", "racing"]);
});

// What the two paths commit must be the same rows. Two copies of one workspace take the same ops, one through
// the scoped load and one through the full load; then everything stored is compared, minus wall-clock times,
// signatures over them, and uuids and signing keys minted at random (which principals hold a key is compared).
// commentSequence differs on purpose: a scoped store sees one Kage's comments, so the id high-water mark is
// not implied by what it holds and it stores it; the full store leaves it implicit. Both mint the same ids.
const volatile = new Set(["at", "signature", "provenanceSignature", "uuid", "limits", "keys", "commentSequence"]);
// A share path embeds the uuid, which is minted per workspace.
// A design system's document carries lastChange.at (when it was written), so its digest differs between runs.
const designDigest = (holder: any, k: string) => k === "digest" && (holder?.doc?.kind === "design-system" || holder?.kind === "design-system");
const normal = (v: unknown): unknown => JSON.parse(JSON.stringify(v), function (this: unknown, k, x) { return volatile.has(k) || k.endsWith("At") || (k === "path" && /^\/k\//.test(String(x))) || designDigest(this, k) ? undefined : x; });

test("scoped writes commit exactly what full-workspace writes commit", { skip }, async () => {
  const w = await workspace();
  const twin = `${w.ws}-full`;
  assert.equal(await casSave(w.ws, w.snap, null), true);
  assert.equal(await casSave(twin, w.snap, null), true);
  const ops: Array<[string, Record<string, unknown>, Provenance]> = [
    ["patch_kage", { name: "a", ops: [{ op: "replace", path: "/title", value: "A next" }] }, owner],
    ["patch_kage", { name: "a", baseVersion: 2, ops: [{ op: "add", path: "/description", value: "merged in" }] }, owner],
    ["patch_kage", { name: "a", ops: [{ op: "replace", path: "/title", value: "nope" }] }, stranger],
    ["patch_kage", { name: "zz", ops: [] }, owner],
    ["comment", { kage: "a", block: "hello", text: "first" }, owner],
    ["comment", { kage: "a", text: "not yours" }, stranger],
    ["comment", { kage: "c", text: "viewer note" }, viewer],
    ["comment", { kage: "a", parent: "c3", text: "reply" }, owner],
    ["comment", { kage: "a", block: "nope", text: "bad block" }, owner],
    ["vote_comment", { id: "c4", value: 1 }, viewer],
    ["resolve_comment", { id: "c3" }, owner],
    ["edit_comment", { id: "c3", text: "first, edited" }, owner],
    ["delete_comment", { id: "c5" }, owner],
    ["comment", { kage: "d", text: "on the gallery Kage" }, owner],
    ["publish_kage", { name: "b", visibility: "link" }, owner],
    ["share_kage", { name: "b", visibility: "public" }, owner],
    ["share_kage", { name: "b", visibility: "public" }, stranger],
    ["unpublish_kage", { name: "d" }, owner],
    ["archive_kage", { name: "c" }, owner],
    ["restore_kage", { name: "c" }, owner],
    ["submit_for_review", { name: "a" }, owner],
    ["create_kage", { repo: "work", doc: sampleKage({ id: "e" }) }, owner],
    ["create_kage", { repo: "work", doc: sampleKage({ id: "a" }) }, owner],
    ["create_kage", { repo: "other", doc: sampleKage({ id: "f" }) }, stranger],
    ["set_design", { definition: { id: "night", name: "Night", base: "core" } }, owner],
    ["delete_design", { id: "brand" }, owner],
    ["patch_kage", { name: "e", ops: [{ op: "add", path: "/design", value: "night" }] }, owner],
    ["delete_kage", { name: "b" }, owner],
    ["delete_kage", { name: "a" }, stranger],
  ];
  for (const [op, params, author] of ops) {
    const scoped = await write(w.ws, op, params, author), whole = await writeFull(twin, op, params, author);
    assert.deepEqual(normal(scoped), normal(whole), `${author.principal} ${op} ${JSON.stringify(params)}`);
  }
  const state = async (ws: string) => ({
    snapshot: normal((await loadSnapshotRev(ws, { logs: true }))!.snapshot),
    keyHolders: (await loadSnapshotRev(ws))!.snapshot.keys.map(([p]) => p).sort(),
    kages: normal((await pool().query("select name, head_seq, card, title, state, visibility from kages where workspace_id = $1 order by name", [ws])).rows),
    versions: normal((await pool().query("select name, seq, (record->>'v')::int as v, state, visibility, record->'digest' as digest, record->'doc'->>'kind' as kind from kage_versions where workspace_id = $1 order by name, seq", [ws])).rows),
    comments: normal((await pool().query("select id, kage, ord, record from kage_comments where workspace_id = $1 order by id", [ws])).rows),
  });
  assert.deepEqual(await state(w.ws), await state(twin));
});
