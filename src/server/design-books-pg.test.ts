// Where a design system's brand book lives: in its Kage since design systems became Kages, and for a design
// saved before that, in kage_design_books (or inline in its record before 20261209) until migrate_designs. They need disposable Postgres databases: KAGES_TEST_DATABASE_URL with every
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

// Design systems are Kages now: the README lives in the design-system Kage's document, the kage_designs record
// is its lite render index, and kage_design_books only holds the books of designs saved before that (#61),
// until migrate_designs turns them into Kages.
const legacyRecord = (id: string, def: Record<string, unknown>) => ({ id, def: { id, name: "Brand", base: "core", ...def }, revision: 2, default: true, updatedAt: "2026-12-01T00:00:00.000Z", updatedBy: owner.principal });

test("a design system's README lives in its Kage; the record every load reads stays lite", { skip }, async () => {
  const ws = await workspace(url!);
  assert.ok((await write(ws, "set_design", { definition: SYSTEM })).ok);
  const rec = (await pool().query("select record from kage_designs where workspace_id = $1 and id = 'brand'", [ws])).rows[0].record;
  assert.equal(rec.def.readme, undefined);
  assert.equal(rec.kage, "brand");
  assert.equal(JSON.stringify(rec).includes("Page ground"), false, "usage notes stay in the Kage");
  assert.equal(rec.def.tokens.color.tokens.length, 2, "the record keeps the token values a Kage pins");
  assert.equal((await pool().query("select count(*)::int n from kage_design_books where workspace_id = $1", [ws])).rows[0].n, 0);
  const doc = (await pool().query("select record->'doc' d from kage_versions where workspace_id = $1 and name = 'brand'", [ws])).rows[0].d;
  assert.equal(doc.kind, "design-system");
  assert.equal(doc.designSystem.readme, README);
  const got = data(await read(ws, "get_design", { id: "brand" }));
  assert.equal(got.definition.readme, README);
  assert.equal(got.definition.tokens.color.tokens[0].usage, "Page ground.");
  const listed = data(await read(ws, "list_kages", { kind: "design-system" }));
  assert.deepEqual(listed.map((k: { name: string }) => k.name), ["brand"]);
  assert.equal(listed[0].cover.light.length, 4, "the card carries the cover");
});

test("a set without a README is the next version without it; a delete removes the Kage and its record", { skip }, async () => {
  const ws = await workspace(url!);
  assert.ok((await write(ws, "set_design", { definition: SYSTEM })).ok);
  assert.ok((await write(ws, "set_brief", { brief: { users: "teachers", purpose: "x" } })).ok);
  assert.ok((await write(ws, "set_design", { definition: { id: "brand", name: "Brand", base: "core" } })).ok);
  assert.equal(data(await read(ws, "get_design", { id: "brand" })).definition.readme, undefined);
  assert.equal(data(await read(ws, "list_versions", { name: "brand" })).length, 2);
  assert.ok((await write(ws, "delete_design", { id: "brand" })).ok);
  for (const t of ["kages", "kage_designs"]) assert.equal((await pool().query(`select count(*)::int n from ${t} where workspace_id = $1`, [ws])).rows[0].n, 0, t);
});

test("production path: a #61 design (record + kage_design_books row) reads as before, then migrate_designs makes it a Kage", { skip }, async () => {
  const ws = await workspace(url!);
  await pool().query("insert into kage_designs (workspace_id, id, record) values ($1, 'brand', $2)", [ws, JSON.stringify(legacyRecord("brand", { tokens: TOKENS }))]);
  await pool().query("insert into kage_design_books (workspace_id, id, book) values ($1, 'brand', $2)", [ws, JSON.stringify({ readme: README, tokens: TOKENS })]);
  assert.equal(data(await read(ws, "get_design", { id: "brand" })).definition.readme, README, "before the migration");
  assert.ok((await write(ws, "create_kage", { doc: { kages: "1.0", id: "deck", title: "Deck", system: "core", root: "r", blocks: { r: { type: "page", props: {}, slots: { children: [] } } } } })).ok);
  const r = data(await write(ws, "migrate_designs", {}));
  assert.deepEqual(r.migrated, [{ id: "brand", kage: "brand", author: owner.principal, lastAuthor: owner.principal }]);
  const got = data(await read(ws, "get_design", { id: "brand" }));
  assert.equal(got.definition.readme, README);
  assert.equal(got.default, true);
  const listed = data(await read(ws, "list_kages", { kind: "design-system" }));
  assert.equal(listed[0].visibility, "workspace", "the default is published to the workspace");
  assert.ok((await write(ws, "set_kage_design", { name: "deck", design: "brand" })).ok, "references keep resolving");
  assert.deepEqual(data(await write(ws, "migrate_designs", {})).migrated, [], "idempotent");
});

test("before 20261209 the book rides inline in the record; migrate_designs carries it into the Kage", { skip: skipPre }, async () => {
  await closePool();
  process.env.DATABASE_URL = pre;
  await pool().query("drop function if exists public.kages_save3(text, bigint, jsonb, jsonb, jsonb, boolean, jsonb); drop function if exists public.kages_design_books(text, jsonb); drop table if exists public.kage_design_books");
  const ws = await workspace(pre!);
  await pool().query("insert into kage_designs (workspace_id, id, record) values ($1, 'brand', $2)", [ws, JSON.stringify({ ...legacyRecord("brand", {}), book: { readme: README } })]);
  assert.equal(data(await read(ws, "get_design", { id: "brand" })).definition.readme, README);
  assert.deepEqual(data(await write(ws, "migrate_designs", {})).migrated, [{ id: "brand", kage: "brand", author: owner.principal, lastAuthor: owner.principal }]);
  assert.equal(data(await read(ws, "get_design", { id: "brand" })).definition.readme, README);
  const rec = (await pool().query("select record from kage_designs where workspace_id = $1", [ws])).rows[0].record;
  assert.equal(rec.kage, "brand");
});
