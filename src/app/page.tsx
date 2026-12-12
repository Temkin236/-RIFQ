import { LandingView } from "@/components/landing/landing-view";
import { loadSurah } from "@/lib/quran/load";

export default async function HomePage() {
  // Surah Ash-Sharh 94:5–6, shown from the verified dataset (never typed by hand).
  const sharh = await loadSurah(94);
  const verses = sharh ? sharh.ayahs.filter((a) => a.n === 5 || a.n === 6) : [];
  return <LandingView verses={verses} surahId={94} surahNameAr={sharh?.nameAr ?? ""} surahNameTr={sharh?.nameTr ?? ""} />;
}
