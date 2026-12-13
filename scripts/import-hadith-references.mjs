#!/usr/bin/env node
/**
 * Imports verse-linked hadith REFERENCES for Sahih al-Bukhari and Sahih Muslim from the Quran
 * Foundation Content API into Supabase, as `pending` records for the review workflow.
 *
 * No hadith text is stored (Quran Foundation terms limit storage of content to one week); only
 * collection, number, Sunnah.com URNs and the verses that cite each hadith. Nothing becomes public
 * until a reviewer approves it in /hadith/review with the grade and grading authority.
 *
 *   QF_CLIENT_ID=… QF_CLIENT_SECRET=… SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… \
 *     node scripts/import-hadith-references.mjs [--surah 2] [--dry-run]
 *
 * Optional: QF_ENV=prelive, QF_AUTH_BASE_URL / QF_API_BASE_URL (tests only).
 * The service-role key bypasses RLS: run this only from a trusted machine, never in the browser.
 */
import { readFileSync } from "node:fs";

const USER_AGENT = "RIFQ/0.2.0 (+https://github.com/Temkin236/-RIFQ; maintainer Temkin236) hadith-import";
const WANTED = new Set(["bukhari", "muslim"]);
const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const onlySurah = args.includes("--surah") ? Number(args[args.indexOf("--surah") + 1]) : null;

const env = process.env;
const prelive = env.QF_ENV === "prelive";
const AUTH = (env.QF_AUTH_BASE_URL || (prelive ? "https://prelive-oauth2.quran.foundation" : "https://oauth2.quran.foundation")).replace(/\/$/, "");
const API = (env.QF_API_BASE_URL || (prelive ? "https://apis-prelive.quran.foundation" : "https://apis.quran.foundation")).replace(/\/$/, "");
if (!env.QF_CLIENT_ID || !env.QF_CLIENT_SECRET) fail("QF_CLIENT_ID and QF_CLIENT_SECRET are required.");
if (!dryRun && (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY)) fail("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required (or pass --dry-run).");

const surahs = JSON.parse(readFileSync(new URL("../src/data/quran/surahs.json", import.meta.url), "utf8"));

function fail(msg) {
  console.error(msg);
  process.exit(1);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let token = null;
async function getToken() {
  if (token && token.expires > Date.now()) return token.value;
  const scope = env.QF_SCOPE_MODE === "legacy" ? "content" : "content.hadith.read";
  const res = await fetch(`${AUTH}/oauth2/token`, {
    method: "POST",
    headers: {
      authorization: `Basic ${Buffer.from(`${env.QF_CLIENT_ID}:${env.QF_CLIENT_SECRET}`).toString("base64")}`,
      "content-type": "application/x-www-form-urlencoded",
      "user-agent": USER_AGENT,
    },
    body: new URLSearchParams({ grant_type: "client_credentials", scope }).toString(),
  });
  if (!res.ok) fail(`Token request failed: HTTP ${res.status}`);
  const b = await res.json();
  token = { value: b.access_token, expires: Date.now() + (Number(b.expires_in) || 3600) * 1000 - 60_000 };
  return token.value;
}

async function qf(path, query = {}) {
  const qs = new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined));
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(`${API}${path}${qs.size ? `?${qs}` : ""}`, {
      headers: { "x-auth-token": await getToken(), "x-client-id": env.QF_CLIENT_ID, "user-agent": USER_AGENT },
    });
    if (res.status === 401) token = null;
    else if (res.status === 404) return null;
    else if (res.ok) return res.json();
    else if (res.status !== 429 && res.status < 500) fail(`${path}: HTTP ${res.status}`);
    await sleep(500 * 2 ** attempt);
  }
  fail(`${path}: gave up after retries`);
}

const pick = (o, ...keys) => keys.map((k) => o?.[k]).find((v) => v !== undefined && v !== null);

