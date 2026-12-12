import type { Metadata } from "next";
import { PrayerTimesView } from "@/components/worship/prayer-times";
import { WorshipShell } from "@/components/worship/worship-shell";

export const metadata: Metadata = { title: "Prayer times", description: "Prayer times calculated on your device, with the Hijri date." };

export default function WorshipPage() {
  return (
    <WorshipShell section="times">
      <PrayerTimesView />
    </WorshipShell>
  );
}
