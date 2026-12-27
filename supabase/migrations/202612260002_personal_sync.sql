begin;

create table public.personal_sync (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision uuid not null,
  payload jsonb not null check (
    jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 8388608
  )
);
alter table public.personal_sync enable row level security;
revoke all on public.personal_sync from public, anon, authenticated;
grant select, insert, update (revision, payload) on public.personal_sync to authenticated;
create policy own_sync on public.personal_sync for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

commit;
