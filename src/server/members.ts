// Workspace members and invites. A workspace `ws-<id>` is owned by `user:<id>`; the owner invites people by
// email, and an invitee who signs in with that email becomes a member with a role. v1 ships one role,
// `viewer`: it opens the workspace's published Kages shared with `workspace` visibility and comments on them.
// `private` stays owner-only.
//
// Membership lives in its own tables (workspace_members, workspace_invites), not in the workspace snapshot,
// for two reasons: a revocation must take effect on the next request without a snapshot write racing it, and
// "which workspaces am I in" is a query across workspaces that the snapshot model cannot answer.
//
// Every access decision asks `inviteStore().role(...)` per request. Nothing here caches membership: a cached
// "yes" is exactly the revoked-member-still-reads bug. Three backends with one behaviour: in memory (tests,
// plain `npm run dev`), Postgres via DATABASE_URL, Supabase via PostgREST rpc. Both SQL backends call the same
// functions (supabase/migrations/20261206000100_workspace_members.sql), so they cannot diverge; the memory
// backend mirrors them and the shared test suite runs against whichever is configured.

import { createHash, randomBytes, randomUUID } from "node:crypto";
import { isWriteOp, type OpResult } from "../adapters/operations.ts";
import type { Provenance } from "../store/types.ts";
import { pgEnabled, pool } from "./pg.ts";

export type Role = "viewer";
export const ROLES: readonly Role[] = ["viewer"];
/** Operations served from this module rather than a workspace store. */
export const MEMBER_OPS = new Set(["invite_member", "list_members", "remove_member", "cancel_invite", "list_workspaces"]);
/** Per workspace, per rolling hour. Counted in the database, so it holds across server instances. */
export const INVITE_LIMIT_PER_HOUR = 20;
const INVITE_TTL_MS = 7 * 24 * 3600_000;
// The writes a viewer may make in someone else's workspace: discussion only. Every other write is refused at
// the route, before the store's first-writer-claims rule could hand a viewer admin on an unclaimed project.
const VIEWER_WRITES = new Set(["comment", "edit_comment", "delete_comment", "resolve_comment", "vote_comment"]);
// Deliberately loose: the real check is that Google signs the invitee in with this exact address.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface Member { userId: string; email: string; role: Role; invitedBy: string; createdAt: string }
export type Membership = { workspace: string; role: Role; inviterEmail: string };
export interface Invite { id: string; email: string; role: Role; invitedBy: string; createdAt: string; expiresAt: string }
export type AcceptResult = { ok: true; workspace: string; role: Role } | { ok: false; code: "invalid" | "expired" | "used" | "wrong_email" | "own_workspace" };

interface Backend {
  role(workspace: string, userId: string): Promise<Role | null>;
  memberships(userId: string): Promise<Membership[]>;
  list(workspace: string, now: Date): Promise<{ members: Member[]; invites: Invite[] }>;
  create(i: { workspace: string; email: string; role: Role; hash: string; by: string; byEmail: string; now: Date; expires: Date }): Promise<{ id: string } | "rate_limited">;
  accept(hash: string, user: { id: string; email: string }, now: Date): Promise<AcceptResult>;
  remove(workspace: string, userId: string): Promise<boolean>;
  cancel(workspace: string, id: string): Promise<boolean>;
  /** Raw invite rows, for tests that check what is stored. */
  dump(workspace: string): Promise<unknown[]>;
}

// --- SQL (Postgres and Supabase share the functions) -------------------------------------------------------

const restBase = () => process.env.SUPABASE_URL;
const restKey = () => process.env.SUPABASE_SERVICE_ROLE_KEY;
const REST_TIMEOUT_MS = 10_000;

