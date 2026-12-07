// Brand books live in kage_design_books, apart from the design records every load reads. These pin that a
// load never carries a README, a design read does, a set replaces the book and a delete takes it along; and
// that before the 20261209 migration the same ops work with the book inline in the record, which the
// migration then moves out. They need disposable Postgres databases: KAGES_TEST_DATABASE_URL with every
// migration applied, and KAGES_TEST_PRE_DATABASE_URL with migrations up to 20261208 only.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Store } from "../store/store.ts";
import { dispatch } from "../adapters/operations.ts";
import { casSave, loadSnapshotRev } from "./persistence.ts";
import { getReadStore, mutateStore } from "./store-instance.ts";
import { closePool, pool } from "./pg.ts";

const url = process.env.KAGES_TEST_DATABASE_URL, pre = process.env.KAGES_TEST_PRE_DATABASE_URL;
const skip = url ? false : "KAGES_TEST_DATABASE_URL not set";
const skipPre = pre ? false : "KAGES_TEST_PRE_DATABASE_URL not set";
after(async () => {
  for (const u of [url, pre]) {
    if (!u) continue;
    await closePool();
    process.env.DATABASE_URL = u;
    await pool().query("delete from workspaces where id like 'books-%'");
  }
  await closePool();
});

const owner = { principal: "user:owner" };
const README = "# Brand\n\nBody copy in `body`; `ink` on `paper`.";
const TOKENS = { name: "Brand", version: 1, color: { themes: [{ id: "light", name: "Light" }, { id: "dark", name: "Dark" }], tokens: [
  { name: "paper", value: { light: "#fafafa", dark: "#111111" }, usage: "Page ground." },
  { name: "ink", value: { light: "#111111", dark: "#eeeeee" }, usage: "Body text, on paper." },
] }, type: { fonts: [], families: {}, groups: [] }, spacing: { tokens: [] }, radius: { tokens: [] } };
const SYSTEM = { id: "brand", name: "Brand", base: "core", readme: README, tokens: TOKENS };

async function workspace(dbUrl: string) {
  await closePool();
  process.env.DATABASE_URL = dbUrl;
  const ws = `books-${process.pid}-${Math.random().toString(36).slice(2)}`;
  const store = new Store({ workspace: ws });
  store.grant(owner.principal, "kages", ["read", "write", "admin", "publish"]);
  assert.equal(await casSave(ws, store.snapshot(), null), true);
  return ws;
}
const write = (ws: string, op: string, params: Record<string, unknown>) =>
  mutateStore(ws, (s) => ({ result: dispatch({ store: s, author: owner }, op, params) }), { op, params });
const read = async (ws: string, op: string, params: Record<string, unknown>) => dispatch({ store: await getReadStore(ws, op, params), author: owner }, op, params);
const data = (r: unknown) => (r as { ok: true; data: any }).data;

test("a load reads design records without their book; a design read fetches it", { skip }, async () => {
  const ws = await workspace(url!);
  assert.ok((await write(ws, "set_design", { definition: SYSTEM })).ok);
  const rec = (await pool().query("select record from kage_designs where workspace_id = $1 and id = 'brand'", [ws])).rows[0].record;
  assert.equal(rec.def.readme, undefined);
  assert.equal(JSON.stringify(rec).includes("Page ground"), false, "usage notes stay in the book");
  assert.equal(rec.def.tokens.color.tokens.length, 2, "the record keeps the token values a Kage pins");
  const book = (await pool().query("select book from kage_design_books where workspace_id = $1 and id = 'brand'", [ws])).rows[0].book;
  assert.equal(book.readme, README);
  const loaded = (await loadSnapshotRev(ws))!.snapshot;
  assert.equal(JSON.stringify(loaded).includes(README), false);
  const got = data(await read(ws, "get_design", { id: "brand" }));
  assert.equal(got.definition.readme, README);
  assert.equal(got.definition.tokens.color.tokens[0].usage, "Page ground.");
});

test("a set without a README clears the book; a delete removes it; other writes leave books alone", { skip }, async () => {
  const ws = await workspace(url!);
  assert.ok((await write(ws, "set_design", { definition: SYSTEM })).ok);
  assert.ok((await write(ws, "set_brief", { brief: { users: "teachers", purpose: "x" } })).ok);
  assert.equal((await pool().query("select book->>'readme' r from kage_design_books where workspace_id = $1", [ws])).rows[0].r, README);
  assert.ok((await write(ws, "set_design", { definition: { id: "brand", name: "Brand", base: "core" } })).ok);
  assert.equal(data(await read(ws, "get_design", { id: "brand" })).definition.readme, undefined);
  assert.ok((await write(ws, "delete_design", { id: "brand" })).ok);
  assert.equal((await pool().query("select count(*)::int n from kage_design_books where workspace_id = $1", [ws])).rows[0].n, 0);
});

test("before the migration the book rides inline and every op still works; the migration moves it out", { skip: skipPre }, async () => {
  // Reset the pre-migration database to its pre-20261209 shape, whatever an earlier run left.
  await closePool();
  process.env.DATABASE_URL = pre;
  await pool().query("drop function if exists public.kages_save3(text, bigint, jsonb, jsonb, jsonb, boolean, jsonb); drop function if exists public.kages_design_books(text, jsonb); drop table if exists public.kage_design_books");
  const ws = await workspace(pre!);
  assert.ok((await write(ws, "set_design", { definition: SYSTEM })).ok);
  const rec = (await pool().query("select record from kage_designs where workspace_id = $1 and id = 'brand'", [ws])).rows[0].record;
  assert.equal(rec.book.readme, README, "inline until the table exists");
  assert.equal(data(await read(ws, "get_design", { id: "brand" })).definition.readme, README);
  assert.ok((await write(ws, "set_brief", { brief: { users: "teachers", purpose: "x" } })).ok, "an unrelated write keeps the inline book");
  assert.equal((await pool().query("select record->'book'->>'readme' r from kage_designs where workspace_id = $1", [ws])).rows[0].r, README);
  const rev = (await pool().query("select rev from workspaces where id = $1", [ws])).rows[0].rev;
  await pool().query(readFileSync(new URL("../../supabase/migrations/20261209000000_design_books.sql", import.meta.url), "utf8"));
  const moved = (await pool().query("select d.record ? 'book' inline, b.book->>'readme' r, w.rev from kage_designs d join kage_design_books b using (workspace_id, id) join workspaces w on w.id = d.workspace_id where d.workspace_id = $1", [ws])).rows[0];
  assert.deepEqual([moved.inline, moved.r, Number(moved.rev)], [false, README, Number(rev) + 1]);
  assert.equal(data(await read(ws, "get_design", { id: "brand" })).definition.readme, README);
});
