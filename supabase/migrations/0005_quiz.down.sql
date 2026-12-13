-- Reverts 0005_quiz.sql. Drops reviewed quiz questions and users' private quiz history.
drop function if exists public.review_quiz_question(uuid, public.review_status, boolean, text, text);
drop function if exists public.submit_quiz_question(jsonb);
drop table if exists public.quiz_answers;
drop table if exists public.quiz_attempts;
drop table if exists public.quiz_questions;
drop table if exists public.quiz_categories;
