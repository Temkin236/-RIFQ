import type { Metadata } from "next";
import { RamadanAboutView } from "@/components/ramadan/ramadan-about";
import { ramadanAboutEn } from "@/lib/i18n/ext/ramadan-about";
import { loadVerses } from "@/lib/quran/load";

export const metadata: Metadata = {
  title: "About Ramadan",
  description: "A plain guide to Ramadan: the fast, Suhoor and Iftar, the Quran and Laylat al-Qadr, with verses from RIFQ's verified Quran text.",
};

export default async function RamadanAboutPage() {
  // Verses come from the verified dataset by reference; the page never contains typed Quran text.
  const refs = Object.values(ramadanAboutEn.sections)
    .flatMap((s) => s.verses)
    .map((r) => r.split(":").map(Number) as [number, number]);
  const verses = await loadVerses(refs);
  return <RamadanAboutView verses={verses} />;
}
