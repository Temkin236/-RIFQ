# Evidence-first AI companion and Daily RIFQ

This page describes how the RIFQ AI Companion decides what it may say, and how the daily
page (`/daily`) picks its items. The rules are enforced in code; the tests named below check them.

## Companion pipeline (`POST /api/companion`)

1. **Classify the question** (`src/lib/ai/classify.ts`, no model involved). Kinds: `ruling`,
   `hadith`, `quran`, `general`, plus a prompt-injection flag. Patterns cover English, Arabic and
   Amharic. Classification only adds safeguards; it never unlocks anything.
2. **Gather evidence.**
   - Quran: verses from the verified dataset (focus verse and neighbours, typed references such
     as `2:255`, then BM25 search). Numbered `[S1]`, `[S2]`…
   - Hadith: only when the question is about hadith or names one (`Bukhari 1`). Up to three
     references **approved in the review workflow** (`hadith_records.status = 'approved'`, which
     the database only allows with a grade, grader and review time): first those named in the
     question, then those linked to the strongest verses. The text is fetched live from Sunnah.com
     via the Quran Foundation API and must match the reviewed collection and number; on any
     mismatch or error the hadith is dropped. Numbered `[H1]`… (`src/lib/ai/hadith-evidence.ts`).
3. **No evidence, no model.** With no verse and no hadith, the server sends a `no_evidence`
   notice and does not call the model.
4. **Prompt** (`src/lib/ai/prompt.ts`). The system prompt is fixed (cacheable) and holds the
   rules: cite every claim, never write Arabic Quran text, quote or describe hadith only from
   `[H#]` sources with the grade as given, and say plainly when no reviewed hadith matched. Each
   turn adds `<sources>`, `<hadith_sources>`, `<preferences>`, `<safeguards>` (ruling notice,
   injection notice) and `<question>`. Markup that could open or close these sections is removed
   from the question and from hadith text.
5. **Check the answer** (`src/lib/ai/citations.ts`) after streaming and send a `check` event:
   citations naming no source (hidden in the UI), Arabic runs of four or more words not found in
   any source (compared without harakat), hadith claims in a sentence without an `[H#]`, and long
   answers citing nothing. The browser shows a "Source check" panel.

NDJSON event order: `meta`, `sources`, `hadith` (if looked for), then `notice` or `text`…,
`check`, `done`. Types in `src/lib/ai/events.ts`.

What the browser shows: a "This is not a fatwa" notice for ruling questions, a note when the
hadith library is not connected or nothing matched, source cards for cited verses and hadith
(collection, number, grade, grader, origin, links to the RIFQ library and Sunnah.com).

### Limits

- Classification is pattern based. It will miss some phrasings and flag some harmless ones; it
  only adds caution, so a miss falls back to the general rules in the system prompt.
- The answer check is a warning, not a guarantee. It cannot judge whether a cited source really
  supports a sentence.
- Hadith evidence needs Quran Foundation credentials, a Supabase project with migration 0004,
  an import run and reviewers. Until then the companion says it will not quote hadith.
- The model path was tested only against a scripted stand-in of the Messages API
  (`tests/e2e/mock-quran-foundation.mjs`, `E2E_AI=1`), not a real model.

## Daily RIFQ (`/daily`)

Picks are a deterministic function of the visitor's local date (`src/lib/daily/pick.ts`), so
everyone sees the same items on the same day. Nothing is written by AI.

| Item | Source |
| --- | --- |
| Verse of the day | `DAILY_REFS` in the verified dataset (same as the dashboard) |
| Hadith of the day | one approved reference (`GET /api/daily?day=`), text from `/api/hadith` with the usual match check |
| Question of the day | first simple question of the Daily Challenge (`/api/quiz?mode=daily`) |
| Learning topic | the next lesson not yet completed on this device |
| Dua of the day | Quranic duas from the verified dataset (`dailyDua`) |
| Reading goal | the first active daily Quran goal from RIFQ Garden, if the person set one |

Skipping a day loses nothing and there are no streak penalties.

## Tests

- Unit: `tests/unit/evidence.test.ts` (classification, injection, prompt sections, answer check,
  hadith evidence with a renumbered source, daily picks).
- Browser: sections 20 and 21 of `tests/e2e/a11y-flows.mjs`. With
  `E2E_QF=1 E2E_HADITH=1 E2E_AI=1` and the mock server, start Next with
  `ANTHROPIC_API_KEY=e2e ANTHROPIC_BASE_URL=http://127.0.0.1:3199` as well as the QF and Supabase
  variables in docs/HADITH.md.
