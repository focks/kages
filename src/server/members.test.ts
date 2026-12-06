import { test } from "node:test";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { readSharedDoc } from "./shared-doc.ts";
import { mutateStore, getHeadsStore } from "./store-instance.ts";
import { dispatch } from "../adapters/operations.ts";
import { sampleKage } from "../test-support/fixtures.ts";
import { acceptInvite, actAs, inviteStore, runMemberOp, INVITE_LIMIT_PER_HOUR } from "./members.ts";
import type { Provenance } from "../store/types.ts";

// Runs against whichever backend the environment selects, like shared-doc.test.ts: every write goes through
// mutateStore and every membership change through members.ts, so nothing here depends on an in-process cache.
const person = (id: string) => ({ author: { principal: `user:${id}`, runtime: { framework: "next", adapter: "rest" } } as Provenance, workspace: `ws-${id}` });
const emailOf = (id: string) => `${id}@example.test`;

async function kage(owner: ReturnType<typeof person>, id: string, visibility?: "workspace" | "private" | "link") {
  const r = await mutateStore(owner.workspace, (store) => {
    const made = dispatch({ store, author: owner.author }, "create_kage", { repo: "getting-started", doc: sampleKage({ id, title: `Kage ${id}` }) });
    if (!made.ok || !visibility) return { result: made };
    const pub = dispatch({ store, author: owner.author }, "publish_kage", { name: id, visibility });
    return { result: pub.ok ? made : pub };
  });
  assert.ok(r.ok, JSON.stringify(r));
  return (r.data as { version: { uuid: string } }).version.uuid;
}

const tokenOf = (data: unknown) => new URL((data as { link: string }).link).pathname.split("/").pop()!;

/** A fresh owner (a new workspace per run: a persistent database keeps earlier rows) and an invited viewer. */
async function team() {
  const owner = person(`own-${randomUUID()}`), viewer = person(`mem-${randomUUID()}`);
  const inv = await runMemberOp({ ...owner, email: "owner@example.test" }, "invite_member", { email: emailOf(viewer.workspace), role: "viewer" }, "https://kages.test");
  assert.ok(inv.ok, JSON.stringify(inv));
  const acc = await acceptInvite(tokenOf(inv.data), { id: viewer.workspace.slice(3), email: emailOf(viewer.workspace) });
  assert.ok(acc.ok, JSON.stringify(acc));
  return { owner, viewer };
}

const status = (r: Awaited<ReturnType<typeof readSharedDoc>>) => (r.ok ? 200 : r.status);

test("an invited viewer opens a workspace-visibility Kage, by link and in the owner's workspace", async () => {
  const { owner, viewer } = await team();
  const uuid = await kage(owner, "team-notes", "workspace");
  const r = await readSharedDoc(uuid, viewer);
  assert.equal(r.ok && r.doc.title, "Kage team-notes");

  const acting = await actAs(viewer, owner.workspace);
  assert.ok(acting);
  const store = await getHeadsStore(owner.workspace);
  const listed = dispatch({ store, author: acting.author }, "list_kages", {});
  assert.ok(listed.ok);
  assert.deepEqual((listed.data as { name: string }[]).map((c) => c.name), ["team-notes"]);
});

test("list_workspaces names your own workspace and each membership, labelled by who invited you", async () => {
  const { owner, viewer } = await team();
  const r = await runMemberOp(viewer, "list_workspaces", {});
  assert.ok(r.ok);
  assert.deepEqual(r.data, [
    { workspace: viewer.workspace, role: "owner", inviterEmail: "" },
    { workspace: owner.workspace, role: "viewer", inviterEmail: "owner@example.test" },
  ]);
  // A viewer acting in the owner's workspace may still ask (the switcher does), and nothing else member-related.
  const acting = (await actAs(viewer, owner.workspace))!;
  assert.equal(acting.mayRun("list_workspaces"), true);
  assert.equal(acting.mayRun("list_members"), false);
});

