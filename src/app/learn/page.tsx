import type { Metadata } from "next";
import { LearnOverview } from "@/components/learn/learn-overview";

export const metadata: Metadata = { title: "Learn", description: "Step-by-step paths: Arabic letters, vowel marks, reading practice and tajweed foundations." };

export default function LearnPage() {
  return <LearnOverview />;
}
