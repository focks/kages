-- Comments, designs, audit and events move out of workspaces.meta into their own tables, and every Kage
-- row carries the card the Kages list shows. Why: jsonb is detoasted whole, so while the logs (up to ~3 MB)
-- sat inside meta, every read paid for them and every write rewrote them, however little it touched.
--
-- Save semantics do not change. kages_save2 still commits iff workspaces.rev matches, and it writes the
-- side tables in the same transaction after that check, so the CAS covers them exactly as it covered meta.
-- Comments and designs travel as per-row upserts and deletions against the loaded baseline; audit and
-- events are append-only and numbered here, under the workspace row lock the CAS update takes.
--
-- Rollout is code first: the app tries these functions and falls back to the older ones while a database
-- lacks them. The backfill bumps each migrated workspace's rev, so a write that loaded the old shape just
-- before this commit loses its CAS and retries against the new one. The old kages_save is retired (it
-- raises) so a stale writer, such as an old preview deployment, fails loudly instead of writing comments
-- into meta where nothing reads them any more. Rollback SQL is in the PR description.

-- 1. Tables ------------------------------------------------------------------------------------------

-- The moved keys, as they were at migration. Never read by the app; kept for rollback until the cleanup.
alter table public.workspaces add column if not exists meta_moved jsonb;

-- The list card, written by every save from the head: the head record without its document, plus the
-- few document-derived fields the card shows (src/store/card.ts). title/state/visibility/updated_at are
-- plain columns for SQL readers; card is what the app reads. Null until the row's next save or until a
-- list read fills it (kages_put_cards), and readers fall back to the head record meanwhile.
alter table public.kages
  add column if not exists title text,
  add column if not exists state text,
  add column if not exists visibility text,
  add column if not exists updated_at timestamptz,
  add column if not exists card jsonb;

create table if not exists public.kage_comments (
  workspace_id  text not null references public.workspaces(id) on delete cascade,
  id            text not null,
  kage          text not null,
  ord           bigint not null,   -- the id's number: comments list in the order they were made
  record        jsonb not null,    -- the whole Comment, votes and resolution included
  primary key (workspace_id, id)
);
create index if not exists kage_comments_kage_idx on public.kage_comments (workspace_id, kage, ord);

create table if not exists public.kage_designs (
  workspace_id  text not null references public.workspaces(id) on delete cascade,
  id            text not null,
  record        jsonb not null,
  primary key (workspace_id, id)
);

-- Append-only logs. seq counts the whole history (the subscribe cursor is a seq), so trimming the oldest
-- rows never renumbers the rest. The store keeps at most 10,000 of each; so does kages_save2.
create table if not exists public.kage_audit (
  workspace_id  text not null references public.workspaces(id) on delete cascade,
  seq           bigint not null,
  record        jsonb not null,
  primary key (workspace_id, seq)
);
create table if not exists public.kage_events (
  workspace_id  text not null references public.workspaces(id) on delete cascade,
  seq           bigint not null,
  record        jsonb not null,
  primary key (workspace_id, seq)
);

-- Service-role only, like the other workspace tables: RLS on, no policies.
alter table public.kage_comments enable row level security;
alter table public.kage_designs enable row level security;
alter table public.kage_audit enable row level security;
alter table public.kage_events enable row level security;

-- 2. Reads -------------------------------------------------------------------------------------------

-- The next event seq: one past the newest row, else the legacy meta offset (a workspace whose events were
-- all moved has rows, so this only matters for one that never had any), else 0.
create or replace function public.kages_next_event(p_ws text, p_meta jsonb) returns bigint
language sql stable as $$
  select coalesce((select max(seq) + 1 from public.kage_events where workspace_id = p_ws),
                  (p_meta->>'eventOffset')::bigint, 0)
$$;

