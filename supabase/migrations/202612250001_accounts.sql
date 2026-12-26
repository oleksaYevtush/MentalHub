begin;

create table public.personal_records (
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('stress','mood')),
  source_id text not null check (length(source_id) between 1 and 200),
  recorded_at timestamptz not null check (isfinite(recorded_at)),
  value smallint not null,
  note text check (length(note) <= 4000),
  tags text[] not null default '{}' check (cardinality(tags) <= 8 and octet_length(tags::text) <= 512),
  primary key (user_id, kind, source_id),
  check ((kind = 'stress' and value between 0 and 40 and note is null and cardinality(tags) = 0)
      or (kind = 'mood' and value between 1 and 5))
);
create index personal_records_history on public.personal_records (user_id, recorded_at desc, kind, source_id);
alter table public.personal_records enable row level security;
revoke all on public.personal_records from public, anon, authenticated;
grant select, insert, delete on public.personal_records to authenticated;
create policy own_records on public.personal_records for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mentalhub-avatars', 'mentalhub-avatars', false, 524288, array['image/jpeg']);
create policy own_avatar on storage.objects for all to authenticated
  using (bucket_id = 'mentalhub-avatars' and name = (select auth.uid())::text || '/avatar.jpg')
  with check (bucket_id = 'mentalhub-avatars' and name = (select auth.uid())::text || '/avatar.jpg');

commit;
