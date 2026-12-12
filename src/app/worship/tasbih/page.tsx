import type { Metadata } from "next";
import { TasbihView } from "@/components/worship/tasbih";
import { WorshipShell } from "@/components/worship/worship-shell";

export const metadata: Metadata = { title: "Tasbih", description: "A digital tasbih with targets, saved progress and keyboard controls." };

export default function TasbihPage() {
  return (
    <WorshipShell section="tasbih">
      <TasbihView />
    </WorshipShell>
  );
}
