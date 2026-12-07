// Env-gated persistence for the process store, over the normalized model
// (workspaces / kages / kage_versions — see supabase/migrations/20261024…, and 20261207… for the side
// tables: kage_comments, kage_designs, kage_audit, kage_events, plus the card on each kages row).
// With DATABASE_URL set it talks plain Postgres; with SUPABASE_URL +
// SUPABASE_SERVICE_ROLE_KEY it calls the same SQL functions through PostgREST
// rpc, so the two backends cannot diverge. WITHOUT those env vars every
// function here is a no-op, so local dev and the test suite run pure in-memory.
//
// Writes are compare-and-swap deltas. mutateStore loads the latest snapshot (without audit or events,
// which a write only appends to), fingerprints it (baselineOf — taken BEFORE the op runs, because
// Store.restore shares the versions arrays by reference and an op appends in place), applies the op,
// and casSave sends only what moved: each Kage's new version tail and card, changed or deleted comments
// and designs, appended log entries, and the small meta blob. kages_save2 commits all of it iff the
// workspace rev still matches; the caller retries on conflict. Without a baseline (seeding, tests)
// casSave falls back to a full replace, which is always correct, just bigger.
//
// Design brand books (README, sections, full tokens) live in kage_design_books (20261209…). A load never reads
// them; a design read fetches the ones it needs with loadDesignBooks, and a save sends the books the op wrote
// through kages_save3. Before that migration a book rides inline in its kage_designs record (`record.book`),
// which Store.restore lifts out, so the app deploys first and the SQL runs after.
//
// Every call tries the 20261207 functions first and falls back to the older ones when the database does
// not have them yet, so the app can deploy before the migration runs. A load and the save that follows
// it use the same generation: the migration bumps rev, so a write that loaded the old shape cannot
// commit through the new save, and it retires the old save, so the reverse fails loudly.

import type { StoreSnapshot } from "../store/store.ts";
import type { VersionRecord } from "../store/types.ts";
import type { GallerySnapshot } from "../store/gallery.ts";
import { cardRecord } from "../store/card.ts";
import type { DesignBookRow } from "../store/designs.ts";
import { pgEnabled, pool } from "./pg.ts";

// Read per call, like DATABASE_URL: tests and scripts set these after the module is imported.
const base = () => process.env.SUPABASE_URL;
const key = () => process.env.SUPABASE_SERVICE_ROLE_KEY;
// A hung PostgREST would otherwise hold the request (and every read goes through here) indefinitely.
const REST_TIMEOUT_MS = 10_000;

/** Postgres (DATABASE_URL) wins over Supabase when both are set: it is the
 *  explicit local/self-hosted choice, and the two must never both be written. */
export function persistenceEnabled(): boolean {
  return pgEnabled() || !!(base() && key());
}

function headers(): Record<string, string> {
  return { apikey: key()!, Authorization: `Bearer ${key()!}`, "Content-Type": "application/json" };
}

/** Call a SQL function through PostgREST. Both backends run the same functions,
 *  so rpc here and `select fn(...)` on the pg path behave identically. */
