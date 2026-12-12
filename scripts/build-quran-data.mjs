#!/usr/bin/env node
/**
 * Builds RIFQ's bundled Quran dataset from verified, attributed sources.
 *
 * Sources (all downloaded fresh, never hand-edited):
 *  - Arabic Uthmani text, English (Saheeh International) and transliteration:
 *    npm package `quran-json@3.1.2` (Arabic from The Noble Qur'an Encyclopedia /
 *    quranenc.com; English + transliteration from tanzil.net).
 *  - Amharic translation (Muhammed Sadiq & Muhammed Sani Habib, via tanzil.net):
 *    fawazahmed0/quran-api edition `amh-muhammedsadiqan`.
 *  - Cross-check text (Tanzil "Quran Simple"): fawazahmed0/quran-api `ara-quransimple`.
 *  - Juz boundaries: fawazahmed0/quran-api `info.json`.
 *
 * Verification performed (build fails on any mismatch):
 *  1. 114 surahs and 6,236 verses in every source.
 *  2. Per-surah verse counts identical across sources.
 *  3. Every Uthmani verse, reduced to its consonantal skeleton, is compared with the
 *     Tanzil Simple verse reduced the same way. Orthographic differences between the
 *     Uthmani and Imla'i scripts are expected, so we compare letter-sequence similarity
 *     and fail on any verse below the threshold (catches shifted/missing/corrupted verses).
 *  4. SHA-256 of every downloaded source is written to data/quran/manifest.json.
 *
 * Usage: node scripts/build-quran-data.mjs
 */
