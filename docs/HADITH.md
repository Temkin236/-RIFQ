# Sahih Hadith Library (M3)

Maintainer: Temkin236. Source decision (2026-12-13, product owner): **Quran Foundation hadith API**.

## What the source offers

The Quran Foundation Content API v4 serves Sunnah.com data. It has four hadith endpoints
(official docs and `@quranjs/api` 4.2.0, checked 2026-12-13):

| Endpoint | Use in RIFQ |
|---|---|
| `GET /content/api/v4/hadith_references/count_within_range?from=&to=` | import: find verses that cite hadith |
| `GET /content/api/v4/hadith_references/by_ayah/{key}` | import: collection, number, Sunnah.com URNs, verse range |
| `GET /content/api/v4/hadith_references/by_ayah/{key}/hadiths` | verse study panel (existing) |
| `GET /content/api/v4/hadith_references/by_urn/{urn}` | library reader: live text, chapter, grades |

There is **no endpoint to list a collection, browse books, or search hadith wording**. The library
therefore holds the Bukhari and Muslim hadith that the Quran Foundation links to verses, and
grows as more references are imported. Full-collection browsing and wording search would need
another source (for example a Sunnah.com API key); that is a product-owner decision.

The Quran Foundation developer terms (§3.1) do not allow storing content for more than a week.
RIFQ stores **references and review metadata only**; text is fetched live by the server and
cached in memory for at most 12 hours.

## Data model (migration `0004_hadith.sql`, reversible with `0004_hadith.down.sql`)

- `hadith_collections`: Bukhari and Muslim (`all_sahih = true`). Other collections need a grade per record.
- `hadith_records`: collection, number (Sunnah.com numbering), book, URNs, source URL, grade and
  grading authority, translation attribution, licence note, `status` (`pending`, `approved`,
  `rejected`, `withheld`), `needs_scholar_review`, reviewer and time. An approved record must have
  a grade, a grader and a review time (database check).
- `hadith_ayah_links`: verses that cite each hadith.
- `content_reviewers` (added by an admin; `scholar` flag) and `content_review_history` (every decision).
- `hadith_bookmarks`, `hadith_reading_history`: private per user; only approved records can be saved.

RLS: the public reads approved records only; reviewers also see the queue; nobody writes records
directly. Imports use the service role; decisions go through `review_hadith()`, which checks the
reviewer, requires grade and grader for approval, clears the scholar flag only for scholar
reviewers, and writes history. `delete_my_hadith_data()` is called by account deletion.

## Workflow

1. Import references (trusted machine only; uses the service role key):
   `QF_CLIENT_ID=… QF_CLIENT_SECRET=… SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… node scripts/import-hadith-references.mjs`
   (`--surah N` for one surah, `--dry-run` to print without writing). Everything lands as `pending`.
2. Add reviewers in the SQL editor: `insert into content_reviewers (user_id, scholar) values ('<uuid>', true);`
3. Reviewers open `/hadith/review`, read the live text next to the reference, and approve with the
   grade and grading authority as the source states them, or withhold or reject.
4. Approved records appear in `/hadith`. When the source answers with a different collection or
   number than the reviewed reference, the text is not shown.

## Server configuration

- `QF_CLIENT_ID`, `QF_CLIENT_SECRET` (and optional `QF_ENV`): hadith text.
- `SUPABASE_URL`, `SUPABASE_ANON_KEY` (run-time; default to the `NEXT_PUBLIC_` values): reviewed references.
  The library route never uses the service role.

Without them the library shows an honest "not connected" notice and lists nothing.

## Known limitations

- Only verse-linked Bukhari and Muslim hadith; no wording search; no book browsing.
- Amharic hadith translations do not exist in the source; Amharic readers see English with a note.
- Bookmarks and history are kept on the device (the account tables exist; sync is not wired yet).
- Tested against a local mock of the documented API and of PostgREST, not the live services.
