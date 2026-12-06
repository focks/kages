// Comments, audit, events and designs live in their own tables, and every Kage row carries the card the
// list shows. These pin what that buys: a one-Kage read never touches the workspace's comment/log blob,
// the list reads no version records, and a write to one Kage leaves other Kages' rows alone. They need a
// disposable Postgres with migrations applied (KAGES_TEST_DATABASE_URL), like the other *-pg tests.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { Store } from "../store/store.ts";
import { dispatch } from "../adapters/operations.ts";
import { casSave, loadSnapshotRev } from "./persistence.ts";
import { getReadStore, getStore, mutateStore } from "./store-instance.ts";
import { closePool, pool } from "./pg.ts";
import { sampleKage } from "../test-support/fixtures.ts";

const url = process.env.KAGES_TEST_DATABASE_URL;
const skip = url ? false : "KAGES_TEST_DATABASE_URL not set";
after(async () => {
  if (!url) return;
  await pool().query("delete from workspaces where id like 'side-%'");
  await closePool();
});

const owner = { principal: "user:owner" }, stranger = { principal: "user:stranger" }, viewer = { principal: "user:viewer", role: "viewer" as const };

async function workspace() {
  process.env.DATABASE_URL = url;
  const ws = `side-${process.pid}-${Math.random().toString(36).slice(2)}`;
  const store = new Store({ workspace: ws });
  for (const id of ["a", "b", "c", "d"]) assert.ok(store.create("work", sampleKage({ id }), owner).ok);
  assert.ok(store.patch("a", [{ op: "replace", path: "/title", value: "A two" }], owner).ok);
  assert.ok(store.addComment("a", owner, { text: "on a" }).ok);
  assert.ok(store.addComment("b", owner, { text: "on b" }).ok);
  assert.ok(store.setDesign({ id: "brand", name: "Brand", base: "ledger", fonts: { body: "Inter" } }, owner).ok);
  assert.ok(store.publish("c", owner, "workspace").ok);
  assert.ok(store.publish("d", owner, "link").ok);
  assert.equal(await casSave(ws, store.snapshot(), null), true);
  // The first read of any workspace backfills the shipped examples; let that commit before comparing.
  await getStore(ws);
  const full = Store.restore((await loadSnapshotRev(ws, { logs: true }))!.snapshot);
  return { ws, uuid: store.head("a")!.uuid, store: full };
}

// What a response carries over JSON: an event's `data: undefined` is no key at all.
const wire = (v: unknown) => JSON.parse(JSON.stringify(v));

const run = async (ws: string, op: string, params: Record<string, unknown>, author: typeof owner) =>
  dispatch({ store: await getReadStore(ws, op, params), author }, op, params);

test("an owner read of one Kage does not read comments, audit, events or designs from workspaces.meta", { skip }, async () => {
  const { ws, uuid } = await workspace();
  const meta = (await pool().query("select meta from workspaces where id = $1", [ws])).rows[0].meta;
  for (const key of ["comments", "audit", "events", "designs"]) assert.equal(key in meta, false, `meta holds no ${key}`);
  // A stale copy planted in meta (what a pre-migration writer would leave) must not be what a read returns.
  const poison = { comments: [{ id: "c99", kage: "a", author: "user:owner", text: "from meta", at: "2026-01-01T00:00:00.000Z" }], designs: [{ id: "poison", name: "From meta" }] };
  await pool().query("update workspaces set meta = meta || $2::jsonb where id = $1", [ws, JSON.stringify(poison)]);
  for (const params of [{ name: "a" }, { uuid }]) {
    const store = await getReadStore(ws, "get_kage", params);
    assert.deepEqual(store.list().map((v) => v.name), ["a"]);
  }
  const comments = await run(ws, "list_comments", { kage: "a" }, owner);
  assert.ok(comments.ok);
  assert.deepEqual((comments.data as Array<{ text: string }>).map((c) => c.text), ["on a"]);
  const designs = await run(ws, "list_designs", {}, owner);
  assert.ok(designs.ok);
  assert.deepEqual((designs.data as { designs: Array<{ id: string }> }).designs.map((d) => d.id), ["brand"]);
});

test("list_kages, list_projects and list_repos read the card on each Kage row, not version records", { skip }, async () => {
  const { ws, store } = await workspace();
  const before = Object.fromEntries(["list_kages", "list_projects", "list_repos"].map((op) =>
    [op, [owner, stranger, viewer].map((a) => dispatch({ store, author: a }, op, {}))] as const));
  // Poison every stored document: a list that still reads records would now show it.
  await pool().query(`update kage_versions set record = jsonb_set(record, '{doc,title}', '"poisoned"') where workspace_id = $1`, [ws]);
  for (const op of ["list_kages", "list_projects", "list_repos"]) {
    const after = await Promise.all([owner, stranger, viewer].map((a) => run(ws, op, {}, a)));
    assert.deepEqual(after, before[op], op);
  }
});

