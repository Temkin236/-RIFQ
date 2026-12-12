import type { Metadata } from "next";
import { AdhkarView } from "@/components/worship/adhkar";
import { WorshipShell } from "@/components/worship/worship-shell";
import { loadVerses } from "@/lib/quran/load";
import { adhkarVerseRefs } from "@/lib/worship/adhkar";

export const metadata: Metadata = { title: "Adhkar and duas", description: "Morning, evening and after-prayer adhkar, daily duas and duas from the Quran, with sources." };

export default async function AdhkarPage() {
  const verses = await loadVerses(adhkarVerseRefs());
  return (
    <WorshipShell section="adhkar">
      <AdhkarView verses={verses} />
    </WorshipShell>
  );
}
