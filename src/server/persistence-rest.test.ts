// An unavailable REST backend must never look like an absent workspace. The REST
// path calls the same SQL functions as the pg path, through PostgREST rpc.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { Store } from "../store/store.ts";
const previous = { base: process.env.SUPABASE_URL, key: process.env.SUPABASE_SERVICE_ROLE_KEY, db: process.env.DATABASE_URL };
process.env.SUPABASE_URL = "https://storage.invalid";
process.env.SUPABASE_SERVICE_ROLE_KEY = "test-only";
delete process.env.DATABASE_URL;
const { loadSnapshotRev, casSave } = await import("./persistence.ts");
const { getPublicShare } = await import("./public-shares.ts");
const original = globalThis.fetch;
after(() => {
  globalThis.fetch = original;
  for (const [k, v] of [["SUPABASE_URL", previous.base], ["SUPABASE_SERVICE_ROLE_KEY", previous.key], ["DATABASE_URL", previous.db]]) if (v === undefined) delete process.env[k!]; else process.env[k!] = v;
});

test("REST distinguishes absence, conflicts, transport failures and service errors", async () => {
  const snapshot = new Store().snapshot();
  globalThis.fetch = async () => Response.json(null); // kages_load: no such workspace
  assert.equal(await loadSnapshotRev("w"), null);
  globalThis.fetch = async () => new Response(null, { status: 503 });
  await assert.rejects(loadSnapshotRev("w"), /storage unavailable/);
  await assert.rejects(casSave("w", snapshot, null), /storage unavailable/);
  await assert.rejects(casSave("w", snapshot, 1), /storage unavailable/);
  globalThis.fetch = async () => { throw new Error("connection reset"); };
  await assert.rejects(loadSnapshotRev("w"), /storage unavailable/);
  globalThis.fetch = async () => Response.json(false); // kages_save: revision moved
  assert.equal(await casSave("w", snapshot, null), false);
  assert.equal(await casSave("w", snapshot, 3), false);
});

test("REST share reads resolve committed heads through rpc and bypass caches", async () => {
  const store = new Store(); const author = { principal: "a" };
  assert.ok(store.create("r", { kages: "1.0", id: "k", title: "K", system: "core@1", root: "t", blocks: { t: { type: "text", props: { text: "Hi" } } } }, author).ok);
  assert.ok(store.publish("k", author, "link").ok);
  globalThis.fetch = async (url, init) => {
    assert.match(String(url), /rpc\/kages_public_head$/);
    assert.equal(init?.cache, "no-store");
    const head = store.head("k")!;
    return Response.json({ workspace: store.workspace, record: head });
  };
  assert.equal((await getPublicShare(store.head("k")!.uuid))?.title, "K");
  // The caller re-checks state/visibility: a head the SQL filter would have
  // excluded (e.g. returned by a stale replica) must still read as absent.
  store.unpublish("k", author);
  assert.equal(await getPublicShare(store.head("k")!.uuid), null);
});

test("every REST call carries an abort signal so a hung PostgREST cannot hold a request forever", async () => {
  const snapshot = new Store().snapshot();
  const seen: (AbortSignal | null | undefined)[] = [];
  globalThis.fetch = async (_url, init) => { seen.push(init?.signal); return Response.json(null); };
  await loadSnapshotRev("w");
  await casSave("w", snapshot, null);
  await casSave("w", snapshot, 1);
  await getPublicShare("u");
  assert.equal(seen.length, 4);
  seen.forEach((s, i) => assert.ok(s instanceof AbortSignal, `call ${i} had no signal`));
});

test("REST one-Kage reads call kages_load_kage with the scope, and fall back on a database without it", async () => {
  const { loadKageSnapshot } = await import("./persistence.ts");
  let body: unknown;
  globalThis.fetch = async (url, init) => {
    assert.match(String(url), /rpc\/kages_load_kage2$/);
    body = JSON.parse(String(init?.body));
    return Response.json({ rev: 4, meta: { workspace: "w", grants: [] }, kages: [] });
  };
  const snap = await loadKageSnapshot("w", { name: null, uuid: "u", history: false, version: 3 });
  assert.deepEqual(body, { p_ws: "w", p_name: null, p_uuid: "u", p_history: false, p_version: 3 });
  assert.deepEqual(snap?.kages, []);
  globalThis.fetch = async () => new Response(null, { status: 404 }); // function not migrated yet
  assert.equal(await loadKageSnapshot("w", { name: "k", uuid: null, history: false, version: null }), null);
});

