import { test } from "node:test";
import assert from "node:assert/strict";
import { readSharedDoc } from "./shared-doc.ts";
import { getStore } from "./store-instance.ts";
import { sampleKage } from "../test-support/fixtures.ts";
import type { Provenance } from "../store/types.ts";

// In-memory stores (no DATABASE_URL/SUPABASE_*), so readSharedDoc takes its local path and the owner's
// workspace is the cached store the test writes into.
const viewer = (id: string) => ({ author: { principal: `user:${id}`, runtime: { framework: "next", adapter: "rest" } } as Provenance, workspace: `ws-${id}` });

async function privateKage(ownerId: string, id: string) {
  const owner = viewer(ownerId);
  const store = await getStore(owner.workspace);
  assert.ok(store.create("getting-started", sampleKage({ id, title: "Secret draft" }), owner.author).ok);
  return { owner, uuid: (store.head(id) as { uuid: string }).uuid };
}

test("the owner reads their own private Kage through the share path, as /preview did", async () => {
  const { owner, uuid } = await privateKage("own1", "secret-own");
  const r = await readSharedDoc(uuid, owner);
  assert.equal(r.ok, true);
  assert.equal(r.ok && r.doc.title, "Secret draft");
});

test("a private Kage stays a 404 for an anonymous reader and for another signed-in user", async () => {
  const { uuid } = await privateKage("own2", "secret-other");
  for (const r of [await readSharedDoc(uuid), await readSharedDoc(uuid, viewer("stranger"))]) {
    assert.equal(r.ok, false);
    assert.equal(!r.ok && r.status, 404);
    assert.ok(!JSON.stringify(r).includes("Secret draft"));
  }
});
