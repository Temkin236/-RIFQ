import type { Metadata } from "next";
import { AccessibilityCenter } from "@/components/a11y/accessibility-center";
import { loadSurah } from "@/lib/quran/load";

export const metadata: Metadata = { title: "Accessibility Center" };

export default async function AccessibilityPage() {
  const fatiha = await loadSurah(1);
  return <AccessibilityCenter sample={fatiha!.ayahs[1]} surahName={fatiha!.nameTr} surahNameAr={fatiha!.nameAr} />;
}
