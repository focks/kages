// A process-wide store for the running app, seeded with a few real Kages across
// the three design systems so the dashboard, API and viewer have content. A
// cache is authoritative only in memory; persistent reads reload committed snapshots.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Store } from "../store/store.ts";
import { toGenerated, fromGenerated } from "../engine/generate.ts";
import { loadDesignBooks, loadSnapshotRev, loadHeadsSnapshot, loadKageSnapshot, loadCardsSnapshot, loadWriteSnapshot, writeScope, CARD_OPS, readScope, headsSuffice, casSave, baselineOf, persistenceEnabled } from "./persistence.ts";
import type { StoreSnapshot } from "../store/store.ts";
import { introKages } from "./intro-kages.ts";
import { recommendedExamples } from "../packs/curated-examples.ts";
import type { OpResult } from "../adapters/operations.ts";
import type { Provenance } from "../store/types.ts";
import type { KageDoc } from "../engine/types.ts";

export const DEMO_PRINCIPAL: Provenance = {
  principal: "agent:acme/demo",
  runtime: { framework: "next", model: "n/a", adapter: "rest" },
  run: "run_demo",
};

const ANALYST: Provenance = { principal: "agent:acme/analyst", runtime: { framework: "crewai", model: "x/y", adapter: "mcp" }, run: "run_a" };

/** Fork the reference Kage into another system with a new id/title, via the
 *  generation round trip — the same path an agent uses to retarget a Kage. */
function fork(base: KageDoc, system: string, id: string, title: string): KageDoc {
  const doc = fromGenerated(toGenerated(base, system), system);
  return { ...doc, id, title };
}

const stores = new Map<string, Store>();
const initPromises = new Map<string, Promise<Store>>();

/** The store for a workspace (default "acme" — the local/anonymous workspace).
 *  With Supabase set, the first call restores that workspace's persisted snapshot
 *  (or seeds + saves if its row is empty); otherwise it seeds in-memory. Each
 *  workspace is cached independently so a signed-in user's data never mixes with
 *  another's. The init promise is cached so concurrent cold-start requests share
 *  one initialisation. */
export async function getStore(workspace = "acme", opts: { logs?: boolean } = {}): Promise<Store> {
  // Persistent reads must observe other instances' commits, including revocations.
  // Only a read that shows the event stream (subscribe) loads audit and events.
  if (persistenceEnabled()) return initStore(workspace, !!opts.logs);
  const cached = stores.get(workspace);
  if (cached) return cached;
  if (!initPromises.has(workspace)) initPromises.set(workspace, initStore(workspace));
  return initPromises.get(workspace)!;
}

/** A store restored from a partial load (heads only, or one Kage). It lacks history, other Kages or the
 *  audit log, so saving it would delete what it never loaded. Every save path serializes through
 *  snapshot(), so refusing that here makes the mistake loud instead of a silent data loss. */
export function partialStore(snap: StoreSnapshot): Store {
  const store = Store.restore(snap);
  store.snapshot = () => { throw new Error("refusing to snapshot a store built from a partial load; writes must load the full workspace"); };
  return store;
}

/** A read-only store holding just each Kage's latest version. Falls back to the full
 *  store when a shipped example still needs backfilling, because only that path commits it. */
export async function getHeadsStore(workspace = "acme"): Promise<Store> {
  const heads = await loadHeadsSnapshot(workspace);
  if (!heads) return getStore(workspace);
  const store = partialStore(heads);
  return backfillExamples(store, workspace) ? getStore(workspace) : store;
}

/** The smallest store a read op can be answered from: one Kage for a single-Kage read, else every head,
 *  else the whole workspace. Every level answers through the same store gates (authorizeRead), so the
 *  access decision does not move. A one-Kage miss on a shipped example's name, or a
 *  missing workspace, falls through to the wider loads that backfill and seed. */
export async function getReadStore(workspace: string, op: string, params: Record<string, unknown> = {}): Promise<Store> {
  let store = await readStore(workspace, op, params);
  // A design read loaded the Kage named like the design id; a design whose Kage has another name (a migration
  // found the id taken) needs the heads.
  const designKage = typeof params.id === "string" && DESIGN_READS.has(op) ? store.designKage(params.id) : undefined;
  if (designKage && !store.head(designKage)) store = await getHeadsStore(workspace);
  // Loads never read brand books; the few reads that show one fetch just the books they name.
  const ids = designBookIds(op, params, store);
  if (ids.length) store.attachDesignBooks(await loadDesignBooks(workspace, ids));
  return store;
}

const DESIGN_READS = new Set(["get_design", "get_design_card", "export_design"]);

/** The designs whose brand book an op shows: the one it names, or for get_context the Kage's design (else the
 *  workspace default), whose README the agent is given. Already-loaded books (memory, inline) are skipped. */
