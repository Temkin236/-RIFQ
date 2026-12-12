-- RIFQ initial schema. Every user-owned row is protected by Row Level Security.
-- Accessibility preferences are personal data: they are never exposed through public views.
-- Status: schema ready; app sync is Milestone 2 (the app currently stores data on-device).

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  created_at timestamptz not null default now()
);

create table public.preferences (
  user_id uuid primary key references auth.users on delete cascade,
  language text not null default 'en' check (language in ('en','am','ar')),
  adaptive_mode text not null default 'read' check (adaptive_mode in ('read','listen','visual','simple','voice')),
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.bookmarks (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  surah smallint not null check (surah between 1 and 114),
  ayah smallint not null check (ayah between 1 and 286),
  note text check (char_length(note) <= 1000),
  created_at timestamptz not null default now(),
  unique (user_id, surah, ayah)
);

create table public.reading_progress (
  user_id uuid not null references auth.users on delete cascade,
  surah smallint not null check (surah between 1 and 114),
  last_ayah smallint not null check (last_ayah between 1 and 286),
  updated_at timestamptz not null default now(),
  primary key (user_id, surah)
);

create table public.learning_progress (
  user_id uuid not null references auth.users on delete cascade,
  lesson_id text not null,
  status text not null check (status in ('started','completed')),
  completed_at timestamptz,
  primary key (user_id, lesson_id)
);

create table public.worship_preferences (
  user_id uuid primary key references auth.users on delete cascade,
  calc_method text not null default 'MuslimWorldLeague',
  madhab text not null default 'shafi' check (madhab in ('shafi','hanafi')),
  location_label text check (char_length(location_label) <= 120),
  reminders jsonb not null default '{}'::jsonb
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  title text not null check (char_length(title) <= 120),
  lang text not null check (lang in ('en','am','ar')),
  created_at timestamptz not null default now()
);

create table public.messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.conversations on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null check (char_length(content) <= 12000),
  sources jsonb,
  created_at timestamptz not null default now()
);

create table public.community_events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) <= 160),
  description text not null check (char_length(description) <= 4000),
  starts_at timestamptz not null,
  location text,
  accessibility jsonb not null default '{}'::jsonb, -- e.g. {"sign_language":true,"step_free":true}
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now()
);

create table public.reports (
  id bigint generated always as identity primary key,
  event_id uuid not null references public.community_events on delete cascade,
  reporter uuid not null references auth.users on delete cascade,
  reason text not null check (char_length(reason) <= 1000),
  created_at timestamptz not null default now()
);

create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  kind text not null,
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.preferences enable row level security;
alter table public.bookmarks enable row level security;
alter table public.reading_progress enable row level security;
alter table public.learning_progress enable row level security;
alter table public.worship_preferences enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.community_events enable row level security;
alter table public.reports enable row level security;
alter table public.notifications enable row level security;

create policy "own profile" on public.profiles for all using (id = auth.uid()) with check (id = auth.uid());
create policy "own preferences" on public.preferences for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own bookmarks" on public.bookmarks for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own progress" on public.reading_progress for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own learning" on public.learning_progress for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own worship prefs" on public.worship_preferences for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own conversations" on public.conversations for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own messages" on public.messages for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own notifications" on public.notifications for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "approved events are public" on public.community_events for select using (status = 'approved' or created_by = auth.uid());
create policy "members submit pending events" on public.community_events for insert to authenticated
  with check (created_by = auth.uid() and status = 'pending');
create policy "members file reports" on public.reports for insert to authenticated with check (reporter = auth.uid());
-- Moderators approve events and read reports with the service role (bypasses RLS) from a server-only admin route.
