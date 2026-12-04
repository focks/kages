import { test } from "node:test";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { readSharedDoc } from "./shared-doc.ts";
import { mutateStore } from "./store-instance.ts";
import { dispatch } from "../adapters/operations.ts";
import { sampleKage } from "../test-support/fixtures.ts";
import type { Provenance } from "../store/types.ts";

// The Kage is written through mutateStore, the commit path every real write takes, so this runs against
// whichever backend the environment selects: in memory locally, Postgres in CI's browser job. Writing into a
// getStore() instance directly is not enough there: with persistence each call is a fresh, uncommitted load.
const viewer = (id: string) => ({ author: { principal: `user:${id}`, runtime: { framework: "next", adapter: "rest" } } as Provenance, workspace: `ws-${id}` });

async function privateKage(ownerId: string, id: string) {
  // A fresh workspace per run: a persistent database keeps the previous run's Kage under the same id.
  const owner = viewer(`${ownerId}-${randomUUID()}`);
  const r = await mutateStore(owner.workspace, store => ({ result: dispatch({ store, author: owner.author }, "create_kage", { repo: "getting-started", doc: sampleKage({ id, title: "Secret draft" }) }) }));
  assert.ok(r.ok, JSON.stringify(r));
  return { owner, uuid: (r.data as { version: { uuid: string } }).version.uuid };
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
