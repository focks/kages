-- Design systems keep their brand book (README, sections, the full tokens.json with usage notes) apart from
-- the design record. Every workspace load reads every kage_designs record (the write and Kage loads need them
-- to pin a design), so a 64 KB README there would be read on every request. The book is read only by design
-- reads (get_design, get_design_card, export_design, get_context), through kages_design_books.
--
-- Order: run after 20261208000000_kage_scoped_writes. The app runs before this migration too: until then a
-- book rides inside its record as record->'book' (kages_save2), and this migration moves those out.
--
-- 1. kage_design_books — one row per design that has been written by a design-system-aware app. Deleting the
--    design deletes its book (foreign key), so saves never send book deletions.
-- 2. kages_design_books(ws, ids) — the books of the named designs.
-- 3. kages_save3 — kages_save2 plus the books of the designs the op wrote, in the same transaction.
-- 4. Move inline books out of kage_designs, bumping rev so a write that loaded the inline shape reloads.

create table if not exists public.kage_design_books (
  workspace_id  text not null,
  id            text not null,
  book          jsonb not null,
  primary key (workspace_id, id),
  foreign key (workspace_id, id) references public.kage_designs(workspace_id, id) on delete cascade
);
alter table public.kage_design_books enable row level security;

create or replace function public.kages_design_books(p_ws text, p_ids jsonb) returns jsonb language sql stable as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'book', b.book) order by b.id), '[]'::jsonb)
  from public.kage_design_books b
  where b.workspace_id = p_ws
    and b.id in (select jsonb_array_elements_text(coalesce(p_ids, '[]'::jsonb)))
$$;

-- p_side is kages_save2's, plus books: [{id, book}]. The books are written only if the save committed, and
-- after it, so a book's design row exists (kages_save2 inserts it) and a lost CAS writes nothing.
create or replace function public.kages_save3(
  p_ws text, p_expected_rev bigint, p_meta jsonb, p_upserts jsonb, p_deletions jsonb, p_replace boolean, p_side jsonb
) returns boolean language plpgsql as $$
begin
  if not public.kages_save2(p_ws, p_expected_rev, p_meta, p_upserts, p_deletions, p_replace, p_side) then
    return false;
  end if;
  insert into public.kage_design_books (workspace_id, id, book)
    select p_ws, x->>'id', x->'book'
    from jsonb_array_elements(coalesce(p_side->'books', '[]'::jsonb)) x
    where exists (select 1 from public.kage_designs d where d.workspace_id = p_ws and d.id = x->>'id')
    on conflict (workspace_id, id) do update set book = excluded.book;
  -- A record the app sent with an inline book (it fell back mid-deploy) keeps only its render data.
  update public.kage_designs set record = record - 'book'
    where workspace_id = p_ws and record ? 'book'
      and id in (select x->>'id' from jsonb_array_elements(coalesce(p_side->'books', '[]'::jsonb)) x);
  return true;
end $$;

do $$
declare w record;
begin
  for w in select distinct workspace_id from public.kage_designs where record ? 'book' loop
    insert into public.kage_design_books (workspace_id, id, book)
      select workspace_id, id, record->'book' from public.kage_designs
      where workspace_id = w.workspace_id and record ? 'book'
      on conflict (workspace_id, id) do update set book = excluded.book;
    update public.kage_designs set record = record - 'book' where workspace_id = w.workspace_id and record ? 'book';
    update public.workspaces set rev = rev + 1 where id = w.workspace_id;
  end loop;
end $$;

-- Server-only, like every workspace function (20261207000000 section 5).
revoke execute on function public.kages_design_books(text, jsonb) from public;
revoke execute on function public.kages_save3(text, bigint, jsonb, jsonb, jsonb, boolean, jsonb) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke execute on function public.kages_design_books(text, jsonb) from anon, authenticated';
    execute 'revoke execute on function public.kages_save3(text, bigint, jsonb, jsonb, jsonb, boolean, jsonb) from anon, authenticated';
  end if;
end $$;

notify pgrst, 'reload schema';
