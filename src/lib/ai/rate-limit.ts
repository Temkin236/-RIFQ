/**
 * Fixed-window rate limiter kept in memory. Good enough for a single instance / demo.
 * Production: replace with a shared store (e.g. Upstash Redis or a Supabase table) so the
 * limit holds across serverless instances.
 */
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 8;
const hits = new Map<string, { count: number; reset: number }>();

export function rateLimit(key: string, now = Date.now()): { ok: true } | { ok: false; retryAfter: number } {
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
  }
  const entry = hits.get(key);
  if (!entry || entry.reset <= now) {
    hits.set(key, { count: 1, reset: now + WINDOW_MS });
    return { ok: true };
  }
  if (entry.count >= MAX_PER_WINDOW) return { ok: false, retryAfter: Math.ceil((entry.reset - now) / 1000) };
  entry.count += 1;
  return { ok: true };
}

export function clientKey(headers: Headers): string {
  const fwd = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return fwd || headers.get("x-real-ip") || "anonymous";
}

/** A separate fixed-window limiter with its own budget, for routes other than the companion. */
export function createRateLimiter(maxPerWindow: number, windowMs = WINDOW_MS) {
  const seen = new Map<string, { count: number; reset: number }>();
  return (key: string, now = Date.now()): { ok: true } | { ok: false; retryAfter: number } => {
    if (seen.size > 5000) for (const [k, v] of seen) if (v.reset <= now) seen.delete(k);
    const entry = seen.get(key);
    if (!entry || entry.reset <= now) {
      seen.set(key, { count: 1, reset: now + windowMs });
      return { ok: true };
    }
    if (entry.count >= maxPerWindow) return { ok: false, retryAfter: Math.ceil((entry.reset - now) / 1000) };
    entry.count += 1;
    return { ok: true };
  };
}
