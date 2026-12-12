-- RIFQ Garden: activity events, streaks, goals, achievements, collectibles, settings,
-- and metadata for third-party content sources.
--
-- Security model
--  * Every user-owned row has Row Level Security; people read and manage only their own rows.
--  * Activity events and achievements cannot be written directly. They go through
--    record_activity(), which validates every event (kind, reference, date window, batch size),
--    ignores duplicates (unique event key), and awards achievements from the stored history.
--    Clients never send counts or points.
--  * Nothing here is public, and there are no leaderboards.
--  * Private notes (reflections, kindness) are never sent to the server.
-- Rollback: supabase/migrations/0003_garden.down.sql

-- ---------- Reference data ----------

create table public.collectibles (
  id text primary key check (id ~ '^[a-zA-Z]{3,30}$'),
  sort smallint not null
);

create table public.achievement_definitions (
  id text primary key check (id ~ '^[a-z0-9-]{3,40}$'),
  category text not null check (category in ('quran','learning','reflection','consistency','kindness')),
  collectible_id text not null references public.collectibles (id),
  goal integer not null check (goal > 0)
);

create table public.api_sources (
  id text primary key,
  name text not null,
  url text not null,
  terms_url text,
  attribution text not null,
  max_cache_days smallint,
  reviewed_on date not null
);

-- ---------- Per-user data ----------

create table public.activity_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  event_key text not null check (char_length(event_key) <= 80),
  kind text not null check (kind in ('quran','listen','lesson','reflection','kindness')),
  ref text not null check (char_length(ref) <= 40),
  local_day date not null,
  created_at timestamptz not null default now(),
  unique (user_id, event_key)
);
create index activity_events_user_day on public.activity_events (user_id, local_day);
create index activity_events_user_kind on public.activity_events (user_id, kind);

create table public.daily_activity (
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  events integer not null check (events >= 0),
  primary key (user_id, day)
);

create table public.garden_pauses (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  from_day date not null,
  to_day date,
  check (to_day is null or to_day >= from_day),
  unique (user_id, from_day)
);

create table public.streak_summaries (
  user_id uuid primary key references auth.users on delete cascade,
  current_streak integer not null default 0,
  longest_streak integer not null default 0,
  total_days integer not null default 0,
  last_active_day date,
  updated_at timestamptz not null default now()
);

