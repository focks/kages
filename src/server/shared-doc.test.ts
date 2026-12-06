import { test } from "node:test";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { readSharedDoc } from "./shared-doc.ts";
import { sharesEnabled } from "./public-shares.ts";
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

async function publishAs(owner: ReturnType<typeof viewer>, id: string, visibility: string) {
  return mutateStore(owner.workspace, store => ({ result: dispatch({ store, author: owner.author }, "publish_kage", { name: id, visibility }) }));
}

// Anonymous reads cross workspaces only through the share storage; in memory they see the "acme" store alone.
const crossWorkspace = { skip: sharesEnabled() ? false : "needs DATABASE_URL or Supabase share storage" };

test("workspace visibility stays inside the workspace; link and public open to everyone; the owner always reads", crossWorkspace, async () => {
  for (const [visibility, open] of [["workspace", false], ["link", true], ["public", true]] as const) {
    const { owner, uuid } = await privateKage("vis", `vis-${visibility}`);
    assert.ok((await publishAs(owner, `vis-${visibility}`, visibility)).ok);
    assert.equal((await readSharedDoc(uuid, owner)).ok, true, `${visibility}: owner`);
    for (const who of [undefined, viewer("stranger")]) {
      const r = await readSharedDoc(uuid, who);
      assert.equal(r.ok, open, `${visibility}: ${who ? "stranger" : "anonymous"}`);
      if (!r.ok) assert.equal(r.status, 404);
    }
  }
});

test("a revoked link stops on the next read", crossWorkspace, async () => {
  const { owner, uuid } = await privateKage("rev", "revoked");
  assert.ok((await publishAs(owner, "revoked", "link")).ok);
  assert.equal((await readSharedDoc(uuid)).ok, true);
  const r = await mutateStore(owner.workspace, store => ({ result: dispatch({ store, author: owner.author }, "unpublish_kage", { name: "revoked" }) }));
  assert.ok(r.ok, JSON.stringify(r));
  for (const who of [undefined, viewer("stranger")]) {
    const after = await readSharedDoc(uuid, who);
    assert.equal(!after.ok && after.status, 404);
  }
  assert.equal((await readSharedDoc(uuid, owner)).ok, true, "the owner still reads their now-private Kage");
});
