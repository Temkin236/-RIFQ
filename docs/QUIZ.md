# RIFQ Quiz & Trivia (M4)

Maintainer: Temkin236.

## Where questions come from

1. **Quran Knowledge, computed from the verified dataset** (`src/lib/quiz/generate.ts`). These cover the surah's number in the Mushaf, how many verses it has (multiple choice and true/false), putting surahs in Mushaf order, matching surahs to their numbers, which juz a surah begins in, and naming the surah of a verse (Quran Challenge). Every fact comes from `src/data/quran` (QuranEnc Uthmani text with Tanzil metadata, cross-checked at build time). Every question names that source, and verse questions link to the reader. Nothing is written by AI.
2. **Reviewed questions** (`quiz_questions`, migration `0005_quiz.sql`) for every other category (Sahih Hadith, Prophets, Seerah, Fundamentals, Pillars, Adhkar, Ramadan, History, Vocabulary). A question is served only when `status = 'approved'` and `publication = 'published'`. The database refuses to publish without a reviewer name and review time. A hadith question must cite an approved `hadith_records` row. The server validates each record's shape again and drops anything malformed (`src/lib/quiz/validate.ts`). `claim_kind` separates `fact`, `explanation` and `disagreement`. AI drafts (`author_kind = 'ai_draft'`) follow the same review path.

Categories without reviewed questions show an honest empty state. They are never filled with invented content.

## Modes

| Mode | Behaviour |
|---|---|
| Daily Challenge | 5 questions seeded by the learner's local date, the same for everyone that day. The server refuses dates more than about a day from its own. |
| Quick Trivia | 5 mixed questions |
| Learn Mode | Pick any category, no timer, explanation after every answer |
| Challenge Mode | 10 questions at a chosen difficulty, optional 30-second timer (announced at 10 seconds) |
| Quran Challenge | Identify the surah of a verified verse (Arabic plus the named translation) |
| Hadith Challenge | Reviewed hadith questions only (currently empty until some are published) |
| Review Mistakes | Replays missed questions. Answering correctly clears them. |
| Personal Learning Path | Suggests the categories with the lowest accuracy among those tried at least 3 times. It never labels the learner. |

Question types: multiple choice, true/false, match (one select per item), order (move up and down buttons), and identify a reference. Fill-in-the-missing-word and scenario questions are not generated: a missing-word question needs exact-wording review, and scenarios need scholarly review. Both can be added later as reviewed records.

## Scores

Scores are private and kept on the device (`rifq.quiz.v1`). They cover questions answered, correct answers, accuracy, personal bests per mode, and recent versus earlier accuracy. There are no leaderboards, no streak penalties, and nothing that ranks faith or worth. `quiz_attempts` and `quiz_answers` exist with owner-only RLS for account sync, which is not wired up yet.

## Reviewing questions

Reviewers (`content_reviewers`, shared with the hadith workflow) use the RPCs below. Both write to `content_review_history`:
- `submit_quiz_question(jsonb)` creates a pending question.
- `review_quiz_question(id, status, publish, reviewer_name, note)` approves, publishes or retires it.

There is no review screen for quiz questions yet; this milestone uses SQL or a script.
