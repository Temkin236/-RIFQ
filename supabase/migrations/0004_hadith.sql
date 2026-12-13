-- RIFQ M3: Sahih Hadith library with a review workflow.
--
-- Source: Quran Foundation Content API v4 (hadith_references), which serves Sunnah.com data.
-- Quran Foundation's developer terms do not allow storing content for more than a week, so this
-- schema stores REFERENCES and REVIEW metadata only (collection, number, URNs, linked verses,
-- the grade the reviewer confirmed). Hadith text is fetched live by the server, for approved
-- records only, and cached in memory for at most 12 hours.
--
-- Publication rule: only status = 'approved' rows are readable by the public.

create table public.hadith_collections (
  slug text primary key check (slug ~ '^[a-z0-9-]{2,40}$'),
  name_en text not null,
  name_ar text not null,
  -- True only for collections whose every narration is graded sahih by their compilers' standard.
  -- Other collections may be added, but each record must then carry its own grade.
  all_sahih boolean not null default false,
  source text not null
);

insert into public.hadith_collections (slug, name_en, name_ar, all_sahih, source) values
  ('bukhari', 'Sahih al-Bukhari', 'صحيح البخاري', true, 'sunnah.com via Quran Foundation'),
  ('muslim', 'Sahih Muslim', 'صحيح مسلم', true, 'sunnah.com via Quran Foundation');

create type public.review_status as enum ('pending', 'approved', 'rejected', 'withheld');

create table public.hadith_records (
  id uuid primary key default gen_random_uuid(),
  collection text not null references public.hadith_collections on update cascade,
  hadith_number text not null check (hadith_number ~ '^[0-9]{1,5}[a-z]?$'),
  hadith_seq integer generated always as ((substring(hadith_number from '^[0-9]+'))::integer) stored,
  book_number text check (book_number is null or char_length(book_number) <= 10),
  numbering text not null default 'sunnah.com',
  urn_en integer check (urn_en > 0),
  urn_ar integer check (urn_ar > 0),
  source text not null default 'quran-foundation:sunnah.com',
  source_url text check (source_url is null or source_url ~ '^https://'),
  grade text check (grade is null or char_length(grade) <= 80),
  graded_by text check (graded_by is null or char_length(graded_by) <= 120),
  translation_attribution text check (translation_attribution is null or char_length(translation_attribution) <= 200),
  license_note text check (license_note is null or char_length(license_note) <= 300),
  status public.review_status not null default 'pending',
  needs_scholar_review boolean not null default true,
  reviewed_by uuid references auth.users on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (collection, numbering, hadith_number),
  check (urn_en is not null or urn_ar is not null),
  -- An approved record must say who graded it and how.
  check (status <> 'approved' or (grade is not null and graded_by is not null and reviewed_at is not null))
);
create unique index hadith_records_urn_en on public.hadith_records (urn_en) where urn_en is not null;
create index hadith_records_status on public.hadith_records (status, collection, hadith_seq);

create table public.hadith_ayah_links (
  record_id uuid not null references public.hadith_records on delete cascade,
  surah smallint not null check (surah between 1 and 114),
  ayah_from smallint not null check (ayah_from between 1 and 286),
  ayah_to smallint not null check (ayah_to between 1 and 286),
  primary key (record_id, surah, ayah_from),
  check (ayah_to >= ayah_from)
);
create index hadith_ayah_links_verse on public.hadith_ayah_links (surah, ayah_from, ayah_to);

-- Reviewers are added by a project admin (SQL editor or service role); nobody can add themselves.
create table public.content_reviewers (
  user_id uuid primary key references auth.users on delete cascade,
  scholar boolean not null default false,
  added_at timestamptz not null default now()
);

create table public.content_review_history (
  id bigint generated always as identity primary key,
  entity text not null check (entity in ('hadith', 'quiz_question', 'daily_content')),
  entity_id uuid not null,
  from_status public.review_status,
  to_status public.review_status not null,
  note text check (note is null or char_length(note) <= 1000),
  actor uuid references auth.users on delete set null,
  at timestamptz not null default now()
);
create index content_review_history_entity on public.content_review_history (entity, entity_id, at);

