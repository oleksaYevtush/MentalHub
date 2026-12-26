begin;

create table public.activity_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('stress','journal','garden','breathing')),
  recorded_at timestamptz not null default now()
);
create index activity_history on public.activity_events (user_id, recorded_at desc, id desc);
alter table public.activity_events enable row level security;
revoke all on public.activity_events from public, anon, authenticated;
grant select, delete, insert (user_id, kind) on public.activity_events to authenticated;
create policy own_activity on public.activity_events for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create schema if not exists mentalhub_private;
revoke all on schema mentalhub_private from public, anon, authenticated;
create table mentalhub_private.report_owners (
  user_id uuid primary key references auth.users(id) on delete cascade
);
revoke all on mentalhub_private.report_owners from public, anon, authenticated;

create function public.site_activity_summary() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select from mentalhub_private.report_owners where user_id = auth.uid()) then
    return null;
  end if;
  return (
    select coalesce(jsonb_agg(t order by t.month desc, t.kind), '[]'::jsonb)
    from (
      select to_char(recorded_at at time zone 'UTC', 'YYYY-MM') as month, kind, count(*) as total
      from public.activity_events
      where recorded_at >= date_trunc('month', now(), 'UTC') - interval '11 months'
      group by 1, 2
      having count(distinct user_id) >= 5
    ) t
  );
end;
$$;
revoke execute on function public.site_activity_summary() from public, anon, authenticated;
grant execute on function public.site_activity_summary() to authenticated;

commit;