test("REST saves send deltas to kages_save2, and before the migration fall back to kages_save with the whole meta", async () => {
  const author = { principal: "a" };
  const store = new Store({ workspace: "w" });
  assert.ok(store.create("r", { kages: "1.0", id: "k", title: "K", system: "core@1", root: "t", blocks: { t: { type: "text", props: { text: "Hi" } } } }, author).ok);
  assert.ok(store.addComment("k", author, { text: "note" }).ok);
  const calls: Array<{ fn: string; body: Record<string, any> }> = [];
  globalThis.fetch = async (url, init) => {
    const fn = String(url).split("/rpc/")[1];
    calls.push({ fn, body: JSON.parse(String(init?.body)) });
    return fn === "kages_save2" ? Response.json(true) : new Response(null, { status: 404 });
  };
  assert.equal(await casSave("w", store.snapshot(), 2), true);
  const v2 = calls[0].body;
  assert.equal(calls[0].fn, "kages_save2");
  assert.equal("comments" in v2.p_meta || "audit" in v2.p_meta || "events" in v2.p_meta, false, "the moved keys stay out of meta");
  assert.deepEqual(v2.p_side.comments.map((c: { id: string; kage: string }) => [c.id, c.kage]), [["c1", "k"]]);
  assert.equal(v2.p_upserts[0].card.card.title, "K");
  assert.equal(v2.p_upserts[0].card.doc, undefined, "the card carries no document");

  calls.length = 0;
  globalThis.fetch = async (url, init) => {
    const fn = String(url).split("/rpc/")[1];
    calls.push({ fn, body: JSON.parse(String(init?.body)) });
    return fn === "kages_save" ? Response.json(true) : new Response(null, { status: 404 });
  };
  assert.equal(await casSave("w", store.snapshot(), 2), true);
  assert.deepEqual(calls.map((c) => c.fn), ["kages_save2", "kages_save"]);
  assert.equal(calls[1].body.p_meta.comments.length, 1, "the old save gets the comments in meta, as before");
  assert.equal("p_side" in calls[1].body, false);
});

test("a REST list read asks for cards and stores the cards a pre-card row lacked", async () => {
  const { loadCardsSnapshot } = await import("./persistence.ts");
  const author = { principal: "a" };
  const store = new Store({ workspace: "w" });
  assert.ok(store.create("r", { kages: "1.0", id: "k", title: "K", system: "core@1", root: "t", blocks: { t: { type: "text", props: { text: "Hi" } } } }, author).ok);
  const puts: unknown[] = [];
  globalThis.fetch = async (url, init) => {
    const fn = String(url).split("/rpc/")[1];
    if (fn === "kages_put_cards") { puts.push(JSON.parse(String(init?.body))); return Response.json(null); }
    assert.equal(fn, "kages_load_cards");
    return Response.json({ rev: 1, meta: { workspace: "w", grants: [] }, kages: [{ name: "k", versions: [store.head("k")] }] });
  };
  const snap = await loadCardsSnapshot("w");
  assert.equal(snap?.kages.length, 1);
  await new Promise((r) => setTimeout(r, 0));
  assert.equal((puts[0] as { p_cards: Array<{ name: string; card: { card: { title: string } } }> }).p_cards[0].card.card.title, "K");
});

test("a save that falls back just as the migration commits retries the new save instead of failing", async () => {
  const calls: string[] = [];
  let migrated = false;
  globalThis.fetch = async (url) => {
    const fn = String(url).split("/rpc/")[1];
    calls.push(fn);
    if (fn === "kages_save2") { if (!migrated) { migrated = true; return new Response(null, { status: 404 }); } return Response.json(true); }
    return Response.json({ message: "kages_save is retired by 20261207000000_side_tables_and_cards" }, { status: 400 });
  };
  assert.equal(await casSave("w", new Store().snapshot(), 1), true);
  assert.deepEqual(calls, ["kages_save2", "kages_save", "kages_save2"]);
});