test("a write to one Kage does not rewrite other Kages' comments or the designs", { skip }, async () => {
  const { ws } = await workspace();
  const rows = async () => (await pool().query(
    `select 'c:' || kage || ':' || id as k, xmin::text as x from kage_comments where workspace_id = $1
     union all select 'd:' || id, xmin::text from kage_designs where workspace_id = $1 order by 1`, [ws])).rows;
  const before = await rows();
  assert.equal(before.length, 3);
  const r = await mutateStore(ws, (s) => ({ result: dispatch({ store: s, author: owner }, "comment", { kage: "a", text: "second on a" }) }));
  assert.ok(r.ok, JSON.stringify(r));
  const patched = await mutateStore(ws, (s) => ({ result: dispatch({ store: s, author: owner }, "patch_kage", { name: "a", ops: [{ op: "replace", path: "/title", value: "A three" }] }) }));
  assert.ok(patched.ok, JSON.stringify(patched));
  const after = await rows();
  assert.equal(after.length, 4, "the new comment is a new row");
  for (const row of before) assert.deepEqual(after.find((x) => x.k === row.k), row, `${row.k} untouched`);
});

test("audit and events are appended, not rewritten, and the subscribe cursor survives a reload", { skip }, async () => {
  const { ws, store } = await workspace();
  const count = async (t: string) => (await pool().query(`select count(*)::int as n from ${t} where workspace_id = $1`, [ws])).rows[0];
  const audit0 = await count("kage_audit"), events0 = await count("kage_events");
  assert.equal(audit0.n, store.auditLog().length);
  assert.equal(events0.n, store.eventLog().length);
  const r = await mutateStore(ws, (s) => ({ result: dispatch({ store: s, author: owner }, "patch_kage", { name: "b", ops: [{ op: "replace", path: "/title", value: "B two" }] }) }));
  assert.ok(r.ok);
  assert.equal((await count("kage_audit")).n, audit0.n + 1);
  assert.equal((await count("kage_events")).n, events0.n + 1);
  const sub = await run(ws, "subscribe", { since: events0.n }, owner);
  assert.ok(sub.ok);
  const data = sub.data as { events: Array<{ type: string }>; cursor: number };
  assert.deepEqual(data.events.map((e) => e.type), ["kage.version.created"]);
  assert.equal(data.cursor, events0.n + 1);
});

test("a workspace whose comments, audit, events and designs are still in meta reads identically after the backfill", { skip }, async () => {
  const { ws, store } = await workspace();
  const snap = store.snapshot();
  // Put the workspace back in its pre-migration shape: everything in meta, no side rows, no cards.
  await pool().query("update workspaces set meta = meta || $2::jsonb where id = $1", [ws, JSON.stringify({ comments: snap.comments, audit: snap.audit, events: snap.events, designs: snap.designs, commentSequence: snap.commentSequence })]);
  for (const t of ["kage_comments", "kage_designs", "kage_audit", "kage_events"]) await pool().query(`delete from ${t} where workspace_id = $1`, [ws]);
  await pool().query("update kages set card = null, title = null, state = null, visibility = null where workspace_id = $1", [ws]);
  const cases: Array<[string, Record<string, unknown>]> = [
    ["get_kage", { name: "a" }], ["list_comments", { kage: "a" }], ["list_comments", { kage: "b" }], ["list_designs", {}],
    ["list_kages", {}], ["list_projects", {}], ["subscribe", { since: 0 }], ["list_versions", { name: "a" }],
  ];
  const expected = cases.map(([op, params]) => dispatch({ store, author: owner }, op, params));
  for (let pass = 0; pass < 2; pass++) {
    await pool().query("select public.kages_backfill_side_tables()");
    const row = (await pool().query("select meta, meta_moved from workspaces where id = $1", [ws])).rows[0];
    for (const key of ["comments", "audit", "events", "designs"]) assert.equal(key in row.meta, false, `pass ${pass}: ${key} left meta`);
    assert.equal(row.meta_moved.comments.length, snap.comments.length, "the moved copy is kept for rollback");
    for (let i = 0; i < cases.length; i++) {
      const [op, params] = cases[i];
      assert.deepEqual(wire(await run(ws, op, params, owner)), wire(expected[i]), `pass ${pass}: ${op} ${JSON.stringify(params)}`);
    }
    const audit = (await pool().query("select count(*)::int as n from kage_audit where workspace_id = $1", [ws])).rows[0].n;
    assert.equal(audit, snap.audit.length, `pass ${pass}: audit copied once`);
  }
});
