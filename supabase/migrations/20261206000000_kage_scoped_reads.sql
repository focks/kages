-- Kage-scoped reads. Opening one Kage used to load every Kage in the workspace plus the whole
-- meta blob (audit and events reach megabytes). These functions read what one request needs.
-- Additive: no table or data changes, and the app falls back to the older loads while a
-- database lacks this migration.

-- One Kage in the store's snapshot shape: its head, plus every version with p_history or just version
-- p_version (a pinned thumbnail or old-version read; authorizeRead also needs the head), plus the
-- workspace meta the read gates need. Grants stay whole so authorizeRead decides exactly as before;
-- comments are cut to this Kage; audit, events, signer keys and rate-limit counters are dropped.
-- The result is a partial snapshot: the caller must never save a store built from it.
-- Addressed by name, or by uuid when p_name is null. A miss returns the workspace with no Kages,
-- so the gate answers "not found" exactly as the full load would; null means no workspace.
create or replace function public.kages_load_kage(p_ws text, p_name text, p_uuid text, p_history boolean, p_version int)
returns jsonb language sql stable as $$
  with target as (
    select k.name, k.head_seq from public.kages k
    where k.workspace_id = p_ws and k.name = coalesce(p_name, (
      select v.name from public.kage_versions v
      where p_name is null and v.workspace_id = p_ws and v.uuid = p_uuid limit 1))
  )
  select jsonb_build_object(
    'rev', w.rev,
    'meta', (w.meta - 'audit' - 'events' - 'keys' - 'limits' - 'comments')
      || jsonb_build_object('audit', '[]'::jsonb, 'events', '[]'::jsonb, 'keys', '[]'::jsonb,
           'comments', coalesce((
             select jsonb_agg(c) from jsonb_array_elements(coalesce(w.meta->'comments', '[]'::jsonb)) c
             where c->>'kage' = (select name from target)), '[]'::jsonb)),
    'kages', coalesce((
      select jsonb_build_array(jsonb_build_object('name', t.name, 'versions', coalesce((
        select jsonb_agg(v.record order by v.seq) from public.kage_versions v
        where v.workspace_id = p_ws and v.name = t.name
          and (p_history or v.seq = t.head_seq or (v.record->>'v')::int = p_version)), '[]'::jsonb)))
      from target t), '[]'::jsonb))
  from public.workspaces w where w.id = p_ws
$$;

-- Heads through the kages.head_seq pointer: one primary-key lookup per Kage instead of sorting every
-- version of every Kage. A correlated scalar subquery on purpose: a plain join is planned from table
-- statistics, and right after a burst of inserts (stale statistics) it chose a nested loop that scanned
-- every version per Kage, 92 ms against 0.8 ms on a 206 x 15 workspace. The subquery is always the PK
-- lookup. Same result shape as before.
create or replace function public.kages_load_heads(p_ws text) returns jsonb
language sql stable as $$
  select jsonb_build_object(
    'rev', w.rev,
    'meta', w.meta,
    'kages', coalesce((
      select jsonb_agg(jsonb_build_object('name', h.name, 'versions', jsonb_build_array(h.record)) order by h.name)
      from (
        select k.name, (select v.record from public.kage_versions v
                        where v.workspace_id = k.workspace_id and v.name = k.name and v.seq = k.head_seq) as record
        from public.kages k where k.workspace_id = p_ws
      ) h
      -- A Kage saved with no versions has no head row; the old queries never listed it either.
      where h.record is not null), '[]'::jsonb))
  from public.workspaces w where w.id = p_ws
$$;

-- The public link head, filtered on the extracted state/visibility columns (kages_save writes them
-- from the same record) rather than parsing every version's record. The caller still re-checks.
create or replace function public.kages_public_head(p_uuid text) returns jsonb
language sql stable as $$
  select jsonb_build_object('workspace', v.workspace_id, 'record', v.record)
  from public.kage_versions v
  join public.kages k on k.workspace_id = v.workspace_id and k.name = v.name and k.head_seq = v.seq
  where v.uuid = p_uuid
    and v.state = 'published'
    and v.visibility in ('link', 'public')
  limit 1
$$;

notify pgrst, 'reload schema';
