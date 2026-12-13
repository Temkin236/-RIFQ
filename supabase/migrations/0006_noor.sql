-- RIFQ Noor Streak (Ramadan Edition): completed quiz sessions and studied, approved hadith
-- count as learning activity. Requires 0003_garden and 0004_hadith.
-- Down: 0006_noor.down.sql

alter table public.activity_events drop constraint if exists activity_events_kind_check;
alter table public.activity_events add constraint activity_events_kind_check
  check (kind in ('quran','listen','lesson','reflection','kindness','quiz','hadith'));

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
      elsif v_kind = 'quiz' then
        -- A finished quiz session: "<mode>-<day or seed>".
        if v_ref !~ '^[a-z]{3,10}-[0-9-]{1,12}$' then raise exception 'ref'; end if;
        v_key := v_kind || ':' || v_ref;
      elsif v_kind = 'hadith' then
        -- Only a hadith approved in the review workflow counts.
        if v_ref !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then raise exception 'ref'; end if;
        if not exists (select 1 from hadith_records where id = v_ref::uuid and status = 'approved') then raise exception 'ref'; end if;
        v_key := v_kind || ':' || v_ref || ':' || v_day;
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
