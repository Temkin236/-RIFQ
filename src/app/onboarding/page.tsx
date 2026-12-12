import type { Metadata } from "next";
import { Onboarding } from "@/components/a11y/onboarding";
import { loadSurah } from "@/lib/quran/load";

export const metadata: Metadata = { title: "Set up RIFQ" };

export default async function OnboardingPage() {
  const fatiha = await loadSurah(1);
  return <Onboarding sample={fatiha!.ayahs[1]} surahName={fatiha!.nameTr} surahNameAr={fatiha!.nameAr} />;
}
