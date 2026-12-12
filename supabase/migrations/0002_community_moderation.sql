-- RIFQ Milestone 4: richer community posts and in-app moderation, enforced by RLS.

alter table public.community_events
  add column if not exists kind text not null default 'event'
    check (kind in ('event', 'announcement', 'volunteer', 'support')),
  add column if not exists ends_at timestamptz,
  add column if not exists is_online boolean not null default false,
  add column if not exists organizer text check (char_length(organizer) <= 120),
  add column if not exists reviewed_at timestamptz,
  add column if not exists reviewed_by uuid references auth.users on delete set null;

alter table public.community_events
  add constraint community_events_location_len check (location is null or char_length(location) <= 200),
  add constraint community_events_ends_after_start check (ends_at is null or ends_at >= starts_at);

create index if not exists community_events_status_start on public.community_events (status, starts_at);

-- Moderators are added by a project admin (SQL editor or service role); nobody can add themselves.
create table if not exists public.moderators (
  user_id uuid primary key references auth.users on delete cascade,
  added_at timestamptz not null default now()
);
alter table public.moderators enable row level security;
create policy "see own moderator row" on public.moderators for select using (user_id = auth.uid());

create or replace function public.is_moderator() returns boolean
  language sql stable security definer set search_path = public
  as $$ select exists (select 1 from public.moderators where user_id = auth.uid()) $$;
revoke all on function public.is_moderator() from public;
grant execute on function public.is_moderator() to authenticated;

create policy "moderators read all events" on public.community_events for select to authenticated using (public.is_moderator());
create policy "moderators review events" on public.community_events for update to authenticated
  using (public.is_moderator()) with check (public.is_moderator() and status in ('approved', 'rejected', 'pending'));
create policy "moderators read reports" on public.reports for select to authenticated using (public.is_moderator());
create policy "moderators resolve reports" on public.reports for delete to authenticated using (public.is_moderator());

-- One report per person per post.
alter table public.reports add constraint reports_one_per_reporter unique (event_id, reporter);
