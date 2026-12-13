-- Tests for 0004_hadith.sql. Run with tests/sql/run.sh. Any failed check raises an error.
\set ON_ERROR_STOP on
insert into auth.users (id) values
  ('00000000-0000-0000-0000-0000000000c1'), -- reader
  ('00000000-0000-0000-0000-0000000000c2'), -- reviewer (not a scholar)
  ('00000000-0000-0000-0000-0000000000c3'); -- scholar reviewer
insert into public.content_reviewers (user_id, scholar) values
  ('00000000-0000-0000-0000-0000000000c2', false), ('00000000-0000-0000-0000-0000000000c3', true);

-- The import (service role) adds pending references.
insert into public.hadith_records (id, collection, hadith_number, urn_en, urn_ar) values
  ('10000000-0000-0000-0000-000000000001', 'bukhari', '1', 10010, 1000010),
  ('10000000-0000-0000-0000-000000000002', 'muslim', '2564a', 20010, 2000010);
insert into public.hadith_ayah_links values ('10000000-0000-0000-0000-000000000001', 2, 255, 255);

create function pg_temp.check(ok boolean, name text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FAIL: %', name; end if;
  raise notice 'PASS: %', name;
end $$;

-- Integrity constraints.
do $$ begin
  insert into public.hadith_records (collection, hadith_number, urn_en) values ('bukhari', '1; drop', 5);
  raise exception 'FAIL: bad hadith number accepted';
exception when check_violation then raise notice 'PASS: malformed hadith numbers are refused';
end $$;
do $$ begin
  insert into public.hadith_records (collection, hadith_number, urn_en, status) values ('bukhari', '7', 7, 'approved');
  raise exception 'FAIL: approved without grade';
exception when check_violation then raise notice 'PASS: a record cannot be approved without its grade and grader';
end $$;
do $$ begin
  insert into public.hadith_records (collection, hadith_number, urn_en) values ('tirmidhi', '8', 8);
  raise exception 'FAIL: unknown collection';
exception when foreign_key_violation then raise notice 'PASS: unknown collections are refused';
end $$;

-- Anonymous visitors see nothing until a record is approved.
set role anon;
select pg_temp.check((select count(*) from public.hadith_records) = 0, 'pending hadith are hidden from the public');
select pg_temp.check((select count(*) from public.hadith_ayah_links) = 0, 'links of pending hadith are hidden');
select pg_temp.check((select count(*) from public.hadith_collections) = 2, 'collections are public');
reset role;

-- A reader cannot write records or approve.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c1', false);
do $$ begin
  update public.hadith_records set status = 'approved';
  raise exception 'FAIL: reader updated records';
exception when insufficient_privilege then raise notice 'PASS: readers cannot update records';
end $$;
do $$ begin
  perform public.review_hadith('10000000-0000-0000-0000-000000000001', 'approved', 'Sahih', 'al-Bukhari');
  raise exception 'FAIL: reader approved';
exception when insufficient_privilege then raise notice 'PASS: readers cannot review';
end $$;
do $$ begin
  insert into public.content_reviewers (user_id) values (auth.uid());
  raise exception 'FAIL: self-made reviewer';
exception when insufficient_privilege then raise notice 'PASS: nobody can make themselves a reviewer';
end $$;
do $$ begin
  insert into public.hadith_bookmarks (user_id, record_id) values (auth.uid(), '10000000-0000-0000-0000-000000000001');
  raise exception 'FAIL: bookmarked pending';
exception when insufficient_privilege then raise notice 'PASS: pending hadith cannot be bookmarked';
end $$;

-- A reviewer sees the queue and approves with a grade; approval without grade fails.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c2', false);
select pg_temp.check((select count(*) from public.hadith_records where status = 'pending') = 2, 'reviewers see the pending queue');
do $$ begin
  perform public.review_hadith('10000000-0000-0000-0000-000000000001', 'approved');
  raise exception 'FAIL: approved without grade';
exception when check_violation then raise notice 'PASS: approval needs a grade and grader';
end $$;
select pg_temp.check(public.review_hadith('10000000-0000-0000-0000-000000000001', 'approved', 'Sahih', 'Imam al-Bukhari', 'Checked against sunnah.com') = 'approved', 'reviewer approves with grade');
select pg_temp.check((select needs_scholar_review from public.hadith_records where id = '10000000-0000-0000-0000-000000000001'), 'non-scholar approval keeps the scholar-review flag');
select pg_temp.check(public.review_hadith('10000000-0000-0000-0000-000000000002', 'withheld', null, null, 'Source text could not be verified') = 'withheld', 'reviewer withholds a record');
select pg_temp.check((select count(*) from public.content_review_history where entity = 'hadith') = 2, 'every review is recorded in history');

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c3', false);
select public.review_hadith('10000000-0000-0000-0000-000000000001', 'approved', 'Sahih', 'Imam al-Bukhari');
select pg_temp.check(not (select needs_scholar_review from public.hadith_records where id = '10000000-0000-0000-0000-000000000001'), 'scholar approval clears the flag');
reset role;

-- Public now sees exactly the approved record and its verse link.
select set_config('request.jwt.claim.sub', '', false);
set role anon;
select pg_temp.check((select count(*) from public.hadith_records) = 1 and (select collection from public.hadith_records) = 'bukhari', 'only approved hadith are public');
select pg_temp.check((select count(*) from public.hadith_ayah_links) = 1, 'links of approved hadith are public');
select pg_temp.check((select count(*) from public.content_review_history) = 0, 'review history is not public');
reset role;

-- Readers bookmark and record history privately.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c1', false);
insert into public.hadith_bookmarks (user_id, record_id) values (auth.uid(), '10000000-0000-0000-0000-000000000001');
insert into public.hadith_reading_history (user_id, record_id) values (auth.uid(), '10000000-0000-0000-0000-000000000001');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c2', false);
select pg_temp.check((select count(*) from public.hadith_bookmarks) = 0, 'bookmarks are private to their owner');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c1', false);
select public.delete_my_hadith_data();
select pg_temp.check((select count(*) from public.hadith_bookmarks) + (select count(*) from public.hadith_reading_history) = 0, 'a reader can delete their hadith data');
reset role;
