# RIFQ (رِفْق) — Faith Without Barriers

**RIFQ** is an adaptive, multilingual Islamic companion built so that blind, Deaf, physically disabled, neurodivergent, and new Muslims can read, hear, and understand the Quran in the way that works best for them.

> *A person's ability should never determine their ability to connect with their faith.*

**Created and maintained by [Temkin236](https://github.com/Temkin236).**

**[Live Demo → rifq-pearl.vercel.app](https://rifq-pearl.vercel.app/)**

---

## Showcase

| Landing Sanctuary (3D) | Dashboard & Ramadan Mode |
|---|---|
| ![RIFQ Landing Sanctuary](docs/screenshots/landing.png) | ![RIFQ Dashboard](docs/screenshots/dashboard.png) |

| Quran Library & Adaptive Reader | Worship — Prayer Times, Qibla & Tasbih |
|---|---|
| ![RIFQ Quran Reader](docs/screenshots/quran.png) | ![RIFQ Worship](docs/screenshots/worship.png) |

| Ramadan Edition | Noor Streak |
|---|---|
| ![RIFQ Ramadan Edition](docs/screenshots/ramadan.png) | ![RIFQ Noor Streak](docs/screenshots/noor.png) |

---

## Key Highlights

- **RIFQ Adaptive Mode**: Read, Listen, Visual Learning, Simple, and Voice modes that adapt the entire interface—not just a settings page.
- **Verified Quran Text**: 114 surahs, 6,236 verses with Uthmani Arabic, English (Saheeh International), Amharic (Sadiq & Sani Habib), and transliteration, cross-checked with SHA-256 integrity.
- **Multilingual & Accessible**: Full English, Amharic (አማርኛ), and Arabic (العربية RTL) support with light, dark, and high-contrast themes.
- **Evidence-First AI Companion**: Cites verified verses (`[S1]`) and reviewed hadith (`[H#]`) with source checks and clear non-fatwa boundaries.
- **Worship & Learning**: Device-calculated prayer times (`adhan-js`), Qibla bearing & compass, Tasbih, Adhkar, Arabic letter & tajweed learning, Quiz & Trivia, and offline PWA support.
- **Real-Time 3D**: Three.js / React Three Fiber scenes with reduced-motion, low-power, and WebGL fallback support.

---

## Run Locally

```bash
npm install
cp .env.example .env.local   # optional: add ANTHROPIC_API_KEY, QF_CLIENT_ID/SECRET, Supabase keys
npm run dev                  # http://localhost:3000
```

## Checks

```bash
npm run typecheck && npm run lint && npm test && npm run build
```
