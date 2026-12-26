-- Run on an isolated database after the activity migration.
begin;
do $$
declare
  owner_id uuid := gen_random_uuid();
  viewer uuid := gen_random_uuid();
  n int;
  result jsonb;
begin
  if exists (select from public.activity_events) then raise exception 'Use an empty test database'; end if;
  insert into auth.users(id) values (owner_id), (viewer);
  insert into mentalhub_private.report_owners values (owner_id);
  insert into public.activity_events(user_id, kind) values (owner_id, 'journal'), (owner_id, 'garden');
  for n in 1..3 loop
    with u as (insert into auth.users(id) values (gen_random_uuid()) returning id)
    insert into public.activity_events(user_id, kind) select id, 'journal' from u;
  end loop;
  if has_table_privilege('anon','public.activity_events','select')
     or has_column_privilege('authenticated','public.activity_events','recorded_at','insert')
     or has_function_privilege('anon','public.site_activity_summary()','execute')
     or has_table_privilege('authenticated','mentalhub_private.report_owners','insert')
  then raise exception 'Unexpected privileges'; end if;
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',owner_id::text,true);
  if public.site_activity_summary() is distinct from '[]'::jsonb then raise exception 'Small group exposed'; end if;
  perform set_config('request.jwt.claim.sub',viewer::text,true);
  if public.site_activity_summary() is not null then raise exception 'Report exposed'; end if;
  if exists(select from public.activity_events) then raise exception 'Cross-account read'; end if;
  delete from public.activity_events where user_id=owner_id;
  if found then raise exception 'Cross-account deletion'; end if;
  begin
    insert into public.activity_events(user_id, kind) values (owner_id, 'stress');
    raise exception 'Cross-account insert';
  exception when insufficient_privilege then null; end;
  insert into public.activity_events(user_id,kind) values (viewer,'journal'),(viewer,'breathing');
  if (select count(*) from public.activity_events) <> 2 then raise exception 'Wrong history'; end if;
  perform set_config('request.jwt.claim.sub',owner_id::text,true);
  result := public.site_activity_summary();
  if result is distinct from jsonb_build_array(jsonb_build_object(
    'month',to_char(now() at time zone 'UTC','YYYY-MM'),'kind','journal','total',5
  )) then raise exception 'Invalid summary'; end if;
  if (select count(*) from public.activity_events) <> 2 then raise exception 'Owner sees raw events'; end if;
  reset role;
end $$;
rollback;
