import type { Metadata } from "next";
import { DailyView } from "@/components/daily/daily-view";
import type { DailyVerse } from "@/components/dashboard/dashboard";
import { DAILY_REFS } from "@/lib/quran/daily";
import { loadSurah, loadVerses } from "@/lib/quran/load";
import { adhkarVerseRefs } from "@/lib/worship/adhkar";

export const metadata: Metadata = {
  title: "Today in RIFQ",
  description: "A verified verse, a reviewed hadith, a question, a learning topic and a dua for today.",
};

export default async function DailyPage() {
  const verses: DailyVerse[] = [];
  for (const [s, a] of DAILY_REFS) {
    const surah = await loadSurah(s);
    const ayah = surah?.ayahs[a - 1];
    if (surah && ayah) verses.push({ surah: s, nameTr: surah.nameTr, nameAr: surah.nameAr, ayah });
  }
  const duaVerses = await loadVerses(adhkarVerseRefs());
  return <DailyView daily={verses} duaVerses={duaVerses} />;
}
