# Builder API integrations

Status of each API named in the RIFQ 2.0 brief, from the official documentation as read on 2026-12-12. Nothing here assumes an endpoint the docs or the official SDK do not show.

## Quran Foundation Content API (integrated)

- Docs: https://api-docs.quran.foundation/docs/quickstart/ and the official SDK `@quranjs/api` 4.2.0 (endpoint paths and scope names were read from its source).
- Auth: OAuth2 `client_credentials` at `https://oauth2.quran.foundation/oauth2/token` (prelive: `https://prelive-oauth2.quran.foundation`), HTTP Basic `client_id:client_secret`. Calls send `x-auth-token` and `x-client-id`. Tokens last 3600 s with no refresh token.
- Scopes requested: `content.tafsirs.read content.hadith.read content.quran.read` (granular), or `content` with `QF_SCOPE_MODE=legacy`.
- Endpoints used:
  - `GET /content/api/v4/resources/tafsirs`
  - `GET /content/api/v4/tafsirs/{id}/by_ayah/{verse_key}`
  - `GET /content/api/v4/hadith_references/by_ayah/{verse_key}/hadiths?language=en&limit=3`
- Rate limits: none published. We retry 429 and 5xx twice with jittered backoff, time out after 8 s, and limit each visitor to 40 study requests a minute.
- Caching: the developer terms (§3.1) forbid caching content longer than one week. We keep responses in server memory for at most 12 hours, and browsers may cache a response for 1 hour.
- Attribution: the panel names Quran Foundation, the tafsir title and author, and each hadith's collection, number and grade as returned.
- Quran text: RIFQ keeps its bundled, hash-checked Quran text and translations. This integration adds commentary and hadith only.
- Prelive serves surahs 1 and 2 only; RIFQ answers "nothing found" for other surahs in that mode.
- Server code: `src/lib/integrations/http.ts`, `src/lib/integrations/quran-foundation/`, route `src/app/api/quran/study/route.ts`. Tests: `tests/unit/quran-foundation.test.ts`, e2e section 17 against `tests/e2e/mock-quran-foundation.mjs`.
- Needs access: production credentials in the host's environment settings. Not yet run against the live API, because this build sandbox cannot reach `apis.quran.foundation`.

Run the e2e tests with the mock:

```bash
node tests/e2e/mock-quran-foundation.mjs &
QF_CLIENT_ID=e2e QF_CLIENT_SECRET=e2e QF_AUTH_BASE_URL=http://127.0.0.1:3199 QF_API_BASE_URL=http://127.0.0.1:3199 npx next start -p 3100 &
E2E_QF=1 BASE_URL=http://localhost:3100 npm run test:e2e
```

## Tarteel QUL (not integrated yet)

- Docs: https://qul.tarteel.ai/docs/api says the hosted API is "Coming soon" and not yet available. QUL today offers downloadable JSON and SQLite datasets (word by word, morphology, topics).
- Plan: if word-by-word is added, import a QUL dataset at build time with its licence and attribution, the same way the Quran text is imported. No API calls.

## Qaf (not integrated)

- Docs: https://qaf.ai/mcp describes an MCP server at `https://api.qaf.ai/mcp` that users sign into with their own Qaf account. No REST API or API key for apps is documented.
- Result: no server-side integration is possible without a documented app API. Needs Qaf to confirm an app API and its terms.

## LaunchGood and PayGood (not integrated)

- No public developer documentation was found for either. RIFQ does not collect or process donations or payments, and Quran reading, accessibility and worship features stay free.
- Needs: official API docs and authorization from LaunchGood. Until then, at most a plain outbound link to a campaign page could be added.