create table public.garden_goals (
  id text primary key check (id ~ '^[a-z0-9-]{6,40}$'),
  user_id uuid not null references auth.users on delete cascade,
  kind text not null check (kind in ('quran','listen','lesson','reflection','kindness','activeDays')),
  target integer not null check (target between 1 and 1000),
  period text not null check (period in ('day','week','month')),
  paused boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index garden_goals_user on public.garden_goals (user_id);

create table public.user_achievements (
  user_id uuid not null references auth.users on delete cascade,
  achievement_id text not null references public.achievement_definitions (id),
  unlocked_at timestamptz not null default now(),
  unlocked_day date not null,
  primary key (user_id, achievement_id)
);

create table public.garden_settings (
  user_id uuid primary key references auth.users on delete cascade,
  show_on_dashboard boolean not null default true,
  celebrate boolean not null default true,
  tracking_enabled boolean not null default true,
  layout jsonb not null default '{}'::jsonb check (pg_column_size(layout) <= 4096),
  updated_at timestamptz not null default now()
);

-- Collected items, derived from achievements (never stored separately, so they can't drift).
create view public.user_inventory with (security_invoker = true) as
  select ua.user_id, d.collectible_id, count(*)::int as quantity
  from public.user_achievements ua
  join public.achievement_definitions d on d.id = ua.achievement_id
  group by ua.user_id, d.collectible_id;

-- ---------- Row Level Security ----------

alter table public.collectibles enable row level security;
alter table public.achievement_definitions enable row level security;
alter table public.api_sources enable row level security;
alter table public.activity_events enable row level security;
alter table public.daily_activity enable row level security;
alter table public.garden_pauses enable row level security;
alter table public.streak_summaries enable row level security;
alter table public.garden_goals enable row level security;
alter table public.user_achievements enable row level security;
alter table public.garden_settings enable row level security;

create policy "reference data is readable" on public.collectibles for select using (true);
create policy "reference data is readable" on public.achievement_definitions for select using (true);
create policy "reference data is readable" on public.api_sources for select using (true);

-- Read and delete own events; inserts only through record_activity().
create policy "read own events" on public.activity_events for select to authenticated using (user_id = auth.uid());
create policy "delete own events" on public.activity_events for delete to authenticated using (user_id = auth.uid());
create policy "read own days" on public.daily_activity for select to authenticated using (user_id = auth.uid());
create policy "read own streak" on public.streak_summaries for select to authenticated using (user_id = auth.uid());
create policy "read own achievements" on public.user_achievements for select to authenticated using (user_id = auth.uid());
create policy "own pauses" on public.garden_pauses for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own goals" on public.garden_goals for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own garden settings" on public.garden_settings for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

revoke insert, update on public.activity_events, public.daily_activity, public.streak_summaries, public.user_achievements from anon, authenticated;
revoke delete on public.daily_activity, public.streak_summaries, public.user_achievements from anon, authenticated;

-- ---------- Seed reference data ----------

insert into public.collectibles (id, sort) values
  ('noorStar', 1), ('crescentCharm', 2), ('barakahLantern', 3), ('growthBloom', 4), ('knowledgeGem', 5), ('goldenBookmark', 6);

insert into public.achievement_definitions (id, category, collectible_id, goal) values
  ('first-step', 'consistency', 'noorStar', 1),
  ('verses-50', 'quran', 'growthBloom', 50),
  ('surah-complete', 'quran', 'goldenBookmark', 1),
  ('streak-7', 'consistency', 'crescentCharm', 7),
  ('days-30', 'consistency', 'noorStar', 30),
  ('lessons-3', 'learning', 'knowledgeGem', 3),
  ('lessons-10', 'learning', 'knowledgeGem', 10),
  ('reflections-5', 'reflection', 'barakahLantern', 5),
  ('kindness-3', 'kindness', 'growthBloom', 3),
  ('goal-met', 'consistency', 'growthBloom', 1);

insert into public.api_sources (id, name, url, terms_url, attribution, max_cache_days, reviewed_on) values
  ('quran-foundation', 'Quran Foundation Content API', 'https://api-docs.quran.foundation/', 'https://api-docs.quran.foundation/legal/developer-terms/', 'Quran Foundation', 7, '2026-12-12');

-- ---------- Functions ----------

-- Verse counts per surah (Hafs), used to validate verse references.
create or replace function public.surah_verse_count(s int) returns int
language sql immutable as $$
  select (array[7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,
    34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,
    28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6])[s]
$$;

-- Recomputes daily_activity, streaks and achievements for one user from stored events.
create or replace function public.refresh_garden(p_user uuid, p_today date)
returns setof text
language plpgsql security definer set search_path = public as $$
declare
  d date;
  prev date := null;
  run int := 0;
  longest int := 0;
  cur int := 0;
  cursor_day date;
  total int;
  v_count int;
  goals_met int := 0;
  g record;
begin
  delete from daily_activity where user_id = p_user;
  insert into daily_activity (user_id, day, events)
    select p_user, local_day, count(*) from activity_events where user_id = p_user group by local_day;

  -- Longest run: consecutive active days, where paused days in between don't break it.
  for d in select day from daily_activity where user_id = p_user and day <= p_today order by day loop
    if prev is null then
      run := 1;
    elsif exists (
      select 1 from generate_series(prev + 1, d - 1, interval '1 day') x(day)
      where not exists (select 1 from garden_pauses p where p.user_id = p_user and x.day::date >= p.from_day and (p.to_day is null or x.day::date <= p.to_day))
    ) then
      run := 1;
    else
      run := run + 1;
    end if;
    longest := greatest(longest, run);
    prev := d;
  end loop;

  -- Current streak: back from today; today not done yet doesn't break it; paused days are skipped.
  select count(*) into total from daily_activity where user_id = p_user and day <= p_today;
  if total > 0 then
    cursor_day := case when exists (select 1 from daily_activity where user_id = p_user and day = p_today) then p_today else p_today - 1 end;
    loop
      if exists (select 1 from daily_activity where user_id = p_user and day = cursor_day) then
        cur := cur + 1;
      elsif not exists (select 1 from garden_pauses p where p.user_id = p_user and cursor_day >= p.from_day and (p.to_day is null or cursor_day <= p.to_day)) then
        exit;
      end if;
      exit when cursor_day < (select min(day) from daily_activity where user_id = p_user);
      cursor_day := cursor_day - 1;
    end loop;
  end if;
  longest := greatest(longest, cur);

  insert into streak_summaries (user_id, current_streak, longest_streak, total_days, last_active_day, updated_at)
    values (p_user, cur, longest, total, (select max(day) from daily_activity where user_id = p_user), now())
    on conflict (user_id) do update set current_streak = excluded.current_streak, longest_streak = excluded.longest_streak,
      total_days = excluded.total_days, last_active_day = excluded.last_active_day, updated_at = now();

  -- Goal periods met (Monday-start weeks, calendar months).
  for g in select * from garden_goals where user_id = p_user loop
    select count(*) into v_count from (
      select date_trunc(case g.period when 'day' then 'day' when 'week' then 'week' else 'month' end, local_day::timestamp) as period,
             case when g.kind = 'activeDays' then count(distinct local_day) else count(*) filter (where kind = g.kind) end as n
      from activity_events where user_id = p_user and local_day <= p_today
      group by 1
    ) per where per.n >= g.target;
    goals_met := goals_met + v_count;
  end loop;

  return query
  with stats as (
    select
      (select count(distinct ref) from activity_events where user_id = p_user and kind in ('quran','listen')) as verses,
      (select count(*) from (
         select split_part(ref, ':', 1)::int as s, count(distinct ref) as n
         from activity_events where user_id = p_user and kind in ('quran','listen') group by 1
       ) x where x.n >= surah_verse_count(x.s)) as surahs,
      (select count(*) from activity_events where user_id = p_user and kind = 'lesson') as lessons,
      (select count(*) from activity_events where user_id = p_user and kind = 'reflection') as reflections,
      (select count(*) from activity_events where user_id = p_user and kind = 'kindness') as kindness
  ), earned as (
    select a.id from achievement_definitions a, stats s
    where case a.id
      when 'first-step' then total >= a.goal
      when 'verses-50' then s.verses >= a.goal
      when 'surah-complete' then s.surahs >= a.goal
      when 'streak-7' then longest >= a.goal
      when 'days-30' then total >= a.goal
      when 'lessons-3' then s.lessons >= a.goal
      when 'lessons-10' then s.lessons >= a.goal
      when 'reflections-5' then s.reflections >= a.goal
      when 'kindness-3' then s.kindness >= a.goal
      when 'goal-met' then goals_met >= a.goal
      else false end
  ), inserted as (
    insert into user_achievements (user_id, achievement_id, unlocked_day)
      select p_user, e.id, p_today from earned e
      on conflict (user_id, achievement_id) do nothing
      returning achievement_id
  )
  select achievement_id from inserted;
end;
$$;

-- Records a batch of activity for the signed-in user. Returns the streak summary and any
-- achievements newly earned. Invalid events are skipped and counted, never trusted.
create or replace function public.record_activity(p_events jsonb, p_today date)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  e jsonb;
  v_kind text;
  v_ref text;
  v_day date;
  v_key text;
  s int;
  a int;
  accepted int := 0;
  rejected int := 0;
  fresh text[];
  summary jsonb;
begin
  if uid is null then raise exception 'not signed in' using errcode = '42501'; end if;
  -- The client's "today" may differ from the server's by its time zone, never by more than a day.
  if p_today is null or p_today < current_date - 1 or p_today > current_date + 1 then
    raise exception 'invalid day' using errcode = '22023';
  end if;
  if jsonb_typeof(p_events) <> 'array' or jsonb_array_length(p_events) > 500 then
    raise exception 'invalid batch' using errcode = '22023';
  end if;
  if exists (select 1 from garden_settings where user_id = uid and not tracking_enabled) then
    p_events := '[]'::jsonb;
  end if;

  for e in select * from jsonb_array_elements(p_events) loop
    begin
      v_kind := e->>'kind';
      v_ref := e->>'ref';
      v_day := (e->>'day')::date;
      -- Offline activity may sync later, but only within the last 14 days, and never in the future.
      if v_day is null or v_day > p_today or v_day < p_today - 14 then raise exception 'day'; end if;
      if v_kind in ('quran','listen') then
        if v_ref !~ '^\d{1,3}:\d{1,3}$' then raise exception 'ref'; end if;
        s := split_part(v_ref, ':', 1)::int;
        a := split_part(v_ref, ':', 2)::int;
        if s < 1 or s > 114 or a < 1 or a > surah_verse_count(s) then raise exception 'ref'; end if;
        v_key := v_kind || ':' || v_ref || ':' || v_day;
      elsif v_kind = 'lesson' then
        if v_ref !~ '^[a-z]+-\d{1,3}$' then raise exception 'ref'; end if;
        v_key := v_kind || ':' || v_ref;
      elsif v_kind in ('reflection','kindness') then
        if v_ref !~ '^[a-z0-9-]{6,40}$' then raise exception 'ref'; end if;
        v_key := v_kind || ':' || v_ref;
      else
        raise exception 'kind';
      end if;
      insert into activity_events (user_id, event_key, kind, ref, local_day)
        values (uid, v_key, v_kind, v_ref, v_day)
        on conflict (user_id, event_key) do nothing;
      accepted := accepted + 1;
    exception when others then
      rejected := rejected + 1;
    end;
  end loop;

  select coalesce(array_agg(x), '{}') into fresh from refresh_garden(uid, p_today) x;
  select jsonb_build_object('current', current_streak, 'longest', longest_streak, 'totalDays', total_days)
    into summary from streak_summaries where user_id = uid;
  return jsonb_build_object('accepted', accepted, 'rejected', rejected, 'unlocked', to_jsonb(fresh), 'streak', summary);
end;
$$;

-- Removes one of the caller's events (to correct a record) and recomputes their garden.
-- Achievements already earned are kept, as the app explains.
create or replace function public.remove_activity(p_event_key text, p_today date)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  delete from activity_events where user_id = auth.uid() and event_key = p_event_key;
  perform refresh_garden(auth.uid(), p_today);
end;
$$;

-- Deletes all of the caller's garden data from the account.
create or replace function public.delete_my_garden()
returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not signed in' using errcode = '42501'; end if;
  delete from activity_events where user_id = uid;
  delete from daily_activity where user_id = uid;
  delete from streak_summaries where user_id = uid;
  delete from user_achievements where user_id = uid;
  delete from garden_goals where user_id = uid;
  delete from garden_pauses where user_id = uid;
  delete from garden_settings where user_id = uid;
end;
$$;

revoke all on function public.refresh_garden(uuid, date) from public, anon, authenticated;
revoke all on function public.record_activity(jsonb, date) from public, anon;
revoke all on function public.remove_activity(text, date) from public, anon;
revoke all on function public.delete_my_garden() from public, anon;
grant execute on function public.record_activity(jsonb, date) to authenticated;
grant execute on function public.remove_activity(text, date) to authenticated;
grant execute on function public.delete_my_garden() to authenticated;
