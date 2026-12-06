-- Kage-scoped writes. Until now every write loaded kages_load2: every version of every Kage (32 MB on a
-- 206-Kage, 15-version workspace), restored a whole Store, and saved a delta. A write about one Kage now
-- loads that Kage's rows and the workspace meta, and saves through the same kages_save2.
--
-- Concurrency does not change: kages_save2 still commits iff workspaces.rev matches, and every write still
-- bumps it, because every write also changes workspace-wide meta (the hourly write counters, documentChars,
-- signing keys, grants, the gallery). Two writers in one workspace still serialize; the loser reloads and
-- re-applies. What changes is that the reload costs one Kage, not the workspace.
--
-- Rollout is code first, as in 20261207000000: the app calls kages_load_write and, when the database lacks it,
-- takes the full kages_load2 path. Nothing here changes an existing function or table, so the previous app
-- version keeps working against this schema, and rollback is dropping the function.

-- One Kage, for a write about it (src/server/persistence.ts writeScope says which ops and which mode).
--   p_name     the Kage, or null with p_comment: the Kage that comment is on.
--   p_versions 'head'    its head, plus version p_version when given (a patch's baseVersion);
--              'history' every version (delete subtracts each version's size from documentChars);
--              'stub'    the head reduced to what a comment write reads: ref, v, uuid, state, visibility,
--                        validation and the block ids/types; no document content, no signatures. Its
--                        resolved.system is there because Store.snapshot() projects gallery entries from heads;
--                        the app discards that projection for a stub (persistence.ts casSave);
--              'none'    no Kage at all (designs).
-- meta is kages_load2's write meta (keys and limits included: a write signs and counts) with that Kage's
-- comments only, and commentSequence raised to the highest comment number stored, so a write that sees only
-- one Kage's comments still mints an id no other comment has. headSeq lets the app check that version v is
-- stored at seq v-1 before it saves a delta computed from version numbers. Null when the workspace is absent.
create or replace function public.kages_load_write(p_ws text, p_name text, p_comment text, p_versions text, p_version int)
returns jsonb language sql stable as $$
  with target as (
    select coalesce(p_name, (select c.kage from public.kage_comments c
                             where p_name is null and c.workspace_id = p_ws and c.id = p_comment)) as name
  ), loaded as (
    select k.name, k.head_seq from public.kages k, target t
    where k.workspace_id = p_ws and k.name = t.name and p_versions <> 'none'
  )
  select jsonb_build_object(
    'rev', w.rev,
    'meta', public.kages_side_meta(p_ws, w.meta, false, (select name from target), true, false)
      || jsonb_build_object('commentSequence', greatest(
           coalesce((w.meta->>'commentSequence')::bigint, 0),
           coalesce((select max(c.ord) from public.kage_comments c where c.workspace_id = p_ws), 0))),
    'kages', coalesce((
      select jsonb_build_array(jsonb_build_object('name', r.name, 'headSeq', r.head_seq, 'versions', coalesce((
        select jsonb_agg(case when p_versions = 'stub' then jsonb_build_object(
                 'ref', v.record->'ref', 'name', v.record->'name', 'uuid', v.record->'uuid', 'v', v.record->'v',
                 'state', v.record->'state', 'visibility', v.record->'visibility', 'validation', v.record->'validation',
                 'resolved', jsonb_build_object('system', v.record->'resolved'->'system'),
                 'doc', jsonb_build_object('id', v.record->'doc'->'id', 'root', v.record->'doc'->'root',
                   'blocks', coalesce((select jsonb_object_agg(b.key, jsonb_build_object('type', b.value->'type'))
                                       from jsonb_each(v.record->'doc'->'blocks') b), '{}'::jsonb)))
               else v.record end order by v.seq)
        from public.kage_versions v
        where v.workspace_id = p_ws and v.name = r.name
          -- By seq, never by record->>'v': a filter on the record reads (detoasts) every version of the Kage.
          -- Version v is stored at seq v-1; the app checks the version it got and otherwise takes the full load.
          and (p_versions = 'history' or v.seq = r.head_seq
               or (p_versions = 'head' and v.seq = p_version - 1))), '[]'::jsonb)))
      from loaded r), '[]'::jsonb))
  from public.workspaces w where w.id = p_ws
$$;

-- Server-only, like every workspace function (20261207000000 section 5).
revoke execute on function public.kages_load_write(text, text, text, text, int) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke execute on function public.kages_load_write(text, text, text, text, int) from anon, authenticated';
  end if;
end $$;

notify pgrst, 'reload schema';
