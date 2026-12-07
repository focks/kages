// Kage-scoped reads: an op about one Kage reads that Kage's rows, not the workspace, and answers exactly
// what the full load answers, for the owner and for a stranger. The Postgres cases need a disposable
// database with migrations applied (KAGES_TEST_DATABASE_URL); the partial-store guard runs everywhere.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { Store } from "../store/store.ts";
import { dispatch } from "../adapters/operations.ts";
import { casSave, loadSnapshotRev, readScope } from "./persistence.ts";
import { getReadStore, partialStore } from "./store-instance.ts";
import { closePool, pool } from "./pg.ts";
import { sampleKage } from "../test-support/fixtures.ts";

const url = process.env.KAGES_TEST_DATABASE_URL;
const skip = url ? false : "KAGES_TEST_DATABASE_URL not set";
after(async () => {
  if (!url) return;
  await pool().query("delete from workspaces where id like 'scoped-%'");
  await closePool();
});

const owner = { principal: "user:owner" }, stranger = { principal: "user:stranger" };

async function workspace() {
  process.env.DATABASE_URL = url;
  const ws = `scoped-${process.pid}-${Math.random().toString(36).slice(2)}`;
  const store = new Store({ workspace: ws });
  for (const id of ["a", "b", "c"]) assert.ok(store.create("work", sampleKage({ id }), owner).ok);
  assert.ok(store.patch("a", [{ op: "replace", path: "/title", value: "A between" }], owner).ok);
  assert.ok(store.patch("a", [{ op: "replace", path: "/title", value: "A two" }], owner).ok);
  assert.ok(store.addComment("a", owner, { text: "on a" }).ok);
  assert.ok(store.addComment("b", owner, { text: "on b" }).ok);
  assert.ok(store.setDesign({ id: "brand", name: "Brand", base: "ledger", fonts: { body: "Inter" } }, owner).ok);
  assert.ok(store.publish("c", owner, "workspace").ok);
  assert.equal(await casSave(ws, store.snapshot(), null), true);
  return { ws, uuid: store.head("a")!.uuid };
}

test("a store built from a partial load cannot be saved", () => {
  const store = partialStore(new Store({ workspace: "w" }).snapshot());
  assert.throws(() => store.snapshot(), /partial/);
});

test("only single-Kage reads are scoped, and only versioned or history reads load history", () => {
  assert.deepEqual(readScope("get_kage", { name: "a" }), { name: "a", uuid: null, history: false, version: null });
  assert.deepEqual(readScope("get_kage", { uuid: "u", version: 2 }), { name: null, uuid: "u", history: false, version: 2 });
  assert.deepEqual(readScope("list_versions", { name: "a" }), { name: "a", uuid: null, history: true, version: null });
  assert.deepEqual(readScope("list_comments", { kage: "a" }), { name: "a", uuid: null, history: false, version: null });
  // Design systems are Kages: a design read loads the Kage named by the design id; listing them reads the heads.
  assert.deepEqual(readScope("get_design", { id: "aalo" }), { name: "aalo", uuid: null, history: false, version: null });
  for (const op of ["list_designs", "list_kages", "search_kages", "list_projects", "comment"]) assert.equal(readScope(op, {}), null, op);
  assert.equal(readScope("get_kage", { name: 5 }), null, "a non-string name takes the wider load");
});

test("owner get_kage reads only that Kage's rows, by name and by uuid", { skip }, async () => {
  const { ws, uuid } = await workspace();
  for (const params of [{ name: "a" }, { uuid }]) {
    const store = await getReadStore(ws, "get_kage", params);
    assert.deepEqual(store.list().map((v) => v.name), ["a"]);
    assert.equal(store.versions("a").length, 1, "latest reads carry the head only");
    const r = dispatch({ store, author: owner }, "get_kage", params);
    assert.ok(r.ok && (r.data as { title: string }).title === "A two");
    assert.throws(() => store.snapshot(), /partial/);
  }
});

test("list_versions loads one Kage's history; a versioned get_kage loads the head and that version", { skip }, async () => {
  const { ws } = await workspace();
  const store = await getReadStore(ws, "list_versions", { name: "a" });
  assert.deepEqual(store.list().map((v) => v.name), ["a"]);
  assert.equal(store.versions("a").length, 3);
  const pinned = await getReadStore(ws, "get_kage", { name: "a", version: 1 });
  assert.deepEqual(pinned.versions("a").map((v) => v.v), [1, 3]);
  const old = dispatch({ store: pinned, author: owner }, "get_kage", { name: "a", version: 1 });
  assert.ok(old.ok && (old.data as { title: string }).title === "Sample a");
});

test("scoped reads answer exactly what the full load answers, for the owner and for a stranger", { skip }, async () => {
  const { ws, uuid } = await workspace();
  const full = Store.restore((await loadSnapshotRev(ws))!.snapshot);
  const cases: Array<[string, Record<string, unknown>]> = [
    ["get_kage", { name: "a" }], ["get_kage", { uuid }], ["get_kage", { name: "a", version: 1 }], ["get_kage", { name: "a", version: 9 }], ["get_kage", { uuid, version: 2 }],
    ["get_kage", { name: "missing" }], ["get_kage", { uuid: "no-such-uuid" }], ["describe_kage", { name: "a" }], ["preview_kage", { name: "b" }],
    ["list_versions", { name: "a" }], ["list_versions", { name: "c" }], ["list_comments", { kage: "a" }], ["list_comments", { kage: "b" }],
    ["list_designs", {}], ["get_design", { id: "missing" }],
  ];
  for (const author of [owner, stranger]) for (const [op, params] of cases) {
    const scoped = dispatch({ store: await getReadStore(ws, op, params), author }, op, params);
    assert.deepEqual(scoped, dispatch({ store: full, author }, op, params), `${author.principal} ${op} ${JSON.stringify(params)}`);
  }
});

test("a workspace that does not exist yet falls back to the seeding path", { skip }, async () => {
  process.env.DATABASE_URL = url;
  const ws = `scoped-new-${process.pid}`;
  const store = await getReadStore(ws, "get_kage", { name: "nothing" });
  assert.ok(store instanceof Store);
  await pool().query("delete from workspaces where id = $1", [ws]);
});

test("a scoped miss on a shipped example's name falls through to the backfilling heads path", { skip }, async () => {
  const { ws } = await workspace();
  const { recommendedExamples } = await import("../packs/curated-examples.ts");
  const id = recommendedExamples()[0].id;
  const store = await getReadStore(ws, "get_kage", { name: id });
  assert.ok(store.list().length > 1, "not the one-Kage store");
});
