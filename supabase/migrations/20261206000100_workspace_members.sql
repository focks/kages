-- Workspace members and invites (additive: two new tables and their functions; nothing existing changes).
-- A workspace `ws-<id>` is owned by `user:<id>`; members are people the owner invited by email. Kept out of
-- workspaces.meta on purpose: a revocation must apply on the next request without racing a snapshot write,
-- and "which workspaces am I in" is a query across workspaces. src/server/members.ts calls these functions
-- from both backends (plain pg and PostgREST rpc), and mirrors them in memory.

create table if not exists public.workspace_members (
  workspace_id  text not null,
  user_id       text not null,
  email         text not null default '',
  role          text not null check (role in ('viewer', 'editor')),
  invited_by    text not null,
  inviter_email text not null default '',      -- labels the workspace in the member's switcher
  created_at    timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index if not exists workspace_members_user_idx on public.workspace_members (user_id);

create table if not exists public.workspace_invites (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  text not null,
  email         text not null,                 -- lowercased; must equal the signed-in Google email to accept
  role          text not null check (role in ('viewer', 'editor')),
  token_hash    text not null unique,          -- sha256 of the link token; the token itself is never stored
  invited_by    text not null,
  inviter_email text not null default '',
  created_at    timestamptz not null default now(),
  expires_at    timestamptz not null,
  accepted_at   timestamptz,
  accepted_by   text,
  cancelled_at  timestamptz                    -- kept, not deleted, so a cancelled invite still counts toward the rate limit
);
create index if not exists workspace_invites_ws_idx on public.workspace_invites (workspace_id, created_at);

-- Service-role only, the same posture as the workspace tables: RLS on, no policies.
alter table public.workspace_members enable row level security;
alter table public.workspace_invites enable row level security;

create or replace function public.kages_member_role(p_ws text, p_user text) returns text
language sql stable as $$
  select role from public.workspace_members where workspace_id = p_ws and user_id = p_user
$$;

create or replace function public.kages_memberships(p_user text) returns jsonb
language sql stable as $$
  select coalesce(jsonb_agg(jsonb_build_object('workspace', workspace_id, 'role', role, 'inviterEmail', inviter_email) order by created_at), '[]'::jsonb)
  from public.workspace_members where user_id = p_user
$$;

create or replace function public.kages_members(p_ws text, p_now timestamptz) returns jsonb
language sql stable as $$
  select jsonb_build_object(
    'members', coalesce((
      select jsonb_agg(jsonb_build_object('userId', user_id, 'email', email, 'role', role, 'invitedBy', invited_by,
        'createdAt', to_char(created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) order by created_at)
      from public.workspace_members where workspace_id = p_ws), '[]'::jsonb),
    'invites', coalesce((
      select jsonb_agg(jsonb_build_object('id', id, 'email', email, 'role', role, 'invitedBy', invited_by,
        'createdAt', to_char(created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
        'expiresAt', to_char(expires_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) order by created_at)
      from public.workspace_invites where workspace_id = p_ws and accepted_at is null and cancelled_at is null and expires_at > p_now), '[]'::jsonb))
$$;

-- Rate limited per workspace per rolling hour. The advisory lock serialises concurrent creates for one
-- workspace, so two requests cannot both pass the count.
create or replace function public.kages_invite_create(
  p_ws text, p_email text, p_role text, p_hash text, p_by text, p_by_email text, p_now timestamptz, p_expires timestamptz, p_limit int
) returns jsonb language plpgsql as $$
declare v_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext('kages_invite:' || p_ws));
  if (select count(*) from public.workspace_invites
      where workspace_id = p_ws and created_at > p_now - interval '1 hour') >= p_limit then
    return jsonb_build_object('error', 'rate_limited');
  end if;
  insert into public.workspace_invites (workspace_id, email, role, token_hash, invited_by, inviter_email, created_at, expires_at)
  values (p_ws, p_email, p_role, p_hash, p_by, p_by_email, p_now, p_expires) returning id into v_id;
  return jsonb_build_object('id', v_id);
end $$;

-- Single use: the row is locked, checked and marked accepted in one transaction. A wrong email leaves it
-- untouched, so the invited person can still use the link.
create or replace function public.kages_invite_accept(p_hash text, p_user text, p_email text, p_now timestamptz)
returns jsonb language plpgsql as $$
declare v public.workspace_invites%rowtype;
begin
  select * into v from public.workspace_invites where token_hash = p_hash for update;
  if not found or v.cancelled_at is not null then return jsonb_build_object('ok', false, 'code', 'invalid'); end if;
  if v.accepted_at is not null then return jsonb_build_object('ok', false, 'code', 'used'); end if;
  if v.expires_at <= p_now then return jsonb_build_object('ok', false, 'code', 'expired'); end if;
  if v.email <> lower(p_email) then return jsonb_build_object('ok', false, 'code', 'wrong_email'); end if;
  if v.workspace_id = 'ws-' || p_user then return jsonb_build_object('ok', false, 'code', 'own_workspace'); end if;
  update public.workspace_invites set accepted_at = p_now, accepted_by = p_user where id = v.id;
  insert into public.workspace_members (workspace_id, user_id, email, role, invited_by, inviter_email, created_at)
  values (v.workspace_id, p_user, lower(p_email), v.role, v.invited_by, v.inviter_email, p_now)
  on conflict (workspace_id, user_id) do update set role = excluded.role, email = excluded.email;
  return jsonb_build_object('ok', true, 'workspace', v.workspace_id, 'role', v.role);
end $$;

create or replace function public.kages_member_remove(p_ws text, p_user text) returns boolean
language sql as $$
  with d as (delete from public.workspace_members where workspace_id = p_ws and user_id = p_user returning 1)
  select exists (select 1 from d)
$$;

-- Compared as text so a malformed id is "no such invite", not a cast error. A soft cancel: the row stays so
-- that create/cancel cycles cannot get around the hourly rate limit.
create or replace function public.kages_invite_cancel(p_ws text, p_id text) returns boolean
language sql as $$
  with d as (update public.workspace_invites set cancelled_at = now()
             where workspace_id = p_ws and id::text = p_id and accepted_at is null and cancelled_at is null returning 1)
  select exists (select 1 from d)
$$;

-- Server-only, like the tables: PostgREST exposes public functions to anon/authenticated by default. They
-- return nothing to those roles today (RLS, no policies), but must not start to if that ever changes.
revoke execute on function public.kages_member_role(text, text), public.kages_memberships(text),
  public.kages_members(text, timestamptz),
  public.kages_invite_create(text, text, text, text, text, text, timestamptz, timestamptz, int),
  public.kages_invite_accept(text, text, text, timestamptz), public.kages_member_remove(text, text),
  public.kages_invite_cancel(text, text)
  from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke execute on function public.kages_member_role(text, text), public.kages_memberships(text), public.kages_members(text, timestamptz), public.kages_invite_create(text, text, text, text, text, text, timestamptz, timestamptz, int), public.kages_invite_accept(text, text, text, timestamptz), public.kages_member_remove(text, text), public.kages_invite_cancel(text, text) from anon, authenticated';
  end if;
end $$;
