-- Tests for 0003_garden.sql. Run with tests/sql/run.sh. Any failed check raises an error.
\set ON_ERROR_STOP on
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b');

create function pg_temp.check(ok boolean, name text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FAIL: %', name; end if;
  raise notice 'PASS: %', name;
end $$;

-- Act as user A.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);

-- Direct writes are refused.
do $$ begin
  insert into public.activity_events (user_id, event_key, kind, ref, local_day) values (auth.uid(), 'x', 'quran', '1:1', current_date);
  raise exception 'FAIL: direct insert allowed';
exception when insufficient_privilege then raise notice 'PASS: direct event insert is refused';
end $$;
do $$ begin
  insert into public.user_achievements (user_id, achievement_id, unlocked_day) values (auth.uid(), 'days-30', current_date);
  raise exception 'FAIL: direct achievement insert allowed';
exception when insufficient_privilege then raise notice 'PASS: direct achievement insert is refused';
end $$;

-- First activity: valid, duplicate, and invalid events in one batch.
select pg_temp.check(r->'unlocked' = '["first-step"]'::jsonb and (r->>'accepted')::int = 3 and (r->>'rejected')::int = 5, 'batch validates events and unlocks first step')
from (select public.record_activity(jsonb_build_array(
  jsonb_build_object('kind','quran','ref','1:1','day',current_date),
  jsonb_build_object('kind','quran','ref','1:1','day',current_date),       -- duplicate (accepted, stored once)
  jsonb_build_object('kind','listen','ref','1:2','day',current_date),
  jsonb_build_object('kind','quran','ref','1:8','day',current_date),       -- Al-Fatihah has 7 verses
  jsonb_build_object('kind','quran','ref','115:1','day',current_date),     -- no surah 115
  jsonb_build_object('kind','points','ref','1:1','day',current_date),      -- unknown kind
  jsonb_build_object('kind','quran','ref','1:3','day',current_date + 1),   -- future day
  jsonb_build_object('kind','quran','ref','1:4','day',current_date - 30)   -- too old
), current_date) r) x;

select pg_temp.check((select count(*) from public.activity_events) = 2, 'duplicates stored once');
select pg_temp.check((select events from public.daily_activity where day = current_date) = 2, 'daily activity counts events');

-- Repeating the same batch changes nothing.
select pg_temp.check((public.record_activity(('[{"kind":"quran","ref":"1:1","day":"' || current_date || '"}]')::jsonb, current_date))->'unlocked' = '[]'::jsonb, 'repeat is idempotent');
select pg_temp.check((select count(*) from public.activity_events) = 2, 'still two events');

-- Streak over earlier days (offline sync within 14 days) and a whole surah.
select public.record_activity((
  select jsonb_agg(jsonb_build_object('kind','quran','ref','1:' || v,'day', current_date - d))
  from generate_series(1,6) d, generate_series(1,7) v
), current_date);
select pg_temp.check((select current_streak = 7 and longest_streak = 7 and total_days = 7 from public.streak_summaries), 'seven-day streak computed on the server');
select pg_temp.check(exists (select 1 from public.user_achievements where achievement_id = 'streak-7'), 'streak-7 earned');
select pg_temp.check(exists (select 1 from public.user_achievements where achievement_id = 'surah-complete'), 'surah-complete earned for all 7 verses of Al-Fatihah');
select pg_temp.check(not exists (select 1 from public.user_achievements where achievement_id = 'verses-50'), 'verses-50 not earned with 7 distinct verses');
select pg_temp.check((select quantity from public.user_inventory where collectible_id = 'crescentCharm') = 1, 'inventory derived from achievements');

-- A gap ends the current streak; a pause bridges it.
delete from public.activity_events where local_day = current_date - 3;
select public.record_activity('[]'::jsonb, current_date);
select pg_temp.check((select current_streak from public.streak_summaries) = 3, 'gap ends current streak');
select pg_temp.check(exists (select 1 from public.user_achievements where achievement_id = 'streak-7'), 'earned achievement kept after removing a day');
insert into public.garden_pauses (user_id, from_day, to_day) values (auth.uid(), current_date - 3, current_date - 3);
select public.record_activity('[]'::jsonb, current_date);
select pg_temp.check((select current_streak from public.streak_summaries) = 6, 'paused day neither breaks nor adds');

-- Goals: owner can manage; goal completion is computed from events.
insert into public.garden_goals (id, user_id, kind, target, period) values ('goal-abcdef', auth.uid(), 'activeDays', 1, 'day');
select public.record_activity('[]'::jsonb, current_date);
select pg_temp.check(exists (select 1 from public.user_achievements where achievement_id = 'goal-met'), 'goal-met computed on the server');

-- Remove one record.
select public.remove_activity('quran:1:1:' || current_date, current_date);
select pg_temp.check(not exists (select 1 from public.activity_events where event_key = 'quran:1:1:' || current_date), 'remove_activity deletes own record');

-- Bad "today" values are refused.
do $$ begin
  perform public.record_activity('[]'::jsonb, current_date + 5);
  raise exception 'FAIL: future today accepted';
exception when invalid_parameter_value then raise notice 'PASS: client today must be within a day of the server';
end $$;

-- User B sees nothing of A and cannot change A's goals.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
select pg_temp.check((select count(*) from public.activity_events) = 0, 'RLS hides other users events');
select pg_temp.check((select count(*) from public.user_achievements) = 0, 'RLS hides other users achievements');
select pg_temp.check((select count(*) from public.user_inventory) = 0, 'inventory view respects RLS');
update public.garden_goals set target = 999 where id = 'goal-abcdef';
do $$ begin
  insert into public.garden_goals (id, user_id, kind, target, period) values ('goal-hijack', '00000000-0000-0000-0000-00000000000a', 'quran', 1, 'day');
  raise exception 'FAIL: inserted goal for another user';
exception when insufficient_privilege then raise notice 'PASS: cannot create goals for another user';
end $$;
do $$ begin
  perform public.refresh_garden('00000000-0000-0000-0000-00000000000a', current_date);
  raise exception 'FAIL: refresh_garden callable';
exception when insufficient_privilege then raise notice 'PASS: internal refresh function is not callable';
end $$;

-- Anonymous visitors can't record anything.
reset role;
set role anon;
select set_config('request.jwt.claim.sub', '', false);
do $$ begin
  perform public.record_activity('[]'::jsonb, current_date);
  raise exception 'FAIL: anon can record';
exception when insufficient_privilege then raise notice 'PASS: anonymous visitors cannot record activity';
end $$;
select pg_temp.check((select count(*) from public.achievement_definitions) = 10, 'reference data is readable');

-- Back to A: goal untouched by B, then delete everything.
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select pg_temp.check((select target from public.garden_goals where id = 'goal-abcdef') = 1, 'other user could not edit the goal');
select public.delete_my_garden();
select pg_temp.check((select count(*) from public.activity_events) + (select count(*) from public.user_achievements) + (select count(*) from public.garden_goals) = 0, 'delete_my_garden removes all garden data');
reset role;
