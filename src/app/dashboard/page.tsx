import type { Metadata } from "next";
import { Dashboard, type DailyVerse } from "@/components/dashboard/dashboard";
import { DAILY_REFS } from "@/lib/quran/daily";
import { loadSurah } from "@/lib/quran/load";

export const metadata: Metadata = { title: "My RIFQ" };

export default async function DashboardPage() {
  const verses: DailyVerse[] = [];
  for (const [s, a] of DAILY_REFS) {
    const surah = await loadSurah(s);
    const ayah = surah?.ayahs[a - 1];
    if (surah && ayah) verses.push({ surah: s, nameTr: surah.nameTr, nameAr: surah.nameAr, ayah });
  }
  return <Dashboard daily={verses} />;
}