-- The store snapshot's meta part: workspaces.meta with the moved keys taken from their tables. Any copy
-- still inside meta is ignored, so a stale writer's leftovers can never be read back. Comments are all,
-- one Kage's, or none; logs are the newest 10,000 or none. Without logs, eventOffset is the next seq, so
-- a write store numbers what it emits from where the log stands.
create or replace function public.kages_side_meta(
  p_ws text, p_meta jsonb, p_all_comments boolean, p_comments_of text, p_designs boolean, p_logs boolean
) returns jsonb language sql stable as $$
  select (p_meta - 'comments' - 'audit' - 'events' - 'designs' - 'eventOffset' - 'auditOffset') || jsonb_build_object(
    'comments', coalesce((select jsonb_agg(c.record order by c.ord, c.id) from public.kage_comments c
                          where c.workspace_id = p_ws and (p_all_comments or c.kage = p_comments_of)), '[]'::jsonb),
    'designs', case when p_designs then coalesce((select jsonb_agg(d.record order by d.id) from public.kage_designs d
                                                  where d.workspace_id = p_ws), '[]'::jsonb) else '[]'::jsonb end,
    'audit', case when p_logs then coalesce((select jsonb_agg(x.record order by x.seq) from (
               select a.seq, a.record from public.kage_audit a where a.workspace_id = p_ws order by a.seq desc limit 10000) x), '[]'::jsonb)
             else '[]'::jsonb end,
    'events', case when p_logs then coalesce((select jsonb_agg(x.record order by x.seq) from (
                select e.seq, e.record from public.kage_events e where e.workspace_id = p_ws order by e.seq desc limit 10000) x), '[]'::jsonb)
              else '[]'::jsonb end,
    'eventOffset', case when p_logs then coalesce((select min(x.seq) from (
                     select e.seq from public.kage_events e where e.workspace_id = p_ws order by e.seq desc limit 10000) x),
                     public.kages_next_event(p_ws, p_meta))
                   else public.kages_next_event(p_ws, p_meta) end)
$$;

-- The whole workspace (kages_load's shape). p_logs false is the write load: every version, comment and
-- design, but no audit or events, which a write only appends to.
create or replace function public.kages_load2(p_ws text, p_logs boolean) returns jsonb
language sql stable as $$
  select jsonb_build_object(
    'rev', w.rev,
    'meta', public.kages_side_meta(p_ws, w.meta, true, null, true, p_logs),
    'kages', coalesce((
      select jsonb_agg(jsonb_build_object('name', g.name, 'versions', g.versions) order by g.name)
      from (
        select v.name, jsonb_agg(v.record order by v.seq) as versions
        from public.kage_versions v
        where v.workspace_id = p_ws
        group by v.name
      ) g), '[]'::jsonb))
  from public.workspaces w where w.id = p_ws
$$;

-- Each Kage's head (kages_load_heads' shape), with designs but no comments or logs: none of the heads
-- reads looks at them.
create or replace function public.kages_load_heads2(p_ws text) returns jsonb
language sql stable as $$
  select jsonb_build_object(
    'rev', w.rev,
    'meta', public.kages_side_meta(p_ws, w.meta, false, null, true, false),
    'kages', coalesce((
      select jsonb_agg(jsonb_build_object('name', h.name, 'versions', jsonb_build_array(h.record)) order by h.name)
      from (
        select k.name, (select v.record from public.kage_versions v
                        where v.workspace_id = k.workspace_id and v.name = k.name and v.seq = k.head_seq) as record
        from public.kages k where k.workspace_id = p_ws
      ) h
      where h.record is not null), '[]'::jsonb))
  from public.workspaces w where w.id = p_ws
$$;

