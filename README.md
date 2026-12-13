# RIFQ (رِفْق) — Faith Without Barriers

RIFQ is an adaptive, multilingual Islamic companion. Its core idea, **RIFQ Adaptive Mode**, changes how the whole app behaves (not just a settings page) so blind, Deaf, physically disabled and neurodivergent Muslims, and new Muslims, can read, hear and understand the Quran in the way that works for them.

> A person's ability should never determine their ability to connect with their faith.

**Created and maintained by [Temkin236](https://github.com/Temkin236).** RIFQ is the product name; third-party sources are credited on the in-app About page (`/about`) and below.

## Best features

Screenshots of the current `main` build, taken in a local headless Chrome. Recitation audio and AI answers are not shown because they need network services and keys.

| | |
|---|---|
| ![Landing page with the real-time 3D sanctuary arch](docs/screenshots/home-3d.png) | ![Ramadan dashboard with Suhoor and Iftar times](docs/screenshots/dashboard-ramadan.png) |
| **Faith Without Barriers.** The landing page with a real-time 3D sanctuary (Three.js). It switches to still artwork for reduced motion, Simple mode and high contrast. | **Ramadan dashboard.** Greeting, Hijri date, and Suhoor and Iftar calculated on the device from Fajr and Maghrib for the chosen location. Shown here in preview mode, since today is not in Ramadan. |
| ![Quran reader for Al-Fatihah with translation and layout controls](docs/screenshots/quran-reader.png) | ![Accessibility Center with Read, Listen, Visual Learning, Simple and Voice modes](docs/screenshots/accessibility-center.png) |
| **Quran reader.** Verified Uthmani text with English or Amharic translation, recitation player, reading progress, text sizes and focus view. | **Accessibility Center.** Adaptive modes (Read, Listen, Visual Learning, Simple, Voice) that change how the whole app behaves. |
| ![Ramadan page in dark theme with the Ramadan Mode switch](docs/screenshots/ramadan-dark.png) | ![Noor Streak with current and best streak and week and month calendars](docs/screenshots/noor-streak.png) |
| **Ramadan Mode.** Turns on automatically from the Umm al-Qura month in the person's time zone, with a moon-sighting adjustment and a manual switch that applies without a reload. | **Noor Streak.** A private record of learning days (reading verses, lessons, quizzes, reviewed hadith). Opening the app alone does not count, and there are no rankings. This screenshot shows one real day of reading. |
| ![Quiz and Trivia page with Daily Challenge, Quick Trivia and Learn Mode](docs/screenshots/quiz.png) | ![Qibla page with direction in words and a 3D compass](docs/screenshots/qibla-3d.png) |
| **Quiz & Trivia.** Quran questions computed from the verified dataset, each with an explanation and a source. Other topics appear only after reviewed questions are published. | **Qibla.** Direction and distance in words, plus a 3D compass and an optional live device compass. |
| ![Quran reader in Arabic with right-to-left layout on a phone](docs/screenshots/arabic-rtl-phone.png) | ![Amharic dashboard in Simple mode on a phone](docs/screenshots/amharic-simple-phone.png) |
| **العربية.** Full right-to-left layout on a phone. | **አማርኛ.** Amharic interface in Simple mode on a phone, with the next prayer time. |

## What works today (Milestones 1–4 + redesign)

| Area | Status |
|---|---|
| Verified Quran text: 114 surahs, 6,236 verses, Uthmani Arabic, English (Saheeh International), Amharic (Sadiq & Sani Habib), transliteration | ✅ |
| Quran library and reader: recitation (Alafasy / Husary) with repeat, speed, auto-advance, follow-along, captions; translation switch, text sizes, focus view, deep links, bookmarks, keyboard shortcuts, voice commands | ✅ |
| Adaptive Mode (Read, Listen, Visual Learning, Simple, Voice) and Accessibility Center | ✅ |
| English, አማርኛ and العربية (full RTL); light, dark and high-contrast themes | ✅ |
| AI Companion with `[S1]` citations to verified verses, voice input, read-aloud | ✅ (generation needs `ANTHROPIC_API_KEY`) |
| Dashboard: greeting with Hijri date, prayer card, continue reading, verse of the day, Quranic dua of the day, reading and learning progress, community, companion | ✅ |
| Profile: JSON export of all on-device data, delete on-device data, delete synced data | ✅ |
| Email sign-in and sync of preferences, bookmarks, reading and learning progress (Supabase, RLS) | ✅ (tested against a mocked Supabase; needs a real project) |
| Worship: prayer times calculated on the device (adhan-js, 12 methods, Hanafi/standard Asr), device / city / coordinate location, Hijri date, Qibla bearing in words plus live compass, tasbih with targets, haptics and keyboard, adhkar and duas with sources | ✅ |
| Offline: service worker, installable web app, "save all 114 surahs" for offline reading, offline banner and page, sync resumes on reconnect | ✅ (tested offline in Chrome) |
| RIFQ Learn: Arabic letters with quizzes, vowel marks, reading practice on 6 short surahs, tajweed foundations, progress tracking | ✅ |
| Community: events, announcements, volunteer and support posts with accessibility details, submissions held for review, reports, moderator review page (migration `0002`) | ✅ (needs a real Supabase project; no sample posts are shown) |
| Tafsir and hadith for each verse from the Quran Foundation Content API (tafsir choice, source and author shown, hadith with collection, number and grade; loading, empty, failure and retry states) | ✅ (needs `QF_CLIENT_ID` / `QF_CLIENT_SECRET`; tested against a local mock of the documented API, not yet against the live API) |
| RIFQ Garden: private growth record with streaks (local time zone, pausable, never punishing), personal goals, milestones and six collectibles, an illustrated garden with a text alternative, month calendar, notes kept on the device, record correction, privacy switches, dashboard preview. Rules in [docs/GARDEN.md](docs/GARDEN.md) | ✅ (account sync tested against a mocked Supabase; the database functions are tested on PostgreSQL 16) |
| Quran library: search by surah, by reference, by passage name, and by the words of the verses and their translations (`/api/quran/search`, server-side BM25 index, translation named on results) | ✅ |
| Recitation seek bar inside each verse (keyboard and screen-reader operable range with spoken position) | ✅ |
| Sahih Hadith Library (`/hadith`): reviewed Bukhari and Muslim references linked to verses, live text from Sunnah.com via the Quran Foundation API with Arabic and English shown separately, grade and grader, source link, reference and verse search, bookmarks and history on the device, reviewer queue (`/hadith/review`), migration `0004`. Rules in [docs/HADITH.md](docs/HADITH.md) | ✅ (needs Quran Foundation credentials, Supabase, an import run and reviewers; tested against local mocks) |
| Quiz & Trivia (`/quiz`): Daily Challenge, Quick Trivia, Learn, Challenge (optional timer), Quran Challenge, Hadith Challenge, Review Mistakes, learning-path suggestions; multiple choice, true/false, match, order and identify-the-surah questions computed from the verified Quran dataset; other categories only from reviewed records (migration `0005`); private, non-competitive scores. Rules in [docs/QUIZ.md](docs/QUIZ.md) | ✅ (only Quran Knowledge has questions until reviewed questions are published) |
| Evidence-first companion: questions classified (ruling, hadith, Quran, general, prompt injection) before any model call; reviewed hadith cited as [H#] with grade and grader; no model call without verified evidence; a source check after every answer; a not-a-fatwa notice for ruling questions. Daily RIFQ (`/daily`): verse, reviewed hadith, question, learning topic, Quranic dua and optional reading goal for the local date. Rules in [docs/EVIDENCE.md](docs/EVIDENCE.md) | ✅ (model path tested against a scripted stand-in; hadith needs the same setup as the library) |
| Ramadan Edition: Ramadan Mode switches on from the Umm al-Qura Hijri month in the person's time zone (±2-day moon-sighting adjustment), with a manual preview/off toggle that applies without a reload; emerald, gold and midnight theme with an optional night sky and lanterns (off for reduced motion, high contrast and Simple mode); Ramadan dashboard, `/ramadan` page (Suhoor and Iftar from computed Fajr and Maghrib, Ramadan quiz on reviewed questions only, reflection, monthly journey). Noor Streak (`/noor`): finished quizzes and studied reviewed hadith now count (migration `0006`), week and month calendars, dates and sweets collection with milestone treats at 1, 3, 7, 14 and 30 days, a once-a-day reward reveal. Submission notes in [docs/BUILDGOOD.md](docs/BUILDGOOD.md) | ✅ (Ramadan quiz stays unavailable until reviewed Ramadan questions are published) |
| Installable app (PWA): "Install RIFQ" button that uses the browser's own dialog (instructions for Safari on iPhone and iPad), manifest with Ramadan shortcuts and wide and narrow screenshots, Ramadan pages kept for offline use. About Ramadan (`/ramadan/about`) in English, Amharic and Arabic: the fast, Suhoor and Iftar, the Quran, Laylat al-Qadr and Eid, with verses 2:183, 2:185 and 97:1–5 shown from the verified text; a Ramadan button in the header | ✅ (explanations await scholarly review; Amharic and Arabic text needs native review) |
| About page with maker credit, content principles, source and AI-provider attribution | ✅ |
| Visual identity: emerald and gold tokens, glass depth components, mobile tab bar | ✅ |
| Real-time 3D (Three.js + React Three Fiber): landing sanctuary, dashboard journey rings from saved data, 3D Qibla compass, tasbih bead ring, reader header ornaments. Lazy-loaded per scene, paused off screen, still frames under reduced motion, lighter phone scenes, adaptive pixel ratio, context-loss and error fallback to the static artwork, "3D scenes" switch in the Accessibility Center (also off in Simple mode and high contrast) | ✅ |

## Trust and safety design

- **Quran text is never typed by hand.** `npm run data:quran` downloads it from published sources, checks 114/6,236 counts in every source, cross-checks every Uthmani verse against Tanzil's independent "Quran Simple" text (minimum consonant-skeleton similarity 0.91, threshold 0.8), and writes SHA-256 hashes to `src/data/quran/manifest.json`. The basmala heading and landing-page verses are read from this dataset too.
- **The AI never writes Arabic Quran text.** It cites sources (`[S1]`), and the app shows the verified Arabic and the named translation beside the answer. Citations that don't match a real source are dropped from display.
- Answers separate translation from explanation, are labelled "Explanation by RIFQ AI. Not a scholarly ruling.", refuse to issue fatwas, admit uncertainty, and say hadith can't be verified here.
- API key is server-only; requests are validated (roles, alternation, length caps), rate-limited (8/min/IP), errors are generic to the client.
- Accessibility preferences, bookmarks and conversations stay in the browser's localStorage unless the person signs in; then preferences, bookmarks, reading and learning progress sync. Location and tasbih data never leave the device. No analytics, no ads.
- **Prayer times are calculated, never invented**: adhan-js computes them on the device from the chosen coordinates, date, method and Asr convention. Unit tests cross-check them against an independent solar-position calculation. Nothing is shown until the person picks a location.
- **Adhkar**: Quranic entries store only verse references and render the verified text. Hadith entries are limited to well-known narrations with collection and number; their English meanings are marked for scholarly review, and no unreviewed Amharic rendering is shown.
- **Community** shows only moderator-approved posts from the database (RLS: approved posts are public, members insert pending posts, only moderators in the `moderators` table can review). No placeholder events or testimonials.

## Demo script (≈2 minutes)

1. Open `/` → **Explore RIFQ** → onboarding: choose a language, pick **Listen** mode, adjust text size.
2. **Open the Quran** → Al-Baqarah → type `255` in **Go to verse**.
3. Press **Play** (or Space): the verse is recited and highlighted; set repeat to 3×.
4. Switch translation to **Amharic**.
5. Click **Ask about this verse** → companion opens focused on 2:255 → ask "Explain this in simple words". Show the cited verse card with verified Arabic.
6. Switch the header mode to **Simple** (one verse, larger text, fewer controls), then **Visual Learning** (captions during recitation), and toggle **العربية** to show full RTL.
7. Open **Worship** → choose Addis Ababa → prayer times and next prayer; open **Qibla** for the bearing in words; tap the **Tasbih** a few times with Space.
8. Open **Learn** → Arabic letters → answer the quiz; then show the dashboard's learning progress.
9. On **Quran**, save all surahs for offline use, turn off the network, and open a surah.

## Run locally

```bash
npm install
cp .env.example .env.local   # add ANTHROPIC_API_KEY for AI explanations (optional)
npm run dev                  # http://localhost:3000
```

Checks:

```bash
npm run typecheck && npm run lint && npm test && npm run build
npx next start -p 3100 &
BASE_URL=http://localhost:3100 CHROME_PATH=/path/to/chrome npm run test:e2e
```

## Deploy (Vercel)

Import the repo and set environment variables in Project → Settings → Environment Variables:

- `ANTHROPIC_API_KEY` (server only) for AI explanations.
- `QF_CLIENT_ID` and `QF_CLIENT_SECRET` (server only) for tafsir and hadith. Create a Backend/server app in the [Quran Foundation Developer Console](https://dev-console.quran.foundation/projects/new). Optional: `QF_ENV=prelive` (surahs 1 and 2 only) and `QF_SCOPE_MODE=legacy` for older credentials. See [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md).
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` for sign-in, sync and the community. Run `supabase/migrations/0001_init.sql`, `0002_community_moderation.sql`, `0003_garden.sql`, `0004_hadith.sql`, `0005_quiz.sql` and `0006_noor.sql` in the Supabase SQL editor, enable email sign-in, add your site URL to the auth redirect list, and add moderators with `insert into public.moderators (user_id) values ('<auth user id>');`.

The service worker (`public/sw.js`) is registered only in production builds.

## Tests (current results)

- TypeScript strict, ESLint (Next + React Compiler rules): clean.
- Unit tests (Vitest): 100/100 (the Quran Foundation client test also checks the descriptive `RIFQ/<version> (+repo; maintainer Temkin236)` User-Agent), including prayer times cross-checked against an independent NOAA solar calculation for four cities, high-latitude behaviour, Qibla bearings against published values, adhkar references, learning and community validation.
- Browser tests (`tests/e2e/a11y-flows.mjs`, Chrome + axe-core, WCAG 2.0/2.1/2.2 A+AA rules): 281/281 on the default build, 307/307 with the mock Quran Foundation and PostgREST (`E2E_QF=1 E2E_HADITH=1`) and 242/242 on a build with a mocked Supabase project (the Quran Foundation checks add 12 more when run against the local mock). Database tests: `tests/sql/run.sh`, 60/60 (garden 28, hadith 21, quiz 11) plus down-migration checks, on PostgreSQL 16. Covers axe on 19 pages × 4 presentations (light, dark, Arabic RTL high-contrast, Amharic Simple mode), no horizontal scroll at 390 px, keyboard reader flow, recitation, prayer times and Hanafi Asr, Qibla text and no-sensor fallback, tasbih by keyboard with persistence, adhkar counting, letter quiz, learning progress, Simple and Listen mode behaviour, and offline use (all 114 surahs saved, saved surah and tasbih offline, offline page, companion notice). The 3D checks confirm each scene is drawn by Three.js in a real WebGL context (renderer revision, draw calls, triangle counts, non-blank canvas), that it pauses off screen, renders on demand under reduced motion, uses the light tier on phones, recovers from a lost WebGL context, and that every page still works with WebGL blocked or the 3D switch off.

Automated checks don't prove WCAG conformance. Not yet done: testing with NVDA/JAWS/VoiceOver/TalkBack and with disabled users.
- Demo journeys covered end to end: a blind user (keyboard only, Listen mode, passage search, recitation with announcements, companion with verse references), a deaf user (Visual Learning mode, captions, letter articulation, reading without audio) and a general user (dashboard, prayer, Qibla, reading progress).

## Known limitations

- Amharic and Arabic interface text was drafted by the team and needs native-speaker review (the Quran translations themselves are published works).
- Recitation audio and AI answers need a network connection; audio is not cached offline.
- 3D was tested in headless Chrome with software WebGL (SwiftShader), where it gets the light scene and, being too slow to animate, a still image. It still needs checking on real phones, GPUs and Safari for frame rate and battery use.
- The live Qibla compass depends on the phone's sensors and browser; it was tested only for the no-sensor path. The bearing text always works.
- Hadith adhkar meanings, tajweed summaries and the Amharic and Arabic interface text need review by qualified people. Amharic lesson explanations for vowel marks and tajweed fall back to English.
- Un-completing a lesson on one device doesn't remove it from the account (sync merges completed lessons by union).
- Search is lexical (BM25 with light Arabic stemming and Amharic skeleton matching), not semantic. Tafsir and hadith come from the Quran Foundation API when it is configured; nothing is bundled, and the AI Companion does not yet draw on them.
- The Quran Foundation integration was built from the official docs and SDK and tested against a local mock; it has not been run against the live API because this build environment can't reach it. Tafsir is offered in English and Arabic as the API lists them; Amharic readers see English tafsir with a note. Hadith are requested in English, the only language the docs show.
- Voice commands depend on the browser (Chrome, Edge, Safari); Amharic voice commands are not supported, and text-to-speech for Amharic depends on the device having an Amharic voice.
- Rate limiting is per server instance.
- RIFQ Garden: reading counts after 5 seconds on a verse, which can't prove attention; acts of kindness are self-reported. Offline activity older than 14 days stays on the device and isn't added to the account. A goal deleted on one device while offline can come back from the account on the next sync.
- Translation licences: Tanzil translations are for non-commercial use with attribution; check terms before commercial use.

## Project structure

```
scripts/build-quran-data.mjs   verified data pipeline
src/data/quran/                generated dataset + manifest
src/lib/prefs                  preferences store, modes, pre-paint script
src/lib/i18n                   en / am / ar dictionaries
src/lib/quran                  metadata, loaders, refs, search, reading store
src/lib/ai                     validation, retrieval, prompt, rate limit, chat store
src/lib/worship                prayer times, Qibla, Hijri, adhkar data, worship store
src/lib/learn                  curriculum and progress store
src/lib/community              post types and validation
src/components                 ui, layout, landing, quran, a11y, companion, dashboard, worship, learn, community, offline
public/sw.js                   offline service worker
supabase/migrations            Postgres schema with RLS (0001) and community moderation (0002)
docs/EVIDENCE.md               companion evidence rules, Daily RIFQ
docs/BUILDGOOD.md              BuildGood submission notes and demo path
docs/BLUEPRINT.md              architecture, schema, API contracts, milestones
docs/PITCH.md                  hackathon pitch
```

## Credits

- Product, design and engineering: **Temkin236** (creator and maintainer).
- Quran text and translations: see "Trust and safety design" and the in-app About page.
- AI explanations, when enabled, are generated server-side by Anthropic's Claude model. Anthropic is the model provider; RIFQ is independent of it.