-- Personal data: private to each user.
create table public.hadith_bookmarks (
  user_id uuid not null references auth.users on delete cascade,
  record_id uuid not null references public.hadith_records on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, record_id)
);
create table public.hadith_reading_history (
  user_id uuid not null references auth.users on delete cascade,
  record_id uuid not null references public.hadith_records on delete cascade,
  read_at timestamptz not null default now(),
  primary key (user_id, record_id)
);

alter table public.hadith_collections enable row level security;
alter table public.hadith_records enable row level security;
alter table public.hadith_ayah_links enable row level security;
alter table public.content_reviewers enable row level security;
alter table public.content_review_history enable row level security;
alter table public.hadith_bookmarks enable row level security;
alter table public.hadith_reading_history enable row level security;

create or replace function public.is_reviewer() returns boolean
  language sql stable security definer set search_path = public
  as $$ select exists (select 1 from public.content_reviewers where user_id = auth.uid()) $$;
revoke all on function public.is_reviewer() from public;
grant execute on function public.is_reviewer() to anon, authenticated;

create policy "collections are public" on public.hadith_collections for select using (true);
create policy "approved hadith are public" on public.hadith_records for select using (status = 'approved' or public.is_reviewer());
create policy "links of approved hadith are public" on public.hadith_ayah_links for select
  using (exists (select 1 from public.hadith_records r where r.id = record_id and (r.status = 'approved' or public.is_reviewer())));
create policy "see own reviewer row" on public.content_reviewers for select to authenticated using (user_id = auth.uid());
create policy "reviewers read history" on public.content_review_history for select to authenticated using (public.is_reviewer());
create policy "own hadith bookmarks" on public.hadith_bookmarks for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from public.hadith_records r where r.id = record_id and r.status = 'approved'));
create policy "own hadith history" on public.hadith_reading_history for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from public.hadith_records r where r.id = record_id and r.status = 'approved'));

-- Records are never written directly by clients: imports use the service role, reviews use this RPC.
revoke insert, update, delete on public.hadith_records, public.hadith_ayah_links, public.hadith_collections,
  public.content_reviewers, public.content_review_history from anon, authenticated;

create or replace function public.review_hadith(
  p_record uuid, p_status public.review_status, p_grade text default null, p_graded_by text default null, p_note text default null
) returns public.review_status
  language plpgsql security definer set search_path = public as $$
declare
  prev public.review_status;
  is_scholar boolean;
begin
  select scholar into is_scholar from public.content_reviewers where user_id = auth.uid();
  if is_scholar is null then raise exception 'not a reviewer' using errcode = '42501'; end if;
  select status into prev from public.hadith_records where id = p_record for update;
  if prev is null then raise exception 'no such record' using errcode = 'P0002'; end if;
  if p_status = 'approved' then
    if nullif(trim(p_grade), '') is null or nullif(trim(p_graded_by), '') is null then
      raise exception 'approval needs the grade and who graded it' using errcode = '23514';
    end if;
  end if;
  update public.hadith_records set
    status = p_status,
    grade = coalesce(nullif(trim(p_grade), ''), grade),
    graded_by = coalesce(nullif(trim(p_graded_by), ''), graded_by),
    -- Only a reviewer flagged as a scholar clears the scholarly-review flag.
    needs_scholar_review = case when p_status = 'approved' and is_scholar then false else needs_scholar_review end,
    reviewed_by = auth.uid(),
    reviewed_at = now()
  where id = p_record;
  insert into public.content_review_history (entity, entity_id, from_status, to_status, note, actor)
  values ('hadith', p_record, prev, p_status, left(p_note, 1000), auth.uid());
  return p_status;
end $$;
revoke all on function public.review_hadith(uuid, public.review_status, text, text, text) from public;
grant execute on function public.review_hadith(uuid, public.review_status, text, text, text) to authenticated;

-- Account deletion also clears hadith bookmarks and history.
create or replace function public.delete_my_hadith_data() returns void
  language sql security definer set search_path = public as $$
  delete from public.hadith_bookmarks where user_id = auth.uid();
  delete from public.hadith_reading_history where user_id = auth.uid();
$$;
revoke all on function public.delete_my_hadith_data() from public;
grant execute on function public.delete_my_hadith_data() to authenticated;