-- One Kage (kages_load_kage's shape and rules): its comments only, designs, no logs, no keys or limits.
create or replace function public.kages_load_kage2(p_ws text, p_name text, p_uuid text, p_history boolean, p_version int)
returns jsonb language sql stable as $$
  with target as (
    select k.name, k.head_seq from public.kages k
    where k.workspace_id = p_ws and k.name = coalesce(p_name, (
      select v.name from public.kage_versions v
      where p_name is null and v.workspace_id = p_ws and v.uuid = p_uuid limit 1))
  )
  select jsonb_build_object(
    'rev', w.rev,
    'meta', (public.kages_side_meta(p_ws, w.meta, false, (select name from target), true, false) - 'keys' - 'limits')
      || jsonb_build_object('keys', '[]'::jsonb),
    'kages', coalesce((
      select jsonb_build_array(jsonb_build_object('name', t.name, 'versions', coalesce((
        select jsonb_agg(v.record order by v.seq) from public.kage_versions v
        where v.workspace_id = p_ws and v.name = t.name
          and (p_history or v.seq = t.head_seq or (v.record->>'v')::int = p_version)), '[]'::jsonb)))
      from target t), '[]'::jsonb))
  from public.workspaces w where w.id = p_ws
$$;

-- The Kages list: each Kage's card, never a version record, except for a row with no card yet, which
-- falls back to its head record (the app then computes the card and stores it with kages_put_cards).
create or replace function public.kages_load_cards(p_ws text) returns jsonb
language sql stable as $$
  select jsonb_build_object(
    'rev', w.rev,
    'meta', (public.kages_side_meta(p_ws, w.meta, false, null, false, false) - 'keys' - 'limits')
      || jsonb_build_object('keys', '[]'::jsonb),
    'kages', coalesce((
      select jsonb_agg(jsonb_build_object('name', h.name, 'versions', jsonb_build_array(h.record)) order by h.name)
      from (
        select k.name, coalesce(k.card, (select v.record from public.kage_versions v
                        where v.workspace_id = k.workspace_id and v.name = k.name and v.seq = k.head_seq)) as record
        from public.kages k where k.workspace_id = p_ws
      ) h
      where h.record is not null), '[]'::jsonb))
  from public.workspaces w where w.id = p_ws
$$;

-- Fill cards a list read computed. Only rows still without one: a save that raced ahead wrote a card from
-- a newer head, and this must not replace it with an older one. Derived data, so no CAS.
create or replace function public.kages_put_cards(p_ws text, p_cards jsonb) returns void
language sql as $$
  update public.kages k set card = x.card, title = x.card->'card'->>'title',
    state = x.card->>'state', visibility = x.card->>'visibility'
  from (select c->>'name' as name, c->'card' as card from jsonb_array_elements(p_cards) c) x
  where k.workspace_id = p_ws and k.name = x.name and k.card is null
$$;

-- 3. Save --------------------------------------------------------------------------------------------

-- kages_save plus the side tables. p_upserts entries also carry `card` (the new head's card). p_side:
-- {comments: [{id, kage, ord, record}], commentDeletions: [id], designs: [{id, record}],
--  designDeletions: [id], audit: [record], events: [record], eventOffset}.
-- With p_replace the side lists are complete: rows not in them are deleted, and the logs are rewritten
-- from eventOffset (audit from 0). Otherwise comments/designs are deltas and the logs are appended.
create or replace function public.kages_save2(
  p_ws text, p_expected_rev bigint, p_meta jsonb, p_upserts jsonb, p_deletions jsonb, p_replace boolean, p_side jsonb
) returns boolean language plpgsql as $$
declare u jsonb; v_next bigint;
begin
  if p_expected_rev is null then
    insert into public.workspaces (id, rev, meta) values (p_ws, 1, p_meta) on conflict (id) do nothing;
    if not found then return false; end if;
  else
    update public.workspaces set rev = p_expected_rev + 1, meta = p_meta, updated_at = now()
      where id = p_ws and rev = p_expected_rev;
    if not found then return false; end if;
  end if;
  -- From here on this transaction holds the workspace row: nothing below can race another save.

  if p_replace then
    delete from public.kages where workspace_id = p_ws
      and name not in (select x->>'name' from jsonb_array_elements(p_upserts) x);
  elsif jsonb_array_length(p_deletions) > 0 then
    delete from public.kages where workspace_id = p_ws
      and name in (select jsonb_array_elements_text(p_deletions));
  end if;
  for u in select * from jsonb_array_elements(p_upserts) loop
    insert into public.kages (workspace_id, name, head_seq, card, title, state, visibility, updated_at)
      values (p_ws, u->>'name', (u->>'base')::bigint + jsonb_array_length(u->'versions') - 1,
              nullif(u->'card', 'null'::jsonb), u->'card'->'card'->>'title', u->'card'->>'state', u->'card'->>'visibility', now())
      on conflict (workspace_id, name) do update set head_seq = excluded.head_seq, card = excluded.card,
        title = excluded.title, state = excluded.state, visibility = excluded.visibility, updated_at = excluded.updated_at;
    delete from public.kage_versions
      where workspace_id = p_ws and name = u->>'name' and seq >= (u->>'base')::bigint;
    insert into public.kage_versions (workspace_id, name, seq, uuid, state, visibility, record)
      select p_ws, u->>'name', (u->>'base')::bigint + t.ord - 1,
             t.r->>'uuid', t.r->>'state', t.r->>'visibility', t.r
      from jsonb_array_elements(u->'versions') with ordinality t(r, ord);
  end loop;

  if p_replace then
    delete from public.kage_comments where workspace_id = p_ws
      and id not in (select x->>'id' from jsonb_array_elements(coalesce(p_side->'comments', '[]'::jsonb)) x);
    delete from public.kage_designs where workspace_id = p_ws
      and id not in (select x->>'id' from jsonb_array_elements(coalesce(p_side->'designs', '[]'::jsonb)) x);
    delete from public.kage_audit where workspace_id = p_ws;
    delete from public.kage_events where workspace_id = p_ws;
  else
    delete from public.kage_comments where workspace_id = p_ws
      and id in (select jsonb_array_elements_text(coalesce(p_side->'commentDeletions', '[]'::jsonb)));
    delete from public.kage_designs where workspace_id = p_ws
      and id in (select jsonb_array_elements_text(coalesce(p_side->'designDeletions', '[]'::jsonb)));
  end if;
  insert into public.kage_comments (workspace_id, id, kage, ord, record)
    select p_ws, x->>'id', x->>'kage', (x->>'ord')::bigint, x->'record'
    from jsonb_array_elements(coalesce(p_side->'comments', '[]'::jsonb)) x
    on conflict (workspace_id, id) do update set kage = excluded.kage, ord = excluded.ord, record = excluded.record;
  insert into public.kage_designs (workspace_id, id, record)
    select p_ws, x->>'id', x->'record'
    from jsonb_array_elements(coalesce(p_side->'designs', '[]'::jsonb)) x
    on conflict (workspace_id, id) do update set record = excluded.record;

  if jsonb_array_length(coalesce(p_side->'audit', '[]'::jsonb)) > 0 then
    v_next := coalesce((select max(seq) + 1 from public.kage_audit where workspace_id = p_ws), 0);
    insert into public.kage_audit (workspace_id, seq, record)
      select p_ws, v_next + t.ord - 1, t.r from jsonb_array_elements(p_side->'audit') with ordinality t(r, ord);
    delete from public.kage_audit where workspace_id = p_ws
      and seq < v_next + jsonb_array_length(p_side->'audit') - 10000;
  end if;
  if jsonb_array_length(coalesce(p_side->'events', '[]'::jsonb)) > 0 then
    v_next := coalesce((select max(seq) + 1 from public.kage_events where workspace_id = p_ws),
                       (p_side->>'eventOffset')::bigint, 0);
    insert into public.kage_events (workspace_id, seq, record)
      select p_ws, v_next + t.ord - 1, t.r from jsonb_array_elements(p_side->'events') with ordinality t(r, ord);
    delete from public.kage_events where workspace_id = p_ws
      and seq < v_next + jsonb_array_length(p_side->'events') - 10000;
  end if;
  return true;
end $$;

-- The old save wrote comments and logs into meta, where nothing reads them now. Fail instead.
create or replace function public.kages_save(
  p_ws text, p_expected_rev bigint, p_meta jsonb, p_upserts jsonb, p_deletions jsonb, p_replace boolean
) returns boolean language plpgsql as $$
begin
  raise exception 'kages_save is retired by 20261207000000_side_tables_and_cards; this app version must be redeployed';
end $$;

-- 4. Backfill ----------------------------------------------------------------------------------------

-- Move a workspace's comments, designs, audit and events from meta into the tables, keep the moved keys in
-- meta_moved, and bump rev. Only workspaces whose meta still holds one of the keys are touched, so a re-run
-- does nothing and can never overwrite rows written since with the old copy. Kage rows get the columns SQL
-- can derive from the head; the card itself needs the app (src/store/card.ts), which fills it on the next
-- save or list read. Returns how many workspaces moved.
create or replace function public.kages_backfill_side_tables() returns int
language plpgsql as $$
declare w record; n int := 0;
begin
  for w in select id, meta from public.workspaces
           where meta ?| array['comments', 'audit', 'events', 'designs'] for update loop
    insert into public.kage_comments (workspace_id, id, kage, ord, record)
      select w.id, c->>'id', c->>'kage',
             case when c->>'id' ~ '^c[0-9]{1,18}$' then substring(c->>'id' from 2)::bigint else t.ord end, c
      from jsonb_array_elements(coalesce(w.meta->'comments', '[]'::jsonb)) with ordinality t(c, ord)
      where c->>'id' is not null and c->>'kage' is not null
      on conflict (workspace_id, id) do nothing;
    insert into public.kage_designs (workspace_id, id, record)
      select w.id, d->>'id', d from jsonb_array_elements(coalesce(w.meta->'designs', '[]'::jsonb)) d
      where d->>'id' is not null
      on conflict (workspace_id, id) do nothing;
    insert into public.kage_audit (workspace_id, seq, record)
      select w.id, t.ord - 1, t.r from jsonb_array_elements(coalesce(w.meta->'audit', '[]'::jsonb)) with ordinality t(r, ord)
      on conflict (workspace_id, seq) do nothing;
    insert into public.kage_events (workspace_id, seq, record)
      select w.id, coalesce((w.meta->>'eventOffset')::bigint, 0) + t.ord - 1, t.r
      from jsonb_array_elements(coalesce(w.meta->'events', '[]'::jsonb)) with ordinality t(r, ord)
      on conflict (workspace_id, seq) do nothing;
    update public.workspaces set
      meta_moved = coalesce(meta_moved, '{}'::jsonb) || jsonb_strip_nulls(jsonb_build_object(
        'comments', meta->'comments', 'designs', meta->'designs', 'audit', meta->'audit',
        'events', meta->'events', 'eventOffset', meta->'eventOffset')),
      meta = meta - 'comments' - 'designs' - 'audit' - 'events' - 'eventOffset' - 'auditOffset',
      rev = rev + 1
    where id = w.id;
    n := n + 1;
  end loop;
  update public.kages k set title = v.record->'doc'->>'title', state = v.state, visibility = v.visibility,
    updated_at = coalesce(k.updated_at, (v.record->>'createdAt')::timestamptz)
  from public.kage_versions v
  where v.workspace_id = k.workspace_id and v.name = k.name and v.seq = k.head_seq and k.card is null;
  return n;
end $$;

select public.kages_backfill_side_tables();

-- 5. Posture -----------------------------------------------------------------------------------------

-- Server-only, as in 20261206000100_workspace_members.sql: PostgREST exposes public functions to
-- anon/authenticated by default.
revoke execute on function public.kages_next_event(text, jsonb),
  public.kages_side_meta(text, jsonb, boolean, text, boolean, boolean), public.kages_load2(text, boolean),
  public.kages_load_heads2(text), public.kages_load_kage2(text, text, text, boolean, int),
  public.kages_load_cards(text), public.kages_put_cards(text, jsonb),
  public.kages_save2(text, bigint, jsonb, jsonb, jsonb, boolean, jsonb), public.kages_backfill_side_tables()
  from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke execute on function public.kages_next_event(text, jsonb), public.kages_side_meta(text, jsonb, boolean, text, boolean, boolean), public.kages_load2(text, boolean), public.kages_load_heads2(text), public.kages_load_kage2(text, text, text, boolean, int), public.kages_load_cards(text), public.kages_put_cards(text, jsonb), public.kages_save2(text, bigint, jsonb, jsonb, jsonb, boolean, jsonb), public.kages_backfill_side_tables() from anon, authenticated';
  end if;
end $$;

notify pgrst, 'reload schema';
