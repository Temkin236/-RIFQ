# RIFQ Garden: rules

The garden is a private record of a person's own activity. Its items are reminders, not religious merit or reward, and the page says so.

## What counts

| Activity | When it counts | Repeats |
|---|---|---|
| Read a verse | The verse is the current verse for 5 seconds on a visible page | Once per verse per day |
| Listen to a verse | Its recitation plays to the end | Once per verse per day |
| Finish a lesson | Letter quiz all correct, or every verse of a reading lesson practised; a lesson marked done by hand counts only after 45 seconds on the page | Once per lesson |
| Reflection | A private note of at least 20 characters | Each note |
| Act of kindness | A private note of at least 20 characters (self-reported) | Each note |

Skipping quickly through verses, pressing buttons, tasbih counts and visiting pages do not count. Notes stay on the device.

## Streaks

- Days are calendar days in the person's own time zone.
- The current streak counts back from today; today not done yet never breaks it.
- Paused days (the "Pause my streak" switch) neither add to nor break a streak.
- A missed day ends the current streak only. History, totals and items stay, and the next visit says "Welcome back. Every new beginning matters."
- Also shown: longest streak, active days in the last 7 and 30 days, total active days, and a month calendar.
- No leaderboards, no comparisons, no reminders that shame.

## Goals

Kinds: verses read, verses listened to, lessons, reflections, acts of kindness, active days. Periods: day, week (Monday to Sunday) or month. Goals can be edited, paused and deleted; none is created by default.

## Milestones and collectibles

| Milestone | Rule | Item |
|---|---|---|
| First step | First active day | Noor Star |
| Fifty verses | 50 different verses read or heard | Growth Bloom |
| A whole surah | Every verse of one surah | Golden Bookmark |
| Seven days | 7 active days in a row (pauses don't break it) | Crescent Charm |
| Thirty days | 30 active days in total | Noor Star |
| Three / ten lessons | Lessons finished | Knowledge Gem |
| Five reflections | Reflection notes | Barakah Lantern |
| Three kind acts | Kindness notes | Growth Bloom |
| Goal met | A personal goal met for a full period | Growth Bloom |

Earned items are never taken away, including when a record is removed. A new item shows a message with the item, the milestone and what earned it. It doesn't take focus or close on a timer, and it is announced to screen readers.

## Server checks (signed-in accounts)

Migration `supabase/migrations/0003_garden.sql` (rollback: `0003_garden.down.sql`).

- Clients cannot insert events or achievements. They call `record_activity(events, today)`, which:
  - checks each event's kind and reference (verse numbers against the real verse count of each surah, lesson ids, note ids);
  - accepts days from 14 days ago up to today, with "today" within one day of the server date;
  - stores each event once (unique key), then recomputes daily activity, streaks and goals, and awards milestones from the stored history.
- `remove_activity` corrects a record; `delete_my_garden` removes everything from the account.
- Row Level Security: people see only their own rows; reference tables are read-only.
- Tests: `tests/sql/run.sh` (28 checks on PostgreSQL 16 with a small Supabase stand-in).
