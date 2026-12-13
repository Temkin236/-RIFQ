import "server-only";
import { USER_AGENT } from "@/lib/identity";

/**
 * Shared outbound HTTP helper for third-party integrations (server only).
 * Every call has a timeout, bounded retries with jittered exponential backoff on
 * network errors, 429 and 5xx, and never retries other 4xx responses.
 */
export class UpstreamError extends Error {
  constructor(
    readonly status: number,
    readonly code: "timeout" | "network" | "http",
    message: string,
  ) {
    super(message);
    this.name = "UpstreamError";
  }
}

export interface FetchOptions {
  timeoutMs?: number;
  retries?: number;
  /** Base backoff in ms; tests pass 0. */
  backoffMs?: number;
  fetchImpl?: typeof fetch;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function fetchWithRetry(url: string, init: RequestInit, opts: FetchOptions = {}): Promise<Response> {
  const { timeoutMs = 8000, retries = 2, backoffMs = 300, fetchImpl = fetch } = opts;
  let last: UpstreamError | null = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt > 0 && backoffMs > 0) {
      await sleep(backoffMs * 2 ** (attempt - 1) * (0.5 + Math.random()));
    }
    let res: Response;
    try {
      // Callers pass plain header objects; add a descriptive User-Agent unless one is set.
      const headers = { "user-agent": USER_AGENT, ...(init.headers as Record<string, string> | undefined) };
      res = await fetchImpl(url, { ...init, headers, signal: AbortSignal.timeout(timeoutMs) });
    } catch (e) {
      const name = (e as Error)?.name;
      last = new UpstreamError(0, name === "TimeoutError" || name === "AbortError" ? "timeout" : "network", String(e));
      continue;
    }
    if (res.status === 429 || res.status >= 500) {
      last = new UpstreamError(res.status, "http", `HTTP ${res.status}`);
      continue;
    }
    return res;
  }
  throw last ?? new UpstreamError(0, "network", "request failed");
}

/** Small in-memory TTL cache with a size cap (oldest entries dropped first). */
export class TtlCache<V> {
  private map = new Map<string, { value: V; expires: number }>();
  constructor(
    private ttlMs: number,
    private max = 500,
  ) {}
  get(key: string, now = Date.now()): V | undefined {
    const hit = this.map.get(key);
    if (!hit) return undefined;
    if (hit.expires <= now) {
      this.map.delete(key);
      return undefined;
    }
    return hit.value;
  }
  set(key: string, value: V, now = Date.now()) {
    if (this.map.size >= this.max) this.map.delete(this.map.keys().next().value as string);
    this.map.set(key, { value, expires: now + this.ttlMs });
  }
  clear() {
    this.map.clear();
  }
}

const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'",
};

/**
 * Turn the HTML that some sources return (tafsir, hadith bodies) into plain paragraphs.
 * The output is rendered as React text, so no upstream markup ever reaches the DOM.
 */
export function htmlToParagraphs(html: string): string[] {
  const text = html
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\/\s*(p|div|h[1-6]|li|blockquote)\s*>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&(#\d+|#x[0-9a-f]+|[a-z]+\d*);/gi, (m, e: string) => {
      if (e[0] === "#") {
        const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : m;
      }
      return ENTITIES[e.toLowerCase()] ?? m;
    });
  return text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
}