export function designBookIds(op: string, params: Record<string, unknown>, store: Store): string[] {
  let id: unknown;
  if (op === "get_design" || op === "get_design_card" || op === "export_design") id = params.id;
  else if (op === "get_context") id = (typeof params.kage === "string" ? store.head(params.kage)?.doc.design : undefined) ?? store.defaultDesign();
  return typeof id === "string" && id && !store.hasDesignBook(id) ? [id] : [];
}

async function readStore(workspace: string, op: string, params: Record<string, unknown>): Promise<Store> {
  if (CARD_OPS.has(op)) {
    const cards = await loadCardsSnapshot(workspace);
    // ponytail: a missing shipped example sends the list to the heads path, which backfills it; an example
    // that cannot be created keeps this workspace's lists on that slower path.
    if (cards && recommendedExamples().every((d) => cards.kages.some((k) => k.name === d.id))) return partialStore(cards);
  }
  const scope = readScope(op, params);
  const one = scope && await loadKageSnapshot(workspace, scope);
  // A miss on a shipped example's name may be one the workspace predates: the heads path backfills it.
  if (one && (one.kages.length || !recommendedExamples().some((d) => d.id === scope.name))) return partialStore(one);
  return headsSuffice(op, params) ? getHeadsStore(workspace) : getStore(workspace, { logs: op === "subscribe" });
}

/** Run a write against a workspace with optimistic concurrency. Without Supabase
 *  the cached in-memory store is the single source of truth (local/tests), so the
 *  op applies directly. With Supabase, each attempt loads the LATEST snapshot,
 *  applies the op to it, and commits only if the revision hasn't moved — retrying
 *  on conflict — so a stale serverless instance can neither lose a write nor
 *  resurrect a deleted Kage. `apply` returns the op result plus an optional
 *  `after` hook (public-share sync) that runs only once the write is committed.
 *
 *  `request` names the op so a write about one Kage loads only that Kage and the meta (writeScope); without it,
 *  or for an op that reads across Kages, each attempt loads the whole workspace. Either way the commit is the
 *  same workspace-rev CAS: every write also changes workspace-wide meta (the hourly op counters at least), so
 *  writes to different Kages still serialize, and a scoped retry reloads one Kage instead of the workspace. */
export async function mutateStore(
  workspace: string,
  apply: (store: Store) => { result: OpResult; after?: () => Promise<void> },
  request?: { op: string; params?: Record<string, unknown> },
): Promise<OpResult> {
  if (!persistenceEnabled()) {
    const store = await getStore(workspace);
    const { result, after } = apply(store);
    if (result.ok && after) await after();
    return result;
  }
  const scope = request ? writeScope(request.op, request.params ?? {}) : null;
  for (let attempt = 0; attempt < 5; attempt++) {
    const scoped = scope ? await loadWriteSnapshot(workspace, scope) : null;
    const loaded = scoped ?? await loadSnapshotRev(workspace);
    // Capture the committed baseline before evaluating the candidate; reads
    // and restored stores are detached so callers cannot mutate signed history.
    // A scoped baseline also tells casSave which one Kage it may write.
    const baseline = loaded ? baselineOf(loaded.snapshot, scoped ? scope! : undefined) : null;
    const store = loaded ? Store.restore(loaded.snapshot) : buildSeeded(workspace);
    // The migration moves brand books into design-system Kages, so it needs every legacy design's book. `ids` also
    // marks the designs that have none, so a design without a README still migrates.
    if (request?.op === "migrate_designs") { const ids = store.legacyDesignIds(); store.attachDesignBooks(await loadDesignBooks(workspace, ids), ids); }
    const { result, after } = apply(store);
    if (!result.ok) return result; // a failed op changed nothing → nothing to commit
    const committed = await casSave(workspace, store.snapshot(), loaded ? loaded.rev : null, baseline);
    if (committed) {
      if (after) await after();
      return result;
    }
    // revision moved under us → reload and re-apply against the fresh state
  }
  return { ok: false, error: { code: "conflict", msg: "workspace changed concurrently; please retry" } };
}

/** Seed a brand-new workspace in memory (no persistence). Shared "acme" gets the
 *  demo content; a user's own workspace gets the intro Kages. */
function buildSeeded(workspace: string): Store {
  const store = new Store({ workspace });
  if (workspace === "acme") seed(store);
  else seedStarters(store, workspace);
  return store;
}