/** Normalises one reference from /hadith_references/by_ayah/{key}. Returns null when unusable. */
function normaliseRef(r) {
  const collection = String(pick(r, "collection") ?? "").toLowerCase();
  const number = String(pick(r, "hadith_number", "hadithNumber") ?? "").trim().toLowerCase();
  const urnEn = Number(pick(r, "english_urn", "englishUrn")) || null;
  const urnAr = Number(pick(r, "arabic_urn", "arabicUrn")) || null;
  const surah = Number(pick(r, "surah_number", "surahNumber"));
  const from = Number(pick(r, "ayah_start_number", "ayahStartNumber"));
  const to = Number(pick(r, "ayah_end_number", "ayahEndNumber")) || from;
  if (!WANTED.has(collection) || !/^[0-9]{1,5}[a-z]?$/.test(number) || (!urnEn && !urnAr)) return null;
  if (!(surah >= 1 && surah <= 114 && from >= 1 && to >= from && to <= 286)) return null;
  return { collection, number, urnEn, urnAr, surah, from, to };
}

async function supabase(path, body) {
  const res = await fetch(`${env.SUPABASE_URL.replace(/\/$/, "")}/rest/v1/${path}`, {
    method: "POST",
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      "content-type": "application/json",
      prefer: "resolution=ignore-duplicates,return=representation",
      "user-agent": USER_AGENT,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) fail(`Supabase ${path}: HTTP ${res.status} ${await res.text()}`);
  return res.json();
}

const found = new Map(); // "collection:number" -> ref with verse links
for (const s of surahs) {
  if (onlySurah && s.id !== onlySurah) continue;
  const counts = (await qf("/content/api/v4/hadith_references/count_within_range", { from: `${s.id}:1`, to: `${s.id}:${s.verses}` })) ?? {};
  const map = counts.data ?? counts;
  const keys = Object.entries(map).filter(([k, n]) => /^\d+:\d+$/.test(k) && Number(n) > 0).map(([k]) => k);
  for (const key of keys) {
    const body = await qf(`/content/api/v4/hadith_references/by_ayah/${key}`);
    for (const raw of body?.hadith_references ?? body?.hadithReferences ?? []) {
      const ref = normaliseRef(raw);
      if (!ref) continue;
      const id = `${ref.collection}:${ref.number}`;
      const prev = found.get(id) ?? { ...ref, verses: [] };
      if (!prev.verses.some((v) => v.surah === ref.surah && v.from === ref.from)) prev.verses.push({ surah: ref.surah, from: ref.from, to: ref.to });
      found.set(id, prev);
    }
  }
  process.stderr.write(`surah ${s.id}: ${keys.length} verses with hadith references\n`);
}

const refs = [...found.values()];
console.error(`${refs.length} Bukhari/Muslim references found.`);
if (dryRun) {
  console.log(JSON.stringify(refs, null, 2));
  process.exit(0);
}

let added = 0;
for (let i = 0; i < refs.length; i += 200) {
  const chunk = refs.slice(i, i + 200);
  await supabase(
    "hadith_records?on_conflict=collection,numbering,hadith_number",
    chunk.map((r) => ({
      collection: r.collection,
      hadith_number: r.number,
      urn_en: r.urnEn,
      urn_ar: r.urnAr,
      source_url: `https://sunnah.com/${r.collection}:${r.number}`,
      translation_attribution: "English translation as published on Sunnah.com",
      license_note: "Text served live from Quran Foundation (Sunnah.com data); not stored by RIFQ.",
    })),
  );
  const ids = await fetch(
    `${env.SUPABASE_URL.replace(/\/$/, "")}/rest/v1/hadith_records?select=id,collection,hadith_number&or=(${chunk.map((r) => `and(collection.eq.${r.collection},hadith_number.eq.${r.number})`).join(",")})`,
    { headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` } },
  ).then((r) => r.json());
  const byKey = new Map(ids.map((r) => [`${r.collection}:${r.hadith_number}`, r.id]));
  const links = chunk.flatMap((r) =>
    r.verses.map((v) => ({ record_id: byKey.get(`${r.collection}:${r.number}`), surah: v.surah, ayah_from: v.from, ayah_to: v.to })),
  ).filter((l) => l.record_id);
  if (links.length) await supabase("hadith_ayah_links?on_conflict=record_id,surah,ayah_from", links);
  added += chunk.length;
}
console.error(`Upserted ${added} references as pending review. Approve them in /hadith/review.`);
