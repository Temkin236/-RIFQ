# BuildGood submission notes: RIFQ, Faith Without Barriers

**Build name:** RIFQ, Faith Without Barriers
**Maintainer:** Temkin236
**Repository:** https://github.com/Temkin236/-RIFQ

**One line:** An accessible, multilingual Quran and Islamic learning companion bringing verified Quran content, authentic Hadith, adaptive learning and joyful Ramadan challenges to Muslims of different abilities.

## Demo path (under four minutes, every step is a real feature)

1. Open `/onboarding`. Choose a language (English, Amharic or Arabic) and an Adaptive Mode (Listen, Read, Visual, Simple or Voice).
2. On `/dashboard`, set **Ramadan Mode** to "On (preview now)". The theme, greeting, navigation and dashboard change at once, with no reload. During the real month of Ramadan it switches on by itself, from the Umm al-Qura Hijri date in the person's time zone (adjustable ±2 days for local moon sighting).
3. **Continue reading** a verse in the Quran reader. Play the recitation, or read the translation. The Arabic comes from the verified dataset.
4. Open `/ramadan`. It has the verse of the day, the hadith of the day, Suhoor and Iftar times, the Ramadan quiz and a private reflection.
   - The hadith of the day comes from approved references only. Without the hadith library connected, the card says so.
   - Suhoor (Fajr) and Iftar (Maghrib) are computed with the adhan library for the saved location. With no location, nothing is shown.
   - The Ramadan quiz honestly says "unavailable" until reviewed questions are published.
5. Take the **Daily Quran Challenge** at `/quiz`. When the quiz is finished, a **Golden Ramadan Date** appears: the first treat of the day.
6. Open `/noor`. The Noor Streak shows the current and best streak, the week and month calendars, the next milestone treat, the dates-and-sweets collection and recent learning.
7. Ask the **AI Companion** about the verse.
   - The answer cites the verse ([S1]) and runs a source check.
   - A ruling question shows a "This is not a fatwa" notice.
   - It needs `ANTHROPIC_API_KEY`. Without the key, the companion shows the verified verses and labels the AI part as switched off.
8. Come back the next day. The streak continues and a new treat appears. A missed day is never held against the person.

## Ramadan need

During Ramadan, many people read more Quran and learn more than at any other time. Disabled Muslims and new Muslims often find apps that assume one way of seeing, hearing and reading. RIFQ adds:

- a short daily routine: a verse, a reviewed hadith, a question and a reflection;
- honest Suhoor and Iftar times;
- a gentle, private streak.

All of it works with screen readers, captions, simple language, high contrast and reduced motion.

## Who it's for

- Muslims who are blind or have low vision, Deaf or hard of hearing, physically disabled, or neurodivergent.
- New Muslims.
- Families in Ethiopia and beyond who read in Amharic, Arabic or English.

## Key decisions

- **No content is invented.** AI never writes Arabic Quran text.
  - Hadith appear only after a reviewer approves the reference and grade, and the text is fetched live and checked against it.
  - Quiz topics other than Quran Knowledge stay empty until reviewed questions exist.
  - Prayer times are computed, never guessed.
- **Ramadan comes from the Hijri calendar, not a fixed date.** The person can preview it, switch it off, or shift the date for local moon sighting.
- **The streak is fair.**
  - Only real learning counts: reading a verse, listening to a verse, finishing a lesson, finishing a quiz, or studying a reviewed hadith for 20 seconds. Opening the app doesn't count.
  - Every activity has a fixed id, so nothing counts twice.
  - Treats are worked out from that activity record, so they can't be duplicated or faked.
  - Progress is private, there are no rankings, and there is no paid streak protection.
  - The treats are decorative learning keepsakes, not religious reward.
- **On-device first.** Progress is saved on the device and keeps working offline. It syncs to the account when signed in (Supabase, row-level security).

## Accessibility notes (what was tested, and what was not)

- **Automated checks:** every page is checked with axe-core in light, dark, Arabic right-to-left with high contrast, and Amharic Simple mode. Ramadan and Noor pages are also checked in dark Ramadan Mode and on 390 px phones in Arabic and Amharic, including a no-horizontal-scroll check. All pass in the browser test suite.
- **Behaviour:** reduced motion stops every Ramadan animation. High contrast and Simple mode hide the decoration. The reward reveal never takes focus and is announced politely.
- **Not yet done:** testing with real screen-reader users, a live compass test on phones, and native-speaker review of the Amharic and Arabic text. RIFQ does not claim WCAG conformance.

## Tools, data and credits

- **Built by** Temkin236.
- **Code:** Next.js, React, TypeScript, Tailwind CSS, Supabase, adhan (prayer times), three.js / react-three-fiber, Vitest, Playwright and axe-core.
- **Quran text:** quran-json (QuranEnc Uthmani), cross-checked against Tanzil.
- **Translations:**
  - English: Saheeh International.
  - Amharic: Sadiq & Sani Habib, via fawazahmed0/quran-api.
- **Recitation:** cdn.islamic.network.
- **Tafsir and hadith:** Sunnah.com data through the Quran Foundation API (needs production credentials).
- **AI provider:** the companion uses the Anthropic API on the server. This is disclosed in the app.

## What still needs people before launch

- A public host. Importing the repository into Vercel is the simplest option.
- Production credentials for the Quran Foundation API.
- A Supabase project with migrations 0001–0006 applied.
- `ANTHROPIC_API_KEY` on the server.
- Reviewers for hadith references and quiz questions, and scholar review of the adhkar and tajweed text.
