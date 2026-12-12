# RIFQ (رِفْق) — Faith Without Barriers

RIFQ is an adaptive, multilingual Islamic companion. Its core idea, **RIFQ Adaptive Mode**, changes how the whole app behaves (not just a settings page) so blind, Deaf, physically disabled and neurodivergent Muslims, and new Muslims, can read, hear and understand the Quran in the way that works for them.

> A person's ability should never determine their ability to connect with their faith.

## What works today (Milestone 1)

| Area | Status |
|---|---|
| Verified Quran text: 114 surahs, 6,236 verses, Uthmani Arabic, English (Saheeh International), Amharic (Sadiq & Sani Habib), transliteration | ✅ |
| Quran library: surah + juz navigation, search by name/number, continue reading, bookmarks | ✅ |
| Reader: verse-by-verse recitation (Alafasy / Husary), play/pause, repeat ×1–10, speed 0.5–1.5×, auto-advance, follow-along highlight, captions, Media Session (lock-screen/headset keys) | ✅ |
| Reader: translation switch (English / Amharic / both / Arabic only), Arabic + text size, transliteration, one-verse focus view, go-to-verse, deep links `/quran/2?ayah=255` | ✅ |
| Keyboard shortcuts (J/K/Space/R/B/?), switchable off (WCAG 2.1.4) | ✅ |
| Voice commands (English + Arabic phrases) where the browser supports speech recognition | ✅ |
| Adaptive Mode: Read, Listen, Visual Learning, Simple, Voice | ✅ |
| Accessibility Center: 17 settings in 4 need-based groups, live preview, reset; onboarding flow | ✅ |
| Three interface languages (English, አማርኛ, العربية with full RTL); new languages = one typed dictionary file | ✅ |
| Light / dark / high-contrast themes, reduced motion, text spacing, large targets | ✅ |
| AI Companion: grounded answers with `[S1]` citations to verified verses, voice input, read-aloud, plain-language mode, local history, rate limiting, honest fallback without an API key | ✅ (AI generation needs `ANTHROPIC_API_KEY`) |
| Sign-in and cross-device sync (Supabase) | ⏳ Milestone 2: schema with RLS is in `supabase/migrations/0001_init.sql`; app data is on-device today |
| Dashboard, worship companion (prayer times, Qibla, Hijri), PWA/offline | ⏳ Milestone 3 |
| Learning center, community with moderation, educational captions | ⏳ Milestone 4 |

Nothing in the UI links to a feature that isn't built.

## Trust and safety design

- **Quran text is never typed by hand.** `npm run data:quran` downloads it from published sources, checks 114/6,236 counts in every source, cross-checks every Uthmani verse against Tanzil's independent "Quran Simple" text (minimum consonant-skeleton similarity 0.91, threshold 0.8), and writes SHA-256 hashes to `src/data/quran/manifest.json`. The basmala heading and landing-page verses are read from this dataset too.
- **The AI never writes Arabic Quran text.** It cites sources (`[S1]`), and the app shows the verified Arabic and the named translation beside the answer. Citations that don't match a real source are dropped from display.
- Answers separate translation from explanation, are labelled "Explanation by RIFQ AI. Not a scholarly ruling.", refuse to issue fatwas, admit uncertainty, and say hadith can't be verified here.
- API key is server-only; requests are validated (roles, alternation, length caps), rate-limited (8/min/IP), errors are generic to the client.
- Accessibility preferences, bookmarks and conversations stay in the browser's localStorage. No analytics, no ads.

## Demo script (≈2 minutes)

1. Open `/` → **Explore RIFQ** → onboarding: choose a language, pick **Listen** mode, adjust text size.
2. **Open the Quran** → Al-Baqarah → type `255` in **Go to verse**.
3. Press **Play** (or Space): the verse is recited and highlighted; set repeat to 3×.
4. Switch translation to **Amharic**.
5. Click **Ask about this verse** → companion opens focused on 2:255 → ask "Explain this in simple words". Show the cited verse card with verified Arabic.
6. Switch the header mode to **Simple** (one verse, larger text, fewer controls), then **Visual Learning** (captions during recitation), and toggle **العربية** to show full RTL.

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

Import the repo, set `ANTHROPIC_API_KEY` in Project → Settings → Environment Variables, deploy. 116 pages are prerendered; `/api/companion` runs on the Node runtime.

## Tests (current results)

- TypeScript strict, ESLint (Next + React Compiler rules): clean.
- Unit tests (Vitest): 25/25 — dataset integrity, verse refs, search in 3 languages, request validation, grounding, rate limit, preference sanitising, mode presets, voice commands, i18n key/placeholder parity.
- Browser tests (`tests/e2e/a11y-flows.mjs`, Chrome + axe-core, WCAG 2.0/2.1/2.2 A+AA rules): 77/77 — axe on 6 pages × 4 presentations (light, dark, Arabic RTL high-contrast, Amharic Simple mode), no horizontal scroll at 390 px, keyboard-only reader flow, recitation play/auto-advance/pause, Amharic switch on 2:255, Simple mode, companion grounding, API validation.

Automated checks don't prove WCAG conformance. Not yet done: testing with NVDA/JAWS/VoiceOver/TalkBack and with disabled users.

## Known limitations

- Amharic and Arabic interface text was drafted by the team and needs native-speaker review (the Quran translations themselves are published works).
- Recitation and AI answers need a network connection; recitation comes from the Islamic Network CDN.
- Search is lexical (BM25 with light Arabic stemming and Amharic skeleton matching), not semantic; no tafsir or hadith corpus is bundled yet.
- Voice commands depend on the browser (Chrome, Edge, Safari); Amharic voice commands are not supported, and text-to-speech for Amharic depends on the device having an Amharic voice.
- Rate limiting is per server instance.
- Translation licences: Tanzil translations are for non-commercial use with attribution; check terms before commercial use.

## Project structure

```
scripts/build-quran-data.mjs   verified data pipeline
src/data/quran/                generated dataset + manifest
src/lib/prefs                  preferences store, modes, pre-paint script
src/lib/i18n                   en / am / ar dictionaries
src/lib/quran                  metadata, loaders, refs, search, reading store
src/lib/ai                     validation, retrieval, prompt, rate limit, chat store
src/components                 ui, layout, landing, quran, a11y, companion
supabase/migrations            Postgres schema with RLS (Milestone 2)
docs/BLUEPRINT.md              architecture, schema, API contracts, milestones
docs/PITCH.md                  hackathon pitch
```