test("a viewer cannot open a private or draft Kage: 404, never 403", async () => {
  const { owner, viewer } = await team();
  for (const uuid of [await kage(owner, "owner-only", "private"), await kage(owner, "draft-only")]) {
    assert.equal(status(await readSharedDoc(uuid, viewer)), 404);
  }
  const acting = (await actAs(viewer, owner.workspace))!;
  const store = await getHeadsStore(owner.workspace);
  const got = dispatch({ store, author: acting.author }, "get_kage", { name: "owner-only" });
  assert.equal(!got.ok && got.error.code, "not_found");
});

test("a signed-in non-member still gets a 404, and cannot act in the workspace", async () => {
  const { owner } = await team();
  const uuid = await kage(owner, "members-only", "workspace");
  const stranger = person(`str-${randomUUID()}`);
  assert.equal(status(await readSharedDoc(uuid, stranger)), 404);
  assert.equal(status(await readSharedDoc(uuid)), 404);
  assert.equal(await actAs(stranger, owner.workspace), null);
});

test("a revoked member loses access on the very next read", async () => {
  const { owner, viewer } = await team();
  const uuid = await kage(owner, "revocable", "workspace");
  assert.equal(status(await readSharedDoc(uuid, viewer)), 200);
  const rm = await runMemberOp(owner, "remove_member", { user: viewer.workspace.slice(3) });
  assert.ok(rm.ok, JSON.stringify(rm));
  assert.equal(status(await readSharedDoc(uuid, viewer)), 404);
  assert.equal(await actAs(viewer, owner.workspace), null);
});

test("expired, used, wrong-email and unknown tokens are refused", async () => {
  const owner = person(`own-${randomUUID()}`), a = person(`a-${randomUUID()}`), b = person(`b-${randomUUID()}`);
  const make = async (email: string) => {
    const r = await runMemberOp(owner, "invite_member", { email }, "https://kages.test");
    assert.ok(r.ok, JSON.stringify(r));
    return tokenOf(r.data);
  };
  const who = (p: ReturnType<typeof person>) => ({ id: p.workspace.slice(3), email: emailOf(p.workspace) });

  const t1 = await make(emailOf(a.workspace));
  const late = new Date(Date.now() + 8 * 24 * 3600_000);
  assert.deepEqual(await acceptInvite(t1, who(a), late), { ok: false, code: "expired" });

  const t2 = await make(emailOf(a.workspace));
  assert.deepEqual(await acceptInvite(t2, who(b)), { ok: false, code: "wrong_email" });
  // A wrong-email attempt does not burn the link for the right person, and the email match ignores case.
  assert.equal((await acceptInvite(t2, { ...who(a), email: who(a).email.toUpperCase() })).ok, true);
  assert.deepEqual(await acceptInvite(t2, who(a)), { ok: false, code: "used" });

  assert.deepEqual(await acceptInvite("not-a-real-token", who(a)), { ok: false, code: "invalid" });
});

test("only the owner can invite, list, revoke and cancel", async () => {
  const { owner, viewer } = await team();
  const acting = (await actAs(viewer, owner.workspace))!;
  for (const [op, params] of [["invite_member", { email: "x@example.test" }], ["list_members", {}], ["remove_member", { user: "someone" }], ["cancel_invite", { id: randomUUID() }]] as const) {
    const r = await runMemberOp(acting, op, params, "https://kages.test");
    assert.equal(!r.ok && r.error.code, "forbidden", op);
  }
  const anon = { author: { principal: "anon" } as Provenance, workspace: "acme" };
  assert.equal((await runMemberOp(anon, "invite_member", { email: "x@example.test" }, "https://kages.test")).ok, false);

  const listed = await runMemberOp(owner, "list_members", {});
  assert.ok(listed.ok);
  assert.deepEqual((listed.data as { members: { userId: string; role: string }[] }).members.map((m) => [m.userId, m.role]), [[viewer.workspace.slice(3), "viewer"]]);
});

