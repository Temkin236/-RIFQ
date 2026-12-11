# RIFQ (رِفْق) — Product & Engineering Blueprint

_Faith Without Barriers._ This blueprint is the working plan for the codebase. It separates what is built from what is planned; see the "Status" column in §8.

## 1. Audit (Phase 1)

- **Starting point:** no existing repository was attached, so there was no prior code to preserve. The app was scaffolded fresh with `create-next-app` (Next.js 16.5, React 19.3, TypeScript, Tailwind CSS 4, ESLint 10, Cache Components on).
- **Constraints found:** the build sandbox's network only reaches package registries and GitHub, so Quran data is downloaded at build time from npm/GitHub and bundled; audio CDNs and the Claude API cannot be exercised from the sandbox and are tested in the browser at runtime.
- **Risks:** (1) authenticity of Quran text, (2) AI hallucinating verses or rulings, (3) accessibility claims without testing, (4) Amharic/Arabic rendering, (5) secrets leaking to the client. Each has a mitigation below.

## 2. Architecture

```
Browser (Next.js client components)
 ├─ Preferences store (useSyncExternalStore + localStorage, pre-paint script)
 │   language · adaptive mode · theme · contrast · motion · type scales · reader options
 ├─ i18n dictionaries (en, am, ar) — add a language = add one file + one registry line
 ├─ Quran reader  ── per-ayah audio from cdn.islamic.network (Alafasy / Husary)
 ├─ Companion chat ── POST /api/companion (NDJSON stream)
 └─ Web Speech API (voice input, TTS) — feature-detected, never assumed

Next.js server (Node runtime, Vercel)
 ├─ Static surah pages (114, generateStaticParams) from bundled verified JSON
 ├─ /api/companion: validate → rate-limit → retrieve (refs + BM25) → Claude (stream) → NDJSON
 └─ Supabase (Auth, Postgres with RLS) for signed-in sync — optional; guest mode works fully on-device

Data pipeline: scripts/build-quran-data.mjs → src/data/quran/* (+ manifest with SHA-256 + verification)
```

**Key trade-offs**

| Decision | Why | Cost |
|---|---|---|
| Bundle Quran text instead of calling an API at runtime | Text can be verified once, offline reading later, no runtime dependency for the core feature | ~6.7 MB of JSON in the repo; regenerate with the script |
| Preferences on-device by default, Supabase optional | Disability-related preferences are sensitive; nothing leaves the device unless the user signs in | Cross-device sync only after sign-in |
| Client-side language switching (no `/[lang]` routes) | Language is a personal preference that must follow the user everywhere, static pages stay static | A single-frame English render before hydration for am/ar users (dir/lang are set pre-paint) |
| The AI never writes Arabic Quran text | Removes the main hallucination risk: verified Arabic is shown from source cards, the model cites `[S1]` | Answers reference verses rather than quoting Arabic inline |
| In-memory rate limiting | No extra infrastructure for the hackathon | Per-instance only; swap for Upstash/Supabase-backed limiter in production |

## 3. Pages

| Route | Purpose |
|---|---|
| `/` | Landing: mission, adaptive modes, why it matters, trust & sources |
| `/onboarding` | 3 steps: language → preferred experience → fine-tune |
| `/dashboard` | Personal home: continue reading, daily verse, prayer, shortcuts |
| `/quran` | Library: surah list, juz list, filter |
| `/quran/[surah]` | Reader: Arabic, translations, audio, bookmarks, keyboard/voice nav (`?ayah=` deep-link) |
| `/companion` | AI Quran companion (`?ref=2:255` focuses a verse) |
| `/accessibility` | Accessibility center: modes + every individual setting, live preview |
| `/worship` | Prayer times (adhan, on-device calculation), Qibla, Hijri date, tasbih, adhkar |
| `/learn` | Guided lessons, daily goal, progress |
| `/community` | Events & accessible mosques (moderated) |
| `/auth/sign-in` | Supabase email auth, or a clear guest-mode notice when not configured |
| `/profile` | Account, data export/delete, preferences |

## 4. Component hierarchy (main pieces)

