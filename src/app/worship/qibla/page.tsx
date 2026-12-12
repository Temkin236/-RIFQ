import type { Metadata } from "next";
import { QiblaView } from "@/components/worship/qibla";
import { WorshipShell } from "@/components/worship/worship-shell";

export const metadata: Metadata = { title: "Qibla", description: "Qibla direction as a bearing, in words and on a compass." };

export default function QiblaPage() {
  return (
    <WorshipShell section="qibla">
      <QiblaView />
    </WorshipShell>
  );
}