test("a viewer sees no project names beyond what they can open, and their role is never stored", async () => {
  const { owner, viewer } = await team();
  await kage(owner, "owner-secret", "private");
  await mutateStore(owner.workspace, (store) => ({ result: dispatch({ store, author: owner.author }, "create_project", { name: "secret-plans" }) }));
  await kage(owner, "shared-one", "workspace");
  const acting = (await actAs(viewer, owner.workspace))!;
  const projects = dispatch({ store: await getHeadsStore(owner.workspace), author: acting.author }, "list_projects", {});
  assert.ok(projects.ok);
  assert.ok(!JSON.stringify(projects.data).includes("secret-plans"), JSON.stringify(projects.data));
  await mutateStore(owner.workspace, (store) => ({ result: dispatch({ store, author: acting.author }, "comment", { kage: "shared-one", text: "Seen" }) }));
  const { getStore } = await import("./store-instance.ts");
  assert.ok(!JSON.stringify((await getStore(owner.workspace)).snapshot()).includes('"role":"viewer"'));
});

test("a viewer may comment on a workspace Kage but cannot write anything else there", async () => {
  const { owner, viewer } = await team();
  await kage(owner, "discuss-me", "workspace");
  const acting = (await actAs(viewer, owner.workspace))!;
  assert.equal(acting.mayRun("comment"), true);
  assert.equal(acting.mayRun("get_kage"), true);
  for (const op of ["create_kage", "patch_kage", "share_kage", "delete_kage", "create_project"]) assert.equal(acting.mayRun(op), false, op);
  const r = await mutateStore(owner.workspace, (store) => ({ result: dispatch({ store, author: acting.author }, "comment", { kage: "discuss-me", text: "Looks right" }) }));
  assert.ok(r.ok, JSON.stringify(r));
});

test("a cancelled invite cannot be accepted; the token is stored hashed; creation is rate limited", async () => {
  const owner = person(`own-${randomUUID()}`), a = person(`a-${randomUUID()}`);
  const r = await runMemberOp(owner, "invite_member", { email: emailOf(a.workspace) }, "https://kages.test");
  assert.ok(r.ok);
  const token = tokenOf(r.data);
  const { invite } = r.data as { invite: { id: string } };
  assert.ok(token.length >= 40);
  assert.ok(!JSON.stringify(await inviteStore().dump(owner.workspace)).includes(token), "the raw token is never stored");

  assert.ok((await runMemberOp(owner, "cancel_invite", { id: invite.id })).ok);
  assert.deepEqual(await acceptInvite(token, { id: a.workspace.slice(3), email: emailOf(a.workspace) }), { ok: false, code: "invalid" });

  let last;
  for (let i = 0; i < INVITE_LIMIT_PER_HOUR + 1; i++) last = await runMemberOp(owner, "invite_member", { email: `n${i}@example.test` }, "https://kages.test");
  assert.equal(last && !last.ok && last.error.code, "rate_limited");
});

test("invite_member validates the email and the role", async () => {
  const owner = person(`own-${randomUUID()}`);
  assert.equal((await runMemberOp(owner, "invite_member", { email: "not an email" }, "https://kages.test")).ok, false);
  assert.equal((await runMemberOp(owner, "invite_member", { email: "a@example.test", role: "admin" }, "https://kages.test")).ok, false);
});

test("the route's workspace header: own by default, 404 for a non-member, reads and comments only for a viewer", async () => {
  const { actingFor } = await import("./acting.ts");
  const { owner, viewer } = await team();
  const req = (ws?: string) => ({ headers: { get: (h: string) => (h === "x-kages-workspace" ? ws ?? null : null) } });
  const own = await actingFor(viewer, req(), "create_kage", {});
  assert.ok(own.ok && own.workspace === viewer.workspace && !own.author.role);
  const there = await actingFor(viewer, req(owner.workspace), "list_kages", {});
  assert.ok(there.ok && there.workspace === owner.workspace && there.author.role === "viewer");
  const write = await actingFor(viewer, req(owner.workspace), "create_kage", {});
  assert.equal(!write.ok && write.error.code, "forbidden");
  const stranger = await actingFor(person(`str-${randomUUID()}`), req(owner.workspace), "list_kages", {});
  assert.equal(!stranger.ok && stranger.error.code, "not_found");
});
