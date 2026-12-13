-- Tests for 0006_noor.sql (run after hadith.test.sql, which approves Bukhari 1). Any failed check raises an error.
\set ON_ERROR_STOP on
insert into auth.users (id) values ('00000000-0000-0000-0000-0000000000d1');
insert into public.hadith_records (id, collection, hadith_number, urn_en) values ('10000000-0000-0000-0000-000000000009', 'bukhari', '9', 90010);

create function pg_temp.check(ok boolean, name text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FAIL: %', name; end if;
  raise notice 'PASS: %', name;
end $$;

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d1', false);

select pg_temp.check((r->>'accepted')::int = 3 and (r->>'rejected')::int = 4, 'Noor: quiz and approved hadith are accepted, bad ones rejected')
from (select public.record_activity(jsonb_build_array(
  jsonb_build_object('kind','quiz','ref','daily-' || current_date,'day',current_date),
  jsonb_build_object('kind','quiz','ref','daily-' || current_date,'day',current_date),
  jsonb_build_object('kind','hadith','ref','10000000-0000-0000-0000-000000000001','day',current_date),
  jsonb_build_object('kind','hadith','ref','10000000-0000-0000-0000-000000000009','day',current_date),
  jsonb_build_object('kind','hadith','ref','not-a-uuid','day',current_date),
  jsonb_build_object('kind','quiz','ref','Daily; drop','day',current_date),
  jsonb_build_object('kind','opened_app','ref','home','day',current_date)
), current_date) r) x;

select pg_temp.check((select count(*) from public.activity_events where user_id = auth.uid()) = 2, 'Noor: duplicates and pending hadith never count');
select pg_temp.check((select count(*) from public.activity_events where user_id = auth.uid() and kind = 'hadith') = 1, 'Noor: only the approved hadith was recorded');
select pg_temp.check((select current_streak from public.streak_summaries where user_id = auth.uid()) = 1, 'Noor: a quiz day starts a streak');
reset role;
select set_config('request.jwt.claim.sub', '', false);
