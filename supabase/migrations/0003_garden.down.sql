-- Rolls back 0003_garden.sql. Deletes all garden data.
drop function if exists public.delete_my_garden();
drop function if exists public.remove_activity(text, date);
drop function if exists public.record_activity(jsonb, date);
drop function if exists public.refresh_garden(uuid, date);
drop function if exists public.surah_verse_count(int);
drop view if exists public.user_inventory;
drop table if exists public.garden_settings;
drop table if exists public.user_achievements;
drop table if exists public.garden_goals;
drop table if exists public.streak_summaries;
drop table if exists public.garden_pauses;
drop table if exists public.daily_activity;
drop table if exists public.activity_events;
drop table if exists public.api_sources;
drop table if exists public.achievement_definitions;
drop table if exists public.collectibles;
