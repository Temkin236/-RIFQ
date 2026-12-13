import type { Metadata } from "next";
import type { DailyVerse } from "@/components/dashboard/dashboard";
import { RamadanView } from "@/components/ramadan/ramadan-view";
import { DAILY_REFS } from "@/lib/quran/daily";
import { loadSurah } from "@/lib/quran/load";

export const metadata: Metadata = {
  title: "Ramadan with RIFQ",
  description: "Daily Ramadan challenges, a verified verse, a reviewed hadith, Suhoor and Iftar times and your Noor Streak.",
};

export default async function RamadanPage() {
  const verses: DailyVerse[] = [];
  for (const [s, a] of DAILY_REFS) {
    const surah = await loadSurah(s);
    const ayah = surah?.ayahs[a - 1];
    if (surah && ayah) verses.push({ surah: s, nameTr: surah.nameTr, nameAr: surah.nameAr, ayah });
  }
  return <RamadanView daily={verses} />;
}
