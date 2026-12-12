import "server-only";
import { fetchWithRetry, TtlCache, UpstreamError, type FetchOptions } from "../http";

/**
 * Quran Foundation Content API v4 (server only).
 *
 * Verified against the official docs (api-docs.quran.foundation, read 2026-12-12) and the
 * official SDK @quranjs/api 4.2.0:
 *  - OAuth2 client_credentials at {auth}/oauth2/token, HTTP Basic client_id:client_secret.
 *  - Calls send `x-auth-token` and `x-client-id`. Tokens last 3600 s, no refresh token.
 *  - On 401: drop the cached token, fetch a new one, retry once.
 *  - Prelive serves only surahs 1 and 2; production serves all 114.
 *  - Developer terms §3.1: content must not be cached or stored longer than one week.
 *    We cache for at most 12 hours, in memory only.
 */

export type QfEnv = "production" | "prelive";

export interface QfConfig {
  clientId: string;
  clientSecret: string;
  env: QfEnv;
  authBase: string;
  apiBase: string;
  /** "granular" for new Backend apps (content.tafsirs.read …), "legacy" for credentials holding `content`. */
  scopeMode: "granular" | "legacy";
}

const BASES: Record<QfEnv, { auth: string; api: string }> = {
  production: { auth: "https://oauth2.quran.foundation", api: "https://apis.quran.foundation" },
  prelive: { auth: "https://prelive-oauth2.quran.foundation", api: "https://apis-prelive.quran.foundation" },
};

/** Scopes this app needs. Granular names come from the official SDK's scope contract. */
export const GRANULAR_SCOPES = ["content.tafsirs.read", "content.hadith.read", "content.quran.read"];

export function readQfConfig(env: Record<string, string | undefined> = process.env): QfConfig | null {
  const clientId = env.QF_CLIENT_ID?.trim();
  const clientSecret = env.QF_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;
  const which: QfEnv = env.QF_ENV === "prelive" ? "prelive" : "production";
  return {
    clientId,
    clientSecret,
    env: which,
    // Overrides exist so the end-to-end tests can point at a local mock server.
    authBase: env.QF_AUTH_BASE_URL?.trim() || BASES[which].auth,
    apiBase: env.QF_API_BASE_URL?.trim() || BASES[which].api,
    scopeMode: env.QF_SCOPE_MODE === "legacy" ? "legacy" : "granular",
  };
}

interface Token {
  value: string;
  expires: number;
}

export class QuranFoundationClient {
  private token: Token | null = null;
  private pending: Promise<Token> | null = null;
  private cache = new TtlCache<unknown>(12 * 60 * 60 * 1000, 800);

  constructor(
    readonly config: QfConfig,
    private http: FetchOptions = {},
  ) {}

  private async fetchToken(): Promise<Token> {
    const basic = Buffer.from(`${this.config.clientId}:${this.config.clientSecret}`).toString("base64");
    const scope = this.config.scopeMode === "legacy" ? "content" : GRANULAR_SCOPES.join(" ");
    const res = await fetchWithRetry(
      `${this.config.authBase}/oauth2/token`,
      {
        method: "POST",
        headers: { authorization: `Basic ${basic}`, "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ grant_type: "client_credentials", scope }).toString(),
        cache: "no-store",
      },
      this.http,
    );
    if (!res.ok) throw new UpstreamError(res.status, "http", `token HTTP ${res.status}`);
    const body = (await res.json()) as { access_token?: string; expires_in?: number };
    if (!body.access_token) throw new UpstreamError(502, "http", "token response had no access_token");
    const ttl = Math.max(60, Number(body.expires_in) || 3600);
    // Renew a minute early so a request never goes out with a token about to expire.
    return { value: body.access_token, expires: Date.now() + (ttl - 60) * 1000 };
  }

  private async getToken(): Promise<string> {
    if (this.token && this.token.expires > Date.now()) return this.token.value;
    this.pending ??= this.fetchToken().finally(() => {
      this.pending = null;
    });
    this.token = await this.pending;
    return this.token.value;
  }

  /** GET a Content API path such as `/content/api/v4/chapters`. Cached for up to 12 hours. */
  async get<T>(path: string, query: Record<string, string | number | undefined> = {}): Promise<T> {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== "") qs.set(k, String(v));
    const url = `${this.config.apiBase}${path}${qs.size ? `?${qs}` : ""}`;
    const cached = this.cache.get(url) as T | undefined;
    if (cached !== undefined) return cached;

    for (let attempt = 0; attempt < 2; attempt++) {
      const token = await this.getToken();
      const res = await fetchWithRetry(
        url,
        {
          headers: { "x-auth-token": token, "x-client-id": this.config.clientId, accept: "application/json" },
          cache: "no-store",
        },
        this.http,
      );
      if (res.status === 401 && attempt === 0) {
        this.token = null;
        continue;
      }
      if (!res.ok) throw new UpstreamError(res.status, "http", `HTTP ${res.status} for ${path}`);
      const data = (await res.json()) as T;
      this.cache.set(url, data);
      return data;
    }
    throw new UpstreamError(401, "http", "unauthorized");
  }
}

let shared: { key: string; client: QuranFoundationClient } | null = null;

/** The process-wide client, or null when the server has no Quran Foundation credentials. */
export function getQfClient(): QuranFoundationClient | null {
  const config = readQfConfig();
  if (!config) return null;
  const key = `${config.clientId}|${config.env}|${config.authBase}|${config.apiBase}|${config.scopeMode}`;
  if (shared?.key !== key) shared = { key, client: new QuranFoundationClient(config) };
  return shared.client;
}
