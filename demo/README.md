# RIFQ static demo

Runs the real RIFQ components as a static single-page app, so the demo can be hosted
anywhere with no server (including a sandboxed frame).

```bash
npm ci            # repo root
npm --prefix demo ci
npm --prefix demo run build   # → demo/dist
```

Differences from the full Next.js app:
- In-page routing (`shims/router.ts`); the address bar does not change.
- The AI companion runs its retrieval in the browser with no API key: it shows the matching
  verified verses and the "AI not configured" notice, never generated text.
- Sign-in/sync is off (no Supabase keys). Everything else is saved on the device.