```
RootLayout
 ├─ PrefsScript (pre-paint) · PrefsProvider · I18nProvider · Announcer (aria-live)
 ├─ SkipLink · SiteHeader (Nav · LanguageSwitcher · ModeSwitcher · ThemeToggle) · SiteFooter
 └─ page
     QuranReader
      ├─ ReaderToolbar (translation, transliteration, type sizes, go-to-verse, shortcuts help)
      ├─ AyahList → AyahCard (Arabic, translation, actions: play, bookmark, ask AI, copy ref)
      ├─ FocusView (one ayah at a time — Simple/Listen modes)
      └─ AudioDock (play/pause, prev/next, repeat, speed, reciter, progress, visual indicator)
     Companion
      ├─ ConversationList · SuggestedQuestions · MessageList → Message → SourceCard
      └─ Composer (text, voice input, language, plain-language toggle)
```

## 5. Database schema (Supabase / Postgres) — `supabase/migrations/0001_init.sql`

- `profiles(id → auth.users, display_name, created_at)`
- `preferences(user_id PK, language, adaptive_mode, settings jsonb, updated_at)` — accessibility settings live here, private by RLS, never joined into public views
- `bookmarks(id, user_id, surah, ayah, note, created_at, unique(user_id,surah,ayah))`
- `reading_progress(user_id, surah, last_ayah, updated_at, PK(user_id,surah))`
- `learning_progress(user_id, lesson_id, status, completed_at)`
- `worship_preferences(user_id PK, calc_method, madhab, location_label, reminders jsonb)`
- `conversations(id, user_id, title, lang, created_at)` · `messages(id, conversation_id, role, content, sources jsonb, created_at)`
- `community_events(id, title, description, starts_at, location, accessibility jsonb, status, created_by)` · `reports(id, event_id, reporter, reason, created_at)`
- `notifications(id, user_id, kind, payload jsonb, read_at, created_at)`

RLS: every user-owned table is `user_id = auth.uid()` for all operations. `community_events` readable when `status='approved'`, insertable by authenticated users as `pending`.

## 6. API contracts

`POST /api/companion`
```jsonc
// request
{ "messages": [{ "role": "user"|"assistant", "content": "string ≤ 2000" }], // ≤ 20 turns
  "lang": "en"|"am"|"ar", "simple": boolean, "focusRef": "2:255"? }
// response: application/x-ndjson, one JSON object per line
{ "type": "sources", "sources": [{ "id": "S1", "surah": 2, "ayah": 255, "surahName": "...", "ar": "...", "en": "...", "am": "..." }] }
{ "type": "notice", "code": "ai_unconfigured" }      // when no API key: retrieval-only answer
{ "type": "text", "text": "..." }                    // streamed deltas
{ "type": "done" } | { "type": "error", "code": "rate_limited"|"invalid"|"upstream" }
```
Errors: 400 invalid input, 429 rate limited (with `Retry-After`), 500 generic message (details only in server logs).

## 7. Design system

- **Color tokens** (CSS variables, light/dark/high-contrast): emerald `--brand` (#0B5D45 light / #5FD3A8 dark), ivory `--surface` (#FBF8F1), cream `--surface-2` (#F3EDE0), champagne gold `--accent` (#B8925A, decorative only; text uses `--accent-ink` #7A5A2B for 4.5:1), ink `--fg` (#1B2420).
- **Type:** Fraunces (display), Inter (UI), Amiri Quran (Quran text), Noto Naskh Arabic (Arabic UI), Noto Sans Ethiopic (Amharic). Base 17px, scalable 0.9–1.6× via `--font-scale`; Arabic Quran scale independent.
- **Shape & depth:** 14–20px radii, 1px warm borders, soft two-layer shadows, subtle 8-point girih pattern as SVG background at ≤6% opacity (hidden in high-contrast and simple mode).
- **Motion:** 150–250ms ease-out transitions only; all disabled under `prefers-reduced-motion` or the in-app setting.
- **Focus:** 3px emerald outline + 2px offset (gold in dark mode), never removed.
- **Targets:** ≥44×44px by default; "large targets" setting raises to 56px.

## 8. Milestones

| # | Scope | Status |
|---|---|---|
| M1 | Data pipeline · design system · i18n (en/am/ar, RTL) · landing · Quran library + reader + audio · accessibility center + onboarding + Adaptive Mode · AI companion with grounded sources · tests | in progress |
| M2 | Supabase auth + sync (prefs, bookmarks, progress, conversations) · dashboard · profile | planned |
| M3 | Worship companion (prayer times, Qibla, Hijri, tasbih, adhkar) · PWA install + offline reader | planned |
| M4 | Learn center · community with moderation · captions · demo script, README, pitch | planned |
