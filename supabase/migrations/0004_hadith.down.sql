-- Reverts 0004_hadith.sql. Drops hadith references, review history and users' hadith bookmarks.
drop function if exists public.delete_my_hadith_data();
drop function if exists public.review_hadith(uuid, public.review_status, text, text, text);
drop table if exists public.hadith_reading_history;
drop table if exists public.hadith_bookmarks;
drop table if exists public.content_review_history;
drop table if exists public.hadith_ayah_links;
drop table if exists public.hadith_records;
drop function if exists public.is_reviewer();
drop table if exists public.content_reviewers;
drop table if exists public.hadith_collections;
drop type if exists public.review_status;