async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${base()}/rest/v1/rpc/${fn}`, {
    method: "POST", headers: headers(), body: JSON.stringify(args),
    cache: "no-store", signal: AbortSignal.timeout(REST_TIMEOUT_MS),
  });
  // The body names a retired function (see callNewer); callers wrap this, so it never reaches a client.
  if (!res.ok) throw Object.assign(new Error(`workspace storage returned ${res.status}: ${(await res.text().catch(() => "")).slice(0, 300)}`), { status: res.status });
  return (await res.json()) as T;
}

/** One SQL function call on whichever backend is configured. Args are ordered [name, value] pairs: pg
 *  binds them positionally (objects as JSON text, which Postgres casts to the jsonb parameter), rpc by name. */
async function call<T>(fn: string, args: Array<[string, unknown]>): Promise<T> {
  if (!pgEnabled()) return rpc<T>(fn, Object.fromEntries(args));
  const values = args.map(([, v]) => (v !== null && typeof v === "object" ? JSON.stringify(v) : v));
  const r = await pool().query(`select public.${fn}(${values.map((_, i) => `$${i + 1}`).join(", ")}) as r`, values);
  return r.rows[0]?.r as T;
}

/** "This database has no such function": undefined_function on pg, 404 from PostgREST. Anything else is
 *  a real failure and must not quietly switch to the older functions. */
function missingFunction(e: unknown): boolean {
  const err = e as { code?: string; status?: number };
  return err?.code === "42883" || err?.status === 404;
}

/** The 20261207 function, else the older one while the database predates it. */
async function callNewer<T>(newer: [string, Array<[string, unknown]>], older: [string, Array<[string, unknown]>]): Promise<T> {
  try {
    return await call<T>(...newer);
  } catch (e) {
    if (!missingFunction(e)) throw e;
  }
  try {
    return await call<T>(...older);
  } catch (e) {
    // The migration committed between the two calls and retired the old function: the newer one exists now.
    if (/is retired/.test(String((e as Error)?.message))) return call<T>(...newer);
    throw e;
  }
}

/** The newest function this database has, in order of preference. A later one answering "retired" means the
 *  migration committed while we fell back: the first one exists now. */
async function callNewest<T>(calls: Array<[string, Array<[string, unknown]>]>): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await call<T>(...calls[i]);
    } catch (e) {
      if (i < calls.length - 1 && missingFunction(e)) continue;
      if (i > 0 && /is retired/.test(String((e as Error)?.message))) return call<T>(...calls[0]);
      throw e;
    }
  }
}

/** The brand books of these designs (kage_design_books). Empty when persistence is off, none are asked for, or
 *  the database predates the table (its books are inline in the records the load already returned). A book is
 *  reader data: an outage here fails the read rather than answering without the README. */
export async function loadDesignBooks(workspace: string, ids: string[]): Promise<DesignBookRow[]> {
  if (!persistenceEnabled() || !ids.length) return [];
  try {
    const rows = await call<Array<{ id: string; book: Omit<DesignBookRow, "id"> }> | null>("kages_design_books", [["p_ws", workspace], ["p_ids", ids]]);
    return (rows ?? []).map((r) => ({ ...r.book, id: r.id }));
  } catch (e) {
    if (missingFunction(e)) return [];
    throw new Error("workspace storage unavailable", { cause: e });
  }
}

type LoadedRow = {
  rev: number;
  meta: Record<string, unknown>;
  kages: { name: string; versions: VersionRecord[] }[];
} | null;
const toSnapshot = (row: NonNullable<LoadedRow>) => ({ ...row.meta, kages: row.kages }) as StoreSnapshot;

/** A cheap fingerprint of what a load returned, so casSave can send only what the op changed.
 *  Kages: per Kage, how many versions were committed and the head's identity INCLUDING its mutable
 *  lifecycle fields — transitions (publish/unpublish/share/…) rewrite head.state/visibility in place
 *  without appending, and a digest-only check would read that as "unchanged" and lose the revocation.
 *  Comments and designs: each row's serialized form. Logs: the total count (trimmed + held), so entries
 *  appended after the load are found even if the store trimmed its in-memory tail.
 *  It must be taken from the committed snapshot before evaluating a write candidate. */
export type Baseline = {
  kages: Map<string, { n: number; last: string | undefined }>;
  comments: Map<string, string>;
  designs: Map<string, string>;
  /** Brand books loaded with the snapshot (only the pre-migration inline ones: loads never read the table). */
  books: Map<string, string>;
  audit: number;
  events: number;
  /** Set when the load was Kage-scoped (loadWriteSnapshot): what the save may touch. */
  scope?: SavedScope;
};
/** What a Kage-scoped load lets its save touch. `target` is the only Kage whose rows may change, and only when
 *  its real versions were loaded (`stub` false). Gallery entries are projected from heads at save time, so an
 *  entry whose head was not loaded (or is a stub) keeps the projection it was loaded with. */
type SavedScope = { target: string | null; stub: boolean; gallery: Map<string, GallerySnapshot> };
const keyOf = (v: VersionRecord | undefined) => (v ? `${v.digest}|${v.state}|${v.visibility}` : undefined);
const logTotal = (entries: unknown[] | undefined, offset: number | undefined) => (offset ?? 0) + (entries?.length ?? 0);
export function baselineOf(snap: StoreSnapshot, scope?: WriteScope): Baseline {
  return {
    kages: new Map((snap.kages ?? []).map((k) => [k.name, { n: k.versions.length, last: keyOf(k.versions.at(-1)) }])),
    comments: new Map((snap.comments ?? []).map((c) => [c.id, JSON.stringify(c)])),
    designs: new Map((snap.designs ?? []).map((d) => [d.id, JSON.stringify(d)])),
    books: new Map([
      ...(snap.designBooks ?? []).map((b) => [b.id, JSON.stringify(b)] as [string, string]),
      ...(snap.designs ?? []).filter((d) => d.book).map((d) => [d.id, ""] as [string, string]),
    ]),
    audit: logTotal(snap.audit, snap.auditOffset),
    events: logTotal(snap.events, snap.eventOffset),
    ...(scope ? { scope: {
      target: scope.name ?? snap.kages[0]?.name ?? null,
      stub: scope.versions === "stub" || scope.versions === "none",
      gallery: new Map((snap.gallery ?? []).map((g) => [g.uuid, structuredClone(g)])),
    } } : {}),
  };
}

/** The persisted snapshot for a workspace with its current revision, or null when
 *  persistence is off or the workspace is absent. Storage errors throw: treating
 *  an outage as absence would seed over user data. `logs` adds the newest audit and events; only a read
 *  that shows them (subscribe) needs them, and a write never does. */
export async function loadSnapshotRev(workspace: string, opts: { logs?: boolean } = {}): Promise<{ snapshot: StoreSnapshot; rev: number } | null> {
  if (!persistenceEnabled()) return null;
  let row: LoadedRow;
  try {
    row = await callNewer<LoadedRow>(["kages_load2", [["p_ws", workspace], ["p_logs", !!opts.logs]]], ["kages_load", [["p_ws", workspace]]]);
  } catch (e) {
    throw new Error("workspace storage unavailable", { cause: e });
  }
  return row ? { snapshot: toSnapshot(row), rev: row.rev } : null;
}

// The hottest reads, none of which look behind a Kage's latest version.
const HEADS_ONLY = new Set(["list_designs", "list_kages", "list_repos", "list_projects", "search_kages", "get_kage", "describe_kage", "preview_kage", "get_state", "lint_kage", "export_kage"]);
export const headsSuffice = (op: string, params: Record<string, unknown>) => HEADS_ONLY.has(op) && !params?.version && !(op === "export_kage" && params?.format === "card");

/** The snapshot with only each Kage's latest version, for reads that never look further
 *  back. Loading every version of every Kage on each request grows with history, not with
 *  what the caller asked for. Null means use the full load: persistence is off, the
 *  workspace is absent, or this database has not had the migration yet. Never commit a
 *  store built from this; it has no history to carry forward. */
export async function loadHeadsSnapshot(workspace: string): Promise<StoreSnapshot | null> {
  if (!persistenceEnabled()) return null;
  try {
    const row = await callNewer<LoadedRow>(["kages_load_heads2", [["p_ws", workspace]]], ["kages_load_heads", [["p_ws", workspace]]]);
    return row ? toSnapshot(row) : null;
  } catch {
    return null;
  }
}

/** The ops a list store answers: they read each head's access fields and its card, never a document. */
export const CARD_OPS = new Set(["list_kages", "list_repos", "list_projects"]);

/** Every Kage's card (kages_load_cards) and the workspace meta minus keys, limits, comments, designs and
 *  logs, so listing a workspace reads no documents. A row saved before the cards existed comes back as its
 *  head record; this computes its card and stores it for next time (kages_put_cards only fills empty
 *  cards, so it cannot overwrite a newer save's). Partial: never save a store built from it. Null means
 *  use another load. */
export async function loadCardsSnapshot(workspace: string): Promise<StoreSnapshot | null> {
  if (!persistenceEnabled()) return null;
  let row: LoadedRow;
  try {
    row = await callNewer<LoadedRow>(["kages_load_cards", [["p_ws", workspace]]], ["kages_load_heads", [["p_ws", workspace]]]);
  } catch {
    return null;
  }
  if (!row) return null;
  const missing = row.kages.flatMap((k) => k.versions.filter((v) => v.doc).map((v) => ({ name: k.name, card: cardRecord(v) })));
  // ponytail: fire and forget; a lost fill is retried by the next list read.
  if (missing.length) void call("kages_put_cards", [["p_ws", workspace], ["p_cards", missing]]).catch(() => {});
  // Store.restore recomputes a missing document total from the documents, which a card store does not have.
  return { ...toSnapshot(row), documentChars: (row.meta.documentChars as number | undefined) ?? 0 };
}

/** What a single-Kage read must load: the Kage (by name, else uuid) and whether it looks behind the
 *  head. Null means the op reads across Kages and needs the heads or full load. `list_designs` names no
 *  Kage; the design reads load the design system's Kage, whose name is its design id. */
export type ReadScope = { name: string | null; uuid: string | null; history: boolean; version: number | null };
const str = (v: unknown) => (typeof v === "string" && v ? v : null);
export function readScope(op: string, params: Record<string, unknown> = {}): ReadScope | null {
  // A present but non-string reference (an agent sending 5) is left to the wider load, which coerces it.
  if (["name", "kage", "uuid"].some((k) => params[k] !== undefined && typeof params[k] !== "string")) return null;
  switch (op) {
    // A versioned read loads the head plus that version: the gate checks both, nothing else.
    case "get_kage": return { name: str(params.name), uuid: str(params.name) ? null : str(params.uuid), history: false, version: Number.isInteger(Number(params.version)) && params.version ? Number(params.version) : null };
    case "describe_kage": case "preview_kage": return { name: str(params.name), uuid: null, history: false, version: null };
    case "list_versions": return { name: str(params.name), uuid: null, history: true, version: null };
    case "list_comments": return { name: str(params.kage), uuid: null, history: false, version: null };
    // A design system is a Kage: load it (named by its design id, which is its name unless a migration had to pick
    // another; store-instance widens the load then). A record from before migration needs only the meta.
    case "get_design": case "get_design_card": case "export_design": return { name: str(params.id), uuid: null, history: false, version: null };
    default: return null;
  }
}

/** One Kage's rows plus the workspace meta its read gates need (kages_load_kage2), so opening a Kage
 *  costs that Kage, not the workspace: its comments only, no audit or events, no keys or limits. Partial,
 *  so a store built from it must never be saved (store-instance's partialStore enforces that). Null means
 *  use another load: persistence is off, the workspace is absent, or the database predates the migration. */
export async function loadKageSnapshot(workspace: string, scope: ReadScope): Promise<StoreSnapshot | null> {
  if (!persistenceEnabled()) return null;
  const args: Array<[string, unknown]> = [["p_ws", workspace], ["p_name", scope.name], ["p_uuid", scope.uuid], ["p_history", scope.history], ["p_version", scope.version]];
  try {
    const row = await callNewer<LoadedRow>(["kages_load_kage2", args], ["kages_load_kage", args]);
    return row ? toSnapshot(row) : null;
  } catch {
    return null;
  }
}

/** What a write about one Kage must load (kages_load_write): the Kage by name, or the Kage a comment id is on,
 *  and how much of it. `head` is the head plus the patch's baseVersion; `history` every version (delete
 *  subtracts each one's size from documentChars); `stub` the head without document content or signatures,
 *  enough for a comment's gates (ref, v, state, visibility, block ids); `none` no Kage (designs).
 *  Null means the op needs the whole workspace: clone_kage and generate_kage (the new name is not known before
 *  the op runs), share_repo (every Kage in a project), set_brief, create_project, set_kage_projects,
 *  claim/release, the gallery and migrate/polish/embed ops, and anything not listed. They keep kages_load2. */
export type WriteScope = { name: string | null; comment: string | null; versions: "head" | "history" | "stub" | "none"; version: number | null };
const LIFECYCLE_OPS = new Set(["publish_kage", "share_kage", "unpublish_kage", "submit_for_review", "deprecate_kage", "archive_kage", "restore_kage"]);
const COMMENT_ID_OPS = new Set(["edit_comment", "delete_comment", "resolve_comment", "vote_comment"]);
export function writeScope(op: string, params: Record<string, unknown> = {}): WriteScope | null {
  const one = (name: unknown, versions: WriteScope["versions"], version: number | null = null): WriteScope | null =>
    str(name) ? { name: str(name), comment: null, versions, version } : null;
  if (op === "patch_kage") {
    // A base that is not a positive integer finds no version on either path; loading none keeps that answer.
    const base = Number(params.baseVersion);
    // Above the int range of p_version the SQL call would fail as an outage; no such version exists anyway.
    return one(params.name, "head", params.baseVersion !== undefined && Number.isInteger(base) && base > 0 && base <= 2_147_483_647 ? base : null);
  }
  if (LIFECYCLE_OPS.has(op)) return one(params.name, "head");
  if (op === "delete_kage") return one(params.name, "history");
  if (op === "create_kage") return one((params.doc as { id?: unknown } | undefined)?.id, "head");
  if (op === "comment") return one(params.kage, "stub");
  if (COMMENT_ID_OPS.has(op)) return str(params.id) ? { name: null, comment: str(params.id), versions: "stub", version: null } : null;
  return null;
}

/** The workspace as one write about one Kage needs it (kages_load_write): the full write meta (keys, limits,
 *  grants, designs, gallery) plus that Kage's rows and comments. Its store is saved through casSave with the
 *  scoped baseline, which refuses to touch any other Kage. Null means take the full load: persistence is off,
 *  the workspace is absent (the full path seeds it), the database predates the function, or the rows are not
 *  in the shape a delta computed from version numbers needs (documentChars cached, every loaded version has a
 *  uuid, the head's version v stored at seq v-1). Each of those fallbacks is the old, always-correct path. */
export async function loadWriteSnapshot(workspace: string, scope: WriteScope): Promise<{ snapshot: StoreSnapshot; rev: number } | null> {
  if (!persistenceEnabled()) return null;
  type WriteRow = { rev: number; meta: Record<string, unknown>; kages: { name: string; headSeq: number; versions: VersionRecord[] }[] } | null;
  let row: WriteRow;
  try {
    row = await call<WriteRow>("kages_load_write", [["p_ws", workspace], ["p_name", scope.name], ["p_comment", scope.comment], ["p_versions", scope.versions], ["p_version", scope.version]]);
  } catch (e) {
    if (missingFunction(e)) return null;
    throw new Error("workspace storage unavailable", { cause: e });
  }
  if (!row || !Number.isSafeInteger(row.meta.documentChars)) return null;
  for (const k of row.kages) {
    const head = k.versions.at(-1);
    if (!head || k.versions.some((v) => !v.uuid) || Number(k.headSeq) !== head.v - 1) return null;
    // The base version is fetched by seq (v-1); a row there holding another version means seq and v disagree.
    if (k.versions.slice(0, -1).some((v) => scope.versions === "head" && v.v !== scope.version)) return null;
  }
  return { snapshot: toSnapshot({ ...row, kages: row.kages.map(({ name, versions }) => ({ name, versions })) }), rev: row.rev };
}

/** Initialization never overwrites a workspace created by another instance. */
export async function saveSnapshot(workspace: string, snap: StoreSnapshot): Promise<void> {
  await casSave(workspace, snap, null);
}

// Comments list in the order they were made; ids are c<n>, minted in that order.
const commentOrd = (id: string, i: number) => (/^c\d{1,15}$/.test(id) ? Number(id.slice(1)) : i);

/** What changed in a keyed collection since the baseline: rows to upsert and ids to delete. Without a
 *  baseline every row is sent (the save replaces the collection). */
function rowDelta<T extends { id: string }>(rows: T[], prev: Map<string, string> | null) {
  const upserts = prev ? rows.filter((r) => prev.get(r.id) !== JSON.stringify(r)) : rows;
  const ids = new Set(rows.map((r) => r.id));
  return { upserts, deletions: prev ? [...prev.keys()].filter((id) => !ids.has(id)) : [] };
}

/** Log entries appended since the baseline: the last (total now - total then). */
function appended<T>(entries: T[] | undefined, offset: number | undefined, prevTotal: number | null): T[] {
  const list = entries ?? [];
  if (prevTotal === null) return list;
  const added = logTotal(list, offset) - prevTotal;
  return added > 0 ? list.slice(Math.max(0, list.length - added)) : [];
}

/** Commit a mutated snapshot IFF the workspace revision still matches
 *  `expectedRev` (compare-and-swap). `expectedRev === null` means "there was no
 *  workspace" → insert, which fails if another instance created it first. With a
 *  `prev` baseline only the delta travels. Returns true on commit, false on a revision
 *  conflict (caller reloads and retries). */
export async function casSave(
  workspace: string, snap: StoreSnapshot, expectedRev: number | null, prev?: Baseline | null,
): Promise<boolean> {
  if (!persistenceEnabled()) return true;
  const { kages = [], ...meta } = snap as StoreSnapshot & Record<string, unknown>;
  const replace = prev == null;
  const scope = prev?.scope;
  // The partial-store rule for scoped writes: the save may change only the Kage it loaded for real. Anything
  // else would be computed against rows it never saw (a stub head, or a Kage it did not load at all).
  const touch = (name: string) => {
    if (scope && (scope.stub || name !== scope.target)) throw new Error(`refusing to save Kage '${name}' from a write scoped to ${scope.stub ? "no Kage versions" : `'${scope.target}'`}`);
  };
  const upserts: { name: string; base: number; versions: VersionRecord[]; card: unknown }[] = [];
  const deletions: string[] = [];
  for (const k of kages as StoreSnapshot["kages"]) {
    // Store.restore drops legacy nameless entries and writes now refuse a bad id, so
    // one here is a new bug. Skipping it would report a commit while losing the document.
    if (typeof k.name !== "string") throw new Error("refusing to save a Kage with no name");
    const old = prev?.kages.get(k.name);
    let from = 0;
    // Non-head versions are immutable (signed); only the head's lifecycle
    // fields can change in place. So: head fingerprint intact → send only the
    // appended tail; fingerprint moved → rewrite from the old head onward.
    if (old && k.versions.length >= old.n && old.n > 0) {
      if (keyOf(k.versions[old.n - 1]) === old.last) {
        if (k.versions.length === old.n) continue; // unchanged
        from = old.n;
      } else {
        from = old.n - 1; // a lifecycle transition mutated the committed head
      }
    } else if (old && old.n === 0 && k.versions.length === 0) continue;
    const head = k.versions.at(-1);
    touch(k.name);
    // A scoped load may hold the head (and a base version) without the history before it, so the array index
    // is not the stored seq. Version v is stored at seq v-1 (loadWriteSnapshot checked that for the head).
    const base = scope ? (k.versions[from]?.v ?? from + 1) - 1 : from;
    upserts.push({ name: k.name, base, versions: k.versions.slice(from), card: head ? cardRecord(head) : null });
  }
  if (prev) for (const name of prev.kages.keys()) if (!kages.some((k: { name: string }) => k.name === name)) { touch(name); deletions.push(name); }

  const { comments = [], designs = [], designBooks = [], audit, events, eventOffset, auditOffset, ...core } = meta as Partial<StoreSnapshot> & Record<string, unknown>;
  const c = rowDelta(comments, prev?.comments ?? null), d = rowDelta(designs, prev?.designs ?? null);
  // Books are only upserted: a deleted design's book goes with it (foreign key, on delete cascade), and a set
  // always writes its book, so there is no "book removed, design kept" case to send.
  const books = rowDelta(designBooks, prev?.books ?? null).upserts;
  // snapshot() projects each gallery entry from its Kage's head; a scoped store lacks the heads it did not load
  // (or holds a stub), so those entries go back exactly as they were loaded. The store cannot have changed them:
  // a gallery change needs the Kage's real head, which only the target has.
  const saveMeta = scope && Array.isArray(core.gallery)
    ? { ...core, gallery: (core.gallery as GallerySnapshot[]).map((g) => (!scope.stub && g.name === scope.target ? g : scope.gallery.get(g.uuid) ?? g)) }
    : core;
  const side = {
    comments: c.upserts.map((x) => ({ id: x.id, kage: x.kage, ord: commentOrd(x.id, comments.indexOf(x)), record: x })),
    commentDeletions: c.deletions,
    designs: d.upserts.map(({ book: _inline, ...x }) => ({ id: x.id, record: x })),
    designDeletions: d.deletions,
    audit: appended(audit, auditOffset, prev?.audit ?? null),
    events: appended(events, eventOffset, prev?.events ?? null),
    eventOffset: eventOffset ?? 0,
  };
  const args = (sideArg: unknown): Array<[string, unknown]> => [["p_ws", workspace], ["p_expected_rev", expectedRev], ["p_meta", saveMeta], ["p_upserts", upserts], ["p_deletions", deletions], ["p_replace", replace], ["p_side", sideArg]];
  try {
    const save2: [string, Array<[string, unknown]>] = ["kages_save2", args(side)];
    let ok: boolean;
    if (books.length) {
      // Only a save that writes a book needs kages_save3. Before 20261209 there is no book table: each design whose
      // book is written carries it inside its record instead, which kages_save2 stores as given.
      const byId = new Map(books.map(({ id, ...book }) => [id, book]));
      const ids = new Set([...d.upserts.map((x) => x.id), ...byId.keys()]);
      const inline = designs.filter((x) => ids.has(x.id)).map(({ book: _old, ...x }) => ({ id: x.id, record: byId.has(x.id) ? { ...x, book: byId.get(x.id) } : x }));
      ok = await callNewest<boolean>([
        ["kages_save3", args({ ...side, books: books.map(({ id, ...book }) => ({ id, book })) })],
        ["kages_save2", args({ ...side, designs: inline })],
        ...(scope ? [] : [["kages_save", [["p_ws", workspace], ["p_expected_rev", expectedRev], ["p_meta", { ...meta, designBooks: undefined, designs: designs.map(({ book: _b, ...x }) => (byId.has(x.id) ? { ...x, book: byId.get(x.id) } : x)) }], ["p_upserts", upserts], ["p_deletions", deletions], ["p_replace", replace]]] as [string, Array<[string, unknown]>]]),
      ]);
    } else {
      // A scoped load exists only where kages_load_write does, which needs the 20261207 tables, so its save is
      // always kages_save2. Never the old save: it would write this store's partial comments over meta.
      ok = scope ? await call<boolean>(...save2) : await callNewer<boolean>(
        save2,
        // Before the migration the whole meta, comments and logs included, travels as it always did.
        ["kages_save", [["p_ws", workspace], ["p_expected_rev", expectedRev], ["p_meta", { ...meta, designBooks: undefined }], ["p_upserts", upserts], ["p_deletions", deletions], ["p_replace", replace]]],
      );
    }
    return ok === true;
  } catch (e) {
    throw new Error("workspace storage unavailable", { cause: e });
  }
}
