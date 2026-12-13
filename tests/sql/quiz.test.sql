-- Tests for 0005_quiz.sql. Run with tests/sql/run.sh after hadith.test.sql.
\set ON_ERROR_STOP on
create function pg_temp.check(ok boolean, name text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FAIL: %', name; end if;
  raise notice 'PASS: %', name;
end $$;

do $$ begin
  insert into public.quiz_questions (category, type, difficulty, body, source_kind, source_ref, author, status, publication)
  values ('pillars', 'mcq', 1, '{}'::jsonb, 'reference', 'Test ref', 'Tester', 'pending', 'published');
  raise exception 'FAIL: published without approval';
exception when check_violation then raise notice 'PASS: unapproved questions cannot be published';
end $$;
do $$ begin
  insert into public.quiz_questions (category, type, difficulty, body, source_kind, source_ref, author)
  values ('hadith', 'mcq', 1, '{}'::jsonb, 'hadith', 'Bukhari 1', 'Tester');
  raise exception 'FAIL: hadith question without record';
exception when check_violation then raise notice 'PASS: hadith questions must cite an approved hadith record';
end $$;

-- Reader cannot submit or review.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c1', false);
do $$ begin
  perform public.submit_quiz_question('{"category":"pillars","type":"true_false","difficulty":1,"body":{},"source_kind":"reference","source_ref":"Test ref","author":"Reader"}');
  raise exception 'FAIL: reader submitted';
exception when insufficient_privilege then raise notice 'PASS: readers cannot submit questions';
end $$;

-- Reviewer submits an AI draft; it stays hidden until approved and published.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c2', false);
select public.submit_quiz_question('{"category":"pillars","type":"true_false","difficulty":1,"languages":["en"],"body":{"q":1},"source_kind":"reference","source_ref":"Test reference","author":"Draft helper","author_kind":"ai_draft"}') as qid \gset
select set_config('request.jwt.claim.sub', '', false);
set role anon;
select pg_temp.check((select count(*) from public.quiz_questions) = 0, 'drafts are hidden from the public');
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c3', false);
select public.review_quiz_question(:'qid', 'approved', true, 'Test Scholar', 'checked');
select pg_temp.check((select publication = 'published' and not needs_scholar_review from public.quiz_questions where id = :'qid'), 'scholar approval publishes');
select set_config('request.jwt.claim.sub', '', false);
set role anon;
select pg_temp.check((select count(*) from public.quiz_questions) = 1, 'published questions are public');
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c3', false);
select public.review_quiz_question(:'qid', 'rejected', false, 'Test Scholar', 'retired');
select set_config('request.jwt.claim.sub', '', false);
set role anon;
select pg_temp.check((select count(*) from public.quiz_questions) = 0, 'rejected questions are retired from the public');
select pg_temp.check((select count(*) from public.quiz_categories) = 10, 'ten categories exist');

-- Attempts are private.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c1', false);
insert into public.quiz_attempts (user_id, mode, total, correct, local_day) values (auth.uid(), 'quick', 5, 4, current_date);
do $$ begin
  insert into public.quiz_attempts (user_id, mode, total, correct, local_day) values (auth.uid(), 'quick', 5, 6, current_date);
  raise exception 'FAIL: more correct than total';
exception when check_violation then raise notice 'PASS: scores are validated';
end $$;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c2', false);
select pg_temp.check((select count(*) from public.quiz_attempts) = 0, 'attempts are private to their owner');
reset role;
select pg_temp.check((select count(*) from public.content_review_history where entity = 'quiz_question') = 3, 'quiz reviews are recorded in history');
