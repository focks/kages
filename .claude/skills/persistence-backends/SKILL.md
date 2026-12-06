---
name: persistence-backends
description: "How Kages persists workspaces: in-memory (default), plain Postgres via DATABASE_URL, or Supabase REST. Covers the normalized tables (workspaces/kages/kage_versions), compare-and-swap delta writes, db:setup, the collation gotcha, the NUL-character rule and how to test against a real database. Read before touching src/server/persistence.ts, public-shares.ts or pg.ts."
---

# Persistence backends

Normalized model: `workspaces` (rev + small `meta` jsonb — grants, keys, limits,
gallery, projects, brief), `kages` (identity + `head_seq` pointer + the list `card`),
`kage_versions` (the immutable signed version log, one row per version — where the
documents live), and the side tables `kage_comments`, `kage_designs` (one row each)
and `kage_audit`, `kage_events` (append-only, `seq` counts the whole history).
All load/save/lookup logic lives in SQL functions (`kages_load2`, `kages_load_heads2`,
`kages_load_kage2`, `kages_load_cards`, `kages_load_write`, `kages_save2`, `kages_public_head`, `kages_repo_rows` —
see `supabase/migrations/20261024000000_normalized_model.sql`,
`20261207000000_side_tables_and_cards.sql` and `20261208000000_kage_scoped_writes.sql`); the plain-pg backend
runs `select fn(...)` and the Supabase backend calls the same functions through
PostgREST rpc, so the two cannot diverge. `kages_state`/`public_shares` are
legacy rollback copies, backfilled from at migration time and no longer read.
Backend choice is environment-driven and every function is a
no-op when none is configured, so tests and plain `npm run dev` stay in-memory:

| Env | Backend |
| --- | --- |
| `DATABASE_URL` | plain Postgres through `pg` (wins if Supabase is also set) |
| `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` | Supabase REST |
| neither | in-memory |

## Rules

- **Writes are compare-and-swap deltas.** `mutateStore` loads the latest snapshot
  (no audit or events: a write only appends to them),
  fingerprints its committed baseline with `baselineOf` before applying the op,
  applies the op to a detached restored Store, and `casSave`s
  against the `workspaces.rev` it read, retrying on conflict. Only each kage's
  appended version tail and card, changed/deleted comment and design rows, appended
  log entries and the small meta blob travel; `kages_save2` writes them in the same
  transaction after the rev check, so the CAS covers them. Without a baseline `casSave`
  falls back to a full replace (p_replace), which is correct but bigger.
- **Writes load what the op needs, too.** `writeScope(op, params)` names the one Kage a
  write is about (patch, create, lifecycle, delete, comment ops, designs) and how much of
  it: head (+ the patch's baseVersion), history (delete), a stub head with no document or
  signatures (comment ops), or none (designs). `kages_load_write` returns that plus the
  full write meta. The CAS is still `workspaces.rev`: every write changes workspace meta
  (op counters, documentChars), so writes to different Kages serialize and the loser
  retries, now at the cost of one Kage. The scoped baseline makes `casSave` refuse any
  Kage but the target (and any Kage from a stub), compute seq from version numbers, and
  put back gallery entries whose heads it did not load. Ops that span Kages (clone,
  generate, share_repo, brief, projects, gallery, claims) keep `kages_load2`.
- **Never keep a growing collection in `meta`.** jsonb is detoasted whole: one big key
  makes every read and write of the workspace pay for it. Give it a table, as the side
  tables do, and keep it out of the meta casSave sends.
- **Reads load what the op needs.** One Kage: `kages_load_kage2` (its comments only). Lists
  (`list_kages`, `list_projects`, `list_repos`): `kages_load_cards`, no documents; a row
  with no card yet falls back to its head and the app fills it (`kages_put_cards`).
  `subscribe` alone loads the logs. Stores built from partial loads refuse `snapshot()`.
- **Code before migration.** Every call tries the newest function and falls back to the
  older one on undefined_function/404, so the app deploys before the SQL runs; a
  migration that changes the save shape bumps `rev` and retires the old save.
- **The pool lives on `globalThis`.** Next dev re-evaluates modules per route
  compile; a module-level pool would leak connections.
- **No NUL characters.** jsonb rejects `\u0000`, which would lose the whole write,
  and stripping it would break the signed digest, so `Store.writeVersion` refuses
  such documents for every backend.
- **Backfill, don't reseed.** A persisted workspace is seeded once;
  `backfillExamples` adds newly shipped example templates on load without touching
  existing documents.

## Local setup

```
DATABASE_URL='postgres:///kages_dev?host=/var/run/postgresql' npm run db:setup
echo "DATABASE_URL=postgres:///kages_dev?host=/var/run/postgresql" > .env.local
```

`db:setup` creates the database from `template0` with `C.UTF-8` on purpose:
after an OS upgrade `template1` can carry a stale glibc collation version and
`create database` refuses to run. Refreshing it would change shared server
state, so avoid that. It then applies `supabase/migrations/*.sql` (same files
Supabase uses) and records them in `schema_migrations`; re-running is a no-op.

## Testing

`src/server/persistence.test.ts` runs only when `KAGES_TEST_DATABASE_URL` points
at a throwaway database (create one with `db:setup`); otherwise it skips. It
deletes the rows it uses, so never aim it at data you care about.

## Adding a persisted collection (briefs, critiques, …)

Use `src/store/collection.ts` (`Collection<T>`): optional snapshot field, tolerant
`load(undefined)`, ids reseeded from the highest surviving suffix plus a persisted sequence high-water mark, a hard `max`
that returns a typed error. The persistence layers treat the rest of the snapshot as an
opaque blob (small collections live in `workspaces.meta`), so a small, bounded collection
persists in memory, `store.json`, Supabase and Postgres with no backend change. A collection
that grows with use needs its own table (see the side tables). Checklist before merging a new collection:

- [ ] type, `max` and retention documented; permission model (read / write / admin) stated
- [ ] a `KageEvent` type if others should observe it
- [ ] purge in `Store.remove` if rows reference a Kage
- [ ] legacy-snapshot test (`src/store/__fixtures__/legacy-snapshot.json` must still restore and round-trip) and a Postgres round-trip
- [ ] size budget noted: collections share the one `meta` jsonb blob per workspace

## Workspace members (not in the snapshot)

`workspace_members` and `workspace_invites` (migration `20261206000100_workspace_members.sql`) are plain
tables beside the snapshot, read through `src/server/members.ts` (`inviteStore()`: memory, pg or rpc, the
same SQL functions for both SQL backends). Membership is looked up on every request and never cached, so a
removal applies on the next read. Invite tokens are stored as sha256 hashes; accept is one locked
transaction (single use); creation is rate limited per workspace in SQL under an advisory lock.

## Failure and concurrency boundaries

- Missing rows return null; database/network errors throw and routes return 503. Never seed after a failed read.
- Initialize with insert-if-absent/CAS and reload a concurrent winner. Never upsert a seed over an existing row.
- Persistent reads reload committed snapshots; process caches are authoritative only in memory mode.
- Claims persist with absolute expiry timestamps. Quotas remain process-local; never describe them as distributed rate limits.
- Public share reads resolve the committed head from `kage_versions` (uuid index + head_seq join) via `kages_public_head`; the TS caller re-checks state/visibility. There is no mirror table; the legacy public_shares copy is never read. Keep the `workspaces.meta` GIN index with the gallery and repo-share containment lookups.
- Collections that use sequential IDs persist their sequence independently of rows, so deletion and reload cannot reuse an ID.