import { createHash } from "node:crypto";
import { mkdir, writeFile, mkdtemp, readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";

const OUT = path.resolve(process.cwd(), "src/data/quran");
const FAWAZ = "https://raw.githubusercontent.com/fawazahmed0/quran-api/1";
const QURAN_JSON_TGZ = "https://registry.npmjs.org/quran-json/-/quran-json-3.1.2.tgz";

const sha = (buf) => createHash("sha256").update(buf).digest("hex");

async function download(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed ${res.status}: ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

function assert(cond, msg) {
  if (!cond) throw new Error(`Verification failed: ${msg}`);
}

/** Reduce Arabic text to a comparable consonant skeleton. */
function skeleton(s) {
  return s
    .normalize("NFKD")
    .replace(/[ؐ-ًؚ-ٰٟۖ-ۭ࣓-ࣿ]/g, "") // harakat, Quranic marks, dagger alif
    .replace(/[آأإٱٲٳٵ]/g, "ا") // alif variants
    .replace(/[ؤ]/g, "و")
    .replace(/[ئىیے]/g, "ي")
    .replace(/[ة]/g, "ه")
    .replace(/[ءـۥۦ]/g, "") // hamza, tatweel, small waw/ya
    .replace(/[اويى]/g, "") // drop long vowels: Uthmani vs Imla'i orthography differ most here
    .replace(/[^ء-ي]/g, "");
}

// Skeleton of the basmala as written in Tanzil Simple ("بسم الله الرحمن الرحيم").
const BASMALA_SK = skeleton("بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ");

/** Longest-common-subsequence similarity in [0,1]. */
function similarity(a, b) {
  if (!a.length && !b.length) return 1;
  const dp = new Uint16Array(b.length + 1);
  for (let i = 1; i <= a.length; i++) {
    let prev = 0;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = a[i - 1] === b[j - 1] ? prev + 1 : Math.max(dp[j], dp[j - 1]);
      prev = tmp;
    }
  }
  return (2 * dp[b.length]) / (a.length + b.length);
}

async function main() {
  const manifest = { generatedAt: new Date().toISOString(), sources: [] };

  // 1. quran-json tarball
  const tgz = await download(QURAN_JSON_TGZ);
  manifest.sources.push({ url: QURAN_JSON_TGZ, sha256: sha(tgz) });
  const work = await mkdtemp(path.join(tmpdir(), "rifq-quran-"));
  await writeFile(path.join(work, "q.tgz"), tgz);
  execFileSync("tar", ["xzf", "q.tgz"], { cwd: work });
  const qjAr = JSON.parse(await readFile(path.join(work, "package/dist/quran.json"), "utf8"));
  const qjEn = JSON.parse(await readFile(path.join(work, "package/dist/quran_en.json"), "utf8"));
  const qjTr = JSON.parse(await readFile(path.join(work, "package/dist/quran_transliteration.json"), "utf8"));

  // 2. fawazahmed0 editions
  const fetchJson = async (name) => {
    const url = `${FAWAZ}/${name}`;
    const buf = await download(url);
    manifest.sources.push({ url, sha256: sha(buf) });
    return JSON.parse(buf.toString("utf8"));
  };
  const amh = (await fetchJson("editions/amh-muhammedsadiqan.json")).quran;
  const simple = (await fetchJson("editions/ara-quransimple.json")).quran;
  const info = await fetchJson("info.json");

  // ---- Verification 1 & 2
  assert(qjAr.length === 114 && qjEn.length === 114 && qjTr.length === 114, "114 surahs");
  const total = qjAr.reduce((n, s) => n + s.verses.length, 0);
  assert(total === 6236, `6236 verses in Arabic (got ${total})`);
  assert(amh.length === 6236, `6236 verses in Amharic (got ${amh.length})`);
  assert(simple.length === 6236, `6236 verses in Tanzil Simple (got ${simple.length})`);

  const key = (c, v) => `${c}:${v}`;
  const amhMap = new Map(amh.map((r) => [key(r.chapter, r.verse), r.text]));
  const simpleMap = new Map(simple.map((r) => [key(r.chapter, r.verse), r.text]));

  await mkdir(path.join(OUT, "surahs"), { recursive: true });
  const surahs = [];
  const searchIndex = [];
  let global = 0;
  let minSim = 1;
  let minRef = "";

  for (let si = 0; si < 114; si++) {
    const ar = qjAr[si];
    const en = qjEn[si];
    const tr = qjTr[si];
    assert(ar.id === si + 1 && en.id === si + 1 && tr.id === si + 1, `surah order at ${si + 1}`);
    assert(ar.verses.length === ar.total_verses, `surah ${ar.id} total_verses`);
    assert(en.verses.length === ar.verses.length && tr.verses.length === ar.verses.length, `surah ${ar.id} verse counts`);

    const verses = ar.verses.map((v, vi) => {
      global += 1;
      const ref = key(ar.id, v.id);
      const am = amhMap.get(ref);
      const simpleText = simpleMap.get(ref);
      assert(am, `Amharic missing ${ref}`);
      assert(simpleText, `Tanzil Simple missing ${ref}`);
      assert(en.verses[vi].id === v.id && tr.verses[vi].id === v.id, `verse id alignment ${ref}`);

      // Verification 3: skeleton comparison. Tanzil Simple prefixes the basmala to verse 1
      // of surahs other than 1 and 9, so strip it before comparing.
      let simpleSk = skeleton(simpleText);
      if (v.id === 1 && ar.id !== 1 && ar.id !== 9 && simpleSk.startsWith(BASMALA_SK)) {
        simpleSk = simpleSk.slice(BASMALA_SK.length);
      }
      const sim = similarity(skeleton(v.text), simpleSk);
      if (sim < minSim) {
        minSim = sim;
        minRef = ref;
      }
      assert(sim >= 0.8, `Arabic skeleton mismatch at ${ref} (similarity ${sim.toFixed(3)})`);

      searchIndex.push([ar.id, v.id, en.verses[vi].translation, am, simpleText]);
      return {
        n: v.id,
        g: global, // global ayah number (1-6236), used for per-ayah audio
        ar: v.text,
        en: en.verses[vi].translation,
        am,
        tr: tr.verses[vi].transliteration,
      };
    });

    const meta = {
      id: ar.id,
      nameAr: ar.name,
      nameTr: ar.transliteration,
      nameEn: en.translation,
      type: ar.type,
      verses: ar.verses.length,
      firstGlobal: verses[0].g,
    };
    surahs.push(meta);
    await writeFile(path.join(OUT, "surahs", `${ar.id}.json`), JSON.stringify({ ...meta, ayahs: verses }));
  }

  const juz = info.juzs.references.map((j) => ({ juz: j.juz, start: j.start, end: j.end }));
  assert(juz.length === 30 && juz[0].start.chapter === 1 && juz[29].end.chapter === 114, "30 juz boundaries");

  await writeFile(path.join(OUT, "surahs.json"), JSON.stringify(surahs));
  await writeFile(path.join(OUT, "juz.json"), JSON.stringify(juz));
  await writeFile(path.join(OUT, "search-index.json"), JSON.stringify(searchIndex));
  manifest.verification = {
    surahs: 114,
    verses: total,
    arabicSkeletonMinSimilarity: Number(minSim.toFixed(4)),
    lowestSimilarityRef: minRef,
    threshold: 0.8,
  };
  manifest.attribution = {
    arabic: "Uthmani text — The Noble Qur'an Encyclopedia (quranenc.com), via quran-json 3.1.2",
    en: "Saheeh International (Umm Muhammad) — tanzil.net, via quran-json 3.1.2",
    am: "Muhammed Sadiq & Muhammed Sani Habib — tanzil.net, via fawazahmed0/quran-api",
    transliteration: "tanzil.net English transliteration, via quran-json 3.1.2",
  };
  await writeFile(path.join(OUT, "manifest.json"), JSON.stringify(manifest, null, 2));
  console.log(`OK: ${surahs.length} surahs, ${total} verses. Min Arabic skeleton similarity ${minSim.toFixed(4)} at ${minRef}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
