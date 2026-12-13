-- RIFQ M4: Quiz & Trivia. Reviewed question records and private attempt history.
--
-- Quran Knowledge questions are computed in the app from the verified Quran dataset and are not
-- stored here. This table holds questions written by people (any category), which become live only
-- after review: status 'approved' AND publication 'published', with a recorded source.
-- AI may draft candidates (author_kind 'ai_draft'), but they follow the same review path.

create table public.quiz_categories (
  slug text primary key check (slug ~ '^[a-z]{3,20}$'),
  name_en text not null,
  sort smallint not null
);
insert into public.quiz_categories (slug, name_en, sort) values
  ('quran', 'Quran Knowledge', 1), ('hadith', 'Sahih Hadith', 2), ('prophets', 'Prophets', 3),
  ('seerah', 'Seerah', 4), ('fundamentals', 'Islamic Fundamentals', 5), ('pillars', 'Pillars of Islam', 6),
  ('adhkar', 'Daily Adhkar', 7), ('ramadan', 'Ramadan', 8), ('history', 'Islamic History', 9),
  ('vocabulary', 'Arabic and Quran vocabulary', 10);

create table public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  category text not null references public.quiz_categories on update cascade,
  type text not null check (type in ('mcq', 'true_false', 'match', 'order', 'identify_ref')),
  difficulty smallint not null check (difficulty between 1 and 3),
  languages text[] not null default '{en}' check (languages <@ array['en', 'am', 'ar'] and cardinality(languages) >= 1),
  -- The question as the app renders it (prompt, options/pairs/items, answer, explanation per language).
  -- Validated again by the server before it is served.
  body jsonb not null check (jsonb_typeof(body) = 'object' and pg_column_size(body) < 16000),
  source_kind text not null check (source_kind in ('quran', 'hadith', 'reference')),
  source_ref text not null check (char_length(source_ref) between 3 and 300),
  source_url text check (source_url is null or source_url ~ '^https://'),
  hadith_record_id uuid references public.hadith_records on delete set null,
  -- Distinguishes established fact from explanation and from matters scholars differ on.
  claim_kind text not null default 'fact' check (claim_kind in ('fact', 'explanation', 'disagreement')),
  author text not null check (char_length(author) between 2 and 120),
  author_kind text not null default 'human' check (author_kind in ('human', 'ai_draft')),
  status public.review_status not null default 'pending',
  publication text not null default 'draft' check (publication in ('draft', 'published', 'retired')),
  needs_scholar_review boolean not null default true,
  reviewer uuid references auth.users on delete set null,
  reviewer_name text check (reviewer_name is null or char_length(reviewer_name) <= 120),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  -- Only approved, reviewed questions can be published; hadith questions must cite an approved record.
  check (publication <> 'published' or (status = 'approved' and reviewed_at is not null and reviewer_name is not null)),
  check (source_kind <> 'hadith' or hadith_record_id is not null)
);
create index quiz_questions_live on public.quiz_questions (category, difficulty) where status = 'approved' and publication = 'published';

-- Private learning history. Never shown to other users; no leaderboards.
create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  mode text not null check (mode in ('daily', 'quick', 'learn', 'challenge', 'quran', 'hadith', 'review')),
  category text references public.quiz_categories,
  total smallint not null check (total between 1 and 50),
  correct smallint not null check (correct between 0 and total),
  local_day date not null,
  created_at timestamptz not null default now()
);
create index quiz_attempts_user on public.quiz_attempts (user_id, created_at desc);

create table public.quiz_answers (
  attempt_id uuid not null references public.quiz_attempts on delete cascade,
  question_key text not null check (char_length(question_key) between 2 and 80),
  correct boolean not null,
  primary key (attempt_id, question_key)
);

alter table public.quiz_categories enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.quiz_answers enable row level security;

create policy "categories are public" on public.quiz_categories for select using (true);
create policy "published questions are public" on public.quiz_questions for select
  using ((status = 'approved' and publication = 'published') or public.is_reviewer());
create policy "own attempts" on public.quiz_attempts for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own answers" on public.quiz_answers for all to authenticated
  using (exists (select 1 from public.quiz_attempts a where a.id = attempt_id and a.user_id = auth.uid()))
  with check (exists (select 1 from public.quiz_attempts a where a.id = attempt_id and a.user_id = auth.uid()));

revoke insert, update, delete on public.quiz_questions, public.quiz_categories from anon, authenticated;

-- Reviewers draft questions (pending) and decide on them; publication needs approval first.
create or replace function public.submit_quiz_question(p jsonb) returns uuid
  language plpgsql security definer set search_path = public as $$
declare new_id uuid;
begin
  if not public.is_reviewer() then raise exception 'not a reviewer' using errcode = '42501'; end if;
  insert into public.quiz_questions (category, type, difficulty, languages, body, source_kind, source_ref, source_url, hadith_record_id, claim_kind, author, author_kind)
  values (p->>'category', p->>'type', (p->>'difficulty')::smallint,
          coalesce(array(select jsonb_array_elements_text(p->'languages')), '{en}'),
          p->'body', p->>'source_kind', p->>'source_ref', p->>'source_url', nullif(p->>'hadith_record_id', '')::uuid,
          coalesce(p->>'claim_kind', 'fact'), p->>'author', coalesce(p->>'author_kind', 'human'))
  returning id into new_id;
  insert into public.content_review_history (entity, entity_id, from_status, to_status, note, actor)
  values ('quiz_question', new_id, null, 'pending', 'submitted', auth.uid());
  return new_id;
end $$;

create or replace function public.review_quiz_question(p_id uuid, p_status public.review_status, p_publish boolean, p_reviewer_name text, p_note text default null)
  returns void language plpgsql security definer set search_path = public as $$
declare
  prev public.review_status;
  is_scholar boolean;
begin
  select scholar into is_scholar from public.content_reviewers where user_id = auth.uid();
  if is_scholar is null then raise exception 'not a reviewer' using errcode = '42501'; end if;
  select status into prev from public.quiz_questions where id = p_id for update;
  if prev is null then raise exception 'no such question' using errcode = 'P0002'; end if;
  update public.quiz_questions set
    status = p_status,
    publication = case when p_status = 'approved' and p_publish then 'published' when p_status = 'approved' then publication else 'retired' end,
    needs_scholar_review = case when p_status = 'approved' and is_scholar then false else needs_scholar_review end,
    reviewer = auth.uid(),
    reviewer_name = nullif(trim(p_reviewer_name), ''),
    reviewed_at = now()
  where id = p_id;
  insert into public.content_review_history (entity, entity_id, from_status, to_status, note, actor)
  values ('quiz_question', p_id, prev, p_status, left(p_note, 1000), auth.uid());
end $$;

revoke all on function public.submit_quiz_question(jsonb) from public;
revoke all on function public.review_quiz_question(uuid, public.review_status, boolean, text, text) from public;
grant execute on function public.submit_quiz_question(jsonb) to authenticated;
grant execute on function public.review_quiz_question(uuid, public.review_status, boolean, text, text) to authenticated;