async function initStore(workspace: string, logs = false): Promise<Store> {
  if (!persistenceEnabled()) {
    const store = buildSeeded(workspace);
    stores.set(workspace, store);
    return store;
  }
  for (let attempt = 0; attempt < 5; attempt++) {
    const loaded = await loadSnapshotRev(workspace, { logs });
    const baseline = loaded ? baselineOf(loaded.snapshot) : null;
    const store = loaded ? Store.restore(loaded.snapshot) : buildSeeded(workspace);
    if (loaded && !backfillExamples(store, workspace)) return store;
    try {
      if (await casSave(workspace, store.snapshot(), loaded?.rev ?? null, baseline)) return store;
    } catch (e) {
      // The backfill is optional; the committed data loaded fine. Failing here took every
      // read down with a write nobody asked for. Serve what is stored, without the uncommitted
      // examples. A workspace that never loaded still throws: seeding over it could lose data.
      if (!loaded) throw e;
      console.error(`[kages] example backfill for ${workspace} was not saved; serving stored data:`, e);
      return Store.restore(loaded.snapshot);
    }
    // A competing seed or backfill won. Reload its committed data, never our candidate.
  }
  throw new Error("workspace initialization changed concurrently; please retry");
}

/** Add any shipped example documents that a persisted workspace lacks, into its
 *  `examples` project, as the principal that originally seeded it. Never touches an
 *  existing document (users may have edited one), so it is idempotent.
 *  Returns whether anything was added. */
function backfillExamples(store: Store, workspace: string): boolean {
  const owner: Provenance = workspace === "acme" ? DEMO_PRINCIPAL : { principal: "user:" + workspace.replace(/^ws-/, ""), runtime: { framework: "next", adapter: "rest" } };
  let added = false;
  for (const doc of recommendedExamples()) {
    if (store.head(doc.id)) continue;
    try { added = store.create("examples", doc, owner).ok || added; } catch { /* best-effort, like seeding */ }
  }
  return added;
}

/** Seed a new user's workspace with a few intro Kages to start from. These are
 *  ordinary Kages (not a separate "template" type) in a `getting-started`
 *  project — the user clones any of them, or just edits in place. The workspace
 *  is `ws-<userId>`; the owner principal is `user:<userId>`. */
function seedStarters(store: Store, workspace: string): void {
  const principal = "user:" + workspace.replace(/^ws-/, "");
  const owner: Provenance = { principal, runtime: { framework: "next", adapter: "rest" } };
  store.grant(principal, "getting-started", ["write", "publish", "review", "admin"]);
  store.grant(principal, "examples", ["write", "publish", "review", "admin"]);
  try {
    // The shipped examples live in their own `examples` project, so the intro Kages stay a short list.
    const exampleIds = new Set(recommendedExamples().map((doc) => doc.id));
    for (const t of introKages()) store.create(exampleIds.has(t.id) ? "examples" : "getting-started", t, owner);
  } catch {
    /* best-effort: an empty workspace is still valid */
  }
}

function seed(store: Store): Store {
  // Seed across three projects (repos) so the workspace has real structure:
  // ops, finance, growth. Both principals are owners of each. Creating into a
  // new project auto-grants the creator (see Store.create), so the UI can open
  // fresh projects too.
  for (const p of [DEMO_PRINCIPAL.principal, ANALYST.principal])
    for (const repo of ["ops", "finance", "growth", "examples"]) store.grant(p, repo, ["write", "publish", "review", "admin"]);

  try {
    for (const doc of recommendedExamples()) store.create("examples", doc, DEMO_PRINCIPAL);
    const base = JSON.parse(readFileSync(join(process.cwd(), "public/ds/ops-console.kage.json"), "utf8")) as KageDoc;

    // ops · the reference console: a second version + published to the workspace.
    store.create("ops", base, DEMO_PRINCIPAL);
    store.patch("ops-console", [{ op: "add", path: "/blocks/kpiRevenue/props/caption", value: "Against the previous week" }], DEMO_PRINCIPAL, { summary: "add revenue caption" });
    store.publish("ops-console", DEMO_PRINCIPAL, "workspace");

    // finance · a Ledger revenue board, published public.
    store.create("finance", fork(base, "ledger", "revenue-board", "Revenue board"), ANALYST);
    store.publish("revenue-board", ANALYST, "public");

    // growth · an Atelier weekly story, left in draft.
    store.create("growth", fork(base, "atelier", "weekly-story", "Weekly story"), DEMO_PRINCIPAL);

    // finance · a Ledger churn watchlist, submitted for review.
    store.create("finance", fork(base, "ledger", "churn-watchlist", "Churn watchlist"), ANALYST);
    store.submitForReview("churn-watchlist", ANALYST);

    // ops · a Core launch checklist, published then deprecated.
    store.create("ops", fork(base, "core", "launch-checklist", "Launch checklist"), DEMO_PRINCIPAL);
    store.publish("launch-checklist", DEMO_PRINCIPAL, "workspace");
    store.deprecate("launch-checklist", DEMO_PRINCIPAL);
  } catch {
    // Seeding is best-effort; an empty store is still a valid store.
  }

  return store;
}


/** Memory mode has no database-wide query. Expose only already loaded stores;
 * never initialize guessed workspace names while browsing the public gallery. */
export async function memoryGalleryStores(): Promise<Store[]> {
  await getStore("acme");
  return [...stores.values()];
}