/** Call a membership SQL function with named arguments: `select fn(p_a => $1, …)` on pg, rpc on Supabase. */
async function call<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  if (pgEnabled()) {
    const keys = Object.keys(args);
    const sql = `select public.${fn}(${keys.map((k, i) => `${k} => $${i + 1}`).join(", ")}) as r`;
    return (await pool().query(sql, keys.map((k) => args[k]))).rows[0]?.r as T;
  }
  const res = await fetch(`${restBase()}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: restKey()!, Authorization: `Bearer ${restKey()!}`, "Content-Type": "application/json" },
    body: JSON.stringify(args), cache: "no-store", signal: AbortSignal.timeout(REST_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`membership storage returned ${res.status}`);
  return (await res.json()) as T;
}

const sqlBackend: Backend = {
  role: (ws, user) => call<Role | null>("kages_member_role", { p_ws: ws, p_user: user }),
  memberships: async (user) => (await call<Membership[] | null>("kages_memberships", { p_user: user })) ?? [],
  list: (ws, now) => call("kages_members", { p_ws: ws, p_now: now.toISOString() }),
  create: async (i) => {
    const r = await call<{ id?: string; error?: string }>("kages_invite_create", { p_ws: i.workspace, p_email: i.email, p_role: i.role, p_hash: i.hash, p_by: i.by, p_by_email: i.byEmail, p_now: i.now.toISOString(), p_expires: i.expires.toISOString(), p_limit: INVITE_LIMIT_PER_HOUR });
    return r.id ? { id: r.id } : "rate_limited";
  },
  accept: (hash, user, now) => call("kages_invite_accept", { p_hash: hash, p_user: user.id, p_email: user.email.toLowerCase(), p_now: now.toISOString() }),
  remove: (ws, user) => call<boolean>("kages_member_remove", { p_ws: ws, p_user: user }),
  cancel: (ws, id) => call<boolean>("kages_invite_cancel", { p_ws: ws, p_id: id }),
  dump: async (ws) => {
    if (!pgEnabled()) throw new Error("dump is a test helper for the Postgres and memory backends");
    return (await pool().query("select * from public.workspace_invites where workspace_id = $1", [ws])).rows;
  },
};

// --- memory --------------------------------------------------------------------------------------------------

type InviteRow = Invite & { workspace: string; hash: string; inviterEmail: string; acceptedAt: string | null; cancelledAt?: string };
// On globalThis for the same reason as the pg pool: Next dev re-evaluates modules per route compile.
type Mem = { members: Map<string, Member & { workspace: string; inviterEmail: string }>; invites: InviteRow[] };
const mem: Mem = ((globalThis as { __kagesMembers?: Mem }).__kagesMembers ??= { members: new Map(), invites: [] as InviteRow[] });

const memoryBackend: Backend = {
  role: async (ws, user) => mem.members.get(`${ws}|${user}`)?.role ?? null,
  memberships: async (user) => [...mem.members.values()].filter((m) => m.userId === user).map((m) => ({ workspace: m.workspace, role: m.role, inviterEmail: m.inviterEmail })),
  list: async (ws, now) => ({
    members: [...mem.members.values()].filter((m) => m.workspace === ws).map(({ workspace: _w, inviterEmail: _e, ...m }) => m).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    invites: mem.invites.filter((i) => i.workspace === ws && !i.acceptedAt && !i.cancelledAt && i.expiresAt > now.toISOString())
      .map(({ id, email, role, invitedBy, createdAt, expiresAt }) => ({ id, email, role, invitedBy, createdAt, expiresAt })),
  }),
  create: async (i) => {
    const since = new Date(i.now.getTime() - 3600_000).toISOString();
    if (mem.invites.filter((r) => r.workspace === i.workspace && r.createdAt > since).length >= INVITE_LIMIT_PER_HOUR) return "rate_limited";
    const id = randomUUID();
    mem.invites.push({ id, workspace: i.workspace, email: i.email, role: i.role, hash: i.hash, invitedBy: i.by, inviterEmail: i.byEmail, createdAt: i.now.toISOString(), expiresAt: i.expires.toISOString(), acceptedAt: null });
    return { id };
  },
  accept: async (hash, user, now) => {
    const row = mem.invites.find((r) => r.hash === hash);
    if (!row || row.cancelledAt) return { ok: false, code: "invalid" };
    if (row.acceptedAt) return { ok: false, code: "used" };
    if (row.expiresAt <= now.toISOString()) return { ok: false, code: "expired" };
    if (row.email !== user.email.toLowerCase()) return { ok: false, code: "wrong_email" };
    if (row.workspace === "ws-" + user.id) return { ok: false, code: "own_workspace" };
    row.acceptedAt = now.toISOString();
    const prev = mem.members.get(`${row.workspace}|${user.id}`);
    // Like the SQL upsert: a repeat invite updates role and email; who first invited them stays.
    mem.members.set(`${row.workspace}|${user.id}`, { workspace: row.workspace, userId: user.id, email: user.email.toLowerCase(), role: row.role, invitedBy: prev?.invitedBy ?? row.invitedBy, inviterEmail: prev?.inviterEmail ?? row.inviterEmail, createdAt: prev?.createdAt ?? now.toISOString() });
    return { ok: true, workspace: row.workspace, role: row.role };
  },
  remove: async (ws, user) => mem.members.delete(`${ws}|${user}`),
  cancel: async (ws, id) => {
    // Soft cancel, as in SQL: the row keeps counting toward the hourly limit.
    const row = mem.invites.find((r) => r.workspace === ws && r.id === id && !r.acceptedAt && !r.cancelledAt);
    if (!row) return false;
    row.cancelledAt = new Date().toISOString();
    return true;
  },
  dump: async (ws) => mem.invites.filter((r) => r.workspace === ws),
};

/** The configured backend, chosen per call like the workspace persistence (tests set env after import). */
export function inviteStore(): Backend {
  return pgEnabled() || (restBase() && restKey()) ? sqlBackend : memoryBackend;
}

// --- who may act where ---------------------------------------------------------------------------------------

/** `email` is the signed-in account's, from the verified session; it only labels invites. */
type Who = { author: Provenance; workspace: string; email?: string };
export type Acting = Who & { mayRun: (op: string, params?: Record<string, unknown>) => boolean };

const userIdOf = (principal: string) => (principal.startsWith("user:") ? principal.slice(5) : null);
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Is this caller the workspace's owner, acting as themself? A member never is, whatever their role. */
function isOwner(who: Who): boolean {
  const user = userIdOf(who.author.principal);
  return !!user && !who.author.role && !who.author.onBehalfOf && who.workspace === "ws-" + user;
}

/** The workspaces this principal is a member of (not their own). Looked up on every call. */
export async function memberships(author: Provenance): Promise<Membership[]> {
  const user = userIdOf(author.principal);
  return user ? inviteStore().memberships(user) : [];
}

/** The identity a request acts with when it asks for `requested` (the workspace switcher). Their own workspace,
 *  or none asked for, is unchanged. Another workspace needs a live membership, looked up now: the result carries
 *  the role on the author (Store.canAccess reads it) and `mayRun`, which limits a viewer to reads and discussion.
 *  null means "not a member": routes answer it exactly as they answer a missing Kage. */
export async function actAs(who: Who, requested?: string | null): Promise<Acting | null> {
  if (!requested || requested === who.workspace) return { ...who, mayRun: () => true };
  const user = userIdOf(who.author.principal);
  if (!user || who.author.onBehalfOf) return null;
  const role = await inviteStore().role(requested, user);
  if (!role) return null;
  return {
    author: { ...who.author, role }, workspace: requested,
    mayRun: (op, params) => op === "list_workspaces" || (!MEMBER_OPS.has(op) && (!isWriteOp(op, params) || VIEWER_WRITES.has(op))),
  };
}

/** Redeem an invite link for a signed-in user. Single use, refused once expired, and only for the invited email
 *  (compared case-insensitively). A wrong-email attempt leaves the invite usable by the right person. */
export function acceptInvite(token: string, user: { id: string; email: string }, now = new Date()): Promise<AcceptResult> {
  return inviteStore().accept(hashToken(token), user, now);
}

// --- the four operations ---------------------------------------------------------------------------------------

const fail = (code: string, msg: string): OpResult => ({ ok: false, error: { code, msg } });

/** Run invite_member, list_members, remove_member or cancel_invite for the caller's current workspace. Only its
 *  owner may: a member acting there (author.role set) is refused, so a viewer can never invite or revoke.
 *  list_workspaces is the exception: any signed-in caller, wherever they are acting. */
export async function runMemberOp(who: Who, op: string, params: Record<string, unknown>, origin?: string, now = new Date()): Promise<OpResult> {
  const user = userIdOf(who.author.principal);
  if (!user) return fail("unauthorized", "Sign in to manage workspace members");
  // Any signed-in person may ask which workspaces they can open: their own first, then each membership.
  if (op === "list_workspaces") return { ok: true, data: [{ workspace: "ws-" + user, role: "owner", inviterEmail: "" }, ...await memberships(who.author)] };
  if (!isOwner(who)) return fail("forbidden", "only the workspace owner can manage its members");
  const store = inviteStore();
  switch (op) {
    case "invite_member": {
      const email = typeof params.email === "string" ? params.email.trim().toLowerCase() : "";
      if (!EMAIL.test(email) || email.length > 254) return fail("invalid_params", "email must be an email address");
      const role = (params.role ?? "viewer") as Role;
      if (!ROLES.includes(role)) return fail("invalid_params", `role must be one of: ${ROLES.join(", ")} (editor is not available yet)`);
      // 32 random bytes: unguessable, and only its hash is stored, so a database read cannot redeem it.
      const token = randomBytes(32).toString("base64url");
      const expires = new Date(now.getTime() + INVITE_TTL_MS);
      const made = await store.create({ workspace: who.workspace, email, role, hash: hashToken(token), by: who.author.principal, byEmail: who.email ?? "", now, expires });
      if (made === "rate_limited") return fail("rate_limited", `at most ${INVITE_LIMIT_PER_HOUR} invites an hour per workspace`);
      const path = `/invite/${token}`;
      return { ok: true, data: {
        link: origin ? origin + path : path,
        invite: { id: made.id, email, role, expiresAt: expires.toISOString() },
        note: `Send this link to ${email}. It works once, only for that Google account, until ${expires.toISOString().slice(0, 10)}. Kages does not email it.`,
      } };
    }
    case "list_members": return { ok: true, data: await store.list(who.workspace, now) };
    case "remove_member": {
      const user = typeof params.user === "string" ? params.user : "";
      if (!user) return fail("invalid_params", "user is the member's user id, from list_members");
      return (await store.remove(who.workspace, user)) ? { ok: true, data: { removed: user } } : fail("not_found", "no such member");
    }
    case "cancel_invite": {
      const id = typeof params.id === "string" ? params.id : "";
      if (!id) return fail("invalid_params", "id is the invite id, from list_members");
      return (await store.cancel(who.workspace, id)) ? { ok: true, data: { cancelled: id } } : fail("not_found", "no such pending invite");
    }
    default: return fail("unknown_operation", `no operation '${op}'`);
  }
}
